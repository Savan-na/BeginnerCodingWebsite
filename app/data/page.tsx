import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Your data · Beginner Python" };

/** Decision 0006 D1: one place for export and deletion. The controls render in the shared footer below. */
export default function Page() {
  return <main className="learning-page data-page">
    <p className="eyebrow">Your data</p>
    <h1>What is saved, and how to remove it</h1>
    <p className="intro">Your learning work is saved in this browser so you can come back to it, and in the cloud only if cloud saving is available and turned on. You do not need an account. Below you can download a copy of everything saved, or delete it.</p>
    <ul className="intro">
      <li>Saved: your code, the help you used, and your session progress.</li>
      <li>Not saved: anything you type is not recorded keystroke by keystroke, and no raw execution traces are kept.</li>
    </ul>
    <p><Link href="/">Back to home</Link></p>
  </main>;
}
