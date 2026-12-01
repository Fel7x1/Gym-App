// Lokale Datenbank (IndexedDB). Alles bleibt auf dem Gerät.
// Beim Start wird alles in den Speicher geladen (Datenmenge ist klein),
// Schreibvorgänge gehen sofort in IndexedDB.

import { uid } from './util.js';

const DB_NAME = 'gym-app';
const DB_VERSION = 1;
export const STORES = [
  'settings',   // {id: key, v: value}
  'foods',      // eigene + gespeicherte Online-Lebensmittel
  'recipes',    // {id, name, items:[{food, g}], portions}
  'templates',  // Lieblingsmahlzeiten {id, name, items:[{food, g}]}
  'log',        // Ernährungseinträge {id, date, meal, food, g, time}
  'days',       // Tageswerte {id: 'YYYY-MM-DD', weight, sleep, steps, water, ...}
  'exercises',  // eigene Übungen
  'plans',      // Trainingstage {id, name, order, items:[...]}
  'workouts',   // abgeschlossene Trainings
  'measures',   // Körpermaße
  'blood',      // Blutwerte {id, date, key, value}
  'shopping',   // Einkaufsliste
  'todos',      // Umsetzungs-Checkliste
  'appts',      // Wochentermine
  'leftovers',  // Reste-Timer
];

let idb;
const cache = Object.fromEntries(STORES.map((s) => [s, new Map()]));

function req(r) {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

export async function openDB() {
  idb = await new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const tx = idb.transaction(STORES, 'readonly');
  await Promise.all(STORES.map(async (s) => {
    const rows = await req(tx.objectStore(s).getAll());
    for (const row of rows) cache[s].set(row.id, row);
  }));
}

function write(store, fn) {
  try {
    const tx = idb.transaction(store, 'readwrite');
    fn(tx.objectStore(store));
    tx.onerror = () => console.error('DB-Fehler', tx.error);
  } catch (e) { console.error(e); }
}

export const all = (store) => [...cache[store].values()];
export const get = (store, id) => cache[store].get(id);

export function put(store, obj) {
  if (!obj.id) obj.id = uid();
  obj.u = Date.now();
  cache[store].set(obj.id, obj);
  const copy = structuredClone(obj);
  write(store, (os) => os.put(copy));
  return obj;
}

export function del(store, id) {
  cache[store].delete(id);
  write(store, (os) => os.delete(id));
  // Grabstein, damit Löschungen beim Abgleich (iPhone ↔ iPad) übernommen werden
  const ts = setting('tombstones', []);
  ts.push({ s: store, id, t: Date.now() });
  setSetting('tombstones', ts.slice(-3000));
}

export function setting(key, def) {
  const r = cache.settings.get(key);
  return r ? r.v : (typeof def === 'object' && def !== null ? structuredClone(def) : def);
}
export function setSetting(key, v) {
  put('settings', { id: key, v });
}

/** Tageswerte */
export function day(date) {
  return cache.days.get(date) || { id: date };
}
export function updDay(date, patch) {
  const d = { ...day(date), ...patch };
  return put('days', d);
}

/* ---------- Backup ---------- */

export function exportData() {
  const data = {};
  for (const s of STORES) data[s] = all(s);
  return { app: 'gym-app', format: 1, exported: new Date().toISOString(), data };
}

/**
 * mode 'replace': alles ersetzen. mode 'merge': neuere Version gewinnt (für iPhone ↔ iPad).
 */
export async function importData(json, mode = 'merge') {
  if (!json || json.app !== 'gym-app' || !json.data) throw new Error('Keine gültige Backup-Datei');
  const incoming = json.data;
  if (mode === 'replace') {
    const tx = idb.transaction(STORES, 'readwrite');
    for (const s of STORES) {
      tx.objectStore(s).clear();
      cache[s].clear();
      for (const row of incoming[s] || []) { cache[s].set(row.id, row); tx.objectStore(s).put(row); }
    }
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    return;
  }
  // Merge
  const localTs = setting('tombstones', []);
  const inTs = (incoming.settings || []).find((r) => r.id === 'tombstones')?.v || [];
  const tomb = new Map();
  for (const t of [...localTs, ...inTs]) {
    const k = t.s + '|' + t.id;
    if (!tomb.has(k) || tomb.get(k) < t.t) tomb.set(k, t.t);
  }
  const tx = idb.transaction(STORES, 'readwrite');
  for (const s of STORES) {
    const os = tx.objectStore(s);
    for (const row of incoming[s] || []) {
      if (s === 'settings' && row.id === 'tombstones') continue;
      const cur = cache[s].get(row.id);
      if (!cur || (row.u || 0) > (cur.u || 0)) { cache[s].set(row.id, row); os.put(row); }
    }
    for (const [id, row] of cache[s]) {
      const t = tomb.get(s + '|' + id);
      if (t && t > (row.u || 0)) { cache[s].delete(id); os.delete(id); }
    }
  }
  const merged = [...tomb].map(([k, t]) => { const i = k.indexOf('|'); return { s: k.slice(0, i), id: k.slice(i + 1), t }; });
  const tsRow = { id: 'tombstones', v: merged.slice(-3000), u: Date.now() };
  cache.settings.set('tombstones', tsRow);
  tx.objectStore('settings').put(tsRow);
  await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
}

export async function requestPersist() {
  try {
    if (navigator.storage?.persisted && await navigator.storage.persisted()) return true;
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch { /* ignorieren */ }
  return false;
}
