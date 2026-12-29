"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Play, Square, Volume2, VolumeX, ExternalLink } from "lucide-react";

type ScriptKey = "en" | "kn" | "hi";

interface MatraDef {
  beat: number;
  vibhag: number;
  marker?: "sam" | "tali2" | "khali" | "tali3";
  hasBayan: boolean;
  bol: Record<ScriptKey, string>;
}

const TEENTAAL_MATRAS: MatraDef[] = [
  { beat: 1, vibhag: 1, marker: "sam", hasBayan: true, bol: { en: "Dha", kn: "ಧಾ", hi: "धा" } },
  { beat: 2, vibhag: 1, hasBayan: true, bol: { en: "Dhin", kn: "ಧಿಂ", hi: "धिं" } },
  { beat: 3, vibhag: 1, hasBayan: true, bol: { en: "Dhin", kn: "ಧಿಂ", hi: "धिं" } },
  { beat: 4, vibhag: 1, hasBayan: true, bol: { en: "Dha", kn: "ಧಾ", hi: "धा" } },
  { beat: 5, vibhag: 2, marker: "tali2", hasBayan: true, bol: { en: "Dha", kn: "ಧಾ", hi: "धा" } },
  { beat: 6, vibhag: 2, hasBayan: true, bol: { en: "Dhin", kn: "ಧಿಂ", hi: "धिं" } },
  { beat: 7, vibhag: 2, hasBayan: true, bol: { en: "Dhin", kn: "ಧಿಂ", hi: "धिं" } },
  { beat: 8, vibhag: 2, hasBayan: true, bol: { en: "Dha", kn: "ಧಾ", hi: "धा" } },
  { beat: 9, vibhag: 3, marker: "khali", hasBayan: true, bol: { en: "Dha", kn: "ಧಾ", hi: "धा" } },
  { beat: 10, vibhag: 3, hasBayan: false, bol: { en: "Tin", kn: "ತಿಂ", hi: "तिं" } },
  { beat: 11, vibhag: 3, hasBayan: false, bol: { en: "Tin", kn: "ತಿಂ", hi: "तिं" } },
  { beat: 12, vibhag: 3, hasBayan: false, bol: { en: "Ta", kn: "ತಾ", hi: "ता" } },
  { beat: 13, vibhag: 4, marker: "tali3", hasBayan: false, bol: { en: "Ta", kn: "ತಾ", hi: "ता" } },
  { beat: 14, vibhag: 4, hasBayan: true, bol: { en: "Dhin", kn: "ಧಿಂ", hi: "धिं" } },
  { beat: 15, vibhag: 4, hasBayan: true, bol: { en: "Dhin", kn: "ಧಿಂ", hi: "धिं" } },
  { beat: 16, vibhag: 4, hasBayan: true, bol: { en: "Dha", kn: "ಧಾ", hi: "धा" } },
];

const SCRIPT_LABELS: { key: ScriptKey; label: string }[] = [
  { key: "en", label: "English" },
  { key: "kn", label: "ಕನ್ನಡ" },
  { key: "hi", label: "देवनागरी" },
];

function markerBadge(marker?: MatraDef["marker"]): string | null {
  switch (marker) {
    case "sam":
      return "×";
    case "tali2":
      return "2";
    case "khali":
      return "○";
    case "tali3":
      return "3";
    default:
      return null;
  }
}

function markerLabel(marker?: MatraDef["marker"]): string {
  switch (marker) {
    case "sam":
      return "Sam · ×";
    case "tali2":
      return "Tali · 2";
    case "khali":
      return "Khali · ○";
    case "tali3":
      return "Tali · 3";
    default:
      return "Teentaal · 16 Matras";
  }
}

