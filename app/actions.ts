"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const kinds = ["memory", "story", "capsule", "journal", "goal", "project", "profile"] as const;

export async function createEntry(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const kind = String(formData.get("kind") || "memory");
  if (!kinds.includes(kind as typeof kinds[number])) throw new Error("Invalid entry type");

  const title = String(formData.get("title") || "").trim().slice(0, 140);
  let body = String(formData.get("body") || "").trim().slice(0, 12000);

  if (kind === "profile") {
    body = JSON.stringify({
      class_name: String(formData.get("class_name") || "").slice(0, 80),
      birthday: String(formData.get("birthday") || "").slice(0, 20),
      birth_place: String(formData.get("birth_place") || "").slice(0, 120),
      college_end: String(formData.get("college_end") || "").slice(0, 4),
      university_end: String(formData.get("university_end") || "").slice(0, 4),
    });
  }

  if (!title) throw new Error("A title is required");

  const date = String(formData.get("event_date") || "");
  const openAtInput = String(formData.get("open_at") || "");
  let openAt: string | null = null;
  if (kind === "capsule" && openAtInput) {
    const parsedOpenAt = new Date(openAtInput);
    if (Number.isNaN(parsedOpenAt.getTime())) throw new Error("Choose a valid capsule opening date.");
    openAt = parsedOpenAt.toISOString();
  }

  const entry = {
    user_id: user.id,
    kind,
    title,
    body,
    event_date: date || null,
    open_at: openAt,
  };

  if (kind === "profile") {
    // Update the existing profile instead of deleting it before inserting a replacement.
    const { data: existing, error: lookupError } = await supabase
      .from("personal_entries")
      .select("id")
      .eq("user_id", user.id)
      .eq("kind", "profile")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lookupError) throw new Error("Could not load your existing profile.");
    const result = existing
      ? await supabase.from("personal_entries").update(entry).eq("id", existing.id).eq("user_id", user.id)
      : await supabase.from("personal_entries").insert(entry);
    if (result.error) throw new Error("Could not save your profile.");
  } else {
    const { error } = await supabase.from("personal_entries").insert(entry);
    if (error) throw new Error("Could not save this entry.");
  }

  revalidatePath("/");
  if (kind === "capsule") revalidatePath("/capsule");
}

export async function deleteEntry(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const id = String(formData.get("id") || "");
  if (!id) return;

  const { data: entry } = await supabase
    .from("personal_entries")
    .select("media_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (entry?.media_path) {
    const { error: storageError } = await supabase.storage.from("zarif-memories").remove([entry.media_path]);
    if (storageError) throw new Error("Could not delete the attached photo.");
  }

  const { error } = await supabase
    .from("personal_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error("Could not delete this entry.");

  revalidatePath("/");
  revalidatePath("/capsule");
}

export async function deletePhoto(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const id = String(formData.get("id") || "");
  if (!id) return;

  const { data: photo, error: lookupError } = await supabase
    .from("personal_entries")
    .select("media_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("kind", "memory")
    .single();

  if (lookupError || !photo?.media_path) return;

  const { error: storageError } = await supabase.storage.from("zarif-memories").remove([photo.media_path]);
  if (storageError) throw new Error("Could not delete the photo file.");

  const { error: deleteError } = await supabase
    .from("personal_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (deleteError) throw new Error("Photo file deleted, but its archive entry could not be removed.");

  revalidatePath("/");
  revalidatePath("/next");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
