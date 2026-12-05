import { redirect } from "next/navigation";

/** Start Quick Practice opens a new practice directly (decision 0011 §1); this older address follows it. */
export default function Page() {
  redirect("/session?new=1");
}
