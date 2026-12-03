import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { StoreProvider } from "@/components/store-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Udyam — work that matters",
  description: "A workspace for real briefs, thoughtful delivery, and reviewed student work.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><StoreProvider><AppShell>{children}</AppShell></StoreProvider></body></html>;
}
