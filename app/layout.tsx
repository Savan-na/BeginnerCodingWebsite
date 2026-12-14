import type { Metadata } from "next";
import "./globals.css";
import "./workspace.css";
import "./practice.css";
import "./workspace-layouts.css";
import "./session.css";
import "./home.css";
import { CloudAccount } from "../features/persistence/cloud-account";
export const metadata: Metadata = { title: "Beginner Python · Think in steps", description: "Short Python practice through connected reasoning and real execution." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<CloudAccount /></body></html>;
}
