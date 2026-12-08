"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const BUCKET = "zarif-videos";
const MAX_SIZE = 50 * 1024 * 1024;

type Clip = { path: string; name: string; url: string };

export default function VideoLibrary({ userId }: { userId: string }) {
  const [clip, setClip] = useState<Clip | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const supabase = useMemo(() => createClient(), []);
  const lastClipKey = "zarif-video-last-" + userId;

  useEffect(() => {
    let active = true;
    async function loadRandomClip() {
      setLoading(true);
      const { data, error } = await supabase.storage.from(BUCKET).list(userId, {
        limit: 100,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (!active) return;
      if (error) {
        setMessage("Could not load videos. Refresh the page and try again.");
        setLoading(false);
        return;
      }
      const videos = (data ?? []).filter((item) => item.name && /\.(mp4|webm|mov)$/i.test(item.name));
      if (!videos.length) {
        setClip(null);
        setLoading(false);
        return;
      }
      const previous = window.localStorage.getItem(lastClipKey);
      const choices = videos.length > 1 ? videos.filter((item) => item.name !== previous) : videos;
      const selected = choices[Math.floor(Math.random() * choices.length)];
      const path = userId + "/" + selected.name;
      const { data: signed, error: signError } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24);
      if (!active) return;
      if (signError || !signed?.signedUrl) {
        setMessage("Could not create the video link. Please try again.");
      } else {
        window.localStorage.setItem(lastClipKey, selected.name);
        setClip({ path, name: selected.name, url: signed.signedUrl });
      }
      setLoading(false);
    }
    void loadRandomClip();
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    const player = videoRef.current;
    if (!player || !clip) return;
    player.muted = false;
    const attempt = player.play();
    if (attempt) {
      attempt.then(() => setMessage("")).catch(() => {
        setMessage("Press Play to hear audio. Some browsers block autoplay with sound.");
      });
    }
  }, [clip]);

  async function addVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const extensionOk = /\.(mp4|webm|mov)$/i.test(file.name);
    const mimeOk = ["video/mp4", "video/webm", "video/quicktime"].includes(file.type);
    if (!extensionOk || (file.type && !mimeOk)) {
      setMessage("Only MP4, WebM, or MOV videos are supported.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setMessage("Please keep videos under 50 MB.");
      return;
    }

    setUploading(true);
    setMessage("Uploading video…");
    const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-90) || "video.mp4";
    const path = userId + "/" + Date.now() + "-" + safeName;
    const contentType = file.type || (safeName.toLowerCase().endsWith(".webm") ? "video/webm" : safeName.toLowerCase().endsWith(".mov") ? "video/quicktime" : "video/mp4");
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType,
      cacheControl: "3600",
      upsert: false,
    });
    if (uploadError) {
      setUploading(false);
      setMessage("Upload failed: " + uploadError.message);
      return;
    }
    const { data: signed, error: signError } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24);
    setUploading(false);
    if (signError || !signed?.signedUrl) {
      setMessage("Video uploaded, but its playback link could not be created. Refresh the page.");
      return;
    }
    window.localStorage.setItem(lastClipKey, path.slice(userId.length + 1));
    setClip({ path, name: safeName, url: signed.signedUrl });
    setMessage("Video added.");
  }

  return (
    <main className="video-library-page">
      <header className="video-library-top">
        <a href="/" className="video-library-brand"><span>✦</span> ZARIF / PERSONAL UNIVERSE</a>
        <a className="video-library-back" href="/">← BACK / HOME</a>
      </header>

      <section className="video-library-content">
        <div className="video-library-heading">
          <div className="video-library-eyebrow">YOUR PRIVATE COLLECTION</div>
          <h1>A new <em>video.</em></h1>
          
        </div>

        <section className="video-library-panel">
          <div className="video-library-panel-head">
            <div><span className="video-library-eyebrow">NOW PLAYING</span><h2>Your video</h2></div>
            <span className="video-library-live">✦ PRIVATE</span>
          </div>
          <div className="video-library-player">
            {loading ? (
              <div className="video-library-empty"><span>◌</span><strong>Loading video…</strong></div>
            ) : clip ? (
              <video
                key={clip.path}
                ref={videoRef}
                src={clip.url}
                controls
                autoPlay
                playsInline
                preload="auto"
                controlsList="nodownload"
                onError={() => setMessage("এই ভিডিওটি চালানো যাচ্ছে না। MP4 বা WebM ফরম্যাট ব্যবহার করো।")}
              />
            ) : (
              <div className="video-library-empty"><span>▶</span><strong>No videos added yet</strong><small>Select Add Video to upload your first clip.</small></div>
            )}
          </div>
          {message && <p className="video-library-message" role="status">{message}</p>}
          <div className="video-library-actions">
            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
              onChange={addVideo}
              hidden
            />
            <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}>
              {uploading ? "UPLOADING…" : "＋  ADD VIDEO"}
            </button>
            <small>MP4 · WEBM · MOV · MAX 50 MB</small>
          </div>
        </section>
        <footer className="video-library-footer"><a href="/">← BACK TO HOME</a><span>YOUR VIDEOS · YOUR SPACE</span></footer>
      </section>
    </main>
  );
}
