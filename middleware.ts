import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

async function validGuest(token: string) {
  try {
    const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/guest-access", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      body: JSON.stringify({ action: "validate", token }),
      cache: "no-store",
    });
    return response.ok && (await response.json()).ok === true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get("univarc_guest")?.value;

  // Keep the login document, password recovery callback, and guest redemption reachable.
  // Password recovery must receive its query/hash callback before the user session exists.
  if (
    path === "/univarc-login.html" ||
    path === "/reset-password" ||
    (path === "/api/guest" && request.method === "POST")
  ) {
    return NextResponse.next();
  }

  if (token) {
    if (!(await validGuest(token))) {
      const redirect = NextResponse.redirect(new URL("/login", request.url));
      redirect.cookies.delete("univarc_guest");
      return redirect;
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      return NextResponse.json({ error: "Guest access is read-only." }, { status: 403 });
    }
    return NextResponse.next();
  }

  // The Univarc login document is loaded inside the login iframe.
  // It must stay public so the iframe does not redirect to /login recursively.
  if (request.nextUrl.pathname === "/univarc-login.html") {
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
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const isLogin = request.nextUrl.pathname.startsWith("/login");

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
