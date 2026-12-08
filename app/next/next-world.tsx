"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type FeedItem={title:string;link:string;source:string;category:string;date:string};
type MemoryPhoto={path:string;url:string;name:string};

export default function NextWorld(){
 const [photo,setPhoto]=useState<string|null>(null);
 const [uploading,setUploading]=useState(false);
 const [saved,setSaved]=useState("");
 const [items,setItems]=useState<FeedItem[]>([]);
 const [loading,setLoading]=useState(true);
 const [gallery,setGallery]=useState<MemoryPhoto[]>([]);
 const [galleryLoading,setGalleryLoading]=useState(true);
 const [deleting,setDeleting]=useState("");
 const [photoZoomed,setPhotoZoomed]=useState(false);
 const [photoPointer,setPhotoPointer]=useState({x:0,y:0});

 const loadGallery=useCallback(async()=>{
  setGalleryLoading(true);
  const supabase=createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setGallery([]);setGalleryLoading(false);return;}
  const {data,error}=await supabase.storage.from("zarif-memories").list(user.id,{limit:60,sortBy:{column:"created_at",order:"desc"}});
  if(error){setGallery([]);setGalleryLoading(false);return;}
  const files=(data||[]).filter(f=>f.name && !f.name.endsWith("/"));
  const paths=files.map(f=>user.id+"/"+f.name);
  if(!paths.length){setGallery([]);setGalleryLoading(false);return;}
  const {data:urls}=await supabase.storage.from("zarif-memories").createSignedUrls(paths,60*60*24*7);
  setGallery(files.map((f,i)=>({path:paths[i],name:f.name,url:urls?.[i]?.signedUrl||""})).filter(f=>f.url));
  setGalleryLoading(false);
 },[]);

 useEffect(()=>{
  fetch("/api/world-feed").then(r=>r.json()).then(d=>setItems(d.items||[])).catch(()=>setItems([])).finally(()=>setLoading(false));
  void loadGallery();
 },[loadGallery]);

 async function upload(file?:File){
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){setSaved("Use JPG, PNG, WEBP or GIF.");return;}
  if(file.size>10*1024*1024){setSaved("Image must be under 10 MB.");return;}
  setUploading(true);setSaved("");
  const supabase=createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setSaved("Please sign in again.");setUploading(false);return;}
  const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"-").slice(-90);
  const path=user.id+"/world-"+Date.now()+"-"+safeName;
  const {error}=await supabase.storage.from("zarif-memories").upload(path,file,{upsert:false,contentType:file.type,cacheControl:"3600"});
  if(error){setSaved(error.message==="The resource already exists"?"That file already exists. Try renaming it.":"Upload failed. Check your connection and try again.");setUploading(false);return;}
  const {data}=await supabase.storage.from("zarif-memories").createSignedUrl(path,60*60*24*7);
  setPhoto(data?.signedUrl||URL.createObjectURL(file));
  setSaved("Saved privately to your Supabase photo gallery.");
  await loadGallery();
  setUploading(false);
 }

 async function deletePhoto(path:string){
  if(!window.confirm("Delete this photo from your private gallery?"))return;
  setDeleting(path);
  const supabase=createClient();
  const {error}=await supabase.storage.from("zarif-memories").remove([path]);
  if(error){setSaved("Could not delete this photo.");}
  else{setGallery(current=>current.filter(p=>p.path!==path));setSaved("Photo deleted.");}
  setDeleting("");
 }

 return <main className="next-chapter-page world-page">
  <header className="world-header"><Link href="/" className="moaana-brand">← BACK / HOME</Link><span>PAGE 04 · PERSONAL WORLD</span></header>
  <section className="world-hero"><div><span className="moaana-eyebrow">YOUR NEXT CHAPTER · EVENT HORIZON</span><h1>Beyond the<br/><em>event horizon.</em></h1><p>A little universe of memories, curiosity and things still waiting to be discovered.</p></div><div className="world-hero-coordinate">GARGANTUA<br/><strong>01 : 04 : 09</strong><small>DEEP SPACE OBSERVATION</small></div></section>

  <section className="world-3d-panel">
   <div className="world-panel-title"><div><small>3D MEMORY FRAME</small><h2>Place a photo in your world.</h2></div><label className="world-upload">{uploading?"UPLOADING…":"＋ ADD PHOTO"}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} onChange={e=>{void upload(e.target.files?.[0]);e.currentTarget.value="";}}/></label></div>
   <div className="world-stage" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setPhotoPointer({x:Math.max(-1,Math.min(1,((e.clientX-r.left)/r.width-.5)*2)),y:Math.max(-1,Math.min(1,((e.clientY-r.top)/r.height-.5)*2))});}} onPointerLeave={()=>setPhotoPointer({x:0,y:0})}><div className="world-platform"><div className={`world-photo-frame ${photoZoomed?"is-cursor-zoomed":""}`} style={photoZoomed?{transform:`translate3d(${photoPointer.x*9}px,${photoPointer.y*7}px,0) scale(1.65)`}:undefined} onDoubleClick={e=>{e.stopPropagation();if(photo)setPhotoZoomed(v=>!v);}} title={photo?"Double-click to enlarge / restore":undefined}>{photo?<img src={photo} alt="Your uploaded memory"/>:<div className="world-empty-photo"><span>✧</span><strong>YOUR PHOTO</strong><small>Upload an image to display it here</small></div>}</div><div className="world-stage-ring"/></div><div className="world-stage-caption">{photoZoomed?"DOUBLE-CLICK TO RESTORE":"DOUBLE-CLICK PHOTO TO ENLARGE"} <span>· CURSOR FOLLOW</span></div></div>
   {saved&&<p className="world-feedback" role="status">{saved}</p>}
   <div className="world-gallery-head"><div><small>YOUR PRIVATE STORAGE</small><h3>Saved memories</h3></div><span>{gallery.length} PHOTOS</span></div>
   <div className="world-gallery">{galleryLoading?<p>Loading gallery…</p>:gallery.length?gallery.map(item=><article className="world-gallery-item" key={item.path}><button className="world-gallery-preview" onClick={()=>setPhoto(item.url)} aria-label={"Show "+item.name}><img src={item.url} alt={item.name}/></button><div><span>{item.name.replace(/^world-\d+-/,"")}</span><button onClick={()=>void deletePhoto(item.path)} disabled={deleting===item.path}>{deleting===item.path?"…":"DELETE"}</button></div></article>):<p className="world-gallery-empty">Your uploaded photos will appear here.</p>}</div>
  </section>

  <section className="world-monitor"><div className="world-monitor-top"><span>INSPIRATION MONITOR</span><span>DAILY MOTIVATION</span></div><div className="world-screen"><div className="world-anime-silhouette">✦</div><div className="world-quote"><small>KEEP MOVING FORWARD</small><h2>“Small steps every day<br/>create extraordinary journeys.”</h2><span>YOUR DAILY REMINDER</span></div></div></section>
  <section className="world-news"><div className="world-panel-title"><div><small>LIVE WORLD FEED</small><h2>What's happening today.</h2></div><span className="world-live">● INTERNATIONAL UPDATES</span></div><div className="world-news-grid">{loading?<p>Loading latest headlines…</p>:items.length?items.map(item=><a className="world-news-card" href={item.link} target="_blank" rel="noreferrer" key={item.link}><small>{item.category} · {item.source}</small><h3>{item.title}</h3><span>{item.date||"Latest"} ↗</span></a>):<p>News feed is temporarily unavailable.</p>}</div></section>
  <footer className="moaana-footer"><Link href="/moaana">← BACK TO MOAANA</Link><Link href="/">BACK TO HOME ↗</Link></footer>
 </main>;
}
