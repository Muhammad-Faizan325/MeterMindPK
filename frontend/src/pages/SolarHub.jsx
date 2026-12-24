import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CalendarCheck2,
  CheckCircle2,
  Cloud,
  CloudRain,
  CloudSun,
  RefreshCw,
  Save,
  Sun,
  Zap,
} from 'lucide-react';
import { useEnergy } from '../context/EnergyContext';
import SolarChart from '../components/SolarChart';
import { Skeleton } from '../components/Skeleton';
import {
  fetchSolarForecast,
  fetchSolarLogs,
  saveSolarLogApi,
} from '../services/api';

function WeatherIcon({ icon, className = 'h-4 w-4' }) {
  if (icon === 'rain') return <CloudRain className={`${className} text-blue-400`} />;
  if (icon === 'cloud') return <Cloud className={`${className} text-slate-400`} />;
  if (icon === 'partly-cloudy') return <CloudSun className={`${className} text-[#F59E0B]`} />;
  return <Sun className={`${className} text-[#F59E0B]`} />;
}

export default function SolarHub() {
  const {
    solarData,
    loadingData,
    setSolarCapacityKw,
    updateSolarForecast,
    updateSolarUsage,
  } = useEnergy();

  const [forecastDays, setForecastDays] = useState(7); // 7 | 14
  const [kwSetupInput, setKwSetupInput] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [forecastSource, setForecastSource] = useState(null);
  const [savingLog, setSavingLog] = useState(false);
  const [logSavedMsg, setLogSavedMsg] = useState('');
  const [recentLogs, setRecentLogs] = useState([]);

  const [genInput, setGenInput] = useState(
    solarData ? String(solarData.generatedTodayKwh) : '0'
  );
  const [usedInput, setUsedInput] = useState(
    solarData ? String(solarData.usedTodayKwh) : '0'
  );

  const systemKw = solarData?.systemKw ?? null;

  const syncForecastFromApi = useCallback(async (kw, signal) => {
    if (!kw) return;
    setSyncing(true);
    try {
      const res = await fetchSolarForecast(kw, 0.8, signal);
      const list = res?.forecast || [];
      if (list.length === 0) throw new Error('Empty forecast');

      const mapped = list.map((item) => {
        const d = new Date(item.date);
        const day = Number.isNaN(d.getTime())
          ? item.date
          : d.toLocaleDateString('en-US', { weekday: 'short' });
        const shortDate = Number.isNaN(d.getTime())
          ? item.date
          : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return {
          day,
          date: shortDate,
          kwh: item.predictedKwh,
          predictedKwh: item.predictedKwh,
          cloudCover: item.cloudCover,
          radiationSum: item.radiationSum,
          rainMm: item.rainMm,
          rainProb: item.rainProb,
          condition: item.condition,
          icon: item.icon,
        };
      });

      updateSolarForecast(mapped, mapped[0]?.kwh);
      setGenInput(String(mapped[0]?.kwh ?? 0));
      setForecastSource(res.source === 'open-meteo' ? 'open-meteo' : 'fallback');
    } catch (err) {
      if (!err.isCanceled) {
        setForecastSource('error');
      }
    } finally {
      setSyncing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!systemKw) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      syncForecastFromApi(systemKw, controller.signal);
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [systemKw, syncForecastFromApi]);

  useEffect(() => {
    const controller = new AbortController();
    fetchSolarLogs(controller.signal)
      .then((res) => {
        if (Array.isArray(res?.logs)) setRecentLogs(res.logs);
      })
      .catch(() => {
        // Ignore when offline
      });
    return () => controller.abort();
  }, []);

  const allForecast = useMemo(() => solarData?.forecast || [], [solarData?.forecast]);
  const visibleForecast = useMemo(
    () => allForecast.slice(0, forecastDays),
    [allForecast, forecastDays]
  );

  const generatedToday = solarData?.generatedTodayKwh ?? 0;
  const usedToday = solarData?.usedTodayKwh ?? 0;
  const netSurplusToday = Math.round((generatedToday - usedToday) * 10) / 10;

  const periodTotalKwh =
    Math.round(
      visibleForecast.reduce((sum, item) => sum + (Number(item.kwh) || 0), 0) * 10
    ) / 10;

  const bestSolarDay = useMemo(() => {
    if (!visibleForecast.length) return null;
    return [...visibleForecast].sort((a, b) => (b.kwh || 0) - (a.kwh || 0))[0];
  }, [visibleForecast]);

  const lowSolarDays = useMemo(
    () =>
      visibleForecast.filter(
        (d) => d.condition === 'Rainy' || d.condition === 'Cloudy'
      ),
    [visibleForecast]
  );

  const handleSetupSolar = (e) => {
    e.preventDefault();
    const val = Number(kwSetupInput);
    if (Number.isNaN(val) || val <= 0) return;
    setSolarCapacityKw(val);
    setKwSetupInput('');
  };

  const handleSaveLog = async (e) => {
    e.preventDefault();
    if (!systemKw) return;
    setSavingLog(true);
    setLogSavedMsg('');
    const payload = {
      systemKw,
      generatedToday: Number(genInput) || 0,
      usedToday: Number(usedInput) || 0,
    };

    updateSolarUsage({
      generatedTodayKwh: payload.generatedToday,
      usedTodayKwh: payload.usedToday,
    });

    try {
      const res = await saveSolarLogApi(payload);
      if (res?.log) {
        setRecentLogs((prev) => [res.log, ...prev.slice(0, 4)]);
      }
      setLogSavedMsg('Daily solar log saved.');
    } catch {
      setLogSavedMsg('Could not save log to server.');
    } finally {
      setSavingLog(false);
    }
  };

  if (loadingData && !solarData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Karachi Solar Hub
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Loading your solar configuration &amp; Karachi weather forecast...
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <Skeleton className="h-[300px] w-full" />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {Array.from({ length: 7 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!solarData) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Karachi Solar Hub
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track rooftop generation vs. household draw &amp; 14-day Open-Meteo weather forecast
          </p>
        </div>

        <section className="glass-card flex flex-col items-center rounded-2xl p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#472A00] text-[#F59E0B] ring-1 ring-[#F59E0B]/30">
            <Sun className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-white">
            Set Your Solar System Capacity
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
            Enter your rooftop solar inverter capacity in kW to generate your live 7-day
            and 14-day Karachi weather &amp; solar yield forecast.
          </p>

          <form
            onSubmit={handleSetupSolar}
            className="mt-6 flex w-full max-w-sm items-center gap-2.5"
          >
            <input
              type="number"
              required
              min="0.5"
              max="50"
              step="0.5"
              value={kwSetupInput}
              onChange={(e) => setKwSetupInput(e.target.value)}
              placeholder="e.g. 5 kW"
              className="flex-1 rounded-xl border border-[#293040] bg-[#0B0F19] px-4 py-2.5 text-sm text-white placeholder-slate-500 tabular-nums focus:border-[#F59E0B] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#F59E0B] px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              Load Forecast
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Karachi Solar Hub
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Rooftop generation vs. household draw &amp; 14-day Open-Meteo weather forecast
          </p>
        </div>

        <button
          type="button"
          onClick={() => syncForecastFromApi(systemKw)}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#472A00] px-4 py-2.5 text-sm font-semibold text-[#F59E0B] transition hover:bg-[#472A00]/80 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing Forecast...' : 'Refresh Forecast'}
        </button>
      </div>

      {forecastSource === 'open-meteo' && (
        <div className="rounded-xl border border-[#10B981]/30 bg-[#003824] px-4 py-2.5 text-xs text-[#10B981]">
          Synced live 14-day Karachi weather &amp; irradiance from Open-Meteo.
        </div>
      )}
      {forecastSource === 'fallback' && (
        <div className="rounded-xl border border-[#F59E0B]/35 bg-[#472A00] px-4 py-2.5 text-xs text-[#F59E0B]">
          Open-Meteo timed out — showing offline fallback Karachi weather forecast.
        </div>
      )}

      {/* Top Stats & System Size Input */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-5">
          <label className="block text-xs font-medium text-slate-400">
            Solar System Size (kW)
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              min="0.5"
              max="50"
              step="0.5"
              value={systemKw}
              onChange={(e) => setSolarCapacityKw(e.target.value)}
              className="w-24 rounded-xl border border-[#293040] bg-[#0B0F19] px-3 py-1.5 text-xl font-bold text-[#F59E0B] tabular-nums focus:border-[#F59E0B] focus:outline-none"
            />
            <span className="text-sm font-semibold text-slate-300">kW Peak</span>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Sun className="h-4 w-4 text-[#F59E0B]" />
            <span>Generated Today</span>
          </div>
          <p className="mt-2 tabular-nums text-2xl font-bold text-[#F59E0B]">
            {generatedToday} <span className="text-sm font-normal">kWh</span>
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Zap className="h-4 w-4 text-slate-300" />
            <span>Used Today</span>
          </div>
          <p className="mt-2 tabular-nums text-2xl font-bold text-white">
            {usedToday} <span className="text-sm font-normal">kWh</span>
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <BatteryCharging className="h-4 w-4 text-[#10B981]" />
            <span>Net Export / Surplus</span>
          </div>
          <p
            className={`mt-2 tabular-nums text-2xl font-bold ${
              netSurplusToday >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {netSurplusToday >= 0 ? `+${netSurplusToday}` : netSurplusToday}{' '}
            <span className="text-sm font-normal">kWh</span>
          </p>
        </div>
      </div>

      {/* Weather Advisory & Peak Solar Scheduling Tip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {bestSolarDay && (
          <div className="glass-card flex items-center gap-3 rounded-2xl border border-[#10B981]/30 bg-[#003824] px-5 py-4">
            <CalendarCheck2 className="h-5 w-5 shrink-0 text-[#10B981]" />
            <p className="text-xs leading-relaxed text-slate-100">
              <strong className="text-[#10B981]">Peak Solar Day:</strong>{' '}
              <span className="font-semibold text-white">
                {bestSolarDay.day} ({bestSolarDay.date})
              </span>{' '}
              leads at{' '}
              <span className="tabular-nums font-bold text-[#F59E0B]">
                {bestSolarDay.kwh} kWh
              </span>{' '}
              ({bestSolarDay.condition || 'Sunny'}). Schedule your water motor &amp; laundry
              between 11 AM – 3 PM.
            </p>
          </div>
        )}

        {lowSolarDays.length > 0 && (
          <div className="glass-card flex items-center gap-3 rounded-2xl border border-[#F59E0B]/35 bg-[#472A00] px-5 py-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#F59E0B]" />
            <p className="text-xs leading-relaxed text-amber-100">
              <strong className="text-[#F59E0B]">Weather Advisory:</strong>{' '}
              {lowSolarDays.length} Cloudy/Rainy day(s) ahead (
              {lowSolarDays
                .slice(0, 3)
                .map((d) => `${d.day} ${d.date}`)
                .join(', ')}
              ) — expect lower solar yield; rely carefully on your 200-unit KE buffer.
            </p>
          </div>
        )}
      </div>

      {/* 7-Day / 14-Day Forecast Chart */}
      <section className="glass-card rounded-2xl p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {forecastDays}-Day Solar &amp; Weather Forecast (Karachi)
            </h2>
            <p className="text-xs text-slate-400">
              Expected daily yield for your {systemKw} kW array • Amber = Sunny, Slate =
              Cloudy, Blue = Rainy
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-xl border border-[#293040] bg-[#0B0F19] p-1 text-xs">
              <button
                type="button"
                onClick={() => setForecastDays(7)}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  forecastDays === 7
                    ? 'bg-[#F59E0B] text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                7-Day
              </button>
              <button
                type="button"
                onClick={() => setForecastDays(14)}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  forecastDays === 14
                    ? 'bg-[#F59E0B] text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                14-Day
              </button>
            </div>

            <div className="text-sm font-semibold text-[#F59E0B] tabular-nums">
              Total: {periodTotalKwh} kWh
            </div>
          </div>
        </div>

        {syncing ? (
          <div className="space-y-4">
            <Skeleton className="h-[300px] w-full" />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {Array.from({ length: forecastDays }).map((_, idx) => (
                <Skeleton key={idx} className="h-24 w-full" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <SolarChart data={visibleForecast} height={300} />

            {/* Daily Weather Breakdown Cards */}
            {visibleForecast.length > 0 && (
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {visibleForecast.map((day) => (
                  <div
                    key={`${day.day}-${day.date}`}
                    className="rounded-xl border border-[#293040] bg-[#141B2B] p-3 text-center"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span className="font-semibold">{day.day}</span>
                      <span className="text-slate-400">{day.date}</span>
                    </div>

                    <div className="my-2 flex items-center justify-center gap-1.5">
                      <WeatherIcon icon={day.icon} className="h-4 w-4" />
                      <span className="text-[11px] font-medium text-slate-200">
                        {day.condition || 'Sunny'}
                      </span>
                    </div>

                    <span className="block tabular-nums text-base font-bold text-[#F59E0B]">
                      {day.kwh} kWh
                    </span>

                    <span className="mt-1 block tabular-nums text-[10px] text-slate-400">
                      Cloud {day.cloudCover ?? 0}% • Rain {day.rainProb ?? 0}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Log Today's Solar Generation */}
      <section className="glass-card rounded-2xl p-6">
        <h2 className="text-base font-bold text-white">Log Today&apos;s Solar Output</h2>
        <form
          onSubmit={handleSaveLog}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-400">
              Generated Today (kWh)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={genInput}
              onChange={(e) => setGenInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-[#F59E0B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">
              Used Today (kWh)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={usedInput}
              onChange={(e) => setUsedInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-[#F59E0B] focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingLog}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingLog ? 'Saving...' : 'Save Solar Log'}
            </button>
          </div>
        </form>

        {logSavedMsg && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-[#10B981]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {logSavedMsg}
          </p>
        )}

        {recentLogs.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {recentLogs.slice(0, 4).map((log, i) => (
              <span
                key={log._id || i}
                className="rounded-lg border border-[#293040] bg-[#141B2B] px-3 py-1.5 text-xs text-slate-300 tabular-nums"
              >
                {log.systemKw}kW • Gen {log.generatedToday} kWh / Used {log.usedToday} kWh
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
