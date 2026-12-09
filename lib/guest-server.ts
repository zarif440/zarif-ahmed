export type GuestEntry = {
  id: string; kind: string; title: string; body: string | null;
  event_date: string | null; open_at: string | null; media_path: string | null; created_at: string;
};
export type GuestPhoto = { id: string; title: string; path: string; url: string };
export type GuestVideo = { path: string; name: string; url: string };

export async function guestAction(token: string, action: string, extra: Record<string, unknown> = {}) {
  const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/guest-access", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
    body: JSON.stringify({ action, token, ...extra }),
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.message || "Guest session expired.");
  return data;
}
