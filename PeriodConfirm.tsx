// Fenêtre « Tes règles ont-elles commencé aujourd'hui ? », le jour estimé des règles (puis chaque jour suivant tant que « Non »).
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Droplet } from 'lucide-react';
import { fmtLong, plural, type DayKey } from '../../domain/dates';
import type { PeriodAnswer } from '../../domain/types';
import type { Luna } from '../../data/useLuna';
import { Button } from '../../ui/components';

export function PeriodConfirm({ luna, onCalendar }: { luna: Luna; onCalendar: () => void }) {
  const [result, setResult] = useState<null | { answer: PeriodAnswer; date: DayKey }>(null);
  const a = luna.analysis;
  const c = a.current;
  const ask = luna.askPeriodToday && !result;
  if (!ask && !result) return null;

  const answer = (ans: PeriodAnswer) => { luna.answerPeriod(ans); setResult({ answer: ans, date: luna.today }); };
  const close = () => setResult(null);
  const actions = (
    <div className="mt-5 grid grid-cols-2 gap-3">
      <Button variant="soft" onClick={close}>Fermer</Button>
      <Button onClick={() => { close(); onCalendar(); }}>Voir le calendrier</Button>
    </div>
  );

  return createPortal(
    <>
      <div className="fixed inset-0 z-40 animate-fade bg-ink/25" aria-hidden="true" />
      <div role="alertdialog" aria-modal="true" aria-labelledby="period-confirm-title"
        className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-[420px] -translate-y-1/2 animate-fade rounded-[28px] bg-creme p-6 text-center shadow-sheet ring-1 ring-beige">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-poudre/40">
          <Droplet size={26} className="text-rose" aria-hidden="true" />
        </span>
        {ask && c ? (
          <>
            <h2 id="period-confirm-title" className="mt-4 font-serif text-[28px] leading-tight text-ink">Tes règles ont-elles commencé aujourd’hui ?</h2>
            <p className="mt-2 text-[14px] text-muted">
              {c.late > 0 ? `Elles étaient estimées le ${fmtLong(c.nextStart)}.` : 'Elles étaient estimées pour aujourd’hui.'}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="soft" onClick={() => answer('non')}>Non</Button>
              <Button onClick={() => answer('oui')}>Oui</Button>
            </div>
          </>
        ) : result?.answer === 'oui' ? (
          <>
            <h2 id="period-confirm-title" className="mt-4 font-serif text-[28px] leading-tight text-ink">C’est noté</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              Début des règles enregistré le {fmtLong(result.date)}. Les 3 premiers jours sont ajoutés au calendrier.
            </p>
            {c && (
              <p className="mt-3 rounded-2xl bg-white/80 px-4 py-3 text-[14px] leading-relaxed text-ink ring-1 ring-beige">
                Prochain jour d’ovulation : <strong className="font-semibold">{a.nextOvulation ? fmtLong(a.nextOvulation) : '—'}</strong><br />
                Prochaines règles : <strong className="font-semibold">{fmtLong(c.nextStart)}</strong>
              </p>
            )}
            <p className="mt-3 text-[12px] leading-relaxed text-muted">Une erreur ? Corrigez à tout moment avec « Modifier mes règles » dans le calendrier.</p>
            {actions}
          </>
        ) : result && c ? (
          <>
            <h2 id="period-confirm-title" className="mt-4 font-serif text-[28px] leading-tight text-ink">Prévision décalée</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              Règles désormais estimées le <strong className="font-semibold">{fmtLong(c.nextStart)}</strong>. La question te sera reposée ce jour-là.
            </p>
            <p className="mt-3 text-[13px] text-muted">
              Durée estimée du cycle en cours : {plural(c.plannedLen, 'jour')} ({a.cycleLen} + {plural(c.delay, 'jour')} de décalage).
            </p>
            {actions}
          </>
        ) : null}
      </div>
    </>,
    document.body,
  );
}
