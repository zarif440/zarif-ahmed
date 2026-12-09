import { NextRequest, NextResponse } from "next/server";

async function callGuest(token: string, action: string, extra: Record<string, unknown> = {}) {
  const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/guest-access", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
    body: JSON.stringify({ action, token, ...extra }),
    cache: "no-store",
  });
  const data = await response.json();
  return { ok: response.ok && data.ok, data };
}
export async function GET(request: NextRequest) {
  const token = request.cookies.get("univarc_guest")?.value;
  if (!token) return NextResponse.json({ ok: false, message: "Guest session expired." }, { status: 401 });
  const result = await callGuest(token, "assets");
  return NextResponse.json(result.data, { status: result.ok ? 200 : 401 });
}
export async function POST(request: NextRequest) {
  const token = request.cookies.get("univarc_guest")?.value;
  if (!token) return NextResponse.json({ ok: false, message: "Guest session expired." }, { status: 401 });
  try {
    const body = await request.json();
    const action = String(body.action || "");
    if (!["sign-upload", "register-photo"].includes(action))
      return NextResponse.json({ ok: false, message: "This guest action is not allowed." }, { status: 403 });
    const result = await callGuest(token, action, {
      type: body.type, name: body.name, mime: body.mime, path: body.path, title: body.title,
    });
    return NextResponse.json(result.data, { status: result.ok ? 200 : 400 });
  } catch {
    return NextResponse.json({ ok: false, message: "Guest upload could not be prepared." }, { status: 400 });
  }
}
