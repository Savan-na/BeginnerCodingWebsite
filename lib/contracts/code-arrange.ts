export const ARRANGEMENT_POLICY = "code-arrange-v1" as const;
export interface CardPosition { id: string; depth: number }
export interface ArrangementSnapshot { policyVersion: typeof ARRANGEMENT_POLICY; contentId: string; contentVersion: number; presentationVersion: number; revision: number; cards: CardPosition[]; source: string }
export interface GeneratedLine { cardId: string; line: number; start: number; end: number }
export interface ArrangementFinding { order: { pass: boolean; message: string }; indentation: { pass: boolean; message: string }; syntaxRecall: "not-assessed-syntax-supplied" }