/** Synthesizes a lightweight acoustic-inspired tabla stroke at exact Web Audio time `when`. */
function triggerTablaStroke(ctx: AudioContext, matra: MatraDef, when: number) {
  const isSam = matra.marker === "sam";
  const isOpenNa = matra.bol.en === "Dha" || matra.bol.en === "Ta";

  // Dayan (treble drum) — crisp pitched harmonic ring tuned near C#4 (277.18 Hz)
  const dayanOsc = ctx.createOscillator();
  const dayanGain = ctx.createGain();
  dayanOsc.type = "triangle";
  const baseFreq = isOpenNa ? 277.18 : 311.13;
  dayanOsc.frequency.setValueAtTime(baseFreq * 1.06, when);
  dayanOsc.frequency.exponentialRampToValueAtTime(baseFreq, when + 0.045);

  const peak = isSam ? 0.24 : 0.16;
  dayanGain.gain.setValueAtTime(0.0001, when);
  dayanGain.gain.linearRampToValueAtTime(peak, when + 0.006);
  dayanGain.gain.exponentialRampToValueAtTime(0.0001, when + (isOpenNa ? 0.22 : 0.15));

  dayanOsc.connect(dayanGain);
  dayanGain.connect(ctx.destination);
  dayanOsc.start(when);
  dayanOsc.stop(when + 0.25);

  // Bayan (bass drum) — warm low-end pitch glide on Dha / Dhin strokes
  if (matra.hasBayan) {
    const bayanOsc = ctx.createOscillator();
    const bayanGain = ctx.createGain();
    bayanOsc.type = "sine";
    bayanOsc.frequency.setValueAtTime(isSam ? 128 : 118, when);
    bayanOsc.frequency.exponentialRampToValueAtTime(84, when + 0.18);

    bayanGain.gain.setValueAtTime(0.0001, when);
    bayanGain.gain.linearRampToValueAtTime(isSam ? 0.34 : 0.22, when + 0.01);
    bayanGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);

    bayanOsc.connect(bayanGain);
    bayanGain.connect(ctx.destination);
    bayanOsc.start(when);
    bayanOsc.stop(when + 0.3);
  }
}

