// Dates « jour local » (YYYY-MM-DD) : jamais d'horodatage, pour éviter tout décalage de fuseau.
import { addDays as add, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

export type DayKey = string;

export const toKey = (d: Date): DayKey => format(d, 'yyyy-MM-dd');
export const fromKey = (k: DayKey): Date => parseISO(k);
export const todayKey = (): DayKey => toKey(new Date());
export const addDays = (k: DayKey, n: number): DayKey => toKey(add(fromKey(k), n));
/** a − b en jours */
export const diffDays = (a: DayKey, b: DayKey): number => differenceInCalendarDays(fromKey(a), fromKey(b));

const f = (k: DayKey, pattern: string) => format(fromKey(k), pattern, { locale: fr });
export const fmtLong = (k: DayKey) => f(k, 'EEEE d MMMM'); // samedi 5 décembre
export const fmtShort = (k: DayKey) => f(k, 'd MMM'); // 5 déc.
export const fmtWeekdayShort = (k: DayKey) => f(k, 'EEE d MMM'); // sam. 5 déc.
export const fmtMonth = (y: number, m: number) => format(new Date(y, m, 1), 'MMMM yyyy', { locale: fr });
export const fmtRange = (a: DayKey, b: DayKey) =>
  a.slice(0, 7) === b.slice(0, 7) ? `${fromKey(a).getDate()} – ${fmtShort(b)}` : `${fmtShort(a)} – ${fmtShort(b)}`;

export const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const plural = (n: number, w: string) => `${n} ${w}${Math.abs(n) > 1 ? 's' : ''}`;

/** « Aujourd'hui », « Demain », « Dans 3 jours », « Il y a 2 jours » */
export const countdown = (date: DayKey, today: DayKey) => {
  const n = diffDays(date, today);
  if (n === 0) return 'Aujourd’hui';
  if (n === 1) return 'Demain';
  if (n === -1) return 'Hier';
  return n > 0 ? `Dans ${plural(n, 'jour')}` : `Il y a ${plural(-n, 'jour')}`;
};

/** Jours affichés pour un mois (semaines complètes, lundi en premier). */
export function monthGrid(y: number, m: number): DayKey[] {
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const inMonth = new Date(y, m + 1, 0).getDate();
  const total = Math.ceil((offset + inMonth) / 7) * 7;
  return Array.from({ length: total }, (_, i) => toKey(new Date(y, m, 1 - offset + i)));
}
