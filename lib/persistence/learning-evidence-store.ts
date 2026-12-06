import { LOCAL_DATABASE, LOCAL_STORE } from "../contracts/local-attempt";
import { evidenceLedgerSchema, EVIDENCE_POLICY, type LearningEvidence, type EvidenceLedger } from "../contracts/learning-evidence";
import { appendObservations } from "../evidence/learning-state";
import { validateObservation } from "../evidence/learning-observations";
import { validateSession } from "../session/state";
import { cloudLearningEvidence } from "./cloud/browser-session";
export const EVIDENCE_KEY="learning:evidence:v1";
export function validateLedger(input:unknown):EvidenceLedger {
  const value=evidenceLedgerSchema.parse(input);value.rows.forEach(validateObservation);
  if(new Set(value.rows.map(r=>r.id)).size!==value.rows.length)throw Error("Duplicate evidence IDs");return value;
}
export async function openLearningEvidenceStore(factory:IDBFactory=globalThis.indexedDB) {
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{if(!factory){reject(Error("Local evidence unavailable"));return;}let expired=false;const q=factory.open(LOCAL_DATABASE,1),timer=setTimeout(()=>{expired=true;reject(Error("Evidence storage timed out"));},5000);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(LOCAL_STORE))q.result.createObjectStore(LOCAL_STORE);};q.onerror=()=>{clearTimeout(timer);reject(Error("Evidence storage unavailable"));};q.onsuccess=()=>{clearTimeout(timer);if(expired)q.result.close();else resolve(q.result);};});
  db.onversionchange=()=>db.close();
  function transaction<T>(mode:IDBTransactionMode,work:(store:IDBObjectStore,done:(v:T)=>void)=>void){return new Promise<T>((resolve,reject)=>{let value:T;const tx=db.transaction(LOCAL_STORE,mode),timer=setTimeout(()=>tx.abort(),5000);tx.oncomplete=()=>{clearTimeout(timer);resolve(value);};tx.onabort=tx.onerror=()=>{clearTimeout(timer);reject(Error("Local evidence incompatible or could not be saved"));};try{work(tx.objectStore(LOCAL_STORE),v=>{value=v;});}catch{tx.abort();}});}
  const empty=():EvidenceLedger=>({schemaVersion:1,policyVersion:EVIDENCE_POLICY,revision:1,rows:[]});
  return {
    read:()=>transaction<EvidenceLedger>("readonly",(store,done)=>{const q=store.get(EVIDENCE_KEY);q.onsuccess=()=>{try{done(q.result===undefined?empty():validateLedger(q.result));}catch{q.transaction!.abort();}};}),
    append:(sessionId:string,rows:readonly LearningEvidence[])=>transaction<EvidenceLedger>("readwrite",(store,done)=>{
      const session=store.get(`session:${sessionId}`);session.onsuccess=()=>{try{const s=validateSession(session.result);if(s.id!==sessionId||rows.some(r=>r.sessionId!==sessionId||![...s.plan.tasks,...(s.plan.challenge?[s.plan.challenge]:[])].some(t=>t.contentId===r.taskId)))throw Error("Deleted or unrelated session");}catch{session.transaction!.abort();return;}
        const q=store.get(EVIDENCE_KEY);q.onsuccess=()=>{try{const previous=q.result===undefined?empty():validateLedger(q.result),next=validateLedger({...previous,revision:previous.revision+1,rows:appendObservations(previous.rows,rows)});store.put(next,EVIDENCE_KEY);done(next);}catch{q.transaction!.abort();}};
      };
    }).then(ledger=>{cloudLearningEvidence(ledger.rows);return ledger;}),close:()=>db.close(),
  };
}
