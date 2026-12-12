import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import VideoLibrary from "./video-library";

export default async function VideoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <VideoLibrary userId={user.id} />;
}
