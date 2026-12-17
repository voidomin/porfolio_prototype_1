"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";

/* ──────────────────────────────────────────────────────────
   BirdFlock – animated SVG birds that fly across the
   viewport periodically. Simple V-shaped birds with
   wing-flap animation, flying in a loose formation.
   ────────────────────────────────────────────────────────── */

interface Bird {
  id: number;
  x: number;
  y: number;
  endY: number;
  size: number;
  delay: number;
  speed: number;
}

interface Flock {
  id: number;
  birds: Bird[];
}

function createFlock(): Bird[] {
  const count = 4 + Math.floor(Math.random() * 3);
  return Array.from({ length: count }, (_, i) => {
    const startY = 15 + Math.random() * 25 + (i % 2 === 0 ? -5 : 5);
    return {
      id: i,
      x: -10 - i * 3,
      y: startY,
      endY: startY - 5 + Math.random() * 10,
      size: 0.8 + Math.random() * 0.4,
      delay: i * 0.8 + Math.random() * 0.5,
      speed: 16 + Math.random() * 8,
    };
  });
}

const BirdShape = ({
  size,
  color,
  isMobile,
}: {
  size: number;
  color: string;
  isMobile: boolean;
}) => (
  <svg
    width={24 * size}
    height={12 * size}
    viewBox="0 0 24 12"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <motion.path
      d="M0,8 Q4,0 12,6 Q20,0 24,8"
      initial={{ d: "M0,8 Q4,0 12,6 Q20,0 24,8" }}
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      fill="none"
      animate={
        isMobile
          ? undefined
          : {
              d: [
                "M0,8 Q4,0 12,6 Q20,0 24,8",
                "M0,4 Q4,6 12,6 Q20,6 24,4",
                "M0,8 Q4,0 12,6 Q20,0 24,8",
              ],
            }
      }
      transition={{
        duration: 0.6,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  </svg>
);

export const BirdFlock = () => {
  // useSafeReducedMotion, not framer-motion's own useReducedMotion — this
  // return value gates whether the component renders an element at all
  // (line below), and the raw hook can read the real preference
  // synchronously on the client's very first render, which can differ from
  // the server's default-false render and produce a real hydration
  // mismatch (confirmed via Playwright with reducedMotion:"reduce" — it
  // shifted every sibling rendered after this one, including
  // InteractiveTrail's canvas, into a "missing tag" hydration error).
  const prefersReducedMotion = useSafeReducedMotion();
  const [flocks, setFlocks] = useState<Flock[]>([]);
  const flockIdCounter = useRef(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const mobile = globalThis.innerWidth < 768;
    setIsMobile(mobile);
    if (mobile) return;

    // Spawn a new flock every 12-20 seconds
    const spawnFlock = () => {
      flockIdCounter.current += 1;
      const nextId = flockIdCounter.current;
      setFlocks((prev) => {
        const newFlocks = [...prev, { id: nextId, birds: createFlock() }];
        // Keep max 3 flocks in memory
        if (newFlocks.length > 3) newFlocks.shift();
        return newFlocks;
      });
    };

    let initialTimeout: ReturnType<typeof setTimeout> | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;

    const startSpawning = () => {
      initialTimeout = setTimeout(spawnFlock, 3000);
      interval = setInterval(spawnFlock, 15000 + Math.random() * 8000);
    };

    const stopSpawning = () => {
      if (initialTimeout) clearTimeout(initialTimeout);
      if (interval) clearInterval(interval);
      initialTimeout = null;
      interval = null;
    };

    // Stop spawning while the tab is hidden and clear any in-flight flocks —
    // a background tab left open for days would otherwise keep queuing spawns
    // (throttled but not zero) and pile up motion state that never got to finish.
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopSpawning();
        setFlocks([]);
      } else {
        startSpawning();
      }
    };

    if (!document.hidden) startSpawning();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopSpawning();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion || isMobile) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden print:hidden"
      style={{ zIndex: 5 }}
    >
      <AnimatePresence>
        {flocks.map((flock) => (
          <div key={`flock-${flock.id}`}>
            {flock.birds.map((bird) => (
              <motion.div
                key={`bird-${flock.id}-${bird.id}`}
                className="absolute"
                initial={{
                  x: `${bird.x}vw`,
                  y: `${bird.y}vh`,
                  opacity: 0,
                }}
                animate={{
                  x: "110vw",
                  y: `${bird.endY}vh`,
                  opacity: [0, 0.7, 0.7, 0],
                }}
                transition={{
                  duration: bird.speed,
                  delay: bird.delay,
                  ease: "linear",
                }}
              >
                <BirdShape size={bird.size} color="rgba(30,30,30,0.35)" isMobile={isMobile} />
              </motion.div>
            ))}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
};
