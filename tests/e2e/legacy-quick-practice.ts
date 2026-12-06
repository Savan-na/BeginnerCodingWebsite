import type { Page } from "@playwright/test";
import { planSession } from "../../lib/session/planner";
import { startSession } from "../../lib/session/state";

/** Restores a pinned v2 practice to verify compatibility after new rounds moved to v3. */
export async function openLegacyQuickPractice(page:Page){
  const planned=planSession("first-session-v1",13);
  if(planned.kind!=="plan")throw Error(planned.message);
  const record=startSession(planned.plan,crypto.randomUUID(),new Date().toISOString());
  await page.goto("/");
  await page.evaluate(record=>new Promise<void>((resolve,reject)=>{
    const request=indexedDB.open("beginner-coding-local-v1",1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains("attempts"))request.result.createObjectStore("attempts");};
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{const db=request.result,tx=db.transaction("attempts","readwrite");tx.objectStore("attempts").put(record,`session:${record.id}`);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};};
  }),record);
  await page.goto(`/session?id=${record.id}`);
  return record;
}
