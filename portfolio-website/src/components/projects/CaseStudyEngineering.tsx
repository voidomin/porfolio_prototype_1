"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Layers,
  Scale,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { ArchitectureNode, ProjectTradeoff } from "@/types";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { cn } from "@/lib/utils";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";

interface ArchitectureFlowProps {
  summary: string;
  nodes: ArchitectureNode[];
}

export function ArchitectureFlow({ summary, nodes }: Readonly<ArchitectureFlowProps>) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");
  const [isTracing, setIsTracing] = useState<boolean>(false);
  const prefersReducedMotion = useSafeReducedMotion();

  const activeNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const activeIndex = Math.max(
    0,
    nodes.findIndex((n) => n.id === activeNode?.id)
  );

  // Auto-step through pipeline stages when "Trace Flow" is toggled on
  useEffect(() => {
    if (!isTracing || nodes.length < 2) return;
    const timer = setInterval(() => {
      setSelectedId((prevId) => {
        const curIdx = nodes.findIndex((n) => n.id === prevId);
        const nextIdx = (curIdx + 1) % nodes.length;
        return nodes[nextIdx].id;
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [isTracing, nodes]);

  if (nodes.length === 0 || !activeNode) return null;

  const prevNode = activeIndex > 0 ? nodes[activeIndex - 1] : null;
  const nextNode = activeIndex < nodes.length - 1 ? nodes[activeIndex + 1] : null;

  const selectNode = (id: string) => {
    setIsTracing(false);
    setSelectedId(id);
  };

  return (
    <GlassPanel padding="lg" className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-river-600" />
          <h2 className="text-xs font-bold uppercase tracking-widest text-forest-700">
            System Architecture
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsTracing((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border",
              isTracing
                ? "bg-forest-900 text-dawn-300 border-forest-700 shadow-sm"
                : "bg-white/80 text-stone-700 border-stone-200 hover:border-forest-400/60"
            )}
          >
            {isTracing ? (
              <>
                <Pause className="w-3 h-3 fill-current" />
                Tracing Flow
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                Trace Flow
              </>
            )}
          </button>

          <div className="inline-flex items-center rounded-full border border-stone-200 bg-white/80 p-0.5">
            <button
              type="button"
              onClick={() => selectNode(nodes[(activeIndex - 1 + nodes.length) % nodes.length].id)}
              aria-label="Previous architecture stage"
              className="p-1 rounded-full text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[10px] font-mono font-semibold text-stone-500">
              {activeIndex + 1}/{nodes.length}
            </span>
            <button
              type="button"
              onClick={() => selectNode(nodes[(activeIndex + 1) % nodes.length].id)}
              aria-label="Next architecture stage"
              className="p-1 rounded-full text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <p className="text-sm text-stone-600 leading-relaxed mb-6">{summary}</p>

      {/* Signal-flow pipeline diagram */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative mb-5">
        {nodes.map((node, index) => {
          const isSelected = node.id === activeNode.id;
          const isUpstream = index < activeIndex;
          const isLast = index === nodes.length - 1;
          const isActiveConnector = index === activeIndex || index === activeIndex - 1;

          return (
            <div key={node.id} className="relative flex flex-col">
              <button
                type="button"
                onClick={() => selectNode(node.id)}
                aria-pressed={isSelected}
                className={cn(
                  "group relative flex-1 text-left rounded-2xl p-4 border transition-all duration-300 cursor-pointer focus:outline-none",
                  isSelected
                    ? "bg-forest-900 text-white border-forest-700 shadow-lg shadow-forest-900/20 ring-2 ring-dawn-400/50"
                    : isUpstream
                      ? "bg-forest-50/70 hover:bg-white text-stone-900 border-forest-300/80 shadow-sm"
                      : "bg-white/80 hover:bg-white text-stone-900 border-stone-200/90 hover:border-forest-400/60 shadow-sm"
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={cn(
                      "text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md",
                      isSelected
                        ? "bg-white/15 text-dawn-300"
                        : isUpstream
                          ? "bg-forest-700/15 text-forest-800"
                          : "bg-river-500/10 text-river-700"
                    )}
                  >
                    0{index + 1} · {node.layer}
                  </span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 w-2 rounded-full bg-dawn-400",
                        !prefersReducedMotion && "animate-pulse"
                      )}
                    />
                  )}
                </div>

                <h3
                  className={cn(
                    "text-sm font-bold leading-snug mb-2.5",
                    isSelected ? "text-white" : "text-stone-900 group-hover:text-forest-800"
                  )}
                >
                  {node.title}
                </h3>

                <div className="flex flex-wrap gap-1">
                  {node.tech.map((t) => (
                    <span
                      key={t}
                      className={cn(
                        "text-[10px] font-medium px-2 py-0.5 rounded-full border",
                        isSelected
                          ? "bg-white/10 text-forest-100 border-white/15"
                          : "bg-stone-100 text-stone-700 border-stone-200/80"
                      )}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </button>

              {/* Animated signal connector between nodes */}
              {!isLast && (
                <>
                  <div
                    aria-hidden="true"
                    className={cn(
                      "hidden md:flex absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 w-5 h-5 rounded-full border shadow-sm items-center justify-center pointer-events-none transition-all duration-300",
                      isActiveConnector
                        ? "bg-dawn-400 border-dawn-500 text-stone-950 scale-110 shadow-md"
                        : isUpstream
                          ? "bg-forest-100 border-forest-300 text-forest-700"
                          : "bg-white border-stone-200 text-stone-400"
                    )}
                  >
                    <ArrowRight className="w-3 h-3" />
                  </div>
                  <div
                    aria-hidden="true"
                    className={cn(
                      "flex md:hidden justify-center py-1 pointer-events-none transition-colors",
                      isActiveConnector ? "text-dawn-600" : "text-stone-400"
                    )}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected stage detail drawer with upstream/downstream navigation */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeNode.id}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="rounded-2xl bg-forest-950/[0.04] border border-forest-800/15 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-forest-700">
              Stage 0{activeIndex + 1}: {activeNode.title}
            </span>
            <span className="text-stone-300">·</span>
            <span className="text-xs font-medium text-stone-500">{activeNode.layer}</span>
          </div>
          <p className="text-sm text-stone-700 leading-relaxed">{activeNode.detail}</p>

          {(prevNode || nextNode) && (
            <div className="mt-4 pt-3 border-t border-forest-900/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              {prevNode ? (
                <button
                  type="button"
                  onClick={() => selectNode(prevNode.id)}
                  className="inline-flex items-center gap-1.5 text-stone-600 hover:text-forest-800 transition-colors cursor-pointer"
                >
                  <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
                    ← From:
                  </span>
                  <span className="font-semibold underline decoration-stone-300 underline-offset-2">
                    {prevNode.title}
                  </span>
                </button>
              ) : (
                <span className="text-[10px] font-mono uppercase tracking-wider text-forest-700/80">
                  ● Pipeline Entry Point
                </span>
              )}

              {nextNode ? (
                <button
                  type="button"
                  onClick={() => selectNode(nextNode.id)}
                  className="inline-flex items-center gap-1.5 text-stone-600 hover:text-forest-800 transition-colors cursor-pointer ml-auto"
                >
                  <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
                    Feeds into →
                  </span>
                  <span className="font-semibold underline decoration-stone-300 underline-offset-2">
                    {nextNode.title}
                  </span>
                </button>
              ) : (
                <span className="text-[10px] font-mono uppercase tracking-wider text-forest-700/80 ml-auto">
                  ● Final Output Stage
                </span>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </GlassPanel>
  );
}

interface EngineeringTradeoffsProps {
  tradeoffs: ProjectTradeoff[];
}

export function EngineeringTradeoffs({ tradeoffs }: Readonly<EngineeringTradeoffsProps>) {
  if (tradeoffs.length === 0) return null;

  return (
    <GlassPanel padding="lg" className="mb-6">
      <div className="flex items-center gap-2 mb-5">
        <Scale className="w-4 h-4 text-dawn-700" />
        <h2 className="text-xs font-bold uppercase tracking-widest text-forest-700">
          Key Engineering Decisions &amp; Tradeoffs
        </h2>
      </div>

      <div className="space-y-4">
        {tradeoffs.map((item, idx) => (
          <div
            key={item.decision}
            className="rounded-2xl bg-white/80 border border-stone-200/80 p-5 shadow-sm"
          >
            <div className="flex items-start gap-3 mb-3.5">
              <span className="shrink-0 w-6 h-6 rounded-full bg-forest-800 text-white text-xs font-mono font-bold flex items-center justify-center mt-0.5">
                {idx + 1}
              </span>
              <h3 className="text-base font-bold text-stone-900 leading-snug">{item.decision}</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-0 sm:pl-9">
              <div className="rounded-xl bg-forest-50/80 border border-forest-200/60 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-forest-600 shrink-0" />
                  Why This Approach
                </div>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  {item.rationale}
                </p>
              </div>

              <div className="rounded-xl bg-dawn-50/90 border border-dawn-200/70 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-dawn-800 mb-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-dawn-600 shrink-0" />
                  Tradeoff &amp; Constraint
                </div>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">{item.tradeoff}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}
