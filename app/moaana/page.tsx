import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { guestAction } from "@/lib/guest-server";
import VideoLibrary from "./video-library";
import GuestVideoLibrary from "../guest-video-library";

export default async function VideoPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const token=(await cookies()).get("univarc_guest")?.value;
    if(!token) redirect("/login");
    try {
      const [content, assets]=await Promise.all([guestAction(token,"content"),guestAction(token,"assets")]);
      return <GuestVideoLibrary userId={content.ownerId} initialVideos={assets.videos||[]}/>;
    } catch { redirect("/login"); }
  }
  return <VideoLibrary userId={user.id} />;
}
