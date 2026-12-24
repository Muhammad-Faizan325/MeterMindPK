import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function getBarColor(condition) {
  if (condition === 'Rainy') return '#3B82F6';
  if (condition === 'Cloudy') return '#64748B';
  return '#F59E0B';
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  const kwh = item.predictedKwh ?? item.kwh ?? 0;

  return (
    <div className="rounded-xl border border-[#293040] bg-[#0B0F19]/95 px-3 py-2.5 shadow-xl backdrop-blur-md">
      <p className="text-xs font-semibold text-white">
        {item.day} {item.date ? `• ${item.date}` : ''}
      </p>
      <p className="mt-1 text-sm font-bold tabular-nums" style={{ color: getBarColor(item.condition) }}>
        {kwh} kWh
      </p>
      <div className="mt-1 space-y-0.5 text-[11px] text-slate-400">
        {item.condition && <p>Weather: {item.condition}</p>}
        {item.cloudCover !== undefined && (
          <p className="tabular-nums">
            Cloud: {item.cloudCover}% • Rain: {item.rainProb ?? 0}%
            {item.rainMm > 0 ? ` (${item.rainMm}mm)` : ''}
          </p>
        )}
      </div>
    </div>
  );
}

export default function SolarChart({ data = [], height = 240 }) {
  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-[#293040] text-sm text-slate-400"
        style={{ height }}
      >
        No solar forecast data available yet.
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(255,255,255,0.06)"
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#94A3B8', fontSize: 11 }}
          />
          <YAxis
            domain={[0, 'auto']}
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#64748B', fontSize: 11 }}
            unit=" kWh"
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: 'rgba(245, 158, 11, 0.08)', radius: 8 }}
          />
          <Bar dataKey="kwh" radius={[8, 8, 2, 2]} maxBarSize={38}>
            {data.map((entry, idx) => (
              <Cell key={`cell-${idx}`} fill={getBarColor(entry.condition)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
