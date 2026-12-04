import { z } from "zod";
import { LOCAL_DATABASE,LOCAL_STORE } from "../../contracts/local-attempt";
import type { CloudWrite } from "../../contracts/cloud";
const ownershipSchema=z.strictObject({schemaVersion:z.literal(1),identity:z.union([z.string().uuid(),z.literal("creation-pending")]).nullable(),owners:z.record(z.string().max(600),z.string().uuid()).refine(v=>Object.keys(v).length<=4000)});
export type CloudOwnership=z.infer<typeof ownershipSchema>;
/** Atomic metadata association only, never a sync queue or ownership migration. */
export function bindOwnership(input:unknown,user:string,rows:readonly CloudWrite[]):CloudOwnership|null {
  const previous=ownershipSchema.parse(input),id=z.string().uuid().parse(user),next=structuredClone(previous);
  for(const row of rows){const key=`${row.table}:${row.record.id}`;if(next.owners[key]&&next.owners[key]!==id)return null;next.owners[key]=id;}
  return ownershipSchema.parse(next);
}
export async function openCloudOwnership(project:string,factory:IDBFactory=globalThis.indexedDB){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{if(!factory){reject(Error("Cloud association storage unavailable"));return;}let expired=false;const q=factory.open(LOCAL_DATABASE,1),timer=setTimeout(()=>{expired=true;reject(Error("Cloud association storage timed out"));},5000);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(LOCAL_STORE))q.result.createObjectStore(LOCAL_STORE);};q.onerror=()=>{clearTimeout(timer);reject(Error("Cloud association storage unavailable"));};q.onsuccess=()=>{clearTimeout(timer);if(expired)q.result.close();else resolve(q.result);};});
  db.onversionchange=()=>db.close();const key=`cloud:ownership:v1:${project}`;
  function tx<T>(mode:IDBTransactionMode,work:(previous:CloudOwnership,store:IDBObjectStore,done:(result:T)=>void)=>void){return new Promise<T>((resolve,reject)=>{let result:T;const t=db.transaction(LOCAL_STORE,mode),store=t.objectStore(LOCAL_STORE),timer=setTimeout(()=>t.abort(),5000),q=store.get(key);t.oncomplete=()=>{clearTimeout(timer);resolve(result);};t.onerror=t.onabort=()=>{clearTimeout(timer);reject(Error("Cloud association unavailable or incompatible; local data kept"));};q.onsuccess=()=>{try{work(ownershipSchema.parse(q.result??{schemaVersion:1,identity:null,owners:{}}),store,v=>{result=v;});}catch{t.abort();}};});}
  return {
    read:()=>tx<string|null>("readonly",(p,_s,done)=>done(p.identity)),
    remember:(identity:string)=>tx<void>("readwrite",(p,s,done)=>{s.put(ownershipSchema.parse({...p,identity}),key);done(undefined);}),
    claim:(user:string,rows:readonly CloudWrite[])=>tx<boolean>("readwrite",(p,s,done)=>{const next=bindOwnership(p,user,rows);if(next)s.put(next,key);done(!!next);}),
    forget:(user:string)=>tx<void>("readwrite",(p,s,done)=>{if(p.identity!==user)throw Error("Cloud identity changed");s.delete(key);done(undefined);}),
    close:()=>db.close(),
  };
}
