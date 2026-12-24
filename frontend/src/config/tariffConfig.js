/**
 * Single source of truth for K-Electric (KE) tariff rates, slab limits,
 * and protected-status rules (Frontend).
 */
export const TARIFF_CONFIG = {
  protectedSlabLimit: 200,
  cautionThresholdRatio: 0.75, // 150 units (75% of 200)
  tier1: {
    maxUnits: 100,
    ratePKR: 17.5,
    fixedChargePKR: 250,
  },
  tier2: {
    maxUnits: 200,
    ratePKR: 24.5,
    fixedChargePKR: 400,
    approxMaxBillPKR: 4600,
  },
  unprotected: {
    cliffStartUnits: 201,
    baseCliffPKR: 10500,
    marginalRatePKR: 48.5,
  },
  applianceRates: {
    protectedPKRPerKwh: 23.0,
    unprotectedPKRPerKwh: 48.5,
  },
};
