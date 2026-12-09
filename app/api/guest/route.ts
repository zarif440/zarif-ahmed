import { NextRequest, NextResponse } from "next/server";
export async function POST(request:NextRequest){
 try{
  const body=await request.json();
  const r=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/functions/v1/guest-access",{method:"POST",headers:{"Content-Type":"application/json",apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},body:JSON.stringify({action:"redeem",code:String(body.code||"")}),cache:"no-store"});
  const data=await r.json();
  if(!r.ok||!data.ok||!data.token)return NextResponse.json({ok:false,message:data.message||"Invalid or expired guest code."},{status:403});
  const out=NextResponse.json({ok:true,expiresAt:data.expiresAt});
  out.cookies.set("univarc_guest",data.token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:24*60*60});
  return out;
 }catch{return NextResponse.json({ok:false,message:"Guest access service is temporarily unavailable."},{status:503});}
}