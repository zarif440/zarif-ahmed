import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isLogin = path.startsWith("/login");
  const isLoginAsset = path === "/univarc-login.html";
  const isChangePassword = path === "/change-password";
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ error: "Authentication is temporarily unavailable." }, { status: 503 });
  }

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies: any[]) {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user }, error } = await supabase.auth.getUser();

  // Guest sessions are no longer supported. Clear any old guest cookie so it
  // cannot override a valid signed-in owner session or show the guest interface.
  response.cookies.delete("univarc_guest");

  // The standalone login document is loaded inside /login as an iframe. It must be public;
  // redirecting it back to /login creates a recursive iframe and a blank black screen.
  if (!user && !isLogin && !isLoginAsset && !isChangePassword) {
    if (path.startsWith("/api/")) {
      return NextResponse.json({ error: error?.message || "Please sign in to continue." }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.cookies.delete("univarc_guest");
    return redirectResponse;
  }

  if (user && isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.cookies.delete("univarc_guest");
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
