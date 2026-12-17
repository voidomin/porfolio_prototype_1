"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Search, ArrowRight, Command, Check } from "lucide-react";
import { navigationItems, projects, blogPosts, contactInfo, socialLinks } from "@/data/portfolio";
import { scrollTo } from "@/lib/lenis";
import { useFocusTrap } from "@/hooks/useFocusTrap";

/* ──────────────────────────────────────────────────────────
   CommandPalette – Cmd/Ctrl+K quick-jump. Mounted once in the
   root layout so it works on every route, including the
   sub-pages (blog posts, project case studies, photography)
   that otherwise have no persistent navigation of their own.
   ────────────────────────────────────────────────────────── */

interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  group: "Sections" | "Pages" | "Projects" | "Writing" | "Actions";
  action: () => void;
}

const PALETTE_DISCOVERED_KEY = "palette-discovered";

export const CommandPalette = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  // Defaults to "already discovered" so the very first paint (server and
  // client) never shows the nudge — it only appears once an effect confirms,
  // after mount, that this visitor genuinely hasn't opened the palette
  // before. Mirrors LoadingScreen.tsx's fail-open try/catch shape, but with
  // localStorage (persists across sessions) instead of sessionStorage, since
  // this is a "seen it once, ever" nudge, not a "once per visit" one.
  const [hasDiscovered, setHasDiscovered] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const goToSection = useCallback(
    (id: string) => {
      if (pathname === "/") {
        const el = document.getElementById(id);
        if (el) scrollTo(el);
      } else {
        router.push(`/#${id}`);
      }
    },
    [pathname, router]
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const items = useMemo<PaletteItem[]>(() => {
    const sectionItems: PaletteItem[] = navigationItems
      .filter((nav) => nav.href.startsWith("#"))
      .map((nav) => ({
        id: `section-${nav.href}`,
        label: nav.label,
        group: "Sections",
        action: () => goToSection(nav.href.slice(1)),
      }));

    const pageItems: PaletteItem[] = [
      {
        id: "page-overview",
        label: "Quick Overview",
        sublabel: "Printable one-page summary",
        group: "Pages",
        action: () => router.push("/overview"),
      },
      {
        id: "page-photography",
        label: "Photography Gallery",
        sublabel: "Full-screen gallery & cinema mode",
        group: "Pages",
        action: () => router.push("/photography"),
      },
      {
        id: "page-blog",
        label: "Writing Archive",
        sublabel: "All field notes and essays",
        group: "Pages",
        action: () => router.push("/blog"),
      },
    ];

    const projectItems: PaletteItem[] = projects.map((p) => ({
      id: `project-${p.slug}`,
      label: p.title,
      sublabel: p.description,
      group: "Projects",
      action: () => router.push(`/projects/${p.slug}`),
    }));

    const writingItems: PaletteItem[] = blogPosts.map((post) => ({
      id: `post-${post.slug}`,
      label: post.title,
      sublabel: post.excerpt,
      group: "Writing",
      action: () => router.push(`/blog/${post.slug}`),
    }));

    const actionItems: PaletteItem[] = [
      {
        id: "action-copy-email",
        label: "Copy Email Address",
        sublabel: contactInfo.email,
        group: "Actions",
        action: () => {
          navigator.clipboard
            ?.writeText(contactInfo.email)
            .then(() => showToast(`Copied ${contactInfo.email}`))
            .catch(() => showToast(contactInfo.email));
        },
      },
      ...socialLinks.map((social) => ({
        id: `action-social-${social.platform.toLowerCase()}`,
        label: `Open ${social.platform}`,
        sublabel: social.url.replace(/^https?:\/\//, ""),
        group: "Actions" as const,
        action: () => {
          window.open(social.url, "_blank", "noopener,noreferrer");
        },
      })),
      {
        id: "action-rss",
        label: "RSS Feed",
        sublabel: "Subscribe to Field Notes (/feed.xml)",
        group: "Actions",
        action: () => {
          window.open("/feed.xml", "_blank", "noopener,noreferrer");
        },
      },
    ];

    return [...sectionItems, ...pageItems, ...projectItems, ...writingItems, ...actionItems];
  }, [goToSection, router, showToast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) => item.label.toLowerCase().includes(q) || item.sublabel?.toLowerCase().includes(q)
    );
  }, [items, query]);

  const { groupedFiltered, indexById } = useMemo(() => {
    const groups: Record<string, PaletteItem[]> = {};
    filtered.forEach((item) => {
      groups[item.group] = groups[item.group] ?? [];
      groups[item.group].push(item);
    });
    const map = new Map<string, number>();
    let idx = 0;
    (["Sections", "Pages", "Projects", "Writing", "Actions"] as const).forEach((group) => {
      (groups[group] ?? []).forEach((item) => {
        map.set(item.id, idx++);
      });
    });
    return { groupedFiltered: groups, indexById: map };
  }, [filtered]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  const runItem = useCallback(
    (item: PaletteItem) => {
      item.action();
      close();
    },
    [close]
  );

  useEffect(() => {
    try {
      if (localStorage.getItem(PALETTE_DISCOVERED_KEY)) return; // already seen, no nudge
    } catch {
      return; // fail open: skip the nudge rather than risk showing it forever
    }
    setHasDiscovered(false);
  }, []);

  // Covers both ways the palette can be opened (Cmd/Ctrl+K or clicking the
  // hint pill) with one effect, since both just set `open`.
  useEffect(() => {
    if (!open || hasDiscovered) return;
    setHasDiscovered(true);
    try {
      localStorage.setItem(PALETTE_DISCOVERED_KEY, "1");
    } catch {
      // best-effort only — a failed write just means the nudge reappears
    }
  }, [open, hasDiscovered]);

  // Global Cmd/Ctrl+K toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape" && open) {
        e.stopPropagation();
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    // Wait for the entrance animation frame so the input is mounted and focusable
    requestAnimationFrame(() => inputRef.current?.focus());
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useFocusTrap(open, dialogRef);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[activeIndex];
      if (item) runItem(item);
    }
  };

  return (
    <>
      {/* Discoverability hint — persistent, unobtrusive pill on every visit;
          a one-time ping + label nudge on top of it the first time a
          visitor genuinely hasn't discovered it yet (see hasDiscovered). */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex print:hidden fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-6 z-[90] items-center gap-2 px-3.5 py-2 rounded-full bg-forest-950/90 backdrop-blur-md border border-white/15 text-white/85 hover:text-white hover:bg-forest-900 shadow-lg shadow-black/25 transition-colors text-xs cursor-pointer"
        aria-label="Open quick navigation (Cmd+K)"
        title="Quick navigation"
      >
        {!hasDiscovered && (
          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-forest-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-forest-400" />
          </span>
        )}
        <Search className="w-3.5 h-3.5" />
        <span className="flex items-center gap-1">
          <Command className="w-3 h-3" />K
        </span>
        <AnimatePresence>
          {!hasDiscovered && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0, transition: { delay: 1.2, duration: 0.3 } }}
              exit={{ opacity: 0, transition: { duration: 0.15, delay: 0 } }}
              className="hidden sm:inline whitespace-nowrap text-white/85"
            >
              Press ⌘K to jump anywhere
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[10010] flex items-start justify-center pt-[12vh] px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />

            <motion.div
              ref={dialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="Quick navigation"
              className="relative w-full max-w-xl bg-forest-950/95 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
                <Search className="w-4 h-4 text-white/40 shrink-0" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Jump to a section, project, or post..."
                  className="flex-1 bg-transparent text-white placeholder:text-white/30 focus:outline-none text-sm"
                />
                <kbd className="hidden sm:inline text-[10px] text-white/30 border border-white/10 rounded px-1.5 py-0.5">
                  Esc
                </kbd>
              </div>

              <div data-lenis-prevent className="max-h-[50vh] overflow-y-auto py-2">
                {filtered.length === 0 && (
                  <p className="px-5 py-6 text-sm text-white/60 text-center">No matches found.</p>
                )}

                {(["Sections", "Pages", "Projects", "Writing", "Actions"] as const).map((group) => {
                  const groupItems = groupedFiltered[group];
                  if (!groupItems || groupItems.length === 0) return null;

                  return (
                    <div key={group} className="mb-2 last:mb-0">
                      <p className="px-5 py-1.5 text-[10px] tracking-[0.2em] uppercase text-white/30 font-semibold">
                        {group}
                      </p>
                      {groupItems.map((item) => {
                        const itemIndex = indexById.get(item.id) ?? 0;
                        const isActive = itemIndex === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => runItem(item)}
                            onMouseEnter={() => setActiveIndex(itemIndex)}
                            className={`w-full flex items-center justify-between gap-3 px-5 py-2.5 text-left transition-colors ${
                              isActive ? "bg-white/10" : "hover:bg-white/5"
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block text-sm text-white/90 truncate">
                                {item.label}
                              </span>
                              {item.sublabel && (
                                <span className="block text-xs text-white/40 truncate">
                                  {item.sublabel}
                                </span>
                              )}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-white/30 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            className="print:hidden fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-6 z-[10020] flex items-center gap-2 px-3.5 py-2 rounded-full bg-forest-950/95 border border-forest-500/30 text-white text-xs shadow-xl backdrop-blur-md"
          >
            <Check className="w-3.5 h-3.5 text-forest-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
