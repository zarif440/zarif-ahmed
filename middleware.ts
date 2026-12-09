import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

async function validGuest(token: string): Promise<"valid" | "invalid" | "unavailable"> {
  try {
    const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/guest-access", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      body: JSON.stringify({ action: "validate", token }),
      cache: "no-store",
    });
    if (response.status >= 500 || response.status === 429) return "unavailable";
    if (response.status === 401 || response.status === 403) return "invalid";
    if (!response.ok) return "unavailable";
    return (await response.json()).ok === true ? "valid" : "invalid";
  } catch { return "unavailable"; }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get("univarc_guest")?.value;

  if (path === "/univarc-login.html" || path === "/reset-password" ||
      (path === "/api/guest" && request.method === "POST")) return NextResponse.next();

  if (token) {
    const status = await validGuest(token);
    if (status === "invalid") {
      const redirect = NextResponse.redirect(new URL("/login", request.url));
      redirect.cookies.delete("univarc_guest");
      return redirect;
    }
    if (path === "/api/guest/assets" && request.method === "POST") {
      const response = NextResponse.next();
      if (status === "valid") response.cookies.set("univarc_guest", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 24 * 60 * 60 });
      return response;
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method))
      return NextResponse.json({ error: "Guest access does not allow edits or deletions." }, { status: 403 });
    const response = NextResponse.next();
    if (status === "valid") response.cookies.set("univarc_guest", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 24 * 60 * 60 });
    return response;
  }

  if (path === "/univarc-login.html") return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies: any[]) {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    } }
  );
  const { data: { user } } = await supabase.auth.getUser();
  const isLogin = path.startsWith("/login");
  if (!user && !isLogin) { const url=request.nextUrl.clone(); url.pathname="/login"; return NextResponse.redirect(url); }
  if (user && isLogin) { const url=request.nextUrl.clone(); url.pathname="/"; return NextResponse.redirect(url); }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
