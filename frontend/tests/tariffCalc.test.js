import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROTECTED_SLAB_LIMIT,
  calculateApplianceMonthlyKwh,
  calculateDailyBurnRate,
  calculateSafeDailyAllowance,
  calculateUnits,
  estimateApplianceMonthlyPKR,
  estimateBillPKR,
  getShieldStatus,
  projectSlabCrossing,
} from '../src/utils/tariffCalc.js';

test('PROTECTED_SLAB_LIMIT is 200', () => {
  assert.equal(PROTECTED_SLAB_LIMIT, 200);
});

test('199 and 200 units are NOT marked as crossed; 201 IS crossed', () => {
  assert.equal(getShieldStatus(149), 'safe');
  assert.equal(getShieldStatus(150), 'caution');
  assert.equal(getShieldStatus(199), 'caution');
  assert.equal(getShieldStatus(200), 'caution');
  assert.equal(getShieldStatus(201), 'danger');

  const p199 = projectSlabCrossing(199, 0, 10);
  const p200 = projectSlabCrossing(200, 0, 10);
  const p201 = projectSlabCrossing(201, 0, 10);

  assert.equal(p199.alreadyCrossed, false);
  assert.equal(p200.alreadyCrossed, false);
  assert.equal(p201.alreadyCrossed, true);
  assert.equal(p201.label, 'Slab Crossed');
});

test('estimateBillPKR reflects protected <=200 vs unprotected >200 cliff', () => {
  assert.equal(estimateBillPKR(0), 0);
  const bill200 = estimateBillPKR(200);
  const bill201 = estimateBillPKR(201);
  assert.equal(bill200, 4600);
  assert.equal(bill201, 10500);
  assert.ok(bill201 - bill200 > 5000);
});

test('calculateUnits, burnRate, safeDailyAllowance, and appliance math', () => {
  assert.equal(calculateUnits(14422, 14280), 142);
  assert.equal(calculateUnits(100, 200), 0);
  assert.equal(calculateDailyBurnRate(142, 19), 7.5);
  assert.equal(calculateSafeDailyAllowance(142, 11, 200), 5.3);
  assert.equal(calculateApplianceMonthlyKwh(1000, 2, 1), 60);
  assert.equal(estimateApplianceMonthlyPKR(100, false), 2300);
  assert.equal(estimateApplianceMonthlyPKR(100, true), 4850);
});
