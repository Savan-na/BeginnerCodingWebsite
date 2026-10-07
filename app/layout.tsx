import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Python workspace · Infrastructure preview", description: "Practise Python through connected reasoning and real execution." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
