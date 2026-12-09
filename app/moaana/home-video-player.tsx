"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const BUCKET = "zarif-videos";
type Clip = { path: string; name: string; url: string };

export default function HomeVideoPlayer({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [clips, setClips] = useState<Clip[]>([]);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const progressKey = "zarif-video-progress-" + userId;
  const indexKey = "zarif-video-index-" + userId;
  const playbackKey = "zarif-video-playback-" + userId;

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase.storage.from(BUCKET).list(userId, {
        limit: 1000, sortBy: { column: "created_at", order: "asc" },
      });
      if (!active) return;
      if (error) { setReady(true); return; }
      const items = (data ?? []).filter((x) => x.name && /\.(mp4|webm|mov|m4v)$/i.test(x.name));
      const signed = await Promise.all(items.map(async (item) => {
        const path = userId + "/" + item.name;
        const { data: link } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24);
        return link?.signedUrl ? { path, name: item.name, url: link.signedUrl } : null;
      }));
      if (!active) return;
      const list = signed.filter((x): x is Clip => !!x);
      setClips(list);
      const saved = Number(window.localStorage.getItem(indexKey) || "0");
      setIndex(list.length ? Math.min(Math.max(saved, 0), list.length - 1) : 0);
      setReady(true);
    }
    void load();
    return () => { active = false; };
  }, [supabase, userId]);

  useEffect(() => {
    const video = videoRef.current;
    const clip = clips[index];
    if (!ready || !video || !clip) return;
    // Each visit to the home page starts the featured clip from the beginning.
    video.currentTime = 0;
    localStorage.setItem(indexKey, String(index));
    const sharedState = localStorage.getItem(playbackKey) || "playing";
    if (sharedState === "paused") { video.pause(); return; }
    const attempt = video.play();
    if (attempt) attempt.then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
  }, [ready, clips, index, progressKey, indexKey, playbackKey]);


  useEffect(() => {
    const syncPlayback = (state?: string) => {
      const video = videoRef.current;
      if (!video) return;
      const nextState = state || localStorage.getItem(playbackKey) || "playing";
      if (nextState === "paused") video.pause();
      else if (nextState === "playing") {
        const attempt = video.play();
        if (attempt) attempt.catch(() => setNeedsTap(true));
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === playbackKey) syncPlayback(event.newValue || "playing");
    };
    const onShared = (event: Event) => syncPlayback((event as CustomEvent<string>).detail);
    window.addEventListener("storage", onStorage);
    window.addEventListener("zarif-video-playback", onShared);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("zarif-video-playback", onShared);
    };
  }, [playbackKey]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const save = () => {
      const clip = clips[index];
      if (!clip || !Number.isFinite(video.currentTime)) return;
      let progress: Record<string, number> = {};
      try { progress = JSON.parse(localStorage.getItem(progressKey) || "{}"); } catch {}
      progress[clip.path] = video.currentTime;
      localStorage.setItem(progressKey, JSON.stringify(progress));
      localStorage.setItem(indexKey, String(index));
    };
    const pauseAway = () => {
      if (document.hidden) { save(); video.pause(); }
      else if (localStorage.getItem(playbackKey) !== "paused") { const attempt = video.play(); if (attempt) attempt.catch(() => setNeedsTap(true)); }
    };
    video.addEventListener("timeupdate", save);
    document.addEventListener("visibilitychange", pauseAway);
    window.addEventListener("pagehide", save);
    return () => {
      save();
      video.pause();
      video.currentTime = 0;
      video.removeEventListener("timeupdate", save);
      document.removeEventListener("visibilitychange", pauseAway);
      window.removeEventListener("pagehide", save);
    };
  }, [clips, index, progressKey, indexKey]);

  function next() {
    if (!clips.length) return;
    const nextIndex = (index + 1) % clips.length;
    setIndex(nextIndex);
  }

  return (
    <div className="home-video-feature">
      {clips.length ? (
        <>
          <video ref={videoRef} key={clips[index]?.path} src={clips[index]?.url} autoPlay playsInline preload="auto"
            loop={clips.length === 1} onEnded={next} onPlay={() => setNeedsTap(false)} onError={next} />
          {needsTap && <button className="home-video-resume" onClick={() => { const video = videoRef.current; if (!video) return; video.muted = false; void video.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true)); }}>▶ TAP ONCE TO START WITH SOUND</button>}
          <div className="home-video-caption"><span>YOUR VIDEO LIBRARY</span><b>{index + 1} / {clips.length}</b></div>
        </>
      ) : <div className="home-video-empty">{ready ? "Add videos in Videos to play them here." : "Loading your videos…"}</div>}
    </div>
  );
}
