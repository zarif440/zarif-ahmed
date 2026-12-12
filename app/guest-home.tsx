import Link from "next/link";
import type { GuestEntry, GuestPhoto, GuestVideo } from "@/lib/guest-server";
import GuestHomeVideo from "./guest-home-video";

export default function GuestHome({ entries, photos, videos }: { entries: GuestEntry[]; photos: GuestPhoto[]; videos: GuestVideo[] }) {
  return <main className="future-dashboard">
    <aside className="future-sidebar">
      <Link href="/" className="future-logo"><span>✦</span><div>ZARIF<small>PERSONAL UNIVERSE</small></div></Link>
      <div className="future-side-label">GUEST SPACE</div>
      <nav><Link className="future-active" href="/"><b>◫</b> Overview <small>01</small></Link><Link href="/moaana"><b>▶</b> Videos <small>02</small></Link><Link href="/next"><b>✧</b> 3D World <small>03</small></Link><Link href="/capsule"><b>◈</b> Time Capsule <small>04</small></Link></nav>
      <div className="future-side-bottom"><i/> GUEST SESSION <small>Shared view · add photos and videos only</small><Link href="/guest-exit">Exit guest view ↗</Link></div>
    </aside>
    <section className="future-main">
      <header className="future-topbar"><div><span className="future-live-dot"/> PERSONAL SYSTEM <span className="future-top-sep">/</span> GUEST VIEW</div><div className="future-top-actions"><div className="future-user"><span>G</span><div>GUEST ACCESS<small>VIEW + ADD MEDIA</small></div></div></div></header>
      <div className="future-player-top"><GuestHomeVideo videos={videos}/></div>
    </section>
  </main>;
}
