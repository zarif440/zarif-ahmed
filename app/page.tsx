import Link from "next/link";
import { cookies } from "next/headers";
import { guestAction } from "@/lib/guest-server";
import { createClient } from "@/lib/supabase/server";
import { createEntry, deleteEntry, signOut } from "./actions";
import MemoryUploader from "./memory-uploader";
import PhotoGallery from "./photo-gallery";
import GuestHome from "./guest-home";

export default async function Home() {
  const guestToken = (await cookies()).get("univarc_guest")?.value;
  if (guestToken) {
    try {
      const [content, assets] = await Promise.all([guestAction(guestToken, "content"), guestAction(guestToken, "assets")]);
      return <GuestHome entries={content.entries || []} photos={assets.photos || []} videos={assets.videos || []} />;
    } catch {
      return <main className="future-dashboard" style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24}}><section className="future-empty"><span>✧</span><h2>Guest session temporarily unavailable</h2><p>Refresh this page to reconnect to the shared space.</p></section></main>;
    }
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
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
        <div className="future-stats"><article><span>MEMORIES STORED</span><strong>{String(memories.length).padStart(2,"0")}</strong><small>Moments in your archive</small></article><article><span>TIME CAPSULE</span><strong>02</strong><small>Space to write to the future</small></article><article><span>VIDEO LIBRARY</span><strong>▶</strong><small>Your saved clips</small></article><article><span>YOUR STATUS</span><strong className="future-online">ONLINE</strong><small>Private universe active</small></article></div>
        <div className="future-section-head"><div><span className="future-kicker">EXPLORE YOUR WORLD</span><h2>Choose your next space.</h2></div><span className="future-index">01 — 04 / SPACES</span></div>
      </section>
    </main>
  );
}
