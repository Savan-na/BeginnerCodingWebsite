"use client";
import { useState } from "react";
import type { SessionRecord } from "../../lib/contracts/session";
import type { SceneDefinition } from "../../content/interactions/twelve-scenes";

function describeAnswer(scene:SceneDefinition,response:Record<string,string>|string[]|undefined):string {
  if(!response)return "No answer submitted";
  if(Array.isArray(response))return response.map(id=>scene.pieces?.find(piece=>piece.id===id)?.label??id).join(" → ");
  if(scene.steps)return scene.steps.map(step=>`${step.prompt} ${step.choices.find(choice=>choice.id===response[step.id])?.label??"not answered"}`).join(" · ");
  if(scene.pieces)return scene.pieces.map(piece=>`${piece.label} → ${response[piece.id]??"not placed"}`).join(" · ");
  return scene.choices?.find(choice=>choice.id===response.answer)?.label??response.answer??"No answer submitted";
}
function correctAnswer(scene:SceneDefinition):string {
  if(scene.orderedIds)return scene.orderedIds.map(id=>scene.pieces?.find(piece=>piece.id===id)?.label??id).join(" → ");
  if(scene.steps)return scene.steps.map(step=>`${step.prompt} ${step.choices.find(choice=>choice.id===step.answer)?.label}`).join(" · ");
  if(scene.pieces)return scene.pieces.map(piece=>`${piece.label} → ${piece.role??scene.groups?.[piece.depth??0]}`).join(" · ");
  return scene.choices?.find(choice=>choice.id===scene.answer)?.label??scene.answer??"";
}

/** End-of-round record: no percentages or mastery claim. Every row opens its authored explanation. */
export function RoundReview({record,scenes}:{record:SessionRecord;scenes:readonly SceneDefinition[]}){
  const [selected,setSelected]=useState<number|null>(null);
  const firstWrong=(index:number)=>record.events.find(event=>event.taskIndex===index&&event.type==="interaction_answered"&&event.correct===false);
  const result=(index:number)=>record.tasks[index].outcome==="skipped"?"Skipped · revisit later":record.tasks[index].outcome==="timeout"?"Incorrect · time ended":firstWrong(index)?"Incorrect · corrected later":"Correct";
  const scene=selected===null?null:scenes[selected],task=selected===null?null:record.tasks[selected];
  return <section className="round-review" aria-labelledby="round-review-title" data-testid="round-review">
    <h3 id="round-review-title">Your 12-question record</h3>
    <p>Select any question to see its prompt, your answer and the full explanation.</p>
    <table><thead><tr><th scope="col">Question</th><th scope="col">Result</th><th scope="col">Review</th></tr></thead><tbody>
      {scenes.map((item,index)=><tr key={item.id} data-result={record.tasks[index].outcome==="timeout"||record.tasks[index].outcome==="skipped"||firstWrong(index)?"incorrect":"correct"}><th scope="row">{index+1}. {item.title}</th><td>{result(index)}</td><td><button type="button" onClick={()=>setSelected(index)} aria-label={`Review question ${index+1}`}>View question</button></td></tr>)}
    </tbody></table>
    {scene&&task&&<section className="round-review-detail" aria-labelledby="round-review-detail-title" data-testid="round-review-detail">
      <h4 id="round-review-detail-title">Question {selected!+1}: {scene.title}</h4>
      <p className="round-review-question">{scene.question}</p>
      {scene.source&&<pre aria-label="Question code"><code>{scene.source}</code></pre>}
      {scene.pieces&&<ul>{scene.pieces.map(piece=><li key={piece.id}><code>{piece.label}</code></li>)}</ul>}
      <dl><dt>Your answer</dt><dd>{describeAnswer(scene,firstWrong(selected!)?.response??task.response)}</dd><dt>Correct answer</dt><dd>{correctAnswer(scene)}</dd></dl>
      {scene.method==="code-order"&&<p>For the first two assignments, either order is correct.</p>}
      <h5>Explanation</h5>{scene.reviewExplanation?.map((paragraph,index)=><p key={index}>{paragraph}</p>)}
      <button type="button" onClick={()=>setSelected(null)}>Close explanation</button>
    </section>}
  </section>;
}
