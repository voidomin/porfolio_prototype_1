"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, useTransform, useMotionValue, useSpring } from "motion/react";
import { useScrollContext } from "@/contexts/ScrollContext";
import { useIsDesktopPointer } from "@/hooks/useIsDesktopPointer";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";

const LivingNatureScene = dynamic(() => import("@/components/three/LivingNatureScene"), {
  ssr: false,
});

/* ──────────────────────────────────────────────────────────
   NatureScene – fixed parallax background painting the full
   day-cycle. Sky gradient now driven by IntersectionObserver
   (fires only on section entry, not every scroll frame) and
   cross-fades via opacity — GPU-composited, zero JS per frame.
   ────────────────────────────────────────────────────────── */

const SKY_GRADIENTS: Record<string, string> = {
  home: "linear-gradient(180deg, #fef7e0 0%, #fdedb7 30%, #fbdf85 60%, #f0b429 100%)",
  about: "linear-gradient(180deg, #e0f0ff 0%, #93d2fd 30%, #60b8fa 60%, #3b99f5 100%)",
  skills: "linear-gradient(180deg, #c8e6c9 0%, #81c784 30%, #66bb6a 60%, #43a047 100%)",
  projects: "linear-gradient(180deg, #bbdefb 0%, #90caf9 30%, #64b5f6 60%, #42a5f5 100%)",
  publications: "linear-gradient(180deg, #fce8e6 0%, #f5b3af 40%, #e05d57 70%, #762b2a 100%)",
  photography: "linear-gradient(180deg, #fcdfa8 0%, #fbad60 40%, #e05d57 70%, #762b2a 100%)",
  writing: "linear-gradient(180deg, #3b1d45 0%, #24143e 45%, #120e30 100%)",
  contact: "linear-gradient(180deg, #1a1145 0%, #0f0d2e 40%, #0a0820 100%)",
};

const SECTION_IDS = [
  "home",
  "about",
  "skills",
  "projects",
  "publications",
  "photography",
  "writing",
  "contact",
];

function lerpPiecewise(p: number, inputs: number[], outputs: number[]): number {
  if (p <= inputs[0]) return outputs[0];
  const last = inputs.length - 1;
  if (p >= inputs[last]) return outputs[last];
  for (let i = 0; i < last; i++) {
    const a = inputs[i];
    const b = inputs[i + 1];
    if (p >= a && p <= b) {
      const span = b - a;
      const t = span > 0.0001 ? (p - a) / span : 0;
      return outputs[i] + (outputs[i + 1] - outputs[i]) * t;
    }
  }
  return outputs[last];
}

interface ChapterMilestones {
  about: number;
  skills: number;
  projects: number;
  publications: number;
  photography: number;
  sunsetDone: number;
  contact: number;
}

const DEFAULT_MILESTONES: ChapterMilestones = {
  about: 0.14,
  skills: 0.3,
  projects: 0.5,
  publications: 0.68,
  photography: 0.77,
  sunsetDone: 0.84,
  contact: 0.92,
};

const STARS_COUNT = 60;

function generateStars() {
  return Array.from({ length: STARS_COUNT }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 60,
    size: Math.random() * 2 + 1,
    delay: Math.random() * 5,
    duration: Math.random() * 3 + 2,
  }));
}

const WISH_PARTICLE_COLORS = ["#c7cfff", "#e0e5ff", "#ffffff"];

// One-shot sparkle burst at the click point — same cheap DOM motion.div
// technique as ContactSection's ember particles, silvery-blue here to match
// the stars/moon palette instead of the campfire's warm tones.
const WishSparkles = ({ x, y }: { x: number; y: number }) => {
  const particles = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        id: i,
        angle: (i / 7) * Math.PI * 2 + Math.random() * 0.4,
        distance: 22 + Math.random() * 18,
        color: WISH_PARTICLE_COLORS[i % WISH_PARTICLE_COLORS.length],
      })),
    []
  );

  return (
    <div className="absolute pointer-events-none" style={{ left: x, top: y, zIndex: 5 }}>
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            width: 3,
            height: 3,
            background: p.color,
            boxShadow: `0 0 6px 1px ${p.color}`,
          }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{
            x: Math.cos(p.angle) * p.distance,
            y: Math.sin(p.angle) * p.distance,
            opacity: 0,
            scale: 0.3,
          }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      ))}
    </div>
  );
};

interface ShootingStarProps {
  top: string;
  left: string;
  animationDelay?: string;
  onWish: (clientX: number, clientY: number) => void;
}

