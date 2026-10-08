import {it,expect,vi} from "vitest";
import {abortAtDeadline} from "../../lib/persistence/idb-deadline";
it("an active transaction is actually aborted by the deadline",()=>{const abort=vi.fn();abortAtDeadline({abort} as unknown as IDBTransaction);expect(abort).toHaveBeenCalledOnce();});
it("a natively committed transaction cannot throw from the deadline timer",()=>{const abort=vi.fn(()=>{throw new DOMException("Transaction has finished","InvalidStateError");});expect(()=>abortAtDeadline({abort} as unknown as IDBTransaction)).not.toThrow();expect(abort).toHaveBeenCalledOnce();});
it("unrelated abort errors remain observable rather than being swallowed",()=>{const abort=()=>{throw Error("Unexpected failure");};expect(()=>abortAtDeadline({abort} as unknown as IDBTransaction)).toThrow("Unexpected failure");});
