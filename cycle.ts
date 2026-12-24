// Calculs du cycle : logique pure, sans React ni stockage (testable et remplaçable).
import { addDays, diffDays, type DayKey } from './dates';
import { METRICS, type Entries, type Entry, type Metric, type Settings } from './types';

/* ---------- Phases ---------- */
/**
 * Règles (jours de saignement), folliculaire (jusqu'à l'ovulation), ovulation (jour estimé :
 * 14 jours avant les règles suivantes), lutéale (après l'ovulation), dont SPM = les 4 jours avant les règles.
 */
export type Phase = 'menstruelle' | 'folliculaire' | 'ovulatoire' | 'luteale' | 'spm';
export const SPM_DAYS = 4;
const LUTEAL_DAYS = 14;
const HISTORY = 6; // nombre de cycles récents pris en compte pour les moyennes

/** Phase d'un jour du cycle (1 = premier jour des règles) pour un cycle de `len` jours. */
export function phaseAt(day: number, len: number, periodLen: number): Phase {
  const ovDay = Math.max(len - LUTEAL_DAYS + 1, 2);
  if (day <= periodLen) return 'menstruelle';
  if (day < ovDay) return 'folliculaire';
  if (day === ovDay) return 'ovulatoire';
  if (day > len - SPM_DAYS && day > periodLen) return 'spm'; // jamais en même temps que les règles
  return 'luteale';
}
const ovulationFor = (start: DayKey, len: number) => addDays(start, Math.max(len - LUTEAL_DAYS, 1));

/* ---------- Règles et cycles ---------- */
export interface Period { start: DayKey; end: DayKey; length: number }
export interface Cycle {
  index: number;
  start: DayKey;
  end: DayKey | null; // null = cycle en cours
  length: number | null;
  periodLength: number;
  ovulation: DayKey | null; // estimée, pour les cycles terminés
}

/** Deux jours de règles séparés d'au plus un jour sans règles appartiennent au même épisode. */
export function periodsOf(entries: Entries, today: DayKey): Period[] {
  const days = Object.keys(entries).filter((k) => entries[k].regles && k <= today).sort();
  const out: { start: DayKey; end: DayKey }[] = [];
  for (const d of days) {
    const last = out[out.length - 1];
    if (last && diffDays(d, last.end) <= 2) last.end = d;
    else out.push({ start: d, end: d });
  }
  return out.map((p) => ({ ...p, length: diffDays(p.end, p.start) + 1 }));
}

export type Source = 'initial' | 'auto' | 'manuel';

export interface Analysis {
  today: DayKey;
  cycles: Cycle[];
  completeCount: number;
  donePeriodCount: number;
  cycleLen: number;
  cycleSource: Source;
  periodLen: number;
  periodSource: Source;
  current: null | {
    start: DayKey;
    day: number;
    phase: Phase;
    late: number; // jours de retard (0 sinon)
    nextStart: DayKey;
    daysUntil: number;
    ovulation: DayKey;
    /** Durée ESTIMÉE du cycle en cours = durée habituelle + décalages (réponses « Non »). */
    plannedLen: number;
    delay: number;
    /** Date estimée des règles atteinte ou dépassée : il faut demander si elles ont commencé. */
    due: boolean;
  };
  /** Prochain jour d'ovulation estimé (aujourd'hui ou plus tard). */
  nextOvulation: DayKey | null;
  recordedPeriodDays: Set<DayKey>;
  predictedPeriodDays: Set<DayKey>;
  ovulationDays: Set<DayKey>;
  phaseDays: Map<DayKey, Phase>;
}

const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

/**
 * @param delays décalage de la prévision (en jours) par date de début de cycle, issu des réponses « Non ».
 * Les durées RÉELLES des cycles (`Cycle.length`) ne dépendent que des débuts de règles enregistrés.
 */