// A real click can never reach an invisible element positioned inside
// NatureScene via normal DOM hit-testing/pointer-events, no matter where
// it's placed or how its z-index is tuned: NatureScene is a fixed z-0
// background, and every content <section> stacked in front of it fills the
// full page top-to-bottom with default pointer-events:auto, so *some*
// section is always the actual hit-test target at any point on the page.
// Confirmed directly via elementFromPoint before landing on this approach.
// Fix: listen at the window level instead of relying on the click ever
// "reaching" this element, and manually correlate the click's coordinates
// against the dot's own live bounding box + opacity. This can't conflict
// with real page interactions — it's a passive, additional check on clicks
// that already happened, never something that intercepts or blocks them.
// The dot is only "live" for ~13% of its 22s loop (see .shooting-star /
// shootingStarLoop in globals.css); a generous padding around its actual
// position (not a pixel-precise hit) keeps this a rare but achievable
// secret rather than requiring frame-perfect tracking of a fast 2px dot.
const WISH_CLICK_PADDING = 40;

const ShootingStar = ({ top, left, animationDelay, onWish }: ShootingStarProps) => {
  const dotRef = useRef<HTMLDivElement>(null);
  const hasFiredRef = useRef(false);

  useEffect(() => {
    const handleWindowClick = (event: MouseEvent) => {
      const dot = dotRef.current;
      if (!dot || hasFiredRef.current) return;
      const opacity = Number(getComputedStyle(dot).opacity);
      if (opacity <= 0) return;

      const rect = dot.getBoundingClientRect();
      const withinX =
        event.clientX >= rect.left - WISH_CLICK_PADDING &&
        event.clientX <= rect.right + WISH_CLICK_PADDING;
      const withinY =
        event.clientY >= rect.top - WISH_CLICK_PADDING &&
        event.clientY <= rect.bottom + WISH_CLICK_PADDING;
      if (!withinX || !withinY) return;

      hasFiredRef.current = true;
      onWish(event.clientX, event.clientY);
      globalThis.dispatchEvent(new CustomEvent("nature-shooting-star-wish"));
    };
    window.addEventListener("click", handleWindowClick);
    return () => window.removeEventListener("click", handleWindowClick);
  }, [onWish]);

  return (
    <div
      ref={dotRef}
      className="shooting-star"
      style={{ top, left, animationDelay }}
      onAnimationIteration={() => {
        // Each loop of the infinite animation restarts from the idle
        // phase — the natural reset point for "this streak can wish again."
        hasFiredRef.current = false;
      }}
    />
  );
};

interface WishBurst {
  id: number;
  x: number;
  y: number;
}

