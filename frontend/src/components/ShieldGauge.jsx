import { ShieldAlert, ShieldCheck, ShieldHalf } from 'lucide-react';
import { PROTECTED_SLAB_LIMIT } from '../utils/tariffCalc';

const STATUS_CONFIG = {
  safe: {
    color: '#10B981',
    track: '#003824',
    glow: 'drop-shadow(0 0 14px rgba(16, 185, 129, 0.35))',
    badgeBg: 'bg-[#003824] text-[#10B981] border-[#10B981]/30',
    label: 'Protected Status Active',
    Icon: ShieldCheck,
  },
  caution: {
    color: '#F59E0B',
    track: '#472A00',
    glow: 'drop-shadow(0 0 14px rgba(245, 158, 11, 0.35))',
    badgeBg: 'bg-[#472A00] text-[#F59E0B] border-[#F59E0B]/30',
    label: 'Approaching 200-Unit Cliff',
    Icon: ShieldHalf,
  },
  danger: {
    color: '#EF4444',
    track: '#68000A',
    glow: 'drop-shadow(0 0 14px rgba(239, 68, 68, 0.4))',
    badgeBg: 'bg-[#68000A] text-[#EF4444] border-[#EF4444]/35',
    label: '200-Unit Slab Cliff',
    Icon: ShieldAlert,
  },
};

export default function ShieldGauge({
  unitsUsed = 0,
  limit = PROTECTED_SLAB_LIMIT,
  status = 'safe',
}) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.safe;
  const Icon = config.Icon;

  const pct = Math.min(100, Math.max(0, (unitsUsed / limit) * 100));
  const remaining = Math.max(0, Math.round((limit - unitsUsed) * 10) / 10);

  // SVG 240-degree arc geometry
  const size = 220;
  const strokeWidth = 16;
  const center = size / 2;
  const radius = center - strokeWidth;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 240 / 360;
  const arcLength = circumference * arcFraction;
  const filledLength = arcLength * (pct / 100);

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size - 24 }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
        >
          {/* Background Track Arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={config.track}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(150 ${center} ${center})`}
          />
          {/* Active Progress Arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={config.color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            transform={`rotate(150 ${center} ${center})`}
            style={{
              filter: config.glow,
              transition: 'stroke-dasharray 600ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease',
            }}
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pb-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Cycle Usage
          </span>
          <div className="mt-0.5 flex items-baseline gap-1">
            <span className="tabular-nums text-4xl font-extrabold tracking-tight text-white">
              {unitsUsed}
            </span>
            <span className="tabular-nums text-sm font-medium text-slate-400">
              / {limit}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-400">kWh units</span>
          <div
            className="mt-2 text-xs font-semibold tabular-nums"
            style={{ color: config.color }}
          >
            {unitsUsed > limit
              ? `+${Math.round((unitsUsed - limit) * 10) / 10} over limit`
              : `${remaining} kWh left`}
          </div>
        </div>
      </div>

      {/* Status Pill */}
      <div
        className={`mt-1 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${config.badgeBg}`}
      >
        <Icon className="h-3.5 w-3.5" />
        <span>{config.label}</span>
      </div>
    </div>
  );
}
