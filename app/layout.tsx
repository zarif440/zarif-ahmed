import type { Metadata } from "next";
import "./globals.css";
import Starfield from "./starfield";
import PersistentVideoHost from "./persistent-video-host";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "ZARIFAHMED", description: "ZARIFAHMED — personal website.", robots: { index: false, follow: false } };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return <html lang="en"><body><Starfield /><PersistentVideoHost userId={user?.id ?? null} />{children}</body></html>;
}
