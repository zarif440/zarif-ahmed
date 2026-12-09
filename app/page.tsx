import Link from "next/link";
import { cookies } from "next/headers";
import GuestHome from "./guest-home";
import { createClient } from "@/lib/supabase/server";
import { createEntry, deleteEntry, signOut } from "./actions";
import MemoryUploader from "./memory-uploader";
import PhotoGallery from "./photo-gallery";
import HomeVideoPlayer from "./moaana/home-video-player";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const cookieStore = await cookies();
    const guestToken = cookieStore.get("univarc_guest")?.value;
    if (!guestToken) return null;

    try {
      const guestResponse = await fetch(
        process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/guest-access",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          },
          body: JSON.stringify({ action: "content", token: guestToken }),
          cache: "no-store",
        }
      );
      const guestData = await guestResponse.json();
      if (!guestResponse.ok || !guestData.ok) {
        return (
          <main className="future-dashboard" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
            <section className="future-empty">
              <span>✧</span>
              <h2>Guest preview unavailable</h2>
              <p>This guest session may have expired. Return to Login and redeem a new guest code.</p>
            </section>
          </main>
        );
      }
      return <GuestHome memories={guestData.memories || []} />;
    } catch {
      return (
        <main className="future-dashboard" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <section className="future-empty">
            <span>✧</span>
            <h2>Guest preview unavailable</h2>
            <p>Please return to Login and redeem a new guest code.</p>
          </section>
        </main>
      );
    }
  }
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
        <div className="future-player-top"><HomeVideoPlayer userId={user.id}/></div>
        <div className="future-stats"><article><span>MEMORIES STORED</span><strong>{String(memories.length).padStart(2,"0")}</strong><small>Moments in your archive</small></article><article><span>TIME CAPSULE</span><strong>02</strong><small>Space to write to the future</small></article><article><span>VIDEO LIBRARY</span><strong>▶</strong><small>Your saved clips</small></article><article><span>YOUR STATUS</span><strong className="future-online">ONLINE</strong><small>Private universe active</small></article></div>
        <div className="future-section-head"><div><span className="future-kicker">EXPLORE YOUR WORLD</span><h2>Choose your next space.</h2></div><span className="future-index">01 — 04 / SPACES</span></div>
        <div className="future-spaces"><Link href="/moaana" className="future-space future-videos"><div className="future-space-art"><span>▶</span><i/><b/></div><div className="future-space-copy"><small>SPACE 02 · VIDEOS</small><h3>Your Video Library</h3><p>Save your clips and watch a new one each visit.</p><strong>OPEN VIDEOS <span>↗</span></strong></div></Link><Link href="/next" className="future-space future-world"><div className="future-space-art"><span>✧</span><i/><b/></div><div className="future-space-copy"><small>SPACE 03 · 3D WORLD</small><h3>Personal World</h3><p>Place your memories in a floating 3D frame.</p><strong>OPEN WORLD <span>↗</span></strong></div></Link><Link href="/capsule" className="future-space future-capsule"><div className="future-space-art"><span>◈</span><i/><b/></div><div className="future-space-copy"><small>SPACE 04 · TIME</small><h3>Digital Time Capsule</h3><p>Leave a message for the future version of you.</p><strong>OPEN SPACE <span>↗</span></strong></div></Link></div>
        <section className="zarif-profile-panel"><div className="future-section-head"><div><span className="future-kicker">PERSONAL DETAILS</span><h2>About me.</h2></div><span className="future-mini-icon">✧</span></div>
          <form action={createEntry} className="zarif-profile-form"><input type="hidden" name="kind" value="profile"/><input type="hidden" name="title" value="My personal information"/><p>Your details stay private in your account. Fill in or update them anytime.</p>
            <label>Current class / grade<input name="class_name" defaultValue={profile.class_name||""} placeholder="e.g. SSC Candidate / Class 10"/></label>
            <label>Birthday<input name="birthday" type="date" defaultValue={profile.birthday||""}/></label>
            <label>Birthplace<input name="birth_place" defaultValue={profile.birth_place||""} placeholder="City / District / Country"/></label>
            <label>College completion year<input name="college_end" type="number" min="2026" max="2045" defaultValue={profile.college_end||""} placeholder="Year"/></label>
            <label>University completion year<input name="university_end" type="number" min="2026" max="2050" defaultValue={profile.university_end||""} placeholder="Year"/></label>
            <button name="profile_json" value="1">SAVE MY INFORMATION ↗</button>
          </form>
        </section>
        <div className="future-lower-grid"><section className="future-create" id="add-memory"><div className="future-section-head"><div><span className="future-kicker">CAPTURE A MOMENT</span><h2>Add to your archive.</h2></div><span className="future-mini-icon">＋</span></div><form action={createEntry} className="future-memory-form"><input type="hidden" name="kind" value="memory"/><input name="title" maxLength={140} placeholder="Give this memory a title…" required/><textarea name="body" rows={3} placeholder="Write a few words about this moment…"/><button>SAVE MEMORY <span>↗</span></button></form><MemoryUploader userId={user.id} photos={memories.filter(m=>m.media_path).map(m=>({id:m.id as string,title:m.title as string}))}/></section>
        <section className="future-recent"><div className="future-section-head"><div><span className="future-kicker">YOUR TIMELINE</span><h2>Recently remembered.</h2></div><span className="future-index">{memories.length} TOTAL</span></div>{memories.length===0?<div className="future-empty"><span>✧</span><p>Your timeline is waiting for its first moment.</p></div>:<div className="future-memory-list">{memories.slice(0,4).map(m=><article key={m.id}><span>{m.event_date||new Date(m.created_at).toLocaleDateString()}</span><div><h3>{m.title}</h3><p>{m.body||"A moment saved in your universe."}</p></div><form action={deleteEntry}><input type="hidden" name="id" value={m.id}/><button aria-label="Delete memory">×</button></form></article>)}</div>}{memories.length>0&&<PhotoGallery paths={memories.filter(m=>m.media_path).map(m=>({id:m.id as string,path:m.media_path as string,title:m.title}))}/>}</section></div>
        <footer className="future-footer">ZARIF PERSONAL UNIVERSE <span>✦</span> YOUR STORY KEEPS EVOLVING</footer>
      </section>
    </main>
  );
}