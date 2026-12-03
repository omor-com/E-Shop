// IndexedDB with a versioned schema. Add future migrations as new `if (from < n)` blocks.
const NAME = 'data-burner', VERSION = 1;
let dbp = null;
function migrate(d, from) {
  if (from < 1) {
    d.createObjectStore('sessions', { keyPath: 'id' }).createIndex('startedAt', 'startedAt');
    d.createObjectStore('samples', { keyPath: 'id', autoIncrement: true }).createIndex('sessionId', 'sessionId');
  }
}
export function openDb() {
  if (!('indexedDB' in self)) return Promise.reject(new Error('storage'));
  return (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(NAME, VERSION);
    r.onupgradeneeded = () => migrate(r.result, r.oldVersion);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
const tx = async (stores, mode, fn) => {
  const d = await openDb();
  return new Promise((res, rej) => {
    const t = d.transaction(stores, mode);
    const out = fn(t);
    t.oncomplete = () => res(out?.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
};
export const put = (store, v) => tx(store, 'readwrite', t => t.objectStore(store).put(v));
export const getAll = store => tx(store, 'readonly', t => t.objectStore(store).getAll());
export async function deleteSession(id) {
  return tx(['sessions', 'samples'], 'readwrite', t => {
    t.objectStore('sessions').delete(id);
    const s = t.objectStore('samples');
    s.index('sessionId').getAllKeys(id).onsuccess = e => e.target.result.forEach(k => s.delete(k));
  });
}
export async function trimHistory(keep) {
  const all = (await getAll('sessions')).sort((a, b) => b.startedAt - a.startedAt);
  for (const s of all.slice(keep)) await deleteSession(s.id);
}
export const clearAll = () => tx(['sessions', 'samples'], 'readwrite', t => {
  t.objectStore('sessions').clear(); t.objectStore('samples').clear();
});
