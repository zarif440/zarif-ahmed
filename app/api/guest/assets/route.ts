import { NextRequest, NextResponse } from "next/server";

type GuestResult = {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
};

async function callGuest(
  token: string,
  action: string,
  extra: Record<string, unknown> = {}
): Promise<GuestResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return { ok: false, status: 503, data: { ok: false, message: "Guest upload service is unavailable." } };
  }

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/guest-access`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: anonKey },
      body: JSON.stringify({ action, token, ...extra }),
      cache: "no-store",
    });

    let data: Record<string, unknown>;
    try {
      data = await response.json();
    } catch {
      data = { ok: false, message: "Guest service returned an invalid response." };
    }

    return {
      ok: response.ok && data.ok === true,
      status: response.status,
      data,
    };
  } catch {
    return { ok: false, status: 503, data: { ok: false, message: "Guest service is temporarily unavailable." } };
  }
}

function responseStatus(result: GuestResult) {
  if (result.ok) return 200;
  if (result.status === 401 || result.status === 403) return 401;
  if (result.status >= 500 || result.status === 429 || result.status === 0) return 503;
  return 400;
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get("univarc_guest")?.value;
  if (!token) {
    return NextResponse.json({ ok: false, message: "Guest session expired." }, { status: 401 });
  }

  const result = await callGuest(token, "assets");
  return NextResponse.json(result.data, {
    status: responseStatus(result),
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("univarc_guest")?.value;
  if (!token) {
    return NextResponse.json({ ok: false, message: "Guest session expired." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = String(body?.action || "");
    if (!["sign-upload", "register-photo"].includes(action)) {
      return NextResponse.json(
        { ok: false, message: "This guest action is not allowed." },
        { status: 403 }
      );
    }

    const result = await callGuest(token, action, {
      type: body.type,
      name: body.name,
      mime: body.mime,
      path: body.path,
      title: body.title,
    });

    return NextResponse.json(result.data, {
      status: responseStatus(result),
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Guest upload request was invalid." },
      { status: 400 }
    );
  }
}
