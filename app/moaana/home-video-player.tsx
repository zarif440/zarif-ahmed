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
  const lastClipKey = "zarif-video-last-" + userId;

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
      const selectedName = window.localStorage.getItem(lastClipKey);
      const selectedIndex = list.findIndex((clip) => clip.name === selectedName);
      const savedIndex = Number(window.localStorage.getItem(indexKey) || "0");
      setIndex(selectedIndex >= 0 ? selectedIndex : (list.length ? Math.min(Math.max(savedIndex, 0), list.length - 1) : 0));
      setReady(true);
    }
    void load();
    return () => { active = false; };
  }, [supabase, userId, indexKey, lastClipKey]);

  // Detect and skip only a genuinely black opening. The scan is capped so
  // naturally dark footage is not accidentally trimmed for a long time.
  useEffect(() => {
    const video = videoRef.current;
    const clip = clips[index];
    if (!ready || !video || !clip) return;
    let cancelled = false;
    let scanning = false;
    let waitingToPlay = false;
    let probeTime = 0.1;
    let maxScanTime = 0;
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 18;
    const context = canvas.getContext("2d", { willReadFrequently: true });

    const startPlayback = () => {
      if (cancelled) return;
      if (localStorage.getItem(playbackKey) === "paused") {
        video.pause();
        return;
      }
      const attempt = video.play();
      if (attempt) attempt.then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
    };

    const inspectFrame = () => {
      if (cancelled || !scanning || !context) return;
      let isBlack = false;
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let total = 0;
        let brightPixels = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const brightness = (pixels[i] * 0.299) + (pixels[i + 1] * 0.587) + (pixels[i + 2] * 0.114);
          total += brightness;
          if (brightness > 42) brightPixels++;
        }
        const average = total / (pixels.length / 4);
        isBlack = average < 16 && brightPixels / (pixels.length / 4) < 0.015;
      } catch {
        // If the browser blocks frame inspection, preserve the original video.
        scanning = false;
        video.removeEventListener("seeked", onSeeked);
        startPlayback();
        return;
      }

      if (isBlack && probeTime + 0.4 <= maxScanTime) {
        probeTime += 0.4;
        video.currentTime = probeTime;
        return;
      }

      scanning = false;
      video.removeEventListener("seeked", onSeeked);
      if (isBlack) {
        // The clip may simply be dark; do not trim it when no clear image appears.
        video.currentTime = 0;
        waitingToPlay = true;
        video.addEventListener("seeked", playAfterFinalSeek, { once: true });
      } else {
        startPlayback();
      }
    };

    const playAfterFinalSeek = () => {
      if (waitingToPlay) {
        waitingToPlay = false;
        startPlayback();
      }
    };

    const onSeeked = () => {
      if (!scanning || cancelled) return;
      if (typeof video.requestVideoFrameCallback === "function") {
        video.requestVideoFrameCallback(() => inspectFrame());
      } else {
        window.requestAnimationFrame(inspectFrame);
      }
    };

    const beginScan = () => {
      if (cancelled || scanning || !Number.isFinite(video.duration) || video.duration <= 0) return;
      scanning = true;
      maxScanTime = Math.min(6, Math.max(0.1, video.duration - 0.2));
      probeTime = Math.min(0.1, Math.max(0, video.duration - 0.05));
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
  }, [ready, clips, index, playbackKey]);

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
  }, [clips, index, progressKey, indexKey, playbackKey]);

  function next() {
    if (!clips.length) return;
    const nextIndex = (index + 1) % clips.length;
    setIndex(nextIndex);
    window.localStorage.setItem(indexKey, String(nextIndex));
    window.localStorage.setItem(lastClipKey, clips[nextIndex].name);
  }

  return (
    <div className="home-video-feature">
      {clips.length ? (
        <>
          <video ref={videoRef} key={clips[index]?.path} src={clips[index]?.url} crossOrigin="anonymous"
            autoPlay playsInline preload="auto" loop={clips.length === 1} onEnded={next} onError={next}
            onPlay={() => setNeedsTap(false)} />
          {needsTap && <button className="home-video-resume" onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            video.muted = false;
            void video.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
          }}>▶ TAP ONCE TO START WITH SOUND</button>}
          <div className="home-video-caption"><span>YOUR VIDEO LIBRARY</span><b>{index + 1} / {clips.length}</b></div>
        </>
      ) : <div className="home-video-empty">{ready ? "Add videos in Videos to play them here." : "Loading your videos…"}</div>}
    </div>
  );
}
