"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useScroll, useTransform } from "motion/react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import {
  Leaf,
  Camera,
  Music,
  Mountain,
  ChevronDown,
  ArrowUpRight,
  Briefcase,
  FlaskConical,
  FolderGit2,
  type LucideIcon,
} from "lucide-react";
import { skills, hobbies, projects, experienceTimeline, publications } from "@/data/portfolio";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { AccentLineReveal } from "@/components/ui/AccentLineReveal";
import { ChapterMarker } from "@/components/ui/ChapterMarker";
import { scrollTo } from "@/lib/lenis";
import { cn } from "@/lib/utils";
import { Skill, type SkillCategory } from "@/types";

const HOBBY_ICONS: { match: string; icon: LucideIcon }[] = [
  { match: "photography", icon: Camera },
  { match: "guitar", icon: Music },
  { match: "music", icon: Music },
  { match: "hiking", icon: Mountain },
  { match: "trek", icon: Mountain },
];

const getHobbyIcon = (hobby: string): LucideIcon => {
  const lower = hobby.toLowerCase();
  return HOBBY_ICONS.find(({ match }) => lower.includes(match))?.icon ?? Leaf;
};

/* ──────────────────────────────────────────────────────────
   SkillsSection – "Chapter 3: The Meadow"
   Bright, sunny meadow tones. Skill categories are
   garden beds, skill bars become growing vines/stems,
   and clicking any skill reveals an interactive "Applied In"
   trail linking directly to real case studies & roles.
   ────────────────────────────────────────────────────────── */

const skillCategories: Record<SkillCategory, { name: string; emoji: string }> = {
  frontend: { name: "Frontend Engineering", emoji: "🌿" },
  backend: { name: "Backend & Data Engineering", emoji: "🌱" },
  design: { name: "Product & UI/UX Craft", emoji: "🌻" },
  tools: { name: "Cloud, DevOps & Quality", emoji: "🍃" },
  other: { name: "Data Science & Computational Bio", emoji: "🧬" },
};

function buildProofSummary(skill: Skill): string | null {
  const parts: string[] = [];
  const projCount = skill.relatedProjects?.length ?? 0;
  const expCount = skill.relatedExperience?.length ?? 0;
  const pubCount = skill.relatedPublications?.length ?? 0;

  if (projCount > 0) parts.push(`${projCount} ${projCount === 1 ? "build" : "builds"}`);
  if (expCount > 0) parts.push(`${expCount} ${expCount === 1 ? "role" : "roles"}`);
  if (pubCount > 0 && projCount === 0) parts.push("1 paper");

  return parts.length > 0 ? parts.join(" · ") : null;
}

