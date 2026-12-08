"use client";

import Link from "next/link";
import { useState } from "react";

const orbitCards = [
  { className: "orbit-card orbit-one", mark: "✦", label: "MEMORY 01" },
  { className: "orbit-card orbit-two", mark: "◈", label: "MEMORY 02" },
  { className: "orbit-card orbit-three", mark: "✧", label: "MEMORY 03" },
  { className: "orbit-card orbit-four", mark: "⌁", label: "MEMORY 04" },
];

export default function NextWorld() {
  const [zoomed, setZoomed] = useState(false);
  return (
    <main className="next-chapter-page event-horizon-fullscreen next-world-ui">
      <header className="next-world-topbar">
        <Link href="/moaana" className="next-world-nav">← BACK</Link>
        <span className="next-world-index">WORLD 03 <i /> IMMERSIVE SPACE</span>
        <Link href="/capsule" className="next-world-nav">NEXT →</Link>
      </header>
      <Link href="/capsule#add-memory" className="next-world-add">＋ <span>ADD NEW MEMORY</span></Link>
      <section
        className={`next-world-stage ${zoomed ? "is-zoomed" : ""}`}
        onDoubleClick={() => setZoomed((value) => !value)}
        aria-label="Interactive 3D memory universe. Double-click to zoom."
      >
        <div className="next-world-nebula" />
        <div className="next-world-orbit orbit-a" />
        <div className="next-world-orbit orbit-b" />
        <div className="next-world-core">
          <div className="next-world-ring" />
          <div className="next-world-planet" />
          <span>YOUR<br />UNIVERSE</span>
        </div>
        {orbitCards.map((card) => (
          <div className={card.className} key={card.label}>
            <div className="orbit-card-art"><b>{card.mark}</b></div>
            <small>{card.label}</small>
          </div>
        ))}
        <div className="next-world-hint">DOUBLE-CLICK TO {zoomed ? "ZOOM OUT" : "ZOOM IN"}</div>
      </section>
    </main>
  );
}
