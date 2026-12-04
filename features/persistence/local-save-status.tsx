import type { LocalSaveStatus } from "../../lib/contracts/local-attempt";
import { cloudConfig } from "../../lib/persistence/cloud/config";
export function LocalSaveFeedback({ value }: { value: LocalSaveStatus }) {
  const cloud = !!cloudConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  return <section className="local-save" aria-label="Local progress" tabIndex={0} data-testid="local-save" data-state={value.state}>
    <p role="status" aria-live="polite" aria-atomic="true">{value.message}</p>
    <details><summary aria-label="About saving">ⓘ</summary><p className="note">{cloud?"Local draft on this browser. See the cloud status at the bottom of the page.":"Saved on this browser only. There is no cloud backup."}</p><p className="note">Wait for “Saved locally” before closing. A sudden browser shutdown may lose pending changes.</p><p className="note">Reload restores your code and help history. Run again to check your program. Editor Undo starts fresh after reload.</p></details>
  </section>;
}
