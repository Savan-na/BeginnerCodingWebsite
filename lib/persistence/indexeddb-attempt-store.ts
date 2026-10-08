import { LOCAL_DATABASE, LOCAL_STORE, type LocalAttemptRecord, type LocalAttemptStore } from "../contracts/local-attempt";
import { historyKey, metadataKey } from "../contracts/local-lifecycle";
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
      try { operate(transaction.objectStore(LOCAL_STORE), (result) => { value = result; }); }
      catch (error) { transaction.abort(); reject(error); } // A synchronous put/clear failure must roll back queued writes too.
    });
  }
  return {
    read: (problemId) => transact<unknown | null>("readonly", (store, done) => { const request = store.get(problemId); request.onsuccess = () => done(request.result ?? null); }),
    save: (record, expectedRevision, metadata) => transact<"saved" | "conflict">("readwrite", (store, done) => {
      const request = store.get(record.problemId);
      request.onsuccess = () => {
        const existing = request.result as LocalAttemptRecord | undefined;
        if (record.revision !== (expectedRevision ?? 0) + 1 || (expectedRevision === null ? existing !== undefined : !existing || existing.revision !== expectedRevision || existing.attemptId !== record.attemptId || existing.contentVersion !== record.contentVersion || existing.problemId !== record.problemId)) { done("conflict"); return; }
        store.put(record, record.problemId);
        if (metadata) store.put(metadata, metadataKey(record.attemptId));
        done("saved");
      };
    }),
    lifecycle: {
      entries: () => transact("readonly", (store, done) => {
        const entries: Array<{ key: IDBValidKey; value: unknown }> = [];
        const cursor = store.openCursor();
        cursor.onsuccess = () => { if (cursor.result) { entries.push({ key: cursor.result.key, value: cursor.result.value }); cursor.result.continue(); } else done(entries); };
      }),
      replace: (previous, expectedRevision, next, history) => transact<"saved" | "conflict">("readwrite", (store, done) => {
        const request = store.get(previous.problemId);
        request.onsuccess = () => {
          const existing = request.result as LocalAttemptRecord | undefined;
          if (next.attemptId === previous.attemptId || next.revision !== 1 || (expectedRevision === null ? existing !== undefined : !existing || existing.revision !== expectedRevision || existing.attemptId !== previous.attemptId || existing.contentVersion !== previous.contentVersion || existing.problemId !== previous.problemId)) { done("conflict"); return; }
          const collision = store.get(historyKey(next.attemptId));
          collision.onsuccess = () => {
            if (collision.result !== undefined) { done("conflict"); return; }
            const archived = store.get(historyKey(previous.attemptId));
            archived.onsuccess = () => {
              if (archived.result !== undefined) { done("conflict"); return; }
              store.put(history, historyKey(previous.attemptId)); store.delete(metadataKey(previous.attemptId)); store.put(next, next.problemId); done("saved");
            };
          };
        };
      }),
      // One transaction: failures retain every old record; stale writers then fail identity CAS.
      clearAndCreate: (next) => transact<void>("readwrite", (store, done) => {
        const keep:Array<{key:IDBValidKey;value:unknown}>=[],cursor=store.openCursor();
        cursor.onsuccess=()=>{const c=cursor.result;if(c){if(typeof c.key==="string"&&c.key.startsWith("cloud:ownership:"))keep.push({key:c.key,value:c.value});c.continue();}else{try{store.clear();for(const entry of keep)store.put(entry.value,entry.key);store.put(next,next.problemId);done(undefined);}catch{cursor.transaction!.abort();}}};
      }),
    },
    close: () => db.close(),
  };
}
