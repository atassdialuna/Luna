import { Info, RotateCcw } from 'lucide-react';
import type { Source } from '../../domain/cycle';
import type { Settings } from '../../domain/types';
import type { Luna } from '../../data/useLuna';
import { Stepper } from '../../ui/components';
import { plural } from '../../domain/dates';
import { cx } from '../../ui/theme';

const BADGE: Record<Source, string> = { auto: 'Automatique', manuel: 'Manuel', initial: 'Par défaut' };

function status(src: Source, n: number, what: 'cycle' | 'regles') {
  if (src === 'manuel')
    return `Valeur choisie manuellement. Elle sera recalculée automatiquement dès ${what === 'cycle' ? 'le prochain cycle complet enregistré' : 'les prochaines règles enregistrées'}.`;
  if (src === 'auto')
    return what === 'cycle'
      ? `Ajustée automatiquement : moyenne de vos ${Math.min(n, 6)} derniers cycles enregistrés.`
      : `Ajustée automatiquement : moyenne de vos ${Math.min(n, 6)} dernières règles enregistrées.`;
  return 'Valeur de départ. Elle s’ajustera automatiquement à partir de vos données.';
}

/** Durées habituelles : automatiques, modifiables à la main. Elles n'agissent que sur les prévisions. */
export function CycleSettings({ luna }: { luna: Luna }) {
  const { analysis: a, settings, setSettings } = luna;
  const row = (
    title: string, value: number, src: Source, n: number, what: 'cycle' | 'regles', min: number, max: number,
    set: (v: number) => void, reset: () => void,
  ) => (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[15px] font-medium text-ink">{title}</p>
          <span className={cx('mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-ink', src === 'manuel' ? 'bg-poudre/40' : 'bg-lavande')}>{BADGE[src]}</span>
        </div>
        <Stepper value={value} min={min} max={max} unit="jours" onChange={set} />
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">{status(src, n, what)}</p>
      {src === 'manuel' && (
        <button type="button" onClick={reset} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-violet">
          <RotateCcw size={14} /> Revenir au calcul automatique
        </button>
      )}
    </div>
  );
  const without = (k: keyof Settings) => { const s = { ...settings }; delete s[k]; return s; };
  return (
    <div className="space-y-6 py-2">
      {(a.current || a.completeCount > 0) && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-lavande/70 px-4 py-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted">Cycle en cours</p>
            <p className="mt-1 font-serif text-[24px] leading-tight text-ink">{a.current ? plural(a.current.plannedLen, 'jour') : '—'}</p>
            <p className="text-[12px] leading-snug text-muted">
              Durée estimée{a.current && a.current.delay > 0 ? `, dont ${plural(a.current.delay, 'jour')} de décalage` : ''}
            </p>
          </div>
          <div className="rounded-2xl bg-beige/50 px-4 py-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted">Dernier cycle</p>
            <p className="mt-1 font-serif text-[24px] leading-tight text-ink">
              {a.completeCount ? plural(a.cycles[a.completeCount - 1].length as number, 'jour') : '—'}
            </p>
            <p className="text-[12px] leading-snug text-muted">Durée réelle, entre deux débuts de règles</p>
          </div>
        </div>
      )}
      {row('Durée habituelle du cycle', a.cycleLen, a.cycleSource, a.completeCount, 'cycle', 15, 60,
        (v) => setSettings({ ...settings, manualCycle: { value: v, at: a.completeCount } }), () => setSettings(without('manualCycle')))}
      {row('Durée habituelle des règles', a.periodLen, a.periodSource, a.donePeriodCount, 'regles', 1, 10,
        (v) => setSettings({ ...settings, manualPeriod: { value: v, at: a.donePeriodCount } }), () => setSettings(without('manualPeriod')))}
      <p className="flex gap-2 rounded-2xl bg-beige/40 px-4 py-3 text-[13px] leading-relaxed text-ink">
        <Info size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
        Ces paramètres ne modifient que les prévisions futures. Les journées déjà enregistrées ne changent jamais : elles se modifient uniquement depuis le calendrier.
      </p>
    </div>
  );
}
