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
        setMessage("ভিডিও লোড করা যায়নি। আবার পেজে ঢুকে চেষ্টা করো।");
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
        setMessage("ভিডিওর লিংক তৈরি করা যায়নি। আবার চেষ্টা করো।");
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
        setMessage("শব্দসহ ভিডিও চালাতে Play চাপো। কিছু ব্রাউজার নিজে থেকে শব্দ চালাতে দেয় না।");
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
      setMessage("শুধু MP4, WebM অথবা MOV ভিডিও আপলোড করা যাবে।");
      return;
    }
    if (file.size > MAX_SIZE) {
      setMessage("ভিডিওর সাইজ ৫০ MB-এর মধ্যে রাখো।");
      return;
    }

    setUploading(true);
    setMessage("ভিডিও আপলোড হচ্ছে…");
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
      setMessage("আপলোড হয়নি: " + uploadError.message);
      return;
    }
    const { data: signed, error: signError } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24);
    setUploading(false);
    if (signError || !signed?.signedUrl) {
      setMessage("ভিডিও আপলোড হয়েছে, কিন্তু চালানোর লিংক তৈরি হয়নি। পেজটি আবার খোলো।");
      return;
    }
    window.localStorage.setItem(lastClipKey, path.slice(userId.length + 1));
    setClip({ path, name: safeName, url: signed.signedUrl });
    setMessage("নতুন ভিডিও যোগ হয়েছে।");
  }

  return (
    <main className="video-library-page">
      <header className="video-library-top">
        <a href="/" className="video-library-brand"><span>✦</span> ZARIF / PERSONAL UNIVERSE</a>
        <span>PAGE 03 <b>—</b> VIDEO LIBRARY</span>
      </header>

      <section className="video-library-content">
        <div className="video-library-heading">
          <div className="video-library-eyebrow">YOUR PRIVATE COLLECTION</div>
          <h1>A new <em>video.</em></h1>
          <p>তোমার আপলোড করা ভিডিওগুলো থেকে প্রতিবার নতুন একটি ভিডিও দেখানো হবে।</p>
        </div>

        <section className="video-library-panel">
          <div className="video-library-panel-head">
            <div><span className="video-library-eyebrow">NOW PLAYING</span><h2>তোমার ভিডিও</h2></div>
            <span className="video-library-live">✦ PRIVATE</span>
          </div>
          <div className="video-library-player">
            {loading ? (
              <div className="video-library-empty"><span>◌</span><strong>ভিডিও খোঁজা হচ্ছে…</strong></div>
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
              <div className="video-library-empty"><span>▶</span><strong>এখনো কোনো ভিডিও যোগ করা হয়নি</strong><small>নিচের Add Video বোতামে চাপ দিয়ে প্রথম ভিডিওটি দাও।</small></div>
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
              {uploading ? "ভিডিও আপলোড হচ্ছে…" : "＋  Add Video"}
            </button>
            <small>MP4 · WebM · MOV · সর্বোচ্চ ৫০ MB</small>
          </div>
        </section>
        <footer className="video-library-footer"><a href="/">← নিজের ইউনিভার্সনে ফিরে যাও</a><span>YOUR VIDEOS · YOUR SPACE</span></footer>
      </section>
    </main>
  );
}
