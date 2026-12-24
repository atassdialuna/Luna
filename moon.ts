// Pleines lunes astronomiques, calculées sur l'appareil (hors ligne) avec l'algorithme de Jean Meeus
// (« Astronomical Algorithms », chap. 49). Précision d'environ une minute.
import { toKey, type DayKey } from './dates';

const rad = Math.PI / 180;
const sin = (deg: number) => Math.sin(deg * rad);

/** Instant du pic de la pleine lune de la lunaison k (k entier, 0 = janvier 2000). */
export function fullMoonInstant(kInt: number): Date {
  const k = kInt + 0.5;
  const T = k / 1236.85;
  const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4;
  const O = 124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3;
  jde +=
    -0.40614 * sin(Mp) + 0.17302 * E * sin(M) + 0.01614 * sin(2 * Mp) + 0.01043 * sin(2 * F)
    + 0.00734 * E * sin(Mp - M) - 0.00514 * E * sin(Mp + M) + 0.00209 * E * E * sin(2 * M)
    - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M)
    - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F)
    - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(O) - 0.00007 * sin(Mp + 2 * M)
    + 0.00004 * sin(2 * Mp - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F)
    + 0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F) + 0.00003 * sin(Mp - M + 2 * F)
    - 0.00002 * sin(Mp - M - 2 * F) - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
  // Corrections planétaires
  const A: [number, number][] = [
    [299.77 + 0.107408 * k - 0.009173 * T2, 0.000325], [251.88 + 0.016321 * k, 0.000165], [251.83 + 26.651886 * k, 0.000164],
    [349.42 + 36.412478 * k, 0.000126], [84.66 + 18.206239 * k, 0.00011], [141.74 + 53.303771 * k, 0.000062],
    [207.14 + 2.453732 * k, 0.00006], [154.84 + 7.30686 * k, 0.000056], [34.52 + 27.261239 * k, 0.000047],
    [207.19 + 0.121824 * k, 0.000042], [291.34 + 1.844379 * k, 0.00004], [161.72 + 24.198154 * k, 0.000037],
    [239.56 + 25.513099 * k, 0.000035], [331.55 + 3.592518 * k, 0.000023],
  ];
  A.forEach(([a, c]) => { jde += c * sin(a); });
  const jdUT = jde - 69 / 86400; // temps terrestre → temps universel (ΔT ≈ 69 s)
  return new Date((jdUT - 2440587.5) * 86400000);
}

/**
 * Jours de pleine lune entre deux dates incluses → instant du pic.
 * Le jour est celui du fuseau horaire de l'appareil (ex. pic à 23 h 23 UTC le 20 = le 21 en France).
 */
export function fullMoonDays(from: DayKey, to: DayKey): Map<DayKey, Date> {
  const [y, m] = from.split('-').map(Number);
  let k = Math.floor((y + (m - 1) / 12 - 2000) * 12.3685) - 2;
  const out = new Map<DayKey, Date>();
  for (let guard = 0; guard < 400; guard++, k++) {
    const instant = fullMoonInstant(k);
    const date = toKey(instant);
    if (date > to) break;
    if (date >= from) out.set(date, instant);
  }
  return out;
}
