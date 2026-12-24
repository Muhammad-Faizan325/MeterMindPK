const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const app = require('../index');
const { annotateSpikes } = require('../controllers/billController');
const User = require('../models/User');
const Appliance = require('../models/Appliance');
const Bill = require('../models/Bill');
const Reading = require('../models/Reading');

test('annotateSpikes flags >20% only (20% no, 21% yes) for the same location', () => {
  const bills = [
    // Newest first
    { locationName: 'Home', billingMonth: 'Mar', units: 121, costPKR: 2500 }, // +21% vs Feb
    { locationName: 'Campus', billingMonth: 'Mar', units: 500, costPKR: 25000 }, // different location
    { locationName: 'Home', billingMonth: 'Feb', units: 100, costPKR: 2400 }, // +20% vs Jan (83.33 -> 100)
    { locationName: 'Home', billingMonth: 'Jan', units: 100, costPKR: 2000 },
  ];

  // Test exact 20% vs 21%
  const exactTest = annotateSpikes([
    { locationName: 'Home', billingMonth: 'Mar', units: 121, costPKR: 2400 }, // +21% units
    { locationName: 'Home', billingMonth: 'Feb', units: 120, costPKR: 2400 }, // +20% units & +20% cost
    { locationName: 'Home', billingMonth: 'Jan', units: 100, costPKR: 2000 },
  ]);

  assert.equal(exactTest[1].unitDeltaPct, 20);
  assert.equal(exactTest[1].isSpike, false, '20% rise must NOT be flagged');

  const spikeTest = annotateSpikes([
    { locationName: 'Home', billingMonth: 'Feb', units: 121, costPKR: 2400 },
    { locationName: 'Home', billingMonth: 'Jan', units: 100, costPKR: 2000 },
  ]);
  assert.equal(spikeTest[0].unitDeltaPct, 21);
  assert.equal(spikeTest[0].isSpike, true, '21% rise MUST be flagged');

  // Cross-location isolation: Campus with 1 bill should NOT compare against Home
  const crossLoc = annotateSpikes(bills);
  const campusBill = crossLoc.find((b) => b.locationName === 'Campus');
  assert.equal(campusBill.isSpike, false);
  assert.equal(campusBill.comparedToMonth, undefined);
});

test('Auth, empty new accounts, reading validation, and server-side user isolation', async () => {
  const srv = app.listen(0);
  const port = srv.address().port;
  const base = `http://127.0.0.1:${port}/api`;
  const ts = Date.now();
  const emailA = `test-a-${ts}@metermind.pk`;
  const emailB = `test-b-${ts}@metermind.pk`;
  let userAId = null;
  let userBId = null;

  try {
    // 1. Unauthenticated access rejected with 401
    const unauth = await fetch(`${base}/appliances`);
    assert.equal(unauth.status, 401);

    // 2. Password under 6 chars rejected with 400
    const shortPw = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Short', email: emailA, password: '12345' }),
    });
    assert.equal(shortPw.status, 400);

    // 3. Register User A & User B
    const regA = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User A', email: emailA, password: 'password123' }),
    }).then((r) => r.json());
    assert.ok(regA.token);
    userAId = regA.user.id;

    const regB = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User B', email: emailB, password: 'password123' }),
    }).then((r) => r.json());
    assert.ok(regB.token);
    userBId = regB.user.id;

    // 4. New account starts empty
    const appsA0 = await fetch(`${base}/appliances`, {
      headers: { Authorization: `Bearer ${regA.token}` },
    }).then((r) => r.json());
    assert.equal(appsA0.appliances.length, 0);

    // 5. Lower current reading than previous reading rejected with 400
    const badReading = await fetch(`${base}/scan/reading`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regA.token}`,
      },
      body: JSON.stringify({ readingKwh: 100, prevReading: 200, billingDay: 5 }),
    });
    assert.equal(badReading.status, 400);

    // 6. User A creates an appliance; User B cannot see or delete it
    const createdApp = await fetch(`${base}/appliances`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regA.token}`,
      },
      body: JSON.stringify({ name: 'Test AC', watts: 1200, hoursPerDay: 4, quantity: 1 }),
    }).then((r) => r.json());
    const appAId = createdApp.appliance._id;

    const appsB = await fetch(`${base}/appliances`, {
      headers: { Authorization: `Bearer ${regB.token}` },
    }).then((r) => r.json());
    assert.equal(appsB.appliances.length, 0);

    const delAttemptByB = await fetch(`${base}/appliances/${appAId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${regB.token}` },
    });
    assert.equal(delAttemptByB.status, 404);
  } finally {
    if (userAId) {
      await Promise.all([
        Appliance.deleteMany({ userId: userAId }),
        Bill.deleteMany({ userId: userAId }),
        Reading.deleteMany({ userId: userAId }),
        User.deleteOne({ _id: userAId }),
      ]);
    }
    if (userBId) {
      await Promise.all([
        Appliance.deleteMany({ userId: userBId }),
        Bill.deleteMany({ userId: userBId }),
        Reading.deleteMany({ userId: userBId }),
        User.deleteOne({ _id: userBId }),
      ]);
    }
    srv.close();
    await mongoose.disconnect();
  }
});
