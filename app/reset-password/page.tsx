"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    // The Supabase browser client exchanges the recovery callback and emits
    // PASSWORD_RECOVERY once the recovery session has been established.
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && event === "PASSWORD_RECOVERY" && session) {
        setReady(true);
        setMessage("");
      }
    });

    const hasRecoveryCallback = () => {
      const url = new URL(window.location.href);
      return url.searchParams.has("code") ||
        url.searchParams.get("type") === "recovery" ||
        window.location.hash.includes("type=recovery");
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (active && !error && data.session && hasRecoveryCallback()) {
        setReady(true);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (password.length < 8) {
      setMessage("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirm) {
      setMessage("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      setMessage("Your new password has been saved. You can now sign in.");
      await supabase.auth.signOut();
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      setMessage(reason || "This reset link may have expired. Request a fresh link from Login.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{
      minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24,
      color: "#fff6ee",
      background: "radial-gradient(ellipse at 50% 20%, rgba(255,145,75,.16), transparent 38%), #050308",
      fontFamily: "system-ui, sans-serif"
    }}>
      <section style={{
        width: "min(100%, 440px)", padding: 32,
        border: "1px solid rgba(255,190,130,.28)", borderRadius: 26,
        background: "rgba(20,12,8,.76)", boxShadow: "0 24px 80px rgba(0,0,0,.5)"
      }}>
        <p style={{ color: "#ffb26b", letterSpacing: ".28em", fontSize: 11, textTransform: "uppercase" }}>
          Univarc · Secure Access
        </p>
        <h1 style={{ fontSize: 30, fontWeight: 400, margin: "12px 0" }}>Set a new password</h1>
        <p style={{ color: "#cdb8a4", lineHeight: 1.6 }}>
          Choose a new password for your Univarc account.
        </p>

        {!ready && !success ? (
          <p role="status" style={{ color: "#ffb26b", marginTop: 24, lineHeight: 1.6 }}>
            This page needs to be opened from the password-reset email link. If the link is old, request a fresh one from Login.
          </p>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14, marginTop: 24 }}>
          <label style={{ display: "grid", gap: 8, color: "#cdb8a4", fontSize: 13 }}>
            New password
            <input
              type="password" autoComplete="new-password" value={password}
              onChange={(event) => setPassword(event.target.value)} minLength={8}
              required disabled={!ready || busy || success}
              style={{ padding: 15, borderRadius: 12, border: "1px solid rgba(255,190,130,.3)", background: "rgba(55,32,16,.5)", color: "#fff6ee" }}
            />
          </label>
          <label style={{ display: "grid", gap: 8, color: "#cdb8a4", fontSize: 13 }}>
            Confirm new password
            <input
              type="password" autoComplete="new-password" value={confirm}
              onChange={(event) => setConfirm(event.target.value)} minLength={8}
              required disabled={!ready || busy || success}
              style={{ padding: 15, borderRadius: 12, border: "1px solid rgba(255,190,130,.3)", background: "rgba(55,32,16,.5)", color: "#fff6ee" }}
            />
          </label>
          <button
            type="submit" disabled={!ready || busy || success}
            style={{ marginTop: 8, padding: 16, border: 0, borderRadius: 13, background: "linear-gradient(135deg,#e07a35,#f2a65a)", color: "#1a0d05", fontWeight: 700, cursor: "pointer" }}
          >
            {busy ? "Saving…" : "Save new password"}
          </button>
        </form>

        {message ? (
          <p role="status" style={{ color: success ? "#4be3a0" : "#ffb26b", lineHeight: 1.5, marginTop: 18 }}>
            {message}
          </p>
        ) : null}

        <p style={{ marginTop: 24 }}>
          <Link href="/login" style={{ color: "#ffc48a" }}>Back to login</Link>
        </p>
      </section>
    </main>
  );
}
