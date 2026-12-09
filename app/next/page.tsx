import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { guestAction } from "@/lib/guest-server";
import NextWorld from "./next-world";
import GuestPhotoWorld from "../guest-photo-world";

export default async function NextPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const token=(await cookies()).get("univarc_guest")?.value;
    if(!token) redirect("/login");
    try {
      const assets=await guestAction(token,"assets");
      return <GuestPhotoWorld initialPhotos={assets.photos||[]}/>;
    } catch { redirect("/login"); }
  }
  return <NextWorld />;
}
