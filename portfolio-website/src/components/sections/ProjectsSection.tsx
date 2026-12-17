"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  useTransform,
  useMotionValue,
  useMotionTemplate,
  useSpring,
  useReducedMotion,
} from "motion/react";
import { ExternalLink, Feather } from "lucide-react";
// lucide-react dropped brand/logo icons (Github) in its v1 rewrite;
// react-icons still bundles the same Lucide icon set including it, so
// pulling just this one from there keeps the identical outline style.
import { LuGithub } from "react-icons/lu";
import { projects } from "@/data/portfolio";
import { Project, type ProjectCategory } from "@/types";
import { cn } from "@/lib/utils";
import { focusReveal } from "@/lib/revealVariants";
import { ChapterMarker } from "@/components/ui/ChapterMarker";
import { scrollTo } from "@/lib/lenis";
import { useIsDesktopPointer } from "@/hooks/useIsDesktopPointer";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";

/* ──────────────────────────────────────────────────────────
   ProjectsSection – "Chapter 4: Stepping Stones"
   Projects presented as stepping stones across a river.
   Each card represents a modular piece of software,
   styled as a premium glassmorphic browser-chrome mockup
   and reacting to the cursor with high-fidelity 3D tilt.
   ────────────────────────────────────────────────────────── */

const categories: { value: ProjectCategory | "all"; label: string }[] = [
  { value: "all", label: "All Projects" },
  { value: "web", label: "Web Apps" },
  { value: "other", label: "Other" },
];

