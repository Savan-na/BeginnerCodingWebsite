export const TIMER_POLICY="practice-count-up-v1" as const;
export const MAX_STORED_ELAPSED_MS=31_536_000_000;
export interface PracticeClock { elapsedMs:number; anchor:number; finished:boolean; capped:boolean }
export function startClock(now:number,elapsedMs=0,finished=false,capped=false):PracticeClock { return {elapsedMs,anchor:now,finished,capped}; }
export function elapsedAt(clock:PracticeClock,now:number) {return clock.elapsedMs+(clock.finished?0:Math.max(0,now-clock.anchor));}
export function finishClock(clock:PracticeClock,now:number):PracticeClock {return clock.finished?clock:{...clock,elapsedMs:elapsedAt(clock,now),anchor:now,finished:true};}
export function boundedTiming(clock:PracticeClock,now:number) {const elapsedMs=elapsedAt(clock,now);return {policyVersion:TIMER_POLICY,elapsedMs:Math.min(MAX_STORED_ELAPSED_MS,Math.floor(elapsedMs)),capped:clock.capped||elapsedMs>MAX_STORED_ELAPSED_MS,finished:clock.finished};}
export function formatElapsed(ms:number,capped=false) {const seconds=Math.floor(ms/1000),minutes=Math.floor(seconds/60),hours=Math.floor(minutes/60);return (capped?"At least ":"")+(hours?`${hours}:${String(minutes%60).padStart(2,"0")}`:String(minutes).padStart(2,"0"))+":"+String(seconds%60).padStart(2,"0");}