export function analyse(entries: Entries, settings: Settings, today: DayKey, delays: Record<DayKey, number> = {}): Analysis {
  const periods = periodsOf(entries, today);
  const cycles: Cycle[] = periods.map((p, i) => {
    const next = periods[i + 1];
    const length = next ? diffDays(next.start, p.start) : null;
    return {
      index: i + 1, start: p.start, end: next ? addDays(next.start, -1) : null, length,
      periodLength: p.length, ovulation: length ? ovulationFor(p.start, length) : null,
    };
  });
  const complete = cycles.filter((c) => c.length !== null);
  const completeCount = complete.length;
  const lens = complete.slice(-HISTORY).map((c) => c.length as number);
  const donePeriods = periods.filter((p) => diffDays(today, p.end) > 2); // épisodes terminés

  // Durées : manuelle (jusqu'au prochain cycle complet) › automatique (moyenne) › valeur de départ.
  let cycleLen = settings.cycleLen, cycleSource: Source = 'initial';
  if (settings.manualCycle && settings.manualCycle.at === completeCount) { cycleLen = settings.manualCycle.value; cycleSource = 'manuel'; }
  else if (lens.length) { cycleLen = Math.round(mean(lens)); cycleSource = 'auto'; }

  let periodLen = settings.periodLen, periodSource: Source = 'initial';
  if (settings.manualPeriod && settings.manualPeriod.at === donePeriods.length) { periodLen = settings.manualPeriod.value; periodSource = 'manuel'; }
  else if (donePeriods.length) { periodLen = Math.round(mean(donePeriods.slice(-HISTORY).map((p) => p.length))); periodSource = 'auto'; }

  const recordedPeriodDays = new Set(Object.keys(entries).filter((k) => entries[k].regles));
  const predictedPeriodDays = new Set<DayKey>();
  const ovulationDays = new Set<DayKey>();
  const phaseDays = new Map<DayKey, Phase>();
  const paint = (start: DayKey, len: number, pl: number) => {
    for (let i = 0; i < len; i++) phaseDays.set(addDays(start, i), phaseAt(i + 1, len, pl));
  };

  // Cycles passés : déduits des dates réelles, jamais modifiés par les réglages.
  complete.forEach((c) => {
    paint(c.start, c.length as number, c.periodLength);
    if (c.ovulation) ovulationDays.add(c.ovulation);
  });

  let current: Analysis['current'] = null;
  const last = cycles[cycles.length - 1];
  if (last) {
    const day = diffDays(today, last.start) + 1;
    const delay = delays[last.start] ?? 0;
    const plannedLen = cycleLen + delay;
    const nextStart = addDays(last.start, plannedLen);
    const late = Math.max(0, diffDays(today, nextStart));
    const ovulation = ovulationFor(last.start, plannedLen);
    const lastPeriod = periods[periods.length - 1];
    const stillBleeding = diffDays(today, lastPeriod.end) <= 1;
    const periodSpan = stillBleeding ? Math.max(lastPeriod.length, periodLen) : lastPeriod.length;

    paint(last.start, plannedLen, periodSpan);
    for (let i = plannedLen; i < day; i++) phaseDays.set(addDays(last.start, i), 'spm'); // retard : SPM prolongé
    ovulationDays.add(ovulation);
    const expected = late ? today : nextStart;
    current = {
      start: last.start, day, late, ovulation, plannedLen, delay, due: today >= nextStart,
      phase: day > plannedLen ? 'spm' : phaseAt(day, plannedLen, periodSpan),
      nextStart: expected, daysUntil: late ? 0 : diffDays(nextStart, today),
    };

    // Suite prévue des règles en cours
    if (stillBleeding) {
      for (let i = 0; i < periodLen; i++) {
        const d = addDays(last.start, i);
        if (d > today && !recordedPeriodDays.has(d)) predictedPeriodDays.add(d);
      }
    }
    // 12 cycles prévus
    for (let k = 0; k < 12; k++) {
      const s = addDays(expected, k * cycleLen);
      for (let i = 0; i < periodLen; i++) {
        const d = addDays(s, i);
        if (d >= today && !recordedPeriodDays.has(d)) predictedPeriodDays.add(d);
      }
      paint(s, cycleLen, periodLen);
      ovulationDays.add(ovulationFor(s, cycleLen));
    }
  }

  const nextOvulation = [...ovulationDays].filter((d) => d >= today).sort()[0] ?? null;
  return {
    nextOvulation,
    today, cycles, completeCount, donePeriodCount: donePeriods.length, cycleLen, cycleSource, periodLen, periodSource,
    current, recordedPeriodDays, predictedPeriodDays, ovulationDays, phaseDays,
  };
}

/* ---------- Rapports ---------- */
export interface CycleDay { day: number; date: DayKey; entry?: Entry }

export const cycleSpan = (c: Cycle, today: DayKey) => c.length ?? diffDays(today, c.start) + 1;

export function cycleDays(entries: Entries, c: Cycle, today: DayKey): CycleDay[] {
  return Array.from({ length: cycleSpan(c, today) }, (_, i) => {
    const date = addDays(c.start, i);
    return { day: i + 1, date, entry: entries[date] };
  });
}

export interface TypicalDay {
  day: number;
  avg: Partial<Record<Metric, number>>;
  periodShare: number; // part des cycles où ce jour est un jour de règles
  sportShare: number; // part des cycles avec du sport ce jour-là
}

/** Moyenne de chaque indicateur par jour du cycle, tous cycles confondus. */
export function typicalCycle(entries: Entries, cycles: Cycle[], today: DayKey): TypicalDay[] {
  const lens = cycles.map((c) => cycleSpan(c, today));
  const span = lens.length ? Math.max(...lens) : 0;
  const out: TypicalDay[] = [];
  for (let d = 1; d <= span; d++) {
    const sums: Partial<Record<Metric, number>> = {}, counts: Partial<Record<Metric, number>> = {};
    let n = 0, periodHits = 0, sportHits = 0;
    cycles.forEach((c, i) => {
      if (d > lens[i]) return;
      n++;
      const e = entries[addDays(c.start, d - 1)];
      if (!e) return;
      if (e.regles) periodHits++;
      if (e.sport?.length) sportHits++;
      METRICS.forEach(({ key }) => {
        const v = e[key];
        if (typeof v === 'number') { sums[key] = (sums[key] ?? 0) + v; counts[key] = (counts[key] ?? 0) + 1; }
      });
    });
    const avg: Partial<Record<Metric, number>> = {};
    METRICS.forEach(({ key }) => { if (counts[key]) avg[key] = (sums[key] as number) / (counts[key] as number); });
    out.push({ day: d, avg, periodShare: n ? periodHits / n : 0, sportShare: n ? sportHits / n : 0 });
  }
  return out;
}

/** Fenêtre de 3 jours où un indicateur est au plus bas (ou au plus haut). */
export function extremeWindow(days: TypicalDay[], key: Metric, highest: boolean) {
  let best: { from: number; to: number; value: number } | null = null;
  for (let i = 0; i + 2 < days.length; i++) {
    const vals = days.slice(i, i + 3).map((d) => d.avg[key]).filter((v): v is number => v !== undefined);
    if (vals.length < 2) continue;
    const v = mean(vals);
    if (!best || (highest ? v > best.value : v < best.value)) best = { from: days[i].day, to: days[i + 2].day, value: v };
  }
  return best;
}
