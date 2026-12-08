"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
type Photo = { path: string; title: string };
type ReadyPhoto = Photo & { url: string };

export default function NextWorld({ photos }: { photos: Photo[] }) {
  const [items, setItems] = useState<ReadyPhoto[]>([]);
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    let alive = true;
    (async () => {
      const supabase = createClient();
      const signed = await Promise.all(photos.map(async (photo) => {
        const { data } = await supabase.storage.from("zarif-memories").createSignedUrl(photo.path, 3600);
        return data?.signedUrl ? { ...photo, url: data.signedUrl } : null;
      }));
      if (alive) setItems(signed.filter((p): p is ReadyPhoto => !!p));
    })();
    return () => { alive = false; };
  }, [photos]);
  function choose(index: number) { if (index !== active) { setZoomed(false); setActive(index); } }
  return <main className="next-chapter-page photo-world-page">
    <header className="photo-world-topbar">
      <Link href="/moaana" className="photo-world-nav">← BACK</Link>
      <span className="photo-world-brand">MEMORY GALLERY <i /> 3D SPACE</span>
      <Link href="/capsule" className="photo-world-nav">NEXT →</Link>
    </header>
    <Link href="/capsule#add-memory" className="photo-world-add">＋ ADD PICTURE</Link>
    <section className="photo-world-stage" aria-label="Interactive 3D photo gallery">
      <div className="photo-world-stars" />
      {items.length ? <>
        <div className="photo-world-orbit photo-world-orbit-a" />
        <div className="photo-world-orbit photo-world-orbit-b" />
        {items.map((photo, index) => {
          const offset = (index - active + items.length) % items.length;
          const slot = offset === 0 ? "photo-center" : "photo-slot photo-slot-" + ((offset - 1) % 8);
          return <button type="button" key={photo.path}
            className={"photo-world-frame " + slot + (zoomed && offset === 0 ? " photo-world-zoomed" : "")}
            onClick={() => choose(index)}
            onDoubleClick={(event) => { event.stopPropagation(); if (index === active) setZoomed(v => !v); else choose(index); }}
            aria-label={"Show " + photo.title + " in the center"}>
            <img src={photo.url} alt={photo.title} draggable={false} />
            <span>{photo.title}</span>
          </button>;
        })}
        <div className="photo-world-instruction">SELECT A FRAME · DOUBLE CLICK CENTER TO ZOOM</div>
      </> : <div className="photo-world-empty">
        <div className="photo-world-empty-icon">＋</div>
        <h1>Your memories, in 3D.</h1>
        <p>Add photos to your private collection. They will appear here as floating frames.</p>
        <Link href="/capsule#add-memory">ADD YOUR FIRST PICTURE ↗</Link>
      </div>}
    </section>
  </main>;
}
