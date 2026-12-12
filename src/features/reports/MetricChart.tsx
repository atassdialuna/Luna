// Courbes des ressentis (1 à 5) par jour du cycle, avec Recharts.
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { METRICS, type Metric } from '../../domain/types';
import { COLORS, METRIC_COLORS } from '../../ui/theme';

export type ChartRow = { day: number } & Partial<Record<Metric, number>>;

/** Regroupe des jours consécutifs en plages [début, fin]. */
const ranges = (days: number[]) =>
  days.reduce<[number, number][]>((acc, d) => {
    const last = acc[acc.length - 1];
    if (last && d === last[1] + 1) last[1] = d; else acc.push([d, d]);
    return acc;
  }, []);

export function MetricChart({ data, visible, periodDays, ovulationDay, selected, onSelect }: {
  data: ChartRow[]; visible: Metric[]; periodDays: number[]; ovulationDay?: number | null;
  selected?: number | null; onSelect?: (day: number) => void;
}) {
  const n = data.length;
  const ticks = data.map((d) => d.day).filter((d) => d === 1 || d === n || d % 5 === 0);
  return (
    <div className="h-[220px] w-full select-none">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, bottom: 0, left: -28 }}
          onClick={(s) => { if (s && s.activeLabel !== undefined) onSelect?.(Number(s.activeLabel)); }}>
          <CartesianGrid stroke={COLORS.beige} vertical={false} />
          {ranges(periodDays).map(([a, b]) => (
            <ReferenceArea key={a} x1={a - 0.5} x2={b + 0.5} fill={COLORS.poudre} fillOpacity={0.28} stroke="none" ifOverflow="hidden" />
          ))}
          <XAxis dataKey="day" type="number" domain={[1, Math.max(n, 2)]} ticks={ticks} tickFormatter={(d) => `J${d}`}
            tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} />
          <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 10, fill: COLORS.muted }} axisLine={false} tickLine={false} />
          {ovulationDay && ovulationDay <= n && <ReferenceLine x={ovulationDay} stroke={COLORS.violet} strokeDasharray="3 3" strokeWidth={1.5} />}
          {selected && <ReferenceLine x={selected} stroke={COLORS.ink} strokeOpacity={0.35} />}
          <Tooltip content={() => null} cursor={false} />
          {METRICS.filter((m) => visible.includes(m.key)).map((m) => (
            <Line key={m.key} dataKey={m.key} name={m.label} type="monotone" stroke={METRIC_COLORS[m.key]} strokeWidth={2.75}
              dot={{ r: 2, strokeWidth: 0, fill: METRIC_COLORS[m.key] }} activeDot={false} connectNulls={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MetricToggles({ visible, onToggle }: { visible: Metric[]; onToggle: (m: Metric) => void }) {
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {METRICS.map((m) => {
        const on = visible.includes(m.key);
        return (
          <button key={m.key} type="button" aria-pressed={on} onClick={() => onToggle(m.key)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium ring-1 transition ${on ? 'bg-white text-ink shadow-soft ring-ink/20' : 'text-muted ring-beige'}`}>
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: METRIC_COLORS[m.key], opacity: on ? 1 : 0.35 }} />
            {m.short}
          </button>
        );
      })}
    </div>
  );
}
