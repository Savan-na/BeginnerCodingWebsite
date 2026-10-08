/** Pull-based export only. Never observes typing or sends draft history to cloud. */
export interface MemoryEntry {key:string;value:unknown}
const providers=new Map<string,()=>MemoryEntry[]>();
export function registerLearnerMemory(key:string,read:()=>MemoryEntry[]){providers.set(key,read);return()=>{if(providers.get(key)===read)providers.delete(key);};}
export function learnerMemoryEntries(){return [...providers.values()].flatMap(read=>{try{return read();}catch{return [];}});}
export function clearLearnerMemory(){providers.clear();}
