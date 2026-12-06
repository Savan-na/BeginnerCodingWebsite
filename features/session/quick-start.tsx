"use client";
import { useEffect,useRef,useState } from "react";
import { quickStartHref,type QuickOptions } from "../../lib/session/quick-options";
import { Chevron } from "../ui/chevron";

/** New rounds always contain the twelve authored methods (decision 0017). */
export function NewPractice({current,unfinished}:{current:QuickOptions;unfinished:boolean}){
  const [open,setOpen]=useState(false),toggle=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open)return;
    const close=(event:KeyboardEvent)=>{if(event.key==="Escape"){setOpen(false);toggle.current?.focus();}};
    const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!panel.current?.contains(event.target)&&!toggle.current?.contains(event.target))setOpen(false);};
    document.addEventListener("keydown",close);document.addEventListener("pointerdown",outside);
    return()=>{document.removeEventListener("keydown",close);document.removeEventListener("pointerdown",outside);};
  },[open]);
  return <div className="quick-start quick-new">
    <button ref={toggle} type="button" aria-expanded={open} aria-controls="quick-new-options" onClick={()=>setOpen(value=>!value)} data-testid="new-practice">New practice <Chevron direction={open?"up":"down"}/></button>
    {open&&<div ref={panel} id="quick-new-options" className="quick-options" role="group" aria-label="New practice">
      <p>Start a new round of twelve different interactions.</p>
      {unfinished&&<p className="quick-note">This practice stays saved. Continue on the homepage brings it back.</p>}
      <div className="quick-confirm"><button type="button" className="primary" data-testid="confirm-new-practice" onClick={()=>window.location.assign(quickStartHref(current))}>Start new round</button><button type="button" onClick={()=>{setOpen(false);toggle.current?.focus();}}>Keep going</button></div>
    </div>}
  </div>;
}
