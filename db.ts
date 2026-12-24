// Stockage local : IndexedDB, dans le navigateur de l'appareil uniquement.
// Aucune donnée ne quitte l'appareil. Chaque appareil (et chaque utilisatrice) a sa propre base.
import { DEFAULT_SETTINGS, EMPTY_CONFIRMATION, type Entries, type Entry, type PeriodConfirmation, type Settings } from '../domain/types';

const DB_NAME = 'luna-db';
/** Incrémenter à chaque changement de structure, et ajouter l'étape de migration dans `upgrade`. */
const DB_VERSION = 1;
const ENTRIES = 'entries'; // clé = date YYYY-MM-DD, valeur = Entry
const KV = 'kv'; // réglages ('settings') et confirmations des règles ('confirmation')

function upgrade(db: IDBDatabase, oldVersion: number) {
  if (oldVersion < 1) {
    db.createObjectStore(ENTRIES);
    db.createObjectStore(KV);
  }
  // if (oldVersion < 2) { … migration future … }
}

let dbPromise: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => upgrade(req.result, e.oldVersion);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
const result = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

export async function loadAll(): Promise<{ entries: Entries; settings: Settings; confirmation: PeriodConfirmation }> {
  const db = await open();
  const tx = db.transaction([ENTRIES, KV], 'readonly');
  const [keys, values, settings, confirmation] = await Promise.all([
    result(tx.objectStore(ENTRIES).getAllKeys()),
    result(tx.objectStore(ENTRIES).getAll()),
    result(tx.objectStore(KV).get('settings')),
    result(tx.objectStore(KV).get('confirmation')), // absent dans les données plus anciennes : valeur vide par défaut
  ]);
  const entries: Entries = {};
  keys.forEach((k, i) => { entries[String(k)] = values[i] as Entry; });
  return {
    entries,
    settings: { ...DEFAULT_SETTINGS, ...(settings as Settings | undefined) },
    confirmation: { ...EMPTY_CONFIRMATION, ...(confirmation as PeriodConfirmation | undefined) },
  };
}

/** Écrit (ou supprime, si `null`) un ensemble de journées en une seule transaction. */
export async function writeEntries(changes: Record<string, Entry | null>): Promise<void> {
  const db = await open();
  const tx = db.transaction(ENTRIES, 'readwrite');
  const store = tx.objectStore(ENTRIES);
  Object.entries(changes).forEach(([k, v]) => (v ? store.put(v, k) : store.delete(k)));
  return done(tx);
}

export async function writeSettings(settings: Settings): Promise<void> {
  const db = await open();
  const tx = db.transaction(KV, 'readwrite');
  tx.objectStore(KV).put(settings, 'settings');
  return done(tx);
}

export async function writeConfirmation(confirmation: PeriodConfirmation): Promise<void> {
  const db = await open();
  const tx = db.transaction(KV, 'readwrite');
  tx.objectStore(KV).put(confirmation, 'confirmation');
  return done(tx);
}

export async function clearAll(): Promise<void> {
  const db = await open();
  const tx = db.transaction([ENTRIES, KV], 'readwrite');
  tx.objectStore(ENTRIES).clear();
  tx.objectStore(KV).clear();
  return done(tx);
}

/**
 * Demande au navigateur de ne pas effacer les données en cas de manque d'espace.
 * Sur iPhone, l'accord est donné en priorité aux applications ajoutées à l'écran d'accueil.
 */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
