"use client";

import { useEffect, useRef } from "react";

/**
 * The film behind the hero: the Institute's building study. The intro plays once (the bands slide
 * out of the tower), then a loop tours the estate. Rendered from the MIAS-Building-Site project
 * (`npm run hero` there). Without JS, or with reduced motion, the poster frame stands in.
 */
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Phones get the 720p files; larger screens get webm where it plays, mp4 otherwise.
    const small = window.matchMedia("(max-width: 767px)").matches;
    const webm = video.canPlayType('video/webm; codecs="vp9"') !== "";
    const file = (part: "intro" | "loop") => `/hero/hero-${part}${small ? "-720.mp4" : webm ? ".webm" : ".mp4"}`;
    const toLoop = () => {
      video.src = file("loop");
      video.loop = true;
      video.play().catch(() => {});
    };
    video.addEventListener("ended", toLoop, { once: true });
    video.src = file("intro");
    video.play().catch(() => {});
    return () => video.removeEventListener("ended", toLoop);
  }, []);

  return (
    <video
      ref={ref}
      muted
      playsInline
      preload="none"
      poster="/hero/hero-poster.jpg"
      aria-hidden="true"
      tabIndex={-1}
      className="absolute inset-0 size-full object-cover object-[50%_60%]"
    />
  );
}
