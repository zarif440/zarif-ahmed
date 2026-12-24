"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);
  const [recovery, setRecovery] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;\n    let signingIn = false;

    // Supabase completes the recovery callback and emits PASSWORD_RECOVERY.
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && event === "PASSWORD_RECOVERY" && session) {
        setRecovery(true);
        setMessage("");
      }
    });

    // Also cover the case where the session is ready before the listener is attached.
    supabase.auth.getSession().then(({ data, error }) => {
      const hasAuthCode = new URLSearchParams(window.location.search).has("code");
      if (active && !error && data.session && hasAuthCode) setRecovery(true);
    });

    const handleMessage = async (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== window.location.origin || !event.data || event.data.type !== "univarc-auth") return;
      const send = (ok: boolean, text: string) => frame.current?.contentWindow?.postMessage({ type: "univarc-auth-result", ok, message: text }, window.location.origin);
      if (event.data.action === "prewarm") {
        // Warm only public app routes/chunks. Private media remains behind password authentication.
        router.prefetch("/");
        router.prefetch("/moaana");
      } else if (event.data.action === "signin") {
        if (signingIn) return;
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
            if (reason.includes("invalid login credentials")) {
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

          // Confirm that Supabase has persisted a usable session before navigating.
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
      } else if (event.data.action === "reset") {
        const email = String(event.data.email || "").trim();
        if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) {
          send(false, "Enter a valid email address and try again.");
          return;
        }
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            // This exact URL must also be present in Supabase Auth's redirect allow list.
            redirectTo: "https://zarifahmed.vercel.app/reset-password",
          });
          if (error) {
            const reason = error.message.toLowerCase();
            if (reason.includes("rate limit") || reason.includes("too many")) {
              send(false, "Too many reset requests. Wait a while, then try once more.");
            } else if (reason.includes("redirect") || reason.includes("url")) {
              send(false, "Password reset redirect is not allowed yet. Site authentication settings need an update.");
            } else if (reason.includes("email") || reason.includes("smtp") || reason.includes("provider")) {
              send(false, "Email delivery is not configured for this address yet. The site's email service needs setup.");
            } else {
              send(false, "We couldn't request a reset email right now. Please try again later.");
            }
            return;
          }
          // Supabase intentionally returns success for unknown addresses to prevent account enumeration.
          send(true, "If this email belongs to an account, a reset link has been requested. Check Inbox and Spam.");
        } catch {
          send(false, "Connection problem while requesting the reset email. Please try again.");
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  async function saveNewPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (newPassword.length < 8) {
      setMessage("Use at least 8 characters for your new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage("The two passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setSaved(true);
      setMessage("Your new password has been saved. You can now sign in.");
      await supabase.auth.signOut();
    } catch {
      setMessage("This reset link may have expired. Return to Login and request a fresh link.");
    } finally {
      setSaving(false);
    }
  }

  if (recovery) {
    const panelStyle = {
      minHeight: "100dvh",
      display: "grid",
      placeItems: "center",
      padding: 24,
      color: "#fff6ee",
      background: "radial-gradient(ellipse at 50% 20%, rgba(255,145,75,.16), transparent 38%), #050308",
      fontFamily: "system-ui, sans-serif",
    } as const;
    const cardStyle = {
      width: "min(100%, 440px)",
      padding: 32,
      border: "1px solid rgba(255,190,130,.28)",
      borderRadius: 26,
      background: "rgba(20,12,8,.76)",
      boxShadow: "0 24px 80px rgba(0,0,0,.5)",
    } as const;
    const inputStyle = {
      width: "100%",
      padding: 15,
      borderRadius: 12,
      border: "1px solid rgba(255,190,130,.3)",
      background: "rgba(55,32,16,.5)",
      color: "#fff6ee",
    } as const;

    return (
      <main style={panelStyle}>
        <section style={cardStyle}>
          <p style={{ color: "#ffb26b", letterSpacing: ".28em", fontSize: 11, textTransform: "uppercase" }}>Univarc · Secure Access</p>
          <h1 style={{ fontSize: 30, fontWeight: 400, margin: "12px 0" }}>Set a new password</h1>
          <p style={{ color: "#cdb8a4", lineHeight: 1.6 }}>Choose a new password for your Univarc account. Keep it private.</p>
          <form onSubmit={saveNewPassword} style={{ display: "grid", gap: 14, marginTop: 24 }}>
            <label style={{ display: "grid", gap: 8, color: "#cdb8a4", fontSize: 13 }}>
              New password
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
                disabled={saving || saved}
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 8, color: "#cdb8a4", fontSize: 13 }}>
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
                disabled={saving || saved}
                style={inputStyle}
              />
            </label>
            <button
              type="submit"
              disabled={saving || saved}
              style={{ marginTop: 8, padding: 16, border: 0, borderRadius: 13, background: "linear-gradient(135deg,#e07a35,#f2a65a)", color: "#1a0d05", fontWeight: 700, cursor: "pointer" }}
            >
              {saving ? "Saving…" : "Save new password"}
            </button>
          </form>
          {message ? <p role="status" style={{ color: saved ? "#4be3a0" : "#ffb26b", lineHeight: 1.5, marginTop: 18 }}>{message}</p> : null}
          {saved ? (
            <button onClick={() => window.location.replace("/login")} style={{ marginTop: 12, padding: "12px 16px", borderRadius: 10, border: "1px solid rgba(255,190,130,.3)", background: "transparent", color: "#ffc48a", cursor: "pointer" }}>
              Return to login
            </button>
          ) : null}
        </section>
      </main>
    );
  }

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

        /* Recreate the 75% browser-zoom layout inside the login frame,
           while the browser itself remains at 100%. */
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
