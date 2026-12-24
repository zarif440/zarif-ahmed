"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const supabase = createClient();
    let signingIn = false;

    const handleMessage = async (event: MessageEvent) => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== window.location.origin ||
        !event.data ||
        event.data.type !== "univarc-auth"
      ) return;

      const send = (ok: boolean, message: string) =>
        frame.current?.contentWindow?.postMessage(
          { type: "univarc-auth-result", ok, message },
          window.location.origin
        );

      if (event.data.action === "prewarm") {
        router.prefetch("/");
        router.prefetch("/moaana");
        return;
      }

      if (event.data.action !== "signin" || signingIn) return;
      signingIn = true;

      try {
        const email = String(event.data.email || "").trim();
        const password = String(event.data.password || "");
        if (!email || !password) {
          send(false, "Enter both your email and passkey.");
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          const reason = error.message.toLowerCase();
          if (error.status === 402) {
            send(false, "Supabase has temporarily restricted this project due to an organization usage or billing limit. This is not a wrong-passkey error. The account owner must check Supabase Organization > Settings > Usage.");
          } else if (reason.includes("invalid login credentials")) {
            send(false, "Email or passkey is incorrect. Check the email spelling and try again.");
          } else if (reason.includes("email not confirmed")) {
            send(false, "This account's email has not been confirmed yet.");
          } else if (reason.includes("too many requests") || reason.includes("rate limit")) {
            send(false, "Too many sign-in attempts. Wait a few minutes and try again.");
          } else if (reason.includes("fetch") || reason.includes("network")) {
            send(false, "Connection to the secure sign-in service failed. Check your internet and retry.");
          } else {
            send(false, "Sign-in could not be completed. Please try again.");
          }
          return;
        }

        const { data: verified, error: verifyError } = await supabase.auth.getUser();
        if (verifyError || !verified.user || !data.session) {
          send(false, "Your sign-in was accepted, but the secure session did not finish saving. Please retry.");
          return;
        }

        window.location.replace("/");
      } catch {
        send(false, "A connection problem interrupted sign-in. Please try again.");
      } finally {
        signingIn = false;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [router]);

  return (
    <>
      <style>{`
        .univarc-login-frame {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100dvh;
          border: 0;
          background: #050308;
        }
        @media (min-width: 675px) {
          .univarc-login-frame {
            width: 133.333333vw;
            height: 133.333333dvh;
            transform: scale(0.75);
            transform-origin: top left;
          }
        }
      `}</style>
      <iframe
        ref={frame}
        title="Univarc secure login"
        src="/univarc-login.html"
        className="univarc-login-frame"
      />
    </>
  );
}
