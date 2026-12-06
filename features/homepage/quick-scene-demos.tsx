"use client";
import Link from "next/link";
import { twelveScenes,type SceneDefinition } from "../../content/interactions/twelve-scenes";
import { DemoStage,type Beat } from "./demo-player";
import { Chevron } from "../ui/chevron";

const scenes=twelveScenes("first-session-v1",3);
const beats:Beat[]=[{ms:650},{to:"action",click:true,ms:900},{ms:950},{ms:1000}];
const descriptions=[
  "Choose the line that puts a number into a named place. The moving bubbles make you inspect the symbols: a single equals sign stores a value, while double equals compares two values.",
  "Arrange four independent code blocks into a program that runs. Either starting value can come first, but both must exist before the calculation, and the result must exist before Python prints it.",
  "Move each phrase from the story into Given, Work out, or Show. This separates information the problem supplies from the calculation your program performs and the output it must display.",
  "Read the supplied code and type the number you expect Python to print. Checking runs the program in your browser, so you can compare your prediction with its actual output.",
  "Inspect a program that counts too few items and select the line responsible. The explanation connects the slice in the loop header to the missing final item.",
  "Watch the print line run on three loop passes as the output grows. Then change the range to five, predict how many lines appear, and check the new program with Python.",
  "Test the condition before choosing a branch. Follow the path Python actually takes, then find the shared line that executes after the if / else statement.",
  "Fill one row for each loop pass. Each answer uses the total from the previous row, making it clear why the final value is more than the latest number alone.",
  "Place each line under the structure that directly contains it. The condition sits inside the loop; its update sits inside the condition and is therefore nested in the loop too.",
  "Choose the next executed source line to grow the path. The highlighted code stays visible while the route scrolls, and each accepted choice is checked against a real execution trace.",
  "Follow the value of total at each recorded execution point. Loop headers choose the next item, while the update line changes the running value carried into the next pass.",
  "Reuse the counting pattern in a different story. Put the required actions in a sensible order and leave out the extra action that would overwrite the count.",
];

function Code({scene,lit=[]}:{scene:SceneDefinition;lit?:number[]}){
  return <ol className="qmd-code">{scene.source?.split("\n").map((line,index)=><li key={index} data-lit={lit.includes(index)||undefined}><span>{index+1}</span><code>{line}</code></li>)}</ol>;
}

function Preview({scene,pos}:{scene:SceneDefinition;pos:number}){
  const active=pos>=2,final=pos>=3;
  switch(scene.method){
    case "bubbles":return <div className="qmd-preview"><p>{scene.question}</p><div className="qmd-bubbles">{scene.choices?.map((choice,index)=><span key={choice.id} data-at={index===0?"action":undefined} data-on={index===0&&active||undefined}><code>{choice.label}</code></span>)}</div>{final&&<b className="qmd-right">✓ Assignment stores a value</b>}</div>;
    case "code-order":return <div className="qmd-preview"><p>{scene.question}</p><div className="qmd-blocks">{(active?["a","b","c","d"]:["d","b","c","a"]).map((id,index)=><div key={id} data-at={index===0?"action":undefined}><code>{scene.pieces?.find(piece=>piece.id===id)?.label}</code></div>)}</div>{final&&<b className="qmd-right">✓ Values before calculation</b>}</div>;
    case "language-map":return <div className="qmd-preview"><p>{scene.question}</p><div className="qmd-blocks">{scene.pieces?.map((piece,index)=><div key={piece.id} data-at={index===0?"action":undefined}><span>{active?piece.role:"Choose a role"}</span><code>{piece.label}</code></div>)}</div></div>;
    case "console-predict":return <div className="qmd-preview"><Code scene={scene} lit={active?[2]:[]}/><p data-at="action">Python will print → <strong>{active?scene.answer:"?"}</strong></p>{final&&<b className="qmd-right">✓ Checked with Python</b>}</div>;
    case "bug-line":return <div className="qmd-preview"><Code scene={scene} lit={active?[2]:[]}/><p data-at="action">{active?"The slice visits only two values.":"Which line misses a value?"}</p></div>;
    case "value-change":return <div className="qmd-preview"><Code scene={scene} lit={active?[1]:[]}/><div className="qmd-output" data-at="action"><span>Output · {final?"range(5)":"range(3)"}</span><pre>{final?"0\n1\n2\n3\n4":active?"0\n1\n2":"0"}</pre></div></div>;
    case "branch-path":case "flow-tree":case "value-tree":return <div className="qmd-preview"><Code scene={scene} lit={active?[Math.max(0,(scene.steps?.[0].line??1)-1)]:[]}/><div className="qmd-path" data-at="action"><span>Start</span><span>{scene.steps?.[0].prompt}</span>{active&&<strong>{scene.steps?.[0].choices.find(choice=>choice.id===scene.steps?.[0].answer)?.label}</strong>}{final&&<span>Next step appears</span>}</div></div>;
    case "loop-table":return <div className="qmd-preview"><Code scene={scene} lit={active?[2]:[]}/><div className="qmd-table" data-at="action"><span>Pass</span><span>Number</span><span>Total</span>{[2,3,4].slice(0,final?3:active?2:1).map((number,index)=><div key={number}><span>{index+1}</span><span>{number}</span><strong>{[2,5,9][index]}</strong></div>)}</div></div>;
    case "indent-depth":return <div className="qmd-preview"><p>Which structure directly contains each line?</p><div className="qmd-blocks" data-at="action">{scene.pieces?.map(piece=><div key={piece.id} style={{marginLeft:active?(piece.depth??0)*24:0}}><code>{piece.label}</code></div>)}</div></div>;
    case "transfer-plan":return <div className="qmd-preview"><p>Count qualifying days.</p><div className="qmd-blocks" data-at="action">{(active?scene.orderedIds:scene.pieces?.map(piece=>piece.id))?.map(id=><div key={id}><code>{scene.pieces?.find(piece=>piece.id===id)?.label}</code></div>)}</div>{final&&<b className="qmd-right">✓ Extra action left aside</b>}</div>;
  }
}

export function QuickSceneDemos(){return <section className="quick-methods" aria-labelledby="quick-methods-title" data-testid="quick-scene-demos"><header className="feat-head"><div className="feat-heading"><h2 id="quick-methods-title">12 Ways to think</h2><span className="feat-who">One short task, one new interaction</span></div><Link className="feat-open" href="/session?new=1">Try Quick Practice <Chevron direction="right"/></Link></header>{scenes.map((scene,index)=><article key={scene.id} className="feat-row qmd-row"><DemoStage beats={beats} name={scene.title}>{pos=><Preview scene={scene} pos={pos}/>}</DemoStage><div className="feat-text"><h3><span className="qmd-number">{String(index+1).padStart(2,"0")} / 12</span>{scene.title}</h3><p>{descriptions[index]}</p></div></article>)}</section>}
