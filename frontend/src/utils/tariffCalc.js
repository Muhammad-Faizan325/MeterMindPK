import { TARIFF_CONFIG } from '../config/tariffConfig.js';

/**
 * K-Electric (KE) Tariff & 200-Unit Protected Slab Calculator
 * Helps Karachi households avoid the >200-unit unprotected slab cliff.
 */

export const PROTECTED_SLAB_LIMIT = TARIFF_CONFIG.protectedSlabLimit;

/**
 * Calculate total units consumed between previous and current meter readings.
 */
export function calculateUnits(currentReading, prevReading) {
  const current = Number(currentReading) || 0;
  const prev = Number(prevReading) || 0;
  return Math.max(0, Math.round((current - prev) * 10) / 10);
}

/**
 * Calculate average daily kWh burn rate over elapsed billing days.
 */
export function calculateDailyBurnRate(unitsUsed, daysElapsed) {
  const days = Math.max(1, Number(daysElapsed) || 1);
  const units = Math.max(0, Number(unitsUsed) || 0);
  return Math.round((units / days) * 10) / 10;
}

/**
 * Calculate safe daily kWh allowance to stay at or below the slab limit.
 */
export function calculateSafeDailyAllowance(
  unitsUsed,
  daysRemaining,
  limit = PROTECTED_SLAB_LIMIT
) {
  const remainingUnits = Math.max(0, limit - (Number(unitsUsed) || 0));
  const days = Math.max(1, Number(daysRemaining) || 1);
  return Math.round((remainingUnits / days) * 10) / 10;
}

/**
 * Estimate monthly K-Electric bill in PKR using TARIFF_CONFIG.
 */
export function estimateBillPKR(units) {
  const u = Math.max(0, Number(units) || 0);
  if (u === 0) return 0;

  const { tier1, tier2, unprotected } = TARIFF_CONFIG;

  if (u <= tier1.maxUnits) {
    return Math.round(u * tier1.ratePKR + tier1.fixedChargePKR);
  }

  if (u <= tier2.maxUnits) {
    const firstTier = tier1.maxUnits * tier1.ratePKR;
    const nextUnits = (u - tier1.maxUnits) * tier2.ratePKR;
    return Math.round(firstTier + nextUnits + tier2.fixedChargePKR);
  }

  const extraUnits = u - unprotected.cliffStartUnits;
  return Math.round(unprotected.baseCliffPKR + extraUnits * unprotected.marginalRatePKR);
}

/**
 * Calculate monthly kWh consumption for an appliance.
 * Formula: (watts * hoursPerDay * 30 * quantity) / 1000
 */
export function calculateApplianceMonthlyKwh(watts, hoursPerDay, quantity = 1) {
  const w = Math.max(0, Number(watts) || 0);
  const h = Math.max(0, Number(hoursPerDay) || 0);
  const q = Math.max(1, Number(quantity) || 1);
  return Math.round(((w * h * 30 * q) / 1000) * 10) / 10;
}

/**
 * Estimate monthly PKR impact of an appliance based on whether household is in protected or unprotected tier.
 */
export function estimateApplianceMonthlyPKR(monthlyKwh, isUnprotected = false) {
  const { protectedPKRPerKwh, unprotectedPKRPerKwh } = TARIFF_CONFIG.applianceRates;
  const rate = isUnprotected ? unprotectedPKRPerKwh : protectedPKRPerKwh;
  return Math.round((Number(monthlyKwh) || 0) * rate);
}

/**
 * Project how many days until the protected slab limit is crossed (> limit, not <= limit).
 */
export function projectSlabCrossing(
  unitsUsed,
  dailyBurnRate,
  daysRemaining,
  limit = PROTECTED_SLAB_LIMIT
) {
  const u = Number(unitsUsed) || 0;
  const remainingUnits = limit - u;

  // Strictly > limit (e.g., 201+ is crossed; 199 and 200 are NOT crossed)
  if (u > limit) {
    return {
      willCross: true,
      alreadyCrossed: true,
      daysUntilCross: 0,
      projectedEndUnits: Math.round(u + dailyBurnRate * daysRemaining),
      label: 'Slab Crossed',
    };
  }

  if (dailyBurnRate <= 0) {
    return {
      willCross: false,
      alreadyCrossed: false,
      daysUntilCross: Infinity,
      projectedEndUnits: u,
      label: 'Safe this cycle',
    };
  }

  const daysUntilCross = remainingUnits / dailyBurnRate;
  const projectedEndUnits = Math.round(u + dailyBurnRate * daysRemaining);
  const willCross = projectedEndUnits > limit;

  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + Math.ceil(daysUntilCross));
  const formattedDate = targetDate.toLocaleDateString('en-PK', {
    month: 'short',
    day: 'numeric',
  });

  return {
    willCross,
    alreadyCrossed: false,
    daysUntilCross: Math.round(daysUntilCross * 10) / 10,
    projectedEndUnits,
    label: willCross ? `Crosses ~${formattedDate}` : 'Safe this cycle',
  };
}

/**
 * Get visual status tier ('safe' | 'caution' | 'danger') for the protected slab shield.
 */
export function getShieldStatus(unitsUsed, limit = PROTECTED_SLAB_LIMIT) {
  const u = Number(unitsUsed) || 0;
  if (u > limit) return 'danger';
  const ratio = u / limit;
  if (ratio >= TARIFF_CONFIG.cautionThresholdRatio) return 'caution';
  return 'safe';
}

/**
 * Format a number as Pakistani Rupees (PKR).
 */
export function formatPKR(amount) {
  const num = Math.round(Number(amount) || 0);
  return `Rs. ${num.toLocaleString('en-PK')}`;
}
