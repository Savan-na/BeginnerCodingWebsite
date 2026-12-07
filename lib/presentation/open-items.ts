/**
 * Work that is not finished yet (decision 0016). The homepage shows this list at the bottom so visitors
 * know what the public beta does not yet prove. `docs/open-items.md` gives the detail and the owner of each item.
 * Keep it honest: remove an item only when its check has been done and recorded.
 */
export type OpenItemTiming = "Next phase" | "Later";
export interface OpenItem { id: string; title: string; detail: string; timing: OpenItemTiming }

export const OPEN_ITEMS_AS_OF = "7 December 2026";

export const openItems: readonly OpenItem[] = [
  { id: "screen-reader", timing: "Next phase", title: "Full screen-reader test",
    detail: "A first check with a screen reader found no major problems. A full test of every page is still to do." },
  { id: "cloud-saving", timing: "Next phase", title: "Saving across devices",
    detail: "Guest cloud saving passed a deployed check. Rapid sign-ups can hit a provider limit and stay on this device; account recovery, two-account privacy, deletion and retention still need hosted checks." },
  { id: "learner-trial", timing: "Next phase", title: "Trial with beginner learners",
    detail: "Watch real beginners use the site, including the twelve Quick Practice scenes, to see whether they help." },
  { id: "performance", timing: "Next phase", title: "Speed on real devices",
    detail: "Automated deployed-browser timings are available. Speed on typical learners' devices and networks still needs measurement." },
  { id: "legal-privacy", timing: "Next phase", title: "Legal and privacy review",
    detail: "The privacy notice is still a draft. An Australian privacy and legal review is required before broad public promotion." },
  { id: "public-release", timing: "Later", title: "Full V0.1 release",
    detail: "This site is open for public testing and feedback. Full V0.1 sign-off comes after the remaining checks." },
];
