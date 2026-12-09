"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin || !event.data || event.data.type !== "univarc-auth") return;
      const send = (ok: boolean, message: string) => frame.current?.contentWindow?.postMessage({ type: "univarc-auth-result", ok, message }, window.location.origin);
      const supabase = createClient();
      if (event.data.action === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: String(event.data.email || ""), password: String(event.data.password || "") });
        if (error) { send(false, "Access denied. Check your email and passkey."); return; }
        window.location.replace("/");
      } else if (event.data.action === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(String(event.data.email || ""), { redirectTo: window.location.origin + "/login" });
        send(!error, error ? "Could not send reset email. Check the address." : "Passkey reset link sent to your email.");
      } else if (event.data.action === "guest") {
        try {
          const response = await fetch("/api/guest", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: String(event.data.code || "") }),
          });
          const data = await response.json();
          if (!response.ok || !data.ok) {
            send(false, data.message || "Invalid or already-used guest code.");
            return;
          }
          send(true, "Guest access granted.");
          window.location.replace("/");
        } catch {
          send(false, "Guest access service is unavailable.");
        }
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);
  return <iframe ref={frame} title="Univarc secure login" src="/univarc-login.html" style={{ position: "fixed", inset: 0, width: "100%", height: "100dvh", border: 0, background: "#050308" }} />;
}
