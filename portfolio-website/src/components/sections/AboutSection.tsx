"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import { useRef, useState } from "react";
import { Briefcase, Compass, Code2, Microscope, Database, TreePine } from "lucide-react";
import { aboutStats, experienceTimeline, personalProfile } from "@/data/portfolio";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { mistReveal } from "@/lib/revealVariants";
import { ChapterMarker } from "@/components/ui/ChapterMarker";
import { GitHubActivityTrail } from "@/components/ui/GitHubActivityTrail";

/* ──────────────────────────────────────────────────────────
   AboutSection – "Chapter 2: The Forest Path"
   Misty forest green tones, a winding trail for the
   experience timeline, and organic framing.
   ────────────────────────────────────────────────────────── */

const trailIconsById: Record<string, typeof Database> = {
  "exp-parentof": Database,
  "exp-freelance": Compass,
  "exp-merck": Code2,
  "exp-iisc": Microscope,
};

// Matches short numeric-style stat values ("2+", "9+", "4", "88%") so they can
// keep the large display size — longer text values (e.g. "Data + Product")
// get a smaller size instead of wrapping and overflowing their card.
const NUMERIC_STAT = /^[\d.]+\+?%?$/;

export const AboutSection = () => {
  const [avatarError, setAvatarError] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // Depth parallax on the two decorative trees — the larger, ostensibly
  // "nearer" tree drifts further than the smaller, "further back" one, the
  // same near-things-move-more-than-far-things cue as real parallax.
  const prefersReducedMotion = useSafeReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const nearTreeY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-50, 50]
  );
  const farTreeY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [-20, 20]);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative py-24 md:py-32 overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, rgba(13, 32, 13, 0.35) 0%, rgba(18, 45, 18, 0.58) 15%, rgba(22, 56, 22, 0.65) 50%, rgba(18, 45, 18, 0.58) 85%, rgba(34, 73, 34, 0.35) 100%)",
      }}
    >
      {/* Forest mist overlay */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-forest-950/60 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(219,240,219,0.08),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_30%,rgba(219,240,219,0.06),transparent_50%)]" />
      </div>

      {/* Decorative trees — depth-parallax on scroll, not just static decoration */}
      <motion.div
        className="absolute left-4 top-20 opacity-10 pointer-events-none"
        style={{ y: nearTreeY }}
      >
        <TreePine className="w-20 h-20 text-forest-300" />
      </motion.div>
      <motion.div
        className="absolute right-8 top-40 opacity-[0.08] pointer-events-none"
        style={{ y: farTreeY }}
      >
        <TreePine className="w-16 h-16 text-forest-300" />
      </motion.div>

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Section header — resolves out of mist, matching the forest theme */}
        <motion.div
          variants={mistReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-20"
        >
          <ChapterMarker color="#89cc89" />
          <p className="text-forest-200/90 text-sm font-semibold tracking-[0.3em] uppercase mb-3 drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]">
            Chapter Two
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)]">
            The Forest <span className="text-forest-300">Path</span>
          </h2>
          <p className="text-forest-50/85 max-w-xl mx-auto drop-shadow-[0_1px_6px_rgba(0,0,0,0.35)]">
            A quiet story of roots, engineering, and product craft.
          </p>
        </motion.div>

        {/* Profile + Bio */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-16 items-start mb-24">
          {/* Profile card */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="flex flex-col items-center lg:items-start"
          >
            {/* Monogram with organic frame */}
            <div className="relative mb-6">
              <div className="w-40 h-40 rounded-full bg-gradient-to-br from-forest-400/30 to-forest-700/40 p-1 shadow-2xl shadow-forest-900/50">
                <div className="w-full h-full rounded-full bg-forest-900/80 backdrop-blur-sm flex items-center justify-center border border-forest-500/20 overflow-hidden">
                  {personalProfile.avatar && !avatarError ? (
                    <Image
                      src={personalProfile.avatar}
                      alt={personalProfile.name}
                      width={160}
                      height={160}
                      className="w-full h-full rounded-full object-cover"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <span className="text-5xl font-bold text-forest-200 tracking-tight">
                      {personalProfile.name.charAt(0)}
                    </span>
                  )}
                </div>
              </div>
              {/* Organic leaf accent */}
              <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-forest-500/80 flex items-center justify-center shadow-lg">
                <TreePine className="w-5 h-5 text-white" />
              </div>
            </div>

            <h3 className="text-2xl font-bold text-white mb-1 drop-shadow-[0_1px_6px_rgba(0,0,0,0.35)]">
              {personalProfile.name}
            </h3>
            <p className="text-forest-200 font-semibold text-sm mb-1.5">
              {personalProfile.headline}
            </p>
            <p className="text-forest-100/80 text-sm">{personalProfile.location}</p>
          </motion.div>

          {/* Bio content */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="space-y-6"
          >
            <div className="bg-forest-950/70 backdrop-blur-md border border-forest-300/20 shadow-xl rounded-2xl p-8">
              <p className="text-white/90 leading-relaxed text-lg mb-4">{personalProfile.about}</p>
              <p className="text-forest-100/80 leading-relaxed">{personalProfile.aboutExtended}</p>
            </div>
          </motion.div>
        </div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-24"
        >
          {aboutStats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="flex flex-col items-center justify-center text-center p-6 bg-forest-950/70 backdrop-blur-md border border-forest-300/20 shadow-xl rounded-2xl min-h-[7.5rem]"
            >
              <div
                className={
                  NUMERIC_STAT.test(stat.value)
                    ? "text-2xl md:text-3xl font-bold text-forest-200 mb-2 leading-tight"
                    : "text-base md:text-xl font-bold text-forest-200 mb-2 leading-tight"
                }
              >
                <AnimatedNumber value={stat.value} />
              </div>
              <div className="text-sm font-medium text-forest-100/80">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>

        <GitHubActivityTrail />

        {/* Experience Timeline — Forest Trail */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h3 className="text-2xl font-bold text-center mb-16 text-white">Professional Journey</h3>

          <div className="relative max-w-3xl mx-auto">
            {/* Trail line */}
            <div className="absolute left-6 md:left-1/2 md:-translate-x-[1px] top-0 bottom-0 w-[2px] bg-gradient-to-b from-forest-500/40 via-forest-400/30 to-forest-500/40" />

            <div className="space-y-12">
              {experienceTimeline.map((item, index) => {
                const Icon = trailIconsById[item.id] ?? TreePine;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: index * 0.15 }}
                    className={`relative flex items-start ${
                      index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                    }`}
                  >
                    {/* Trail node */}
                    <div className="absolute left-6 md:left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-forest-900 border-2 border-forest-300/50 flex items-center justify-center z-10 shadow-lg shadow-forest-950/50">
                      <Icon className="w-4 h-4 text-forest-200" />
                    </div>

                    {/* Card */}
                    <div
                      className={`ml-20 md:ml-0 md:w-[calc(50%-2rem)] ${
                        index % 2 === 0 ? "md:pr-8" : "md:pl-8"
                      }`}
                    >
                      <div
                        id={item.id}
                        className="bg-forest-950/75 backdrop-blur-md border border-forest-300/20 shadow-xl rounded-2xl p-6"
                      >
                        <div className="flex items-center gap-2 text-dawn-300 font-semibold text-xs uppercase tracking-wider mb-2">
                          <Briefcase className="h-3.5 w-3.5" />
                          {item.period}
                        </div>
                        <h4 className="text-lg font-bold text-white mb-1">{item.title}</h4>
                        <div className="text-forest-200 font-semibold text-sm mb-3">
                          {item.organization}
                        </div>
                        <p className="text-forest-50/85 text-sm leading-relaxed">{item.summary}</p>
                        {item.technologies && item.technologies.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-4 pt-3.5 border-t border-forest-400/15">
                            {item.technologies.map((tech) => (
                              <span
                                key={tech}
                                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-forest-800/60 text-forest-100 border border-forest-400/25"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
