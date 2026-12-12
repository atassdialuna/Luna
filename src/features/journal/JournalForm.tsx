import { useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Trash2 } from 'lucide-react';
import { addDays, fmtLong, fmtMonth, fromKey, monthGrid, type DayKey } from '../../domain/dates';
import { METRICS, SPORTS, hasJournal, type Entry, type Sport } from '../../domain/types';
import { Button, Chip, IconButton, Scale } from '../../ui/components';
import { cx } from '../../ui/theme';

/** Journal quotidien : tous les champs sont facultatifs. */
export function JournalForm({ date, today, entry, onSave, onDateChange }: {
  date: DayKey; today: DayKey; entry?: Entry;
  onSave: (date: DayKey, journal: Entry | null) => void; onDateChange: (d: DayKey) => void;
}) {
  const [draft, setDraft] = useState<Entry>(() => ({ ...entry }));
  const set = <K extends keyof Entry>(k: K, v: Entry[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const toggleSport = (s: Sport) => {
    const cur = draft.sport ?? [];
    set('sport', cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]);
  };
  const submit = () => {
    const clean: Entry = {};
    METRICS.forEach(({ key }) => { if (draft[key] !== undefined) clean[key] = draft[key]; });
    if (draft.sport?.length) clean.sport = SPORTS.map((s) => s.key).filter((k) => draft.sport!.includes(k));
    if (draft.notes?.trim()) clean.notes = draft.notes.trim();
    onSave(date, hasJournal(clean) ? clean : null);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="pb-2">
      <DatePicker date={date} today={today} onChange={onDateChange} />
      {entry?.demo && (
        <p className="mb-1 rounded-xl bg-lavande px-3 py-2 text-[12px] text-ink">Cette journée contient des données de démonstration. En l’enregistrant, elle devient la vôtre.</p>
      )}
      {date > today && <p className="mb-1 text-[12px] text-muted">Date future : pensez à revenir la compléter le jour venu.</p>}

      <div className="divide-y divide-beige/70">
        {METRICS.map((m) => (
          <Scale key={m.key} label={m.label} low={m.low} high={m.high} value={draft[m.key]} onChange={(v) => set(m.key, v)} />
        ))}
      </div>

      <fieldset className="py-3">
        <legend className="mb-2 text-[15px] font-medium text-ink">Sport</legend>
        <div className="flex flex-wrap gap-2">
          {SPORTS.map((s) => <Chip key={s.key} selected={!!draft.sport?.includes(s.key)} onClick={() => toggleSport(s.key)}>{s.label}</Chip>)}
        </div>
      </fieldset>

      <label className="block py-3">
        <span className="mb-2 block text-[15px] font-medium text-ink">Notes</span>
        <textarea value={draft.notes ?? ''} onChange={(e) => set('notes', e.target.value)} rows={3}
          placeholder="Ce que vous souhaitez retenir de cette journée…"
          className="w-full resize-none rounded-2xl bg-white px-4 py-3 text-[16px] leading-relaxed text-ink outline-none ring-1 ring-beige placeholder:text-muted/80 focus:ring-2 focus:ring-violet/50" />
      </label>

      <div className="sticky bottom-0 -mx-1 flex gap-2 bg-gradient-to-t from-creme via-creme to-creme/0 px-1 pt-3">
        {hasJournal(entry) && (
          <Button variant="danger" ariaLabel="Effacer le journal de ce jour" onClick={() => onSave(date, null)}><Trash2 size={18} /></Button>
        )}
        <Button type="submit" className="flex-1">Enregistrer</Button>
      </div>
    </form>
  );
}

/** Choix de la date : bouton qui déplie un petit calendrier mensuel. */
function DatePicker({ date, today, onChange }: { date: DayKey; today: DayKey; onChange: (d: DayKey) => void }) {
  const [open, setOpen] = useState(false);
  const d0 = fromKey(date);
  const [ym, setYm] = useState({ y: d0.getFullYear(), m: d0.getMonth() });
  const move = (k: number) => setYm(({ y, m }) => { const d = new Date(y, m + k, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  return (
    <div className="py-2">
      <div className="flex items-center gap-1">
        <IconButton label="Jour précédent" onClick={() => onChange(addDays(date, -1))}><ChevronLeft size={20} /></IconButton>
        <button type="button" aria-expanded={open} onClick={() => { setYm({ y: d0.getFullYear(), m: d0.getMonth() }); setOpen(!open); }}
          className={cx('flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-medium text-ink transition',
            open ? 'bg-white ring-2 ring-violet/40' : 'bg-beige/50 hover:bg-beige')}>
          <CalendarDays size={17} className="text-violet" aria-hidden="true" />
          <span className="first-letter:uppercase">{fmtLong(date)}</span>
        </button>
        <IconButton label="Jour suivant" onClick={() => onChange(addDays(date, 1))}><ChevronRight size={20} /></IconButton>
      </div>
      {open && (
        <div className="mt-2 animate-fade rounded-2xl bg-white p-3 ring-1 ring-beige">
          <div className="flex items-center justify-between">
            <IconButton label="Mois précédent" onClick={() => move(-1)}><ChevronLeft size={18} /></IconButton>
            <span className="font-serif text-[19px] text-ink first-letter:uppercase">{fmtMonth(ym.y, ym.m)}</span>
            <IconButton label="Mois suivant" onClick={() => move(1)}><ChevronRight size={18} /></IconButton>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted" aria-hidden="true">
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => <span key={i} className="py-1">{x}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5">
            {monthGrid(ym.y, ym.m).map((k) => (
              <button key={k} type="button" aria-label={fmtLong(k)} aria-pressed={k === date} onClick={() => { onChange(k); setOpen(false); }}
                className={cx('mx-auto grid h-10 w-10 place-items-center rounded-full text-[14px] transition',
                  k === date ? 'bg-violet font-semibold text-white' : 'text-ink hover:bg-beige/60',
                  k === today && k !== date && 'font-bold underline decoration-2 underline-offset-4',
                  fromKey(k).getMonth() !== ym.m && 'opacity-35')}>
                {fromKey(k).getDate()}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
