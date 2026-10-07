import type { LocalSaveStatus } from "../../lib/contracts/local-attempt";
import { cloudConfig } from "../../lib/persistence/cloud/config";
export function LocalSaveFeedback({ value }: { value: LocalSaveStatus }) {
  return <section className="local-save" aria-label="Local progress" tabIndex={0} data-testid="local-save" data-state={value.state}>
    <p role="status" aria-live="polite" aria-atomic="true">{value.message}</p>
    <details><summary>{cloudConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)?"Local draft on this browser · see cloud status below":"Saved on this browser · no cloud backup"}</summary><p className="note">Wait for “Saved locally” before closing. A sudden browser shutdown may lose pending changes.</p><p className="note">Reload restores source and help history. Run again to check your program. Editor Undo starts fresh after reload.</p></details>
  </section>;
}
