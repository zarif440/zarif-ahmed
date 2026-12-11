"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const BUCKET = "zarif-videos";
type Clip = { path: string; name: string };

export default function HomeVideoPlayer({ userId, showControls = false }: { userId: string; showControls?: boolean }) {
  const supabase = useMemo(() => createClient(), []);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [clips, setClips] = useState<Clip[]>([]);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [frameReady, setFrameReady] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const progressKey = "zarif-video-progress-" + userId;
  const indexKey = "zarif-video-index-" + userId;
  const playbackKey = "zarif-video-playback-" + userId;
  const lastClipKey = "zarif-video-last-" + userId;
  const selectedClip = clips[index];

  // Load the playlist immediately, but create a signed URL only for the
  // selected clip. Signing every file made the home page wait unnecessarily.
  useEffect(() => {
    let active = true;
    async function load() {
      setReady(false);
      const { data, error } = await supabase.storage.from(BUCKET).list(userId, {
        limit: 1000,
        sortBy: { column: "created_at", order: "asc" },
      });
      if (!active) return;
      if (error) {
        setClips([]);
        setReady(true);
        return;
      }

      const list = (data ?? [])
        .filter((item) => item.name && /\.(mp4|webm|mov|m4v)$/i.test(item.name))
        .map((item) => ({ path: userId + "/" + item.name, name: item.name }));

      setClips(list);
      const selectedName = window.localStorage.getItem(lastClipKey);
      const selectedIndex = list.findIndex((clip) => clip.name === selectedName);
      // Respect the clip chosen on the Videos page. If none was chosen yet,
      // default to the newest upload rather than the oldest item in the playlist.
      const nextIndex = selectedIndex >= 0 ? selectedIndex : Math.max(0, list.length - 1);
      if (list[nextIndex]) window.localStorage.setItem(lastClipKey, list[nextIndex].name);
      setIndex(nextIndex);
      setReady(true);
    }
    void load();
    return () => { active = false; };
  }, [supabase, userId, indexKey, lastClipKey]);

  // Fetch only the active clip's signed URL, so a large library cannot block playback.
  useEffect(() => {
    let active = true;
    setActiveUrl(null);
    setFrameReady(false);
    if (!ready || !selectedClip) return;
    supabase.storage.from(BUCKET).createSignedUrl(selectedClip.path, 60 * 60 * 24)
      .then(({ data, error }) => {
        if (!active) return;
        setActiveUrl(!error ? data?.signedUrl ?? null : null);
      })
      .catch(() => {
        if (active) setActiveUrl(null);
      });
    return () => { active = false; };
  }, [ready, selectedClip?.path, supabase]);

  // Restore the exact saved position after the selected media has metadata.
  // This single persistent video element is the source of truth for both pages.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeUrl) return;
    let cancelled = false;
    const onMetadata = () => {
      if (cancelled) return;
      let saved: Record<string, number> = {};
      try { saved = JSON.parse(localStorage.getItem(progressKey) || "{}"); } catch {}
      const savedTime = Number(saved[selectedClip?.path || ""] || 0);
      if (Number.isFinite(savedTime) && savedTime > 0 && savedTime < (video.duration || Infinity)) {
        video.currentTime = savedTime;
      }
      setFrameReady(true);
      if (localStorage.getItem(playbackKey) === "paused") {
        video.pause();
        return;
      }
      const attempt = video.play();
      if (attempt) attempt.then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
    };
    video.addEventListener("loadedmetadata", onMetadata);
    if (video.readyState >= 1) onMetadata();
    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", onMetadata);
    };
  }, [activeUrl, progressKey, playbackKey, selectedClip?.path]);

  useEffect(() => {
    const video = videoRef.current;
    const syncPlayback = (state?: string) => {
      if (!video) return;
      const nextState = state || localStorage.getItem(playbackKey) || "playing";
      if (nextState === "paused") video.pause();
      else if (nextState === "playing" && video.readyState >= 2) {
        const attempt = video.play();
        if (attempt) attempt.catch(() => setNeedsTap(true));
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === playbackKey) syncPlayback(event.newValue || "playing");
      if (event.key === lastClipKey && event.newValue) {
        const nextIndex = clips.findIndex((clip) => clip.name === event.newValue);
        if (nextIndex >= 0) setIndex(nextIndex);
      }
    };
    const onShared = (event: Event) => syncPlayback((event as CustomEvent<string>).detail);
    const onSelected = (event: Event) => {
      const name = (event as CustomEvent<string>).detail;
      const nextIndex = clips.findIndex((clip) => clip.name === name);
      if (nextIndex >= 0) setIndex(nextIndex);
    };
    const onSpeed = (event: Event) => {
      const rate = Number((event as CustomEvent<number>).detail);
      if (video && Number.isFinite(rate)) video.playbackRate = rate;
    };
    const onSeek = (event: Event) => {
      const time = Number((event as CustomEvent<number>).detail);
      if (video && Number.isFinite(time) && video.duration) video.currentTime = Math.max(0, Math.min(time, video.duration));
    };
    const onStop = () => {
      if (!video) return;
      video.pause();
      video.currentTime = 0;
      localStorage.setItem(playbackKey, "paused");
      window.dispatchEvent(new CustomEvent("zarif-video-time", { detail: { currentTime: 0, duration: video.duration || 0, paused: true } }));
    };
    const publishTime = () => {
      if (!video) return;
      window.dispatchEvent(new CustomEvent("zarif-video-time", { detail: { currentTime: video.currentTime, duration: video.duration || 0, paused: video.paused } }));
    };
    window.addEventListener("zarif-video-speed", onSpeed);
    window.addEventListener("zarif-video-seek", onSeek);
    window.addEventListener("zarif-video-stop", onStop);
    window.addEventListener("storage", onStorage);
    window.addEventListener("zarif-video-playback", onShared);
    window.addEventListener("zarif-video-selected", onSelected);
    video?.addEventListener("timeupdate", publishTime);
    video?.addEventListener("play", publishTime);
    video?.addEventListener("pause", publishTime);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("zarif-video-playback", onShared);
      window.removeEventListener("zarif-video-selected", onSelected);
      window.removeEventListener("zarif-video-speed", onSpeed);
      window.removeEventListener("zarif-video-seek", onSeek);
      window.removeEventListener("zarif-video-stop", onStop);
      video?.removeEventListener("timeupdate", publishTime);
      video?.removeEventListener("play", publishTime);
      video?.removeEventListener("pause", publishTime);
    };
  }, [playbackKey, lastClipKey, clips]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const save = () => {
      const clip = selectedClip;
      if (!clip || !Number.isFinite(video.currentTime)) return;
      let progress: Record<string, number> = {};
      try { progress = JSON.parse(localStorage.getItem(progressKey) || "{}"); } catch {}
      progress[clip.path] = video.currentTime;
      localStorage.setItem(progressKey, JSON.stringify(progress));
      localStorage.setItem(indexKey, String(index));
    };
    const pauseAway = () => {
      if (document.hidden) { save(); video.pause(); }
      else if (localStorage.getItem(playbackKey) !== "paused" && video.readyState >= 2) {
        const attempt = video.play();
        if (attempt) attempt.catch(() => setNeedsTap(true));
      }
    };
    video.addEventListener("timeupdate", save);
    document.addEventListener("visibilitychange", pauseAway);
    window.addEventListener("pagehide", save);
    return () => {
      save();
      video.pause();
      video.removeEventListener("timeupdate", save);
      document.removeEventListener("visibilitychange", pauseAway);
      window.removeEventListener("pagehide", save);
    };
  }, [selectedClip?.path, index, progressKey, indexKey, playbackKey]);

  function next() {
    if (!clips.length) return;
    const nextIndex = (index + 1) % clips.length;
    setIndex(nextIndex);
    window.localStorage.setItem(indexKey, String(nextIndex));
    window.localStorage.setItem(lastClipKey, clips[nextIndex].name);
  }

  return (
    <div className="home-video-feature persistent-home-video" style={{ width: "100%", height: "100%", maxWidth: "none", aspectRatio: "auto", flex: "none" }}>
      {selectedClip && activeUrl ? (
        <>
          <video
            ref={videoRef}
            key={selectedClip.path}
            src={activeUrl}
            autoPlay
            playsInline
            controls={showControls}
            preload="metadata"
            loop={clips.length === 1}
            onEnded={next}
            onError={() => { setFrameReady(true); setNeedsTap(true); }}
            onPlay={() => { setNeedsTap(false); localStorage.setItem(playbackKey, "playing"); }}
            onPause={() => { if (videoRef.current && videoRef.current.ended === false) localStorage.setItem(playbackKey, "paused"); }}
            style={{ opacity: frameReady ? 1 : 0, transition: "opacity 180ms ease" }}
          />
          {!frameReady && (
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "radial-gradient(circle at 50% 45%, #18232e, #07090d 72%)", color: "#a9b8c8", fontSize: 12, letterSpacing: "0.12em" }}>
              PREPARING VIDEO…
            </div>
          )}
          {needsTap && <button className="home-video-resume" onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            video.muted = false;
            void video.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
          }}>▶ TAP ONCE TO START WITH SOUND</button>}
          <div className="home-video-caption"><span>YOUR VIDEO LIBRARY</span><b>{index + 1} / {clips.length}</b></div>
        </>
      ) : (
        <div className="home-video-empty">{!ready ? "Loading your videos…" : selectedClip ? "Preparing your video…" : "Add videos in Videos to play them here."}</div>
      )}
    </div>
  );
}
