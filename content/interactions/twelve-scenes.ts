/** Decision 0017: versioned, authored short scenes. No answer is inferred by a renderer. */
import { packScenes, type ScenePack } from "./twelve-scene-packs";

export const SCENE_METHODS = [
  "bubbles", "code-order", "language-map", "console-predict", "bug-line", "value-change",
  "branch-path", "loop-table", "indent-depth", "flow-tree", "value-tree", "transfer-plan",
] as const;
export type SceneMethod = typeof SCENE_METHODS[number];
export type SceneChoice = { id: string; label: string; why?: string };
export type SceneStep = { id: string; prompt: string; choices: readonly [SceneChoice, SceneChoice]; answer: string; why: string; line?: number };
export interface SceneDefinition {
  id: string;
  method: SceneMethod;
  title: string;
  instruction: string;
  question: string;
  source?: string;
  choices?: readonly SceneChoice[];
  answer?: string;
  steps?: readonly SceneStep[];
  pieces?: readonly { id: string; label: string; role?: string; depth?: number }[];
  orderedIds?: readonly string[];
  orderingBefore?: readonly (readonly [string,string])[];
  groups?: readonly string[];
  explanation: string;
  hint: string;
  reviewExplanation?: readonly string[];
  evidence: "orientation" | "recognition" | "mapping" | "prediction" | "debugging" | "logic" | "execution";
  /** Rendering data, so each authored context shows its own names and numbers (revision 4, decision 0021). */
  rangeChange?: { from: number; to: number };
  loopValues?: readonly number[];
  loopColumn?: string;
  /** The real Python route: line numbers, stdout and, for a value tree, the traced variable's values. */
  trace?: { lines: string; stdout: string; name?: string; values?: string };
  rootLabel?: string;
  printedName?: string;
  orderFeedback?: string;
  lineTask?: string;
}
export type SceneRevision = 1 | 2 | 3 | 4;

const choice=(id:string,label=id,why?:string):SceneChoice=>({id,label,why});
const pair=(id:string,prompt:string,a:SceneChoice,b:SceneChoice,answer:string,why:string,line?:number):SceneStep=>({id,prompt,choices:[a,b],answer,why,line});
function variant(seed:string){if(seed==="first-session-v1")return 0;let hash=0;for(const c of seed)hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;return Math.abs(hash)%2;}

/**
 * Revision 4 (decision 0021): four authored contexts for each method. A seed names its pack ("basic:r2:…");
 * the first round on a device is pack 0, and other seeds fall back to a hash. Older revisions always use pack 0.
 */
export function scenePack(seed:string):0|1|2|3{
  if(seed==="first-session-v1")return 0;
  const named=/(?:^|:)r([0-3]):/.exec(seed);if(named)return Number(named[1]) as 0|1|2|3;
  let hash=0;for(const c of seed)hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;return (Math.abs(hash)%4) as 0|1|2|3;
}
/** The pack after the previous round's, so a learner does not meet the same questions twice in a row. */
export function nextScenePack(previousSeed:string|null):0|1|2|3{return previousSeed===null?0:((scenePack(previousSeed)+1)%4) as 0|1|2|3;}

