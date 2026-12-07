"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const kinds = ["memory","story","capsule","journal","goal","project"] as const;
export async function createEntry(formData: FormData) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const kind = String(formData.get("kind") || "memory"); if (!kinds.includes(kind as typeof kinds[number])) throw new Error("Invalid entry type");
  const title = String(formData.get("title") || "").trim().slice(0,140); const body = String(formData.get("body") || "").trim().slice(0,12000);
  if (!title) throw new Error("A title is required");
  const date = String(formData.get("event_date") || ""); const openAt = String(formData.get("open_at") || "");
  const { error } = await supabase.from("personal_entries").insert({ user_id:user.id, kind, title, body, event_date:date || null, open_at:kind==="capsule" && openAt ? new Date(openAt).toISOString() : null });
  if (error) throw new Error("Could not save this entry."); revalidatePath("/");
}
export async function deleteEntry(formData: FormData) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/login");
  const id = String(formData.get("id") || ""); await supabase.from("personal_entries").delete().eq("id",id).eq("user_id",user.id); revalidatePath("/");
}
export async function signOut() { const supabase = await createClient(); await supabase.auth.signOut(); redirect("/login"); }
