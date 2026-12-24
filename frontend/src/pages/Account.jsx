import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  FileText,
  FlaskConical,
  LogOut,
  PlugZap,
  ShieldCheck,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEnergy } from '../context/EnergyContext';
import { fetchAccountAnalyticsApi } from '../services/api';
import { formatPKR } from '../utils/tariffCalc';
import { Skeleton } from '../components/Skeleton';

export default function Account() {
  const { user, isDemo, logout } = useAuth();
  const { metrics, solarData } = useEnergy();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchAccountAnalyticsApi(controller.signal)
      .then((res) => setAnalytics(res))
      .catch(() => {
        // Ignore abort/offline
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const profile = analytics?.user || user;
  const stats = analytics?.stats;
  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-PK', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Active Session';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Account &amp; Usage Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Your household profile, saved records, and energy tracking summary
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EF4444]/35 bg-[#68000A]/60 px-4 py-2.5 text-sm font-semibold text-[#EF4444] transition hover:bg-[#68000A]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {/* Profile Card */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#003824] text-[#10B981] ring-1 ring-[#10B981]/30">
              <UserIcon className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-white">
                  {profile?.name || 'Household User'}
                </h2>
                {isDemo ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/35 bg-[#472A00] px-2.5 py-0.5 text-[11px] font-semibold text-[#F59E0B]">
                    <FlaskConical className="h-3 w-3" />
                    Demo Testing Account
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#003824] px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
                    <ShieldCheck className="h-3 w-3" />
                    Standard Household
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-slate-400">{profile?.email}</p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span className="block text-[11px] uppercase tracking-wider text-slate-500">
              Member Since
            </span>
            <span className="text-sm font-semibold text-slate-200 tabular-nums">
              {memberSince}
            </span>
          </div>
        </div>
      </section>

      {/* Small Analytics Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <Camera className="h-4 w-4 text-[#10B981]" />
              <span>Meter Readings Logged</span>
            </div>
            <p className="mt-2 tabular-nums text-3xl font-extrabold text-white">
              {stats?.totalReadings ?? 0}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {metrics.hasReading
                ? `Current: ${metrics.unitsUsed} / 200 kWh`
                : 'No reading logged yet'}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <PlugZap className="h-4 w-4 text-[#F59E0B]" />
              <span>Tracked Appliances</span>
            </div>
            <p className="mt-2 tabular-nums text-3xl font-extrabold text-white">
              {stats?.totalAppliances ?? 0}
            </p>
            <p className="mt-1 tabular-nums text-[11px] text-slate-400">
              Est. {metrics.totalApplianceMonthlyKwh} kWh/mo load
            </p>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <FileText className="h-4 w-4 text-slate-300" />
              <span>Bills &amp; Spike Alerts</span>
            </div>
            <p className="mt-2 tabular-nums text-3xl font-extrabold text-white">
              {stats?.totalBills ?? 0}
            </p>
            <p className="mt-1 flex items-center gap-1 text-[11px]">
              {stats?.spikeCount > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#EF4444]">
                  <AlertTriangle className="h-3 w-3" />
                  {stats.spikeCount} spike{stats.spikeCount > 1 ? 's' : ''} detected
                </span>
              ) : (
                <span className="text-[#10B981]">No unusual spikes</span>
              )}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <Activity className="h-4 w-4 text-[#10B981]" />
              <span>Avg Monthly Bill</span>
            </div>
            <p className="mt-2 tabular-nums text-2xl font-extrabold text-[#10B981]">
              {formatPKR(stats?.avgBillPKR ?? 0)}
            </p>
            <p className="mt-1 tabular-nums text-[11px] text-slate-400">
              Avg {stats?.avgBillUnits ?? 0} kWh / month
            </p>
          </div>
        </div>
      )}

      {/* Energy Health Snapshot */}
      <section className="glass-card rounded-2xl p-6">
        <h2 className="text-base font-bold text-white">Energy Health Snapshot</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#293040] bg-[#141B2B] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">200-Unit Slab Utilization</span>
              <span className="tabular-nums font-bold text-white">
                {metrics.hasReading ? `${metrics.unitsUsed} / 200 kWh` : '—'}
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0B0F19]">
              <div
                className={`h-full rounded-full transition-all ${
                  metrics.status === 'danger'
                    ? 'bg-[#EF4444]'
                    : metrics.status === 'caution'
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#10B981]'
                }`}
                style={{
                  width: metrics.hasReading
                    ? `${Math.min(100, (metrics.unitsUsed / 200) * 100)}%`
                    : '0%',
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#293040] bg-[#141B2B] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#472A00] text-[#F59E0B]">
                <Sun className="h-5 w-5" />
              </div>
              <div>
                <span className="block text-xs font-semibold text-white">
                  Solar System Profile
                </span>
                <span className="text-[11px] text-slate-400">
                  {stats?.totalSolarLogs ?? 0} solar log(s) saved
                </span>
              </div>
            </div>
            <span className="tabular-nums text-lg font-bold text-[#F59E0B]">
              {solarData?.systemKw ? `${solarData.systemKw} kW` : 'Not set'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