export default function TaalChakraPreview() {
  const [script, setScript] = useState<ScriptKey>("en");
  const [bpm, setBpm] = useState<number>(110);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activeBeatIdx, setActiveBeatIdx] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const schedulerTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const nextBeatIdxRef = useRef<number>(0);
  const bpmRef = useRef<number>(bpm);
  const mutedRef = useRef<boolean>(isMuted);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  const getAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    if (schedulerTimerRef.current) {
      clearInterval(schedulerTimerRef.current);
      schedulerTimerRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const startPlayback = useCallback(() => {
    const ctx = getAudioContext();
    setIsPlaying(true);

    if (!ctx) {
      // Fallback visual-only timer if Web Audio API is unavailable (e.g. headless test env)
      nextBeatIdxRef.current = 0;
      setActiveBeatIdx(0);
      schedulerTimerRef.current = setInterval(
        () => {
          nextBeatIdxRef.current = (nextBeatIdxRef.current + 1) % 16;
          setActiveBeatIdx(nextBeatIdxRef.current);
        },
        (60 / bpmRef.current) * 1000
      );
      return;
    }

    nextBeatIdxRef.current = 0;
    nextNoteTimeRef.current = ctx.currentTime + 0.04;

    // Lookahead hardware-clock scheduler (25ms tick, 100ms lookahead)
    const schedule = () => {
      while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
        const beatIndex = nextBeatIdxRef.current;
        const when = nextNoteTimeRef.current;
        const matra = TEENTAAL_MATRAS[beatIndex];

        if (!mutedRef.current) {
          triggerTablaStroke(ctx, matra, when);
        }

        const delayMs = Math.max(0, (when - ctx.currentTime) * 1000);
        setTimeout(() => {
          setActiveBeatIdx(beatIndex);
        }, delayMs);

        nextNoteTimeRef.current += 60 / bpmRef.current;
        nextBeatIdxRef.current = (beatIndex + 1) % 16;
      }
    };

    schedule();
    schedulerTimerRef.current = setInterval(schedule, 25);
  }, [getAudioContext]);

  useEffect(() => {
    return () => {
      if (schedulerTimerRef.current) clearInterval(schedulerTimerRef.current);
      audioCtxRef.current?.close?.().catch(() => {});
    };
  }, []);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  const handleSelectBeat = (idx: number) => {
    setActiveBeatIdx(idx);
    nextBeatIdxRef.current = (idx + 1) % 16;
    if (!mutedRef.current) {
      const ctx = getAudioContext();
      if (ctx) {
        triggerTablaStroke(ctx, TEENTAAL_MATRAS[idx], ctx.currentTime + 0.005);
      }
    }
  };

  const activeMatra = TEENTAAL_MATRAS[activeBeatIdx];

  return (
    <section
      aria-label="Interactive Teentaal Chakra preview"
      className="mb-8 rounded-2xl border border-stone-200/90 bg-[#FAF6EF] p-5 sm:p-7 shadow-sm"
    >
      {/* Top header & tri-script switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#B53D2F]">
            Interactive Audio Preview
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-stone-900 mt-0.5">
            Teentaal Chakra · 16 Matras (4+4+4+4)
          </h2>
        </div>

        <div
          role="group"
          aria-label="Notation script"
          className="inline-flex items-center gap-1 rounded-full border border-stone-300/80 bg-white/80 p-1"
        >
          {SCRIPT_LABELS.map(({ key, label }) => {
            const selected = script === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setScript(key)}
                aria-pressed={selected}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#B53D2F] text-white shadow-sm"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-column workspace: Circular Taal Chakra + 4-Vibhag Bol Grid */}
      <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 items-center">
        {/* Circular 16-beat SVG Taal Chakra Dial */}
        <div className="relative mx-auto w-[250px] h-[250px] select-none">
          <svg viewBox="0 0 260 260" className="w-full h-full" aria-hidden="true">
            <circle
              cx="130"
              cy="130"
              r="98"
              fill="none"
              stroke="#E5DCCB"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <circle cx="130" cy="130" r="52" fill="#FFFFFF" stroke="#E5DCCB" strokeWidth="1.5" />
            {/* Sam top indicator line */}
            <line x1="130" y1="78" x2="130" y2="48" stroke="#B53D2F" strokeWidth="2" />
          </svg>

          {/* Center hub readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#B53D2F]">
              {markerLabel(activeMatra.marker)}
            </span>
            <span
              data-testid="active-bol"
              className="text-2xl font-bold text-stone-900 leading-tight mt-0.5"
            >
              {activeMatra.bol[script]}
            </span>
            <span className="text-[11px] font-mono text-stone-500 mt-0.5">
              Matra {activeMatra.beat}/16
            </span>
          </div>

          {/* 16 clickable matra nodes around the dial */}
          {TEENTAAL_MATRAS.map((m, idx) => {
            const angle = (idx / 16) * Math.PI * 2 - Math.PI / 2;
            const x = 130 + Math.cos(angle) * 98;
            const y = 130 + Math.sin(angle) * 98;
            const isActive = idx === activeBeatIdx;
            const badge = markerBadge(m.marker);

            return (
              <button
                key={m.beat}
                type="button"
                onClick={() => handleSelectBeat(idx)}
                aria-label={`Matra ${m.beat}: ${m.bol[script]}`}
                aria-current={isActive ? "true" : undefined}
                style={{
                  left: `${(x / 260) * 100}%`,
                  top: `${(y / 260) * 100}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-mono font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#B53D2F] text-white scale-125 shadow-md ring-4 ring-[#B53D2F]/20 z-10"
                    : m.marker === "sam"
                      ? "bg-[#B53D2F]/15 text-[#B53D2F] border border-[#B53D2F]/50 hover:bg-[#B53D2F]/25"
                      : m.marker === "tali2" || m.marker === "tali3"
                        ? "bg-amber-100 text-amber-900 border border-amber-400/70 hover:bg-amber-200"
                        : m.marker === "khali"
                          ? "bg-white text-stone-600 border-2 border-stone-400 hover:border-stone-600"
                          : "bg-white text-stone-700 border border-stone-300 hover:border-stone-500"
                }`}
              >
                {badge ?? m.beat}
              </button>
            );
          })}
        </div>

        {/* Right column: 4-Vibhag Bol Grid + Transport Controls */}
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-2">
            {TEENTAAL_MATRAS.map((m, idx) => {
              const isActive = idx === activeBeatIdx;
              const isKhaliVibhag = m.vibhag === 3;
              return (
                <button
                  key={m.beat}
                  type="button"
                  onClick={() => handleSelectBeat(idx)}
                  className={`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer ${
                    isActive
                      ? "border-[#B53D2F] bg-[#B53D2F] text-white shadow-sm"
                      : isKhaliVibhag
                        ? "border-stone-200/90 bg-stone-100/70 text-stone-700 hover:border-stone-300"
                        : "border-stone-200 bg-white/90 text-stone-800 hover:border-[#B53D2F]/40"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono opacity-75">
                    <span>{m.beat}</span>
                    {markerBadge(m.marker) && <span>{markerBadge(m.marker)}</span>}
                  </div>
                  <div className="text-sm font-bold leading-snug mt-0.5">{m.bol[script]}</div>
                </button>
              );
            })}
          </div>

          {/* Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200/90 bg-white/90 px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-2 rounded-full bg-[#B53D2F] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#993226] transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Stop
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play Teentaal
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? "Unmute tabla preview" : "Mute tabla preview"}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-600 hover:text-stone-900 transition-colors cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            <label className="flex items-center gap-2.5 text-xs font-mono text-stone-600">
              <span className="font-semibold">{bpm} BPM</span>
              <input
                type="range"
                min={60}
                max={240}
                step={5}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                aria-label="Tempo in BPM"
                className="w-24 sm:w-32 accent-[#B53D2F] cursor-pointer"
              />
            </label>

            <a
              href="https://taal-lipi-studio.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B53D2F] hover:underline"
            >
              Open Full Studio
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
