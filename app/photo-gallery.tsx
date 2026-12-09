"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Photo = { id: string; path: string; title: string };
type PhotoUrl = { id: string; url: string; title: string };

export default function PhotoGallery({ paths, enableZoom = false }: { paths: Photo[]; enableZoom?: boolean }) {
  const [urls, setUrls] = useState<PhotoUrl[]>([]);
  const [zoomedPhoto, setZoomedPhoto] = useState<PhotoUrl | null>(null);
  const lastTap = useRef<{ id: string; time: number } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const supabase = createClient();
      const items = await Promise.all(paths.map(async (photo) => {
        const { data } = await supabase.storage.from("zarif-memories").createSignedUrl(photo.path, 3600);
        return data?.signedUrl ? { id: photo.id, url: data.signedUrl, title: photo.title } : null;
      }));
      if (active) setUrls(items.filter((item): item is PhotoUrl => !!item));
    })();
    return () => { active = false; };
  }, [paths]);

  if (!paths.length) return null;

  function handleTouchEnd(photo: PhotoUrl) {
    const now = Date.now();
    const previous = lastTap.current;
    if (previous && previous.id === photo.id && now - previous.time < 380) {
      setZoomedPhoto(photo);
      lastTap.current = null;
    } else {
      lastTap.current = { id: photo.id, time: now };
    }
  }

  return (
    <section className="archive-section">
      <div className="section-heading">
        <div><div className="eyebrow">PRIVATE PHOTO COLLECTION</div><h2>Photo memories</h2></div>
        <span className="section-number">VISUAL ARCHIVE</span>
      </div>
      <div className="photo-grid">
        {urls.map((photo) => (
          <figure key={photo.id}>
            {enableZoom ? (
              <button
                type="button"
                className="photo-grid-zoom-button"
                aria-label={"Double tap to enlarge " + photo.title}
                onDoubleClick={() => setZoomedPhoto(photo)}
                onTouchEnd={() => handleTouchEnd(photo)}
              >
                <img src={photo.url} alt={photo.title} draggable={false} />
                <span className="photo-grid-zoom-hint">DOUBLE-TAP TO ZOOM</span>
              </button>
            ) : <img src={photo.url} alt={photo.title} />}
            <figcaption>{photo.title}</figcaption>
          </figure>
        ))}
      </div>
      {enableZoom && zoomedPhoto && (
        <div className="photo-lightbox" role="dialog" aria-modal="true" aria-label={zoomedPhoto.title} onClick={() => setZoomedPhoto(null)}>
          <button type="button" className="photo-lightbox-close" onClick={() => setZoomedPhoto(null)} aria-label="Close enlarged photo">×</button>
          <div className="photo-lightbox-content" onClick={(event) => event.stopPropagation()}>
            <img src={zoomedPhoto.url} alt={zoomedPhoto.title} />
            <p>{zoomedPhoto.title}</p>
          </div>
        </div>
      )}
    </section>
  );
}
