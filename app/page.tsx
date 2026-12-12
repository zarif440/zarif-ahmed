import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createEntry, deleteEntry, signOut } from "./actions";
import MemoryUploader from "./memory-uploader";
import PhotoGallery from "./photo-gallery";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("personal_entries").select("*").eq("user_id", user.id).eq("kind", "memory").order("created_at", { ascending: false }).limit(100);
  const { data: profileEntry } = await supabase.from("personal_entries").select("body").eq("user_id", user.id).eq("kind", "profile").order("created_at", {ascending:false}).limit(1).maybeSingle();
  let profile: Record<string,string> = {};
  try { profile = profileEntry?.body ? JSON.parse(profileEntry.body) : {}; } catch {}
  const memories = data || [];
  return (
    <main className="future-dashboard">
      <aside className="future-sidebar">
        <Link href="/" className="future-logo"><span>✦</span><div>ZARIF<small>PERSONAL UNIVERSE</small></div></Link>
        <div className="future-side-label">YOUR SPACE</div>
        <nav><Link className="future-active" href="/"><b>◫</b> Overview <small>01</small></Link><Link href="/moaana"><b>▶</b> Videos <small>02</small></Link><Link href="/next"><b>✧</b> 3D World <small>03</small></Link><Link href="/capsule"><b>◈</b> Time Capsule <small>04</small></Link></nav>
        <div className="future-side-bottom"><i /> PRIVATE SESSION <small>Only you can access this universe</small><form action={signOut}><button>Sign out ↗</button></form></div>
      </aside>
      <section className="future-main">
        <header className="future-topbar"><div><span className="future-live-dot" /> PERSONAL SYSTEM <span className="future-top-sep">/</span> OVERVIEW</div><div className="future-top-actions"><div className="future-user"><span>ZA</span><div>YOUR UNIVERSE<small>MEMBER SPACE</small></div></div><form action={signOut}><button className="future-top-logout">LOG OUT ↗</button></form></div></header>
        <div className="future-player-top"><div id="persistent-home-video-slot" className="home-video-feature" aria-hidden="true" /></div>
      </section>
    </main>
  );
}
