// État de l'application : chargé depuis IndexedDB, chaque modification est enregistrée immédiatement.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { analyse } from '../domain/cycle';
import { addDays, diffDays, todayKey } from '../domain/dates';
import { DEFAULT_SETTINGS, EMPTY_CONFIRMATION, type Entries, type Entry, type PeriodAnswer, type PeriodConfirmation, type Settings } from '../domain/types';
import { clearAll, loadAll, requestPersistence, writeConfirmation, writeEntries, writeSettings } from './db';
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
  const [confirmation, setConfirmationState] = useState<PeriodConfirmation>(EMPTY_CONFIRMATION);
  const [ready, setReady] = useState(false);
  const ref = useRef(entries);
  ref.current = entries;

  useEffect(() => {
    loadAll()
      .then((d) => { setEntries(d.entries); setSettingsState(d.settings); setConfirmationState(d.confirmation); })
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
    setConfirmationState(EMPTY_CONFIRMATION);
    clearAll().catch(() => onError('L’effacement a échoué.'));
  }, [onError]);

  const analysis = useMemo(() => analyse(entries, settings, today, confirmation.delays), [entries, settings, today, confirmation]);
  const demoCount = useMemo(() => Object.values(entries).filter((e) => e.demo).length, [entries]);

  /** Faut-il poser la question des règles aujourd'hui ? (une seule fois par jour) */
  const askPeriodToday = !!analysis.current?.due && !confirmation.answers[today] && !analysis.recordedPeriodDays.has(today);

  /**
   * OUI : début réel des règles aujourd'hui, 3 jours de règles enregistrés (une entrée par date, donc sans doublon).
   * NON : aucune règle enregistrée ; la date estimée passe au lendemain (durée estimée du cycle + 1 jour).
   */
  const answerPeriod = useCallback((answer: PeriodAnswer) => {
    const cur = analysis.current;
    if (!cur) return;
    if (answer === 'oui') {
      const changes: Record<string, Entry> = {};
      for (let i = 0; i < 3; i++) {
        const d = addDays(today, i);
        const { demo: _demo, ...rest } = ref.current[d] ?? {};
        void _demo;
        changes[d] = { ...rest, regles: true };
      }
      commit(changes);
    }
    const base = addDays(cur.start, cur.plannedLen - cur.delay); // date estimée sans décalage
    const next: PeriodConfirmation = {
      answers: { ...confirmation.answers, [today]: answer },
      delays: answer === 'non' ? { ...confirmation.delays, [cur.start]: diffDays(addDays(today, 1), base) } : confirmation.delays,
    };
    setConfirmationState(next);
    writeConfirmation(next).catch(() => onError('L’enregistrement de la réponse a échoué.'));
  }, [analysis, confirmation, today, commit, onError]);

  return {
    ready, today, entries, settings, analysis, demoCount, askPeriodToday,
    saveJournal, togglePeriod, setSettings, addDemo, removeDemo, resetAll, answerPeriod,
  };
}
export type Luna = ReturnType<typeof useLuna>;
