import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Flame,
  Gauge,
  PlugZap,
  ShieldPlus,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import ShieldGauge from '../components/ShieldGauge';
import MeterScanner from '../components/MeterScanner';
import SolarChart from '../components/SolarChart';
import CliffSimulator from '../components/CliffSimulator';
import { ShieldHeroSkeleton, Skeleton } from '../components/Skeleton';
import {
  calculateApplianceMonthlyKwh,
  estimateApplianceMonthlyPKR,
  formatPKR,
} from '../utils/tariffCalc';

export default function Dashboard() {
  const {
    currentReading,
    prevReading,
    billingDay,
    appliances,
    solarData,
    metrics,
    loadingData,
    updateMeterReading,
  } = useEnergy();

  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [prevInput, setPrevInput] = useState('');
  const [dayInput, setDayInput] = useState('1');
  const [readingError, setReadingError] = useState('');

  const handleQuickReadingUpdate = (e) => {
    e.preventDefault();
    setReadingError('');
    const val = Number(manualInput);
    if (Number.isNaN(val) || val < 0) {
      setReadingError('Please enter a valid non-negative kWh reading.');
      return;
    }

    if (!metrics.hasReading) {
      const prevVal = prevInput !== '' ? Number(prevInput) : 0;
      const dayVal = Number(dayInput) || 1;
      if (val < prevVal) {
        setReadingError(
          `Current reading (${val} kWh) cannot be lower than previous reading (${prevVal} kWh).`
        );
        return;
      }
      updateMeterReading(val, 'manual', prevVal, dayVal);
      setManualModalOpen(false);
    } else {
      const minPrev = prevReading ?? 0;
      if (val < minPrev) {
        setReadingError(
          `Current reading (${val} kWh) cannot be lower than previous reading (${minPrev} kWh).`
        );
        return;
      }
      updateMeterReading(val, 'manual');
    }
    setManualInput('');
  };

  const isDanger = metrics.status === 'danger';
  const isCaution = metrics.status === 'caution';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            200-Unit Slab Shield
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Karachi K-Electric cycle monitor • Day{' '}
            <span className="tabular-nums font-semibold text-slate-200">
              {metrics.daysElapsed}
            </span>{' '}
            of 30 ({metrics.daysRemaining} days left)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
        >
          <Camera className="h-4 w-4" />
          Scan Meter Photo
        </button>
      </div>

      {/* Hero 200-Unit Shield Card */}
      <section className="glass-card rounded-2xl p-6">
        {loadingData ? (
          <ShieldHeroSkeleton />
        ) : !metrics.hasReading ? (
          <div className="flex flex-col items-center py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
              <ShieldPlus className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-white">
              Activate Your 200-Unit Shield
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">
              No meter reading yet — Scan your meter photo or enter your reading manually
              to activate the 200-Unit Shield.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <Camera className="h-4 w-4" />
                Scan Meter Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setReadingError('');
                  setManualModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-[#293040] bg-[#141B2B] px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-[#1e293b]"
              >
                Enter Reading Manually (Optional)
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left: Gauge */}
            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <ShieldGauge
                unitsUsed={metrics.unitsUsed}
                limit={metrics.slabLimit}
                status={metrics.status}
              />
              <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
                <span>
                  Prev:{' '}
                  <strong className="tabular-nums text-slate-200">{prevReading}</strong>
                </span>
                <span>•</span>
                <span>
                  Current:{' '}
                  <strong className="tabular-nums text-slate-200">
                    {currentReading}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Day:{' '}
                  <strong className="tabular-nums text-slate-200">{billingDay}</strong>
                </span>
              </div>
            </div>

            {/* Right: Key Metrics & Cliff Warning */}
            <div className="space-y-5 lg:col-span-7">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="flex flex-col justify-between rounded-xl border border-[#293040] bg-[#141B2B] p-3.5">
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-slate-400">
                    <Flame className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                    <span>Burn Rate</span>
                  </div>
                  <p className="mt-2 tabular-nums text-lg font-bold text-white whitespace-nowrap">
                    {metrics.burnRate}
                    <span className="ml-1 text-xs font-normal text-slate-400">kWh/d</span>
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#293040] bg-[#141B2B] p-3.5">
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-slate-400">
                    <Gauge className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>Safe Budget</span>
                  </div>
                  <p className="mt-2 tabular-nums text-lg font-bold text-[#10B981] whitespace-nowrap">
                    {metrics.safeDailyAllowance}
                    <span className="ml-1 text-xs font-normal text-slate-400">kWh/d</span>
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#293040] bg-[#141B2B] p-3.5">
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-slate-400">
                    <TrendingUp className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>Est. Bill</span>
                  </div>
                  <p className="mt-2 tabular-nums text-lg font-bold text-white whitespace-nowrap">
                    {formatPKR(metrics.estimatedBill)}
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#293040] bg-[#141B2B] p-3.5">
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-slate-400">
                    <AlertTriangle
                      className={`h-3.5 w-3.5 shrink-0 ${
                        metrics.crossing.willCross ? 'text-[#EF4444]' : 'text-[#10B981]'
                      }`}
                    />
                    <span>Projection</span>
                  </div>
                  <div className="mt-2">
                    <p
                      className={`text-sm font-bold leading-tight ${
                        metrics.crossing.willCross ? 'text-[#EF4444]' : 'text-[#10B981]'
                      }`}
                    >
                      {metrics.crossing.label}
                    </p>
                    <p className="mt-0.5 tabular-nums text-[11px] text-slate-400 whitespace-nowrap">
                      ~{metrics.crossing.projectedEndUnits} kWh end
                    </p>
                  </div>
                </div>
              </div>

              {/* KE Cliff Alert Banner */}
              <div
                className={`rounded-xl border p-4 ${
                  isDanger
                    ? 'border-[#EF4444]/40 bg-[#68000A]'
                    : isCaution || metrics.crossing.willCross
                    ? 'border-[#F59E0B]/35 bg-[#472A00]'
                    : 'border-[#10B981]/30 bg-[#003824]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isDanger
                        ? 'text-red-400'
                        : isCaution || metrics.crossing.willCross
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  />
                  <div className="text-xs leading-relaxed">
                    {isDanger ? (
                      <p className="text-red-200">
                        <strong>Unprotected Slab Active:</strong> You crossed 200 units. KE
                        re-rates all units to the unprotected tier (~Rs. 10,500+ cliff).
                        Shift heavy loads to solar immediately.
                      </p>
                    ) : metrics.crossing.willCross ? (
                      <p className="text-amber-100">
                        <strong>Cliff Warning:</strong> At{' '}
                        <span className="tabular-nums font-semibold">
                          {metrics.burnRate} kWh/day
                        </span>
                        , you are projected to hit{' '}
                        <span className="tabular-nums font-semibold">
                          {metrics.crossing.projectedEndUnits} units
                        </span>{' '}
                        ({formatPKR(metrics.projectedBill)}). Trim daily usage to{' '}
                        <span className="tabular-nums font-semibold text-emerald-300">
                          {metrics.safeDailyAllowance} kWh/day
                        </span>{' '}
                        to stay under Rs. 4,600.
                      </p>
                    ) : (
                      <p className="text-emerald-100">
                        <strong>On Track for Protected Tier:</strong> Keep daily grid usage
                        under{' '}
                        <span className="tabular-nums font-semibold">
                          {metrics.safeDailyAllowance} kWh/day
                        </span>{' '}
                        for the next {metrics.daysRemaining} days to lock in a protected bill
                        under Rs. 4,600.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Manual Meter Input */}
              <form
                onSubmit={handleQuickReadingUpdate}
                className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
              >
                <input
                  type="number"
                  value={manualInput}
                  onChange={(e) => {
                    setReadingError('');
                    setManualInput(e.target.value);
                  }}
                  placeholder={`Update meter reading (current: ${currentReading} kWh)`}
                  className="flex-1 rounded-xl border border-[#293040] bg-[#141B2B] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-[#10B981] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!manualInput}
                  className="rounded-xl border border-[#293040] bg-[#141B2B] px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#10B981]/50 hover:bg-[#1e293b] disabled:opacity-40"
                >
                  Log Reading
                </button>
              </form>
              {readingError && (
                <p className="rounded-xl border border-[#EF4444]/40 bg-[#68000A]/70 px-3.5 py-2 text-xs text-red-200">
                  {readingError}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* What-If 201 Cliff-Edge Simulator */}
      <CliffSimulator />

      {/* Bottom Grid: Appliance Summary + 7-Day Solar Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Appliance Summary */}
        <section className="glass-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <PlugZap className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Appliance Load</h2>
                  <p className="text-xs text-slate-400">
                    {appliances.length} tracked •{' '}
                    <span className="tabular-nums font-semibold text-slate-200">
                      {metrics.totalApplianceMonthlyKwh} kWh/mo
                    </span>
                  </p>
                </div>
              </div>
              <Link
                to="/appliances"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loadingData ? (
              <div className="mt-5 space-y-2.5">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : appliances.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-400">
                No appliances added yet — Add your AC, fan, or fridge to predict your
                monthly bill.
              </div>
            ) : (
              <ul className="mt-5 space-y-2.5">
                {appliances.slice(0, 4).map((item) => {
                  const kwh = calculateApplianceMonthlyKwh(
                    item.watts,
                    item.hoursPerDay,
                    item.quantity
                  );
                  const pkr = estimateApplianceMonthlyPKR(kwh, isDanger);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0B0F19]/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-sm font-medium text-white">
                          {item.name}
                          {item.quantity > 1 && (
                            <span className="ml-1.5 text-xs text-slate-400">
                              ×{item.quantity}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {item.watts}W • {item.hoursPerDay}h/day
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="tabular-nums text-sm font-bold text-white">
                          {kwh} kWh
                        </p>
                        <p className="tabular-nums text-[11px] text-emerald-400">
                          {formatPKR(pkr)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* 7-Day Solar Preview */}
        <section className="glass-card rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                <Sun className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  7-Day Karachi Solar Forecast
                </h2>
                <p className="text-xs text-slate-400 tabular-nums">
                  {solarData
                    ? `${solarData.systemKw} kW system • Today: ${solarData.generatedTodayKwh} kWh generated`
                    : 'Configure your solar system size in Solar Hub'}
                </p>
              </div>
            </div>
            <Link
              to="/solar"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Solar Hub <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loadingData ? (
            <Skeleton className="h-[220px] w-full" />
          ) : solarData && solarData.forecast?.length > 0 ? (
            <SolarChart data={solarData.forecast.slice(0, 7)} height={220} />
          ) : (
            <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 p-6 text-center">
              <p className="text-xs text-slate-400">
                No solar system configured yet. Open Solar Hub and enter your kW capacity
                to view your 7-day Karachi forecast.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Meter Scanner Modal */}
      <MeterScanner isOpen={scannerOpen} onClose={() => setScannerOpen(false)} />

      {/* Optional Manual Reading Popup */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md rounded-2xl border border-[#293040] bg-[#111827] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">
              Enter Meter Reading Manually
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Optional: enter your previous and current KE meter kWh readings.
            </p>

            <form onSubmit={handleQuickReadingUpdate} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Previous Reading (kWh)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={prevInput}
                  onChange={(e) => setPrevInput(e.target.value)}
                  placeholder="e.g. 14280"
                  className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 tabular-nums focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Current Reading (kWh)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="e.g. 14422"
                  className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 tabular-nums focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Current Billing Day (1–30)
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={dayInput}
                  onChange={(e) => setDayInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-[#10B981] focus:outline-none"
                />
              </div>

              {readingError && (
                <p className="rounded-xl border border-[#EF4444]/40 bg-[#68000A]/70 px-3.5 py-2 text-xs text-red-200">
                  {readingError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="rounded-xl border border-[#293040] bg-[#141B2B] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#10B981] px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Activate Shield
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
