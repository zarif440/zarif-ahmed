import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MoaanaGame from "./moaana-game";

export default async function MoaanaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase
    .from("moaana_care")
    .select("feed_started_at,fed_at,is_fed,page4_unlocked")
    .eq("user_id", user.id)
    .maybeSingle();

  return <MoaanaGame userId={user.id} initialState={data ?? null} />;
}