export function twelveScenes(seed:string,revision:SceneRevision=2):readonly SceneDefinition[]{
  const alternate=variant(seed)===1,difficulty=seed.startsWith("hard:")?"hard":seed.startsWith("intermediate:")?"intermediate":"basic";
  const first=difficulty==="hard"?(alternate?27:38):difficulty==="intermediate"?(alternate?13:16):(alternate?6:8);
  const bonus=difficulty==="hard"?(alternate?14:17):difficulty==="intermediate"?(alternate?7:9):(alternate?3:2),printed=first+bonus;
  const flowSource="score = 8\ncount = 0\nfor mark in [4, 9]:\n    if mark >= 7:\n        count += 1\nprint(count)";
  const valueSource="total = 0\nfor number in [2, 3]:\n    total = total + number\nprint(total)";
  const scenes:Omit<SceneDefinition,"hint">[]=[
    {id:"scene_bubbles",method:"bubbles",title:"Catch the line that stores a value",instruction:"Read the question, then choose the moving answer bubble.",question:`Which line stores ${first} in score?`,choices:[choice("store",`score = ${first}`),choice("print",`print(${first})`,"This displays a value but does not store it."),choice("reverse",`${first} = score`,"The name belongs on the left of =."),choice("compare",`score == ${first}`,"This compares values; it does not assign one.")],answer:"store",explanation:"An assignment stores the value on the right in the name on the left.",evidence:"orientation"},
    {id:"scene_code_order",method:"code-order",title:"Put a small program together",instruction:revision===1?"Move the scattered lines into execution order. Hover or focus a line to highlight it.":"Move the scattered lines into an order that works. Hover or focus a line to highlight it.",question:"Store two scores, add them, then print the total.",orderFeedback:"The two assignments can swap. Both must come before total = first + bonus, and print(total) must come after.",pieces:[{id:"a",label:`first = ${first}`},{id:"b",label:`bonus = ${bonus}`},{id:"c",label:"total = first + bonus"},{id:"d",label:"print(total)"}],orderedIds:["a","b","c","d"],orderingBefore:revision!==1?[["a","c"],["b","c"],["c","d"]]:undefined,explanation:revision===1?"The names must hold values before total uses them; printing comes after the calculation.":"The two starting values can be assigned in either order. Both must exist before total uses them, and printing comes last.",evidence:"logic"},
    {id:"scene_language_map",method:"language-map",title:"Draw the program inside the question",instruction:"Select each phrase, then place it in its role. Dragging also works.",question:`A player starts with ${first} points and earns ${bonus} more. Store the new total and show it.`,pieces:revision===1?[{id:"given",label:`starts with ${first} points`,role:"Given"},{id:"work",label:`earns ${bonus} more`,role:"Work out"},{id:"show",label:"show it",role:"Show"}]:[{id:"given",label:`starts with ${first} points and earns ${bonus} more`,role:"Given"},{id:"work",label:"store the new total",role:"Work out"},{id:"show",label:"show it",role:"Show"}],groups:["Given","Work out","Show"],explanation:revision===1?"The words give a starting value, an operation, and an output goal.":"The starting score and bonus are given data. Adding them and storing the total is the work; showing the total is the output.",evidence:"mapping"},
    {id:"scene_console",method:"console-predict",title:revision===1?"Predict the console":"What will Python print?",instruction:revision===1?"Type what the program will print, then inspect the real run.":"Read the program, type your prediction on the right, then check it with Python.",question:"What will Python print?",source:`score = ${first}\nscore = score + ${bonus}\nprint(score)`,printedName:"score",answer:String(printed),explanation:`The second line changes score from ${first} to ${printed}, so print shows ${printed}.`,evidence:"prediction"},
    {id:"scene_bug",method:"bug-line",title:"Find the line that misses a value",instruction:"Choose the faulty line in the program, then inspect its effect.",question:"The goal is to count all three values, but the program counts only two. Which line causes that?",source:"numbers = [2, 4, 6]\ncount = 0\nfor number in numbers[:2]:\n    count += 1\nprint(count)",lineTask:"Select the line that causes the missing value.",choices:[choice("2","Line 2: count = 0","Starting at zero is right for a count."),choice("3","Line 3: for number in numbers[:2]"),choice("4","Line 4: count += 1","The count update is correct for each visited value.")],answer:"3",explanation:"The slice [:2] visits only the first two values, so the last value is never counted.",evidence:"debugging"},
    {id:"scene_change",method:"value-change",title:"Change one value and see what follows",instruction:"Choose a new loop bound, predict the output, then run real Python.",question:"The program prints one line per loop pass. What happens if the bound changes from 3 to 5?",source:"for step in range(3):\n    print(step)",rangeChange:{from:3,to:5},choices:[choice("3","It still prints three lines."),choice("5","It prints five lines."),choice("6","It prints six lines.")],answer:"5",explanation:"range(5) visits 0, 1, 2, 3 and 4: five passes and five printed lines.",evidence:"execution"},
    {id:"scene_branch",method:"branch-path",title:"Walk through an if / else",instruction:"Follow the condition, choose the executed branch, then the shared next line.",question:"Which route does this program take?",rootLabel:"Start · temperature = 18",source:"temperature = 18\nif temperature < 20:\n    print('Cool')\nelse:\n    print('Warm')\nprint('Done')",steps:[pair("condition","Is temperature < 20 true?",choice("yes","True"),choice("no","False"),"yes","18 is less than 20, so the if body runs.",2),pair("branch","Which line runs next?",choice("3","Line 3 · print('Cool')"),choice("5","Line 5 · print('Warm')"),"3","The true branch enters the indented if body.",3),pair("join","Where does execution continue after the branch?",choice("6","Line 6 · print('Done')"),choice("4","Line 4 · else:"),"6","After one branch, execution returns to the shared next line.",6)],explanation:"Only one branch runs, then execution continues after the if / else.",evidence:"execution"},
    {id:"scene_loop_table",method:"loop-table",title:"Fill a running total",instruction:"Complete one loop pass at a time; the next row appears after a correct update.",question:"What is total after each number is added?",source:"total = 0\nfor number in [2, 3, 4]:\n    total = total + number\nprint(total)",loopValues:[2,3,4],loopColumn:"Number",steps:[pair("pass1","After adding 2, total is…",choice("2","2"),choice("3","3"),"2","Start at 0, then add 2.",3),pair("pass2","After adding 3, total is…",choice("5","5"),choice("3","3"),"5","Keep the previous 2 and add 3.",3),pair("pass3","After adding 4, total is…",choice("9","9"),choice("4","4"),"9","Keep the previous 5 and add 4.",3)],explanation:"The total carries forward from one pass to the next; Python prints 9.",evidence:"execution"},
    {id:"scene_indent",method:"indent-depth",title:"Place each line at its depth",instruction:"Place each line by its immediate parent: main flow, loop body, or if body. A line inside the if is also inside the loop.",question:"Which structure directly contains each line? Indent the update only when a mark is at least 7, and print after the loop.",source:"count = 0\nfor mark in [4, 9]:\n    if mark >= 7:\n        count += 1\nprint(count)",pieces:[{id:"count",label:"count = 0",depth:0},{id:"loop",label:"for mark in [4, 9]:",depth:0},{id:"if",label:"if mark >= 7:",depth:1},{id:"update",label:"count += 1",depth:2},{id:"print",label:"print(count)",depth:0}],groups:["Main flow","Inside loop","Inside if"],explanation:"The update belongs inside both the loop and the condition; its immediate parent is the if. The if itself belongs in the loop.",evidence:"logic"},
    {id:"scene_flow_tree",method:"flow-tree",title:"Grow the execution route",instruction:"Choose which line Python executes next. The route grows only after a correct choice.",question:"Follow the real execution path through the loop and condition.",source:flowSource,trace:{lines:"1,2,3,4,3,4,5,3,6",stdout:"1\n"},steps:[pair("f1","After line 1, which line runs?",choice("2","Line 2 · count = 0"),choice("3","Line 3 · for mark…"),"2","count is initialised before the loop.",1),pair("f2","After line 2?",choice("3","Line 3 · for mark…"),choice("6","Line 6 · print(count)"),"3","The loop begins before the final print.",2),pair("f3","First loop pass: after line 3?",choice("4","Line 4 · if mark >= 7"),choice("5","Line 5 · count += 1"),"4","Python tests the condition before its body.",3),pair("f4","mark is 4: after line 4?",choice("3","Line 3 · next loop pass"),choice("5","Line 5 · count += 1"),"3","4 is below 7, so the update is skipped.",4),pair("f5","Second loop pass: after line 3?",choice("4","Line 4 · if mark >= 7"),choice("6","Line 6 · print(count)"),"4","The condition is checked for each mark.",3),pair("f6","mark is 9: after line 4?",choice("5","Line 5 · count += 1"),choice("6","Line 6 · print(count)"),"5","9 meets the condition, so count is updated.",4),pair("f7","After line 5?",choice("3","Line 3 · check the loop"),choice("6","Line 6 · print(count)"),"3","The loop checks for another item before continuing.",5),pair("f8","No marks remain: after line 3?",choice("6","Line 6 · print(count)"),choice("4","Line 4 · if mark >= 7"),"6","The loop is finished, so execution continues after it.",3)],explanation:"Python visited lines 1, 2, 3, 4, 3, 4, 5, 3 and 6.",evidence:"execution"},
    {id:"scene_value_tree",method:"value-tree",title:"Grow the value of total",instruction:"Predict total after the highlighted line executes. Check against the real trace.",question:"Track total as Python visits each line.",source:valueSource,rootLabel:"Start · total not set",trace:{lines:"1,2,3,2,3,2,4",stdout:"5\n",name:"total",values:"0,0,2,2,5,5,5"},steps:[pair("v1","After total = 0, total is…",choice("0","total = 0"),choice("2","total = 2"),"0","The assignment sets total to zero.",1),pair("v2","At the first loop header, total is…",choice("0","total = 0"),choice("2","total = 2"),"0","The loop header selects number; it does not change total.",2),pair("v3","After adding number = 2, total is…",choice("2","total = 2"),choice("3","total = 3"),"2","0 + 2 becomes 2.",3),pair("v4","At the next loop header, total is…",choice("2","total = 2"),choice("0","total = 0"),"2","The running total is kept between passes.",2),pair("v5","After adding number = 3, total is…",choice("5","total = 5"),choice("3","total = 3"),"5","The previous 2 plus 3 becomes 5.",3),pair("v6","When the loop ends, total is…",choice("5","total = 5"),choice("0","total = 0"),"5","Ending the loop does not reset total.",2),pair("v7","After print(total), total is…",choice("5","total = 5"),choice("0","total = 0"),"5","Printing reads the value but does not change it.",4)],explanation:"The real run prints 5; total grows 0 → 2 → 5 and remains 5 after print.",evidence:"execution"},
    {id:"scene_transfer",method:"transfer-plan",title:"Use the pattern in a new setting",instruction:"Put the needed reasoning steps in order. Leave out the tempting extra step.",question:"A library wants to count days with at least 7 loans. How should it work through the daily figures?",pieces:[{id:"start",label:"Start a count at 0"},{id:"visit",label:"Inspect each day's loans"},{id:"compare",label:"Check whether that day has at least 7"},{id:"update",label:"Increase the count when it qualifies"},{id:"show",label:"Show the final count"},{id:"extra",label:"Replace the count with each day's loans"}],orderedIds:["start","visit","compare","update","show"],explanation:"The count starts at zero, changes only for qualifying days, and is shown after every day has been checked.",evidence:"logic"},
  ];
  if(revision===1||revision===2)return scenes.map(scene=>({...scene,hint:scene.instruction}));
  const pack=revision===4?scenePack(seed):0;
  if(pack!==0){const authored=packScenes(pack as ScenePack,first,bonus);return scenes.map(({id,method,evidence})=>({id,method,evidence,...authored[method]}));}
  const details:Record<SceneMethod,readonly string[]>={
    bubbles:[`score = ${first} stores ${first} under the name score. The name goes on the left of = and the value on the right.`,`print(${first}) only displays the number, while == asks whether two values are equal; neither stores a value.`],
    "code-order":[`first = ${first} and bonus = ${bonus} are independent assignments at the same level, so either can come first.`,`total = first + bonus needs both names to exist already. print(total) must follow the calculation to show the new total.`],
    "language-map":[`The starting ${first} points and the extra ${bonus} points are both information supplied by the question.`,`Adding the values and storing the new total is the work the program must do. “Show it” is the requested output.`],
    "console-predict":[`Line 1 sets score to ${first}. Line 2 reads that value, adds ${bonus}, then stores ${printed} back in score.`,`Line 3 prints the current value of score, so Python displays ${printed}. The earlier value is no longer the value held by score.`],
    "bug-line":["numbers[:2] takes only the first two items from [2, 4, 6]. The loop therefore never reaches 6.","Starting count at zero and adding one per visited item are both appropriate. Change the loop's collection if the goal is to count all three values."],
    "value-change":["range(3) visits 0, 1 and 2, so print runs three times.","After changing the bound to 5, range(5) visits 0 through 4. That is five loop passes and five printed lines."],
    "branch-path":["18 < 20 is true, so Python runs print('Cool') and skips the else body.","After that branch, execution continues at print('Done'), which sits outside the if/else. Only one branch runs, but the shared line still runs."],
    "loop-table":["The total starts at 0. Adding 2 makes 2; carrying that forward and adding 3 makes 5; adding 4 makes 9.","The assignment updates the same total on each loop pass. print(total) after the loop displays the final 9."],
    "indent-depth":["count = 0 and the for loop begin at the main level. The if statement is inside the loop, so it checks every mark.","count += 1 is inside the if body and runs only for a qualifying mark. print(count) returns to the main level so it runs once after the loop."],
    "flow-tree":["Python initialises score and count, then checks each mark through the loop and if statement.","For mark 4 the condition fails and line 5 is skipped. For mark 9 it succeeds and count increases to 1. The loop checks for another mark before reaching the final print."],
    "value-tree":["total starts at 0. The first loop pass adds 2, so total becomes 2; the second adds 3, so total becomes 5.","The loop header and final print do not reset or change total. The recorded execution ends with total still equal to 5."],
    "transfer-plan":["Start a count at zero, inspect each day's loans, and increase the count only when that day's loans reach at least 7.","Show the count after all days are checked. Replacing the count with each day's loan figure would lose the earlier days' result."],
  };
  const hints:Record<SceneMethod,string>={
    bubbles:"Look for a single = with a name on its left. == asks a question instead.",
    "code-order":"Ask which names must already have values before the calculation can use them.",
    "language-map":"Separate values already given from the action that computes a new value.",
    "console-predict":"Follow each assignment in order; the second one changes the stored value.",
    "bug-line":"Check how many items the loop actually visits, not just how many are in the list.",
    "value-change":"A range ending at n starts at zero and visits n values.",
    "branch-path":"Test the condition first, then follow only the chosen branch.",
    "loop-table":"Carry the previous total into the next pass before adding the new number.",
    "indent-depth":"Each extra indent places a line inside the structure directly above it.",
    "flow-tree":"After the condition, decide whether its body runs; then return to the loop header.",
    "value-tree":"A loop header selects the next item but does not reset the running total.",
    "transfer-plan":"Keep the running count between days; display it only after the loop.",
  };
  return scenes.map(scene=>({...scene,hint:hints[scene.method],reviewExplanation:details[scene.method]}));
}

