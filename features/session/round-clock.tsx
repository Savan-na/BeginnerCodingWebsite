"use client";
import { useEffect,useRef,useState } from "react";
import { sceneSeconds } from "../../lib/session/state";

/** Reads a persisted start time; the visual tick never changes saved evidence. */
export function RoundClock({index,openedAt,onExpire}:{index:number;openedAt:string;onExpire:(index:number)=>void}){
  const duration=sceneSeconds(index),deadline=Date.parse(openedAt)+duration*1000;
  const [remaining,setRemaining]=useState(()=>Math.max(0,deadline-Date.now()));
  const callback=useRef(onExpire),sent=useRef(false);
  useEffect(()=>{callback.current=onExpire;},[onExpire]);
  useEffect(()=>{
    sent.current=false;
    const tick=()=>{const left=Math.max(0,deadline-Date.now());setRemaining(left);if(left===0&&!sent.current){sent.current=true;callback.current(index);}};
    tick();const handle=window.setInterval(tick,100);
    return()=>window.clearInterval(handle);
  },[deadline,index]);
  const seconds=Math.ceil(remaining/1000);
  return <div className="round-clock" data-testid="round-clock" data-urgent={seconds<=10||undefined}>
    <span>Time remaining</span><time role="timer" dateTime={`PT${seconds}S`} aria-label={`${seconds} seconds remaining`}>{String(Math.floor(seconds/60)).padStart(2,"0")}:{String(seconds%60).padStart(2,"0")}</time>
    <div className="round-clock-track" aria-hidden="true"><span style={{width:`${Math.max(0,Math.min(100,remaining/(duration*1000)*100))}%`}}/></div>
  </div>;
}
