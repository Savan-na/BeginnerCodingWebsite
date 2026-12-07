"use client";
import { useCallback,useEffect,useRef,useState,type DragEvent } from "react";
import type { TaskState } from "../../lib/contracts/session";
import type { SceneDefinition,SceneChoice,SceneStep } from "../../content/interactions/twelve-scenes";
import { evaluateScene } from "../../lib/content/evaluate-scene";
import { verifiedSceneTrace } from "../../lib/content/scene-trace";
import { PythonWorkerClient,initialRuntimeState } from "../runtime/worker-client";
import { Chevron } from "../ui/chevron";

interface Props {scene:SceneDefinition;state:TaskState;autoAdvance?:boolean;wrongAttempts?:number;onSkip?:()=>void;onCelebrate?:()=>void;onDraft:(draft:Pick<TaskState,"fields"|"order">)=>void;onSubmit:(data:Pick<TaskState,"response"|"correct">)=>void}
const lineText=(source:string)=>source.split("\n");
const wrong=(choice:SceneChoice,defaultWhy:string)=>choice.why??defaultWhy;
const countWord=(n:number)=>["zero","one","two","three","four","five","six","seven","eight","nine","ten"][n]??String(n);
const capitalised=(text:string)=>text.charAt(0).toUpperCase()+text.slice(1);

