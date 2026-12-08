"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

type FeedItem={title:string;link:string;source:string;category:string;date:string};
export default function NextWorld(){
 const [photo,setPhoto]=useState<string|null>(null),[uploading,setUploading]=useState(false),[saved,setSaved]=useState(""),[items,setItems]=useState<FeedItem[]>([]),[loading,setLoading]=useState(true);
 useEffect(()=>{fetch("/api/world-feed").then(r=>r.json()).then(d=>setItems(d.items||[])).catch(()=>setItems([])).finally(()=>setLoading(false));},[]);
 async function upload(file?:File){
  if(!file)return;
  if(!file.type.startsWith("image/")){setSaved("Please choose an image file.");return;}
  if(file.size>10*1024*1024){setSaved("Image must be under 10 MB.");return;}
  setUploading(true);setSaved("");
  const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();
  if(!user){setSaved("Please sign in again.");setUploading(false);return;}
  const path=user.id+"/world-"+Date.now()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
  const {error}=await supabase.storage.from("zarif-memories").upload(path,file,{upsert:false,contentType:file.type});
  if(error){setSaved("Upload failed. Try another image.");setUploading(false);return;}
  const {data}=await supabase.storage.from("zarif-memories").createSignedUrl(path,60*60*24*7);
  setPhoto(data?.signedUrl||URL.createObjectURL(file));setSaved("Photo uploaded successfully.");setUploading(false);
 }
 return <main className="next-chapter-page world-page">
  <header className="world-header"><Link href="/" className="moaana-brand">✦ ZARIF / WORLD SPACE</Link><span>PAGE 04 · 3D PERSONAL WORLD</span></header>
  <section className="world-hero"><div><span className="moaana-eyebrow">YOUR NEXT CHAPTER</span><h1>Build your<br/><em>own world.</em></h1><p>A new space for your photos, ideas and what is happening around the planet.</p></div><div className="world-globe"><div className="world-globe-core">✦</div><i/><b/><span/></div></section>
  <section className="world-3d-panel"><div className="world-panel-title"><div><small>YOUR 3D MEMORY FRAME</small><h2>Place a photo in your world.</h2></div><label className="world-upload">＋ ADD PHOTO<input type="file" accept="image/*" onChange={e=>upload(e.target.files?.[0])}/></label></div>
   <div className="world-stage"><div className="world-platform"><div className="world-photo-frame">{photo?<img src={photo} alt="Your uploaded memory"/>:<div className="world-empty-photo"><span>✧</span><strong>YOUR PHOTO</strong><small>Upload an image to place it here</small></div>}</div><div className="world-stage-ring"/></div><div className="world-stage-caption">3D PHOTO DISPLAY <span>· DRAG-STYLE DEPTH EFFECT</span></div></div>
   {uploading&&<p className="world-feedback">Uploading photo…</p>}{saved&&<p className="world-feedback">{saved}</p>}
  </section>
  <section className="world-monitor"><div className="world-monitor-top"><span>INSPIRATION MONITOR</span><span>NOW PLAYING · DAILY MOTIVATION</span></div><div className="world-screen"><div className="world-anime-silhouette">✦</div><div className="world-quote"><small>KEEP MOVING FORWARD</small><h2>“Small steps every day<br/>create extraordinary journeys.”</h2><span>YOUR DAILY REMINDER</span></div></div></section>
  <section className="world-news"><div className="world-panel-title"><div><small>LIVE WORLD FEED</small><h2>What's happening today.</h2></div><span className="world-live">● INTERNATIONAL UPDATES</span></div><div className="world-news-grid">{loading?<p>Loading latest headlines…</p>:items.length?items.map((item,i)=><a className="world-news-card" href={item.link} target="_blank" rel="noreferrer" key={item.link}><small>{item.category} · {item.source}</small><h3>{item.title}</h3><span>{item.date||"Latest"} ↗</span></a>):<p>News feed is temporarily unavailable.</p>}</div></section>
  <footer className="moaana-footer"><Link href="/moaana">← BACK TO MOAANA</Link><Link href="/">BACK TO HOME ↗</Link></footer>
 </main>;
}