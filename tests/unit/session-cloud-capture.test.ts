import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionRecord } from "../../lib/contracts/session";
import type { SessionStore } from "../../lib/persistence/session-store";
import { beginRound,draftTask, submitTask } from "../../lib/session/state";
import { canonical, emptySync, enqueue } from "../../lib/persistence/cloud/sync-policy";
import { sessionWrites } from "../../lib/persistence/cloud/project";
import { warmUpAnswers } from "./warm-up-fixture";

// The export of a guest with no cloud listed false "version conflicts" (release-readiness open point):
// a session was queued before its local save raised the revision, so two different versions shared one revision.
const captured: SessionRecord[] = [];
vi.mock("../../lib/persistence/cloud/browser-session", () => ({ cloudSessionChanged: (r: SessionRecord) => { captured.push(structuredClone(r)); }, cloudSessionLinked: () => {} }));
const { SessionContinuity } = await import("../../features/session/continuity");

class Store implements SessionStore {
  value: SessionRecord | null = null; fail = false;
  async read() { return this.value ? structuredClone(this.value) : null; }
  async create(r: SessionRecord) { this.value = structuredClone(r); }
  async save(r: SessionRecord, expected: number) { if (this.fail) throw Error("unavailable"); if (this.value?.revision !== expected || r.revision !== expected + 1) return "conflict" as const; this.value = structuredClone(r); return "saved" as const; }
  close() {}
}
const epoch = "10000000-0000-4000-8000-0000000000ee";
const queueOf = (records: SessionRecord[]) => records.reduce((q, r) => enqueue(q, epoch, sessionWrites(r)), emptySync(epoch));
const sameRevisionDiffers = (records: SessionRecord[]) => records.some((a) => records.some((b) => a.revision === b.revision && canonical(a) !== canonical(b)));
const noConflicts = (records: SessionRecord[]) => Object.values(queueOf(records).items).every((i) => i.state === "pending" && i.conflicts.length === 0);

beforeEach(() => { captured.length = 0; });

describe("session records reach the cloud queue once per revision", () => {
  it("a saved session queues each meaningful change with its saved revision", async () => {
    const store = new Store(), c = new SessionContinuity(() => {}, async () => store);
    await c.load(true);
    c.change(r=>beginRound(r,"untimed",new Date().toISOString()));
    c.change((r) => draftTask(r, { fields: warmUpAnswers(r) }));
    c.change((r) => submitTask(r, { response: warmUpAnswers(r), correct: true }, new Date().toISOString()));
    await c.flush();
    await c.dispose();
    expect(captured.length).toBeGreaterThan(1);
    expect(sameRevisionDiffers(captured)).toBe(false);
    expect(captured.at(-1)).toEqual(store.value);
    expect(noConflicts(captured)).toBe(true);
  });

  it("a visit-only session still gives each meaningful change a new revision", async () => {
    const store = new Store(), c = new SessionContinuity(() => {}, async () => store);
    await c.load(true);
    c.change(r=>beginRound(r,"untimed",new Date().toISOString()));
    store.fail = true;
    c.change((r) => draftTask(r, { fields: warmUpAnswers(r, 0) }));
    await c.flush();
    c.change((r) => submitTask(r, { response: warmUpAnswers(r), correct: true }, new Date().toISOString()));
    c.change((r) => draftTask(r, { fields: warmUpAnswers(r, 1) }));
    await c.dispose();
    expect(sameRevisionDiffers(captured)).toBe(false);
    expect(noConflicts(captured)).toBe(true);
  });

  it("a blocked queue item keeps one copy of each later version", async () => {
    const store = new Store(), c = new SessionContinuity(() => {}, async () => store);
    await c.load(true);
    const base = c.current()!;
    await c.dispose();
    const other = { ...base, index: base.index, tasks: base.tasks.map((t, i) => i === 0 ? { ...t, fields: warmUpAnswers(base, 0) } : t) } as SessionRecord;
    const newer = { ...other, revision: base.revision + 1 };
    let q = enqueue(emptySync(epoch), epoch, sessionWrites(base));
    for (const r of [other, other, newer, newer]) q = enqueue(q, epoch, sessionWrites(r));
    const item = q.items[`sessions:${base.id}`];
    expect(item.state).toBe("blocked");
    expect(item.conflicts.map((w) => canonical(w))).toEqual([...new Set(item.conflicts.map((w) => canonical(w)))]);
    expect(item.conflicts).toHaveLength(2);
  });
});
