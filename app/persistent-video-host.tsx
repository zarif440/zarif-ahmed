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
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const slot = document.getElementById(pathname === "/moaana" ? "persistent-video-library-slot" : "persistent-home-video-slot");
        if (!slot) return;
        const rect = slot.getBoundingClientRect();
        // Use document coordinates and absolute positioning so the player scrolls
        // naturally with its page instead of chasing the scroll position as a fixed layer.
        setPosition({
          top: rect.top + window.scrollY,
          left: rect.left + window.scrollX,
          width: rect.width,
          height: rect.height,
        });
      });
    };

    measure();
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    const slot = document.getElementById(pathname === "/moaana" ? "persistent-video-library-slot" : "persistent-home-video-slot");
    if (slot) observer.observe(slot);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [pathname, userId]);

  if (!userId) return null;
  const visible = (pathname === "/" || pathname === "/moaana") && position;
  return (
    <div
      className="persistent-video-host"
      aria-label="Persistent home video"
      style={visible ? {
        position: "absolute", top: position.top, left: position.left,
        width: position.width, height: position.height, zIndex: 8,
      } : {
        position: "absolute", top: 0, left: -10000, width: 1, height: 1,
        opacity: 0, pointerEvents: "none", zIndex: -1,
      }}
    >
      <HomeVideoPlayer userId={userId} showControls={pathname === "/moaana"} />
    </div>
  );
}
