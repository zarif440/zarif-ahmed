import type { Metadata } from "next";
import "./globals.css";
import Starfield from "./starfield";
import PersistentVideoHost from "./persistent-video-host";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "ZARIFAHMED", description: "ZARIFAHMED — personal website.", robots: { index: false, follow: false } };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let userId: string | null = null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  } catch {
    // Keep login rendering available during temporary auth outages.
  }
  return <html lang="en"><body><Starfield /><PersistentVideoHost userId={userId} />{children}</body></html>;
}
