"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Star, Moon, RotateCcw, Sun, CloudFog, CloudRain, Snowflake } from "lucide-react";
// lucide-react dropped brand/logo icons (Github, Linkedin) in its v1
// rewrite; react-icons still bundles the same Lucide icon set including
// these, so pulling just these two from there keeps the identical outline
// style without adding a visually inconsistent icon set.
import { LuGithub, LuLinkedin } from "react-icons/lu";
import { socialLinks, personalProfile, navigationItems } from "@/data/portfolio";
import {
  getLunarPhase,
  getLunarPhaseFromCycle,
  LUNAR_SYNODIC_DAYS,
  type LunarPhaseInfo,
} from "@/lib/lunarPhase";
import type { WeatherCondition } from "@/lib/weather";

interface LiveWeatherInfo {
  condition: WeatherCondition;
  temperatureC: number | null;
  city: string;
}

const WEATHER_META: Record<WeatherCondition, { label: string; icon: typeof Sun }> = {
  clear: { label: "Clear", icon: Sun },
  mist: { label: "Mist", icon: CloudFog },
  rain: { label: "Rain", icon: CloudRain },
  snow: { label: "Snow", icon: Snowflake },
};

/* ──────────────────────────────────────────────────────────
   Footer – "Night Falls"
   Deep indigo/navy with twinkling stars, moon, and
   constellation-style social links.
   ────────────────────────────────────────────────────────── */

const iconMap = {
  github: LuGithub,
  linkedin: LuLinkedin,
};

function generateFooterStars(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 70,
    size: Math.random() * 2.5 + 0.5,
    delay: Math.random() * 4,
    duration: 2 + Math.random() * 3,
  }));
}