/** Twelve authored mechanics in a scene layout. Answer policy lives in evaluateScene, not in CSS. */
export function TwelveScene({scene,state,autoAdvance=false,wrongAttempts=0,onSkip,onCelebrate,onDraft,onSubmit}:Props){
  const solved=state.status==="finished"||(state.status==="submitted"&&state.correct===true);
  const [fields,setFields]=useState<Record<string,string>>(()=>state.fields??(state.response&&!Array.isArray(state.response)?state.response:{}));
  const [order,setOrder]=useState<string[]>(()=>state.order??(Array.isArray(state.response)?state.response:scene.pieces?.map(p=>p.id).reverse()??[]));
  const [selected,setSelected]=useState<string|null>(null),[dragged,setDragged]=useState<string|null>(null);
  const [feedback,setFeedback]=useState<{correct:boolean;message:string}|null>(solved?{correct:true,message:scene.explanation}:null);
  const [checkedAnswer,setCheckedAnswer]=useState<string|null>(null);
  const [celebrating,setCelebrating]=useState(false),[showHint,setShowHint]=useState(true),[skipConfirm,setSkipConfirm]=useState(false);
  const successTimer=useRef<ReturnType<typeof setTimeout>|null>(null),treeViewport=useRef<HTMLDivElement|null>(null);
  const duration=scene.method==="bubbles"?30:60;
  // The countdown reads a fixed deadline, so a slow or throttled page cannot stretch the time (decision 0017).
  const [started,setStarted]=useState(autoAdvance),[deadline,setDeadline]=useState<number|null>(null),[now,setNow]=useState(0),[untimed,setUntimed]=useState(false);
  const seconds=deadline===null?duration:Math.max(0,Math.ceil((deadline-now)/1000));
  const startClock=()=>{const at=Date.now();setStarted(true);setNow(at);setDeadline(current=>current??at+duration*1000);};
  const [runtime,setRuntime]=useState(initialRuntimeState),client=useRef<PythonWorkerClient|null>(null);
  const [demoPass,setDemoPass]=useState(0);
  const timerScene=!autoAdvance&&(scene.method==="bubbles"||scene.method==="code-order"),expired=timerScene&&started&&!untimed&&seconds===0;
  // Value change: the authored bound change (decision 0021); every revision records its own from/to.
  const range=scene.rangeChange??{from:3,to:5},bound=String(range.to),changed=fields.bound===bound;
  const source=scene.method==="value-change"?scene.source?.replace(`range(${range.from})`,`range(${range.to})`):scene.source;
  const needRuntime=scene.method==="console-predict"||scene.method==="value-change"||scene.method==="flow-tree"||scene.method==="value-tree";
  const traceReady=verifiedSceneTrace(scene,runtime.result);
  const active=runtime.status==="loading"||runtime.status==="running";
  const currentStep=scene.steps?.find(step=>fields[step.id]!==step.answer);
  const stepIndex=scene.steps?scene.steps.findIndex(step=>step.id===currentStep?.id):-1;
  useEffect(()=>()=>{if(successTimer.current)clearTimeout(successTimer.current);},[]);
  useEffect(()=>{if(scene.method!=="value-change"||demoPass>=range.from||changed)return;const timer=setTimeout(()=>setDemoPass(value=>value+1),850);return()=>clearTimeout(timer);},[scene.method,demoPass,changed,range.from]);
  useEffect(()=>{if((scene.method==="flow-tree"||scene.method==="value-tree")&&stepIndex>0){const el=treeViewport.current;if(el)el.scrollTo({top:el.scrollHeight,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}},[scene.method,stepIndex]);
  const complete=useCallback((response:Record<string,string>|string[])=>{
    if(celebrating||solved)return;
    onCelebrate?.();
    setCelebrating(true);setFeedback(null);
    successTimer.current=setTimeout(()=>onSubmit({response,correct:true}),autoAdvance?2000:0);
  },[celebrating,solved,onCelebrate,onSubmit,autoAdvance]);

  useEffect(()=>{
    if(!needRuntime)return;
    const worker=new PythonWorkerClient(setRuntime);client.current=worker;
    if(scene.method==="flow-tree"||scene.method==="value-tree")worker.run(scene.source!,"trace");
    return()=>{worker.dispose();client.current=null;};
  },[scene.id,scene.method,scene.source,needRuntime]);
  useEffect(()=>{
    if(!timerScene||deadline===null||untimed||solved||expired)return;
    const timer=window.setInterval(()=>setNow(Date.now()),250);
    return()=>window.clearInterval(timer);
  },[timerScene,deadline,untimed,solved,expired]);
  useEffect(()=>{
    const result=runtime.result;
    if(scene.method!=="value-change"||solved||!changed||fields.answer!==scene.answer||!result||result.source!==source||result.status!=="finished")return;
    if(result.stdout.split("\n").filter(Boolean).length===range.to)complete({answer:scene.answer!});
  },[scene,solved,changed,fields.answer,runtime.result,source,complete,range.to]);
  useEffect(()=>{
    const result=runtime.result;
    if(scene.method!=="console-predict"||solved||checkedAnswer!==scene.answer||fields.answer?.trim()!==scene.answer||!result||result.source!==scene.source||result.status!=="finished")return;
    if(result.stdout.trim()===scene.answer)complete({answer:scene.answer!});
  },[scene,solved,checkedAnswer,fields.answer,runtime.result,autoAdvance,complete]);

  const saveFields=(next:Record<string,string>)=>{setFields(next);onDraft({fields:next});};
  const saveOrder=(next:string[])=>{setOrder(next);onDraft({order:next});};
  const solve=(response:Record<string,string>|string[])=>{
    if(solved||celebrating||!evaluateScene(scene,response))return;
    complete(response);
  };
  const pick=(key:string,id:string,explanation?:string)=>{
    if(solved||expired||celebrating)return;
    const next={...fields,[key]:id};
    if(scene.steps){
      const step=scene.steps.find(s=>s.id===key)!;
      if(id!==step.answer){setFeedback({correct:false,message:explanation??step.why});onSubmit({response:next,correct:false});return;}
      saveFields(next);if(!autoAdvance)setFeedback({correct:true,message:step.why});else setFeedback(null);
      if(scene.steps.every(s=>next[s.id]===s.answer))solve(next);
      return;
    }
    if(id!==scene.answer){setFeedback({correct:false,message:explanation??scene.explanation});onSubmit({response:{answer:id},correct:false});return;}
    saveFields(next);
    if(scene.method==="value-change"){
      if(runtime.result&&runtime.result.source===source&&runtime.result.status==="finished"&&runtime.result.stdout.split("\n").filter(Boolean).length===range.to)solve({answer:id});
      else if(!autoAdvance)setFeedback({correct:true,message:"That prediction fits. Run the changed program to check it in Python."});
    }else solve({answer:id});
  };
  const move=(from:number,to:number)=>{if(solved||expired||to<0||to>=order.length)return;const next=[...order];const [item]=next.splice(from,1);next.splice(to,0,item);saveOrder(next);startClock();setFeedback(null);};
  const put=(id:string,group:string)=>{
    if(solved)return;const next={...fields,[id]:group};saveFields(next);setSelected(null);
    const piece=scene.pieces!.find(p=>p.id===id)!;
    const expected=piece.role??scene.groups![piece.depth??0];
    if(group!==expected){setFeedback({correct:false,message:`${piece.label} belongs in ${expected}. Think about when this action runs.`});onSubmit({response:next,correct:false});return;}
    if(!autoAdvance)setFeedback({correct:true,message:`${piece.label} is in ${group}.`});else setFeedback(null);
    if(scene.pieces!.every(p=>next[p.id]===(p.role??scene.groups![p.depth??0])))solve(next);
  };
  const drop=(group:string,event:DragEvent<HTMLElement>)=>{event.preventDefault();const id=event.dataTransfer.getData("text/plain")||dragged;if(id&&scene.pieces?.some(p=>p.id===id))put(id,group);setDragged(null);};
  const undoPlacement=(id:string)=>{if(solved||celebrating)return;const next={...fields};delete next[id];saveFields(next);setSelected(null);setFeedback(null);};
  const renderChoices=(choices:readonly SceneChoice[],key="answer",step?:SceneStep)=>
    <div className={scene.method==="bubbles"?"scene-bubbles":"scene-options"} role="group" aria-label={step?.prompt??scene.question}>
      {choices.map((c,i)=><button key={c.id} type="button" className={scene.method==="bubbles"?"scene-bubble":"scene-option"} style={scene.method==="bubbles"?({"--bubble-index":i} as React.CSSProperties):undefined}
        disabled={solved||expired} data-mark={fields[key]===c.id?"right":feedback&&!feedback.correct&&selected===c.id?"wrong":undefined}
        onClick={()=>{setSelected(c.id);pick(key,c.id,wrong(c,step?.why??scene.explanation));}}>{c.label}</button>)}
    </div>;
  const code=(highlight?:number,interactive=false)=><ol key={scene.method==="value-change"?demoPass:undefined} className="scene-code" aria-label="Python code">{lineText(scene.method==="value-change"&&changed?source!:scene.source!).map((line,i)=><li key={i} data-current={highlight===i+1||undefined}>
    <span className="scene-line-number">{i+1}</span>{interactive?<button type="button" aria-label={`Line ${i+1}: ${line}`} disabled={solved} onClick={()=>pick("answer",String(i+1),scene.choices?.find(c=>c.id===String(i+1))?.why)}><code>{line}</code></button>:<code>{line}</code>}
  </li>)}</ol>;
  const orderBoard=(transfer=false)=><div className="scene-order-board">
    <div className="scene-order-intro"><p>{scene.question}</p>{transfer&&<p>Choose the needed steps. Leave the extra action aside.</p>}</div>
    <ol aria-label="Steps in your order">{order.map((id,i)=>{const piece=scene.pieces!.find(p=>p.id===id)!;return <li key={id} draggable={!solved&&!expired} onDragStart={event=>{event.dataTransfer.setData("text/plain",id);setDragged(id);startClock();}} onDragEnd={()=>setDragged(null)} onDragOver={event=>{event.preventDefault();if(dragged&&dragged!==id)move(order.indexOf(dragged),i);}} data-hover={selected===id||undefined}>
      <span className="scene-order-index">{i+1}</span><code>{piece.label}</code><span className="scene-order-controls"><button type="button" aria-label={`Move ${piece.label} up`} disabled={i===0||solved||expired} onClick={()=>move(i,i-1)}><Chevron direction="up"/></button><button type="button" aria-label={`Move ${piece.label} down`} disabled={i===order.length-1||solved||expired} onClick={()=>move(i,i+1)}><Chevron direction="down"/></button>{transfer&&<button type="button" aria-label={`Leave out ${piece.label}`} disabled={solved} onClick={()=>{saveOrder(order.filter(x=>x!==id));setFeedback(null);}}>Leave out</button>}</span>
    </li>;})}</ol>
    {transfer&&scene.pieces!.filter(p=>!order.includes(p.id)).map(p=><button key={p.id} type="button" onClick={()=>saveOrder([...order,p.id])}>Add {p.label}</button>)}
    <button type="button" className="primary" disabled={solved||expired} onClick={()=>{if(evaluateScene(scene,order))solve(order);else{setFeedback({correct:false,message:transfer?"Check the order and which action is not needed. The count should keep its earlier value.":scene.orderingBefore?scene.orderFeedback??"The two assignments can swap. Both must come before the calculation, and printing must come after.":"A value must be stored before a later line uses it. Check the first dependency."});onSubmit({response:order,correct:false});}}}>{transfer?"Check plan":"Check order"}</button>
  </div>;
  const mapping=()=> <div className="scene-map">
    <div className="scene-phrases" role="group" aria-label="Phrases or lines">{scene.pieces!.filter(piece=>!fields[piece.id]).map(piece=><button key={piece.id} type="button" draggable={!solved} onDragStart={event=>{event.dataTransfer.setData("text/plain",piece.id);setDragged(piece.id);}} onDragEnd={()=>setDragged(null)} aria-pressed={selected===piece.id} onClick={()=>setSelected(piece.id)}>{piece.label}<span>Choose a role</span></button>)}{scene.pieces!.every(piece=>fields[piece.id])&&<p>All lines placed.</p>}</div>
    <div className="scene-zones">{scene.groups!.map(group=><div key={group} onDragOver={event=>event.preventDefault()} onDrop={event=>drop(group,event)}><button type="button" disabled={!selected||solved} onClick={()=>selected&&put(selected,group)}>{group}</button><ol>{scene.pieces!.filter(p=>fields[p.id]===group).map(piece=><li key={piece.id}><button type="button" disabled={solved} aria-label={`Undo ${piece.label}`} onClick={()=>undoPlacement(piece.id)}><code>{piece.label}</code><span>↶</span></button></li>)}</ol></div>)}</div>
  </div>;
  const stepChoices=()=>{
    if(!scene.steps)return null;
    const shown=solved?scene.steps:scene.steps.slice(0,Math.max(1,stepIndex+1));
    return <div ref={scene.method.includes("tree")?treeViewport:undefined} className={scene.method.includes("tree")?"scene-tree":"scene-step-path"} tabIndex={scene.method.includes("tree")?0:undefined} aria-label={scene.method.includes("tree")?"Execution path, scroll to inspect earlier steps":undefined}>
      <div className="scene-root">{scene.method==="flow-tree"?"Start · line 1":scene.rootLabel??"Start"}</div>
      {shown.map((step,i)=><div className="scene-fork" key={step.id} data-done={fields[step.id]===step.answer||undefined}>
        <p>{step.prompt}</p><div>{step.choices.map(choice=><button key={choice.id} type="button" disabled={solved||i!==stepIndex||((scene.method==="flow-tree"||scene.method==="value-tree")&&!traceReady)} data-mark={fields[step.id]===choice.id?"right":feedback&&!feedback.correct&&selected===choice.id&&i===stepIndex?"wrong":undefined} onClick={()=>{setSelected(choice.id);pick(step.id,choice.id,choice.why??step.why);}}>{choice.label}</button>)}</div>
      </div>)}
    </div>;
  };
  const loopTable=()=> <table className="scene-loop-table"><caption>One pass at a time. The previous total carries forward.</caption><thead><tr><th>Pass</th><th>{scene.loopColumn??"Number"}</th><th>Total after</th></tr></thead><tbody>{scene.steps!.slice(0,solved?scene.steps!.length:Math.max(1,stepIndex+1)).map((step,i)=><tr key={step.id}><th scope="row">{i+1}</th><td>{scene.loopValues?.[i]}</td><td>{fields[step.id]===step.answer?<strong>{step.answer} ✓</strong>:<div className="scene-table-choices">{step.choices.map(choice=><button key={choice.id} type="button" disabled={i!==stepIndex||solved} data-mark={feedback&&!feedback.correct&&selected===choice.id?"wrong":undefined} onClick={()=>{setSelected(choice.id);pick(step.id,choice.id,choice.why??step.why);}}>{choice.label}</button>)}</div>}</td></tr>)}</tbody></table>;
  const begin=()=>{startClock();setFeedback(null);};
  const timer=<div className="scene-timer" role="status">{untimed?"Untimed practice":started?`${seconds}s remaining`:scene.method==="bubbles"?"30 seconds after Start":"60 seconds after the first move"}<button type="button" onClick={()=>setUntimed(true)}>Continue without a timer</button></div>;
  return <section className={`twelve-scene scene-${scene.method}`} data-testid="twelve-scene" data-method={scene.method} data-celebrating={celebrating||undefined}>
    <div className="scene-content" inert={celebrating}>
    <header className="scene-heading"><p className="scene-kicker">{scene.method.replaceAll("-"," ")}</p><h2>{scene.title}</h2><p>{scene.instruction}</p></header>
    {timerScene&&timer}
    {expired&&<div className="scene-timeout" role="status"><strong>Time is up for this try.</strong><p>Your work is still here. Time does not affect your learning record.</p><button type="button" onClick={()=>{setDeadline(null);setStarted(false);if(scene.method==="code-order")startClock();setFeedback(null);}}>Try again</button><button type="button" onClick={()=>setUntimed(true)}>Continue without a timer</button></div>}
    {scene.method==="bubbles"&&<div className="scene-bubble-space"><p className={started?"scene-small-question":"scene-big-question"}>{scene.question}</p>{!started?<button type="button" className="primary" onClick={begin}>Start bubbles</button>:renderChoices(scene.choices!)}</div>}
    {scene.method==="code-order"&&orderBoard()}
    {scene.method==="language-map"&&<><p className="scene-prompt">{scene.question}</p>{mapping()}</>}
    {scene.method==="console-predict"&&<div className="scene-split scene-predict-layout"><div className="scene-predict-code"><h3><span>1</span> Read the program</h3><p>Follow the lines from top to bottom. The last line prints the current value of <code>{scene.printedName??"score"}</code>.</p>{code(3)}</div><div className="scene-console"><h3><span>2</span> Predict what appears</h3><p>Type the number you think <code>print({scene.printedName??"score"})</code> will show. You do not need to change the code.</p><form onSubmit={event=>{event.preventDefault();const answer=fields.answer?.trim();if(!answer)return;setCheckedAnswer(answer);client.current?.run(source!,"trace");if(answer!==scene.answer){setFeedback({correct:false,message:scene.explanation});onSubmit({response:{answer},correct:false});}else setFeedback(null);}}><label htmlFor="scene-predicted-output">Your prediction</label><div className="scene-prediction-line"><span aria-hidden="true">Python will print →</span><input id="scene-predicted-output" placeholder="Type your answer here" inputMode="numeric" disabled={solved} value={fields.answer??""} onChange={event=>{setCheckedAnswer(null);saveFields({...fields,answer:event.target.value});setFeedback(null);}} autoComplete="off" spellCheck={false}/></div><button className="primary" type="submit" disabled={active||solved||!fields.answer?.trim()}>{active?"Checking with Python…":"Check my prediction"}</button></form>{runtime.result&&<div className="scene-console-result" role="status"><span>Python actually printed</span><output>{runtime.result.stdout.trim()||"(nothing)"}</output></div>}{runtime.status==="failed"&&<p role="status">{runtime.message}</p>}</div></div>}
    {scene.method==="bug-line"&&<div className="scene-split"><div><p className="scene-prompt">{scene.question}</p><p>{scene.lineTask??"Select the line that causes the problem."}</p></div>{code(undefined,true)}</div>}
    {scene.method==="value-change"&&<div className="scene-split"><div><p className="scene-prompt">{scene.question}</p>{code(demoPass<range.from&&!changed?2:undefined)}<div className="scene-run-demo" role="status"><strong>{capitalised(countWord(range.from))} passes · range({range.from})</strong><pre>{Array.from({length:range.from},(_,i)=>i).slice(0,demoPass).join("\n")}</pre></div></div><div className="scene-change-panel"><p>Watch Python print once on each of the {countWord(range.from)} passes. Now change the bound and predict the result.</p><button type="button" disabled={demoPass<range.from||solved} onClick={()=>saveFields({...fields,bound})}>Change range({range.from}) to range({range.to})</button>{changed&&renderChoices(scene.choices!)}{changed&&<button type="button" disabled={active} onClick={()=>client.current?.run(source!,"trace")}>Run Python</button>}{runtime.result&&<pre>{runtime.result.stdout}</pre>}</div></div>}
    {scene.method==="branch-path"&&<div className="scene-split"><div>{code(currentStep?.line)}</div>{stepChoices()}</div>}
    {scene.method==="loop-table"&&<div className="scene-split"><div>{code(3)}</div>{loopTable()}</div>}
    {scene.method==="indent-depth"&&<div className="scene-split"><div><p className="scene-prompt">{scene.question}</p>{code()}</div>{mapping()}</div>}
    {(scene.method==="flow-tree"||scene.method==="value-tree")&&<div className="scene-split scene-tree-layout"><div><p className="scene-prompt">{scene.question}</p>{code(currentStep?.line)}<p className="scene-runtime-status" role="status">{traceReady?"Checked against a real Python run.":active?"Running Python to verify the route…":runtime.status==="failed"||runtime.status==="timeout"?runtime.message:"The execution route is unavailable. Try the real run again."}</p>{!traceReady&&!active&&<button type="button" onClick={()=>client.current?.run(scene.source!,"trace")}>Try real run again</button>}</div>{stepChoices()}</div>}
    {scene.method==="transfer-plan"&&orderBoard(true)}
    {feedback&&<p className="scene-feedback" data-correct={feedback.correct} role="status"><strong>{feedback.correct?"Right":"Not quite"}.</strong> {feedback.message}</p>}
    {wrongAttempts>=3&&!solved&&!celebrating&&<div className="scene-help"><button type="button" onClick={()=>setShowHint(value=>!value)} aria-expanded={showHint}>{showHint?"Hide hint":"Show hint"}</button>{showHint&&<p role="status">{scene.hint}</p>}</div>}
    {wrongAttempts>=5&&onSkip&&!solved&&!celebrating&&<div className="scene-skip"><button type="button" onClick={()=>setSkipConfirm(true)}>Skip this question</button>{skipConfirm&&<div role="group" aria-label="Skip question confirmation"><p role="status">We’ll think about this later.</p><button type="button" onClick={onSkip}>Continue</button><button type="button" onClick={()=>setSkipConfirm(false)}>Keep trying</button></div>}</div>}
    </div>
    {celebrating&&<div className="scene-pass" role="status"><span aria-hidden="true">✓</span><strong>Pass!</strong></div>}
    {solved&&!autoAdvance&&<p className="scene-done">Use the right chevron to continue.</p>}
  </section>;
}
