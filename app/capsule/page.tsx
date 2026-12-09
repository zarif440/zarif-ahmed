import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut, deleteEntry } from "../actions";
import CapsuleComposer from "./capsule-composer";
import PhotoGallery from "../photo-gallery";

function displayDate(value: string | null) {
  if (!value) return "AVAILABLE ANYTIME";
  return new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default async function CapsulePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("personal_entries")
    .select("*")
    .eq("user_id", user.id)
    .eq("kind", "capsule")
    .order("created_at", { ascending: false })
    .limit(100);

  const entries = data || [];
  const now = Date.now();
  const opened = entries.filter((entry) => !entry.open_at || new Date(entry.open_at).getTime() <= now);
  const sealed = entries
    .filter((entry) => entry.open_at && new Date(entry.open_at).getTime() > now)
    .sort((a, b) => new Date(a.open_at!).getTime() - new Date(b.open_at!).getTime());

  return (
    <main className="capsule-home capsule-v2">
      <header className="archive-top capsule-top-v2">
        <Link href="/" className="capsule-back-v2">← HOME</Link>
        <div className="capsule-top-label"><span /> PRIVATE TIME CAPSULE</div>
        <form action={signOut}><button className="archive-signout">SIGN OUT ↗</button></form>
      </header>

      <section className="capsule-hero capsule-hero-v2">
        <div className="capsule-v2-kicker">04 / YOUR PERSONAL UNIVERSE</div>
        <h1>Time, <em>preserved.</em></h1>
        <p>Write a message, save a photo, and choose when your future self can open it.</p>
        <div className="capsule-v2-counts">
          <div><strong>{String(entries.length).padStart(2, "0")}</strong><span>TOTAL CAPSULES</span></div>
          <div><strong>{String(opened.length).padStart(2, "0")}</strong><span>READY TO OPEN</span></div>
          <div><strong>{String(sealed.length).padStart(2, "0")}</strong><span>SEALED FOR LATER</span></div>
        </div>
      </section>

      <nav className="universe-nav capsule-nav-v2">
        <Link href="/">01 · OVERVIEW</Link>
        <Link href="/moaana">02 · VIDEOS ↗</Link>
        <Link href="/next">03 · 3D WORLD ↗</Link>
        <Link className="nav-current" href="/capsule">04 · TIME CAPSULE</Link>
      </nav>

      <section className="capsule-create-v2">
        <CapsuleComposer userId={user.id} />
      </section>

      <section className="capsule-collection capsule-collection-v2">
        <div className="capsule-list-heading">
          <div><span className="capsule-v2-kicker">YOUR PERSONAL ARCHIVE</span><h2>Moments across time.</h2></div>
          <span className="capsule-total-label">{entries.length} SAVED</span>
        </div>

        <div className="capsule-v2-columns">
          <section className="capsule-v2-list">
            <div className="capsule-v2-list-title"><span className="capsule-status-mark is-open" /><div><h3>Ready to open</h3><small>Available to read right now</small></div><b>{opened.length}</b></div>
            {opened.length ? opened.map((entry) => (
              <article className="capsule-v2-card" key={entry.id}>
                <div className="capsule-v2-card-top"><span>✧ OPEN CAPSULE</span><time>{displayDate(entry.open_at)}</time></div>
                <h4>{entry.title}</h4>
                <p>{entry.body || "A moment saved for your future self."}</p>
                {entry.media_path && <span className="capsule-photo-tag">▧ PHOTO ATTACHED</span>}
                <form action={deleteEntry} className="capsule-delete-form"><input type="hidden" name="id" value={entry.id}/><button type="submit">DELETE CAPSULE ×</button></form>
              </article>
            )) : <div className="capsule-v2-empty"><span>✧</span><p>No capsules are ready yet.</p></div>}
          </section>

          <section className="capsule-v2-list">
            <div className="capsule-v2-list-title"><span className="capsule-status-mark is-locked" /><div><h3>Sealed for later</h3><small>Waiting for their opening date</small></div><b>{sealed.length}</b></div>
            {sealed.length ? sealed.map((entry) => (
              <article className="capsule-v2-card is-sealed" key={entry.id}>
                <div className="capsule-v2-card-top"><span>◈ SEALED</span><time>OPENS {displayDate(entry.open_at)}</time></div>
                <h4>{entry.title}</h4>
                <p>{entry.body || "A message is waiting here."}</p>
                {entry.media_path && <span className="capsule-photo-tag">▧ PHOTO ATTACHED</span>}
                <form action={deleteEntry} className="capsule-delete-form"><input type="hidden" name="id" value={entry.id}/><button type="submit">DELETE CAPSULE ×</button></form>
              </article>
            )) : <div className="capsule-v2-empty"><span>◈</span><p>Nothing sealed for a future date.</p></div>}
          </section>
        </div>

        {entries.some((entry) => entry.media_path) && (
          <div className="capsule-photos-v2">
            <div className="capsule-v2-kicker">VISUAL MOMENTS</div>
            <PhotoGallery paths={entries.filter((entry) => entry.media_path).map((entry) => ({ id: entry.id, path: entry.media_path as string, title: entry.title }))} />
          </div>
        )}
      </section>

      <footer className="archive-footer capsule-footer-v2">ZARIF'S PRIVATE TIME CAPSULE <span>✦</span> OPEN WHEN THE TIME IS RIGHT</footer>
    </main>
  );
}
