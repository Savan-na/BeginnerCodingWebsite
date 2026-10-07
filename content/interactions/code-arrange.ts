import { validateM12Bundle } from "../m12-bundle";
import { validateCodeArrange, type CodeArrangeDefinition } from "../schema/code-arrange";

/** Three presentations of frozen content, not additional curriculum items. */
export const codeArrangeActivities: CodeArrangeDefinition[] = [
  { schemaVersion:1,version:1,contentId:"micro_py_statement_order",contentVersion:1,title:"Give a value, then display it",goal:"Put the lines in the order the program should run.",maxDepth:0,skillIds:["python_predict_execution"],dimension:"decomposition",syntaxSupplied:true,executionEligible:true,practiceTimerEligible:true,
    cards:[{id:"assignment",text:"score = 7",depth:0},{id:"output",text:"print(score)",depth:0}],before:[["assignment","output"]],initial:[{id:"output",depth:0},{id:"assignment",depth:0}],variables:["score"],expectedStdout:"7\n" },
  { schemaVersion:1,version:1,contentId:"temperature_iteration",contentVersion:1,title:"Print each temperature reading",goal:"Put the lines in order. Indent the line that belongs inside the loop.",maxDepth:1,skillIds:["collection_iteration","construct_loop"],dimension:"decomposition",syntaxSupplied:true,executionEligible:true,practiceTimerEligible:true,
    cards:[{id:"collection",text:"readings = [18, 21, 19]",depth:0},{id:"loop",text:"for reading in readings:",depth:0},{id:"output",text:"print(reading)",depth:1}],before:[["collection","loop"],["loop","output"]],initial:[{id:"output",depth:0},{id:"collection",depth:0},{id:"loop",depth:0}],variables:["readings","reading"],expectedStdout:"18\n21\n19\n" },
  { schemaVersion:1,version:1,contentId:"student_marks_total",contentVersion:1,title:"Build a running marks total",goal:"Arrange setup, the loop, its indented update, and the final output.",maxDepth:1,skillIds:["construct_loop","accumulator_update"],dimension:"decomposition",syntaxSupplied:true,executionEligible:true,practiceTimerEligible:true,
    cards:[{id:"collection",text:"marks = [12, 15, 18]",depth:0},{id:"initial",text:"total = 0",depth:0},{id:"loop",text:"for mark in marks:",depth:0},{id:"update",text:"total = total + mark",depth:1},{id:"output",text:"print(total)",depth:0}],before:[["collection","loop"],["initial","loop"],["loop","update"],["update","output"]],initial:[{id:"output",depth:0},{id:"update",depth:0},{id:"loop",depth:0},{id:"initial",depth:0},{id:"collection",depth:0}],variables:["marks","total","mark"],expectedStdout:"45\n" },
];
export function validateCodeArrangeActivities() {
  const bundle=validateM12Bundle();
  if (codeArrangeActivities.length!==3 || new Set(codeArrangeActivities.map(d => d.contentId)).size!==3) throw new Error("Exactly three Code Arrange presentations required");
  return codeArrangeActivities.map(d => validateCodeArrange(d,bundle.problems,bundle.micros,bundle.references.skillIds));
}
