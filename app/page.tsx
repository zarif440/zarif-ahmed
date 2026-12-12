import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: memoryEntries } = await supabase
    .from("personal_entries")
    .select("id")
    .eq("user_id", user.id)
    .eq("kind", "memory")
    .limit(100);

  const memories = memoryEntries || [];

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
        <div className="future-stats">
          <article><span>MEMORIES STORED</span><strong>{String(memories.length).padStart(2, "0")}</strong><small>Moments in your archive</small></article>
          <article><span>TIME CAPSULE</span><strong>02</strong><small>Space to write to the future</small></article>
          <article><span>VIDEO LIBRARY</span><strong>▶</strong><small>Your saved clips</small></article>
          <article><span>YOUR STATUS</span><strong className="future-online">ONLINE</strong><small>Private universe active</small></article>
        </div>
      </section>
    </main>
  );
}
