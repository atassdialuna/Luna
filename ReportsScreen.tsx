import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cycleDays, extremeWindow, typicalCycle, type Cycle, type TypicalDay, type CycleDay } from '../../domain/cycle';
import { diffDays, fmtRange, fmtWeekdayShort, plural, type DayKey } from '../../domain/dates';
import { METRICS, hasJournal, type Metric } from '../../domain/types';
import type { Luna } from '../../data/useLuna';
import { Button, Card, Eyebrow, IconButton, PageTitle, Segmented } from '../../ui/components';
import { HeatLegend, Heatmap, type HeatRow } from '../../ui/Heatmap';
import { EntrySummary } from '../journal/EntrySummary';
import { HormoneChart } from './HormoneChart';
import { MetricChart, MetricToggles } from './MetricChart';
import { MucusCard } from './MucusCard';

type Mode = 'cycle' | 'type';

export function ReportsScreen({ luna, onOpenDay }: { luna: Luna; onOpenDay: (d: DayKey) => void }) {
  const a = luna.analysis;
  const [mode, setMode] = useState<Mode>('cycle');
  const [idx, setIdx] = useState(Math.max(0, a.cycles.length - 1));
  const [sel, setSel] = useState<number | null>(null);
  const [visible, setVisible] = useState<Metric[]>(METRICS.map((m) => m.key));
  useEffect(() => setSel(null), [idx, mode]);
  useEffect(() => setIdx(Math.max(0, a.cycles.length - 1)), [a.cycles.length]);
  const toggle = (m: Metric) => setVisible((v) => (v.includes(m) ? v.filter((x) => x !== m) : [...v, m]));
  const toggles = <MetricToggles visible={visible} onToggle={toggle} />;

  return (
    <>
      <PageTitle kicker="Rapports" title={mode === 'cycle' ? 'Cycle par cycle' : 'Mon cycle type'} />
      {a.cycles.length === 0 ? (
        <Card className="text-center">
          <p className="text-[15px] leading-relaxed text-muted">Les rapports apparaîtront dès que vous aurez enregistré vos premières règles et quelques journées de journal.</p>
        </Card>
      ) : (
        <>
          <div className="mb-5 max-w-md">
            <Segmented<Mode> label="Type de rapport" value={mode} onChange={setMode}
              options={[{ value: 'cycle', label: 'Par cycle' }, { value: 'type', label: 'Cycle type' }]} />
          </div>
          {mode === 'cycle' ? (
            <CycleReport luna={luna} cycle={a.cycles[Math.min(idx, a.cycles.length - 1)]} idx={idx} setIdx={setIdx}
              sel={sel} setSel={setSel} visible={visible} toggles={toggles} onOpenDay={onOpenDay} />
          ) : (
            <TypicalReport luna={luna} visible={visible} toggles={toggles} />
          )}
        </>
      )}
      <HormoneChart />
      <MucusCard />
    </>
  );
}

function rowsFor(cells: { values: Partial<Record<Metric, number>>; period: number; sport?: number }[]): HeatRow[] {
  return [
    ...METRICS.map((m) => ({ key: m.key, label: m.label, short: m.short, cells: cells.map((c) => c.values[m.key]) })),
    { key: 'regles', label: 'Règles', short: 'Règles', kind: 'flag' as const, cells: cells.map((c) => c.period) },
    { key: 'sport', label: 'Sport', short: 'Sport', kind: 'share' as const, cells: cells.map((c) => c.sport) },
  ];
}

