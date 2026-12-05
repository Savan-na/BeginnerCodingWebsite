import { z } from "zod";
import { LOCAL_DATABASE, LOCAL_STORE } from "../contracts/local-attempt";
import { abortAtDeadline } from "./idb-deadline";
import { REVIEW_KEY, readReviewRecord, type ReviewRecord } from "../report/review-record";

/**
 * Practice path completion (decision 0007, Section 5.5). It records only which single-concept
 * problems were completed, never source or timing. It lives in the same local store as attempts,
 * so local deletion clears it and the learner export includes it.
 */
export const PRACTICE_KEY = "practice:completed:v1";
export const practiceRecordSchema = z.strictObject({
  schemaVersion: z.literal(1),
  policyVersion: z.literal("practice-completion-v1"),
  completed: z.array(z.strictObject({
    problemId: z.string().regex(/^[a-z][a-z0-9_]*$/), version: z.number().int().positive(),
    /** Advanced only (decision 0008): completed after viewing the reference answer. */
    answerViewed: z.literal(true).optional(),
  })).max(500),
});
export type PracticeRecord = z.infer<typeof practiceRecordSchema>;
export const emptyPracticeRecord: PracticeRecord = { schemaVersion: 1, policyVersion: "practice-completion-v1", completed: [] };

/** Unknown or damaged stored values are treated as nothing completed, never as a crash. */
export function readPracticeRecord(input: unknown): PracticeRecord {
  const parsed = practiceRecordSchema.safeParse(input);
  return parsed.success ? parsed.data : emptyPracticeRecord;
}

/**
 * Adds one completion. Completing again is a no-op, except that a later completion without the
 * reference answer replaces one made after viewing it. Nothing is ever ranked.
 */
export function withCompletion(record: PracticeRecord, problemId: string, version: number, answerViewed = false): PracticeRecord {
  const existing = record.completed.find((c) => c.problemId === problemId && c.version === version);
  if (existing && (answerViewed || !existing.answerViewed)) return record;
  const others = record.completed.filter((c) => c !== existing);
  return practiceRecordSchema.parse({ ...record, completed: [...others, { problemId, version, ...(answerViewed ? { answerViewed: true } : {}) }] });
}

/** Completed after viewing the reference answer (and never completed without it). */
export function completedWithAnswer(record: PracticeRecord, problemId: string, version: number): boolean {
  return record.completed.some((c) => c.problemId === problemId && c.version === version && c.answerViewed === true);
}

export function isCompleted(record: PracticeRecord, problemId: string, version: number): boolean {
  return record.completed.some((c) => c.problemId === problemId && c.version === version);
}

export async function openPracticeStore(factory: IDBFactory = globalThis.indexedDB) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    if (!factory) { reject(new Error("Local storage unavailable")); return; }
    const request = factory.open(LOCAL_DATABASE, 1);
    let ended = false;
    const timer = setTimeout(() => { ended = true; reject(new Error("Local storage timed out")); }, 5000);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(LOCAL_STORE)) request.result.createObjectStore(LOCAL_STORE); };
    request.onerror = () => { clearTimeout(timer); reject(new Error("Local storage unavailable")); };
    request.onsuccess = () => { clearTimeout(timer); if (ended) request.result.close(); else resolve(request.result); };
  });
  db.onversionchange = () => db.close();
  function transact<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore, done: (value: T) => void) => void) {
    return new Promise<T>((resolve, reject) => {
      let result: T;
      const tx = db.transaction(LOCAL_STORE, mode), timer = setTimeout(() => abortAtDeadline(tx), 5000);
      tx.oncomplete = () => { clearTimeout(timer); resolve(result); };
      tx.onabort = tx.onerror = () => { clearTimeout(timer); reject(new Error("Local save failed")); };
      try { operation(tx.objectStore(LOCAL_STORE), (value) => { result = value; }); } catch (error) { tx.abort(); reject(error); }
    });
  }
  return {
    read: () => transact<PracticeRecord>("readonly", (store, done) => { const request = store.get(PRACTICE_KEY); request.onsuccess = () => done(readPracticeRecord(request.result)); }),
    /** Read-modify-write in one transaction, so two tabs cannot lose each other's completions. */
    complete: (problemId: string, version: number, answerViewed = false) => transact<PracticeRecord>("readwrite", (store, done) => {
      const request = store.get(PRACTICE_KEY);
      request.onsuccess = () => { const next = withCompletion(readPracticeRecord(request.result), problemId, version, answerViewed); store.put(next, PRACTICE_KEY); done(next); };
    }),
    /** The review record for the learning report (decision 0009); damaged values read as empty. */
    readReview: () => transact<ReviewRecord>("readonly", (store, done) => { const request = store.get(REVIEW_KEY); request.onsuccess = () => done(readReviewRecord(request.result)); }),
    /** Read-modify-write in one transaction, like completion. */
    changeReview: (change: (record: ReviewRecord) => ReviewRecord) => transact<ReviewRecord>("readwrite", (store, done) => {
      const request = store.get(REVIEW_KEY);
      request.onsuccess = () => { const next = change(readReviewRecord(request.result)); store.put(next, REVIEW_KEY); done(next); };
    }),
    close: () => db.close(),
  };
}
