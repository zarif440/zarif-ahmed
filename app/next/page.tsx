import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NextWorld from "./next-world";

export default async function NextPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("moaana_care").select("page4_unlocked,is_fed").eq("user_id", user.id).maybeSingle();
  if (!data?.page4_unlocked || !data?.is_fed) redirect("/moaana");
  return <NextWorld />;
}