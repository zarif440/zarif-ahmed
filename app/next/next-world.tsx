import { createClient } from "@/lib/supabase/server";
import NextWorld from "./photo-world";

export default async function NextPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("personal_entries")
    .select("id,media_path,title")
    .eq("user_id", user.id)
    .eq("kind", "memory")
    .not("media_path", "is", null)
    .order("created_at", { ascending: false })
    .limit(40);

  const photos = (data || [])
    .filter((entry) => !!entry.media_path)
    .map((entry) => ({
      id: entry.id as string,\n      path: entry.media_path as string,
      title: entry.title || "Memory",
    }));

  return <NextWorld photos={photos} userId={user.id} />;
}
