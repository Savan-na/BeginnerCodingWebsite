export const boundaryRule = {
  schemaVersion:1, version:1, id:"off_by_one_boundary", problemId:"collection_boundary_repair",
  relatedSkillId:"detect_boundary_error", evidencePredicate:"indexed-length-plus-one-v1",
  remediationProblemIds:["collection_boundary_repair"],
  explanation:"This indexed loop uses length plus one as its excluded stop. It visits every valid book, then attempts the position equal to the collection length. Use the length as the excluded stop to keep only valid positions.",
} as const;
