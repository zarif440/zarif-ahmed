"use client";

import { useEffect } from "react";

export default function Starfield() {
  useEffect(() => {
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");
    const move = (event: PointerEvent) => {
      if (reduceMotion.matches || !finePointer.matches) return;
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      root.style.setProperty("--pointer-x", x.toFixed(3));
      root.style.setProperty("--pointer-y", y.toFixed(3));
    };
    const reset = () => {
      root.style.setProperty("--pointer-x", "0");
      root.style.setProperty("--pointer-y", "0");
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", reset);
    reduceMotion.addEventListener?.("change", reset);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", reset);
      reduceMotion.removeEventListener?.("change", reset);
    };
  }, []);


  return <div className="global-starfield" aria-hidden="true" />;
}
