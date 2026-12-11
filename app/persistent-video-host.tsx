"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import HomeVideoPlayer from "@/app/moaana/home-video-player";

type Position = { top: number; left: number; width: number; height: number };

export default function PersistentVideoHost({ userId }: { userId: string | null }) {
  const pathname = usePathname();
  const [position, setPosition] = useState<Position | null>(null);

  useEffect(() => {
    if ((pathname !== "/" && pathname !== "/moaana") || !userId) {
      setPosition(null);
      return;
    }

    let frame = 0;
    let resizeObserver: ResizeObserver | null = null;
    let observedSlot: Element | null = null;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const slotId = pathname === "/moaana" ? "persistent-video-library-slot" : "persistent-home-video-slot";
        const slot = document.getElementById(slotId);
        if (!slot) return;
        const rect = slot.getBoundingClientRect();
        const next = {
          top: rect.top + window.scrollY,
          left: rect.left + window.scrollX,
          width: rect.width,
          height: rect.height,
        };
        setPosition(current =>
          current &&
          Math.abs(current.top - next.top) < 0.5 &&
          Math.abs(current.left - next.left) < 0.5 &&
          Math.abs(current.width - next.width) < 0.5 &&
          Math.abs(current.height - next.height) < 0.5
            ? current
            : next
        );
        if (observedSlot !== slot) {
          resizeObserver?.disconnect();
          resizeObserver = new ResizeObserver(measure);
          resizeObserver.observe(slot);
          observedSlot = slot;
        }
      });
    };

    measure();
    const mutations = new MutationObserver(measure);
    mutations.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, [pathname, userId]);

  if (!userId) return null;
  const visible = (pathname === "/" || pathname === "/moaana") && position;
  return (
    <div
      className="persistent-video-host"
      aria-label="Persistent video player"
      style={visible ? {
        position: "absolute",
        top: position.top,
        left: position.left,
        width: position.width,
        height: position.height,
        zIndex: 8,
      } : {
        position: "absolute",
        top: 0,
        left: -10000,
        width: 1,
        height: 1,
        opacity: 0,
        pointerEvents: "none",
        zIndex: -1,
      }}
    >
      <HomeVideoPlayer userId={userId} showControls={pathname === "/moaana"} />
    </div>
  );
}
