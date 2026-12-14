"use client";
import { useRef,useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import type { SessionRecord } from "../../lib/contracts/session";
import { twelveScenes } from "../../content/interactions/twelve-scenes";
import { beginRound,answerAndAdvance,draftTask,expireAndAdvance,skipAndAdvance } from "../../lib/session/state";
import { validateM12Bundle } from "../../content/m12-bundle";
import { TwelveScene } from "./twelve-scene";
import { RoundClock } from "./round-clock";
import { RoundReview } from "./round-review";
import { ContinuePractice } from "./continue-practice";
import { quickStartHref,DEFAULT_QUICK } from "../../lib/session/quick-options";

export function RoundSurface({record,bar,change,go}:{record:SessionRecord;bar:ReactNode;change:(update:(record:SessionRecord)=>SessionRecord,immediate?:boolean)=>void;go:(href:string)=>void}){
  const sessionDifficulty=record.plan.seed.startsWith("hard:")?"hard":record.plan.seed.startsWith("intermediate:")?"intermediate":"basic";
  const [difficulty,setDifficulty]=useState<"basic"|"intermediate"|"hard">(sessionDifficulty);
  const celebratingIndex=useRef<number|null>(null);
  const scenes=twelveScenes(record.plan.seed,record.plan.tasks[0].contentVersion===4?4:3),index=record.index,scene=scenes[index],state=record.tasks[index];
  const wrongAttempts=record.events.filter(event=>event.type==="interaction_answered"&&event.taskIndex===index&&event.correct===false).length;
  const challenge=record.plan.challenge?validateM12Bundle().problems.find(problem=>problem.id===record.plan.challenge?.contentId):undefined;
  const challengeHref=challenge?`/problem/${challenge.id.replaceAll("_","-")}?session=${encodeURIComponent(record.id)}`:"";
  const now=()=>new Date().toISOString();
  return <div className="quick-shell quick-round">
    {bar}<ContinuePractice except={record.id} className="continue-practice quick-continue"/>
    <main className="round-stage" data-testid="learning-session" data-session-id={record.id} data-task-index={index} data-seed={record.plan.seed} data-complete={!!record.completedAt}>
      {!record.roundMode?<section className="round-pacing" data-testid="round-pacing">
        <p className="scene-kicker">{sessionDifficulty} · twelve different questions</p><h2>Choose your pace</h2>
        <p>Practise at your own pace without a timer, or try a timed round. Your choice applies to all 12 questions.</p>
        <div><button type="button" onClick={()=>change(current=>beginRound(current,"timed",now()))}>Continue with a timer</button><button type="button" className="primary" onClick={()=>change(current=>beginRound(current,"untimed",now()))}>Continue without a timer</button></div>
        <p className="round-pacing-note">Timed: 30 seconds for question 1, 60 seconds for most questions, and 120 seconds for each execution tree. The clock begins when each question appears.</p>
      </section>:record.completedAt?<section className="round-finish">
        <h2>Round complete</h2><p>Open any row to review the question and its full explanation.</p>
        <RoundReview record={record} scenes={scenes}/>
        <div className="round-replay"><h3>Ready for another round?</h3><p>Choose a level for another twelve questions. The numbers become more challenging at higher levels.</p><div role="group" aria-label="Choose difficulty">{(["basic","intermediate","hard"] as const).map(level=><button key={level} type="button" aria-pressed={difficulty===level} onClick={()=>setDifficulty(level)}>{level[0].toUpperCase()+level.slice(1)}</button>)}</div><a className="button primary" href={`${quickStartHref(DEFAULT_QUICK)}&difficulty=${difficulty}`}>Start {difficulty} round</a></div>
        {challenge&&<section className="quick-challenge"><h3>Ready to write a real program?</h3><p>Try the separate Python challenge when you want to practise writing code.</p><Link className="button" href={challengeHref} onClick={event=>{event.preventDefault();go(challengeHref);}}>Open Python challenge</Link></section>}
      </section>:<>
        <div className="round-progress" data-testid="session-progress"><p>Question {index+1} of 12 <span>· {scene.title}</span></p><div aria-hidden="true">{scenes.map((item,i)=><span key={item.id} data-state={i<index?"done":i===index?"current":"ahead"}/>)}</div></div>
        {record.roundMode==="timed"&&state.openedAt&&<RoundClock key={`${record.id}:${index}`} index={index} openedAt={state.openedAt} onExpire={expiredIndex=>{if(celebratingIndex.current!==expiredIndex)change(current=>expireAndAdvance(current,expiredIndex,now()));}}/>}
        <div className="quick-scene-stage" data-testid="round-question"><TwelveScene key={`${record.id}:${index}`} scene={scene} state={state} autoAdvance wrongAttempts={wrongAttempts} onCelebrate={()=>{celebratingIndex.current=index;}} onSkip={()=>change(current=>skipAndAdvance(current,index,now()))} onDraft={draft=>change(current=>draftTask(current,draft),false)} onSubmit={answer=>change(current=>answerAndAdvance(current,answer,now()))}/></div>
      </>}
    </main>
  </div>;
}
