"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
type Clip = { path: string; name: string; url: string };
export default function GuestVideoLibrary({ userId, initialVideos }: { userId: string; initialVideos: Clip[] }) {
  const [clips, setClips] = useState(initialVideos);
  const [selected, setSelected] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = useMemo(() => createClient(), []);
  async function refresh() {
    const response = await fetch("/api/guest/assets", { cache: "no-store" });
    const data = await response.json();
    if (response.ok && data.ok) { setClips(data.videos || []); setSelected(0); }
  }
  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    if (!/\.(mp4|webm|mov|m4v)$/i.test(file.name) || file.size > 500 * 1024 * 1024) {
      setMessage("Choose MP4, WebM, MOV or M4V up to 500 MB."); return;
    }
    const mime = file.type || (file.name.toLowerCase().endsWith(".webm") ? "video/webm" : file.name.toLowerCase().endsWith(".mov") ? "video/quicktime" : "video/mp4");
    setUploading(true); setMessage("Preparing secure upload…");
    try {
      const signedResponse = await fetch("/api/guest/assets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "sign-upload", type: "video", name: file.name, mime }) });
      const signed = await signedResponse.json();
      if (!signedResponse.ok || !signed.ok) throw new Error(signed.message || "Could not prepare upload.");
      const { error } = await supabase.storage.from("zarif-videos").uploadToSignedUrl(signed.path, signed.token, file, { contentType: mime, upsert: false });
      if (error) throw new Error(error.message);
      setMessage("Video added successfully."); await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setUploading(false); }
  }
  useEffect(() => { setClips(initialVideos); }, [initialVideos]);
  const clip = clips[selected];
  return <main className="video-library-page">
    <header className="video-library-top"><a href="/" className="video-library-brand"><span>✦</span> ZARIF / PERSONAL UNIVERSE</a><a className="video-library-back" href="/">← BACK / HOME</a></header>
    <section className="video-library-content">
      <div className="video-library-heading"><div className="video-library-eyebrow">GUEST · SHARED COLLECTION</div><h1>Your <em>videos.</em></h1></div>
      <section className="video-library-panel">
        <div className="video-library-panel-head"><div><span className="video-library-eyebrow">NOW PLAYING</span><h2>{clip?.name || "Video library"}</h2></div><span className="video-library-live">✦ GUEST</span></div>
        <div className="video-library-player">{clip ? <video key={clip.path} ref={videoRef} src={clip.url} controls playsInline preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setSelected((selected + 1) % clips.length)} /> : <div className="video-library-empty"><span>▶</span><strong>No videos added yet</strong><small>Add a video to the shared library.</small></div>}</div>
        {clip && <div className="video-library-controls"><button type="button" className="video-control-play" onClick={() => { const player = videoRef.current; if (!player) return; if (player.paused) void player.play(); else player.pause(); }}>{playing ? "Ⅱ PAUSE" : "▶ PLAY"}</button><label className="video-speed-control">PLAYBACK SPEED<select value={speed} onChange={e => { setSpeed(Number(e.target.value)); if (videoRef.current) videoRef.current.playbackRate = Number(e.target.value); }}><option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1">1× NORMAL</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label></div>}
        {message && <p className="video-library-message" role="status">{message}</p>}
        <div className="video-library-actions"><input ref={inputRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v" onChange={upload} hidden/><button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}>{uploading ? "UPLOADING…" : "＋ ADD VIDEO"}</button><small>MP4 · WEBM · MOV · M4V · UP TO 500 MB</small></div>
        <div className="video-library-list"><div className="video-library-list-title">PLAYLIST <span>{clips.length} VIDEOS</span></div>{clips.map((item,index)=><div className={"video-library-row" + (index===selected?" is-playing":"")} key={item.path}><button className="video-library-row-play" onClick={()=>setSelected(index)}><span>{index===selected?"♫":"▶"}</span><b>{item.name}</b></button></div>)}</div>
      </section>
      <footer className="video-library-footer"><a href="/">← BACK TO HOME</a><span>GUEST ACCESS · ADD ONLY</span></footer>
    </section>
  </main>;
}
