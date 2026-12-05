"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { openSessionStore } from "../../lib/persistence/session-store";
import type { SessionRecord } from "../../lib/contracts/session";

/** The most recently started unfinished practice on this device that has been worked on, other than `except`. */
async function lastUnfinished(except?: string): Promise<SessionRecord | null> {
  let store: Awaited<ReturnType<typeof openSessionStore>> | null = null;
  try {
    store = await openSessionStore();
    const all = await store.list?.() ?? [];
    return all.filter((r) => !r.completedAt && r.id !== except && r.tasks.some((t) => t.status === "submitted" || t.status === "finished" || !!t.fields || !!t.order)).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
  } catch { return null; } finally { store?.close(); }
}

/** "Continue your last practice (task 5 of 13)": shown only when an unfinished practice is saved (decision 0011 §1). */
export function ContinuePractice({ except, className }: { except?: string; className?: string }) {
  const [record, setRecord] = useState<SessionRecord | null>(null);
  useEffect(() => { let live = true; void lastUnfinished(except).then((r) => { if (live) setRecord(r); }); return () => { live = false; }; }, [except]);
  if (!record) return null;
  return <Link className={className ?? "continue-practice"} href={`/session?id=${encodeURIComponent(record.id)}`} data-testid="continue-practice">
    Continue your last practice <span>· task {record.index + 1} of {record.tasks.length}</span>
  </Link>;
}
