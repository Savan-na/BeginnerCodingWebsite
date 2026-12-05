/**
 * Learner-adjustable workspace region sizes (decision 0006 refinement R3). Presentation only:
 * sizes never affect source, evidence or assessment. Pure so the limits are testable.
 *
 * - problem: width of the left Problem column
 * - plan: height of the "words to code" plan strip above the editor
 * - panel: height of the bottom Results / Step Through / Help panel
 * - brief: width of the practice path's left column (problem and Python rules)
 * - results: height of the practice path's results area under Run (decision 0008 §5)
 * Unset sizes use the CSS defaults (left column fixed default, right column split 1 : 2 : 1).
 */
export type PanelKind = "problem" | "plan" | "panel" | "brief" | "results";

export const panelLimits: Record<PanelKind, { min: number; max: number }> = {
  problem: { min: 240, max: 640 },
  plan: { min: 72, max: 560 },
  panel: { min: 110, max: 720 },
  brief: { min: 240, max: 720 },
  results: { min: 90, max: 720 },
};
/** The editor stays usable: resizing never squeezes it below these sizes. */
export const minimumEditor = { width: 420, height: 160 };
export const keyboardStep = 24;
export const layoutStorageKey = "beginner-coding-workspace-layout-v2";
export type PanelSizes = Partial<Record<PanelKind, number>>;

/** Clamp a requested size to its limits and to the room left for the editor (`available`). */
export function clampPanelSize(kind: PanelKind, requested: number, available = Infinity): number {
  const { min, max } = panelLimits[kind];
  const editor = kind === "problem" || kind === "brief" ? minimumEditor.width : minimumEditor.height;
  const room = Math.max(min, available - editor);
  const value = Number.isFinite(requested) ? requested : min;
  return Math.round(Math.min(max, room, Math.max(min, value)));
}

/** Read stored sizes defensively: anything malformed is dropped so the CSS default applies. */
export function readPanelSizes(raw: string | null): PanelSizes {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const sizes: PanelSizes = {};
    for (const kind of Object.keys(panelLimits) as PanelKind[]) {
      const entry = value?.[kind];
      if (typeof entry === "number" && Number.isFinite(entry)) sizes[kind] = clampPanelSize(kind, entry);
    }
    return sizes;
  } catch { return {}; }
}
