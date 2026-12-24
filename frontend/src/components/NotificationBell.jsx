import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  Loader2,
  Send,
  Sun,
  Trash2,
  X,
  ZapOff,
} from 'lucide-react';
import {
  checkAlertsApi,
  createNotificationApi,
  deleteNotificationApi,
  fetchNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useEnergy } from '../context/EnergyContext';

function TypeIcon({ type }) {
  if (type === 'slab_warning' || type === 'bill_spike') {
    return <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" />;
  }
  if (type === 'solar_tip') {
    return <Sun className="h-4 w-4 shrink-0 text-[#F59E0B]" />;
  }
  if (type === 'load_shedding') {
    return <ZapOff className="h-4 w-4 shrink-0 text-[#F59E0B]" />;
  }
  return <BellRing className="h-4 w-4 shrink-0 text-[#10B981]" />;
}

function triggerBrowserPush(title, body) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission === 'granted') {
    try {
      new window.Notification(title, {
        body,
        icon: '/favicon.svg',
      });
    } catch {
      // Ignore browser notification errors in restricted contexts
    }
  }
}

export default function NotificationBell({ variant = 'compact', collapsed = false }) {
  const { isAuthenticated } = useAuth();
  const { metrics } = useEnergy();

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [pushPerm, setPushPerm] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );

  const loadNotifications = useCallback(async (signal) => {
    setLoading(true);
    try {
      const res = await fetchNotificationsApi(signal);
      if (Array.isArray(res?.notifications)) {
        setNotifications(res.notifications);
        setUnreadCount(
          res.unreadCount ?? res.notifications.filter((n) => !n.isRead).length
        );
      }
    } catch {
      // Ignore when offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const controller = new AbortController();
    fetchNotificationsApi(controller.signal)
      .then((res) => {
        if (Array.isArray(res?.notifications)) {
          setNotifications(res.notifications);
          setUnreadCount(
            res.unreadCount ?? res.notifications.filter((n) => !n.isRead).length
          );
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated]);

  const handleEnableBrowserPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await window.Notification.requestPermission();
    setPushPerm(perm);
    if (perm === 'granted') {
      triggerBrowserPush(
        'MeterMind PK Alerts Enabled',
        'You will now receive 200-unit slab & bill spike alerts.'
      );
    }
  };

  const handleCheckAlerts = async () => {
    setChecking(true);
    try {
      const res = await checkAlertsApi();
      const created = res?.created || [];
      created.forEach((n) => triggerBrowserPush(n.title, n.message));
      await loadNotifications();
    } finally {
      setChecking(false);
    }
  };

  const handleSendTest = async () => {
    setChecking(true);
    try {
      const title = metrics.hasReading
        ? `Shield Update: ${metrics.unitsUsed} / 200 kWh`
        : 'MeterMind PK Test Alert';
      const message = metrics.hasReading
        ? `Safe daily budget is ${metrics.safeDailyAllowance} kWh/day with ${metrics.daysRemaining} days remaining.`
        : 'Notifications are active! Log a meter reading to monitor your 200-unit slab.';
      await createNotificationApi({
        title,
        message,
        type: metrics.status === 'danger' ? 'slab_warning' : 'system',
      });
      triggerBrowserPush(title, message);
      await loadNotifications();
    } finally {
      setChecking(false);
    }
  };

  const handleMarkOneRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => ((n._id || n.id) === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await markNotificationReadApi(id);
    } catch {
      // Ignore
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsReadApi();
    } catch {
      // Ignore
    }
  };

  const handleDelete = async (id) => {
    const target = notifications.find((n) => (n._id || n.id) === id);
    setNotifications((prev) => prev.filter((n) => (n._id || n.id) !== id));
    if (target && !target.isRead) {
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    try {
      await deleteNotificationApi(id);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="relative">
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Notifications"
          title={collapsed ? 'Notifications' : undefined}
          className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium transition ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
          } ${
            open
              ? 'bg-[#003824] text-[#10B981] ring-1 ring-[#10B981]/30'
              : 'text-slate-400 hover:bg-[#141B2B] hover:text-slate-100'
          }`}
        >
          <span className="flex items-center gap-3">
            <span className="relative flex shrink-0">
              <Bell className="h-4 w-4" />
              {collapsed && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#EF4444]" />
              )}
            </span>
            {!collapsed && <span>Notifications</span>}
          </span>
          {!collapsed && unreadCount > 0 && (
            <span className="rounded-full bg-[#EF4444] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#293040] bg-[#141B2B] text-slate-300 transition hover:border-[#10B981]/50 hover:text-white"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          className={`fixed inset-x-3 top-16 z-50 rounded-2xl border border-[#293040] bg-[#111827] shadow-2xl md:inset-x-auto md:top-20 md:w-96 ${
            collapsed ? 'md:left-24' : 'md:left-68'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#293040] px-4 py-3">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-[#10B981]" />
              <h3 className="text-sm font-bold text-white">Notifications</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#68000A] px-2 py-0.5 text-[10px] font-bold text-[#EF4444] tabular-nums">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#10B981] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Read all
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-[#141B2B] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Action Bar: Browser Push + Check Alerts + Send Test */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#293040] bg-[#0B0F19]/60 px-4 py-2.5">
            {pushPerm === 'default' && (
              <button
                type="button"
                onClick={handleEnableBrowserPush}
                className="rounded-lg border border-[#10B981]/35 bg-[#003824] px-2.5 py-1 text-[11px] font-semibold text-[#10B981] hover:bg-[#003824]/80"
              >
                Enable Browser Push
              </button>
            )}
            <button
              type="button"
              onClick={handleCheckAlerts}
              disabled={checking}
              className="inline-flex items-center gap-1 rounded-lg border border-[#293040] bg-[#141B2B] px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-[#1e293b] disabled:opacity-50"
            >
              {checking ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <AlertTriangle className="h-3 w-3 text-[#F59E0B]" />
              )}
              Check Alerts
            </button>
            <button
              type="button"
              onClick={handleSendTest}
              disabled={checking}
              className="inline-flex items-center gap-1 rounded-lg border border-[#293040] bg-[#141B2B] px-2.5 py-1 text-[11px] font-semibold text-[#10B981] hover:bg-[#1e293b] disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              Send Test
            </button>
          </div>

          {/* Notification List */}
          <div className="max-h-80 space-y-2 overflow-y-auto p-3">
            {loading ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Loading notifications...
              </p>
            ) : notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No notifications yet. Click &ldquo;Check Alerts&rdquo; or &ldquo;Send
                Test&rdquo; above.
              </p>
            ) : (
              notifications.map((n) => {
                const id = n._id || n.id;
                return (
                  <div
                    key={id}
                    onClick={() => !n.isRead && handleMarkOneRead(id)}
                    className={`cursor-pointer rounded-xl border p-3 transition ${
                      n.isRead
                        ? 'border-[#293040] bg-[#141B2B]/60 opacity-80'
                        : 'border-[#10B981]/30 bg-[#141B2B]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5">
                          <TypeIcon type={n.type} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-white">{n.title}</p>
                            {!n.isRead && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                            {n.message}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(id);
                        }}
                        className="rounded p-1 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                        aria-label="Delete notification"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
