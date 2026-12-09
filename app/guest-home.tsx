import Link from "next/link";
import type { GuestEntry, GuestPhoto, GuestVideo } from "@/lib/guest-server";

function profileData(entry?: GuestEntry) {
  try { return entry?.body ? JSON.parse(entry.body) as Record<string,string> : {}; } catch { return {}; }
}
const kindLabels: Record<string,string> = { story:"Stories", journal:"Journal", goal:"Goals", project:"Projects" };

export default function GuestHome({ entries, photos, videos }: { entries: GuestEntry[]; photos: GuestPhoto[]; videos: GuestVideo[] }) {
  const memories=entries.filter(e=>e.kind==="memory");
  const capsules=entries.filter(e=>e.kind==="capsule");
  const profile=profileData(entries.find(e=>e.kind==="profile"));
  const extras=entries.filter(e=>["story","journal","goal","project"].includes(e.kind));
  return <main className="future-dashboard">
    <aside className="future-sidebar">
      <Link href="/" className="future-logo"><span>✦</span><div>ZARIF<small>PERSONAL UNIVERSE</small></div></Link>
      <div className="future-side-label">GUEST SPACE</div>
      <nav><Link className="future-active" href="/"><b>◫</b> Overview <small>01</small></Link><Link href="/moaana"><b>▶</b> Videos <small>02</small></Link><Link href="/next"><b>✧</b> 3D World <small>03</small></Link><Link href="/capsule"><b>◈</b> Time Capsule <small>04</small></Link></nav>
      <div className="future-side-bottom"><i/> GUEST SESSION <small>Shared view · add photos and videos only</small><Link href="/guest-exit">Exit guest view ↗</Link></div>
    </aside>
    <section className="future-main">
      <header className="future-topbar"><div><span className="future-live-dot"/> PERSONAL SYSTEM <span className="future-top-sep">/</span> GUEST VIEW</div><div className="future-top-actions"><div className="future-user"><span>G</span><div>GUEST ACCESS<small>VIEW + ADD MEDIA</small></div></div></div></header>
      <div className="future-player-top">{videos.length?<video src={videos[0].url} autoPlay playsInline controls preload="metadata" style={{width:"100%",maxHeight:360,objectFit:"cover",borderRadius:16}}/>:<div className="home-video-empty">No videos added yet. Open Videos to add one.</div>}</div>
      <div className="future-stats">
        <article><span>MEMORIES STORED</span><strong>{String(memories.length).padStart(2,"0")}</strong><small>Moments in the archive</small></article>
        <article><span>TIME CAPSULE</span><strong>{String(capsules.length).padStart(2,"0")}</strong><small>Saved for the future</small></article>
        <article><span>VIDEO LIBRARY</span><strong>{String(videos.length).padStart(2,"0")}</strong><small>Shared clips</small></article>
        <article><span>PHOTO GALLERY</span><strong>{String(photos.length).padStart(2,"0")}</strong><small>Shared photos</small></article>
      </div>
      <div className="future-section-head"><div><span className="future-kicker">EXPLORE THE UNIVERSE</span><h2>Choose your next space.</h2></div><span className="future-index">01 — 04 / SPACES</span></div>
      <div className="future-spaces">
        <Link href="/moaana" className="future-space future-videos"><div className="future-space-art"><span>▶</span><i/><b/></div><div className="future-space-copy"><small>SPACE 02 · VIDEOS</small><h3>Your Video Library</h3><p>Watch shared clips or add a new video.</p><strong>OPEN VIDEOS <span>↗</span></strong></div></Link>
        <Link href="/next" className="future-space future-world"><div className="future-space-art"><span>✧</span><i/><b/></div><div className="future-space-copy"><small>SPACE 03 · 3D WORLD</small><h3>Personal World</h3><p>Explore the photo gallery and add pictures.</p><strong>OPEN WORLD <span>↗</span></strong></div></Link>
        <Link href="/capsule" className="future-space future-capsule"><div className="future-space-art"><span>◈</span><i/><b/></div><div className="future-space-copy"><small>SPACE 04 · TIME</small><h3>Digital Time Capsule</h3><p>Read the saved messages for the future.</p><strong>OPEN SPACE <span>↗</span></strong></div></Link>
      </div>
      <section className="zarif-profile-panel">
        <div className="future-section-head"><div><span className="future-kicker">PERSONAL DETAILS</span><h2>About me.</h2></div><span className="future-mini-icon">✧</span></div>
        <div className="guest-profile-grid">
          {[["Current class / grade",profile.class_name],["Birthday",profile.birthday],["Birthplace",profile.birth_place],["College completion year",profile.college_end],["University completion year",profile.university_end]].filter(x=>x[1]).map(([label,value])=><div key={String(label)}><small>{label}</small><strong>{value}</strong></div>)}
          {!Object.values(profile).some(Boolean)&&<p>No profile details have been added.</p>}
        </div>
      </section>
      <div className="future-lower-grid">
        <section className="future-recent"><div className="future-section-head"><div><span className="future-kicker">YOUR TIMELINE</span><h2>Recently remembered.</h2></div><span className="future-index">{memories.length} TOTAL</span></div>
          {memories.length?<div className="future-memory-list">{memories.slice(0,8).map(m=><article key={m.id}><span>{m.event_date||new Date(m.created_at).toLocaleDateString()}</span><div><h3>{m.title}</h3><p>{m.body||"A moment saved in your universe."}</p></div></article>)}</div>:<div className="future-empty"><span>✧</span><p>No memories have been saved yet.</p></div>}
          {photos.length>0&&<div className="guest-photo-preview">{photos.slice(0,4).map(photo=><img key={photo.id} src={photo.url} alt={photo.title}/>)}</div>}
        </section>
        <section className="future-recent"><div className="future-section-head"><div><span className="future-kicker">MORE TO EXPLORE</span><h2>Saved collections.</h2></div><span className="future-index">{extras.length} ITEMS</span></div>
          {extras.length?<div className="future-memory-list">{extras.map(item=><article key={item.id}><span>{kindLabels[item.kind]||item.kind}</span><div><h3>{item.title}</h3><p>{item.body||"Saved in the personal universe."}</p></div></article>)}</div>:<div className="future-empty"><span>✧</span><p>No extra saved collections.</p></div>}
        </section>
      </div>
      <footer className="future-footer">ZARIF PERSONAL UNIVERSE <span>✦</span> GUEST VIEW · ADD PHOTOS / VIDEOS ONLY</footer>
    </section>
  </main>;
}