export const NatureScene = () => {
  const { scrollYProgress } = useScrollContext();
  const [stars] = useState(() => generateStars());
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activeSky, setActiveSky] = useState(SKY_GRADIENTS.home);
  const [wishBursts, setWishBursts] = useState<WishBurst[]>([]);
  const wishIdRef = useRef(0);
  const isDesktopPointer = useIsDesktopPointer(0);
  const isDesktop3d = useIsDesktopPointer(768);
  const prefersReducedMotion = useSafeReducedMotion();

  const use3dWorld = mounted && isDesktop3d && !prefersReducedMotion;

  useEffect(() => {
    setMounted(true);
    setIsMobile(globalThis.innerWidth < 768);
  }, []);

  const handleWish = useCallback((clientX: number, clientY: number) => {
    const id = wishIdRef.current++;
    setWishBursts((prev) => [...prev, { id, x: clientX, y: clientY }]);
    setTimeout(() => {
      setWishBursts((prev) => prev.filter((burst) => burst.id !== id));
    }, 900);
  }, []);

  // Cursor parallax for clouds/stars — one mousemove listener feeding
  // framer's own useSpring smoothing (idiomatic here since this is DOM/CSS-
  // driven, unlike the 3D hero's manual useFrame exponential smoothing).
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 40, damping: 15 });
  const springY = useSpring(pointerY, { stiffness: 40, damping: 15 });

  useEffect(() => {
    if (!isDesktopPointer) return;
    const handleMouseMove = (event: MouseEvent) => {
      pointerX.set((event.clientX / window.innerWidth) * 2 - 1);
      pointerY.set((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [isDesktopPointer, pointerX, pointerY]);

  // Clouds read as "closer" than stars, so they get a slightly larger shift.
  const cloudParallaxX = useTransform(springX, (v) => v * 15);
  const cloudParallaxY = useTransform(springY, (v) => v * 10);
  const starParallaxX = useTransform(springX, (v) => v * 8);
  const starParallaxY = useTransform(springY, (v) => v * 5);

  // IntersectionObserver drives sky colour — zero scroll-frame JS computation
  useEffect(() => {
    if (!mounted) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && SKY_GRADIENTS[entry.target.id]) {
            setActiveSky(SKY_GRADIENTS[entry.target.id]);
          }
        });
      },
      { threshold: 0.35, rootMargin: "0px 0px -15% 0px" }
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [mounted]);

  // Parallax transforms for mountain layers — ALL hooks called before any return
  const mountainBackY = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const mountainMidY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const mountainFrontY = useTransform(scrollYProgress, [0, 1], [0, -40]);

  // Chapter-synced celestial MotionValues (updated directly from real DOM
  // chapter scroll positions so sunrise, midday arc, Golden Hour sunset, and
  // dusk moonrise never drift out of sync when section heights change).
  const milestonesRef = useRef<ChapterMilestones>(DEFAULT_MILESTONES);
  const sunLeft = useMotionValue("14vw");
  const sunTop = useMotionValue("68vh");
  const sunScale = useMotionValue(1.05);
  const sunOpacity = useMotionValue(0.85);
  const moonRight = useMotionValue("28vw");
  const moonTop = useMotionValue("84vh");
  const moonOpacity = useMotionValue(0);
  const starsOpacity = useMotionValue(0);
  const cloudOpacity = useMotionValue(0.7);
  const mistOpacity = useMotionValue(0.55);

  const updateCelestials = useCallback(
    (p: number) => {
      const m = milestonesRef.current;

      // Sun rises at Dawn (#home), arcs across About/Skills/Projects, descends
      // during Golden Hour (#publications -> #photography), and sets completely
      // below the mountains (opacity 0) at m.sunsetDone BEFORE moonrise begins.
      const sX = lerpPiecewise(
        p,
        [0, m.about, m.skills, m.projects, m.publications, m.photography, m.sunsetDone],
        [14, 26, 48, 68, 78, 84, 88]
      );
      const sY = lerpPiecewise(
        p,
        [0, m.about, m.skills, m.projects, m.publications, m.photography, m.sunsetDone],
        [68, 26, 14, 20, 44, 64, 86]
      );
      const sScale = lerpPiecewise(
        p,
        [0, m.skills, m.photography, m.sunsetDone],
        [1.05, 1.18, 1.22, 0.88]
      );
      const sOp = lerpPiecewise(
        p,
        [0, Math.min(0.06, m.about * 0.5), m.photography, m.sunsetDone],
        [0.85, 1, 0.85, 0]
      );

      sunLeft.set(`${sX.toFixed(2)}vw`);
      sunTop.set(`${sY.toFixed(2)}vh`);
      sunScale.set(sScale);
      sunOpacity.set(sOp);

      // Moon rises strictly AFTER the sun has set (m.sunsetDone -> m.contact -> 1)
      const moonMid = m.sunsetDone + (m.contact - m.sunsetDone) * 0.45;
      const mRight = lerpPiecewise(p, [m.sunsetDone, moonMid, m.contact, 1], [28, 23, 20, 18]);
      const mTop = lerpPiecewise(p, [m.sunsetDone, moonMid, m.contact, 1], [84, 44, 22, 15]);
      const mOp = lerpPiecewise(p, [m.sunsetDone, moonMid, m.contact, 1], [0, 0.72, 0.95, 1]);

      moonRight.set(`${mRight.toFixed(2)}vw`);
      moonTop.set(`${mTop.toFixed(2)}vh`);
      moonOpacity.set(mOp);

      // Stars fade in right behind moonrise; clouds & dawn mist clear cleanly
      const stOp = lerpPiecewise(
        p,
        [m.sunsetDone, m.sunsetDone + (m.contact - m.sunsetDone) * 0.35, m.contact, 1],
        [0, 0.35, 0.92, 1]
      );
      starsOpacity.set(stOp);

      const cOp = lerpPiecewise(p, [0, m.skills, m.photography, m.sunsetDone], [0.7, 0.5, 0.3, 0]);
      cloudOpacity.set(cOp);

      const msOp = lerpPiecewise(p, [0, m.about, m.skills], [0.55, 0.2, 0]);
      mistOpacity.set(msOp);
    },
    [
      sunLeft,
      sunTop,
      sunScale,
      sunOpacity,
      moonRight,
      moonTop,
      moonOpacity,
      starsOpacity,
      cloudOpacity,
      mistOpacity,
    ]
  );

  useEffect(() => {
    const measureMilestones = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progressOf = (
        id: string,
        fallback: number,
        edge: "top" | "center" | "bottom" = "top"
      ) => {
        const el = document.getElementById(id);
        if (!el) return fallback;
        let y = el.offsetTop;
        if (edge === "center") y = el.offsetTop + el.offsetHeight * 0.35;
        if (edge === "bottom") y = el.offsetTop + el.offsetHeight - window.innerHeight * 0.35;
        return Math.min(0.98, Math.max(0.02, y / maxScroll));
      };

      const about = progressOf("about", DEFAULT_MILESTONES.about, "top");
      const skills = Math.max(about + 0.04, progressOf("skills", DEFAULT_MILESTONES.skills, "top"));
      const projects = Math.max(
        skills + 0.04,
        progressOf("projects", DEFAULT_MILESTONES.projects, "center")
      );
      const publications = Math.max(
        projects + 0.04,
        progressOf("publications", DEFAULT_MILESTONES.publications, "top")
      );
      const photography = Math.max(
        publications + 0.03,
        progressOf("photography", DEFAULT_MILESTONES.photography, "top")
      );
      const contact = Math.max(
        photography + 0.06,
        progressOf("contact", DEFAULT_MILESTONES.contact, "top")
      );
      const rawSunsetDone = progressOf("photography", (photography + contact) * 0.5, "bottom");
      const sunsetDone = Math.min(contact - 0.02, Math.max(photography + 0.02, rawSunsetDone));

      milestonesRef.current = {
        about,
        skills,
        projects,
        publications,
        photography,
        sunsetDone,
        contact,
      };
      updateCelestials(scrollYProgress.get());
    };

    measureMilestones();
    const unsubscribe = scrollYProgress.on("change", updateCelestials);
    window.addEventListener("resize", measureMilestones);

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      ro = new ResizeObserver(measureMilestones);
      ro.observe(document.body);
    }

    return () => {
      unsubscribe();
      window.removeEventListener("resize", measureMilestones);
      ro?.disconnect();
    };
  }, [scrollYProgress, updateCelestials]);

  return (
    <div className="nature-scene">
      {/* ─── Unified Full-Page 3D Living Alpine World (Desktop, non-reduced-motion) ─── */}
      {use3dWorld && (
        <div className="absolute inset-0 z-10">
          <SectionErrorBoundary name="living-3d-world">
            <LivingNatureScene />
          </SectionErrorBoundary>
        </div>
      )}

      {/* ─── 2D Fallback World (Mobile, prefers-reduced-motion, and pre-idle paint) ─── */}
      {!use3dWorld && (
        <>
          {/* ─── Sky Gradient — cross-fades on section change, no per-frame computation ─── */}
          <AnimatePresence mode="sync">
            <motion.div
              key={activeSky}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
              style={{ background: activeSky }}
            />
          </AnimatePresence>

          {/* ─── Sun ─── */}
          <motion.div
            className="absolute rounded-full"
            style={{
              width: 60,
              height: 60,
              background:
                "radial-gradient(circle, #fef7e0 0%, #f0b429 40%, rgba(240,180,41,0) 70%)",
              boxShadow: "0 0 60px 20px rgba(240,180,41,0.3)",
              left: sunLeft,
              top: sunTop,
              scale: sunScale,
              opacity: sunOpacity,
              x: "-50%",
              y: "-50%",
            }}
          />

          {/* ─── Moon rays ─── Smoothly rises & fades in alongside the moon */}
          <motion.div
            className="moon-rays"
            style={{ right: moonRight, top: moonTop, opacity: moonOpacity }}
          />

          {/* ─── Moon ─── */}
          <motion.div
            className="absolute rounded-full moon-glow-pulse"
            style={{
              width: 52,
              height: 52,
              background:
                "radial-gradient(circle at 62% 72%, rgba(110,120,175,0.55) 0%, transparent 32%), " +
                "radial-gradient(circle at 28% 52%, rgba(110,120,175,0.45) 0%, transparent 28%), " +
                "radial-gradient(circle at 55% 28%, rgba(110,120,175,0.5) 0%, transparent 22%), " +
                "radial-gradient(circle at 35% 35%, #e0e5ff 0%, #c7cfff 50%, rgba(199,207,255,0.3) 100%)",
              right: moonRight,
              top: moonTop,
              opacity: moonOpacity,
              x: "50%",
              y: "-50%",
            }}
          />

          {/* ─── Clouds ─── */}
          <motion.div style={{ opacity: cloudOpacity, x: cloudParallaxX, y: cloudParallaxY }}>
            <div
              className="cloud animate-drift-cloud"
              style={{
                width: 200,
                height: 60,
                top: "12vh",
                background: "radial-gradient(ellipse, rgba(255,255,255,0.7), transparent)",
              }}
            />
            <div
              className="cloud animate-drift-cloud-slow"
              style={{
                width: 280,
                height: 70,
                top: "22vh",
                animationDelay: "-15s",
                background: "radial-gradient(ellipse, rgba(255,255,255,0.5), transparent)",
              }}
            />
            <div
              className="cloud animate-drift-cloud"
              style={{
                width: 160,
                height: 50,
                top: "8vh",
                animationDelay: "-30s",
                background: "radial-gradient(ellipse, rgba(255,255,255,0.6), transparent)",
              }}
            />
          </motion.div>

          {/* ─── Mountain Layer 3 (back, lightest) ─── */}
          <motion.div
            className="mountain-layer"
            style={{ y: mountainBackY, height: "45vh", zIndex: 1 }}
          >
            <svg viewBox="0 0 1440 400" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0,400 L0,280 Q120,160 240,220 Q360,100 480,180 Q600,60 720,140 Q840,40 960,120 Q1080,60 1200,160 Q1320,100 1440,200 L1440,400 Z"
                fill="rgba(30,70,30,0.3)"
              />
            </svg>
          </motion.div>

          {/* ─── Mountain Layer 2 (mid) ─── */}
          <motion.div
            className="mountain-layer"
            style={{ y: mountainMidY, height: "38vh", zIndex: 2 }}
          >
            <svg viewBox="0 0 1440 400" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0,400 L0,300 Q100,180 200,240 Q320,120 440,200 Q560,80 680,160 Q800,60 920,140 Q1040,100 1160,180 Q1280,120 1440,220 L1440,400 Z"
                fill="rgba(20,50,20,0.45)"
              />
            </svg>
          </motion.div>

          {/* ─── Mountain Layer 1 (front, darkest) ─── */}
          <motion.div
            className="mountain-layer"
            style={{ y: mountainFrontY, height: "30vh", zIndex: 3 }}
          >
            <svg viewBox="0 0 1440 400" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0,400 L0,320 Q80,240 200,280 Q320,200 440,260 Q560,180 680,220 Q800,140 920,200 Q1040,160 1160,220 Q1280,180 1440,260 L1440,400 Z"
                fill="rgba(15,35,15,0.6)"
              />
            </svg>
          </motion.div>

          {/* ─── Sun rays (home chapter only) ─── */}
          {activeSky === SKY_GRADIENTS.home && (
            <motion.div
              className="sun-rays"
              style={{ left: sunLeft, top: sunTop, opacity: sunOpacity }}
            />
          )}

          {/* ─── Ground mist ─── */}
          <motion.div
            className="absolute bottom-0 left-0 right-0 h-32 ground-mist"
            style={{
              background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.08))",
              opacity: mistOpacity,
            }}
          />
        </>
      )}

      {/* ─── Stars & Shooting Star Wish Easter Egg (layered over night sky in both 2D & 3D) ─── */}
      {mounted && (
        <motion.div
          className="absolute inset-0 z-20 pointer-events-none"
          style={{ opacity: starsOpacity, x: starParallaxX, y: starParallaxY }}
        >
          {!use3dWorld &&
            (isMobile ? stars.slice(0, 20) : stars).map((star) => (
              <div
                key={star.id}
                className="star-dot animate-twinkle"
                style={{
                  left: `${star.x}%`,
                  top: `${star.y}%`,
                  width: star.size,
                  height: star.size,
                  animationDelay: `${star.delay}s`,
                  animationDuration: `${star.duration}s`,
                }}
              />
            ))}
          <ShootingStar top="12%" left="20%" onWish={handleWish} />
          <ShootingStar top="28%" left="60%" animationDelay="-11s" onWish={handleWish} />
        </motion.div>
      )}

      {/* One-shot sparkle bursts from catching a shooting star */}
      {wishBursts.map((burst) => (
        <WishSparkles key={burst.id} x={burst.x} y={burst.y} />
      ))}
    </div>
  );
};
