"use client";

import { useEffect, useRef, useState } from "react";
import type { GuestVideo } from "@/lib/guest-server";

export default function GuestHomeVideo({ videos }: { videos: GuestVideo[] }) {
  const playerRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [needsTap, setNeedsTap] = useState(false);
  const clip = videos[0];

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    player.playbackRate = speed;
  }, [speed, clip?.url]);

  async function togglePlayback() {
    const player = playerRef.current;
    if (!player) return;
    if (player.paused) {
      try { await player.play(); setPlaying(true); setNeedsTap(false); }
      catch { setNeedsTap(true); }
    } else {
      player.pause();
      setPlaying(false);
    }
  }

  return (
    <section className="home-video-feature">
      {clip ? (
        <>
          <video
            ref={playerRef}
            key={clip.path}
            src={clip.url}
            autoPlay
            controls
            playsInline
            preload="metadata"
            onPlay={() => { setPlaying(true); setNeedsTap(false); }}
            onPause={() => setPlaying(false)}
            onError={() => setNeedsTap(true)}
          />
          <div className="video-library-controls">
            <button type="button" className="video-control-play" onClick={() => void togglePlayback()}>
              {playing ? "Ⅱ PAUSE" : "▶ PLAY"}
            </button>
            <label className="video-speed-control">
              PLAYBACK SPEED
              <select aria-label="Playback speed" value={speed} onChange={event => setSpeed(Number(event.target.value))}>
                <option value="0.5">0.5×</option>
                <option value="0.75">0.75×</option>
                <option value="1">1× NORMAL</option>
                <option value="1.25">1.25×</option>
                <option value="1.5">1.5×</option>
                <option value="2">2×</option>
              </select>
            </label>
          </div>
          {needsTap && <p className="video-library-message" role="status">Tap Play to start this video.</p>}
        </>
      ) : (
        <div className="home-video-empty">No videos added yet. Open Videos to add one.</div>
      )}
    </section>
  );
}
