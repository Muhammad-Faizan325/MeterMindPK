require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Reading = require('./models/Reading');
const Appliance = require('./models/Appliance');
const SolarLog = require('./models/SolarLog');
const Bill = require('./models/Bill');
const Notification = require('./models/Notification');

const DEMO_EMAIL = 'faizantechm@gmail.com';
const DEMO_PASSWORD = 'demo-123456';

/**
 * Ensures the isolated demo user exists and has realistic Karachi demo data.
 * If reset=true, clears and re-seeds the demo user's records.
 */
async function seedDemoUser({ reset = false } = {}) {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not set in backend/.env');
  }

  await connectDB();

  let demoUser = await User.findOne({ email: DEMO_EMAIL });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    demoUser = await User.create({
      name: 'Karachi Demo Household',
      email: DEMO_EMAIL,
      passwordHash,
      isDemo: true,
    });
  }

  if (reset) {
    await Promise.all([
      Reading.deleteMany({ userId: demoUser._id }),
      Appliance.deleteMany({ userId: demoUser._id }),
      SolarLog.deleteMany({ userId: demoUser._id }),
      Bill.deleteMany({ userId: demoUser._id }),
      Notification.deleteMany({ userId: demoUser._id }),
    ]);
  }

  const [readingCount, applianceCount, solarCount, billCount, notifCount] =
    await Promise.all([
      Reading.countDocuments({ userId: demoUser._id }),
      Appliance.countDocuments({ userId: demoUser._id }),
      SolarLog.countDocuments({ userId: demoUser._id }),
      Bill.countDocuments({ userId: demoUser._id }),
      Notification.countDocuments({ userId: demoUser._id }),
    ]);

  if (readingCount === 0) {
    await Reading.create({
      userId: demoUser._id,
      prevReading: 14280,
      readingKwh: 14422, // 142 units used
      billingDay: 19,
      source: 'manual',
    });
  }

  if (applianceCount === 0) {
    await Appliance.insertMany([
      {
        userId: demoUser._id,
        name: '1.5T Inverter AC (Bedroom)',
        watts: 1350,
        hoursPerDay: 3.5,
        quantity: 1,
      },
      {
        userId: demoUser._id,
        name: 'Water Motor (1 HP)',
        watts: 750,
        hoursPerDay: 0.5,
        quantity: 1,
      },
      {
        userId: demoUser._id,
        name: 'Ceiling Fans',
        watts: 75,
        hoursPerDay: 12,
        quantity: 3,
      },
    ]);
  }

  if (solarCount === 0) {
    await SolarLog.create({
      userId: demoUser._id,
      systemKw: 5,
      generatedToday: 18.6,
      usedToday: 11.2,
    });
  }

  if (billCount === 0) {
    const now = Date.now();
    await Bill.insertMany([
      {
        userId: demoUser._id,
        locationName: 'Gulshan Home',
        locationType: 'Home',
        billingMonth: 'Oct 2026',
        units: 168,
        costPKR: 3850,
        createdAt: new Date(now - 60 * 86400000),
      },
      {
        userId: demoUser._id,
        locationName: 'Gulshan Home',
        locationType: 'Home',
        billingMonth: 'Nov 2026',
        units: 185,
        costPKR: 4290,
        createdAt: new Date(now - 30 * 86400000),
      },
      {
        userId: demoUser._id,
        locationName: 'Gulshan Home',
        locationType: 'Home',
        billingMonth: 'Dec 2026',
        units: 232,
        costPKR: 11950,
        createdAt: new Date(now),
      },
    ]);
  }

  if (notifCount === 0) {
    await Notification.insertMany([
      {
        userId: demoUser._id,
        title: 'Slab Watch: 142 / 200 kWh Used',
        message:
          'You have 58 kWh left for 11 remaining days. Keep AC runtime trimmed to stay under Rs. 4,600.',
        type: 'slab_warning',
        isRead: false,
      },
      {
        userId: demoUser._id,
        title: 'Bill Spike Detected (+25% in Dec 2026)',
        message:
          'Gulshan Home jumped to 232 kWh (Rs. 11,950). Review anomalies in Bill Decoder.',
        type: 'bill_spike',
        isRead: false,
      },
      {
        userId: demoUser._id,
        title: 'Peak Solar Window: 11 AM – 3 PM',
        message:
          'Run your 1 HP water motor during midday sun to avoid pulling KE grid units.',
        type: 'solar_tip',
        isRead: true,
      },
    ]);
  }

  return demoUser;
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  seedDemoUser({ reset })
    .then((user) => {
      console.log(`Seeded demo user: ${user.email} (id: ${user._id})`);
      return mongoose.disconnect();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exit(1);
    });
}

module.exports = { seedDemoUser, DEMO_EMAIL, DEMO_PASSWORD };
