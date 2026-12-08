import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createEntry, signOut } from "../actions";
import MemoryUploader from "../memory-uploader";
import PhotoGallery from "../photo-gallery";
export default async function CapsulePage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return null;
 const {data}=await supabase.from("personal_entries").select("*").eq("user_id",user.id).eq("kind","capsule").order("created_at",{ascending:false}).limit(100);
 const entries=data||[],now=Date.now(),opened=entries.filter(e=>!e.open_at||new Date(e.open_at).getTime()<=now),sealed=entries.filter(e=>e.open_at&&new Date(e.open_at).getTime()>now);
 return <main className="capsule-home"><header className="archive-top"><Link href="/" className="archive-brand">← BACK / HOME</Link><form action={signOut}><button className="archive-signout">SIGN OUT ↗</button></form></header>
 <section className="capsule-hero"><div className="eyebrow">PAGE 02 · A MESSAGE THROUGH TIME</div><h1>Digital <em>Time Capsule.</em></h1><p>Save photos, memories and messages for the future version of you.</p><div className="floating-orbs"><i>✦</i><i>◈</i><i>✧</i><i>●</i><i>✦</i></div></section>
 <nav className="universe-nav"><Link href="/">01 · OVERVIEW</Link><Link href="/moaana">02 · VIDEOS ↗</Link><Link href="/next">03 · 3D WORLD ↗</Link><Link className="nav-current" href="/capsule">04 · TIME CAPSULE</Link></nav>
 <section className="capsule-create"><div className="eyebrow">SEAL A MOMENT FOR LATER</div><h2>Place something inside.</h2><form action={createEntry} className="archive-entry-form"><input type="hidden" name="kind" value="capsule"/><input name="title" maxLength={140} placeholder="Give your capsule a name…" required/><textarea name="body" rows={4} placeholder="Write a message to your future self…"/><label className="capsule-date">OPEN ON <input type="datetime-local" name="open_at"/></label><button>SEAL MY CAPSULE ↗</button></form><MemoryUploader userId={user.id}/><p className="capsule-note">Photo memories can be added here. Video upload needs video-enabled private storage before it can be safely enabled.</p></section>
 <section className="capsule-collection"><div className="eyebrow">YOUR TIME COLLECTION</div><h2>Floating through time.</h2><div className="capsule-panels"><article><h3>✧ Ready to open</h3>{opened.length?opened.map(e=><div className="capsule-item" key={e.id}><strong>{e.title}</strong><p>{e.body}</p><small>OPENED · {e.open_at?new Date(e.open_at).toLocaleString():"ANYTIME"}</small></div>):<p className="capsule-note">No opened capsules yet.</p>}</article><article><h3>◈ Sealed for later</h3>{sealed.length?sealed.map(e=><div className="capsule-item sealed" key={e.id}><strong>{e.title}</strong><p>{e.body}</p><small>OPENS · {new Date(e.open_at!).toLocaleString()}</small></div>):<p className="capsule-note">Your future messages will wait here.</p>}</article></div><PhotoGallery paths={entries.filter(e=>e.media_path).map(e=>({path:e.media_path as string,title:e.title}))}/></section>
 <footer className="archive-footer">THE FUTURE WILL FIND THIS · ZARIF'S PRIVATE UNIVERSE</footer></main>;
}
