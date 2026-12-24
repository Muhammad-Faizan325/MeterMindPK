import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  LocateFixed,
  MapPin,
  MessageSquare,
  Search,
  Zap,
  ZapOff,
} from 'lucide-react';
import { fetchLoadSheddingApi } from '../services/api';
import { Skeleton } from '../components/Skeleton';

const DEFAULT_AREAS = [
  'Gulshan-e-Iqbal',
  'Gulistan-e-Jauhar',
  'Clifton / DHA',
  'Saddar / I.I. Chundrigar',
  'PECHS / Tariq Road',
  'Bahadurabad',
  'Federal B Area',
  'North Nazimabad',
  'Malir / Shah Faisal',
  'Korangi / Landhi',
  'Orangi / Lyari',
];

export default function LoadShedding() {
  const [area, setArea] = useState('Gulshan-e-Iqbal');
  const [accountNumber, setAccountNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');
  const [data, setData] = useState(null);
  const [copiedSms, setCopiedSms] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchLoadSheddingApi({ area, accountNumber }, controller.signal)
      .then((res) => {
        setData(res);
      })
      .catch(() => {
        // Ignore abort/offline
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [area, accountNumber]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    setLocError('');
    setLoading(true);
    fetchLoadSheddingApi({ area, accountNumber })
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  };

  const handleUseMyLocation = () => {
    setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLoading(true);
        try {
          const res = await fetchLoadSheddingApi({
            lat: latitude,
            lon: longitude,
            accountNumber,
          });
          setData(res);
          if (res?.area) {
            setArea(res.area);
          }
        } catch {
          setLocError('Failed to fetch schedule for your location.');
        } finally {
          setLocating(false);
          setLoading(false);
        }
      },
      () => {
        setLocating(false);
        setLocError('Location permission denied. Select your Karachi area manually.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleCopySms = async () => {
    if (!data?.smsCommand) return;
    try {
      await navigator.clipboard.writeText(data.smsCommand);
      setCopiedSms(true);
      setTimeout(() => setCopiedSms(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const areaOptions = data?.availableAreas || DEFAULT_AREAS;
  const schedule = data?.schedule;
  const isExempt = schedule?.dailyHours === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            KE Load Shedding Schedule
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Detect your Karachi location or pick an area to view outage windows
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="inline-flex items-center gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#472A00] px-4 py-2.5 text-xs font-semibold text-[#F59E0B] transition hover:bg-[#472A00]/80 disabled:opacity-60"
          >
            <LocateFixed className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
            <span>{locating ? 'Detecting Location...' : 'Use My Location'}</span>
          </button>

          <a
            href={data?.officialPortalUrl || 'https://www.ke.com.pk'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[#10B981]/35 bg-[#003824] px-4 py-2.5 text-xs font-semibold text-[#10B981] transition hover:bg-[#003824]/80"
          >
            <span>KE Official Portal</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {locError && (
        <div className="rounded-xl border border-[#F59E0B]/35 bg-[#472A00] px-4 py-2.5 text-xs text-[#F59E0B]">
          {locError}
        </div>
      )}

      {data?.matchedBy === 'gps' && !loading && (
        <div className="rounded-xl border border-[#10B981]/30 bg-[#003824] px-4 py-2.5 text-xs text-[#10B981]">
          Location matched to nearest Karachi zone: <strong>{data.area}</strong>
          {data.distanceKm !== null ? ` (~${data.distanceKm} km)` : ''}.
        </div>
      )}

      {/* Area & 13-Digit Account Lookup */}
      <section className="glass-card rounded-2xl p-6">
        <form
          onSubmit={handleLookupSubmit}
          className="grid grid-cols-1 gap-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-400">
              Karachi Neighborhood / Area
            </label>
            <div className="relative mt-1">
              <MapPin className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#10B981]" />
              <select
                value={area}
                onChange={(e) => {
                  setLocError('');
                  setLoading(true);
                  setArea(e.target.value);
                }}
                className="w-full rounded-xl border border-[#293040] bg-[#0B0F19] py-2.5 pr-3 pl-9 text-sm text-white focus:border-[#10B981] focus:outline-none"
              >
                {areaOptions.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-400">
              13-Digit KE Account # (Optional for 8119 SMS)
            </label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="e.g. 0400012345678"
              className="mt-1 w-full rounded-xl border border-[#293040] bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 tabular-nums focus:border-[#10B981] focus:outline-none"
            />
          </div>

          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Search className="h-4 w-4" />
              Check
            </button>
          </div>
        </form>
      </section>

      {/* Schedule Result */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-52 lg:col-span-5" />
          <Skeleton className="h-52 lg:col-span-7" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Feeder Summary Card */}
          <section className="glass-card rounded-2xl p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {data?.area}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  isExempt
                    ? 'border-[#10B981]/30 bg-[#003824] text-[#10B981]'
                    : schedule?.dailyHours >= 6
                    ? 'border-[#EF4444]/40 bg-[#68000A] text-[#EF4444]'
                    : 'border-[#F59E0B]/35 bg-[#472A00] text-[#F59E0B]'
                }`}
              >
                {schedule?.feederCategory}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="tabular-nums text-4xl font-extrabold text-white">
                {schedule?.dailyHours ?? 0}
              </span>
              <span className="text-sm text-slate-400">hours / day total</span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {schedule?.note}
            </p>

            {/* KE SMS 8119 Helper */}
            <div className="mt-5 rounded-xl border border-[#293040] bg-[#141B2B] p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <MessageSquare className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Exact Feeder SMS via 8119</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopySms}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#293040] bg-[#0B0F19] px-2 py-1 text-[11px] text-slate-200 hover:bg-[#111827]"
                >
                  {copiedSms ? (
                    <>
                      <Check className="h-3 w-3 text-[#10B981]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy SMS
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1.5 tabular-nums text-xs text-[#F59E0B]">
                Send &ldquo;{data?.smsCommand}&rdquo; to <strong>8119</strong> (or call{' '}
                <strong>118</strong>)
              </p>
            </div>
          </section>

          {/* Outage Time Windows */}
          <section className="glass-card rounded-2xl p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ZapOff className="h-4 w-4 text-[#F59E0B]" />
                <h2 className="text-base font-bold text-white">
                  Scheduled Outage Windows
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">
                KE Web Portal:{' '}
                <strong
                  className={
                    data?.kePortalReachable ? 'text-[#10B981]' : 'text-[#F59E0B]'
                  }
                >
                  {data?.kePortalReachable ? 'Online' : 'Feeder Guide Mode'}
                </strong>
              </span>
            </div>

            {!schedule?.slots || schedule.slots.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#003824]/40 py-10 text-center">
                <Zap className="h-8 w-8 text-[#10B981]" />
                <p className="mt-2 text-sm font-bold text-white">
                  Zero Routine Load Shedding
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-300">
                  This zone is on an exempt/low-loss feeder. Only emergency faults or
                  scheduled maintenance outages apply.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {schedule.slots.map((slot, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#293040] bg-[#141B2B] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#F59E0B]">
                        {slot.label}
                      </span>
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <p className="mt-2 tabular-nums text-xl font-bold text-white">
                      {slot.start} – {slot.end}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      PKT • Plan solar/UPS backup before {slot.start}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
