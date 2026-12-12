"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import HomeVideoPlayer from "@/app/moaana/home-video-player";

type Position = { top: number; left: number; width: number; height: number; pathname: string };

export default function PersistentVideoHost({ userId }: { userId: string | null }) {
  const pathname = usePathname();
  const [position, setPosition] = useState<Position | null>(null);

  useEffect(() => {
    if (!userId || (pathname !== "/" && pathname !== "/moaana")) return;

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
        const next: Position = {
          top: rect.top + window.scrollY,
          left: rect.left + window.scrollX,
          width: rect.width,
          height: rect.height,
          pathname,
        };
        setPosition(current =>
          current &&
          current.pathname === next.pathname &&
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
    window.addEventListener("scroll", measure, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [pathname, userId]);

  if (!userId) return null;
  const visible = (pathname === "/" || pathname === "/moaana") && position?.pathname === pathname;

  // Keep this one video element mounted and playing while the user visits other pages.
  // Only its display position changes; route navigation never recreates the media element.
  const retained = position ?? { top: 0, left: -10000, width: 1, height: 1, pathname: "" };
  return (
    <div
      className="persistent-video-host"
      aria-label="Persistent video player"
      style={{
        position: "absolute",
        top: retained.top,
        left: retained.left,
        width: retained.width,
        height: retained.height,
        zIndex: visible ? 8 : -1,
        opacity: visible ? 1 : 0,
        visibility: visible ? "visible" : "hidden",
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <HomeVideoPlayer userId={userId} showControls={false} />
    </div>
  );
}
