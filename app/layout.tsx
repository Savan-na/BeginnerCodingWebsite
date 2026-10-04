import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Python workspace · Infrastructure preview", description: "Phase 1 browser editor, parser, and real Python worker proof." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><head><link rel="stylesheet" href="/vendor/monaco/editor.css" /></head><body>{children}</body></html>;
}
