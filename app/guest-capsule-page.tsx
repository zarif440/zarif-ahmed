import Link from "next/link";
import type { GuestEntry, GuestPhoto } from "@/lib/guest-server";
function displayDate(value: string | null) {
  if (!value) return "AVAILABLE ANYTIME";
  return new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}
export default function GuestCapsulePage({ entries, photos }: { entries: GuestEntry[]; photos: GuestPhoto[] }) {
  const now=Date.now();
  const opened=entries.filter(entry=>!entry.open_at||new Date(entry.open_at).getTime()<=now);
  const sealed=entries.filter(entry=>entry.open_at&&new Date(entry.open_at).getTime()>now).sort((a,b)=>new Date(a.open_at!).getTime()-new Date(b.open_at!).getTime());
  return <main className="capsule-home capsule-v2">
    <header className="archive-top capsule-top-v2"><Link href="/" className="capsule-back-v2">← HOME</Link><div className="capsule-top-label"><span/> SHARED TIME CAPSULE</div><span className="archive-signout">GUEST VIEW</span></header>
    <section className="capsule-hero capsule-hero-v2"><div className="capsule-v2-kicker">04 / PERSONAL UNIVERSE</div><h1>Time, <em>preserved.</em></h1><p>Explore the saved messages and moments shared in this guest session.</p><div className="capsule-v2-counts"><div><strong>{String(entries.length).padStart(2,"0")}</strong><span>TOTAL CAPSULES</span></div><div><strong>{String(opened.length).padStart(2,"0")}</strong><span>READY TO OPEN</span></div><div><strong>{String(sealed.length).padStart(2,"0")}</strong><span>SEALED FOR LATER</span></div></div></section>
    <nav className="universe-nav capsule-nav-v2"><Link href="/">01 · OVERVIEW</Link><Link href="/moaana">02 · VIDEOS ↗</Link><Link href="/next">03 · 3D WORLD ↗</Link><Link className="nav-current" href="/capsule">04 · TIME CAPSULE</Link></nav>
    <section className="capsule-collection capsule-collection-v2"><div className="capsule-list-heading"><div><span className="capsule-v2-kicker">SHARED ARCHIVE</span><h2>Moments across time.</h2></div><span className="capsule-total-label">{entries.length} SHARED</span></div>
    <div className="capsule-v2-columns">{[opened,sealed].map((group,index)=><section className="capsule-v2-list" key={index}><div className="capsule-v2-list-title"><span className={"capsule-status-mark "+(index?"is-locked":"is-open")}/><div><h3>{index?"Sealed for later":"Ready to open"}</h3><small>{index?"Waiting for their opening date":"Available to read right now"}</small></div><b>{group.length}</b></div>
    {group.length?group.map(entry=><article className={"capsule-v2-card"+(index?" is-sealed":"")} key={entry.id}><div className="capsule-v2-card-top"><span>{index?"◈ SEALED":"✧ OPEN CAPSULE"}</span><time>{index?"OPENS ":""}{displayDate(entry.open_at)}</time></div><h4>{entry.title}</h4><p>{entry.body||"A moment saved for the future."}</p>{entry.media_path&&<span className="capsule-photo-tag">▧ PHOTO ATTACHED</span>}</article>):<div className="capsule-v2-empty"><span>✧</span><p>{index?"Nothing sealed for a future date.":"No capsules are ready yet."}</p></div>}</section>)}</div></section>
    {photos.length>0&&<div className="capsule-photos-v2"><div className="capsule-v2-kicker">VISUAL MOMENTS</div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:14,marginTop:16}}>{photos.map(photo=><figure key={photo.id} style={{margin:0}}><img src={photo.url} alt={photo.title} style={{width:"100%",height:180,objectFit:"cover",borderRadius:12}}/><figcaption style={{marginTop:6,fontSize:12}}>{photo.title}</figcaption></figure>)}</div></div>}
    <footer className="archive-footer capsule-footer-v2">SHARED TIME CAPSULE <span>✦</span> GUEST VIEW · ADD-ONLY MEDIA</footer>
  </main>;
}
