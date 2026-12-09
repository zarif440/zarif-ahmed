import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

async function validGuest(token: string) {
  try {
    const r = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/guest-access", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      body: JSON.stringify({ action: "validate", token }),
      cache: "no-store",
    });
    return r.ok && (await r.json()).ok === true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (path === "/univarc-login.html") return NextResponse.next();
  if (path === "/api/guest" && request.method === "POST") return NextResponse.next();

  const token = request.cookies.get("univarc_guest")?.value;

  if (token) {
    if (!(await validGuest(token))) {
      const out = NextResponse.redirect(new URL("/login", request.url));
      out.cookies.delete("univarc_guest");
      return out;
    }

    // Guest sessions can browse every page, but cannot submit forms or mutate data.
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      return NextResponse.json({ error: "Guest access is read-only." }, { status: 403 });
    }

    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies: any[]) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser();
  const isLogin = path.startsWith("/login");

  if (!user && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  if (user && isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
