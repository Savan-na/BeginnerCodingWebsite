import { LOCAL_DATABASE,LOCAL_STORE } from "../contracts/local-attempt";
import { validateSession } from "../session/state";
import type { SessionRecord } from "../contracts/session";
export interface SessionStore { read(id?:string):Promise<SessionRecord|null>; list?():Promise<SessionRecord[]>; create(r:SessionRecord):Promise<void>; save(r:SessionRecord,expected:number):Promise<"saved"|"conflict">; close():void }
export const sessionKey=(id:string)=>`session:${id}`;
export async function openSessionStore(factory:IDBFactory=globalThis.indexedDB):Promise<SessionStore> {
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    if(!factory){reject(Error("Local storage unavailable"));return;}
    let expired=false;const request=factory.open(LOCAL_DATABASE,1),timer=setTimeout(()=>{expired=true;reject(Error("Local storage timed out"));},5000);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(LOCAL_STORE))request.result.createObjectStore(LOCAL_STORE);};
    request.onerror=()=>{clearTimeout(timer);reject(Error("Local storage unavailable"));};
    request.onsuccess=()=>{clearTimeout(timer);if(expired)request.result.close();else resolve(request.result);};
  });db.onversionchange=()=>db.close();
  function tx<T>(mode:IDBTransactionMode,work:(s:IDBObjectStore,done:(value:T)=>void)=>void){return new Promise<T>((resolve,reject)=>{let result:T;const t=db.transaction(LOCAL_STORE,mode),timer=setTimeout(()=>t.abort(),5000);t.oncomplete=()=>{clearTimeout(timer);resolve(result);};t.onabort=t.onerror=()=>{clearTimeout(timer);reject(Error("Local session save failed"));};try{work(t.objectStore(LOCAL_STORE),v=>{result=v;});}catch(e){t.abort();reject(e);}});}
  const readId=(s:IDBObjectStore,id:string,done:(r:SessionRecord|null)=>void)=>{const q=s.get(sessionKey(id));q.onsuccess=()=>{try{done(q.result===undefined?null:validateSession(q.result));}catch{q.transaction!.abort();}};};
  return {
    read:(id)=>tx("readonly",(s,done)=>{if(id)readId(s,id,done);else{const q=s.get("session:active");q.onsuccess=()=>{if(q.result===undefined){done(null);return;}if(typeof q.result?.id!=="string"){q.transaction!.abort();return;}readId(s,q.result.id,r=>{if(!r){q.transaction!.abort();return;}done(r);});};}}),
    // Every compatible saved practice; incompatible or corrupt records are skipped, never rewritten.
    list:()=>tx<SessionRecord[]>("readonly",(s,done)=>{const q=s.getAll(IDBKeyRange.bound("session:","session:\uffff"));q.onsuccess=()=>{const out:SessionRecord[]=[];for(const value of q.result as unknown[]){if(!value||typeof value!=="object"||!("plan" in value))continue;try{out.push(validateSession(value));}catch{/* skipped */}}done(out);};}),
    create:r=>tx("readwrite",(s,done)=>{const safe=validateSession(r),q=s.get(sessionKey(safe.id));q.onsuccess=()=>{if(q.result!==undefined){q.transaction!.abort();return;}s.put(safe,sessionKey(safe.id));s.put({id:safe.id},"session:active");done(undefined);};}),
    save:(r,expected)=>tx("readwrite",(s,done)=>{const safe=validateSession(r),q=s.get(sessionKey(safe.id));q.onsuccess=()=>{if(q.result?.revision!==expected||safe.revision!==expected+1){done("conflict");return;}s.put(safe,sessionKey(safe.id));done("saved");};}),close:()=>db.close(),
  };
}
