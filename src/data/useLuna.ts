// État de l'application : chargé depuis IndexedDB, chaque modification est enregistrée immédiatement.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { analyse } from '../domain/cycle';
import { todayKey } from '../domain/dates';
import { DEFAULT_SETTINGS, type Entries, type Entry, type Settings } from '../domain/types';
import { clearAll, loadAll, requestPersistence, writeEntries, writeSettings } from './db';
import { demoEntries } from './demo';

const hasData = (e: Entry) => Object.keys(e).some((k) => k !== 'demo');

/** Se met à jour à minuit si l'application reste ouverte. */
function useToday() {
  const [today, setToday] = useState(todayKey);
  useEffect(() => {
    const tick = () => setToday(todayKey());
    const id = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return today;
}

export function useLuna(onError: (msg: string) => void) {
  const today = useToday();
  const [entries, setEntries] = useState<Entries>({});
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const ref = useRef(entries);
  ref.current = entries;

  useEffect(() => {
    loadAll()
      .then((d) => { setEntries(d.entries); setSettingsState(d.settings); })
      .catch(() => onError('Impossible de lire les données enregistrées sur cet appareil.'))
      .finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Applique des changements à l'état et les enregistre. */
  const commit = useCallback((changes: Record<string, Entry | null>) => {
    setEntries((prev) => {
      const next = { ...prev };
      Object.entries(changes).forEach(([k, v]) => (v ? (next[k] = v) : delete next[k]));
      return next;
    });
    writeEntries(changes).catch(() => onError('L’enregistrement a échoué. Réessayez.'));
    requestPersistence();
  }, [onError]);

  /** Champs du journal ; le jour de règles éventuel est conservé (il se modifie à part). */
  const saveJournal = useCallback((date: string, journal: Entry | null) => {
    const next: Entry = { ...(journal ?? {}) };
    if (ref.current[date]?.regles) next.regles = true;
    commit({ [date]: hasData(next) ? next : null });
  }, [commit]);

  const togglePeriod = useCallback((date: string) => {
    const next: Entry = { ...ref.current[date] };
    if (next.regles) delete next.regles; else next.regles = true;
    commit({ [date]: hasData(next) ? next : null });
  }, [commit]);

  const setSettings = useCallback((s: Settings) => {
    setSettingsState(s);
    writeSettings(s).catch(() => onError('L’enregistrement des réglages a échoué.'));
  }, [onError]);

  const addDemo = useCallback(() => {
    const demo = demoEntries(todayKey());
    const changes: Record<string, Entry> = {};
    Object.entries(demo).forEach(([k, v]) => { if (!ref.current[k]) changes[k] = v; }); // vos données restent prioritaires
    commit(changes);
  }, [commit]);

  const removeDemo = useCallback(() => {
    const changes: Record<string, null> = {};
    Object.entries(ref.current).forEach(([k, v]) => { if (v.demo) changes[k] = null; });
    commit(changes);
  }, [commit]);

  const resetAll = useCallback(() => {
    setEntries({});
    setSettingsState(DEFAULT_SETTINGS);
    clearAll().catch(() => onError('L’effacement a échoué.'));
  }, [onError]);

  const analysis = useMemo(() => analyse(entries, settings, today), [entries, settings, today]);
  const demoCount = useMemo(() => Object.values(entries).filter((e) => e.demo).length, [entries]);

  return { ready, today, entries, settings, analysis, demoCount, saveJournal, togglePeriod, setSettings, addDemo, removeDemo, resetAll };
}
export type Luna = ReturnType<typeof useLuna>;
