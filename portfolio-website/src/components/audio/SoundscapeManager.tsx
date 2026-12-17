"use client";

import { useEffect, useRef, useCallback } from "react";
import { useScrollContext } from "@/contexts/ScrollContext";

/* ──────────────────────────────────────────────────────────
   SoundscapeManager – Procedural Nature Audio Synthesizer.
   Synthesizes organic mountain sounds 100% in-browser using Web Audio API:
   - ZERO network download footprint (no .mp3 or .wav dependencies).
   - Deep Mountain Wind: Filtered white noise modulated by a slow LFO wind gust cycle.
   - Evening Crickets: Snappy, high-frequency synthesized triple-chirp oscillators.
   - Crackling Campfire: Procedural high-pass pops and low-frequency ember rumbles.
   - Crossfades smoothly on scroll matching current day cycle.
   ────────────────────────────────────────────────────────── */

export const SoundscapeManager = () => {
  const { scrollYProgress } = useScrollContext();
  const isPlayingRef = useRef(false);

  // Audio Context and Node References
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const windGainRef = useRef<GainNode | null>(null);
  const birdGainRef = useRef<GainNode | null>(null);
  const riverGainRef = useRef<GainNode | null>(null);
  const rainGainRef = useRef<GainNode | null>(null);
  const cricketGainRef = useRef<GainNode | null>(null);
  const fireGainRef = useRef<GainNode | null>(null);

  // Synthesis engine sources
  const windSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const windLFORef = useRef<OscillatorNode | null>(null);
  const riverSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const riverLFORef = useRef<OscillatorNode | null>(null);
  const rainSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const weatherConditionRef = useRef<string>("clear");

  // Active timers for insect/fire/bird scheduling loops
  const schedulerTimersRef = useRef<number[]>([]);
  // Function refs so the visibility handler can restart the scheduling chains
  // without recreating startSoundscape's closures
  const scheduleBirdsRef = useRef<(() => void) | null>(null);
  const scheduleCricketsRef = useRef<(() => void) | null>(null);
  const scheduleCampfireRef = useRef<(() => void) | null>(null);
  const lastDayTimeRef = useRef(0);

  const applyMixForDayTime = useCallback((t: number) => {
    lastDayTimeRef.current = t;
    if (!isPlayingRef.current || !audioCtxRef.current) return;

    const now = audioCtxRef.current.currentTime;
    const scheduleRamp = (gainNode: GainNode | null, target: number, dur: number) => {
      if (!gainNode) return;
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.linearRampToValueAtTime(target, now + dur);
    };

    // Gentle mountain breeze strongest at Dawn & Meadow, quiet at night
    let targetWind = 0.22;
    if (t > 0.45) targetWind = 0.14;
    if (t > 0.78) targetWind = 0.06;

    // Morning birdsong active during Dawn & Forest Morning (0.0 -> 0.36)
    const targetBirds = t < 0.36 ? Math.max(0, 0.22 * (1 - t / 0.36)) : 0;

    // Alpine river water murmur peaks right over Chapter 4 (#projects lake shimmer: 0.40 -> 0.68)
    let targetRiver = 0;
    if (t >= 0.38 && t <= 0.72) {
      const distFromPeak = Math.abs(t - 0.54) / 0.18;
      targetRiver = Math.max(0, 0.2 * (1 - distFromPeak));
    }

    // Crickets & campfire arrive as sunset finishes and the 3D Moon rises (t >= 0.74)
    const targetCrickets = t >= 0.72 ? Math.min(0.24, (t - 0.72) * 1.1) : 0;
    let targetFire = 0;
    if (t >= 0.78) targetFire = Math.min(0.32, (t - 0.78) * 2.0);
    if (t > 0.96) targetFire = 0.14;

    scheduleRamp(windGainRef.current, targetWind, 0.5);
    scheduleRamp(birdGainRef.current, targetBirds, 0.5);
    scheduleRamp(riverGainRef.current, targetRiver, 0.5);
    scheduleRamp(rainGainRef.current, weatherConditionRef.current === "rain" ? 0.14 : 0, 0.6);
    scheduleRamp(cricketGainRef.current, targetCrickets, 0.5);
    scheduleRamp(fireGainRef.current, targetFire, 0.5);
  }, []);

  // Sync to the 3D world's chapter-normalized dayTime, weather mode, and scrollYProgress fallback
  useEffect(() => {
    const handleDayTime = (event: Event) => {
      const detail = (event as CustomEvent<{ dayTime: number }>).detail;
      if (typeof detail?.dayTime === "number") {
        applyMixForDayTime(detail.dayTime);
      }
    };
    const handleWeather = (event: Event) => {
      const detail = (event as CustomEvent<{ condition: string }>).detail;
      if (detail?.condition) {
        weatherConditionRef.current = detail.condition;
        applyMixForDayTime(lastDayTimeRef.current);
      }
    };
    globalThis.addEventListener("nature-day-time", handleDayTime);
    globalThis.addEventListener("nature-weather-change", handleWeather);
    const unsubScroll = scrollYProgress.on("change", (v) => {
      applyMixForDayTime(v);
    });
    return () => {
      globalThis.removeEventListener("nature-day-time", handleDayTime);
      globalThis.removeEventListener("nature-weather-change", handleWeather);
      unsubScroll();
    };
  }, [scrollYProgress, applyMixForDayTime]);

  // Direct cleanup of sound synthesis nodes and timers
  const cleanupSoundscape = useCallback(() => {
    isPlayingRef.current = false;

    // Clear all interval timers
    schedulerTimersRef.current.forEach((t) => clearTimeout(t));
    schedulerTimersRef.current = [];

    // Stop and null wind, river & rain sources
    try {
      windSourceRef.current?.stop();
      windLFORef.current?.stop();
      riverSourceRef.current?.stop();
      riverLFORef.current?.stop();
      rainSourceRef.current?.stop();
    } catch {
      // Already stopped/closed — safe to ignore.
    }

    windSourceRef.current = null;
    windLFORef.current = null;
    riverSourceRef.current = null;
    riverLFORef.current = null;
    rainSourceRef.current = null;

    // Close Audio Context safely
    try {
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close();
      }
    } catch {
      // Already stopped/closed — safe to ignore.
    }
    audioCtxRef.current = null;
    masterGainRef.current = null;
  }, []);

  // Start the procedural synthesis engines
  const startSoundscape = useCallback(async () => {
    if (isPlayingRef.current) return;

    try {
      // 1. Initialize Audio Context on explicit user click event (browser requirement)
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      // 2. Create Master and Channel Gain Nodes
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0, ctx.currentTime); // Start silent for fade-in
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      // Channel Nodes
      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.22, ctx.currentTime);
      windGain.connect(masterGain);
      windGainRef.current = windGain;

      const birdGain = ctx.createGain();
      birdGain.gain.setValueAtTime(0.2, ctx.currentTime);
      birdGain.connect(masterGain);
      birdGainRef.current = birdGain;

      const riverGain = ctx.createGain();
      riverGain.gain.setValueAtTime(0, ctx.currentTime);
      riverGain.connect(masterGain);
      riverGainRef.current = riverGain;

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0, ctx.currentTime);
      rainGain.connect(masterGain);
      rainGainRef.current = rainGain;

      const cricketGain = ctx.createGain();
      cricketGain.gain.setValueAtTime(0, ctx.currentTime);
      cricketGain.connect(masterGain);
      cricketGainRef.current = cricketGain;

      const fireGain = ctx.createGain();
      fireGain.gain.setValueAtTime(0, ctx.currentTime);
      fireGain.connect(masterGain);
      fireGainRef.current = fireGain;

      // 3. SYNTHESIZE DEEP MOUNTAIN WIND
      // Create white noise buffer
      const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const windNoise = ctx.createBufferSource();
      windNoise.buffer = noiseBuffer;
      windNoise.loop = true;

      // Filter rumble (lowpass filter cutoff swept slowly by LFO)
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "lowpass";
      windFilter.frequency.setValueAtTime(320, ctx.currentTime);
      windFilter.Q.setValueAtTime(1.5, ctx.currentTime);

      // Slow wind gust modulator (0.05 Hz = 20s gust cycles)
      const windLFO = ctx.createOscillator();
      windLFO.frequency.setValueAtTime(0.05, ctx.currentTime);

      const windLFOGain = ctx.createGain();
      windLFOGain.gain.setValueAtTime(140, ctx.currentTime); // Modulates filter cutoff ±140Hz

      // Connections: Noise -> Filter -> Volume channel
      windNoise.connect(windFilter);
      windFilter.connect(windGain);

      // Connections: LFO -> LFO-Gain -> Filter Frequency (modulator loop)
      windLFO.connect(windLFOGain);
      windLFOGain.connect(windFilter.frequency);

      // Start wind nodes
      windNoise.start(0);
      windLFO.start(0);
      windSourceRef.current = windNoise;
      windLFORef.current = windLFO;

      // 3b. SYNTHESIZE ALPINE RIVER WATER MURMUR (Chapter 4 #projects)
      const riverNoise = ctx.createBufferSource();
      riverNoise.buffer = noiseBuffer;
      riverNoise.loop = true;

      const riverFilter = ctx.createBiquadFilter();
      riverFilter.type = "bandpass";
      riverFilter.frequency.setValueAtTime(820, ctx.currentTime);
      riverFilter.Q.setValueAtTime(0.9, ctx.currentTime);

      const riverLFO = ctx.createOscillator();
      riverLFO.frequency.setValueAtTime(0.32, ctx.currentTime);
      const riverLFOGain = ctx.createGain();
      riverLFOGain.gain.setValueAtTime(220, ctx.currentTime);

      riverNoise.connect(riverFilter);
      riverFilter.connect(riverGain);
      riverLFO.connect(riverLFOGain);
      riverLFOGain.connect(riverFilter.frequency);
      riverNoise.start(0);
      riverLFO.start(0);
      riverSourceRef.current = riverNoise;
      riverLFORef.current = riverLFO;

      // 3b-ii. SYNTHESIZE SOFT ALPINE RAIN SHOWER (active when weather = rain)
      const rainNoise = ctx.createBufferSource();
      rainNoise.buffer = noiseBuffer;
      rainNoise.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "highpass";
      rainFilter.frequency.setValueAtTime(1400, ctx.currentTime);
      rainFilter.Q.setValueAtTime(0.6, ctx.currentTime);

      rainNoise.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainNoise.start(0);
      rainSourceRef.current = rainNoise;

      // 3c. SYNTHESIZE DELICATE DAWN BIRDSONG (Dawn & Forest Morning)
      const scheduleBirds = () => {
        if (!isPlayingRef.current || !audioCtxRef.current) return;
        const bCtx = audioCtxRef.current;
        const now = bCtx.currentTime;
        const noteCount = 2 + Math.floor(Math.random() * 2);
        const startFreq = 2200 + Math.random() * 900;

        for (let n = 0; n < noteCount; n++) {
          const t0 = now + n * 0.16;
          const osc = bCtx.createOscillator();
          osc.type = "sine";
          osc.frequency.setValueAtTime(startFreq, t0);
          osc.frequency.exponentialRampToValueAtTime(startFreq * 1.28, t0 + 0.06);
          osc.frequency.exponentialRampToValueAtTime(startFreq * 0.92, t0 + 0.13);

          const env = bCtx.createGain();
          env.gain.setValueAtTime(0, t0);
          env.gain.linearRampToValueAtTime(0.06, t0 + 0.02);
          env.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);

          osc.connect(env);
          env.connect(birdGain);
          osc.start(t0);
          osc.stop(t0 + 0.16);
        }

        const interval = 2800 + Math.random() * 3200;
        const timerId = window.setTimeout(scheduleBirds, interval);
        schedulerTimersRef.current.push(timerId);
      };
      scheduleBirdsRef.current = scheduleBirds;

      // 4. SYNTHESIZE DYNAMIC COZY CRICKETS
      const scheduleCrickets = () => {
        if (!isPlayingRef.current || !audioCtxRef.current) return;
        const cCtx = audioCtxRef.current;

        // Schedule triple-chirp pulses (chirp chirp chirp ... wait)
        const now = cCtx.currentTime;
        const baseFreq = 4200 + Math.random() * 400; // Natural frequency variety

        for (let chirp = 0; chirp < 3; chirp++) {
          const chirpStart = now + chirp * 0.12;
          const chirpDuration = 0.05;

          const osc = cCtx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(baseFreq, chirpStart);

          // Fast frequency pitch bend down during chirp (adds realistic insect rasp)
          osc.frequency.exponentialRampToValueAtTime(baseFreq - 600, chirpStart + chirpDuration);

          const env = cCtx.createGain();
          env.gain.setValueAtTime(0, chirpStart);
          env.gain.linearRampToValueAtTime(0.08, chirpStart + 0.01); // Quick attack
          env.gain.exponentialRampToValueAtTime(0.001, chirpStart + chirpDuration); // Exponential decay

          osc.connect(env);
          env.connect(cricketGain);

          osc.start(chirpStart);
          osc.stop(chirpStart + chirpDuration + 0.05);
        }

        // Schedule next random chirp group sequence
        const interval = 1200 + Math.random() * 1000;
        const timerId = window.setTimeout(scheduleCrickets, interval);
        schedulerTimersRef.current.push(timerId);
      };
      scheduleCricketsRef.current = scheduleCrickets;

      // 5. SYNTHESIZE COZY CAMPFIRE CRACKLES
      const scheduleCampfire = () => {
        if (!isPlayingRef.current || !audioCtxRef.current) return;
        const fCtx = audioCtxRef.current;
        const now = fCtx.currentTime;

        // Wood pop (sudden high-pass sharp impulse click)
        const clickOsc = fCtx.createOscillator();
        clickOsc.type = "sine";
        clickOsc.frequency.setValueAtTime(800 + Math.random() * 2000, now);

        const clickEnv = fCtx.createGain();
        clickEnv.gain.setValueAtTime(0, now);
        clickEnv.gain.linearRampToValueAtTime(0.12, now + 0.001); // Instant attack
        clickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.015); // Tiny decay (crackling tick)

        clickOsc.connect(clickEnv);
        clickEnv.connect(fireGain);

        clickOsc.start(now);
        clickOsc.stop(now + 0.03);

        // Low frequency wood ember rumble (slow rumbling pops)
        if (Math.random() > 0.6) {
          const rumbleOsc = fCtx.createOscillator();
          rumbleOsc.type = "triangle";
          rumbleOsc.frequency.setValueAtTime(60 + Math.random() * 40, now);

          const rumbleEnv = fCtx.createGain();
          rumbleEnv.gain.setValueAtTime(0, now);
          rumbleEnv.gain.linearRampToValueAtTime(0.05, now + 0.05);
          rumbleEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

          rumbleOsc.connect(rumbleEnv);
          rumbleEnv.connect(fireGain);

          rumbleOsc.start(now);
          rumbleOsc.stop(now + 0.3);
        }

        // Schedule next crackle impulse
        const interval = 80 + Math.random() * 250; // Random crackle frequency
        const timerId = window.setTimeout(scheduleCampfire, interval);
        schedulerTimersRef.current.push(timerId);
      };
      scheduleCampfireRef.current = scheduleCampfire;

      // Set active playing triggers
      isPlayingRef.current = true;

      // Warm, smooth master fade-in over 1.5 seconds to avoid audio shocks
      masterGain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 1.5);

      // Start scheduling loops and apply current dayTime mix immediately
      applyMixForDayTime(lastDayTimeRef.current);
      scheduleBirds();
      scheduleCrickets();
      scheduleCampfire();
    } catch (err) {
      console.warn("Failed to initialize procedural soundscape engine:", err);
    }
  }, [applyMixForDayTime]);

  // Gracefully stop the soundscape with a fade-out to prevent loud pops
  const stopSoundscape = useCallback(() => {
    if (!isPlayingRef.current) return;

    const ctx = audioCtxRef.current;
    if (ctx && masterGainRef.current) {
      const now = ctx.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      // Soft fade out over 0.6 seconds
      masterGainRef.current.gain.setValueAtTime(masterGainRef.current.gain.value, now);
      masterGainRef.current.gain.linearRampToValueAtTime(0, now + 0.6);

      // Complete shutdown of oscillators and loops after fade out completes
      setTimeout(() => {
        cleanupSoundscape();
      }, 700);
    } else {
      cleanupSoundscape();
    }
  }, [cleanupSoundscape]);

  // Instantly synthesize a physical crackle popup on stoking
  const triggerManualCrackle = useCallback(() => {
    // Only synthesize if sound is active and playing
    if (!isPlayingRef.current || !audioCtxRef.current || !fireGainRef.current) return;
    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;

    // Wood pop (sudden high-frequency sharp impulse click)
    const clickOsc = ctx.createOscillator();
    clickOsc.type = "sine";
    clickOsc.frequency.setValueAtTime(1200 + Math.random() * 1800, now);

    const clickEnv = ctx.createGain();
    clickEnv.gain.setValueAtTime(0, now);
    clickEnv.gain.linearRampToValueAtTime(0.24, now + 0.001); // Louder attack for active interaction!
    clickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.022); // Fast decay

    clickOsc.connect(clickEnv);
    clickEnv.connect(fireGainRef.current);

    clickOsc.start(now);
    clickOsc.stop(now + 0.04);

    // Dynamic low-frequency snap resonance
    const resonantOsc = ctx.createOscillator();
    resonantOsc.type = "triangle";
    resonantOsc.frequency.setValueAtTime(90 + Math.random() * 60, now);

    const resonantEnv = ctx.createGain();
    resonantEnv.gain.setValueAtTime(0, now);
    resonantEnv.gain.linearRampToValueAtTime(0.12, now + 0.04);
    resonantEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    resonantOsc.connect(resonantEnv);
    resonantEnv.connect(fireGainRef.current);

    resonantOsc.start(now);
    resonantOsc.stop(now + 0.2);
  }, []);

  // Campfire Blessing reward chime — a gentle rising 4-note tone (C5-E5-G5-C6),
  // distinct from the crackle's harsh instant clicks. Routed through
  // masterGainRef, not fireGainRef, since this reads as "something magical
  // happened" rather than another fire-channel sound effect, but gated by
  // the exact same mute convention as triggerManualCrackle above.
  const triggerBlessingChime = useCallback(() => {
    if (!isPlayingRef.current || !audioCtxRef.current || !masterGainRef.current) return;
    const ctx = audioCtxRef.current;
    const destination = masterGainRef.current;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

    notes.forEach((freq, i) => {
      const startTime = now + i * 0.14;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0, startTime);
      env.gain.linearRampToValueAtTime(0.18, startTime + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, startTime + 0.75);

      osc.connect(env);
      env.connect(destination);

      osc.start(startTime);
      osc.stop(startTime + 0.8);
    });

    // A quiet high "sparkle" partial under the final note for a twinkling
    // texture — the audio counterpart to the embers' ember-to-firefly shift.
    const sparkleStart = now + notes.length * 0.14;
    const sparkleOsc = ctx.createOscillator();
    sparkleOsc.type = "triangle";
    sparkleOsc.frequency.setValueAtTime(2400, sparkleStart);

    const sparkleEnv = ctx.createGain();
    sparkleEnv.gain.setValueAtTime(0, sparkleStart);
    sparkleEnv.gain.linearRampToValueAtTime(0.04, sparkleStart + 0.01);
    sparkleEnv.gain.exponentialRampToValueAtTime(0.001, sparkleStart + 0.4);

    sparkleOsc.connect(sparkleEnv);
    sparkleEnv.connect(destination);

    sparkleOsc.start(sparkleStart);
    sparkleOsc.stop(sparkleStart + 0.45);
  }, []);

  // Shooting-star "wish" chime — a small two-note twinkle (E6-B6), same
  // masterGainRef-gated pattern as triggerBlessingChime above but
  // deliberately shorter/softer so it reads as a small delight rather than
  // competing with the campfire's bigger four-note reward. Repeatable (no
  // localStorage gate) — this is meant to be a small toy each time you
  // catch a star, not a one-time unlock.
  const triggerWishChime = useCallback(() => {
    if (!isPlayingRef.current || !audioCtxRef.current || !masterGainRef.current) return;
    const ctx = audioCtxRef.current;
    const destination = masterGainRef.current;
    const now = ctx.currentTime;
    const notes = [1318.51, 1975.53]; // E6, B6

    notes.forEach((freq, i) => {
      const startTime = now + i * 0.1;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0, startTime);
      env.gain.linearRampToValueAtTime(0.09, startTime + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);

      osc.connect(env);
      env.connect(destination);

      osc.start(startTime);
      osc.stop(startTime + 0.45);
    });
  }, []);

  // Listen for navbar mute/unmute custom triggers
  useEffect(() => {
    const handleToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ enabled: boolean }>;
      const shouldPlay = customEvent.detail.enabled;

      if (shouldPlay) {
        startSoundscape();
      } else {
        stopSoundscape();
      }
    };

    // The cricket/campfire loops reschedule themselves via setTimeout forever
    // while sound is on, spawning new oscillator nodes on every tick — inaudible
    // but not free. If the tab sits hidden for hours/days, suspend the audio
    // context and halt the scheduling chains entirely, then pick back up
    // cleanly when the tab is visible again.
    const handleVisibilityChange = () => {
      if (!isPlayingRef.current) return;

      if (document.hidden) {
        schedulerTimersRef.current.forEach((t) => clearTimeout(t));
        schedulerTimersRef.current = [];
        audioCtxRef.current?.suspend().catch(() => {});
      } else {
        audioCtxRef.current?.resume().catch(() => {});
        scheduleBirdsRef.current?.();
        scheduleCricketsRef.current?.();
        scheduleCampfireRef.current?.();
      }
    };

    window.addEventListener("nature-sound-toggle", handleToggle);
    globalThis.addEventListener("nature-campfire-crackle", triggerManualCrackle);
    globalThis.addEventListener("nature-campfire-blessing", triggerBlessingChime);
    globalThis.addEventListener("nature-shooting-star-wish", triggerWishChime);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("nature-sound-toggle", handleToggle);
      globalThis.removeEventListener("nature-campfire-crackle", triggerManualCrackle);
      globalThis.removeEventListener("nature-campfire-blessing", triggerBlessingChime);
      globalThis.removeEventListener("nature-shooting-star-wish", triggerWishChime);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cleanupSoundscape();
    };
  }, [
    startSoundscape,
    stopSoundscape,
    cleanupSoundscape,
    triggerManualCrackle,
    triggerBlessingChime,
    triggerWishChime,
  ]);

  return null; // Silent component that acts strictly as the audio canvas controller
};
