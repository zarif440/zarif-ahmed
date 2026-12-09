"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
type Photo = { id: string; title: string; path: string; url: string };
export default function GuestPhotoWorld({ initialPhotos }: { initialPhotos: Photo[] }) {
  const [items,setItems]=useState(initialPhotos); const [active,setActive]=useState(0);
  const [zoomed,setZoomed]=useState(false); const [uploading,setUploading]=useState(false); const [note,setNote]=useState("");
  const input=useRef<HTMLInputElement>(null);
  async function refresh(){const r=await fetch("/api/guest/assets",{cache:"no-store"});const d=await r.json();if(r.ok&&d.ok){setItems(d.photos||[]);setActive(0);}}
  async function add(event:React.ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0];event.target.value="";if(!file)return;
    if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)||file.size>10*1024*1024){setNote("Choose JPG, PNG, WEBP or GIF up to 10 MB.");return;}
    setUploading(true);setNote("Preparing secure upload…");
    try{
      const r=await fetch("/api/guest/assets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"sign-upload",type:"photo",name:file.name,mime:file.type})});
      const signed=await r.json();if(!r.ok||!signed.ok)throw new Error(signed.message||"Could not prepare upload.");
      const supabase=createClient();const {error}=await supabase.storage.from("zarif-memories").uploadToSignedUrl(signed.path,signed.token,file,{contentType:file.type,upsert:false});
      if(error)throw new Error(error.message);
      const title=file.name.replace(/\.[^.]+$/,"").slice(0,130)||"Photo memory";
      const saved=await fetch("/api/guest/assets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"register-photo",path:signed.path,title})});
      const result=await saved.json();if(!saved.ok||!result.ok)throw new Error(result.message||"Photo uploaded but could not be added to the gallery.");
      setNote("Photo added to the shared gallery.");await refresh();
    }catch(error){setNote(error instanceof Error?error.message:"Photo upload failed.");}
    finally{setUploading(false);}
  }
  const selected=items[active];
  return <main className="photo-world-page">
    <header className="photo-world-topbar"><Link href="/moaana" className="photo-world-nav">← BACK</Link><span className="photo-world-brand">PHOTO GALLERY</span><Link href="/capsule" className="photo-world-nav">NEXT →</Link></header>
    <div className="photo-world-actions"><span className="photo-world-brand">GUEST VIEW · NO DELETE ACCESS</span><button type="button" className="photo-world-add" onClick={()=>input.current?.click()} disabled={uploading}>{uploading?"ADDING…":"+ ADD PICTURE"}</button></div>
    <input ref={input} className="photo-world-file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={add} disabled={uploading}/>
    {note&&<p className="photo-world-upload-note" role="status">{note}</p>}
    <section className="photo-world-stage" aria-label="3D photo gallery">{items.length?items.map((photo,index)=>{const offset=(index-active+items.length)%items.length;const slot=offset===0?"photo-center":"photo-slot photo-slot-"+((offset-1)%10);return <button type="button" key={photo.id} className={"photo-world-frame "+slot+(zoomed&&offset===0?" photo-world-zoomed":"")} onClick={()=>{setActive(index);setZoomed(false);}} onDoubleClick={()=>{if(index===active)setZoomed(v=>!v);else setActive(index);}}><img src={photo.url} alt={photo.title} draggable={false}/><span>{photo.title}</span></button>;}):<div className="photo-world-empty"><span>＋</span><p>No pictures yet</p><button type="button" onClick={()=>input.current?.click()}>ADD PICTURE</button></div>}</section>
  </main>;
}
