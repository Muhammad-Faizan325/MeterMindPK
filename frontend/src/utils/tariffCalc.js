/**
 * K-Electric (KE) Tariff & 200-Unit Protected Slab Calculator
 * Helps Karachi households avoid the >200-unit unprotected slab cliff.
 */

export const PROTECTED_SLAB_LIMIT = 200;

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
 * Estimate monthly K-Electric bill in PKR.
 * Reflects KE's sharp tariff cliff:
 * - Protected (<= 200 units): ~Rs. 18–23/unit effective -> max ~Rs. 4,600
 * - Unprotected (> 200 units): All units re-rated at higher non-protected slabs + surcharges -> Rs. 10,500+
 */
export function estimateBillPKR(units) {
  const u = Math.max(0, Number(units) || 0);
  if (u === 0) return 0;

  if (u <= 100) {
    // Protected 1-100 slab + fixed/taxes
    return Math.round(u * 17.5 + 250);
  }

  if (u <= 200) {
    // Protected 101-200 slab: capped around ~Rs. 4,600 at 200 units
    const first100 = 100 * 17.5;
    const nextUnits = (u - 100) * 24.5;
    return Math.round(first100 + nextUnits + 400);
  }

  // Unprotected cliff (>200 units): loses protected status retroactively
  // Jumps sharply to ~Rs. 10,500+ at 201 units and scales steeply thereafter
  const baseCliff = 10500;
  const extraUnits = u - 201;
  return Math.round(baseCliff + extraUnits * 48.5);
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
  const rate = isUnprotected ? 48.5 : 23.0;
  return Math.round((Number(monthlyKwh) || 0) * rate);
}

/**
 * Project how many days until the 200-unit slab is crossed at the current burn rate,
 * and return a human-readable projected crossing date string.
 */
export function projectSlabCrossing(
  unitsUsed,
  dailyBurnRate,
  daysRemaining,
  limit = PROTECTED_SLAB_LIMIT
) {
  const remainingUnits = limit - (Number(unitsUsed) || 0);

  if (remainingUnits <= 0) {
    return {
      willCross: true,
      alreadyCrossed: true,
      daysUntilCross: 0,
      projectedEndUnits: Math.round(unitsUsed + dailyBurnRate * daysRemaining),
      label: 'Slab Crossed',
    };
  }

  if (dailyBurnRate <= 0) {
    return {
      willCross: false,
      alreadyCrossed: false,
      daysUntilCross: Infinity,
      projectedEndUnits: unitsUsed,
      label: 'Safe (No usage)',
    };
  }

  const daysUntilCross = remainingUnits / dailyBurnRate;
  const projectedEndUnits = Math.round(unitsUsed + dailyBurnRate * daysRemaining);
  const willCross = daysUntilCross <= daysRemaining;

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
 * Get visual status tier ('safe' | 'caution' | 'danger') for the 200-unit shield.
 */
export function getShieldStatus(unitsUsed, limit = PROTECTED_SLAB_LIMIT) {
  const ratio = (Number(unitsUsed) || 0) / limit;
  if (ratio > 1) return 'danger';
  if (ratio >= 0.75) return 'caution';
  return 'safe';
}

/**
 * Format a number as Pakistani Rupees (PKR).
 */
export function formatPKR(amount) {
  const num = Math.round(Number(amount) || 0);
  return `Rs. ${num.toLocaleString('en-PK')}`;
}
