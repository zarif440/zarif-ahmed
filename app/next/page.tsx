import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NextWorld from "./next-world";

export default async function NextPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <NextWorld />;
}
