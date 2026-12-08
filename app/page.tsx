import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createEntry, deleteEntry, signOut } from "./actions";
import MemoryUploader from "./memory-uploader";
import PhotoGallery from "./photo-gallery";

export default async function Home() {
 const supabase=await createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user)return null;
 const {data}=await supabase.from("personal_entries").select("*").eq("user_id",user.id).eq("kind","memory").order("created_at",{ascending:false}).limit(100);
 const memories=data||[];
 return <main className="archive-home">
  <header className="archive-top"><Link href="/" className="archive-brand">✦ ZARIF <small>PERSONAL UNIVERSE</small></Link><form action={signOut}><button className="archive-signout">SIGN OUT ↗</button></form></header>
  <section className="archive-hero"><div className="eyebrow">PAGE 01 · YOUR PRIVATE WORLD</div><h1>Memory <em>Archive.</em></h1><p>A home for the moments you never want to lose.</p><div className="archive-count"><strong>{memories.length.toString().padStart(2,"0")}</strong><span>MEMORIES KEPT</span></div></section>
  <nav className="universe-nav"><Link className="nav-current" href="/">01 · MEMORY ARCHIVE</Link><Link href="/capsule">02 · TIME CAPSULE ↗</Link><Link href="/moaana">03 · MOAANA ↗</Link></nav>
  <section className="archive-add"><div><div className="eyebrow">SAVE A MOMENT</div><h2>Add to your archive</h2><p>Write a memory or keep a photo from a day worth remembering.</p></div>
   <form action={createEntry} className="archive-entry-form"><input type="hidden" name="kind" value="memory"/><input name="title" maxLength={140} placeholder="Memory title…" required/><textarea name="body" rows={3} placeholder="What do you want to remember?"/><button>SAVE MEMORY ↗</button></form>
   <MemoryUploader userId={user.id}/>
  </section>
  <section className="archive-list"><div className="eyebrow">YOUR COLLECTION</div><h2>Little moments, kept forever.</h2>
   {memories.length===0?<div className="archive-empty">Your archive is waiting for its first memory.</div>:<div className="archive-cards">{memories.map(m=><article className="archive-memory" key={m.id}><span>{m.event_date||new Date(m.created_at).toLocaleDateString()}</span><h3>{m.title}</h3><p>{m.body}</p><form action={deleteEntry}><input type="hidden" name="id" value={m.id}/><button className="delete-entry">REMOVE</button></form></article>)}</div>}
   <PhotoGallery paths={memories.filter(m=>m.media_path).map(m=>({path:m.media_path as string,title:m.title}))}/>
  </section>
  <footer className="archive-footer">YOUR STORY IS STILL UNFOLDING · ZARIF'S PRIVATE UNIVERSE</footer>
 </main>;
}
