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

  // Inspect one opening frame. If it is black, jump straight to 5 seconds
  // instead of seeking through the video in many tiny steps.
  useEffect(() => {
    const video = videoRef.current;
    if (!activeUrl || !video) return;
    let cancelled = false;
    let scanning = false;
    let probeTime = 0.1;
    let maxScanTime = 0;
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 18;
    const context = canvas.getContext("2d", { willReadFrequently: true });

    const startPlayback = () => {
      if (cancelled) return;
      setFrameReady(true);
      if (localStorage.getItem(playbackKey) === "paused") {
        video.pause();
        return;
      }
      const attempt = video.play();
      if (attempt) attempt.then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
    };

    const inspectFrame = () => {
      if (cancelled || !scanning) return;
      if (!context) {
        scanning = false;
        video.removeEventListener("seeked", onSeeked);
        startPlayback();
        return;
      }

      let isBlack = false;
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let total = 0;
        let brightPixels = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const brightness = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114;
          total += brightness;
          if (brightness > 42) brightPixels++;
        }
        const count = pixels.length / 4;
        isBlack = total / count < 16 && brightPixels / count < 0.015;
      } catch {
        scanning = false;
        video.removeEventListener("seeked", onSeeked);
        startPlayback();
        return;
      }

      if (isBlack && probeTime < maxScanTime) {
        probeTime = probeTime < 5 ? Math.min(5, maxScanTime) : Math.min(probeTime + 0.5, maxScanTime);
        video.currentTime = probeTime;
        return;
      }

      scanning = false;
      video.removeEventListener("seeked", onSeeked);
      if (isBlack) {
        // A naturally dark video should not be trimmed away.
        video.currentTime = Math.min(0.1, Math.max(0, video.duration - 0.05));
        video.addEventListener("seeked", startPlayback, { once: true });
      } else {
        startPlayback();
      }
    };

    const onSeeked = () => {
      if (scanning && !cancelled) window.requestAnimationFrame(inspectFrame);
    };

    const beginScan = () => {
      if (cancelled || scanning || !Number.isFinite(video.duration) || video.duration <= 0) return;
      scanning = true;
      maxScanTime = Math.min(12, Math.max(0.1, video.duration - 0.05));
      probeTime = Math.min(0.1, maxScanTime);
      video.pause();
      video.addEventListener("seeked", onSeeked);
      video.currentTime = probeTime;
    };

    video.addEventListener("loadedmetadata", beginScan);
    if (video.readyState >= 1) beginScan();
    return () => {
      cancelled = true;
      scanning = false;
      video.removeEventListener("loadedmetadata", beginScan);
      video.removeEventListener("seeked", onSeeked);
      video.pause();
    };
  }, [activeUrl, playbackKey]);

  useEffect(() => {
    const syncPlayback = (state?: string) => {
      const video = videoRef.current;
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
    const onSpeed = (event: Event) => { const rate = Number((event as CustomEvent<number>).detail); if (videoRef.current && Number.isFinite(rate)) videoRef.current.playbackRate = rate; };
    const onStop = () => { const video = videoRef.current; if (!video) return; video.pause(); video.currentTime = 0; localStorage.setItem(playbackKey, "paused"); };
    window.addEventListener("zarif-video-speed", onSpeed);
    window.addEventListener("zarif-video-stop", onStop);
    window.addEventListener("storage", onStorage);
    window.addEventListener("zarif-video-playback", onShared);
    window.addEventListener("zarif-video-selected", onSelected);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("zarif-video-playback", onShared);
      window.removeEventListener("zarif-video-selected", onSelected);
      window.removeEventListener("zarif-video-speed", onSpeed);
      window.removeEventListener("zarif-video-stop", onStop);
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