export const Footer = () => {
  const currentYear = new Date().getFullYear();
  const [stars] = useState(() => generateFooterStars(30));
  const [shootingStar, setShootingStar] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [todayLunar, setTodayLunar] = useState<LunarPhaseInfo | null>(null);
  const [overridePhase, setOverridePhase] = useState<number | null>(null);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherInfo>({
    condition: "clear",
    temperatureC: null,
    city: "Local sky",
  });
  const [overrideWeather, setOverrideWeather] = useState<WeatherCondition | null>(null);
  const [openControl, setOpenControl] = useState<"moon" | "weather" | null>(null);

  useEffect(() => {
    setMounted(true);
    setTodayLunar(getLunarPhase(new Date()));

    if (typeof fetch !== "function") return;
    let cancelled = false;
    fetch("/api/weather")
      .then((res) => (res.ok ? (res.json() as Promise<LiveWeatherInfo>) : null))
      .then((data) => {
        if (!cancelled && data?.condition) {
          setLiveWeather(data);
          globalThis.dispatchEvent(
            new CustomEvent("nature-weather-change", { detail: { condition: data.condition } })
          );
        }
      })
      .catch(() => {
        // Keep clear default silently
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const displayedLunar =
    overridePhase !== null ? getLunarPhaseFromCycle(overridePhase) : todayLunar;
  const activeWeather: WeatherCondition = overrideWeather ?? liveWeather.condition;
  const ActiveWeatherIcon = WEATHER_META[activeWeather].icon;

  const applyLunarPhase = (nextPhase: number | null) => {
    setOverridePhase(nextPhase);
    globalThis.dispatchEvent(
      new CustomEvent("nature-lunar-phase-override", { detail: { phase: nextPhase } })
    );
  };

  const applyWeather = (nextCondition: WeatherCondition | null) => {
    setOverrideWeather(nextCondition);
    const resolved = nextCondition ?? liveWeather.condition;
    globalThis.dispatchEvent(
      new CustomEvent("nature-weather-change", { detail: { condition: resolved } })
    );
  };

  const handleHover = () => {
    if (!shootingStar) {
      setShootingStar(true);
      setTimeout(() => setShootingStar(false), 1500);
    }
  };

  return (
    <footer
      className="relative overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, rgba(26, 10, 9, 0.55) 0%, rgba(18, 12, 38, 0.78) 28%, rgba(10, 8, 32, 0.94) 100%)",
      }}
      onMouseEnter={handleHover}
    >
      {/* Stars */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {stars.map((star) => (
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
        </div>
      )}

      {/* Shooting star */}
      {shootingStar && (
        <motion.div
          className="absolute pointer-events-none"
          initial={{ x: "20%", y: "10%", opacity: 0 }}
          animate={{ x: "80%", y: "60%", opacity: [0, 1, 0] }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        >
          <div className="w-1 h-1 bg-white rounded-full shadow-[0_0_4px_2px_rgba(255,255,255,0.6)]" />
          <div className="w-20 h-[1px] bg-gradient-to-r from-white/60 to-transparent -translate-y-[1px] rotate-[35deg] origin-right" />
        </motion.div>
      )}

      {/* Moon glow */}
      <div className="absolute top-8 right-16 pointer-events-none">
        <div className="w-16 h-16 rounded-full bg-night-200/10 blur-xl" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-24 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          {/* Logo */}
          <div className="mb-8">
            <span className="text-2xl font-semibold tracking-wide text-white/90">
              {personalProfile.name}
            </span>
          </div>

          {/* Quick links — real navigation for anyone who scrolls this far
              without discovering the Cmd+K command palette */}
          <nav
            aria-label="Footer"
            className="flex flex-wrap justify-center gap-x-6 gap-y-2 mb-8 text-sm"
          >
            {navigationItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-night-300/60 hover:text-white transition-colors duration-300"
              >
                {item.label}
              </a>
            ))}
            <a
              href="/feed.xml"
              className="text-night-300/60 hover:text-white transition-colors duration-300"
            >
              RSS
            </a>
          </nav>

          {/* Social links as constellation */}
          <div className="flex justify-center gap-4 mb-8">
            {socialLinks.map((link) => {
              const IconComponent = iconMap[link.icon as keyof typeof iconMap];
              if (!IconComponent) return null;

              return (
                <motion.a
                  key={link.platform}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={link.platform}
                  className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-night-300 hover:bg-night-500/30 hover:text-white hover:border-night-400/30 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-400"
                  whileHover={{ scale: 1.15, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <IconComponent className="w-5 h-5" />
                </motion.a>
              );
            })}
          </div>

          {/* Tonight's Sky — Interactive Lunar Phase & Live Local Weather Controls */}
          {mounted && displayedLunar && (
            <div className="mb-8 flex flex-col items-center">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setOpenControl((prev) => (prev === "moon" ? null : "moon"))}
                  aria-expanded={openControl === "moon"}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-night-300/20 text-xs text-night-200 transition-colors cursor-pointer"
                >
                  <Moon className="w-3.5 h-3.5 text-night-300" />
                  <span>
                    {overridePhase === null ? "Tonight" : "Preview"} ·{" "}
                    <strong className="font-semibold text-white">{displayedLunar.name}</strong> (
                    {Math.round(displayedLunar.illumination * 100)}% lit)
                  </span>
                  <span className="text-night-200 text-[10px] font-semibold uppercase tracking-wider ml-1">
                    {openControl === "moon" ? "Hide" : "Moon"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setOpenControl((prev) => (prev === "weather" ? null : "weather"))}
                  aria-expanded={openControl === "weather"}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-night-300/20 text-xs text-night-200 transition-colors cursor-pointer"
                >
                  <ActiveWeatherIcon className="w-3.5 h-3.5 text-dawn-300" />
                  <span>
                    {overrideWeather === null ? liveWeather.city : "Preview"}
                    {overrideWeather === null && liveWeather.temperatureC !== null
                      ? ` · ${liveWeather.temperatureC}°C`
                      : ""}{" "}
                    ·{" "}
                    <strong className="font-semibold text-white">
                      {WEATHER_META[activeWeather].label}
                    </strong>
                  </span>
                  <span className="text-night-200 text-[10px] font-semibold uppercase tracking-wider ml-1">
                    {openControl === "weather" ? "Hide" : "Weather"}
                  </span>
                </button>
              </div>

              <AnimatePresence mode="wait">
                {openControl === "moon" && (
                  <motion.div
                    key="moon-panel"
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden w-full max-w-sm mt-3"
                  >
                    <div className="rounded-2xl bg-night-950/80 backdrop-blur-md border border-night-300/20 p-4 shadow-xl space-y-3">
                      <div className="flex items-center justify-between text-[11px] text-night-300/80">
                        <span className="font-mono">
                          Day {(displayedLunar.phase * LUNAR_SYNODIC_DAYS).toFixed(1)} /{" "}
                          {LUNAR_SYNODIC_DAYS.toFixed(1)}
                        </span>
                        {overridePhase !== null && (
                          <button
                            type="button"
                            onClick={() => applyLunarPhase(null)}
                            className="inline-flex items-center gap-1 text-dawn-300 hover:text-dawn-200 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Reset to tonight
                          </button>
                        )}
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={displayedLunar.phase}
                        aria-label="Scrub lunar phase cycle"
                        onChange={(e) => applyLunarPhase(Number(e.target.value))}
                        className="w-full accent-indigo-300 cursor-pointer"
                      />

                      <div className="flex flex-wrap justify-center gap-1.5">
                        {[
                          { label: "New", phase: 0.0 },
                          { label: "First Qtr", phase: 0.25 },
                          { label: "Full Moon", phase: 0.5 },
                          { label: "Last Qtr", phase: 0.75 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyLunarPhase(preset.phase)}
                            className="px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.16] border border-white/10 text-[10px] font-semibold uppercase tracking-wider text-night-100 transition-colors cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {openControl === "weather" && (
                  <motion.div
                    key="weather-panel"
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden w-full max-w-sm mt-3"
                  >
                    <div className="rounded-2xl bg-night-950/80 backdrop-blur-md border border-night-300/20 p-4 shadow-xl space-y-3">
                      <div className="flex items-center justify-between text-[11px] text-night-300/80">
                        <span>
                          {overrideWeather === null
                            ? `Synced to ${liveWeather.city}`
                            : "Previewing atmosphere"}
                        </span>
                        {overrideWeather !== null && (
                          <button
                            type="button"
                            onClick={() => applyWeather(null)}
                            className="inline-flex items-center gap-1 text-dawn-300 hover:text-dawn-200 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Use live weather
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap justify-center gap-1.5">
                        {(["clear", "mist", "rain", "snow"] as const).map((cond) => {
                          const Icon = WEATHER_META[cond].icon;
                          const isSelected = activeWeather === cond;
                          return (
                            <button
                              key={cond}
                              type="button"
                              onClick={() => applyWeather(cond)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer border ${
                                isSelected
                                  ? "bg-dawn-400/20 border-dawn-300/50 text-white"
                                  : "bg-white/[0.06] hover:bg-white/[0.15] border-white/10 text-night-200"
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              {WEATHER_META[cond].label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Divider */}
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="w-12 h-px bg-gradient-to-r from-transparent to-night-400/30" />
            <Star className="w-3 h-3 text-night-400/40" />
            <div className="w-12 h-px bg-gradient-to-l from-transparent to-night-400/30" />
          </div>

          {/* Copyright */}
          <p className="text-sm text-night-300/70">
            © {currentYear} {personalProfile.name}. Built with calm focus and care under starlit
            skies.
          </p>
          <p className="mt-2 text-xs text-night-300/60 font-mono">
            Next.js · TypeScript · Tailwind CSS · Framer Motion
          </p>
        </motion.div>
      </div>
    </footer>
  );
};