export function validateTwelveScenes(scenes:readonly SceneDefinition[]):void {
  if(scenes.length!==12||new Set(scenes.map(s=>s.id)).size!==12||scenes.some((s,i)=>s.method!==SCENE_METHODS[i]))throw Error("Quick Practice needs twelve distinct authored methods");
  for(const scene of scenes){
    if(!scene.title||!scene.question||!scene.explanation||!scene.hint)throw Error(`Incomplete scene ${scene.id}`);
    if(scene.choices&&(scene.answer===undefined||!scene.choices.some(c=>c.id===scene.answer)||new Set(scene.choices.map(c=>c.id)).size!==scene.choices.length))throw Error(`Invalid choices ${scene.id}`);
    if(scene.steps)for(const step of scene.steps)if(step.choices[0].id===step.choices[1].id||!step.choices.some(c=>c.id===step.answer)||!step.why)throw Error(`Invalid step ${scene.id}:${step.id}`);
    if(scene.orderedIds&&(!scene.pieces||scene.orderedIds.some(id=>!scene.pieces!.some(p=>p.id===id))))throw Error(`Unknown ordering piece ${scene.id}`);
    if(scene.method==="value-change"&&(!scene.rangeChange||!scene.source?.includes(`range(${scene.rangeChange.from})`)||scene.answer!==String(scene.rangeChange.to)))throw Error(`Invalid range change ${scene.id}`);
    if(scene.method==="loop-table"&&scene.loopValues?.length!==scene.steps?.length)throw Error(`Loop values do not match passes ${scene.id}`);
    if((scene.method==="flow-tree"||scene.method==="value-tree")&&(!scene.trace||scene.method==="value-tree"&&(!scene.trace.name||!scene.trace.values)))throw Error(`Missing real trace ${scene.id}`);
    if(scene.orderingBefore&&(!scene.orderedIds||scene.orderingBefore.some(([a,b])=>a===b||!scene.orderedIds!.includes(a)||!scene.orderedIds!.includes(b))))throw Error(`Invalid ordering prerequisite ${scene.id}`);
  }
}
