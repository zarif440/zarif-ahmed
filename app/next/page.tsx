import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function NextPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("moaana_care")
    .select("page4_unlocked,is_fed")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data?.page4_unlocked || !data?.is_fed) redirect("/moaana");

  return (
    <main className="next-chapter-page">
      <div className="next-chapter-orbit">✦</div>
      <div className="moaana-eyebrow">PAGE 04 · UNLOCKED</div>
      <h1>You did it.<br/><em>Moaana is happy.</em></h1>
      <p>The next chapter of your personal universe is open. This space is ready for your next adventure.</p>
      <div className="next-chapter-card"><span>QUEST COMPLETE</span><strong>MOAANA'S FIRST MEAL</strong><small>Companion bond · Level 01</small></div>
      <Link href="/" className="next-page-button">BACK TO YOUR UNIVERSE <span>↗</span></Link>
      <Link href="/moaana" className="next-chapter-back">VISIT MOAANA AGAIN</Link>
    </main>
  );
}