const ProjectCard = ({ project, index }: { project: Project; index: number }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);

  const activeSub = project.subProjects?.find((s) => s.id === selectedSubId);
  const displayTitle = activeSub ? activeSub.title : project.title;
  const displayDescription = activeSub ? activeSub.description : project.description;
  const displayImage = activeSub ? activeSub.image : project.image;
  // Falls back to the title when a real image description isn't set —
  // true today for sub-project thumbnails, which are placeholder stock
  // photos rather than actual screenshots (see ROADMAP.md).
  const displayImageAlt = activeSub ? activeSub.title : (project.imageAlt ?? project.title);
  const displayDemoUrl = activeSub ? activeSub.demoUrl : project.demoUrl;
  const displayTech = activeSub ? activeSub.technologies : project.technologies;

  // 3D Tilt Coordinates
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Spring physics for buttery-smooth elastic reactions
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [12, -12]), {
    damping: 25,
    stiffness: 180,
  });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-12, 12]), {
    damping: 25,
    stiffness: 180,
  });

  // Directional shadow shifts opposite to tilt to reinforce depth
  const shadowX = useTransform(rotateY, [-12, 12], [10, -10]);
  const shadowY = useTransform(rotateX, [-12, 12], [-10, 10]);
  const boxShadow = useMotionTemplate`${shadowX}px ${shadowY}px 32px rgba(0,0,0,0.18), 0 4px 12px rgba(0,0,0,0.08)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    // Normalize coordinates to range [-0.5, 0.5]
    const mouseX = e.clientX - rect.left - width / 2;
    const mouseY = e.clientY - rect.top - height / 2;

    x.set(mouseX / width);
    y.set(mouseY / height);

    // Apply exact specular reflection coordinates as local CSS variables
    const relativeX = e.clientX - rect.left;
    const relativeY = e.clientY - rect.top;
    el.style.setProperty("--mouse-x", `${(relativeX / width) * 100}%`);
    el.style.setProperty("--mouse-y", `${(relativeY / height) * 100}%`);

    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    setIsHovered(false);
  };

  const floatDelays = ["", "float-delay-1", "float-delay-2", "float-delay-3"];
  const delayClass = floatDelays[index % floatDelays.length];

  const AURA_COLORS: Record<string, string> = {
    web: "bg-[radial-gradient(circle,rgba(240,180,41,0.15)_0%,transparent_70%)]",
    other: "bg-[radial-gradient(circle,rgba(125,181,35,0.15)_0%,transparent_70%)]",
  };
  const auraColorClass =
    AURA_COLORS[project.category] ||
    "bg-[radial-gradient(circle,rgba(147,210,253,0.18)_0%,transparent_70%)]";

  return (
    <div className={cn("animate-stone-float", delayClass, "relative group w-full")}>
      {/* Category ambient aura backdrop */}
      <div
        className={cn(
          "absolute -inset-6 rounded-[50px] opacity-0 group-hover:opacity-100 blur-2xl transition-all duration-700 pointer-events-none z-0",
          auraColorClass
        )}
      />
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: index * 0.08 }}
        className="perspective-1000 w-full cursor-pointer select-none relative z-10"
      >
        <motion.div
          style={{
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
            boxShadow,
          }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchEnd={handleMouseLeave}
          onTouchCancel={handleMouseLeave}
          className="group relative rounded-3xl overflow-hidden border border-stone-200/40 bg-gradient-to-b from-[#efede6] to-[#ddd9cc]"
        >
          {/* Specular sheen reflection overlay */}
          <div
            className="absolute inset-0 z-20 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background:
                "radial-gradient(circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(255,255,255,0.2) 0%, transparent 60%)",
            }}
          />

          {/* Browser Chrome Shell Wrapper */}
          <div className="p-3 pb-0" style={{ transform: "translateZ(20px)" }}>
            <div className="rounded-2xl overflow-hidden shadow-inner border border-stone-200/50 bg-stone-100/40 backdrop-blur-sm">
              {/* Minimalist Tab/Header Chrome Bar */}
              <div className="flex items-center justify-between px-3 pt-2 bg-stone-100/70 backdrop-blur-md border-b border-stone-200/30 overflow-visible shrink-0">
                <div className="flex items-center gap-1 pb-2 shrink-0">
                  <div className="w-2 h-2 rounded-full bg-[#FF5F56] shadow-sm shadow-[#FF5F56]/20" />
                  <div className="w-2 h-2 rounded-full bg-[#FFBD2E] shadow-sm shadow-[#FFBD2E]/20" />
                  <div className="w-2 h-2 rounded-full bg-[#27C93F] shadow-sm shadow-[#27C93F]/20" />
                </div>

                {project.subProjects ? (
                  <div
                    data-lenis-prevent
                    className="flex items-end gap-0.5 px-1.5 overflow-x-auto scrollbar-none max-w-[85%] -mb-[1px]"
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSubId(null);
                      }}
                      className={cn(
                        "px-1.5 py-1 text-[8.5px] font-medium rounded-t-lg transition-all border-t border-x shrink-0 select-none",
                        selectedSubId === null
                          ? "bg-white border-stone-200/50 text-forest-800 font-bold shadow-[0_-2px_6px_rgba(0,0,0,0.03)]"
                          : "bg-transparent border-transparent text-stone-500 hover:text-stone-700"
                      )}
                    >
                      ✦ Studio
                    </button>
                    {project.subProjects.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSubId(sub.id);
                        }}
                        className={cn(
                          "px-1.5 py-1 text-[8.5px] font-medium rounded-t-lg transition-all border-t border-x shrink-0 select-none",
                          selectedSubId === sub.id
                            ? "bg-white border-stone-200/50 text-forest-800 font-bold shadow-[0_-2px_6px_rgba(0,0,0,0.03)]"
                            : "bg-transparent border-transparent text-stone-500 hover:text-stone-700"
                        )}
                      >
                        {sub.title.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-[10px] font-mono font-bold tracking-wider text-stone-400 select-none pb-2">
                    {project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.app
                  </span>
                )}

                <div className="w-2 pb-2 shrink-0" />
              </div>

              {/* Frame Viewport */}
              <div className="relative h-44 overflow-hidden bg-stone-900">
                <motion.div
                  key={displayImage}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, scale: isHovered ? 1.05 : 1 }}
                  transition={{ duration: 0.4 }}
                  className="relative w-full h-full"
                >
                  <Image
                    src={displayImage}
                    alt={displayImageAlt}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 380px"
                    quality={85}
                  />
                </motion.div>

                {/* Hover actions panel — CSS-driven opacity (group-hover +
                    group-focus-within) rather than the isHovered React state,
                    so the demo/GitHub links are actually visible when a
                    keyboard user tabs to them, not just on mouse hover. */}
                <div className="absolute inset-0 bg-forest-950/65 backdrop-blur-[2px] flex items-center justify-center gap-3 z-30 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300">
                  {displayDemoUrl && (
                    <motion.a
                      href={displayDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open live demo of ${displayTitle}`}
                      title={`Open live demo of ${displayTitle}`}
                      className="p-3 bg-white/20 hover:bg-white/35 backdrop-blur-md rounded-full text-white transition-colors border border-white/20"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </motion.a>
                  )}
                  {project.githubUrl && (
                    <motion.a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View source code for ${displayTitle} on GitHub`}
                      title={`View source code for ${displayTitle} on GitHub`}
                      className="p-3 bg-white/20 hover:bg-white/35 backdrop-blur-md rounded-full text-white transition-colors border border-white/20"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <LuGithub className="w-4 h-4" />
                    </motion.a>
                  )}
                </div>

                {/* Featured banner */}
                {project.featured && (
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-dawn-500/90 backdrop-blur-md text-white text-[10px] font-bold tracking-wider uppercase rounded-full shadow-md z-10 border border-dawn-400/20 select-none">
                    <Feather className="w-2.5 h-2.5" />
                    Featured
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Editorial Text Content Block */}
          <div className="relative p-6 z-10 select-none" style={{ transform: "translateZ(30px)" }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-forest-700 uppercase tracking-widest bg-forest-600/10 px-2 py-0.5 rounded-md">
                {project.category}
              </span>
              <span className="text-[10px] font-mono text-stone-500 font-semibold">
                {new Date(project.createdAt).getFullYear()}
              </span>
            </div>

            <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-forest-700 transition-colors h-7 overflow-hidden text-ellipsis whitespace-nowrap">
              {displayTitle}
            </h3>

            <p className="text-stone-700 text-xs mb-4 leading-relaxed line-clamp-2 min-h-[2.5rem]">
              {displayDescription}
            </p>

            {/* Core tech badges */}
            <div className="flex flex-wrap gap-1.5 mb-4 h-[22px] overflow-hidden">
              {displayTech.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="px-2 py-0.5 text-[9px] font-semibold bg-forest-50/50 text-forest-800/80 rounded-md border border-forest-200/30"
                >
                  {tech}
                </span>
              ))}
              {displayTech.length > 3 && (
                <span className="px-1.5 py-0.5 text-[9px] font-semibold bg-forest-50/50 text-forest-800/80 rounded-md border border-forest-200/30">
                  +{displayTech.length - 3}
                </span>
              )}
            </div>

            {/* Action Links */}
            <div className="flex items-center gap-4">
              {displayDemoUrl && (
                <a
                  href={displayDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-forest-700 hover:text-forest-900 text-xs font-bold transition-colors uppercase tracking-wider border-b border-transparent hover:border-forest-700"
                >
                  Open App →
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-stone-700 hover:text-stone-900 text-xs font-semibold transition-colors uppercase tracking-wider border-b border-transparent hover:border-stone-500"
                >
                  Codebase
                </a>
              )}
              <Link
                href={`/projects/${project.slug}`}
                className="text-forest-700 hover:text-forest-900 text-xs font-bold transition-colors uppercase tracking-wider border-b border-transparent hover:border-forest-700"
              >
                Case Study →
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

/* ──────────────────────────────────────────────────────────
   Custom hook: encapsulates all horizontal scroll pinning,
   rAF animation, and DOM-based positioning logic.
   Extracted to keep ProjectsSection below the cognitive
   complexity threshold.
   ────────────────────────────────────────────────────────── */
function useHorizontalScroll(
  isDesktop: boolean,
  filteredProjects: Project[],
  containerRef: React.RefObject<HTMLDivElement | null>,
  trackRef: React.RefObject<HTMLDivElement | null>,
  stickyRef: React.RefObject<HTMLDivElement | null>,
  bgRef: React.RefObject<HTMLDivElement | null>,
  progressBarRef: React.RefObject<HTMLDivElement | null>,
  progressTextRef: React.RefObject<HTMLSpanElement | null>
) {
  const [scrollRange, setScrollRange] = useState(0);
  const [containerHeight, setContainerHeight] = useState<number | null>(null);
  // currentIndex drives arrow button visibility — updated at ~5fps so it
  // never triggers re-renders on every animation frame.
  const [currentIndex, setCurrentIndex] = useState(0);

  const animatedProgress = useRef(0);
  const targetProgress = useRef(0);
  const scrollRangeRef = useRef(0);
  const filteredCountRef = useRef(filteredProjects.length);

  useEffect(() => {
    scrollRangeRef.current = scrollRange;
  }, [scrollRange]);

  useEffect(() => {
    filteredCountRef.current = filteredProjects.length;
  }, [filteredProjects]);

  // Recalculate pixel-based translation boundaries whenever the track's
  // actual rendered width changes — mount, category-filter switch, font/image
  // layout shifts, or a window resize. A ResizeObserver (rather than a fixed
  // setTimeout) means this is always correct regardless of how long the
  // filter crossfade animation takes to settle, since trackRef now lives on
  // a stable wrapper that's never unmounted by the filter transition.
  useEffect(() => {
    if (!isDesktop) return;
    const node = trackRef.current;
    if (!node) return;

    const recalculate = () => {
      if (!trackRef.current) return;
      const range = Math.max(0, trackRef.current.scrollWidth - window.innerWidth);
      setScrollRange(range);
      scrollRangeRef.current = range;
      setContainerHeight(window.innerHeight + range);
    };

    recalculate();

    const resizeObserver = new ResizeObserver(recalculate);
    resizeObserver.observe(node);
    globalThis.addEventListener("resize", recalculate);

    return () => {
      resizeObserver.disconnect();
      globalThis.removeEventListener("resize", recalculate);
    };
  }, [isDesktop, trackRef]);

  // Scroll listener — only writes to refs, zero React state changes.
  useEffect(() => {
    if (!isDesktop) {
      animatedProgress.current = 0;
      targetProgress.current = 0;
      return;
    }

    const updateScrollState = () => {
      if (!containerRef.current || !stickyRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const range = scrollRangeRef.current;
      targetProgress.current = Math.min(1, Math.max(0, -rect.top / Math.max(1, range)));

      if (rect.top >= 0) {
        stickyRef.current.style.position = "absolute";
        stickyRef.current.style.top = "0px";
      } else if (rect.bottom <= window.innerHeight) {
        stickyRef.current.style.position = "absolute";
        stickyRef.current.style.top = `${range}px`;
      } else {
        stickyRef.current.style.position = "fixed";
        stickyRef.current.style.top = "0px";
      }
    };

    updateScrollState();
    globalThis.addEventListener("scroll", updateScrollState, { passive: true });
    globalThis.addEventListener("resize", updateScrollState);
    return () => {
      globalThis.removeEventListener("scroll", updateScrollState);
      globalThis.removeEventListener("resize", updateScrollState);
    };
  }, [isDesktop, containerHeight, containerRef, stickyRef]);

  // Continuous RAF loop. All progress UI is updated via direct DOM refs so
  // zero React re-renders happen during animation. currentIndex (arrow buttons)
  // updates via React state but only every 12 frames (~5fps) — far below the
  // threshold where card re-renders would be noticeable.
  //
  // The catch-up uses deltaTime-based exponential smoothing rather than a
  // fixed fraction-per-frame. A fixed-per-frame lerp (the old `diff * 0.2`)
  // has unbounded lag under fast, continuous scrolling — if the target moves
  // faster than the lerp converges, the visible track perpetually trails
  // behind it. Since the pin/unpin state (fixed vs absolute, in the sibling
  // effect above) is computed instantly and exactly from the same scroll
  // position with no smoothing at all, a big enough lag let the section
  // visually un-pin before the track had caught up — exactly the "stuck"
  // desync at fast scroll speeds. Exponential smoothing with a real-time
  // half-life bounds the maximum lag to a constant (~120ms) regardless of
  // scroll speed or frame rate, so it can never fall meaningfully behind.
  useEffect(() => {
    if (!isDesktop) return;

    const track = trackRef.current;
    const bg = bgRef.current;

    if (track) track.style.willChange = "transform";
    if (bg) bg.style.willChange = "transform";

    let rafId: number;
    let frame = 0;
    let lastTime = performance.now();
    const CATCH_UP_RATE = 22; // higher = snappier, bounded lag ~= 1/CATCH_UP_RATE seconds

    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const diff = targetProgress.current - animatedProgress.current;
      const catchUp = 1 - Math.exp(-CATCH_UP_RATE * dt);
      animatedProgress.current =
        Math.abs(diff) > 0.0002
          ? animatedProgress.current + diff * catchUp
          : targetProgress.current;

      const p = animatedProgress.current;
      const range = scrollRangeRef.current;

      // GPU-composited transform — no layout, no paint
      if (track) track.style.transform = `translate3d(${-range * p}px, 0, 0)`;
      if (bg) bg.style.transform = `translate3d(${-range * 0.32 * p}px, 0, 0)`;

      // Direct DOM updates — zero React re-renders
      if (progressBarRef.current) progressBarRef.current.style.width = `${p * 100}%`;
      if (progressTextRef.current)
        progressTextRef.current.textContent = `${Math.round(p * 100)}% Crossed`;

      // React state update at ~5fps only — drives arrow button visibility
      frame++;
      if (frame >= 12) {
        frame = 0;
        const count = filteredCountRef.current;
        const idx = Math.max(0, Math.min(count - 1, Math.round(p * (count - 1 || 1))));
        setCurrentIndex(idx);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      if (track) track.style.willChange = "auto";
      if (bg) bg.style.willChange = "auto";
    };
  }, [isDesktop, trackRef, bgRef, progressBarRef, progressTextRef]);

  return { scrollRange, containerHeight, currentIndex };
}

/* ──────────────────────────────────────────────────────────
   Sub-components extracted to keep ProjectsSection below
   the cognitive complexity threshold.
   ────────────────────────────────────────────────────────── */

interface DesktopLayoutProps {
  readonly stickyRef: React.Ref<HTMLDivElement>;
  readonly bgRef: React.Ref<HTMLDivElement>;
  readonly trackRef: React.Ref<HTMLDivElement>;
  readonly progressBarRef: React.Ref<HTMLDivElement>;
  readonly progressTextRef: React.Ref<HTMLSpanElement>;
  readonly activeCategory: ProjectCategory | "all";
  readonly filteredProjects: Project[];
  readonly currentIndex: number;
  readonly canScrollLeft: boolean;
  readonly canScrollRight: boolean;
  readonly handleCategoryChange: (cat: ProjectCategory | "all") => void;
  readonly scrollToProject: (index: number) => void;
  /** The river-flow background SVG's stroke-dashoffset keyframe animations
   * run forever once started (they're plain CSS classes) — only apply them
   * while the section is actually near the viewport, confirmed via a real
   * production trace flagging this exact svg.w-full.h-full element for
   * continuous non-composited animation cost. */
  readonly riverAnimationActive: boolean;
}

function DesktopLayout({
  stickyRef,
  bgRef,
  trackRef,
  progressBarRef,
  progressTextRef,
  activeCategory,
  filteredProjects,
  currentIndex,
  canScrollLeft,
  canScrollRight,
  handleCategoryChange,
  scrollToProject,
  riverAnimationActive,
}: DesktopLayoutProps) {
  return (
    <div
      ref={stickyRef}
      className="h-screen flex flex-col justify-start pt-20 pb-8 overflow-hidden z-10 absolute left-0 right-0"
      style={{ top: 0 }}
    >
      <div
        ref={bgRef}
        className="absolute inset-y-0 left-0 w-[200vw] pointer-events-none select-none opacity-[0.22] z-0"
      >
        <svg className="w-full h-full text-river-400" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M 0,200 Q 400,280 800,200 T 1600,200 T 2400,200 T 3200,200"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="10,12"
            className={riverAnimationActive ? "animate-river-flow-1" : undefined}
          />
          <path
            d="M 100,450 Q 500,400 900,450 T 1700,450 T 2500,450 T 3300,450"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6,8"
            className={riverAnimationActive ? "animate-river-flow-2" : undefined}
          />
          <path
            d="M 50,700 Q 450,780 850,700 T 1650,700 T 2450,700 T 3250,700"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="14,14"
            className={riverAnimationActive ? "animate-river-flow-3" : undefined}
          />
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-12 md:px-24 mb-5 flex flex-col md:flex-row md:items-end justify-between gap-6 shrink-0 select-none">
        <div>
          <ChapterMarker color="#257bea" className="mx-0" />
          <p className="text-river-800 text-xs font-semibold tracking-[0.3em] uppercase mb-1.5 drop-shadow-[0_1px_6px_rgba(255,255,255,0.75)]">
            Chapter Four
          </p>
          <h2 className="text-4xl font-bold text-stone-900 drop-shadow-[0_1px_10px_rgba(255,255,255,0.8)]">
            Stepping <span className="text-river-700">Stones</span>
          </h2>
        </div>
        <div className="flex gap-2">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => handleCategoryChange(cat.value)}
              className={cn(
                "px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-300 cursor-pointer",
                activeCategory === cat.value
                  ? "bg-forest-700 text-white shadow-md shadow-forest-900/15"
                  : "bg-white/80 backdrop-blur-md text-stone-800 border border-stone-300/60 hover:bg-white shadow-sm"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 w-full select-none">
        {/* Inset right arrow (pr-20 lg:pr-24) so it stays completely clear of MountainAscentHUD on the right rail */}
        <div className="absolute inset-y-0 left-0 right-0 pointer-events-none flex items-center justify-between pl-6 lg:pl-10 pr-20 lg:pr-24 z-30">
          <motion.button
            initial={{ opacity: 0, x: -10 }}
            animate={{
              opacity: canScrollLeft ? 1 : 0,
              x: canScrollLeft ? 0 : -10,
              pointerEvents: canScrollLeft ? "auto" : "none",
            }}
            onClick={() => scrollToProject(currentIndex - 1)}
            disabled={!canScrollLeft}
            aria-hidden={!canScrollLeft}
            tabIndex={canScrollLeft ? 0 : -1}
            className="p-4 rounded-full bg-white/85 hover:bg-white text-stone-800 border border-stone-200/60 backdrop-blur-md shadow-lg transition-all duration-300 pointer-events-auto hover:scale-110 active:scale-95 group/btn"
            aria-label="Previous Project"
          >
            <svg
              className="w-5 h-5 transition-transform group-hover/btn:-translate-x-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </motion.button>
          <motion.button
            initial={{ opacity: 0, x: 10 }}
            animate={{
              opacity: canScrollRight ? 1 : 0,
              x: canScrollRight ? 0 : 10,
              pointerEvents: canScrollRight ? "auto" : "none",
            }}
            onClick={() => scrollToProject(currentIndex + 1)}
            disabled={!canScrollRight}
            aria-hidden={!canScrollRight}
            tabIndex={canScrollRight ? 0 : -1}
            className="p-4 rounded-full bg-white/85 hover:bg-white text-stone-800 border border-stone-200/60 backdrop-blur-md shadow-lg transition-all duration-300 pointer-events-auto hover:scale-110 active:scale-95 group/btn"
            aria-label="Next Project"
          >
            <svg
              className="w-5 h-5 transition-transform group-hover/btn:translate-x-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </motion.button>
        </div>

        {/* trackRef lives on this stable wrapper, never on the AnimatePresence
            child below — the child fully unmounts/remounts on every category
            switch, which previously left the horizontal-scroll math measuring
            a stale or detached node until the next window resize. A
            ResizeObserver on this stable node (see useHorizontalScroll)
            recalculates the instant the real content settles, regardless of
            how long the crossfade animation takes. */}
        <div ref={trackRef} className="w-max">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4 }}
              className="flex gap-8 px-12 md:px-24 w-max py-4"
            >
              {filteredProjects.map((project, index) => (
                <div key={project.id} className="w-[380px] shrink-0">
                  <ProjectCard project={project} index={index} />
                </div>
              ))}
              {filteredProjects.length === 0 && (
                <div className="w-screen flex items-center justify-center py-12 pr-48">
                  <p className="text-stone-500">No projects found in this category.</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-12 md:px-24 mt-5 flex flex-col gap-3 select-none shrink-0">
        <div className="px-5 py-3.5 rounded-2xl bg-forest-950/65 backdrop-blur-md border border-white/15 shadow-lg">
          <div className="w-full h-1.5 bg-white/20 rounded-full relative">
            <div
              ref={progressBarRef}
              className="absolute top-0 bottom-0 left-0 bg-dawn-400 rounded-full"
              style={{ width: "0%" }}
            />
            {filteredProjects.map((proj, idx) => {
              const isActive = idx <= currentIndex;
              return (
                <button
                  key={proj.id}
                  onClick={() => scrollToProject(idx)}
                  className={cn(
                    "absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 transition-all duration-500 cursor-pointer shadow-sm hover:scale-125",
                    isActive
                      ? "bg-dawn-400 border-dawn-200 scale-110"
                      : "bg-forest-950 border-white/40 hover:border-dawn-300"
                  )}
                  style={{
                    left: `${(idx / (filteredProjects.length - 1 || 1)) * 100}%`,
                    transform: `translate(-50%, -50%)`,
                  }}
                  aria-label={`Go to project ${idx + 1}`}
                />
              );
            })}
          </div>
          <div className="flex justify-between items-center text-xs text-white/80 mt-3">
            <div className="flex items-center gap-2">
              <span className="font-medium text-white/85">
                Scroll down to step across the river
              </span>
              <span className="animate-bounce text-dawn-300">→</span>
            </div>
            <div className="flex gap-6 font-mono font-medium text-dawn-200">
              <span>{filteredProjects.length} Stones</span>
              <span ref={progressTextRef}>0% Crossed</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface MobileLayoutProps {
  readonly activeCategory: ProjectCategory | "all";
  readonly filteredProjects: Project[];
  readonly handleCategoryChange: (cat: ProjectCategory | "all") => void;
}

function MobileLayout({
  activeCategory,
  filteredProjects,
  handleCategoryChange,
}: MobileLayoutProps) {
  return (
    <div className="relative z-10 max-w-7xl mx-auto px-6">
      {/* Content comes into focus, like a ripple settling on the river */}
      <motion.div
        variants={focusReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="text-center mb-12"
      >
        <ChapterMarker color="#257bea" />
        <p className="text-river-800 text-sm font-semibold tracking-[0.3em] uppercase mb-3 drop-shadow-[0_1px_6px_rgba(255,255,255,0.75)]">
          Chapter Four
        </p>
        <h2 className="text-3xl font-bold text-stone-900 mb-3 drop-shadow-[0_1px_10px_rgba(255,255,255,0.8)]">
          Stepping <span className="text-river-700">Stones</span>
        </h2>
        <p className="text-stone-800 font-medium max-w-xl mx-auto text-sm drop-shadow-[0_1px_6px_rgba(255,255,255,0.7)]">
          Products and experiments — stepping stones across the river of practice.
        </p>
      </motion.div>
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {categories.map((cat) => (
          <button
            key={cat.value}
            onClick={() => handleCategoryChange(cat.value)}
            className={cn(
              "px-4 py-2 rounded-full text-xs font-medium transition-all duration-300",
              activeCategory === cat.value
                ? "bg-forest-700 text-white"
                : "bg-white/60 text-stone-600 border border-stone-300/40"
            )}
          >
            {cat.label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeCategory}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-6"
        >
          {filteredProjects.map((project, index) => (
            <ProjectCard key={project.id} project={project} index={index} />
          ))}
        </motion.div>
      </AnimatePresence>
      {filteredProjects.length === 0 && (
        <div className="text-center py-12">
          <p className="text-stone-500">No projects found in this category.</p>
        </div>
      )}
    </div>
  );
}

export const ProjectsSection = () => {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory | "all">("all");
  const isDesktopPointer = useIsDesktopPointer(1024);
  const prefersReducedMotion = useReducedMotion();
  // The pinned horizontal-scroll-jack layout is a lot of continuous motion —
  // reduced-motion visitors get the calmer grid (MobileLayout) regardless of
  // screen width, not just individual animations toned down within it.
  const isDesktop = isDesktopPointer && !prefersReducedMotion;

  const filteredProjects =
    activeCategory === "all" ? projects : projects.filter((p) => p.category === activeCategory);

  const handleCategoryChange = (category: ProjectCategory | "all") => {
    setActiveCategory(category);
  };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);

  // Purely additive — observes the same section without touching any of
  // the existing pin/scroll math above.
  const { elementRef: nearViewportRef, isIntersecting: riverAnimationActive } =
    useIntersectionObserver({ rootMargin: "50% 0px 50% 0px", triggerOnce: false });
  const setSectionRef = useCallback(
    (el: HTMLElement | null) => {
      nearViewportRef.current = el;
      containerRef.current = isDesktop ? (el as HTMLDivElement | null) : null;
    },
    [isDesktop, nearViewportRef]
  );

  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressTextRef = useRef<HTMLSpanElement>(null);

  const { scrollRange, containerHeight, currentIndex } = useHorizontalScroll(
    isDesktop,
    filteredProjects,
    containerRef,
    trackRef,
    stickyRef,
    bgRef,
    progressBarRef,
    progressTextRef
  );

  const scrollToProject = (index: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const absoluteTop = window.scrollY + rect.top;
    const ti = Math.max(0, Math.min(filteredProjects.length - 1, index));
    const fraction = ti / (filteredProjects.length - 1 || 1);
    scrollTo(absoluteTop + fraction * scrollRange);
  };

  return (
    <section
      id="projects"
      ref={setSectionRef}
      className={cn(
        "relative",
        isDesktop ? "py-0 overflow-visible" : "overflow-hidden py-24 md:py-32"
      )}
      style={{
        height: isDesktop ? `${containerHeight ?? window.innerHeight}px` : undefined,
        background:
          "linear-gradient(180deg, rgba(211, 237, 158, 0.2) 0%, rgba(219, 239, 254, 0.15) 10%, rgba(239, 248, 255, 0.1) 30%, rgba(239, 248, 255, 0.1) 70%, rgba(219, 239, 254, 0.15) 90%, rgba(191, 227, 254, 0.25) 100%)",
      }}
    >
      <div className="absolute inset-0 pointer-events-none z-0">
        {/* Blend from meadow-green above into river-blue below */}
        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-[rgba(232,245,204,0.35)] to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[rgba(219,239,254,0.3)] to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(147,210,253,0.15),transparent_60%)]" />
      </div>

      {isDesktop ? (
        <DesktopLayout
          stickyRef={stickyRef}
          bgRef={bgRef}
          trackRef={trackRef}
          progressBarRef={progressBarRef}
          progressTextRef={progressTextRef}
          activeCategory={activeCategory}
          filteredProjects={filteredProjects}
          currentIndex={currentIndex}
          canScrollLeft={currentIndex > 0}
          canScrollRight={currentIndex < filteredProjects.length - 1}
          handleCategoryChange={handleCategoryChange}
          scrollToProject={scrollToProject}
          riverAnimationActive={riverAnimationActive}
        />
      ) : (
        <MobileLayout
          activeCategory={activeCategory}
          filteredProjects={filteredProjects}
          handleCategoryChange={handleCategoryChange}
        />
      )}

      {!isDesktop && (
        <div className="max-w-7xl mx-auto px-6 mt-16 grid grid-cols-2 gap-4 text-center">
          {[
            { value: `${projects.length}+`, label: "Total Projects", color: "text-forest-700" },
            {
              value: `${new Set(projects.flatMap((p) => p.technologies)).size}+`,
              label: "Tech Used",
              color: "text-river-600",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 bg-white/40 backdrop-blur-sm rounded-xl border border-stone-200/30"
            >
              <div className={`text-xl font-bold ${stat.color} mb-1`}>{stat.value}</div>
              <div className="text-xs text-stone-500">{stat.label}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
