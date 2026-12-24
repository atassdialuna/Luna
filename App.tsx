import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, ChartLine, FlaskConical, House, Settings2 } from 'lucide-react';
import { fmtLong, type DayKey } from './domain/dates';
import { useLuna } from './data/useLuna';
import { Brand, Sheet, Toast, useToast } from './ui/components';
import { cx } from './ui/theme';
import { HomeScreen } from './features/home/HomeScreen';
import { CalendarScreen } from './features/calendar/CalendarScreen';
import { JournalForm } from './features/journal/JournalForm';
import { ReportsScreen } from './features/reports/ReportsScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { PeriodConfirm } from './features/period/PeriodConfirm';

type Tab = 'accueil' | 'calendrier' | 'rapports' | 'reglages';
const TABS: { key: Tab; label: string; Icon: typeof House }[] = [
  { key: 'accueil', label: 'Accueil', Icon: House },
  { key: 'calendrier', label: 'Calendrier', Icon: CalendarDays },
  { key: 'rapports', label: 'Rapports', Icon: ChartLine },
  { key: 'reglages', label: 'Réglages', Icon: Settings2 },
];
const tabFromHash = (): Tab => TABS.find((t) => '#' + t.key === location.hash)?.key ?? 'accueil';

function useIsDesktop() {
  const q = '(min-width: 1024px)';
  const [d, setD] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const f = () => setD(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return d;
}

export default function App() {
  const [toast, setToast] = useToast();
  const showError = useCallback((m: string) => setToast(m), [setToast]);
  const luna = useLuna(showError);
  const desktop = useIsDesktop();
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [calDate, setCalDate] = useState<DayKey | null>(null);
  const [homeJournal, setHomeJournal] = useState<DayKey | null>(null);

  // Navigation par ancre (#calendrier…) : compatible GitHub Pages, et le bouton retour fonctionne.
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
    window.scrollTo({ top: 0 });
  }, [tab]);

  const go = (t: Tab) => { setCalDate(null); setTab(t); };
  const openDay = (d: DayKey) => { setCalDate(d); setTab('calendrier'); };

  if (!luna.ready) return <div className="min-h-dvh bg-creme" aria-busy="true" />;

  return (
    <div className="min-h-dvh bg-creme font-sans text-ink antialiased">
      <Toast message={toast} />
      <PeriodConfirm luna={luna} onCalendar={() => go('calendrier')} />

      {/* Navigation latérale (ordinateur, tablette paysage) */}
      <nav aria-label="Navigation principale" className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-beige bg-creme px-6 py-10 lg:flex">
        <Brand />
        <ul className="mt-10 space-y-1">
          {TABS.map(({ key, label, Icon }) => (
            <li key={key}>
              <button type="button" onClick={() => go(key)} aria-current={tab === key ? 'page' : undefined}
                className={cx('flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-[15px] font-medium transition',
                  tab === key ? 'bg-white text-rose shadow-soft' : 'text-muted hover:bg-beige/50 hover:text-ink')}>
                <Icon size={20} strokeWidth={tab === key ? 2.2 : 1.8} /> {label}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-auto text-[12px] leading-relaxed text-muted">Vos données restent sur cet appareil.</p>
      </nav>

      <main className="mx-auto max-w-[560px] px-5 pb-[calc(env(safe-area-inset-bottom)+112px)] pt-[calc(env(safe-area-inset-top)+20px)] lg:ml-64 lg:max-w-[1080px] lg:px-12 lg:pb-16 lg:pt-12">
        <div className="mb-4 lg:hidden"><Brand small /></div>
        {luna.demoCount > 0 && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-lavande px-4 py-3">
            <FlaskConical size={20} className="shrink-0 text-violet" aria-hidden="true" />
            <p className="flex-1 text-[13px] leading-snug text-ink">
              <strong className="font-semibold">Données de démonstration</strong> — {luna.demoCount} journées fictives, pour illustrer l’application.
            </p>
            <button type="button" onClick={() => { luna.removeDemo(); setToast('Données de démonstration supprimées'); }}
              className="min-h-11 shrink-0 rounded-full px-3 text-[13px] font-semibold text-violet hover:bg-white/60">Supprimer</button>
          </div>
        )}
        <div key={tab} className="animate-fade">
          {tab === 'accueil' && (
            <HomeScreen luna={luna} onOpenJournal={() => setHomeJournal(luna.today)}
              onShowDemo={() => { luna.addDemo(); setToast('Données de démonstration ajoutées'); }} />
          )}
          {tab === 'calendrier' && <CalendarScreen luna={luna} selected={calDate} setSelected={setCalDate} desktop={desktop} toast={setToast} />}
          {tab === 'rapports' && <ReportsScreen luna={luna} onOpenDay={openDay} />}
          {tab === 'reglages' && <SettingsScreen luna={luna} toast={setToast} />}
        </div>
      </main>

      {/* Journal ouvert depuis l'Accueil : on reste sur l'Accueil après l'enregistrement */}
      <Sheet open={!!homeJournal} onClose={() => setHomeJournal(null)} title={homeJournal ? fmtLong(homeJournal) : ''} dim>
        {homeJournal && (
          <JournalForm key={homeJournal} date={homeJournal} today={luna.today} entry={luna.entries[homeJournal]}
            onSave={(d, e) => { luna.saveJournal(d, e); setHomeJournal(null); setToast(e ? 'Journal enregistré' : 'Journal effacé'); }}
            onDateChange={setHomeJournal} />
        )}
      </Sheet>

      {/* Navigation inférieure (mobile) */}
      <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-30 border-t border-beige/80 bg-creme/92 backdrop-blur-md lg:hidden">
        <ul className="mx-auto flex max-w-[560px] justify-around px-2 pb-[calc(env(safe-area-inset-bottom)+6px)] pt-1.5">
          {TABS.map(({ key, label, Icon }) => (
            <li key={key} className="flex-1">
              <button type="button" onClick={() => go(key)} aria-current={tab === key ? 'page' : undefined}
                className={cx('flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium transition',
                  tab === key ? 'text-rose' : 'text-muted')}>
                <Icon size={22} strokeWidth={tab === key ? 2.2 : 1.7} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
