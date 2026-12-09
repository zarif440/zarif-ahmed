"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { deletePhoto } from "../actions";

type Photo = { id: string; path: string; title: string };
type ReadyPhoto = Photo & { url: string };

export default function NextWorld({ photos, userId }: { photos: Photo[]; userId: string }) {
  const [items, setItems] = useState<ReadyPhoto[]>([]);
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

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

  function choose(index: number) {
    if (index !== active) {
      setZoomed(false);
      setActive(index);
      setMenuOpen(false);
    }
  }

  async function removeActivePhoto() {
    const selected = items[active];
    if (!selected || deleting) return;
    setDeleting(true);
    setUploadMessage("");
    const formData = new FormData();
    formData.set("id", selected.id);
    try {
      await deletePhoto(formData);
      setItems((current) => current.filter((photo) => photo.id !== selected.id));
      setActive(0);
      setZoomed(false);
      setMenuOpen(false);
      setUploadMessage("Selected photo deleted.");
    } catch {
      setUploadMessage("Could not delete this photo. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  async function addPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setUploadMessage("Choose JPG, PNG, WEBP or GIF up to 10 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    setUploadMessage("");
    const supabase = createClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "");
    const path = userId + "/" + crypto.randomUUID() + "-" + safeName;
    const { error: uploadError } = await supabase.storage.from("zarif-memories").upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

    if (uploadError) {
      setUploadMessage("Photo could not be uploaded. Please try again.");
      setUploading(false);
      event.target.value = "";
      return;
    }

    const title = file.name.replace(/\.[^.]+$/, "").slice(0, 130) || "Photo memory";
    const { data: inserted, error: saveError } = await supabase.from("personal_entries").insert({
      user_id: userId,
      kind: "memory",
      title,
      body: "A photo saved in my private memory archive.",
      media_path: path,
    }).select("id").single();

    if (saveError || !inserted?.id) {
      await supabase.storage.from("zarif-memories").remove([path]);
      setUploadMessage("Photo uploaded but could not be saved to the gallery.");
    } else {
      const { data } = await supabase.storage.from("zarif-memories").createSignedUrl(path, 3600);
      if (data?.signedUrl) {
        setItems((current) => [{ id: inserted.id, path, title, url: data.signedUrl! }, ...current]);
        setActive(0);
        setZoomed(false);
        setUploadMessage("");
      } else {
        setUploadMessage("Photo saved. Refresh the page to view it.");
      }
    }
    setUploading(false);
    event.target.value = "";
  }

  const selectedPhoto = items[active];

  return (
    <main className="photo-world-page">
      <header className="photo-world-topbar">
        <Link href="/moaana" className="photo-world-nav">← BACK</Link>
        <span className="photo-world-brand">PHOTO GALLERY</span>
        <Link href="/capsule" className="photo-world-nav">NEXT →</Link>
      </header>

      <div className="photo-world-actions">
        <div className="photo-world-menu-wrap">
          <button
            type="button"
            className="photo-world-dots"
            aria-label="Photo options"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
            disabled={!selectedPhoto}
          >⋮</button>
          {menuOpen && selectedPhoto && (
            <div className="photo-world-menu">
              <span>SELECTED PHOTO</span>
              <strong title={selectedPhoto.title}>{selectedPhoto.title}</strong>
              <button type="button" onClick={removeActivePhoto} disabled={deleting}>
                {deleting ? "DELETING…" : "DELETE THIS PHOTO"}
              </button>
            </div>
          )}
        </div>
        <button type="button" className="photo-world-add" onClick={() => fileInput.current?.click()} disabled={uploading}>
          {uploading ? "ADDING…" : "+ ADD PICTURE"}
        </button>
      </div>

      <input
        ref={fileInput}
        className="photo-world-file"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={addPhoto}
        disabled={uploading}
        aria-label="Add a picture"
      />
      {uploadMessage && <p className="photo-world-upload-note" role="status">{uploadMessage}</p>}

      <section className="photo-world-stage" aria-label="3D photo gallery">
        {items.length ? items.map((photo, index) => {
          const offset = (index - active + items.length) % items.length;
          const slot = offset === 0 ? "photo-center" : "photo-slot photo-slot-" + ((offset - 1) % 10);
          return (
            <button
              type="button"
              key={photo.id}
              className={"photo-world-frame " + slot + (zoomed && offset === 0 ? " photo-world-zoomed" : "")}
              onClick={() => choose(index)}
              onDoubleClick={(event) => {
                event.stopPropagation();
                if (index === active) setZoomed(value => !value);
                else choose(index);
              }}
              aria-label={"Show " + photo.title + " in the center"}
            >
              <img src={photo.url} alt={photo.title} draggable={false} />
              <span>{photo.title}</span>
            </button>
          );
        }) : (
          <div className="photo-world-empty">
            <span>＋</span>
            <p>No pictures yet</p>
            <button type="button" onClick={() => fileInput.current?.click()}>ADD PICTURE</button>
          </div>
        )}
      </section>
    </main>
  );
}
