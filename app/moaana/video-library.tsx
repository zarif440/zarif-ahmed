"use client";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const BUCKET = "zarif-videos";
const MAX_SIZE = 500 * 1024 * 1024;
type Clip = { path: string; name: string; url: string };

export default function VideoLibrary({ userId }: { userId: string }) {
  const [clips, setClips] = useState<Clip[]>([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const supabase = useMemo(() => createClient(), []);
  const lastClipKey = "zarif-video-last-" + userId;
  const playbackKey = "zarif-video-playback-" + userId;
  const progressKey = "zarif-video-progress-" + userId;
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  async function loadVideos() {
    setLoading(true);
    const { data, error } = await supabase.storage.from(BUCKET).list(userId, {
      limit: 1000, sortBy: { column: "created_at", order: "asc" },
    });
    if (error) { setMessage("Could not load videos: " + error.message); setLoading(false); return; }
    const videos = (data ?? []).filter(item => item.name && /\.(mp4|webm|mov|m4v)$/i.test(item.name));
    const ready = await Promise.all(videos.map(async item => {
      const path = userId + "/" + item.name;
      const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24);
      return signed?.signedUrl ? { path, name: item.name, url: signed.signedUrl } : null;
    }));
    const list = ready.filter((x): x is Clip => !!x);
    setClips(list);
    const last = window.localStorage.getItem(lastClipKey);
    const lastIndex = list.findIndex(x => x.name === last);
    setSelected(lastIndex >= 0 ? lastIndex : 0);
    setLoading(false);
  }

  useEffect(() => {
    const update = (event: Event) => {
      const detail = (event as CustomEvent<{currentTime:number;duration:number;paused:boolean}>).detail;
      if (!detail) return;
      setCurrentTime(detail.currentTime || 0);
      setDuration(detail.duration || 0);
      setIsPlaying(!detail.paused);
    };
    window.addEventListener("zarif-video-time", update);
    return () => window.removeEventListener("zarif-video-time", update);
  }, []);

  function formatTime(value: number) {
    if (!Number.isFinite(value)) return "0:00";
    const seconds = Math.floor(value);
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }

  useEffect(() => { void loadVideos(); }, [userId]);

  // Keep the homepage player in sync with the selected item, including same-tab navigation.
  useEffect(() => {
    const clip = clips[selected];
    if (!clip) return;
    window.localStorage.setItem(lastClipKey, clip.name);
    window.dispatchEvent(new CustomEvent("zarif-video-selected", { detail: clip.name }));
  }, [clips, selected, lastClipKey]);

  useEffect(() => {
    const player = videoRef.current;
    if (!player || !clips[selected]) return;
    player.muted = false;
    const savedProgress = (() => { try { return JSON.parse(localStorage.getItem(progressKey) || "{}"); } catch { return {}; } })();
    player.currentTime = Number(savedProgress[clips[selected].path] || 0);
    const sharedState = localStorage.getItem(playbackKey) || "playing";
    if (sharedState === "paused") { player.pause(); setIsPlaying(false); }
    else { const attempt = player.play(); if (attempt) attempt.then(() => setIsPlaying(true)).catch(() => { setIsPlaying(false); setMessage("Press Play to hear audio. Browser autoplay may be blocked."); }); }
    player.playbackRate = playbackRate;
  }, [selected, clips]);

  function broadcastPlayback(playing: boolean) {
    localStorage.setItem(playbackKey, playing ? "playing" : "paused");
    window.dispatchEvent(new CustomEvent("zarif-video-playback", { detail: playing ? "playing" : "paused" }));
    setIsPlaying(playing);
  }

  async function togglePlayback() {
    const player = videoRef.current;
    if (!player) return;
    if (player.paused) {
      try { await player.play(); broadcastPlayback(true); }
      catch { setMessage("Browser could not start playback. Tap Play again."); }
    } else { player.pause(); broadcastPlayback(false); }
  }

  function changeSpeed(value: string) {
    const rate = Number(value);
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }

  function saveVideoProgress() {
    const player = videoRef.current;
    const clip = clips[selected];
    if (!player || !clip) return;
    let saved: Record<string, number> = {};
    try { saved = JSON.parse(localStorage.getItem(progressKey) || "{}"); } catch {}
    saved[clip.path] = player.currentTime;
    localStorage.setItem(progressKey, JSON.stringify(saved));
  }

  async function addVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/\.(mp4|webm|mov|m4v)$/i.test(file.name)) { setMessage("Use MP4, WebM, MOV or M4V."); return; }
    if (file.size > MAX_SIZE) { setMessage("Video is larger than 500 MB."); return; }
    setUploading(true); setMessage("Uploading…");
    const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-90) || "video.mp4";
    const path = userId + "/" + Date.now() + "-" + safeName;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType: file.type || "video/mp4", cacheControl: "3600", upsert: false,
    });
    if (error) { setUploading(false); setMessage("Upload failed: " + error.message + ". Storage may have a lower file-size limit."); return; }
    window.localStorage.setItem(lastClipKey, path.slice(userId.length + 1));
    setUploading(false); setMessage("Video added.");
    await loadVideos();
    setOpenMenu(null);
  }

  async function deleteVideo(clip: Clip) {
    if (!window.confirm("Delete this video permanently?")) return;
    setDeleting(clip.path); setOpenMenu(null); setMessage("");
    const { error } = await supabase.storage.from(BUCKET).remove([clip.path]);
    if (error) {
      setMessage("Could not delete video: " + error.message);
      setDeleting(null);
      return;
    }

    // Confirm the object is actually gone before removing it from the visible playlist.
    const { data: remaining, error: verifyError } = await supabase.storage.from(BUCKET).list(userId, {
      limit: 1000, search: clip.name,
    });
    if (verifyError) {
      setMessage("Delete request was sent, but the result could not be verified. Refresh the page and check again.");
      setDeleting(null);
      await loadVideos();
      return;
    }
    if ((remaining ?? []).some(item => item.name === clip.name)) {
      setMessage("The video is still in storage. Check storage delete permission and try again.");
      setDeleting(null);
      await loadVideos();
      return;
    }

    const deletedIndex = clips.findIndex(item => item.path === clip.path);
    const next = clips.filter(item => item.path !== clip.path);
    const savedLast = window.localStorage.getItem(lastClipKey);
    if (savedLast === clip.name) {
      if (next.length) window.localStorage.setItem(lastClipKey, next[Math.min(deletedIndex, next.length - 1)].name);
      else window.localStorage.removeItem(lastClipKey);
    }
    setClips(next);
    setSelected(current => {
      if (!next.length) return 0;
      if (current > deletedIndex) return current - 1;
      if (current === deletedIndex) return Math.min(deletedIndex, next.length - 1);
      return current;
    });
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey) || "{}");
      delete saved[clip.path];
      localStorage.setItem(progressKey, JSON.stringify(saved));
    } catch {}
    setDeleting(null);
    setMessage("Video permanently deleted.");
  }

  function playNext() {
    if (!clips.length) return;
    const next = (selected + 1) % clips.length;
    setSelected(next);
    window.localStorage.setItem(lastClipKey, clips[next].name);
  }

  return (
    <main className="video-library-page">
      <header className="video-library-top">
        <Link href="/" className="video-library-brand"><span>✦</span> ZARIF / PERSONAL UNIVERSE</Link>
        <Link className="video-library-back" href="/">← BACK / HOME</Link>
      </header>
      <section className="video-library-content">
        <div className="video-library-heading"><div className="video-library-eyebrow">YOUR PRIVATE COLLECTION</div><h1>Your <em>videos.</em></h1></div>
        <section className="video-library-panel">
          <div className="video-library-panel-head"><div><span className="video-library-eyebrow">NOW PLAYING</span><h2>{clips[selected]?.name || "Your video"}</h2></div><span className="video-library-live">✦ PRIVATE</span></div>
          <div className="video-library-player"><div id="persistent-video-library-slot" style={{width:"100%",height:"100%"}} /></div>
          {clips[selected] && <div className="video-library-controls">
            <button type="button" className="video-control-play" onClick={() => {
              const next = !isPlaying;
              window.dispatchEvent(new CustomEvent("zarif-video-playback", { detail: next ? "playing" : "paused" }));
              window.localStorage.setItem(playbackKey, next ? "playing" : "paused");
              setIsPlaying(next);
            }}>{isPlaying ? "Ⅱ PAUSE" : "▶ PLAY"}</button>
            <button type="button" className="video-control-play" onClick={() => {
              window.localStorage.setItem(playbackKey, "paused");
              window.dispatchEvent(new CustomEvent("zarif-video-stop"));
              setIsPlaying(false);
              setCurrentTime(0);
            }}>■ STOP</button>
            <label className="video-speed-control">PLAYBACK SPEED
              <select value={playbackRate} onChange={event => { const rate=Number(event.target.value); setPlaybackRate(rate); window.dispatchEvent(new CustomEvent("zarif-video-speed",{detail:rate})); }}>
                <option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1">1× NORMAL</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option>
              </select>
            </label>
            <span className="video-sync-state is-playing">● ONE PLAYER · SAME TIMELINE</span>
            <div className="video-library-seek">
              <span>{formatTime(currentTime)}</span>
              <input aria-label="Seek video timeline" type="range" min="0" max={Math.max(duration, 0)} step="0.1" value={Math.min(currentTime, duration || currentTime)} onChange={event => {
                const time = Number(event.target.value);
                setCurrentTime(time);
                window.dispatchEvent(new CustomEvent("zarif-video-seek", { detail: time }));
              }} />
              <span>{formatTime(duration)}</span>
            </div>
          </div>}
          {message && <p className="video-library-message" role="status">{message}</p>}
          <div className="video-library-actions">
            <input ref={inputRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v" onChange={addVideo} hidden/>
            <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}>{uploading ? "UPLOADING…" : "＋ ADD VIDEO"}</button>
            <small>MP4 · WEBM · MOV · M4V · UP TO 500 MB*</small>
          </div>
          <div className="video-library-list">
            <div className="video-library-list-title">PLAYLIST <span>{clips.length} VIDEOS</span></div>
            {clips.map((clip, index) => <div className={"video-library-row" + (index === selected ? " is-playing" : "")} key={clip.path}>
              <button className="video-library-row-play" onClick={() => { setSelected(index); window.localStorage.setItem(lastClipKey, clip.name); window.dispatchEvent(new CustomEvent("zarif-video-selected", { detail: clip.name })); }}><span>{index === selected ? "♫" : "▶"}</span><b>{clip.name}</b></button>
              <div className="video-library-menu-wrap">
                <button className="video-library-dots" aria-label="Video options" onClick={() => setOpenMenu(openMenu === clip.path ? null : clip.path)}>⋮</button>
                {openMenu === clip.path && <div className="video-library-menu"><button onClick={() => deleteVideo(clip)} disabled={deleting === clip.path}>{deleting === clip.path ? "Deleting…" : "Delete video"}</button></div>}
              </div>
            </div>)}
          </div>
        </section>
        <footer className="video-library-footer"><Link href="/">← BACK TO HOME</Link><span>YOUR VIDEOS · YOUR SPACE</span></footer>
      </section>
    </main>
  );
}
