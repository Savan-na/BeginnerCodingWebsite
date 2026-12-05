
/**
 * Arranging supplied cards (decisions 0007 and 0008). Pure.
 * Check order reports only the first problem it finds, with the authored reason. It never moves a
 * card and never reveals the whole order.
 */
export interface Arrangement {
  /** Card ids in the learner's order. */
  order: string[];
  /** Card ids the learner put in Not needed. */
  unused: string[];
  /** Depth per card id (step ③ only). */
  depths: Record<string, number>;
}
export interface ArrangeFinding { status: "pass" | "fix"; cardId: string | null; message: string }

/** A card that belongs in the order. Cards sharing a `group` may swap places. */
export interface ArrangeCard { id: string; text: string; why?: string; group?: string; depth?: number }
/** A tempting card that does not belong, with the reason a teacher would give. */
export interface WrongArrangeCard { id: string; text: string; reason: string; depth?: number }
type Card = ArrangeCard;
type Wrong = WrongArrangeCard;

/** A small deterministic generator, so the starting order is the same for everyone and every visit. */
function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

/**
 * The starting arrangement: every card, wrong cards mixed in, never already correct.
 * In step ③ every card starts on the main line, so the learner sets each depth.
 */
export function initialArrangement(seed: string, cards: readonly Card[], wrong: readonly Wrong[]): Arrangement {
  const random = seeded(seed), ids = [...cards, ...wrong].map((c) => c.id);
  for (let attempt = 0; attempt < 20; attempt++) {
    const order = [...ids];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (!sameGroups(order, cards)) return { order, unused: [], depths: Object.fromEntries(ids.map((id) => [id, 0])) };
  }
  const order = [...ids].reverse();
  return { order, unused: [], depths: Object.fromEntries(ids.map((id) => [id, 0])) };
}

const groupOf = (card: Card) => card.group ?? card.id;
function sameGroups(order: readonly string[], cards: readonly Card[]) {
  return order.length === cards.length && order.every((id, i) => { const c = cards.find((x) => x.id === id); return !!c && groupOf(c) === groupOf(cards[i]); });
}

const depthWord = ["on the main line", "inside the loop", "inside the if or Otherwise above it"];

export function checkArrangement(cards: readonly Card[], wrong: readonly Wrong[], state: Arrangement, withDepth: boolean): ArrangeFinding {
  const textOf = (id: string) => [...cards, ...wrong].find((c) => c.id === id)?.text ?? id;
  // 1. A tempting wrong card left in the order: its authored reason.
  const misplaced = state.order.map((id) => wrong.find((w) => w.id === id)).find((w) => w !== undefined);
  if (misplaced) return { status: "fix", cardId: misplaced.id, message: `"${misplaced.text}" is not needed. ${misplaced.reason}` };
  // 2. A needed card put aside.
  const missing = cards.find((c) => !state.order.includes(c.id));
  if (missing) return { status: "fix", cardId: missing.id, message: `"${missing.text}" is needed. Move it back into the order.` };
  // 3. The first card out of place. Cards in one group may swap with each other.
  const used = state.order.filter((id) => cards.some((c) => c.id === id));
  for (let i = 0; i < cards.length; i++) {
    const card = cards.find((c) => c.id === used[i])!;
    if (groupOf(card) !== groupOf(cards[i])) {
      return { status: "fix", cardId: card.id, message: `"${card.text}" is not in the right place yet.${card.why ? ` ${card.why}` : " Ask what must already be known before this step can happen."}` };
    }
  }
  // 4. The first card at the wrong depth.
  if (withDepth) {
    for (const id of used) {
      const card = cards.find((c) => c.id === id)!, depth = state.depths[id] ?? 0;
      if (card.depth !== undefined && depth !== card.depth) {
        return { status: "fix", cardId: id, message: `"${textOf(id)}" is in the right order, but at the wrong depth. It should happen ${depthWord[card.depth]}.${card.why ? ` ${card.why}` : ""}` };
      }
    }
  }
  return { status: "pass", cardId: null, message: withDepth ? "This order and depth work." : "This order works." };
}

/** Moves a card one place within its list, or between the order and Not needed. */
export function moveCard(state: Arrangement, id: string, action: "up" | "down" | "aside" | "back" | "indent" | "outdent", maxDepth = 2): Arrangement {
  const order = [...state.order], unused = [...state.unused], depths = { ...state.depths };
  const i = order.indexOf(id);
  if (action === "up" && i > 0) [order[i - 1], order[i]] = [order[i], order[i - 1]];
  else if (action === "down" && i >= 0 && i < order.length - 1) [order[i + 1], order[i]] = [order[i], order[i + 1]];
  else if (action === "aside" && i >= 0) { order.splice(i, 1); unused.push(id); }
  else if (action === "back" && unused.includes(id)) { unused.splice(unused.indexOf(id), 1); order.push(id); }
  else if (action === "indent") depths[id] = Math.min(maxDepth, (depths[id] ?? 0) + 1);
  else if (action === "outdent") depths[id] = Math.max(0, (depths[id] ?? 0) - 1);
  return { order, unused, depths };
}

/** Drag and drop: put `id` just before `beforeId` (or at the end) of the order. */
export function placeCard(state: Arrangement, id: string, beforeId: string | null): Arrangement {
  if (id === beforeId) return state;
  const order = state.order.filter((x) => x !== id), unused = state.unused.filter((x) => x !== id);
  const at = beforeId === null ? order.length : order.indexOf(beforeId);
  order.splice(at < 0 ? order.length : at, 0, id);
  return { ...state, order, unused };
}
