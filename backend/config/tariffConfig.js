/**
 * Single source of truth for K-Electric (KE) tariff rates, slab limits,
 * and protected-status rules (Backend).
 */
const TARIFF_CONFIG = {
  protectedSlabLimit: 200,
  watchThresholdUnits: 140,
  cautionThresholdRatio: 0.75,
  tier2ApproxMaxBillPKR: 4600,
  unprotectedBaseCliffPKR: 10500,
};

module.exports = TARIFF_CONFIG;