const SkillBar = ({
  skill,
  index,
  isExpanded,
  onToggle,
}: {
  skill: Skill;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
}) => {
  const linkedProjects = (skill.relatedProjects ?? [])
    .map((slug) => projects.find((p) => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const linkedRoles = (skill.relatedExperience ?? [])
    .map((id) => experienceTimeline.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const linkedPubs = (skill.relatedPublications ?? [])
    .map((id) => publications.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const hasLinks = linkedProjects.length > 0 || linkedRoles.length > 0 || linkedPubs.length > 0;
  const proofLabel = buildProofSummary(skill);

  return (
    <motion.div
      initial={{ opacity: 0, x: -24 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.06 }}
      className={cn(
        "rounded-2xl transition-colors duration-200",
        hasLinks && "p-2.5 -mx-2.5 hover:bg-meadow-900/[0.04]",
        isExpanded && "bg-meadow-900/[0.06] ring-1 ring-meadow-500/25"
      )}
    >
      <button
        type="button"
        disabled={!hasLinks}
        onClick={hasLinks ? onToggle : undefined}
        aria-expanded={hasLinks ? isExpanded : undefined}
        className={cn(
          "w-full text-left space-y-2 focus:outline-none",
          hasLinks ? "cursor-pointer" : "cursor-default"
        )}
      >
        <div className="flex justify-between items-center gap-2">
          <span className="text-sm font-semibold text-meadow-900 flex items-center gap-1.5 min-w-0">
            <span className="truncate">{skill.name}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {proofLabel && (
              <span className="px-2 py-0.5 rounded-full bg-meadow-500/15 border border-meadow-600/20 text-[10px] font-semibold text-meadow-800 tracking-wide">
                {proofLabel}
              </span>
            )}
            <span className="text-xs text-meadow-800/70 font-mono tabular-nums">
              <AnimatedNumber value={`${skill.level}%`} />
            </span>
            {hasLinks && (
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 text-meadow-700/70 transition-transform duration-200",
                  isExpanded && "rotate-180 text-meadow-900"
                )}
              />
            )}
          </div>
        </div>

        <div className="h-2.5 bg-meadow-900/10 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: `${skill.level}%` }}
            viewport={{ once: true }}
            transition={{
              duration: 1,
              delay: index * 0.06 + 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="h-full rounded-full relative"
            style={{
              background: skill.color
                ? `linear-gradient(90deg, ${skill.color}90, ${skill.color})`
                : "linear-gradient(90deg, #7db523, #9bcf3a)",
            }}
          >
            <span className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5">
              <motion.div
                initial={{ opacity: 0, scale: 0.4 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.06 + 1.1, duration: 0.35, ease: "backOut" }}
                className="w-2.5 h-2.5 rounded-full bg-white"
                style={{
                  boxShadow: `0 0 6px 2px ${skill.color ?? "#7db523"}aa, 0 0 2px 1px rgba(255,255,255,0.9)`,
                }}
              />
            </span>
          </motion.div>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && hasLinks && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="pt-3 mt-2.5 border-t border-meadow-900/10 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-meadow-700/80">
                Applied In
              </p>
              <div className="flex flex-wrap gap-1.5">
                {linkedProjects.map((proj) => (
                  <Link
                    key={proj.slug}
                    href={`/projects/${proj.slug}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 hover:bg-forest-800 text-forest-900 hover:text-white border border-meadow-400/40 text-xs font-semibold shadow-sm transition-colors"
                  >
                    <FolderGit2 className="w-3 h-3 shrink-0 opacity-75" />
                    <span>{proj.title}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0 opacity-70" />
                  </Link>
                ))}
                {linkedRoles.map((role) => (
                  <a
                    key={role.id}
                    href={`#${role.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo(`#${role.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-meadow-50/90 hover:bg-meadow-200/80 text-meadow-900 border border-meadow-400/35 text-xs font-medium transition-colors"
                  >
                    <Briefcase className="w-3 h-3 shrink-0 text-meadow-700" />
                    <span>{role.organization}</span>
                  </a>
                ))}
                {linkedPubs.map((pub) => (
                  <a
                    key={pub.id}
                    href="#publications"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo("#publications");
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-dawn-100/85 hover:bg-dawn-200 text-dawn-900 border border-dawn-400/40 text-xs font-medium transition-colors"
                  >
                    <FlaskConical className="w-3 h-3 shrink-0 text-dawn-700" />
                    <span>IISc Journal Paper ({pub.year})</span>
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const SkillCategoryCard = ({
  category,
  categorySkills,
  index,
  spanFull,
  expandedSkillId,
  onToggleSkill,
}: {
  category: SkillCategory;
  categorySkills: Skill[];
  index: number;
  spanFull: boolean;
  expandedSkillId: string | null;
  onToggleSkill: (id: string) => void;
}) => {
  const meta = skillCategories[category];
  const [gustRotate, setGustRotate] = useState(0);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const handleGust = (e: Event) => {
      const { vx } = (e as CustomEvent).detail;
      const delayMs = index * 70;
      timers.push(
        setTimeout(() => {
          const tilt = vx > 0 ? 5.5 : -5.5;
          setGustRotate(tilt);

          timers.push(setTimeout(() => setGustRotate(vx > 0 ? -2.5 : 2.5), 200));
          timers.push(setTimeout(() => setGustRotate(vx > 0 ? 1 : -1), 400));
          timers.push(setTimeout(() => setGustRotate(0), 600));
        }, delayMs)
      );
    };

    globalThis.addEventListener("nature-wind-gust", handleGust);
    return () => {
      globalThis.removeEventListener("nature-wind-gust", handleGust);
      timers.forEach(clearTimeout);
    };
  }, [index]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay: index * 0.12 }}
      animate={{ rotate: gustRotate }}
      className={cn(
        "bg-white/85 backdrop-blur-md rounded-3xl p-6 md:p-8 border border-meadow-300/40 shadow-xl shadow-meadow-900/10 hover:border-meadow-400/60 transition-all duration-500 origin-bottom",
        spanFull && "md:col-span-2"
      )}
    >
      <div className="flex items-center justify-between gap-3 mb-6 select-none">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{meta.emoji}</span>
          <h3 className="text-lg font-bold text-meadow-900">{meta.name}</h3>
        </div>
        <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-widest text-meadow-700/70">
          Click skill for proof
        </span>
      </div>
      <div
        className={cn(spanFull ? "grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4" : "space-y-3.5")}
      >
        {categorySkills.map((skill, skillIndex) => (
          <SkillBar
            key={skill.id}
            skill={skill}
            index={skillIndex}
            isExpanded={expandedSkillId === skill.id}
            onToggle={() => onToggleSkill(skill.id)}
          />
        ))}
      </div>
    </motion.div>
  );
};

const StatCard = ({
  stat,
  index,
}: {
  stat: { value: string; label: string; color: string };
  index: number;
}) => {
  const [gustRotate, setGustRotate] = useState(0);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const handleGust = (e: Event) => {
      const { vx } = (e as CustomEvent).detail;
      const delayMs = 250 + index * 50;
      timers.push(
        setTimeout(() => {
          const tilt = vx > 0 ? 4 : -4;
          setGustRotate(tilt);

          timers.push(setTimeout(() => setGustRotate(vx > 0 ? -1.8 : 1.8), 200));
          timers.push(setTimeout(() => setGustRotate(0), 400));
        }, delayMs)
      );
    };

    globalThis.addEventListener("nature-wind-gust", handleGust);
    return () => {
      globalThis.removeEventListener("nature-wind-gust", handleGust);
      timers.forEach(clearTimeout);
    };
  }, [index]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35, delay: 0.1 + index * 0.06 }}
      whileHover={{ scale: 1.03 }}
      animate={{ rotate: gustRotate }}
      className="text-center p-5 bg-white/80 backdrop-blur-md rounded-2xl border border-meadow-300/35 shadow-md origin-bottom hover:border-meadow-400/60 transition-all duration-300"
    >
      <div className={`text-2xl md:text-3xl font-bold ${stat.color} mb-1 select-none`}>
        {stat.value}
      </div>
      <div className="text-sm font-medium text-meadow-800/75 select-none">{stat.label}</div>
    </motion.div>
  );
};

export const SkillsSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>("sk-react");
  const prefersReducedMotion = useSafeReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const glowNearY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-35, 35]
  );
  const glowFarY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [-15, 15]);

  const groupedSkills = skills.reduce(
    (acc, skill) => {
      const category = skill.category as SkillCategory;
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(skill);
      return acc;
    },
    {} as Record<SkillCategory, Skill[]>
  );

  const categoryEntries = Object.entries(groupedSkills);

  const handleToggleSkill = (id: string) => {
    setExpandedSkillId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="relative py-24 md:py-32 overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, rgba(34, 73, 34, 0.2) 0%, rgba(232, 245, 204, 0.25) 10%, rgba(245, 251, 232, 0.22) 30%, rgba(245, 251, 232, 0.22) 70%, rgba(232, 245, 204, 0.25) 90%, rgba(211, 237, 158, 0.2) 100%)",
      }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(240,180,41,0.12),transparent_50%)]"
          style={{ y: glowNearY }}
        />
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(125,181,35,0.1),transparent_50%)]"
          style={{ y: glowFarY }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <ChapterMarker color="#344b18" />
          <AccentLineReveal className="bg-meadow-700" />
          <p className="text-meadow-900 font-semibold text-sm tracking-[0.3em] uppercase mb-3 drop-shadow-[0_1px_6px_rgba(255,255,255,0.7)]">
            Chapter Three
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-forest-950 mb-4 drop-shadow-[0_1px_10px_rgba(255,255,255,0.75)]">
            The <span className="text-forest-800">Meadow</span>
          </h2>
          <p className="text-forest-950/85 font-medium max-w-xl mx-auto drop-shadow-[0_1px_6px_rgba(255,255,255,0.65)]">
            A practical toolkit shaped by software, data, testing, and cloud work — click any skill
            to trace where it shipped in production.
          </p>
        </motion.div>

        {/* Skill categories balanced bento grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {categoryEntries.map(([category, categorySkills], index) => {
            const isLastOdd =
              categoryEntries.length % 2 === 1 && index === categoryEntries.length - 1;
            return (
              <SkillCategoryCard
                key={category}
                category={category as SkillCategory}
                categorySkills={categorySkills}
                index={index}
                spanFull={isLastOdd}
                expandedSkillId={expandedSkillId}
                onToggleSkill={handleToggleSkill}
              />
            );
          })}
        </div>

        {/* Summary stats */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6"
        >
          {[
            {
              value: `${skills.length}+`,
              label: "Technologies",
              color: "text-meadow-800",
            },
            {
              value: `${Math.round(skills.reduce((acc, s) => acc + s.level, 0) / skills.length)}%`,
              label: "Avg. Proficiency",
              color: "text-forest-700",
            },
            {
              value: categoryEntries.length.toString(),
              label: "Core Domains",
              color: "text-meadow-800",
            },
            {
              value: skills.filter((s) => s.level >= 85).length.toString(),
              label: "Primary Stack",
              color: "text-forest-700",
            },
          ].map((stat, i) => (
            <StatCard key={stat.label} stat={stat} index={i} />
          ))}
        </motion.div>

        {/* Beyond work — hobbies as plain tags */}
        {hobbies.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-12 text-center"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-forest-950/75 mb-4 drop-shadow-[0_1px_4px_rgba(255,255,255,0.6)]">
              Beyond the Screen
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {hobbies.map((hobby) => {
                const HobbyIcon = getHobbyIcon(hobby);
                return (
                  <span
                    key={hobby}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/80 border border-meadow-300/60 text-sm font-medium text-meadow-900 backdrop-blur-md shadow-sm"
                  >
                    <HobbyIcon className="w-3.5 h-3.5 text-meadow-700" />
                    {hobby}
                  </span>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
};
