// Données de DÉMONSTRATION : fictives, marquées `demo: true`, supprimables à tout moment.
import { addDays, type DayKey } from '../domain/dates';
import type { Entries, Entry, Sport } from '../domain/types';

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function demoEntries(today: DayKey): Entries {
  const rand = rng(42);
  const clamp = (v: number) => Math.max(1, Math.min(5, Math.round(v)));
  const noise = () => (rand() < 0.25 ? -1 : rand() > 0.8 ? 1 : 0);
  const lengths = [24, 22, 21, 23];
  const periodLens = [5, 4, 4, 5, 5];
  const starts = [addDays(today, -9)]; // cycle en cours : jour 10 aujourd'hui
  for (let i = lengths.length - 1; i >= 0; i--) starts.unshift(addDays(starts[0], -lengths[i]));
  const out: Entries = {};
  starts.forEach((s, ci) => {
    const L = lengths[ci] ?? 22;
    const ov = L - 13;
    const span = ci < lengths.length ? L : 9;
    for (let d = 1; d <= span; d++) {
      const date = addDays(s, d - 1);
      const inPeriod = d <= periodLens[ci];
      if (rand() < 0.12 && !inPeriod) continue;
      const nearOv = Math.abs(d - ov) <= 2;
      const late = d > L - 4;
      const e: Entry = { demo: true };
      e.energie = clamp((inPeriod ? 2 : nearOv ? 4.4 : late ? 2.2 : 3.4) + noise());
      e.moral = clamp((late ? 2.2 : nearOv ? 4.2 : 3.4) + noise());
      e.sommeil = clamp((late ? 2 : inPeriod ? 3 : 4) + noise());
      e.libido = clamp((d >= ov - 3 && d <= ov + 1 ? 4.5 : inPeriod ? 2 : 2.8) + noise());
      if (inPeriod) e.regles = true;
      const sports: Sport[] = [];
      if (rand() < 0.3) sports.push('marche');
      if (rand() < 0.15) sports.push('natation');
      if (rand() < 0.12) sports.push('velo');
      if (rand() < 0.2) sports.push('abdos');
      if (sports.length) e.sport = sports;
      if (rand() < 0.12) e.notes = 'Exemple de note (donnée de démonstration).';
      out[date] = e;
    }
  });
  return out;
}