function CycleReport({ luna, cycle, idx, setIdx, sel, setSel, visible, toggles, onOpenDay }: {
  luna: Luna; cycle: Cycle; idx: number; setIdx: (n: number) => void; sel: number | null; setSel: (n: number | null) => void;
  visible: Metric[]; toggles: ReactNode; onOpenDay: (d: DayKey) => void;
}) {
  const a = luna.analysis;
  const days: CycleDay[] = cycleDays(luna.entries, cycle, a.today);
  const ongoing = cycle.length === null;
  const ovulation = ongoing ? a.current?.ovulation : cycle.ovulation;
  const ovDay = ovulation ? diffDays(ovulation, cycle.start) + 1 : null;
  const filled = days.filter((d) => hasJournal(d.entry)).length;
  const selDay = sel ? days[sel - 1] : null;
  const detail = selDay ? (
    <>
      <Eyebrow>Jour {selDay.day} du cycle</Eyebrow>
      <p className="mt-1 font-serif text-[22px] text-ink first-letter:uppercase">{fmtWeekdayShort(selDay.date)}</p>
      {hasJournal(selDay.entry) || selDay.entry?.regles
        ? <EntrySummary entry={selDay.entry!} />
        : <p className="mt-2 text-[14px] text-muted">Aucune donnée ce jour-là.</p>}
      <Button variant="soft" className="mt-4 w-full" onClick={() => onOpenDay(selDay.date)}>Ouvrir dans le calendrier</Button>
    </>
  ) : (
    <p className="text-[14px] leading-relaxed text-muted">Touchez un jour dans le tableau ou la courbe pour afficher le détail de votre journal.</p>
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="space-y-4">
        <Card className="flex items-center gap-2" padding="px-3 py-3">
          <IconButton label="Cycle précédent" onClick={() => setIdx(Math.max(0, idx - 1))}><ChevronLeft size={22} /></IconButton>
          <div className="flex-1 text-center">
            <Eyebrow>Cycle {cycle.index} sur {a.cycles.length}{ongoing && ' · en cours'}</Eyebrow>
            <p className="mt-0.5 font-serif text-[22px] text-ink">{fmtRange(cycle.start, cycle.end ?? a.today)}</p>
            <p className="text-[13px] text-muted">
              {ongoing ? `Jour ${days.length} sur ${plural(a.current?.plannedLen ?? a.cycleLen, 'jour')} estimés` : `${plural(cycle.length!, 'jour')} (durée réelle)`} · règles {plural(cycle.periodLength, 'jour')} · {filled}/{days.length} journées renseignées
            </p>
          </div>
          <IconButton label="Cycle suivant" onClick={() => setIdx(Math.min(a.cycles.length - 1, idx + 1))}><ChevronRight size={22} /></IconButton>
        </Card>
        <Card>
          <Eyebrow className="mb-3">Jour par jour</Eyebrow>
          <Heatmap selected={sel} onSelect={setSel}
            rows={rowsFor(days.map((d) => ({
              values: d.entry ?? {}, period: d.entry?.regles ? 1 : 0,
              sport: d.entry ? (d.entry.sport?.length ? 1 : 0) : undefined,
            })))} />
          <HeatLegend />
        </Card>
        <Card className="lg:hidden">{detail}</Card>
        <Card>
          <Eyebrow className="mb-3">Évolution sur le cycle</Eyebrow>
          {toggles}
          <MetricChart visible={visible} selected={sel} onSelect={setSel} ovulationDay={ovDay}
            periodDays={days.filter((d) => d.entry?.regles).map((d) => d.day)}
            data={days.map((d) => ({ day: d.day, energie: d.entry?.energie, moral: d.entry?.moral, sommeil: d.entry?.sommeil, libido: d.entry?.libido }))} />
          <p className="mt-2 text-[12px] text-muted">Zone rosée : règles · ligne violette : ovulation estimée · touchez la courbe pour voir un jour.</p>
        </Card>
      </div>
      <Card className="hidden lg:sticky lg:top-8 lg:block">{detail}</Card>
    </div>
  );
}

const INSIGHTS: { label: string; m: Metric; high: boolean }[] = [
  { label: 'Énergie la plus basse', m: 'energie', high: false },
  { label: 'Énergie la plus haute', m: 'energie', high: true },
  { label: 'Moral le plus bas', m: 'moral', high: false },
  { label: 'Sommeil le moins bon', m: 'sommeil', high: false },
  { label: 'Libido la plus forte', m: 'libido', high: true },
];

function TypicalReport({ luna, visible, toggles }: { luna: Luna; visible: Metric[]; toggles: ReactNode }) {
  const a = luna.analysis;
  const days: TypicalDay[] = typicalCycle(luna.entries, a.cycles, a.today);
  const n = a.cycles.length;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="space-y-4">
        <Card>
          <Eyebrow className="mb-1">Cycle type, jour par jour</Eyebrow>
          <p className="mb-3 text-[13px] text-muted">Moyenne sur {plural(n, 'cycle')} ({a.completeCount} complet{a.completeCount > 1 ? 's' : ''}).</p>
          <Heatmap rows={rowsFor(days.map((d) => ({ values: d.avg, period: d.periodShare, sport: d.sportShare })))} />
          <HeatLegend typical />
        </Card>
        <Card>
          <Eyebrow className="mb-3">Évolution moyenne sur le cycle</Eyebrow>
          {toggles}
          <MetricChart visible={visible} ovulationDay={a.cycleLen - 13}
            periodDays={days.filter((d) => d.periodShare >= 0.5).map((d) => d.day)}
            data={days.map((d) => ({ day: d.day, ...d.avg }))} />
          <p className="mt-2 text-[12px] text-muted">Zone rosée : jours de règles dans la majorité des cycles · ligne violette : ovulation estimée.</p>
        </Card>
      </div>
      <Card className="lg:sticky lg:top-8">
        <Eyebrow className="mb-3">Repères de votre cycle</Eyebrow>
        {n < 2 && <p className="mb-3 rounded-xl bg-lavande px-3 py-2 text-[12px] text-ink">Ces repères deviendront plus fiables avec plusieurs cycles enregistrés.</p>}
        <ul className="divide-y divide-beige/70">
          {INSIGHTS.map((it) => {
            const w = extremeWindow(days, it.m, it.high);
            return (
              <li key={it.label} className="flex items-baseline justify-between gap-3 py-3">
                <span className="text-[14px] text-ink">{it.label}</span>
                <span className="text-right">
                  <span className="font-serif text-[20px] text-ink">{w ? `J${w.from} – J${w.to}` : '—'}</span>
                  {w && <span className="block text-[12px] text-muted">moyenne {w.value.toFixed(1).replace('.', ',')} / 5</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
