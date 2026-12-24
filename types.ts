// Modèle de données de Luna. Toute évolution du format passe par une migration (voir data/db.ts).

export type Metric = 'energie' | 'moral' | 'sommeil' | 'libido';
export type Sport = 'natation' | 'velo' | 'abdos' | 'marche';

/** Ordre d'affichage dans le journal et les rapports. */
export const METRICS: { key: Metric; label: string; short: string; low: string; high: string }[] = [
  { key: 'energie', label: 'Énergie', short: 'Énergie', low: 'Basse', high: 'Haute' },
  { key: 'moral', label: 'Moral', short: 'Moral', low: 'Bas', high: 'Excellent' },
  { key: 'sommeil', label: 'Qualité du sommeil', short: 'Sommeil', low: 'Mauvaise', high: 'Excellente' },
  { key: 'libido', label: 'Libido', short: 'Libido', low: 'Faible', high: 'Forte' },
];

export const SPORTS: { key: Sport; label: string }[] = [
  { key: 'natation', label: 'Natation' },
  { key: 'velo', label: 'Vélo' },
  { key: 'abdos', label: 'Abdos' },
  { key: 'marche', label: 'Marche' },
];

/** Une journée. Tous les champs sont facultatifs. */
export interface Entry {
  energie?: number; // 1 à 5
  moral?: number;
  sommeil?: number;
  libido?: number;
  sport?: Sport[];
  notes?: string;
  /** Jour de règles — saisi uniquement via « Modifier mes règles » dans le calendrier. */
  regles?: boolean;
  /** Donnée de démonstration (fictive, supprimable). */
  demo?: boolean;
}
/** Clé = date locale au format YYYY-MM-DD. */
export type Entries = Record<string, Entry>;

export interface ManualValue { value: number; at: number }
export interface Settings {
  cycleLen: number; // valeur de départ
  periodLen: number; // valeur de départ
  /** Valeur manuelle, valable tant qu'aucun nouveau cycle complet n'est enregistré. */
  manualCycle?: ManualValue;
  manualPeriod?: ManualValue;
}
export const DEFAULT_SETTINGS: Settings = { cycleLen: 22, periodLen: 4 };

/** Réponses à « Tes règles ont-elles commencé aujourd'hui ? » et décalages de prévision qui en découlent. */
export type PeriodAnswer = 'oui' | 'non';
export interface PeriodConfirmation {
  /** Réponse par jour : la question n'est jamais reposée le même jour. */
  answers: Record<string, PeriodAnswer>;
  /** Décalage (en jours) de la date estimée des règles, par date de début du cycle concerné. */
  delays: Record<string, number>;
}
export const EMPTY_CONFIRMATION: PeriodConfirmation = { answers: {}, delays: {} };

/** Le journal est-il rempli ? (les jours de règles ne comptent pas : ils se saisissent à part) */
export const hasJournal = (e?: Entry) =>
  !!e && (METRICS.some((m) => e[m.key] !== undefined) || !!e.sport?.length || !!e.notes);
