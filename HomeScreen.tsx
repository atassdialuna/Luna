import { Info, NotebookPen } from 'lucide-react';
import { addDays, capitalize, countdown, fmtLong, plural } from '../../domain/dates';
import { hasJournal } from '../../domain/types';
import type { Luna } from '../../data/useLuna';
import { Button, Card, CycleRing, Eyebrow, PageTitle } from '../../ui/components';
import { PHASE_STYLE } from '../../ui/theme';
import { EntrySummary } from '../journal/EntrySummary';

export function HomeScreen({ luna, onOpenJournal, onShowDemo }: { luna: Luna; onOpenJournal: () => void; onShowDemo: () => void }) {
  const a = luna.analysis;
  const c = a.current;
  const todayEntry = luna.entries[a.today];
  const filled = hasJournal(todayEntry);
  return (
    <>
      <PageTitle kicker="Aujourd’hui" title={fmtLong(a.today)} />
      <Button className="mb-5 w-full sm:w-auto" onClick={onOpenJournal}>
        <NotebookPen size={18} /> {filled ? 'Modifier mon journal' : 'Remplir mon journal'}
      </Button>

      {!c ? (
        <Card className="text-center">
          <p className="font-serif text-[26px] text-ink">Bienvenue dans Luna</p>
          <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-muted">
            Dans le calendrier, touchez « Modifier mes règles » et indiquez vos derniers jours de règles : Luna pourra alors estimer votre cycle.
          </p>
          <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-muted">Vos données restent uniquement sur cet appareil.</p>
          {luna.demoCount === 0 && (
            <Button variant="soft" className="mt-5" onClick={onShowDemo}>Découvrir avec des données de démonstration</Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CycleRing day={c.day} length={a.cycleLen} color={PHASE_STYLE[c.phase].ring}>
              <Eyebrow>Jour du cycle</Eyebrow>
              <span className="font-serif text-[64px] leading-none text-ink">{c.day}</span>
            </CycleRing>
            <div className="mt-5 text-center">
              <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[14px] font-medium text-ink" style={{ background: PHASE_STYLE[c.phase].bg }}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: PHASE_STYLE[c.phase].ring }} aria-hidden="true" />
                {PHASE_STYLE[c.phase].label}
              </span>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Card className="flex flex-col justify-center" padding="p-4 sm:p-5">
              <Eyebrow>Prochaines règles</Eyebrow>
              <p className="mt-2 text-balance font-serif text-[23px] leading-[1.1] text-ink sm:text-[32px]">
                {c.late > 0 ? `En retard de ${plural(c.late, 'jour')}` : countdown(c.nextStart, a.today)}
              </p>
              <p className="mt-1 text-[14px] text-muted">({capitalize(fmtLong(c.late > 0 ? addDays(c.start, a.cycleLen) : c.nextStart))})</p>
            </Card>
            <Card className="flex flex-col justify-center" padding="p-4 sm:p-5">
              <Eyebrow>Prochain jour d’ovulation</Eyebrow>
              {a.nextOvulation && (
                <>
                  <p className="mt-2 text-balance font-serif text-[23px] leading-[1.1] text-ink sm:text-[32px]">{countdown(a.nextOvulation, a.today)}</p>
                  <p className="mt-1 text-[14px] text-muted">({capitalize(fmtLong(a.nextOvulation))})</p>
                </>
              )}
            </Card>
          </div>

          <Card className="lg:col-span-2">
            <Eyebrow>Ressentis du jour</Eyebrow>
            {filled ? <EntrySummary entry={todayEntry!} /> : <p className="mt-2 text-[15px] text-muted">Votre journal du jour n’est pas encore rempli.</p>}
          </Card>
        </div>
      )}

      <p className="mt-6 flex gap-2 text-[12px] leading-relaxed text-muted">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        Les estimations sont indicatives, calculées à partir de vos données. Elles ne constituent ni un avis médical ni une méthode de contraception.
      </p>
    </>
  );
}
