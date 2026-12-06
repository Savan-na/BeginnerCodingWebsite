"use client";
import Image from "next/image";
import { useEffect,useRef,useState } from "react";
import { useReducedMotion } from "./demo-player";

const shots=[
  {src:"/home/quick-bubbles.jpg",name:"Choose the assignment line"},
  {src:"/home/quick-order.jpg",name:"Put code lines in a working order"},
  {src:"/home/quick-map.jpg",name:"Map problem phrases to programming roles"},
] as const;

/** Real page screenshots, rotating only while Quick Start is visible. The whole card remains one link. */
export function QuickShots(){
  const reduced=useReducedMotion(),box=useRef<HTMLDivElement>(null);
  const [visible,setVisible]=useState(false),[active,setActive]=useState(0);
  useEffect(()=>{const element=box.current;if(!element)return;const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.25});observer.observe(element);return()=>observer.disconnect();},[]);
  useEffect(()=>{if(reduced||!visible)return;const timer=window.setInterval(()=>setActive(index=>(index+1)%shots.length),4200);return()=>window.clearInterval(timer);},[reduced,visible]);
  return <div ref={box} className="quick-shot" aria-hidden="true" data-testid="quick-shot-carousel">{shots.map((shot,index)=><Image key={shot.src} src={shot.src} alt="" width={760} height={580} sizes="(max-width: 760px) 90vw, 620px" data-active={index===(reduced?0:active)||undefined} priority={index===0}/>)}</div>;
}
