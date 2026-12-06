/**
 * Work that is not finished yet (decision 0016). The homepage shows this list at the bottom so visitors
 * know what the demo does not yet prove. `docs/open-items.md` gives the detail and the owner of each item.
 * Keep it honest: remove an item only when its check has been done and recorded.
 */
export type OpenItemTiming = "Next phase" | "Later";
export interface OpenItem { id: string; title: string; detail: string; timing: OpenItemTiming }

export const OPEN_ITEMS_AS_OF = "6 December 2026";

export const openItems: readonly OpenItem[] = [
  { id: "screen-reader", timing: "Next phase", title: "Full screen-reader test",
    detail: "A first check with a screen reader found no major problems. A full test of every page is still to do." },
  { id: "cloud-saving", timing: "Next phase", title: "Saving across devices",
    detail: "Your work is saved on this device only. Cloud saving is built but not yet tested on the hosted service: sign-in emails, privacy between two accounts, and deleting data." },
  { id: "learner-trial", timing: "Next phase", title: "Trial with beginner learners",
    detail: "Watch real beginners use the site, including the twelve Quick Practice scenes, to see whether they help." },
  { id: "performance", timing: "Next phase", title: "Speed on real devices",
    detail: "How long Python takes to start has been measured only on a development computer, not on typical laptops and networks." },
  { id: "legal-privacy", timing: "Later", title: "Legal and privacy review",
    detail: "The privacy notice is a draft. An Australian privacy and legal review must happen before any public launch." },
  { id: "public-release", timing: "Later", title: "Public V0.1 release",
    detail: "This site is a demo. The public release decision comes after the checks above." },
];
