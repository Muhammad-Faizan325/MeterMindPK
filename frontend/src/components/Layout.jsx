import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  PlugZap,
  Sun,
  User,
  ZapOff,
} from 'lucide-react';
import brandIcon from '../assets/MeterMind PK icon.svg';
import AgentDrawer from './AgentDrawer';
import NotificationBell from './NotificationBell';
import { useEnergy } from '../context/EnergyContext';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', mobileLabel: 'Home', Icon: LayoutDashboard },
  { to: '/appliances', label: 'Appliances', mobileLabel: 'Devices', Icon: PlugZap },
  { to: '/solar', label: 'Solar Hub', mobileLabel: 'Solar', Icon: Sun },
  { to: '/bill-decoder', label: 'Bill Decoder', mobileLabel: 'Bills', Icon: FileText },
  { to: '/load-shedding', label: 'Load Shedding', mobileLabel: 'Outages', Icon: ZapOff },
  { to: '/account', label: 'Account', mobileLabel: 'Account', Icon: User },
];

export default function Layout() {
  const { metrics } = useEnergy();
  const { user, isDemo, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100">
      {/* Desktop Expandable/Collapsible Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-[#293040] bg-[#111827] py-6 transition-all duration-300 md:flex ${
          collapsed ? 'w-20 px-2.5' : 'w-64 px-4'
        }`}
      >
        {/* Expand/Collapse Toggle Button */}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute top-7 -right-3 flex h-6 w-6 items-center justify-center rounded-full border border-[#293040] bg-[#141B2B] text-slate-300 shadow-md transition hover:border-[#10B981] hover:text-white"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Clean Un-squeezed Brand Header */}
        <div
          className={`flex items-center px-2 ${
            collapsed ? 'justify-center' : 'gap-3'
          }`}
        >
          <img
            src={brandIcon}
            alt="MeterMind PK"
            className="h-10 w-10 shrink-0 rounded-xl object-contain"
          />
          {!collapsed && (
            <div className="min-w-0">
              <span className="block whitespace-nowrap text-base font-bold tracking-tight text-white">
                MeterMind <span className="text-[#10B981]">PK</span>
              </span>
              <span className="block truncate text-xs text-slate-400">
                {user?.name || 'Karachi Slab Shield'}
              </span>
            </div>
          )}
        </div>

        {/* Demo Account Badge */}
        {isDemo && !collapsed && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#472A00] px-3 py-2 text-[11px] font-semibold text-[#F59E0B]">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Demo Mode — Testing Account</span>
          </div>
        )}

        {/* Navigation Links + Notifications */}
        <nav className="mt-6 flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center rounded-xl py-2.5 text-sm font-medium transition ${
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                } ${
                  isActive
                    ? 'bg-[#003824] text-[#10B981] ring-1 ring-[#10B981]/30'
                    : 'text-slate-400 hover:bg-[#141B2B] hover:text-slate-100'
                }`
              }
            >
              <item.Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
            </NavLink>
          ))}

          {/* Notifications Row (cleanly integrated in nav) */}
          <NotificationBell variant="sidebar" collapsed={collapsed} />
        </nav>

        {/* Compact Cycle Status Footer */}
        <div className="space-y-3">
          {!collapsed && (
            <div className="rounded-2xl border border-[#293040] bg-[#141B2B] p-3.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Billing Cycle</span>
                <span className="tabular-nums font-semibold text-slate-200">
                  Day {metrics.daysElapsed} / 30
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-[#10B981] transition-all"
                  style={{
                    width: metrics.hasReading
                      ? `${Math.min(100, (metrics.unitsUsed / 200) * 100)}%`
                      : '0%',
                  }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-slate-400">Used</span>
                <span className="tabular-nums font-bold text-white">
                  {metrics.hasReading ? `${metrics.unitsUsed} / 200 kWh` : 'No reading'}
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border border-[#293040] bg-[#141B2B] py-2 text-xs font-semibold text-slate-300 transition hover:border-[#EF4444]/30 hover:bg-[#68000A]/50 hover:text-[#EF4444] ${
              collapsed ? 'px-2' : 'px-3'
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar with Brand & Notifications */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#293040] bg-[#111827]/95 px-4 py-2.5 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2">
          <img
            src={brandIcon}
            alt="MeterMind PK"
            className="h-7 w-7 rounded-lg object-contain"
          />
          <span className="text-sm font-bold text-white">
            MeterMind <span className="text-[#10B981]">PK</span>
          </span>
        </div>
        <NotificationBell variant="compact" />
      </header>

      {/* Main Content Area */}
      <main
        className={`min-h-screen pb-28 transition-all duration-300 md:pb-20 ${
          collapsed ? 'md:pl-20' : 'md:pl-64'
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {isDemo && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#472A00] px-3 py-2 text-xs font-semibold text-[#F59E0B] md:hidden">
              <FlaskConical className="h-4 w-4 shrink-0" />
              <span>Demo Mode — Testing Account</span>
            </div>
          )}
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 items-center border-t border-[#293040] bg-[#111827]/95 px-1 py-1.5 backdrop-blur-xl md:hidden">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium whitespace-nowrap transition ${
                isActive
                  ? 'bg-[#003824]/70 text-[#10B981]'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <item.Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.mobileLabel}</span>
          </NavLink>
        ))}
      </nav>

      {/* Floating AI Chat Trigger & Drawer */}
      <AgentDrawer />
    </div>
  );
}
