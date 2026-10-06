import { LOCAL_DATABASE, LOCAL_STORE, type LocalAttemptRecord, type LocalAttemptStore } from "../contracts/local-attempt";
const STORAGE_TIMEOUT_MS = 5000;

/** Native browser IndexedDB. One atomic compare-and-swap record, no source history table. */
export async function openAttemptStore(factory: IDBFactory = globalThis.indexedDB): Promise<LocalAttemptStore> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    if (!factory) { reject(new Error("Local storage unavailable")); return; }
    const request = factory.open(LOCAL_DATABASE, 1);
    let ended = false;
    const timer = setTimeout(() => { ended = true; reject(new Error("Local storage open timed out")); }, STORAGE_TIMEOUT_MS);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(LOCAL_STORE)) request.result.createObjectStore(LOCAL_STORE); };
    request.onerror = () => { clearTimeout(timer); ended = true; reject(new Error("Local storage open failed")); };
    request.onsuccess = () => { clearTimeout(timer); if (ended) request.result.close(); else { ended = true; resolve(request.result); } };
  });
  db.onversionchange = () => db.close();
  function transact<T>(mode: IDBTransactionMode, operate: (store: IDBObjectStore, done: (value: T) => void) => void): Promise<T> {
    return new Promise((resolve, reject) => {
      let value: T;
      const transaction = db.transaction(LOCAL_STORE, mode);
      const timer = setTimeout(() => transaction.abort(), STORAGE_TIMEOUT_MS);
      transaction.oncomplete = () => { clearTimeout(timer); resolve(value); };
      transaction.onabort = transaction.onerror = () => { clearTimeout(timer); reject(new Error("Local storage transaction failed")); };
      operate(transaction.objectStore(LOCAL_STORE), (result) => { value = result; });
    });
  }
  return {
    read: (problemId) => transact<unknown | null>("readonly", (store, done) => { const request = store.get(problemId); request.onsuccess = () => done(request.result ?? null); }),
    save: (record, expectedRevision) => transact<"saved" | "conflict">("readwrite", (store, done) => {
      const request = store.get(record.problemId);
      request.onsuccess = () => {
        const existing = request.result as LocalAttemptRecord | undefined;
        if (record.revision !== (expectedRevision ?? 0) + 1 || (expectedRevision === null ? existing !== undefined : !existing || existing.revision !== expectedRevision || existing.attemptId !== record.attemptId || existing.contentVersion !== record.contentVersion || existing.problemId !== record.problemId)) { done("conflict"); return; }
        store.put(record, record.problemId); done("saved");
      };
    }),
    close: () => db.close(),
  };
}
