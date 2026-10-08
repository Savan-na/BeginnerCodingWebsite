import { z } from "zod";
import type { CodeArrangeDefinition } from "../../content/schema/code-arrange";
import { validPositions } from "../content/code-arrange";
import { MAX_STORED_ELAPSED_MS,TIMER_POLICY } from "../interactions/practice-timer";
import {abortAtDeadline} from "./idb-deadline";

import { LOCAL_DATABASE,LOCAL_STORE } from "../contracts/local-attempt";
export const LAB_DATABASE=LOCAL_DATABASE;
export const LAB_STORE=LOCAL_STORE;
export const labKey=(id:string)=>`lab:${id}:presentation1`;
export const labRecordSchema=z.strictObject({schemaVersion:z.literal(1),contentId:z.string(),contentVersion:z.literal(1),presentationVersion:z.literal(1),revision:z.number().int().positive(),cards:z.array(z.strictObject({id:z.string(),depth:z.number().int().min(0).max(1)})).min(2).max(5),timing:z.strictObject({policyVersion:z.literal(TIMER_POLICY),elapsedMs:z.number().int().min(0).max(MAX_STORED_ELAPSED_MS),capped:z.boolean(),finished:z.boolean()})});
export type LabRecord=z.infer<typeof labRecordSchema>;
export function validateLabRecord(input:unknown,d:CodeArrangeDefinition){const r=labRecordSchema.parse(input);if(r.contentId!==d.contentId||r.contentVersion!==d.contentVersion||r.presentationVersion!==d.version||!validPositions(d,r.cards))throw new Error("Stored activity does not match this presentation");return r;}
/** Prefixed keys in the existing product store: product-wide deletion clears Lab too. Native IndexedDB/transaction/CAS approach; no move history or raw traces. */
export async function openLabStore(factory:IDBFactory=globalThis.indexedDB,scope?:string){
  const key=(id:string)=>scope?`sessionLab:${scope}:${id}:presentation1`:labKey(id);
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{if(!factory){reject(new Error("Local storage unavailable"));return;}const request=factory.open(LAB_DATABASE,1);let ended=false;const timer=setTimeout(()=>{ended=true;reject(new Error("Local storage timed out"));},5000);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(LAB_STORE))request.result.createObjectStore(LAB_STORE);};request.onerror=()=>{clearTimeout(timer);reject(new Error("Local storage unavailable"));};request.onsuccess=()=>{clearTimeout(timer);if(ended)request.result.close();else resolve(request.result);};});
  db.onversionchange=()=>db.close();
  function transact<T>(mode:IDBTransactionMode,operation:(store:IDBObjectStore,done:(value:T)=>void)=>void){return new Promise<T>((resolve,reject)=>{let result:T;const tx=db.transaction(LAB_STORE,mode),timer=setTimeout(()=>abortAtDeadline(tx),5000);tx.oncomplete=()=>{clearTimeout(timer);resolve(result);};tx.onabort=tx.onerror=()=>{clearTimeout(timer);reject(new Error("Local save failed"));};try{operation(tx.objectStore(LAB_STORE),value=>{result=value;});}catch(error){tx.abort();reject(error);}});}
  return {read:(id:string)=>transact<unknown|null>("readonly",(store,done)=>{const request=store.get(key(id));request.onsuccess=()=>done(request.result??null);}),
    save:(record:LabRecord,expected:number|null)=>transact<"saved"|"conflict">("readwrite",(store,done)=>{const safe=labRecordSchema.parse(record),request=store.get(key(safe.contentId));request.onsuccess=()=>{const existing=request.result as LabRecord|undefined;if(safe.revision!==(expected??0)+1||(expected===null?existing!==undefined:existing?.revision!==expected)){done("conflict");return;}store.put(safe,key(safe.contentId));done("saved");};}),close:()=>db.close()};
}
