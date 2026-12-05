import type { Metadata } from "next";
import { SessionSurface } from "../../features/session/session-surface";
export const metadata: Metadata = { title: "Quick Practice · Beginner Python" };
export default function Page(){return <main className="learning-page practice-page quick-page"><SessionSurface/></main>;}
