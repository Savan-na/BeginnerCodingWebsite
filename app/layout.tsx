import type { Metadata } from "next";
import "./globals.css";
import { CloudAccount } from "../features/persistence/cloud-account";
export const metadata: Metadata = { title: "Python workspace · Infrastructure preview", description: "Practise Python through connected reasoning and real execution." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<CloudAccount /></body></html>;
}
