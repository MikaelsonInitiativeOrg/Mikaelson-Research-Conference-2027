"use client";

import { useEffect, useRef } from "react";

const frame = "absolute inset-0 size-full object-cover object-[50%_60%]";

/**
 * The film behind the hero: the Institute's building study. The intro plays once (the bands slide
 * out of the tower), then a loop tours the estate. Rendered from the MIAS-Building-Site project
 * (`npm run hero` there). Without JS, or with reduced motion, the poster frame stands in.
 *
 * The loop has its own video element and downloads while the intro plays, so the hand-over never
 * waits on the network. The intro holds its last frame until the loop is actually showing pictures.
 */
export function HeroVideo() {
  const introRef = useRef<HTMLVideoElement>(null);
  const loopRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const intro = introRef.current;
    const loop = loopRef.current;
    if (!intro || !loop || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // People who asked their browser to save data keep the poster.
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    // The film sits under a wash, so 720p (about 4 MB in all) serves every screen up to a large desktop.
    // Only wider screens get the 1080p files (about 15 MB): webm where it plays, mp4 otherwise.
    const small = window.matchMedia("(max-width: 1535px)").matches;
    const webm = intro.canPlayType('video/webm; codecs="vp9"') !== "";
    const file = (part: "intro" | "loop") => `/hero/hero-${part}${small ? "-720.mp4" : webm ? ".webm" : ".mp4"}`;

    // React sets no muted attribute, and some browsers refuse to autoplay without the property set.
    for (const video of [intro, loop]) {
      video.muted = true;
      video.defaultMuted = true;
    }

    let current = intro;
    const play = (video: HTMLVideoElement) => video.play().catch(() => {});
    const showLoop = () => {
      loop.style.opacity = "1";
      intro.removeAttribute("src");
      intro.load();
    };
    const toLoop = () => {
      current = loop;
      loop.addEventListener("playing", showLoop, { once: true });
      play(loop);
    };
    // Browsers pause a film when its tab is hidden or the laptop sleeps; pick it up again on return.
    const resume = () => {
      if (document.visibilityState === "visible" && current.paused && !current.ended) play(current);
    };

    intro.addEventListener("ended", toLoop, { once: true });
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);

    intro.src = file("intro");
    play(intro);
    loop.preload = "auto";
    loop.src = file("loop");
    loop.load();

    return () => {
      intro.removeEventListener("ended", toLoop);
      loop.removeEventListener("playing", showLoop);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
    };
  }, []);

  return (
    <>
      <video ref={introRef} muted playsInline preload="none" poster="/hero/hero-poster.jpg" aria-hidden="true" tabIndex={-1} className={frame} />
      <video ref={loopRef} muted playsInline loop preload="none" aria-hidden="true" tabIndex={-1} className={frame} style={{ opacity: 0 }} />
    </>
  );
}
