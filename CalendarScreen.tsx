import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, Droplet, NotebookPen, Settings2, X } from 'lucide-react';
import { fmtLong, fmtMonth, fromKey, monthGrid, type DayKey } from '../../domain/dates';
import type { Luna } from '../../data/useLuna';
import { Button, Card, Eyebrow, IconButton, MoonIcon, PageTitle, Sheet } from '../../ui/components';
import { fullMoonDays } from '../../domain/moon';
import { COLORS, LIBIDO_BG, PHASE_STYLE, cx } from '../../ui/theme';
import { JournalForm } from '../journal/JournalForm';
import { CycleSettings } from '../settings/CycleSettings';

export function CalendarScreen({ luna, selected, setSelected, desktop, toast }: {
  luna: Luna; selected: DayKey | null; setSelected: (d: DayKey | null) => void; desktop: boolean; toast: (m: string) => void;
}) {
  const a = luna.analysis;
  const [editPeriods, setEditPeriods] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const anchor = fromKey(selected ?? a.today);
  const [ym, setYm] = useState({ y: anchor.getFullYear(), m: anchor.getMonth() });
  const panelDate = editPeriods ? null : selected;
  const gridRef = useRef<HTMLDivElement>(null);

  // Le mois suit le jour choisi.
  useEffect(() => {
    if (!selected) return;
    const d = fromKey(selected);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  }, [selected]);

  // Mobile : à l'ouverture du journal, le calendrier remonte pour rester visible au-dessus du panneau.
  useEffect(() => {
    if (desktop || !selected || !gridRef.current) return;
    window.scrollTo({ top: gridRef.current.getBoundingClientRect().top + window.scrollY - 8, behavior: 'smooth' });
  }, [selected, desktop]);

  const move = (k: number) => setYm(({ y, m }) => { const d = new Date(y, m + k, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const days = monthGrid(ym.y, ym.m);
  const moons = fullMoonDays(days[0], days[days.length - 1]);

  const journal = panelDate && (
    <JournalForm key={panelDate} date={panelDate} today={a.today} entry={luna.entries[panelDate]}
      onSave={(d, e) => { luna.saveJournal(d, e); setSelected(null); toast(e ? 'Journal enregistré' : 'Journal effacé'); }}
      onDateChange={setSelected} />
  );

  return (
    <>
      <PageTitle compact kicker="Calendrier" title={fmtMonth(ym.y, ym.m)}
        right={
          <div className="flex items-center">
            <IconButton label="Mois précédent" onClick={() => move(-1)}><ChevronLeft size={22} /></IconButton>
            <IconButton label="Mois suivant" onClick={() => move(1)}><ChevronRight size={22} /></IconButton>
            <IconButton label="Paramètres du cycle" onClick={() => setSettingsOpen(true)}><Settings2 size={20} /></IconButton>
          </div>
        } />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-4" ref={gridRef}>
          {editPeriods ? (
            <div className="flex animate-fade items-center gap-3 rounded-2xl bg-poudre/35 px-4 py-3">
              <Droplet size={20} className="shrink-0 text-rose" aria-hidden="true" />
              <p className="flex-1 text-[14px] leading-snug text-ink">Touchez les jours où vous avez eu vos règles pour les ajouter ou les retirer.</p>
              <Button className="shrink-0 px-4" onClick={() => setEditPeriods(false)}><Check size={18} /> Terminé</Button>
            </div>
          ) : (
            <Button variant="soft" className="w-full sm:w-auto" onClick={() => { setSelected(null); setEditPeriods(true); }}>
              <Droplet size={18} className="text-rose" /> Modifier mes règles
            </Button>
          )}

          <Card padding="px-3 pb-3 pt-4 sm:px-4" className={cx('transition', editPeriods && 'ring-2 ring-rose/50')}>
            <div className="mb-1 flex items-center justify-between px-2">
              <span className="text-[13px] text-muted">{editPeriods ? 'Les jours futurs ne sont pas modifiables' : 'Touchez un jour pour ouvrir le journal'}</span>
              <button type="button"
                onClick={() => { const t = fromKey(a.today); setYm({ y: t.getFullYear(), m: t.getMonth() }); if (!editPeriods) setSelected(a.today); }}
                className="min-h-10 shrink-0 rounded-full px-3 text-[13px] font-semibold text-rose hover:bg-poudre/20">Aujourd’hui</button>
            </div>
            <div className="grid grid-cols-7 text-center text-[12px] font-medium text-muted" aria-hidden="true">
              {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i} className="py-2">{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-y-1" role="grid" aria-label={fmtMonth(ym.y, ym.m)}>
              {days.map((d) => (
                <DayCell key={d} date={d} luna={luna} fullMoon={moons.get(d)} outside={fromKey(d).getMonth() !== ym.m} selected={d === panelDate} editPeriods={editPeriods}
                  onClick={() => { if (!editPeriods) setSelected(d); else if (d <= a.today) luna.togglePeriod(d); }} />
              ))}
            </div>
          </Card>
          <Legend />
        </div>

        {desktop && (panelDate ? (
          <Card className="sticky top-8 animate-fade">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[24px] text-ink first-letter:uppercase">{fmtLong(panelDate)}</h2>
              <IconButton label="Fermer" onClick={() => setSelected(null)}><X size={20} /></IconButton>
            </div>
            {journal}
          </Card>
        ) : (
          <Card className="sticky top-8">
            <p className="font-serif text-[22px] text-ink">Journal quotidien</p>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">Touchez un jour du calendrier pour remplir votre journal ou relire une journée passée.</p>
            {!editPeriods && <Button className="mt-4" onClick={() => setSelected(a.today)}><NotebookPen size={18} /> Journal d’aujourd’hui</Button>}
          </Card>
        ))}
      </div>

      {!desktop && <Sheet open={!!panelDate} onClose={() => setSelected(null)} title={panelDate ? fmtLong(panelDate) : ''}>{journal}</Sheet>}
      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Paramètres du cycle" dim>
        <CycleSettings luna={luna} />
      </Sheet>
      {/* espace pour que le bas du calendrier reste accessible au-dessus du panneau */}
      {!desktop && panelDate && <div className="h-[52dvh]" aria-hidden="true" />}
    </>
  );
}

/**
 * Un jour du calendrier.
 * Remplissage : règles enregistrées › forte libido notée (4 ou 5) › SPM.
 * Pointillés : règles prévues (rose), ovulation estimée (violet). Petite lune : jour de pleine lune.
 */
function DayCell({ date, luna, outside, selected, editPeriods, onClick, fullMoon }: {
  date: DayKey; luna: Luna; outside: boolean; selected: boolean; editPeriods: boolean; onClick: () => void;
  fullMoon?: Date; // instant du pic, si la pleine lune a lieu ce jour-là
}) {
  const a = luna.analysis;
  const entry = luna.entries[date];
  const locked = editPeriods && date > a.today;
  const recorded = a.recordedPeriodDays.has(date);
  const predicted = !recorded && a.predictedPeriodDays.has(date);
  const libido = !recorded && (entry?.libido ?? 0) >= 4;
  const spm = a.phaseDays.get(date) === 'spm';
  const ovulation = !recorded && a.ovulationDays.has(date);
  const isToday = date === a.today;
  const moonText = fullMoon
    ? `Pleine lune à ${new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(fullMoon).replace(':', ' h ')}`
    : '';
  const bg = recorded ? COLORS.rose : libido ? LIBIDO_BG : spm && !predicted ? PHASE_STYLE.spm.bg : undefined;
  const desc = [fmtLong(date), recorded && 'règles enregistrées', predicted && 'règles prévues', ovulation && 'ovulation estimée',
    libido && 'forte libido', spm && !predicted && 'SPM', moonText, isToday && 'aujourd’hui'].filter(Boolean).join(', ');
  return (
    <button type="button" role="gridcell" disabled={locked} onClick={onClick}
      aria-label={editPeriods ? `${desc} — ${recorded ? 'retirer' : 'ajouter'} un jour de règles` : desc}
      aria-selected={selected} aria-pressed={editPeriods ? recorded : undefined}
      className={cx('relative flex h-12 items-center justify-center transition', outside && 'opacity-40', locked && 'opacity-30')}>
      <span style={bg ? { background: bg } : undefined}
        className={cx('relative grid h-10 w-10 place-items-center rounded-full text-[15px] transition duration-200',
          recorded ? 'font-semibold text-white' : 'text-ink', !bg && 'hover:bg-beige/60',
          predicted && 'border-2 border-dashed border-rose', ovulation && 'border-2 border-dashed border-violet',
          isToday && 'font-bold underline decoration-2 underline-offset-[5px]',
          editPeriods && !recorded && !locked && 'ring-1 ring-rose/40',
          selected && 'ring-2 ring-ink ring-offset-2 ring-offset-white')}>
        {fromKey(date).getDate()}
      </span>
      {fullMoon && <MoonIcon className="absolute -top-0.5 right-0 sm:right-1.5" title={moonText} />}
    </button>
  );
}

function Legend() {
  const items: [ReactNode, string][] = [
    [<span className="h-7 w-7 rounded-full bg-rose" />, 'Règles enregistrées'],
    [<span className="h-7 w-7 rounded-full border-2 border-dashed border-rose" />, 'Règles prévues'],
    [<span className="h-7 w-7 rounded-full border-2 border-dashed border-violet" />, 'Ovulation estimée'],
    [<span className="h-7 w-7 rounded-full" style={{ background: PHASE_STYLE.spm.bg }} />, 'SPM'],
    [<span className="h-7 w-7 rounded-full" style={{ background: LIBIDO_BG }} />, 'Forte libido'],
    [<MoonIcon size={14} />, 'Pleine lune'],
  ];
  return (
    <Card>
      <Eyebrow className="mb-3">Légende</Eyebrow>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5">
        {items.map(([swatch, label]) => (
          <li key={label} className="flex items-center gap-3">
            <span className="grid shrink-0 place-items-center" aria-hidden="true">{swatch}</span>
            <span className="text-[14px] text-ink">{label}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
