"use client";

import { motion, useScroll, useSpring } from "motion/react";

export function ReadingProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-forest-600 via-meadow-500 to-dawn-500 origin-left z-[100] print:hidden"
    />
  );
}
