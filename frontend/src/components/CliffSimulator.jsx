import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Flame,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import {
  PROTECTED_SLAB_LIMIT,
  calculateApplianceMonthlyKwh,
  estimateBillPKR,
  formatPKR,
  projectSlabCrossing,
} from '../utils/tariffCalc';

export default function CliffSimulator() {
  const { metrics, appliances, solarData } = useEnergy();

  const defaultAcHours = useMemo(() => {
    const ac = appliances.find((a) => /ac|air/i.test(a.name));
    return ac ? Math.min(12, Number(ac.hoursPerDay) || 0) : 0;
  }, [appliances]);

  const defaultSolarOffset = useMemo(() => {
    if (!solarData?.generatedTodayKwh) return 0;
    const baseDraw = Math.max(8, metrics.burnRate || 10);
    return Math.min(85, Math.round((solarData.generatedTodayKwh / baseDraw) * 35));
  }, [solarData, metrics.burnRate]);

  const [extraAcHours, setExtraAcHours] = useState(defaultAcHours);
  const [motorDays, setMotorDays] = useState(
    Math.min(5, Math.max(0, metrics.daysRemaining || 5))
  );
  const [solarOffsetPct, setSolarOffsetPct] = useState(defaultSolarOffset);
  const [showPlan, setShowPlan] = useState(false);

  const sim = useMemo(() => {
    const daysRem = Math.max(1, metrics.daysRemaining || 10);
    const currentUnits = metrics.unitsUsed || 0;
    const baseDaily = metrics.hasReading ? metrics.burnRate : 0;

    // Extra AC load (~1.35 kW) + Water Motor/Laundry (~0.9 kWh per active day)
    const acDailyKwh = extraAcHours * 1.35;
    const motorTotalKwh = motorDays * 0.9;
    const rawRemainingKwh = (baseDaily + acDailyKwh) * daysRem + motorTotalKwh;
    const netRemainingKwh = rawRemainingKwh * (1 - solarOffsetPct / 100);

    const projectedUnits = Math.round((currentUnits + netRemainingKwh) * 10) / 10;
    const effectiveDailyRate =
      Math.round((netRemainingKwh / daysRem) * 10) / 10;

    const isBreach = projectedUnits > PROTECTED_SLAB_LIMIT;
    const overUnits = Math.max(
      0,
      Math.round((projectedUnits - PROTECTED_SLAB_LIMIT) * 10) / 10
    );

    const projectedBill = estimateBillPKR(projectedUnits);
    const safeMaxBill = estimateBillPKR(PROTECTED_SLAB_LIMIT);
    const pkrLost = Math.max(0, projectedBill - safeMaxBill);

    const crossing = projectSlabCrossing(
      currentUnits,
      effectiveDailyRate,
      daysRem,
      PROTECTED_SLAB_LIMIT
    );

    const breachDayNumber = crossing.willCross
      ? Math.min(
          30,
          Math.ceil((metrics.daysElapsed || 1) + (crossing.daysUntilCross || 0))
        )
      : null;

    return {
      projectedUnits,
      effectiveDailyRate,
      isBreach,
      overUnits,
      projectedBill,
      safeMaxBill,
      pkrLost,
      breachDayNumber,
      daysRem,
    };
  }, [
    metrics.daysRemaining,
    metrics.daysElapsed,
    metrics.unitsUsed,
    metrics.burnRate,
    metrics.hasReading,
    extraAcHours,
    motorDays,
    solarOffsetPct,
  ]);

  const survivalSteps = useMemo(() => {
    if (!sim.isBreach) return [];
    const kwhToCut = Math.max(1, Math.ceil(sim.overUnits));
    const daysRem = sim.daysRem;
    const dailyCutNeeded = Math.round((kwhToCut / daysRem) * 10) / 10;

    const sortedByWatts = [...appliances].sort(
      (a, b) => Number(b.watts) - Number(a.watts)
    );
    const topItem = sortedByWatts[0];

    const steps = [];
    if (topItem && topItem.watts > 0) {
      const kw = (topItem.watts * (topItem.quantity || 1)) / 1000;
      const hrsToCut = Math.min(
        Number(topItem.hoursPerDay) || 4,
        Math.max(0.5, Math.round((dailyCutNeeded / kw) * 10) / 10)
      );
      const monthlySaved = Math.round(
        calculateApplianceMonthlyKwh(topItem.watts, hrsToCut, topItem.quantity || 1)
      );
      steps.push(
        `Cut ${topItem.name} by ${hrsToCut} hrs/day → saves ~${monthlySaved} kWh/mo`
      );
    } else {
      steps.push(
        `Trim heavy AC/iron runtime by ${Math.max(
          0.5,
          Math.round((dailyCutNeeded / 1.35) * 10) / 10
        )} hrs/day to save ${kwhToCut} kWh`
      );
    }

    steps.push(
      `Shift water motor & laundry (${motorDays} days) to peak solar (11 AM–3 PM) to avoid KE grid draw`
    );
    steps.push(
      `Cap daily grid consumption at ${metrics.safeDailyAllowance || 4.5} kWh/day for the next ${daysRem} days to save ${formatPKR(sim.pkrLost)}`
    );

    return steps;
  }, [sim, appliances, motorDays, metrics.safeDailyAllowance]);

  const handleSendToAgent = () => {
    const prompt = `My What-If simulation projects ${sim.projectedUnits} units (${sim.overUnits} over the 200-unit KE cliff, costing ${formatPKR(sim.pkrLost)} extra). Here is my survival plan:\n${survivalSteps
      .map((s, i) => `${i + 1}. ${s}`)
      .join('\n')}\nGive me practical advice in English or Roman Urdu to stick to this plan.`;

    window.dispatchEvent(
      new CustomEvent('metermind:ask-agent', { detail: { prompt } })
    );
  };

  return (
    <section
      id="cliff-simulator"
      className="glass-card rounded-2xl border border-white/5 bg-[#111827] p-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#003824] text-[#10B981]">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              &ldquo;What-If 201&rdquo; Cliff-Edge Simulator
            </h2>
            <p className="text-xs text-slate-400">
              Test AC, water motor &amp; solar changes before crossing KE&apos;s 200-unit cliff
            </p>
          </div>
        </div>

        {/* Dynamic Status Flip Badge */}
        {sim.isBreach ? (
          <div className="inline-flex animate-pulse items-center gap-2 rounded-full border border-[#EF4444]/40 bg-[#68000A] px-3.5 py-1.5 text-xs font-bold text-[#EF4444] tabular-nums">
            <ShieldAlert className="h-4 w-4" />
            <span>CLIFF BREACH: +{sim.overUnits} units over limit</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#003824] px-3.5 py-1.5 text-xs font-bold text-[#10B981]">
            <ShieldCheck className="h-4 w-4" />
            <span>Protected Status SAFE</span>
          </div>
        )}
      </div>

      {/* Main Grid: Sliders + Live Impact */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sliders */}
        <div className="space-y-5 lg:col-span-7">
          {/* Slider 1: Extra AC Hours */}
          <div className="rounded-xl border border-[#293040] bg-[#141B2B] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                Extra AC / Heavy Load Hours per Day
              </span>
              <span className="tabular-nums font-bold text-[#F59E0B]">
                {extraAcHours} hrs/day
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="12"
              step="0.5"
              value={extraAcHours}
              onChange={(e) => setExtraAcHours(Number(e.target.value))}
              className="mt-3 h-1.5 w-full cursor-pointer accent-[#10B981]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500 tabular-nums">
              <span>0 hrs</span>
              <span>6 hrs</span>
              <span>12 hrs</span>
            </div>
          </div>

          {/* Slider 2: Water Motor / Laundry Days */}
          <div className="rounded-xl border border-[#293040] bg-[#141B2B] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                Water Motor / Laundry Days Left
              </span>
              <span className="tabular-nums font-bold text-white">
                {motorDays} days
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="15"
              step="1"
              value={motorDays}
              onChange={(e) => setMotorDays(Number(e.target.value))}
              className="mt-3 h-1.5 w-full cursor-pointer accent-[#10B981]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500 tabular-nums">
              <span>0 days</span>
              <span>7 days</span>
              <span>15 days</span>
            </div>
          </div>

          {/* Slider 3: Solar Offset % */}
          <div className="rounded-xl border border-[#293040] bg-[#141B2B] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                Daytime Solar Offset %
              </span>
              <span className="tabular-nums font-bold text-[#10B981]">
                {solarOffsetPct}% offset
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={solarOffsetPct}
              onChange={(e) => setSolarOffsetPct(Number(e.target.value))}
              className="mt-3 h-1.5 w-full cursor-pointer accent-[#F59E0B]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500 tabular-nums">
              <span>0% (Grid only)</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
        </div>

        {/* Real-Time Impact Preview */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
          <div
            className={`rounded-2xl border p-5 transition-colors ${
              sim.isBreach
                ? 'border-[#EF4444]/40 bg-[#68000A]/75'
                : 'border-[#10B981]/30 bg-[#003824]/75'
            }`}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              Projected Month-End Units
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={`tabular-nums text-4xl font-extrabold ${
                  sim.isBreach ? 'text-[#EF4444]' : 'text-[#10B981]'
                }`}
              >
                {sim.projectedUnits}
              </span>
              <span className="tabular-nums text-sm text-slate-300">
                / 200 kWh limit
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <span className="block text-[11px] text-slate-300">Projected Bill</span>
                <span className="tabular-nums text-lg font-bold text-white">
                  {formatPKR(sim.projectedBill)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-300">
                  {sim.isBreach ? 'PKR Lost to Cliff' : 'Protected Max'}
                </span>
                <span
                  className={`tabular-nums text-lg font-bold ${
                    sim.isBreach ? 'text-[#EF4444]' : 'text-[#10B981]'
                  }`}
                >
                  {sim.isBreach ? `-${formatPKR(sim.pkrLost)}` : formatPKR(sim.safeMaxBill)}
                </span>
              </div>
            </div>

            {/* Projected Breach Date */}
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#0B0F19]/60 px-3 py-2 text-xs">
              {sim.isBreach ? (
                <>
                  <Flame className="h-4 w-4 shrink-0 text-[#EF4444]" />
                  <span className="text-red-200">
                    At this pace, you cross 200 units on{' '}
                    <strong className="tabular-nums text-white">
                      Day {sim.breachDayNumber}
                    </strong>{' '}
                    (triggers 6-month unprotected slab penalty).
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <span className="text-emerald-100">
                    Safe through Day 30 at{' '}
                    <strong className="tabular-nums text-white">
                      {sim.effectiveDailyRate} kWh/day
                    </strong>
                    .
                  </span>
                </>
              )}
            </div>
          </div>

          {/* One-Click Auto-Fix CTA */}
          {sim.isBreach && (
            <button
              type="button"
              onClick={() => setShowPlan(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-[#10B981]/25 transition hover:bg-emerald-400"
            >
              <Sparkles className="h-4 w-4" />
              Generate Survival Plan
            </button>
          )}
        </div>
      </div>

      {/* 3-Step Auto Cutback Survival Plan */}
      {sim.isBreach && showPlan && (
        <div className="mt-6 rounded-2xl border border-[#10B981]/35 bg-[#003824]/50 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
              <h3 className="text-sm font-bold text-white">
                3-Step Cutback Plan to Save {formatPKR(sim.pkrLost)}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSendToAgent}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#10B981]/40 bg-[#111827] px-3.5 py-2 text-xs font-semibold text-[#10B981] transition hover:bg-[#141B2B]"
            >
              <Bot className="h-3.5 w-3.5" />
              Send to AI Agent
            </button>
          </div>

          <ol className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {survivalSteps.map((step, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-[#293040] bg-[#111827] p-3.5 text-xs leading-relaxed text-slate-200"
              >
                <span className="mb-1 block font-bold text-[#10B981] tabular-nums">
                  Step {idx + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
