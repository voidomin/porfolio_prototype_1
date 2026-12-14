"use client";

import { useEffect } from "react";
import Lenis from "@studio-freight/lenis";
import { useReducedMotion } from "motion/react";
import { setLenisInstance } from "@/lib/lenis";

/* ──────────────────────────────────────────────────────────
   SmoothScroll – wires up Lenis for eased wheel scrolling.
   wrapper/content are left as Lenis's own defaults, which animate
   the real document scroll position (not a virtualized transform),
   so framer-motion's useScroll, window.scrollY reads, and
   IntersectionObserver-based sections all keep working untouched.
   syncTouch stays at its default (off), so touch/mobile scroll is
   completely native.

   lerp is explicitly tuned down from Lenis's default (0.1 → 0.3).
   A laptop trackpad's two-finger gesture isn't reported to the
   browser as a touch event — it fires as `wheel`, the same path a
   physical mouse wheel uses, so it's governed by this easing, not
   syncTouch. At the default lerp, Lenis takes ~500ms to visually
   converge after each input — fine for occasional, discrete mouse-
   wheel clicks, but a trackpad already produces smooth, continuous,
   high-frequency input at the OS level, so stacking Lenis's own
   500ms catch-up on top of already-smooth input reads as lag/
   rubber-banding rather than polish (reported directly by a
   trackpad user). 0.3 converges in ~165ms — still rounds off the
   harshest edges of a discrete wheel click, but tracks continuous
   trackpad input closely enough that the added latency stops being
   perceptible.

   Skipped entirely under prefers-reduced-motion — those users
   get fully native, instant scroll, no easing at all.

   Lenis's own autoResize (a ResizeObserver on document.documentElement)
   does not reliably catch height changes driven by content growing
   taller — only viewport/window resizes — which is a known Lenis
   limitation, not specific to this codebase. Confirmed by testing: the
   Projects section grows the document's height dynamically via React
   state (its pinned-scroll container's height), and without an explicit
   nudge, Lenis's cached scroll limit can go stale and silently cap how
   far the page can scroll — it never self-corrects on its own. Fixed
   by observing document.body with a ResizeObserver and calling
   lenis.resize() only when content height actually changes, avoiding a
   per-frame scrollHeight layout read inside requestAnimationFrame.
   ────────────────────────────────────────────────────────── */

export const SmoothScroll: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return;

    const lenis = new Lenis({ lerp: 0.3 });
    setLenisInstance(lenis);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      resizeObserver = new ResizeObserver(() => {
        lenis.resize();
      });
      resizeObserver.observe(document.body);
    }

    let rafId: number;
    const loop = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      setLenisInstance(null);
      lenis.destroy();
    };
  }, [prefersReducedMotion]);

  return <>{children}</>;
};
