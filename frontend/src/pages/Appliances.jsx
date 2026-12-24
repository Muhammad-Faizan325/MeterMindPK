import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PlugZap, Plus, Sparkles, Trash2, Zap } from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import { Skeleton } from '../components/Skeleton';
import {
  PROTECTED_SLAB_LIMIT,
  calculateApplianceMonthlyKwh,
  estimateApplianceMonthlyPKR,
  formatPKR,
} from '../utils/tariffCalc';
import { TARIFF_CONFIG } from '../config/tariffConfig';

const PRESETS = [
  { name: '1.5T Inverter AC', watts: 1350, hoursPerDay: 4, quantity: 1 },
  { name: 'Water Motor (1 HP)', watts: 750, hoursPerDay: 0.5, quantity: 1 },
  { name: 'Refrigerator', watts: 180, hoursPerDay: 14, quantity: 1 },
  { name: 'Electric Iron', watts: 1000, hoursPerDay: 0.5, quantity: 1 },
];

export default function Appliances() {
  const { appliances, metrics, loadingData, addAppliance, deleteAppliance } = useEnergy();

  const [name, setName] = useState('');
  const [watts, setWatts] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [applianceError, setApplianceError] = useState('');

  const isUnprotected = metrics.status === 'danger';

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !watts || !hoursPerDay) return;
    setApplianceError('');
    try {
      await addAppliance({
        name,
        watts: Number(watts),
        hoursPerDay: Number(hoursPerDay),
        quantity: Number(quantity) || 1,
      });
      setName('');
      setWatts('');
      setHoursPerDay('');
      setQuantity('1');
    } catch (err) {
      setApplianceError(err.message || 'Failed to add appliance.');
    }
  };

  const previewKwh = calculateApplianceMonthlyKwh(
    Number(watts) || 0,
    Number(hoursPerDay) || 0,
    Number(quantity) || 1
  );

  const totalEstimatedPKR = estimateApplianceMonthlyPKR(
    metrics.totalApplianceMonthlyKwh,
    isUnprotected
  );

  // Ranked Savings Actions: highest-to-lowest estimated monthly PKR savings
  const rankedSavings = useMemo(() => {
    return appliances
      .map((item) => {
        const monthlyKwh = calculateApplianceMonthlyKwh(
          item.watts,
          item.hoursPerDay,
          item.quantity
        );
        // Practical habit: cut runtime by 25% (or 1.5 hrs/day on high-wattage AC/Iron)
        const cutRatio = item.watts >= 700 ? 0.3 : 0.2;
        const savedKwh = Math.round(monthlyKwh * cutRatio * 10) / 10;
        const savedPKR = estimateApplianceMonthlyPKR(savedKwh, isUnprotected);
        const habitTip =
          item.watts >= 1000
            ? `Reduce ${item.name} by ${Math.round(item.hoursPerDay * cutRatio * 10) / 10} hrs/day (or raise AC to 26°C)`
            : item.watts >= 500
            ? `Shift ${item.name} to peak solar (11 AM–3 PM)`
            : `Turn off ${item.name} when room is unoccupied (-20% runtime)`;

        return {
          id: item.id,
          name: item.name,
          savedKwh,
          savedPKR,
          habitTip,
        };
      })
      .sort((a, b) => b.savedPKR - a.savedPKR);
  }, [appliances, isUnprotected]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Appliance Load Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Model monthly kWh & PKR impact before your KE bill crosses 200 units
          </p>
        </div>

        <div className="glass-card flex items-center gap-4 rounded-2xl px-4 py-3">
          <div>
            <span className="block text-[11px] text-slate-400">Total Monthly Load</span>
            <span className="tabular-nums text-lg font-bold text-white">
              {metrics.totalApplianceMonthlyKwh} kWh
            </span>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div>
            <span className="block text-[11px] text-slate-400">Est. Cost Impact</span>
            <span className="tabular-nums text-lg font-bold text-emerald-400">
              {formatPKR(totalEstimatedPKR)}
            </span>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <Link
            to="/#cliff-simulator"
            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300"
          >
            Simulate 201 Cliff <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Add Appliance Form */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-white">Add Appliance</h2>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setName(preset.name);
                  setWatts(String(preset.watts));
                  setHoursPerDay(String(preset.hoursPerDay));
                  setQuantity(String(preset.quantity));
                }}
                className="rounded-full border border-white/10 bg-[#0B0F19]/80 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
              >
                + {preset.name}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-400">
              Appliance Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. 1.5T Inverter AC"
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-400">Watts (W)</label>
            <input
              type="number"
              required
              min="1"
              value={watts}
              onChange={(e) => setWatts(e.target.value)}
              placeholder="1350"
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white tabular-nums placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-400">Hours / Day</label>
            <input
              type="number"
              required
              min="0.1"
              max="24"
              step="0.1"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(e.target.value)}
              placeholder="4"
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white tabular-nums placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-400">Quantity</label>
            <input
              type="number"
              min="1"
              max="50"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </form>

        {applianceError && (
          <p className="mt-3 rounded-xl border border-[#EF4444]/40 bg-[#68000A]/70 px-3.5 py-2 text-xs text-red-200">
            {applianceError}
          </p>
        )}

        {previewKwh > 0 && (
          <p className="mt-3 text-xs text-slate-400">
            Live preview:{' '}
            <span className="tabular-nums font-semibold text-emerald-400">
              {previewKwh} kWh/month
            </span>{' '}
            (≈{' '}
            <span className="tabular-nums font-semibold text-white">
              {formatPKR(estimateApplianceMonthlyPKR(previewKwh, isUnprotected))}
            </span>
            /mo)
          </p>
        )}
      </section>

      {/* Appliance List */}
      <section className="glass-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Active Household Appliances ({appliances.length})
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">
            Slab budget: {metrics.totalApplianceMonthlyKwh} / {PROTECTED_SLAB_LIMIT} kWh
          </span>
        </div>

        {/* Budget Progress Bar */}
        <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-white/5">
          <div
            className={`h-full rounded-full transition-all ${
              metrics.totalApplianceMonthlyKwh > PROTECTED_SLAB_LIMIT
                ? 'bg-red-500'
                : metrics.totalApplianceMonthlyKwh >=
                  PROTECTED_SLAB_LIMIT * TARIFF_CONFIG.cautionThresholdRatio
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            style={{
              width: `${Math.min(
                100,
                (metrics.totalApplianceMonthlyKwh / PROTECTED_SLAB_LIMIT) * 100
              )}%`,
            }}
          />
        </div>

        {loadingData ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : appliances.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 py-12 text-center">
            <PlugZap className="h-8 w-8 text-slate-500" />
            <p className="mt-3 text-sm font-medium text-slate-300">
              No appliances added yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              No appliances added yet — Add your AC, fan, or fridge to predict your
              monthly bill.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {appliances.map((item) => {
              const monthlyKwh = calculateApplianceMonthlyKwh(
                item.watts,
                item.hoursPerDay,
                item.quantity
              );
              const monthlyPkr = estimateApplianceMonthlyPKR(monthlyKwh, isUnprotected);

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-[#0B0F19]/70 p-4 transition hover:border-white/10"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                      <Zap className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-white">
                        {item.name}
                        {item.quantity > 1 && (
                          <span className="ml-1.5 rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] text-slate-300">
                            ×{item.quantity}
                          </span>
                        )}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {item.watts}W • {item.hoursPerDay} hrs/day
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 pl-3">
                    <div className="text-right">
                      <p className="tabular-nums text-sm font-bold text-white">
                        {monthlyKwh} kWh
                      </p>
                      <p className="tabular-nums text-xs font-medium text-emerald-400">
                        {formatPKR(monthlyPkr)}/mo
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteAppliance(item.id)}
                      className="rounded-lg p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      {/* Ranked Savings Actions */}
      {rankedSavings.length > 0 && (
        <section className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#003824] text-[#10B981]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  Top Money-Saving Changes
                </h2>
                <p className="text-xs text-slate-400">
                  Ranked highest-to-lowest by estimated monthly PKR savings
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {rankedSavings.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-[#293040] bg-[#141B2B] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#003824] text-xs font-bold text-[#10B981] tabular-nums">
                    #{idx + 1}
                  </span>
                  <p className="text-xs font-medium text-slate-200 sm:text-sm">
                    {item.habitTip}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="tabular-nums text-sm font-bold text-[#10B981]">
                    Save {formatPKR(item.savedPKR)}/mo
                  </span>
                  <span className="ml-2 tabular-nums text-xs text-slate-400">
                    (-{item.savedKwh} kWh)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
