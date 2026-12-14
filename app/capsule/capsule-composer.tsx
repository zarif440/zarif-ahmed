"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function CapsuleComposer({ userId }: { userId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function saveCapsule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") || "").trim().slice(0, 140);
    const body = String(data.get("body") || "").trim().slice(0, 12000);
    const openAt = String(data.get("open_at") || "");
    const file = data.get("photo");

    if (!title) { setFailed(true); setMessage("Please enter a capsule title."); return; }
    if (openAt && (!Number.isFinite(new Date(openAt).getTime()) || new Date(openAt).getTime() <= Date.now())) {
      setFailed(true); setMessage("Choose a future opening date and time."); return;
    }
    if (file instanceof File && file.size > 10 * 1024 * 1024) { setFailed(true); setMessage("Choose an image up to 10 MB."); return; }
    if (file instanceof File && file.size > 0 && !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setFailed(true); setMessage("Photo format must be JPG, PNG, WEBP or GIF."); return;
    }

    setBusy(true);
    setFailed(false);
    setMessage("Saving your capsule…");
    const supabase = createClient();
    let mediaPath: string | null = null;
    let entryId: string | null = null;

    try {
      if (file instanceof File && file.size > 0) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "") || "photo";
        mediaPath = userId + "/" + crypto.randomUUID() + "-" + safeName;
        const { error } = await supabase.storage.from("zarif-memories").upload(mediaPath, file, { contentType: file.type, upsert: false });
        if (error) throw new Error("Photo upload failed: " + error.message);
      }

      const normalizedOpenAt = openAt ? new Date(openAt).toISOString() : null;
      const { data: entry, error: entryError } = await supabase.from("personal_entries").insert({
        user_id: userId, kind: "capsule", title, body: "", open_at: normalizedOpenAt, media_path: null,
      }).select("id").single();
      if (entryError) throw new Error("Capsule record failed: " + entryError.message);
      if (!entry?.id) throw new Error("The database did not return a capsule ID.");
      entryId = entry.id;

      const { error: secretError } = await supabase.from("capsule_secrets").insert({
        entry_id: entryId, user_id: userId, body, media_path: mediaPath, open_at: normalizedOpenAt,
      });
      if (secretError) throw new Error("Sealing the message failed: " + secretError.message);

      form.reset();
      setFailed(false);
      setMessage("Capsule sealed successfully.");
      router.refresh();
    } catch (error) {
      if (entryId) await supabase.from("personal_entries").delete().eq("id", entryId).eq("user_id", userId);
      if (mediaPath) await supabase.storage.from("zarif-memories").remove([mediaPath]);
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "Could not save the capsule. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="capsule-composer-v2" onSubmit={saveCapsule}>
      <div className="capsule-composer-heading">
        <div><span className="capsule-v2-kicker">CREATE A NEW CAPSULE</span><h2>Save a moment for later.</h2></div>
        <span className="capsule-composer-symbol">✧</span>
      </div>
      <label className="capsule-field"><span>CAPSULE TITLE</span><input name="title" maxLength={140} placeholder="A note to my future self…" required /></label>
      <label className="capsule-field"><span>YOUR MESSAGE</span><textarea name="body" rows={5} maxLength={12000} placeholder="Write something you want your future self to remember…" /></label>
      <div className="capsule-composer-options">
        <label className="capsule-field capsule-photo-field"><span>ATTACH A PHOTO <small>OPTIONAL · UP TO 10 MB</small></span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" /></label>
        <label className="capsule-field capsule-open-field"><span>OPEN DATE <small>LEAVE EMPTY TO OPEN NOW</small></span><input name="open_at" type="datetime-local" /></label>
      </div>
      <div className="capsule-composer-footer"><p>Your capsule is private to your account.</p><button type="submit" disabled={busy}>{busy ? "SEALING…" : "SEAL THIS CAPSULE ↗"}</button></div>
      {message && <p className="capsule-compose-status" role="status" aria-live="polite" style={{ color: failed ? "#ff9b9b" : "inherit" }}>{message}</p>}
    </form>
  );
}
