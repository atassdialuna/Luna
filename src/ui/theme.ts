// Jetons du système de design (les mêmes valeurs sont déclarées pour Tailwind dans index.css).
import type { Phase } from '../domain/cycle';
import type { Metric } from '../domain/types';

export const COLORS = {
  creme: '#FAF7F2', beige: '#EDE4DA', poudre: '#DDB9BC', rose: '#B77D8A',
  lavande: '#E9E3F0', violet: '#9A86AD', ink: '#514B4A', muted: '#948985',
};

/** Une couleur pastel par indicateur (courbes des rapports). */
export const METRIC_COLORS: Record<Metric, string> = {
  energie: '#E0A07E', // pêche
  moral: '#A996CC', // lavande soutenue
  sommeil: '#86AECF', // bleu pastel
  libido: '#8FC199', // vert pastel
};

/** Couleur par phase : `ring` pour l'anneau de l'accueil, `bg` pour les pastilles. */
export const PHASE_STYLE: Record<Phase, { label: string; ring: string; bg: string }> = {
  menstruelle: { label: 'Règles', ring: '#B77D8A', bg: '#F1DEDF' },
  folliculaire: { label: 'Phase folliculaire', ring: '#E0A07E', bg: '#F8E6DA' },
  ovulatoire: { label: 'Ovulation', ring: '#9A86AD', bg: '#E2D8EF' },
  luteale: { label: 'Phase lutéale', ring: '#86AECF', bg: '#DEEAF3' },
  spm: { label: 'SPM · phase lutéale', ring: '#E58FA8', bg: '#FBE0E8' },
};

export const LIBIDO_BG = '#D2E8CD'; // vert pâle : libido notée 4 ou 5

/** 5 niveaux bien distincts pour le tableau « jour par jour » (1 = bas, 5 = haut). */
export const LEVELS = ['#F8EFEC', '#EDD2D3', '#DCAAB1', '#C6848F', '#A5606F'];
export const levelColor = (v: number) => LEVELS[Math.min(5, Math.max(1, Math.round(v))) - 1];

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
