"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

type CareState = {
  feed_started_at: string | null;
  fed_at: string | null;
  is_fed: boolean;
  page4_unlocked: boolean;
};

const MEAL_DURATION = 12_000;

export default function MoaanaGame({ userId, initialState }: { userId: string; initialState: CareState | null }) {
  const [feedStartedAt, setFeedStartedAt] = useState(initialState?.feed_started_at ?? null);
  const [isFed, setIsFed] = useState(initialState?.is_fed ?? false);
  const [unlocked, setUnlocked] = useState(initialState?.page4_unlocked ?? false);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [bubble, setBubble] = useState(initialState?.is_fed ? "Thank you for feeding me! 💗" : "I’m hungry… meow meow! 🥺");
  const [talkCount, setTalkCount] = useState(0);
  const [sleeping, setSleeping] = useState(false);
  const [lastAction, setLastAction] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!(feedStartedAt && !isFed) && Date.now() - lastAction > 30000) setSleeping(true);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [feedStartedAt, isFed, lastAction]);
  const finishing = useRef(false);

  function playMeow() {
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(520, ctx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
      oscillator.frequency.exponentialRampToValueAtTime(390, ctx.currentTime + 0.42);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.48);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.5);
      oscillator.onended = () => void ctx.close();
    } catch { /* Audio may be blocked until the visitor interacts. */ }
  }

  useEffect(() => {
    if (!initialState?.is_fed) playMeow();
  // Play Moaana's greeting meow when the page opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!feedStartedAt || isFed) return;
    let active = true;
    const finishMeal = async () => {
      if (finishing.current) return;
      finishing.current = true;
      const supabase = createClient();
      const now = new Date().toISOString();
      const { error } = await supabase.from("moaana_care").update({
        is_fed: true,
        page4_unlocked: true,
        fed_at: now,
        updated_at: now,
      }).eq("user_id", userId);
      if (!active) return;
      if (error) {
        finishing.current = false;
        setMessage("Moaana has finished eating, but saving her progress failed. Please refresh and try again.");
        return;
      }
      setRemaining(0);
      setIsFed(true);
      setUnlocked(true);
      setMessage("Purrfect! Moaana is full and happy. Page 4 is now unlocked.");
      setBubble("Thank you for feeding me! That was yummy! 💗");
    };
    const tick = () => {
      const elapsed = Date.now() - new Date(feedStartedAt).getTime();
      const left = Math.max(0, MEAL_DURATION - elapsed);
      setRemaining(left);
      if (left === 0) void finishMeal();
    };
    tick();
    const timer = window.setInterval(tick, 200);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [feedStartedAt, isFed, userId]);

  async function startFeeding() {
    if (busy || isFed || feedStartedAt) return;
    setBusy(true);
    setMessage("");
    const started = new Date().toISOString();
    const supabase = createClient();
    const { error } = await supabase.from("moaana_care").upsert({
      user_id: userId,
      feed_started_at: started,
      is_fed: false,
      page4_unlocked: false,
      updated_at: started,
    }, { onConflict: "user_id" });
    setBusy(false);
    if (error) {
      setMessage("Couldn't save Moaana's meal. Please try again.");
      return;
    }
    finishing.current = false;
    setFeedStartedAt(started);
    setRemaining(MEAL_DURATION);
    setMessage("Moaana is enjoying her meal. Stay with her until the bowl is empty!");
    setBubble("Nom nom… yummy food! 😽");
  }

  const eating = Boolean(feedStartedAt) && !isFed;
  const progress = isFed ? 100 : eating ? Math.min(100, ((MEAL_DURATION - remaining) / MEAL_DURATION) * 100) : 0;
  const seconds = Math.ceil(remaining / 1000);

  function talkToMoaana() {
    playMeow();
    const lines = isFed
      ? ["Thank you for taking care of me! 💗", "I’m so happy now. Prrrr… 😻", "Can we play a little more? ✨"]
      : eating
        ? ["Nom nom nom… this is yummy! 😽", "Just a little more…", "I love my food! 💕"]
        : ["I’m hungry… meow meow! 🥺", "Can I have some food, please?", "Meee-ow! My tummy is empty!"];
    setBubble(lines[talkCount % lines.length]);
    setTalkCount((n) => n + 1);
  }

  return (
    <main className="moaana-page">
      <div className="moaana-stars" aria-hidden="true"><i>✦</i><i>·</i><i>✧</i><i>·</i><i>✦</i><i>·</i><i>✧</i></div>
      <header className="moaana-topbar">
        <Link href="/" className="moaana-brand"><span>✦</span> ZARIF / PERSONAL UNIVERSE</Link>
        <span className="moaana-page-count">PAGE 03 <b>—</b> COMPANION QUEST</span>
      </header>

      <section className="moaana-wrap">
        <div className="moaana-intro">
          <div className="moaana-eyebrow">A LITTLE FRIEND NEEDS YOU</div>
          <h1>Meet <em>Moaana.</em></h1>
          <p>Your fluffy orange Persian companion. Give her a meal, keep her company, and unlock the next chapter.</p>
        </div>

        <div className="moaana-game-panel">
          <div className="moaana-scene">
            <div className="moaana-scene-label"><span className="online-pulse" /> MOAANA'S LITTLE ROOM <small>LIVE COMPANION</small></div>
            <div className="moaana-window-glow" />
            <div className="moaana-spark spark-a">✦</div><div className="moaana-spark spark-b">✧</div><div className="moaana-spark spark-c">·</div>
            <div className={`moaana-cat-wrap ${eating ? "is-eating" : ""} ${isFed ? "is-happy" : ""} ${sleeping ? "is-sleeping" : ""}`}>
              <div className="moaana-speech-bubble" aria-live="polite">{sleeping ? "Zzz… I’m dreaming. 😴" : bubble}</div>
              <Image src="/moaana.webp" unoptimized alt="Moaana, a fluffy orange Persian cat" width={380} height={395} priority className="moaana-cat" onClick={wakeMoaana} />
              {isFed && <span className="moaana-heart heart-one">♥</span>}
              {isFed && <span className="moaana-heart heart-two">♥</span>}
            </div>
            <div className="moaana-floor" />
            <div className="moaana-nameplate"><strong>MOAANA</strong><span>ORANGE PERSIAN · LEVEL 01</span></div>
          </div>

          <div className="moaana-controls">
            <div className="moaana-status-row"><span>MOAANA'S STATUS</span><span className={isFed ? "status-fed" : eating ? "status-eating" : "status-wait"}>{isFed ? "HAPPY & FULL" : eating ? "EATING NOW" : "WAITING FOR FOOD"}</span></div>
            <h2>{isFed ? "That was delicious!" : eating ? "Moaana is eating…" : "She's waiting for you."}</h2>
            <p className="moaana-note">{isFed ? "You took good care of Moaana. She is purring happily." : eating ? "Her little meal is in progress. The next page opens when she finishes." : "Give Moaana her favourite meal. Stay for the little feeding moment to complete."}</p>

            <div className="moaana-meter-block">
              <div className="meter-caption"><span>FULLNESS</span><strong>{Math.round(progress)}%</strong></div>
              <div className="moaana-meter"><span style={{ width: progress + "%" }} /></div>
            </div>

            {eating && <div className="meal-timer"><div className="bowl-icon">🥣</div><div><small>MEAL TIME</small><strong>{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}</strong></div><div className="meal-orbit">✦</div></div>}
            {!isFed && !eating && <button className="feed-button" onClick={() => { wakeMoaana(); void startFeeding(); }} disabled={busy}>{busy ? "PREPARING HER MEAL…" : "🥣  GIVE MOAANA FOOD"} <span>→</span></button>}
            <div className="moaana-action-row"><button className="talk-button" onClick={talkToMoaana}>💬  TALK TO MOAANA</button><button className="talk-button" onClick={wakeMoaana}>{sleeping ? "☀️ WAKE HER" : "✨ PLAY / WAKE"}</button></div>
            {eating && <div className="feeding-hint"><span className="feeding-dots">•••</span> A happy little meal in progress</div>}
            {isFed && <div className="unlocked-message"><span>✦</span><div><strong>PAGE 04 UNLOCKED</strong><small>Moaana is full. Your journey can continue.</small></div></div>}
            {message && <p className="moaana-message" role="status">{message}</p>}
            {isFed && unlocked && <Link href="/next" className="next-page-button">ENTER PAGE 04 <span>↗</span></Link>}
            <div className="moaana-rule"><span>QUEST RULE</span><p>Complete Moaana's meal to unlock the next page. Your progress is saved to your private account.</p></div>
          </div>
        </div>

        <div className="moaana-footer"><Link href="/">← BACK TO YOUR UNIVERSE</Link><span>TAKE CARE · MAKE MEMORIES · MOVE FORWARD</span></div>
      </section>
    </main>
  );
}
