import Link from "next/link";

type GuestMemory = {
  id: string;
  title: string;
  body: string | null;
  event_date: string | null;
  created_at: string;
};

export default function GuestHome({ memories }: { memories: GuestMemory[] }) {
  return (
    <main className="future-dashboard">
      <aside className="future-sidebar">
        <Link href="/" className="future-logo">
          <span>✦</span><div>ZARIF<small>PERSONAL UNIVERSE</small></div>
        </Link>
        <div className="future-side-label">GUEST SPACE</div>
        <nav>
          <Link className="future-active" href="/"><b>◫</b> Overview <small>01</small></Link>
        </nav>
        <div className="future-side-bottom">
          <i /> GUEST SESSION
          <small>Read-only access · expires automatically</small>
        </div>
      </aside>

      <section className="future-main">
        <header className="future-topbar">
          <div><span className="future-live-dot" /> PERSONAL SYSTEM <span className="future-top-sep">/</span> GUEST VIEW</div>
          <div className="future-top-actions">
            <div className="future-user"><span>G</span><div>GUEST ACCESS<small>READ ONLY</small></div></div>
          </div>
        </header>

        <section className="future-section-head" style={{ marginTop: 34 }}>
          <div>
            <span className="future-kicker">WELCOME · GUEST PREVIEW</span>
            <h2>Welcome to Zarif’s personal universe.</h2>
            <p style={{ color: "var(--muted)", maxWidth: 620, lineHeight: 1.7 }}>
              You are viewing a read-only preview. Account settings, uploads, edits, and private profile details are not available in guest mode.
            </p>
          </div>
          <span className="future-index">GUEST / 01</span>
        </section>

        <div className="future-stats" style={{ marginTop: 28 }}>
          <article><span>SHARED MEMORIES</span><strong>{String(memories.length).padStart(2, "0")}</strong><small>Visible in this guest preview</small></article>
          <article><span>ACCESS TYPE</span><strong style={{ fontSize: 22 }}>READ ONLY</strong><small>No changes can be made</small></article>
          <article><span>SESSION</span><strong style={{ fontSize: 22 }}>ACTIVE</strong><small>Temporary guest access</small></article>
          <article><span>OWNER</span><strong style={{ fontSize: 22 }}>ZARIF</strong><small>Personal universe</small></article>
        </div>

        <section className="future-recent" style={{ marginTop: 46 }}>
          <div className="future-section-head">
            <div><span className="future-kicker">SHARED ARCHIVE</span><h2>Recently remembered.</h2></div>
            <span className="future-index">{memories.length} SHARED</span>
          </div>

          {memories.length === 0 ? (
            <div className="future-empty"><span>✧</span><p>No memories have been shared in this preview.</p></div>
          ) : (
            <div className="future-memory-list">
              {memories.map((memory) => (
                <article key={memory.id}>
                  <span>{memory.event_date || new Date(memory.created_at).toLocaleDateString()}</span>
                  <div><h3>{memory.title}</h3><p>{memory.body || "A moment saved in the archive."}</p></div>
                  <span aria-label="Read only">VIEW</span>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="future-footer">ZARIF PERSONAL UNIVERSE <span>✦</span> GUEST PREVIEW · READ ONLY</footer>
      </section>
    </main>
  );
}
