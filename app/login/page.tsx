"use client";
import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
export default function LoginPage(){
 const frame=useRef<HTMLIFrameElement>(null);
 useEffect(()=>{const supabase=createClient();let signingIn=false;
 const handleMessage=async(event:MessageEvent)=>{
  if(event.source!==frame.current?.contentWindow||event.origin!==window.location.origin||!event.data||event.data.type!=="univarc-auth")return;
  const send=(ok:boolean,message:string)=>frame.current?.contentWindow?.postMessage({type:"univarc-auth-result",ok,message},window.location.origin);
  if(event.data.action==="signin"){if(signingIn)return;signingIn=true;try{const{error}=await supabase.auth.signInWithPassword({email:String(event.data.email||"").trim(),password:String(event.data.password||"")});if(error){send(false,"Access denied. Check your email and passkey.");return;}window.location.replace("/");}catch{send(false,"Connection problem. Please try again.");}finally{signingIn=false;}}
  else if(event.data.action==="reset"){const{error}=await supabase.auth.resetPasswordForEmail(String(event.data.email||""),{redirectTo:window.location.origin+"/reset-password"});send(!error,error?"Could not send reset email. Check the address.":"Passkey reset link sent to your email.");}
  else if(event.data.action==="guest"){try{const r=await fetch("/api/guest",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:String(event.data.code||"")})});const data=await r.json();if(!r.ok||!data.ok){send(false,data.message||"Invalid or already-used guest code.");return;}send(true,"Guest access granted.");window.location.replace("/guest");}catch{send(false,"Guest access service is unavailable.");}}
 };
 window.addEventListener("message",handleMessage);return()=>window.removeEventListener("message",handleMessage);
 },[]);
 return <iframe ref={frame} title="Univarc secure login" src="/univarc-login.html" style={{position:"fixed",inset:0,width:"100%",height:"100dvh",border:0,background:"#050308"}}/>;
}