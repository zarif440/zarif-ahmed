"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ChangePasswordPage() {
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!email.trim() || !currentPassword) {
      setMessage("Enter your account email and current passkey.");
      return;
    }
    if (newPassword.length < 8) {
      setMessage("Your new passkey must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage("The new passkeys do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setMessage("Choose a different passkey from your current one.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();

      // Verify ownership by signing in with the current credentials first.
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: currentPassword,
      });

      if (signInError) {
        const reason = signInError.message.toLowerCase();
        if (reason.includes("too many") || reason.includes("rate limit")) {
          throw new Error("Too many attempts. Please wait a little and try again.");
        }
        if (reason.includes("email not confirmed")) {
          throw new Error("This account email has not been confirmed.");
        }
        throw new Error("The account email or current passkey is incorrect.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) {
        throw new Error(updateError.message || "The new passkey could not be saved.");
      }

      await supabase.auth.signOut();
      setDone(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Your new passkey has been saved. Sign in with it to check.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "15px 16px",
    borderRadius: 13,
    border: "1px solid rgba(255,190,130,.28)",
    background: "rgba(55,32,16,.48)",
    color: "#fff6ee",
    outline: "none",
    fontSize: 15,
  } as const;

  return (
    <main style={{
      minHeight: "100dvh",
      display: "grid",
      placeItems: "center",
      padding: 22,
      color: "#fff6ee",
      background: "radial-gradient(ellipse at 50% 12%, rgba(255,145,75,.18), transparent 42%), radial-gradient(ellipse at 85% 90%, rgba(85,58,150,.12), transparent 38%), #050308",
      fontFamily: "system-ui, sans-serif",
    }}>
      <section style={{
        width: "min(100%, 460px)",
        padding: "30px 26px",
        border: "1px solid rgba(255,190,130,.28)",
        borderRadius: 25,
        background: "rgba(20,12,8,.78)",
        boxShadow: "0 24px 80px rgba(0,0,0,.5)",
        backdropFilter: "blur(18px)",
      }}>
        <p style={{ color: "#ffb26b", letterSpacing: ".25em", fontSize: 11, textTransform: "uppercase", margin: 0 }}>
          UNIVARC · SECURE ACCESS
        </p>
        <h1 style={{ fontSize: 30, fontWeight: 400, margin: "12px 0 7px" }}>
          Change <span style={{ color: "#ffb26b" }}>Passkey</span>
        </h1>
        <p style={{ color: "#cdb8a4", lineHeight: 1.6, margin: "0 0 22px" }}>
          Verify your current passkey, then choose a new one. No reset email will be sent.
        </p>

        {done ? (
          <div role="status" style={{
            padding: 17,
            border: "1px solid rgba(75,227,160,.35)",
            borderRadius: 15,
            background: "rgba(75,227,160,.07)",
            color: "#b8f5d9",
            lineHeight: 1.6,
          }}>
            {message}
            <Link href="/login" style={{
              display: "block",
              marginTop: 16,
              padding: 14,
              borderRadius: 12,
              textAlign: "center",
              textDecoration: "none",
              background: "linear-gradient(135deg,#e07a35,#f2a65a)",
              color: "#1a0d05",
              fontWeight: 700,
            }}>
              Go to login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 13 }}>
            <label style={{ display: "grid", gap: 7, color: "#cdb8a4", fontSize: 12, letterSpacing: ".08em" }}>
              ACCOUNT EMAIL
              <input
                type="email"
                autoComplete="username"
                inputMode="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your account email"
                disabled={busy}
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 7, color: "#cdb8a4", fontSize: 12, letterSpacing: ".08em" }}>
              CURRENT PASSKEY
              <input
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                placeholder="Enter current passkey"
                disabled={busy}
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 7, color: "#cdb8a4", fontSize: 12, letterSpacing: ".08em" }}>
              NEW PASSKEY
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="At least 8 characters"
                disabled={busy}
                style={inputStyle}
              />
            </label>
            <label style={{ display: "grid", gap: 7, color: "#cdb8a4", fontSize: 12, letterSpacing: ".08em" }}>
              CONFIRM NEW PASSKEY
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter the new passkey again"
                disabled={busy}
                style={inputStyle}
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              style={{
                marginTop: 6,
                padding: 16,
                border: 0,
                borderRadius: 13,
                background: "linear-gradient(135deg,#e07a35,#f2a65a)",
                color: "#1a0d05",
                fontWeight: 700,
                letterSpacing: ".08em",
                cursor: busy ? "wait" : "pointer",
              }}
            >
              {busy ? "CHECKING & SAVING…" : "VERIFY & CHANGE PASSKEY"}
            </button>

            {message ? (
              <p role="alert" style={{ color: "#ff9a8b", lineHeight: 1.5, margin: "4px 0 0", fontSize: 13 }}>
                {message}
              </p>
            ) : null}
          </form>
        )}

        <p style={{ margin: "22px 0 0", textAlign: "center" }}>
          <Link href="/login" style={{ color: "#ffc48a", textDecoration: "none", fontSize: 13 }}>
            Back to login
          </Link>
        </p>
        <p style={{ margin: "16px 0 0", color: "#8f7d6c", fontSize: 11, textAlign: "center", lineHeight: 1.5 }}>
          Your passkeys are sent only to the secure sign-in service. Never share them in chat.
        </p>
      </section>
    </main>
  );
}
