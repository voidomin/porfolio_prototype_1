"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useScrollContext } from "@/contexts/ScrollContext";
import { getLunarPhase, getLunarPhaseFromCycle } from "@/lib/lunarPhase";

/* ──────────────────────────────────────────────────────────
   LivingNatureScene – Unified full-page interactive 3D Alpine World.
   Replaces the split between #home-only 3D ridges and 2D CSS sun/moon
   on desktop (non-reduced-motion) so the sky dome, 3D sun, 3D moon,
   directional mountain lighting, feathered valley mist, 3D starfield,
   and interactive dust-motes/fireflies all live in one continuous
   3D coordinate space synced to the real DOM chapter positions.
   ────────────────────────────────────────────────────────── */

function hash2D(ix: number, iz: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function ridgedFbm(x: number, z: number, seed: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.55;
  let frequency = 1;
  let weight = 1;

  for (let i = 0; i < octaves; i++) {
    const n = valueNoise2D(x * frequency, z * frequency, seed + i * 19.3);
    let ridge = 1 - Math.abs(n * 2 - 1);
    ridge = ridge * ridge * weight;
    weight = THREE.MathUtils.clamp(ridge * 1.8, 0.25, 1);
    value += ridge * amplitude;
    frequency *= 2.08;
    amplitude *= 0.48;
  }

  return value;
}

function lerpPiecewise(p: number, inputs: number[], outputs: number[]): number {
  if (p <= inputs[0]) return outputs[0];
  const last = inputs.length - 1;
  if (p >= inputs[last]) return outputs[last];
  for (let i = 0; i < last; i++) {
    const a = inputs[i];
    const b = inputs[i + 1];
    if (p >= a && p <= b) {
      const span = b - a;
      const t = span > 0.0001 ? (p - a) / span : 0;
      return outputs[i] + (outputs[i + 1] - outputs[i]) * t;
    }
  }
  return outputs[last];
}

interface ChapterMilestones {
  about: number;
  skills: number;
  projects: number;
  publications: number;
  photography: number;
  sunsetDone: number;
  contact: number;
}

const DEFAULT_MILESTONES: ChapterMilestones = {
  about: 0.14,
  skills: 0.3,
  projects: 0.5,
  publications: 0.68,
  photography: 0.77,
  sunsetDone: 0.84,
  contact: 0.92,
};

interface SkyKey {
  t: number;
  top: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  mist: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  sunLight: THREE.Color;
}

function createSkyKeys(): SkyKey[] {
  return [
    // 0.00 — Dawn Summit
    {
      t: 0.0,
      top: new THREE.Color("#f6d28b"),
      mid: new THREE.Color("#fde6a8"),
      horizon: new THREE.Color("#fef7e0"),
      fog: new THREE.Color("#f8d98c"),
      mist: new THREE.Color("#fef3c7"),
      hemiSky: new THREE.Color("#fef3c7"),
      hemiGround: new THREE.Color("#16351e"),
      hemiIntensity: 0.95,
      sunLight: new THREE.Color("#ffcf70"),
    },
    // 0.18 — Morning Forest
    {
      t: 0.18,
      top: new THREE.Color("#4fa3e3"),
      mid: new THREE.Color("#93d2fd"),
      horizon: new THREE.Color("#dcf1ff"),
      fog: new THREE.Color("#9bcdf0"),
      mist: new THREE.Color("#e0f2fe"),
      hemiSky: new THREE.Color("#dbeafe"),
      hemiGround: new THREE.Color("#143620"),
      hemiIntensity: 1.05,
      sunLight: new THREE.Color("#fff3cf"),
    },
    // 0.38 — Bright Meadow Midday
    {
      t: 0.38,
      top: new THREE.Color("#52b788"),
      mid: new THREE.Color("#a8dca8"),
      horizon: new THREE.Color("#e8f5cc"),
      fog: new THREE.Color("#b7dfb2"),
      mist: new THREE.Color("#f0fdf4"),
      hemiSky: new THREE.Color("#ecfccb"),
      hemiGround: new THREE.Color("#1b4322"),
      hemiIntensity: 1.15,
      sunLight: new THREE.Color("#fffbe6"),
    },
    // 0.56 — Afternoon River
    {
      t: 0.56,
      top: new THREE.Color("#3b82f6"),
      mid: new THREE.Color("#93c5fd"),
      horizon: new THREE.Color("#dbeafe"),
      fog: new THREE.Color("#93c5fd"),
      mist: new THREE.Color("#e0f2fe"),
      hemiSky: new THREE.Color("#dbeafe"),
      hemiGround: new THREE.Color("#163447"),
      hemiIntensity: 1.05,
      sunLight: new THREE.Color("#ffefc2"),
    },
    // 0.74 — Golden Hour / Sunset
    {
      t: 0.74,
      top: new THREE.Color("#5b2333"),
      mid: new THREE.Color("#d95d48"),
      horizon: new THREE.Color("#fbb054"),
      fog: new THREE.Color("#c9624c"),
      mist: new THREE.Color("#fed7aa"),
      hemiSky: new THREE.Color("#fdba74"),
      hemiGround: new THREE.Color("#2b1218"),
      hemiIntensity: 0.85,
      sunLight: new THREE.Color("#ff8c42"),
    },
    // 0.86 — Deep Twilight
    {
      t: 0.86,
      top: new THREE.Color("#120d2e"),
      mid: new THREE.Color("#2a194d"),
      horizon: new THREE.Color("#5c2845"),
      fog: new THREE.Color("#261844"),
      mist: new THREE.Color("#6d5df2"),
      hemiSky: new THREE.Color("#7c83db"),
      hemiGround: new THREE.Color("#0b0a1f"),
      hemiIntensity: 0.52,
      sunLight: new THREE.Color("#9ab3ff"),
    },
    // 1.00 — Starlit Night
    {
      t: 1.0,
      top: new THREE.Color("#07061a"),
      mid: new THREE.Color("#100e33"),
      horizon: new THREE.Color("#1c1a4e"),
      fog: new THREE.Color("#121036"),
      mist: new THREE.Color("#4338ca"),
      hemiSky: new THREE.Color("#a5b4fc"),
      hemiGround: new THREE.Color("#060512"),
      hemiIntensity: 0.48,
      sunLight: new THREE.Color("#c7d6ff"),
    },
  ];
}

function sampleSkyPalette(
  keys: SkyKey[],
  t: number,
  out: {
    top: THREE.Color;
    mid: THREE.Color;
    horizon: THREE.Color;
    fog: THREE.Color;
    mist: THREE.Color;
    hemiSky: THREE.Color;
    hemiGround: THREE.Color;
    hemiIntensity: number;
    sunLight: THREE.Color;
  }
) {
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  let a = keys[0];
  let b = keys[keys.length - 1];

  for (let i = 0; i < keys.length - 1; i++) {
    if (clamped >= keys[i].t && clamped <= keys[i + 1].t) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, b.t - a.t);
  const f = THREE.MathUtils.clamp((clamped - a.t) / span, 0, 1);

  out.top.copy(a.top).lerp(b.top, f);
  out.mid.copy(a.mid).lerp(b.mid, f);
  out.horizon.copy(a.horizon).lerp(b.horizon, f);
  out.fog.copy(a.fog).lerp(b.fog, f);
  out.mist.copy(a.mist).lerp(b.mist, f);
  out.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, f);
  out.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, f);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, f);
  out.sunLight.copy(a.sunLight).lerp(b.sunLight, f);
}

/* ─── Procedural Canvas Textures (Zero external network fetches) ─── */

function createRadialGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.28, midHex);
  grad.addColorStop(0.65, "rgba(255, 255, 255, 0.08)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSoftMistTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Three.js alphaMap reads RGB luminance (black = transparent, white = opaque)
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#000000");
  grad.addColorStop(0.32, "#777777");
  grad.addColorStop(0.54, "#dddddd");
  grad.addColorStop(0.8, "#555555");
  grad.addColorStop(1, "#000000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSunburstRaysTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const half = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  ctx.translate(half, half);

  // 14 soft, uneven volumetric light shafts radiating outward
  const rayCount = 14;
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2 + (i % 2 === 0 ? 0.05 : -0.04);
    const spread = 0.045 + (i % 3) * 0.025;
    const length = half * (0.78 + (i % 2) * 0.2);

    ctx.save();
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, 0, length, 0);
    grad.addColorStop(0, "rgba(255, 245, 200, 0.55)");
    grad.addColorStop(0.35, "rgba(255, 212, 118, 0.24)");
    grad.addColorStop(0.75, "rgba(255, 190, 92, 0.06)");
    grad.addColorStop(1, "rgba(255, 190, 92, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, length, -spread, spread);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createMoonTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#e6ecff";
  ctx.fillRect(0, 0, 256, 256);

  // Subtle lunar maria & craters
  const craters = [
    { x: 90, y: 110, r: 34, a: 0.2 },
    { x: 158, y: 145, r: 42, a: 0.24 },
    { x: 135, y: 74, r: 22, a: 0.18 },
    { x: 64, y: 162, r: 18, a: 0.16 },
    { x: 192, y: 92, r: 16, a: 0.15 },
    { x: 118, y: 178, r: 26, a: 0.2 },
  ];
  for (const c of craters) {
    const g = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, c.r);
    g.addColorStop(0, `rgba(110, 125, 175, ${c.a})`);
    g.addColorStop(0.75, `rgba(130, 145, 195, ${c.a * 0.6})`);
    g.addColorStop(1, "rgba(230, 236, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/* ─── 3D Sun Limb-Darkening Shader ─── */

const SUN_VERTEX_SHADER = `
varying vec3 vNormal;
varying vec3 vViewDir;
void main() {
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`;

const SUN_FRAGMENT_SHADER = `
uniform vec3 uCoreColor;
uniform vec3 uRimColor;
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vViewDir;
void main() {
  float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
  vec3 col = mix(uRimColor, uCoreColor, pow(ndotv, 0.55));
  gl_FragColor = vec4(col, uOpacity);
}
`;

/* ─── Real-Date 3D Lunar Phase Shader ─── */

const MOON_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vNormal;
void main() {
  vUv = uv;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const MOON_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform vec3 uPhaseLightDir;
uniform float uOpacity;
varying vec2 vUv;
varying vec3 vNormal;
void main() {
  vec3 albedo = texture2D(uMap, vUv).rgb;
  float ndotl = dot(normalize(vNormal), normalize(uPhaseLightDir));
  // Realistic soft lunar terminator + subtle blue-gray earthshine on the dark side
  float lit = smoothstep(-0.08, 0.12, ndotl);
  vec3 darkSide = albedo * vec3(0.14, 0.16, 0.28);
  vec3 litSide = albedo * vec3(1.02, 1.04, 1.1);
  vec3 col = mix(darkSide, litSide, lit);
  gl_FragColor = vec4(col, uOpacity);
}
`;

/* ─── 3D Reflective Alpine Water Shimmer Shader (Chapter 4: Projects) ─── */

const WATER_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const WATER_FRAGMENT_SHADER = `
uniform float uTime;
uniform float uOpacity;
uniform float uSunX;
uniform vec3 uSkyColor;
uniform vec3 uSunColor;
varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  // Multi-frequency gentle alpine lake ripples
  float wave1 = sin(vWorldPos.x * 1.9 + uTime * 1.4 + sin(vWorldPos.z * 2.5)) * 0.5 + 0.5;
  float wave2 = sin(vWorldPos.x * 4.2 - uTime * 2.1 + vWorldPos.z * 5.0) * 0.5 + 0.5;
  float ripple = wave1 * 0.6 + wave2 * 0.4;

  // Vertical & horizontal feather so the lake blends organically into the valley
  float edgeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
  float edgeX = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);

  // Glittering specular sun path across the water
  float sunDist = abs(vWorldPos.x - uSunX * 0.65);
  float sunPath = exp(-sunDist * sunDist * 0.08) * smoothstep(0.45, 0.95, ripple);

  vec3 baseWater = mix(uSkyColor * 0.55, uSkyColor * 0.9, ripple);
  vec3 finalCol = baseWater + uSunColor * sunPath * 0.85;

  gl_FragColor = vec4(finalCol, uOpacity * edgeY * edgeX);
}
`;

/* ─── Real Northern-Hemisphere Constellations (Orion, Cassiopeia, Ursa Major) ─── */

interface ConstellationDef {
  id: string;
  name: string;
  starNote: string;
  /** Approximate normalized screen-space hover anchor (-1..1) */
  screenAnchor: [number, number];
  /** CSS position for the minimal floating astronomical label */
  labelPos: { left: string; top: string };
  stars: [number, number, number][];
  edges: [number, number][];
}

const CONSTELLATIONS: ConstellationDef[] = [
  // Orion (upper-left night sky)
  {
    id: "orion",
    name: "ORION",
    starNote: "α Ori · Betelgeuse",
    screenAnchor: [-0.46, 0.36],
    labelPos: { left: "22%", top: "24%" },
    stars: [
      [-11.8, 7.6, -28], // Betelgeuse
      [-8.6, 7.2, -28], // Bellatrix
      [-10.9, 5.2, -28], // Belt 1
      [-10.1, 5.0, -28], // Belt 2
      [-9.3, 4.8, -28], // Belt 3
      [-11.5, 2.8, -28], // Saiph
      [-8.3, 2.6, -28], // Rigel
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 4],
      [2, 3],
      [3, 4],
      [2, 5],
      [4, 6],
      [5, 6],
    ],
  },
  // Cassiopeia "W" (upper-center night sky)
  {
    id: "cassiopeia",
    name: "CASSIOPEIA",
    starNote: "α Cas · Schedar",
    screenAnchor: [-0.04, 0.52],
    labelPos: { left: "48%", top: "17%" },
    stars: [
      [-3.4, 8.2, -28],
      [-1.8, 6.8, -28],
      [-0.3, 7.7, -28],
      [1.2, 6.6, -28],
      [2.8, 8.0, -28],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  // Ursa Major / Big Dipper (mid-right night sky, tucked left of the Moon)
  {
    id: "ursa-major",
    name: "URSA MAJOR",
    starNote: "Big Dipper · Dubhe",
    screenAnchor: [0.34, 0.42],
    labelPos: { left: "67%", top: "22%" },
    stars: [
      [5.4, 7.4, -28],
      [7.1, 7.7, -28],
      [8.6, 7.1, -28],
      [9.9, 6.2, -28],
      [10.2, 4.6, -28],
      [12.1, 4.8, -28],
      [12.3, 6.4, -28],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
];

/* ─── Sky Dome GLSL Shader ─── */

const SKY_VERTEX_SHADER = `
varying vec3 vWorldDir;
void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(worldPos.xyz);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const SKY_FRAGMENT_SHADER = `
uniform vec3 uTopColor;
uniform vec3 uMidColor;
uniform vec3 uHorizonColor;
uniform vec3 uSunDir;
uniform float uSunStrength;
uniform vec3 uMoonDir;
uniform float uMoonStrength;
varying vec3 vWorldDir;

void main() {
  vec3 dir = normalize(vWorldDir);
  float h = clamp(dir.y * 1.45 + 0.18, 0.0, 1.0);

  vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.42, h));
  col = mix(col, uTopColor, smoothstep(0.35, 1.0, h));

  // Warm atmospheric Mie scatter around the 3D Sun
  float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
  float sunHalo = pow(sunCos, 9.0) * 0.45 + pow(sunCos, 64.0) * 0.55;
  col += vec3(1.0, 0.85, 0.52) * sunHalo * uSunStrength;

  // Soft cool lunar scatter around the 3D Moon
  float moonCos = max(dot(dir, normalize(uMoonDir)), 0.0);
  float moonHalo = pow(moonCos, 16.0) * 0.25 + pow(moonCos, 96.0) * 0.35;
  col += vec3(0.75, 0.83, 1.0) * moonHalo * uMoonStrength;

  gl_FragColor = vec4(col, 1.0);
}
`;

/* ─── 3-Layer Procedural Alpine Terrain ─── */

interface TerrainLayerConfig {
  width: number;
  depth: number;
  segX: number;
  segZ: number;
  maxHeight: number;
  seed: number;
  zPos: number;
  yPos: number;
  valleyColor: string;
  midColor: string;
  peakColor: string;
  snowThreshold: number;
  valleyDip: number;
}

const TERRAIN_LAYERS: TerrainLayerConfig[] = [
  // Distant panoramic alpine massif — sculpted peaks framing the lower third
  // while leaving ~70% open sky so the 3D sun & moon are always clearly visible
  {
    width: 46,
    depth: 9,
    segX: 80,
    segZ: 20,
    maxHeight: 3.7,
    seed: 3.1,
    zPos: -11.5,
    yPos: -3.55,
    valleyColor: "#2d5542",
    midColor: "#5c7e6c",
    peakColor: "#fff4de",
    snowThreshold: 0.62,
    valleyDip: 0.42,
  },
  // Foreground pine foothills — clean lower silhouette grounding the viewport
  {
    width: 28,
    depth: 6,
    segX: 56,
    segZ: 14,
    maxHeight: 1.85,
    seed: 19.4,
    zPos: -5.2,
    yPos: -3.85,
    valleyColor: "#0e2414",
    midColor: "#1f4926",
    peakColor: "#467a48",
    snowThreshold: 0.88,
    valleyDip: 0.5,
  },
];

function buildAlpineTerrainGeometry(cfg: TerrainLayerConfig): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(cfg.width, cfg.depth, cfg.segX, cfg.segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const valleyCol = new THREE.Color(cfg.valleyColor);
  const midCol = new THREE.Color(cfg.midColor);
  const peakCol = new THREE.Color(cfg.peakColor);
  const scratchCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    const nx = x / (cfg.width * 0.5);
    const nz = (z + cfg.depth * 0.5) / cfg.depth;

    const depthEnvelope = Math.sin(THREE.MathUtils.clamp(nz, 0, 1) * Math.PI);
    const compositionMask = 1 - cfg.valleyDip * Math.exp(-nx * nx * 2.3);
    const edgeTaper = 1 - Math.pow(Math.abs(nx), 4) * 0.32;

    const ridge = ridgedFbm(x * 0.22, z * 0.26, cfg.seed, 4);
    const detail = valueNoise2D(x * 0.8, z * 0.8, cfg.seed + 50) * 0.14;

    const rawHeight = (ridge * 0.92 + detail) * depthEnvelope * compositionMask * edgeTaper;
    const height = Math.max(0, rawHeight) * cfg.maxHeight;

    pos.setY(i, height);

    const hNorm = THREE.MathUtils.clamp(height / (cfg.maxHeight * 0.78), 0, 1);
    if (hNorm < cfg.snowThreshold) {
      const t = hNorm / cfg.snowThreshold;
      scratchCol.copy(valleyCol).lerp(midCol, Math.pow(t, 0.85));
    } else {
      const t = (hNorm - cfg.snowThreshold) / (1 - cfg.snowThreshold);
      scratchCol.copy(midCol).lerp(peakCol, THREE.MathUtils.smoothstep(t, 0, 1));
    }

    colors[i * 3] = scratchCol.r;
    colors[i * 3 + 1] = scratchCol.g;
    colors[i * 3 + 2] = scratchCol.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const AlpineRange = ({
  config,
  layerIndex,
}: {
  config: TerrainLayerConfig;
  layerIndex: number;
}) => {
  const geometry = useMemo(() => buildAlpineTerrainGeometry(config), [config]);
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.position.y =
      config.yPos + Math.sin(state.clock.elapsedTime * 0.22 + layerIndex * 1.4) * 0.02;
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={[0, config.yPos, config.zPos]}>
      <meshStandardMaterial vertexColors flatShading roughness={0.88} metalness={0.04} />
    </mesh>
  );
};

/* ─── Interactive 3D World Scene ─── */

interface WorldSceneProps {
  scrollRef: React.MutableRefObject<number>;
  milestonesRef: React.MutableRefObject<ChapterMilestones>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onConstellationHover: (constellation: ConstellationDef | null) => void;
}

import type { WeatherCondition } from "@/lib/weather";

const STAR_COUNT = 280;
const PARTICLE_COUNT = 44;
const RAIN_COUNT = 160;
const SNOW_COUNT = 150;

const LivingWorld = ({
  scrollRef,
  milestonesRef,
  pointerRef,
  onConstellationHover,
}: WorldSceneProps) => {
  const defaultLunarPhase = useMemo(() => getLunarPhase(new Date()), []);
  const activeLunarPhaseRef = useRef(defaultLunarPhase);
  const weatherRef = useRef<WeatherCondition>("clear");
  const rainFadeRef = useRef(0);
  const snowFadeRef = useRef(0);
  const mistBoostRef = useRef(0);
  const skyKeys = useMemo(() => createSkyKeys(), []);
  const sunGlowTex = useMemo(
    () => createRadialGlowTexture("rgba(255,250,220,1)", "rgba(255,196,82,0.55)"),
    []
  );
  const sunburstTex = useMemo(() => createSunburstRaysTexture(), []);
  const moonGlowTex = useMemo(
    () => createRadialGlowTexture("rgba(235,242,255,0.95)", "rgba(155,180,255,0.38)"),
    []
  );
  const moonTex = useMemo(() => createMoonTexture(), []);
  const mistTex = useMemo(() => createSoftMistTexture(), []);
  const particleTex = useMemo(
    () => createRadialGlowTexture("rgba(255,248,195,1)", "rgba(245,185,55,0.6)"),
    []
  );

  useEffect(() => {
    return () => {
      sunGlowTex?.dispose();
      sunburstTex?.dispose();
      moonGlowTex?.dispose();
      moonTex?.dispose();
      mistTex?.dispose();
      particleTex?.dispose();
    };
  }, [sunGlowTex, sunburstTex, moonGlowTex, moonTex, mistTex, particleTex]);

  // Listen for live lunar-phase scrubbing & weather-mode changes from the Footer controls
  useEffect(() => {
    const handleOverride = (event: Event) => {
      const detail = (event as CustomEvent<{ phase: number | null }>).detail;
      if (typeof detail?.phase === "number") {
        activeLunarPhaseRef.current = getLunarPhaseFromCycle(detail.phase);
      } else {
        activeLunarPhaseRef.current = getLunarPhase(new Date());
      }
    };
    const handleWeather = (event: Event) => {
      const detail = (event as CustomEvent<{ condition: WeatherCondition }>).detail;
      if (detail?.condition) {
        weatherRef.current = detail.condition;
      }
    };
    globalThis.addEventListener("nature-lunar-phase-override", handleOverride);
    globalThis.addEventListener("nature-weather-change", handleWeather);
    return () => {
      globalThis.removeEventListener("nature-lunar-phase-override", handleOverride);
      globalThis.removeEventListener("nature-weather-change", handleWeather);
    };
  }, []);

  // Refs for zero-re-render per-frame updates
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const sunGroupRef = useRef<THREE.Group>(null);
  const sunSpriteMatRef = useRef<THREE.SpriteMaterial>(null);
  const sunRaysMeshRef = useRef<THREE.Mesh>(null);
  const sunRaysMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const sunMatRef = useRef<THREE.ShaderMaterial>(null);
  const moonGroupRef = useRef<THREE.Group>(null);
  const moonSpriteMatRef = useRef<THREE.SpriteMaterial>(null);
  const moonMatRef = useRef<THREE.ShaderMaterial>(null);
  const waterMatRef = useRef<THREE.ShaderMaterial>(null);
  const mist1Ref = useRef<THREE.Mesh>(null);
  const mist2Ref = useRef<THREE.Mesh>(null);
  const mist1MatRef = useRef<THREE.MeshBasicMaterial>(null);
  const mist2MatRef = useRef<THREE.MeshBasicMaterial>(null);
  const starsMatRef = useRef<THREE.PointsMaterial>(null);
  const starsRef = useRef<THREE.Points>(null);
  const constellationLineRefs = useRef<(THREE.LineBasicMaterial | null)[]>([]);
  const constellationStarRefs = useRef<(THREE.PointsMaterial | null)[]>([]);
  const particlesRef = useRef<THREE.Points>(null);
  const particlesMatRef = useRef<THREE.PointsMaterial>(null);
  const particlesGroupRef = useRef<THREE.Group>(null);
  const rainLinesRef = useRef<THREE.LineSegments>(null);
  const rainMatRef = useRef<THREE.LineBasicMaterial>(null);
  const snowPointsRef = useRef<THREE.Points>(null);
  const snowMatRef = useRef<THREE.PointsMaterial>(null);

  const cameraState = useRef({ x: 0, y: 0.35, z: 4.6 });
  const dayTimeSmoothed = useRef(0);
  const readyDispatchedRef = useRef(false);
  const lastDispatchedDayTimeRef = useRef(-1);
  const lastHoveredConstellationIdRef = useRef<string | null>(null);

  const sunUniforms = useMemo(
    () => ({
      uCoreColor: { value: new THREE.Color("#fffdf0") },
      uRimColor: { value: new THREE.Color("#ffae38") },
      uOpacity: { value: 0.95 },
    }),
    []
  );

  const moonUniforms = useMemo(
    () => ({
      uMap: { value: moonTex },
      uPhaseLightDir: {
        value: new THREE.Vector3(
          defaultLunarPhase.lightDir[0],
          defaultLunarPhase.lightDir[1],
          defaultLunarPhase.lightDir[2]
        ),
      },
      uOpacity: { value: 0 },
    }),
    [moonTex, defaultLunarPhase]
  );

  const waterUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSunX: { value: 0 },
      uSkyColor: { value: new THREE.Color("#93c5fd") },
      uSunColor: { value: new THREE.Color("#ffefc2") },
    }),
    []
  );

  // Prebuilt geometries for the 3 interactive night constellations
  const constellationGeos = useMemo(() => {
    return CONSTELLATIONS.map((c) => {
      const starArr = new Float32Array(c.stars.length * 3);
      c.stars.forEach(([x, y, z], i) => {
        starArr[i * 3] = x;
        starArr[i * 3 + 1] = y;
        starArr[i * 3 + 2] = z;
      });
      const lineArr = new Float32Array(c.edges.length * 6);
      c.edges.forEach(([a, b], i) => {
        const sa = c.stars[a];
        const sb = c.stars[b];
        lineArr[i * 6] = sa[0];
        lineArr[i * 6 + 1] = sa[1];
        lineArr[i * 6 + 2] = sa[2];
        lineArr[i * 6 + 3] = sb[0];
        lineArr[i * 6 + 4] = sb[1];
        lineArr[i * 6 + 5] = sb[2];
      });
      return { id: c.id, screenAnchor: c.screenAnchor, starArr, lineArr };
    });
  }, []);

  const skyUniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color("#f6d28b") },
      uMidColor: { value: new THREE.Color("#fde6a8") },
      uHorizonColor: { value: new THREE.Color("#fef7e0") },
      uSunDir: { value: new THREE.Vector3(-0.5, 0.05, -0.85).normalize() },
      uSunStrength: { value: 0.85 },
      uMoonDir: { value: new THREE.Vector3(0.4, -0.2, -0.85).normalize() },
      uMoonStrength: { value: 0 },
    }),
    []
  );

  const sampledPalette = useMemo(
    () => ({
      top: new THREE.Color(),
      mid: new THREE.Color(),
      horizon: new THREE.Color(),
      fog: new THREE.Color(),
      mist: new THREE.Color(),
      hemiSky: new THREE.Color(),
      hemiGround: new THREE.Color(),
      hemiIntensity: 1,
      sunLight: new THREE.Color(),
    }),
    []
  );

  // 3D Starfield positions across the upper hemisphere
  const starPositions = useMemo(() => {
    const arr = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = (Math.random() - 0.5) * Math.PI * 1.15; // forward sky arc
      const phi = 0.08 + Math.random() * 0.72; // above horizon
      const r = 30 + Math.random() * 6;
      arr[i * 3] = Math.sin(theta) * Math.cos(phi) * r;
      arr[i * 3 + 1] = Math.sin(phi) * r - 1.5;
      arr[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r;
    }
    return arr;
  }, []);

  // 3D Floating Dust Motes (day) -> Fireflies (dusk/night)
  const particleData = useMemo(
    () =>
      Array.from({ length: PARTICLE_COUNT }, () => ({
        baseX: (Math.random() * 2 - 1) * 10,
        y: -3.0 + Math.random() * 5.2,
        z: -9.5 + Math.random() * 7.5,
        speed: 0.08 + Math.random() * 0.11,
        phase: Math.random() * Math.PI * 2,
      })),
    []
  );

  const particlePositions = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT * 3);
    particleData.forEach((p, i) => {
      arr[i * 3] = p.baseX;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    });
    return arr;
  }, [particleData]);

  // 3D Rain streaks (each drop is a short angled line segment)
  const rainData = useMemo(
    () =>
      Array.from({ length: RAIN_COUNT }, () => ({
        x: (Math.random() * 2 - 1) * 14,
        y: -4 + Math.random() * 11,
        z: -10 + Math.random() * 11,
        speed: 7.5 + Math.random() * 4.5,
        len: 0.45 + Math.random() * 0.35,
      })),
    []
  );

  const rainPositions = useMemo(() => {
    const arr = new Float32Array(RAIN_COUNT * 6);
    rainData.forEach((r, i) => {
      arr[i * 6] = r.x;
      arr[i * 6 + 1] = r.y;
      arr[i * 6 + 2] = r.z;
      arr[i * 6 + 3] = r.x - 0.14;
      arr[i * 6 + 4] = r.y - r.len;
      arr[i * 6 + 5] = r.z;
    });
    return arr;
  }, [rainData]);

  // 3D Snowflakes
  const snowData = useMemo(
    () =>
      Array.from({ length: SNOW_COUNT }, () => ({
        baseX: (Math.random() * 2 - 1) * 14,
        y: -4 + Math.random() * 11,
        z: -10 + Math.random() * 11,
        speed: 0.65 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
      })),
    []
  );

  const snowPositions = useMemo(() => {
    const arr = new Float32Array(SNOW_COUNT * 3);
    snowData.forEach((s, i) => {
      arr[i * 3] = s.baseX;
      arr[i * 3 + 1] = s.y;
      arr[i * 3 + 2] = s.z;
    });
    return arr;
  }, [snowData]);

  const sunPosScratch = useMemo(() => new THREE.Vector3(), []);
  const moonPosScratch = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    if (!readyDispatchedRef.current) {
      readyDispatchedRef.current = true;
      globalThis.dispatchEvent(new CustomEvent("living-3d-ready"));
    }

    const dt = Math.min(delta, 0.05);
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;
    const p = scrollRef.current;
    const m = milestonesRef.current;

    // Convert raw page scroll progress into chapter-normalized dayTime (0..1)
    const targetDayTime = lerpPiecewise(
      p,
      [0, m.about, m.skills, m.projects, m.publications, m.photography, m.sunsetDone, m.contact, 1],
      [0.0, 0.18, 0.36, 0.54, 0.66, 0.76, 0.84, 0.93, 1.0]
    );
    const dayCatchUp = 1 - Math.exp(-8 * dt);
    dayTimeSmoothed.current += (targetDayTime - dayTimeSmoothed.current) * dayCatchUp;
    const t = dayTimeSmoothed.current;

    if (Math.abs(t - lastDispatchedDayTimeRef.current) >= 0.015) {
      lastDispatchedDayTimeRef.current = t;
      globalThis.dispatchEvent(new CustomEvent("nature-day-time", { detail: { dayTime: t } }));
    }

    // 1. Sample sky & atmosphere palette continuously
    sampleSkyPalette(skyKeys, t, sampledPalette);
    const skyU = skyMatRef.current?.uniforms;
    if (skyU) {
      skyU.uTopColor.value.copy(sampledPalette.top);
      skyU.uMidColor.value.copy(sampledPalette.mid);
      skyU.uHorizonColor.value.copy(sampledPalette.horizon);
    }

    if (fogRef.current) {
      fogRef.current.color.copy(sampledPalette.fog);
    }
    if (hemiRef.current) {
      hemiRef.current.color.copy(sampledPalette.hemiSky);
      hemiRef.current.groundColor.copy(sampledPalette.hemiGround);
      hemiRef.current.intensity = sampledPalette.hemiIntensity;
    }

    // 2. 3D Sun trajectory — starts half-tucked behind the left alpine ridge at
    // t=0 (-2.65) so volumetric god-rays beam up over the peaks and the Sun
    // visibly rises as you scroll, arcs below the Navbar, and sets completely.
    const sunX = lerpPiecewise(
      t,
      [0, 0.16, 0.38, 0.58, 0.74, 0.84],
      [-9.2, -5.6, 0.0, 5.2, 8.4, 9.6]
    );
    const sunY = lerpPiecewise(
      t,
      [0, 0.16, 0.38, 0.58, 0.74, 0.84],
      [-2.65, 2.55, 4.15, 3.05, 0.25, -3.45]
    );
    const sunZ = -19.0;
    const sunStrength = lerpPiecewise(t, [0, 0.08, 0.74, 0.84], [0.95, 1.0, 0.95, 0.0]);

    sunPosScratch.set(sunX, sunY, sunZ);
    if (skyU) {
      skyU.uSunDir.value.copy(sunPosScratch).normalize();
      skyU.uSunStrength.value = sunStrength;
    }

    if (sunGroupRef.current) {
      sunGroupRef.current.position.copy(sunPosScratch);
      sunGroupRef.current.visible = sunStrength > 0.01;
    }
    if (sunSpriteMatRef.current) {
      sunSpriteMatRef.current.opacity = sunStrength * 0.92;
    }
    if (sunMatRef.current) {
      sunMatRef.current.uniforms.uOpacity.value = sunStrength;
      sunMatRef.current.uniforms.uRimColor.value.copy(sampledPalette.sunLight);
    }

    // 2b. Volumetric 3D God-Rays — peak at Dawn & Golden Hour, soften at midday
    if (sunRaysMeshRef.current) {
      sunRaysMeshRef.current.rotation.z += dt * 0.045;
    }
    if (sunRaysMatRef.current) {
      const rayCurve = lerpPiecewise(
        t,
        [0, 0.14, 0.36, 0.62, 0.74, 0.84],
        [0.82, 0.45, 0.16, 0.28, 0.78, 0.0]
      );
      sunRaysMatRef.current.opacity = rayCurve * sunStrength;
      sunRaysMatRef.current.color.copy(sampledPalette.sunLight);
    }

    // 3. 3D Moon trajectory (strictly hidden until t >= 0.83, shaded with live lunar phase)
    const activePhase = activeLunarPhaseRef.current;
    const moonX = lerpPiecewise(t, [0.83, 0.92, 1.0], [7.8, 6.2, 5.0]);
    const moonY = lerpPiecewise(t, [0.83, 0.92, 1.0], [-2.8, 2.3, 3.7]);
    const moonZ = -17.5;
    const moonStrength = lerpPiecewise(t, [0.83, 0.89, 1.0], [0.0, 0.88, 1.0]);
    const phaseBrightness = 0.35 + activePhase.illumination * 0.65;

    moonPosScratch.set(moonX, moonY, moonZ);
    if (skyU) {
      skyU.uMoonDir.value.copy(moonPosScratch).normalize();
      skyU.uMoonStrength.value = moonStrength * phaseBrightness;
    }

    if (moonGroupRef.current) {
      moonGroupRef.current.position.copy(moonPosScratch);
      moonGroupRef.current.visible = moonStrength > 0.01;
    }
    if (moonSpriteMatRef.current) {
      moonSpriteMatRef.current.opacity = moonStrength * 0.72 * phaseBrightness;
    }
    if (moonMatRef.current) {
      moonMatRef.current.uniforms.uOpacity.value = moonStrength;
      moonMatRef.current.uniforms.uPhaseLightDir.value.set(
        activePhase.lightDir[0],
        activePhase.lightDir[1],
        activePhase.lightDir[2]
      );
    }

    // 4. Lock DirectionalLight to the active celestial body (Sun by day -> Moon by night!)
    if (keyLightRef.current) {
      if (t < 0.84) {
        keyLightRef.current.position.set(
          sunX * 0.7 + px * 2.2,
          Math.max(1.5, sunY * 0.85 + 1.8) + py * 1.2,
          5.5
        );
        keyLightRef.current.intensity = lerpPiecewise(
          t,
          [0, 0.36, 0.74, 0.84],
          [2.1, 2.3, 2.0, 0.2]
        );
      } else {
        keyLightRef.current.position.set(
          moonX * 0.8 + px * 1.5,
          Math.max(2.5, moonY + 1.5) + py,
          5.0
        );
        keyLightRef.current.intensity = lerpPiecewise(t, [0.84, 0.92, 1.0], [0.25, 1.25, 1.45]);
      }
      keyLightRef.current.color.copy(sampledPalette.sunLight);
    }

    if (rimLightRef.current) {
      rimLightRef.current.intensity = lerpPiecewise(
        t,
        [0, 0.74, 0.86, 1.0],
        [0.45, 0.55, 0.3, 0.4]
      );
    }

    // 5. Feathered valley mist drifts & tints with time of day + weather boost
    const weather = weatherRef.current;
    const weatherCatch = 1 - Math.exp(-3.0 * dt);
    rainFadeRef.current += ((weather === "rain" ? 1 : 0) - rainFadeRef.current) * weatherCatch;
    snowFadeRef.current += ((weather === "snow" ? 1 : 0) - snowFadeRef.current) * weatherCatch;
    mistBoostRef.current +=
      ((weather === "mist" ? 0.28 : weather === "rain" ? 0.14 : 0) - mistBoostRef.current) *
      weatherCatch;

    const elapsed = state.clock.elapsedTime;
    if (mist1Ref.current) mist1Ref.current.position.x = Math.sin(elapsed * 0.11) * 1.6;
    if (mist2Ref.current) mist2Ref.current.position.x = Math.cos(elapsed * 0.085) * 1.8;
    if (mist1MatRef.current) {
      mist1MatRef.current.color.copy(sampledPalette.mist);
      mist1MatRef.current.opacity = Math.min(
        0.72,
        lerpPiecewise(t, [0, 0.36, 0.74, 1.0], [0.34, 0.2, 0.28, 0.16]) + mistBoostRef.current
      );
    }
    if (mist2MatRef.current) {
      mist2MatRef.current.color.copy(sampledPalette.mist);
      mist2MatRef.current.opacity = Math.min(
        0.58,
        lerpPiecewise(t, [0, 0.36, 0.74, 1.0], [0.22, 0.14, 0.2, 0.12]) +
          mistBoostRef.current * 0.85
      );
    }

    // 5b. 3D Rain & Snow precipitation updates (only animate buffers when visible)
    if (rainMatRef.current) {
      rainMatRef.current.opacity = rainFadeRef.current * 0.34;
    }
    if (rainFadeRef.current > 0.01 && rainLinesRef.current) {
      const rAttr = rainLinesRef.current.geometry.attributes.position as THREE.BufferAttribute;
      rainData.forEach((r, i) => {
        r.y -= r.speed * dt;
        r.x -= r.speed * 0.18 * dt;
        if (r.y < -4.2) {
          r.y = 7.0;
          r.x = (Math.random() * 2 - 1) * 14;
        }
        rAttr.setXYZ(i * 2, r.x, r.y, r.z);
        rAttr.setXYZ(i * 2 + 1, r.x - 0.14, r.y - r.len, r.z);
      });
      rAttr.needsUpdate = true;
    }

    if (snowMatRef.current) {
      snowMatRef.current.opacity = snowFadeRef.current * 0.82;
    }
    if (snowFadeRef.current > 0.01 && snowPointsRef.current) {
      const sAttr = snowPointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      snowData.forEach((s, i) => {
        s.y -= s.speed * dt;
        if (s.y < -4.2) {
          s.y = 7.0;
          s.baseX = (Math.random() * 2 - 1) * 14;
        }
        const driftX = s.baseX + Math.sin(elapsed * 0.9 + s.phase) * 0.65;
        sAttr.setXYZ(i, driftX, s.y, s.z);
      });
      sAttr.needsUpdate = true;
    }

    // 6. 3D Starfield + Interactive Night Constellations
    const starBase = lerpPiecewise(t, [0.81, 0.89, 1.0], [0, 0.75, 0.98]);
    if (starsMatRef.current) {
      starsMatRef.current.opacity = starBase * (0.92 + Math.sin(elapsed * 1.8) * 0.08);
    }
    if (starsRef.current) {
      starsRef.current.rotation.y = elapsed * 0.004;
    }

    let bestConstellation: ConstellationDef | null = null;
    let bestProximity = 0.22;

    constellationGeos.forEach((c, idx) => {
      const lineMat = constellationLineRefs.current[idx];
      const starMat = constellationStarRefs.current[idx];
      const dx = px - c.screenAnchor[0];
      const dy = py - c.screenAnchor[1];
      const dist = Math.hypot(dx, dy);
      const proximity = THREE.MathUtils.clamp(1 - dist / 0.65, 0, 1);

      if (starBase > 0.4 && proximity > bestProximity) {
        bestProximity = proximity;
        bestConstellation = CONSTELLATIONS[idx];
      }

      if (starMat) {
        starMat.opacity = starBase * (0.78 + proximity * 0.22);
      }
      if (lineMat) {
        const targetOp = starBase * (0.16 + proximity * 0.72);
        lineMat.opacity += (targetOp - lineMat.opacity) * Math.min(1, dt * 6);
      }
    });

    const nextHoverId = bestConstellation ? (bestConstellation as ConstellationDef).id : null;
    if (nextHoverId !== lastHoveredConstellationIdRef.current) {
      lastHoveredConstellationIdRef.current = nextHoverId;
      onConstellationHover(bestConstellation);
    }

    // 6b. 3D Reflective Alpine Water Shimmer (peaks across Chapter 4 #projects)
    if (waterMatRef.current) {
      waterMatRef.current.uniforms.uTime.value = elapsed;
      waterMatRef.current.uniforms.uSunX.value = sunX;
      waterMatRef.current.uniforms.uSkyColor.value.copy(sampledPalette.mid);
      waterMatRef.current.uniforms.uSunColor.value.copy(sampledPalette.sunLight);
      const waterOp = lerpPiecewise(t, [0.38, 0.48, 0.6, 0.74, 0.85], [0, 0.62, 0.68, 0.34, 0]);
      waterMatRef.current.uniforms.uOpacity.value = waterOp;
    }

    // 7. Interactive 3D particles (golden sun dust by day -> glowing fireflies by night)
    if (particlesGroupRef.current) {
      const pCatch = 1 - Math.exp(-2.0 * dt);
      particlesGroupRef.current.position.x +=
        (px * 0.55 - particlesGroupRef.current.position.x) * pCatch;
      particlesGroupRef.current.position.y +=
        (py * 0.3 - particlesGroupRef.current.position.y) * pCatch;
    }
    if (particlesMatRef.current) {
      particlesMatRef.current.opacity = lerpPiecewise(
        t,
        [0, 0.38, 0.74, 0.92, 1.0],
        [0.65, 0.42, 0.75, 0.95, 1.0]
      );
      particlesMatRef.current.size = lerpPiecewise(t, [0, 0.74, 0.92], [0.22, 0.28, 0.34]);
    }
    const posAttr = particlesRef.current?.geometry.attributes.position as
      | THREE.BufferAttribute
      | undefined;
    if (posAttr) {
      particleData.forEach((pt, i) => {
        pt.y += pt.speed * dt;
        if (pt.y > 2.2) pt.y = -3.0;
        const sway = Math.sin(elapsed * 0.5 + pt.phase) * 0.45;
        posAttr.setXYZ(i, pt.baseX + sway, pt.y, pt.z);
      });
      posAttr.needsUpdate = true;
    }

    // 8. Interactive camera parallax + subtle scroll descent journey
    const camCatch = 1 - Math.exp(-3.5 * dt);
    const targetCamX = px * 0.75;
    const targetCamY = 0.35 - t * 0.22 + py * 0.25;
    const targetCamZ = 4.6 - t * 0.55;

    cameraState.current.x += (targetCamX - cameraState.current.x) * camCatch;
    cameraState.current.y += (targetCamY - cameraState.current.y) * camCatch;
    cameraState.current.z += (targetCamZ - cameraState.current.z) * camCatch;

    state.camera.position.set(cameraState.current.x, cameraState.current.y, cameraState.current.z);
    state.camera.lookAt(0, -0.55 + t * 0.15, -8.0);
  });

  return (
    <>
      <fog ref={fogRef} attach="fog" args={["#f8d98c", 5.5, 24]} />

      {/* Full 3D Atmospheric Sky Dome */}
      <mesh>
        <sphereGeometry args={[42, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* 3D Starfield */}
      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={starsMatRef}
          size={0.14}
          color="#e0e7ff"
          transparent
          opacity={0}
          sizeAttenuation
          depthWrite={false}
          fog={false}
        />
      </points>

      {/* Interactive 3D Night Constellations (Orion, Cassiopeia, Ursa Major) */}
      {constellationGeos.map((c, idx) => (
        <group key={c.id}>
          <points>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[c.starArr, 3]} />
            </bufferGeometry>
            <pointsMaterial
              ref={(el) => {
                constellationStarRefs.current[idx] = el;
              }}
              size={0.28}
              color="#f8fafc"
              transparent
              opacity={0}
              sizeAttenuation
              depthWrite={false}
              fog={false}
            />
          </points>
          <lineSegments>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[c.lineArr, 3]} />
            </bufferGeometry>
            <lineBasicMaterial
              ref={(el) => {
                constellationLineRefs.current[idx] = el;
              }}
              color="#a5b4fc"
              transparent
              opacity={0}
              depthWrite={false}
              fog={false}
            />
          </lineSegments>
        </group>
      ))}

      {/* 3D Sun + Volumetric God-Rays (starts tucked behind the left alpine peaks at dawn) */}
      <group ref={sunGroupRef} position={[-9.2, -2.05, -19.0]}>
        {sunburstTex && (
          <mesh ref={sunRaysMeshRef} position={[0, 0, -0.25]}>
            <planeGeometry args={[17, 17]} />
            <meshBasicMaterial
              ref={sunRaysMatRef}
              map={sunburstTex}
              color="#ffcf70"
              transparent
              opacity={0.75}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
            />
          </mesh>
        )}
        <mesh>
          <sphereGeometry args={[1.15, 28, 28]} />
          <shaderMaterial
            ref={sunMatRef}
            vertexShader={SUN_VERTEX_SHADER}
            fragmentShader={SUN_FRAGMENT_SHADER}
            uniforms={sunUniforms}
            transparent
            fog={false}
          />
        </mesh>
        {sunGlowTex && (
          <sprite scale={[9.2, 9.2, 1]}>
            <spriteMaterial
              ref={sunSpriteMatRef}
              map={sunGlowTex}
              transparent
              opacity={0.88}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
            />
          </sprite>
        )}
      </group>

      {/* 3D Cratered Moon shaded with today's real astronomical lunar phase */}
      <group ref={moonGroupRef} position={[7.8, -2.8, -17.5]} visible={false}>
        <mesh>
          <sphereGeometry args={[0.98, 32, 32]} />
          {moonTex ? (
            <shaderMaterial
              ref={moonMatRef}
              vertexShader={MOON_VERTEX_SHADER}
              fragmentShader={MOON_FRAGMENT_SHADER}
              uniforms={moonUniforms}
              transparent
              fog={false}
            />
          ) : (
            <meshBasicMaterial color="#eef2ff" transparent opacity={0} fog={false} />
          )}
        </mesh>
        {moonGlowTex && (
          <sprite scale={[6.2, 6.2, 1]}>
            <spriteMaterial
              ref={moonSpriteMatRef}
              map={moonGlowTex}
              transparent
              opacity={0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
            />
          </sprite>
        )}
      </group>

      {/* Dynamic Sky/Mountain Lighting */}
      <hemisphereLight ref={hemiRef} args={["#fef3c7", "#16351e", 0.95]} />
      <directionalLight
        ref={keyLightRef}
        position={[-7.5, 4.2, 5.5]}
        intensity={2.1}
        color="#ffcf70"
      />
      <directionalLight
        ref={rimLightRef}
        position={[7, 3.5, -4]}
        intensity={0.45}
        color="#bae6fd"
      />

      {/* 3-Layer Sculpted Alpine Terrain */}
      <group>
        {TERRAIN_LAYERS.map((layer, idx) => (
          <AlpineRange key={layer.seed} config={layer} layerIndex={idx} />
        ))}
      </group>

      {/* Reflective Alpine Lake / River Shimmer (Chapter 4: Stepping Stones) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.55, -7.8]}>
        <planeGeometry args={[46, 11, 24, 8]} />
        <shaderMaterial
          ref={waterMatRef}
          vertexShader={WATER_VERTEX_SHADER}
          fragmentShader={WATER_FRAGMENT_SHADER}
          uniforms={waterUniforms}
          transparent
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Feathered Valley Mist */}
      {mistTex && (
        <>
          <mesh ref={mist1Ref} position={[0, -2.7, -8.8]}>
            <planeGeometry args={[44, 3.4]} />
            <meshBasicMaterial
              ref={mist1MatRef}
              color="#fef3c7"
              alphaMap={mistTex}
              transparent
              opacity={0.28}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={mist2Ref} position={[0, -3.15, -4.6]}>
            <planeGeometry args={[34, 2.6]} />
            <meshBasicMaterial
              ref={mist2MatRef}
              color="#fde68a"
              alphaMap={mistTex}
              transparent
              opacity={0.18}
              depthWrite={false}
            />
          </mesh>
        </>
      )}

      {/* Interactive 3D Sun Motes -> Fireflies */}
      <group ref={particlesGroupRef}>
        <points ref={particlesRef}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            ref={particlesMatRef}
            map={particleTex ?? undefined}
            size={0.24}
            color="#fde68a"
            transparent
            opacity={0.65}
            sizeAttenuation
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </points>
      </group>

      {/* 3D Atmospheric Rain Streaks */}
      <lineSegments ref={rainLinesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[rainPositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          ref={rainMatRef}
          color="#cbd5e1"
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
        />
      </lineSegments>

      {/* 3D Drifting Alpine Snowflakes */}
      <points ref={snowPointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[snowPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={snowMatRef}
          map={particleTex ?? undefined}
          size={0.18}
          color="#f8fafc"
          transparent
          opacity={0}
          sizeAttenuation
          depthWrite={false}
          fog={false}
        />
      </points>
    </>
  );
};

export default function LivingNatureScene() {
  const { scrollYProgress } = useScrollContext();
  const scrollRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const milestonesRef = useRef<ChapterMilestones>(DEFAULT_MILESTONES);
  const [hoveredConstellation, setHoveredConstellation] = useState<ConstellationDef | null>(null);

  useEffect(() => {
    // Window-level pointer tracking works everywhere—even while hovering over
    // foreground cards/boxes—so constellation glow & camera parallax never stall.
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  useEffect(() => {
    scrollRef.current = scrollYProgress.get();
    const unsub = scrollYProgress.on("change", (v) => {
      scrollRef.current = v;
    });

    const measureMilestones = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progressOf = (
        id: string,
        fallback: number,
        edge: "top" | "center" | "bottom" = "top"
      ) => {
        const el = document.getElementById(id);
        if (!el) return fallback;
        let y = el.offsetTop;
        if (edge === "center") y = el.offsetTop + el.offsetHeight * 0.35;
        if (edge === "bottom") y = el.offsetTop + el.offsetHeight - window.innerHeight * 0.35;
        return Math.min(0.98, Math.max(0.02, y / maxScroll));
      };

      const about = progressOf("about", DEFAULT_MILESTONES.about, "top");
      const skills = Math.max(about + 0.04, progressOf("skills", DEFAULT_MILESTONES.skills, "top"));
      const projects = Math.max(
        skills + 0.04,
        progressOf("projects", DEFAULT_MILESTONES.projects, "center")
      );
      const publications = Math.max(
        projects + 0.04,
        progressOf("publications", DEFAULT_MILESTONES.publications, "top")
      );
      const photography = Math.max(
        publications + 0.03,
        progressOf("photography", DEFAULT_MILESTONES.photography, "top")
      );
      const contact = Math.max(
        photography + 0.06,
        progressOf("contact", DEFAULT_MILESTONES.contact, "top")
      );
      const rawSunsetDone = progressOf("photography", (photography + contact) * 0.5, "bottom");
      const sunsetDone = Math.min(contact - 0.02, Math.max(photography + 0.02, rawSunsetDone));

      milestonesRef.current = {
        about,
        skills,
        projects,
        publications,
        photography,
        sunsetDone,
        contact,
      };
    };

    measureMilestones();
    window.addEventListener("resize", measureMilestones);

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      ro = new ResizeObserver(measureMilestones);
      ro.observe(document.body);
    }

    return () => {
      unsub();
      window.removeEventListener("resize", measureMilestones);
      ro?.disconnect();
    };
  }, [scrollYProgress]);

  return (
    <div className="relative w-full h-full">
      <Canvas
        camera={{ position: [0, 0.35, 4.6], fov: 44, near: 0.1, far: 100 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }}
      >
        <LivingWorld
          scrollRef={scrollRef}
          milestonesRef={milestonesRef}
          pointerRef={pointerRef}
          onConstellationHover={setHoveredConstellation}
        />
      </Canvas>

      {/* Minimal floating astronomical constellation label */}
      {hoveredConstellation && (
        <div
          aria-hidden="true"
          style={{
            left: hoveredConstellation.labelPos.left,
            top: hoveredConstellation.labelPos.top,
          }}
          className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-night-950/75 backdrop-blur-md border border-indigo-300/25 shadow-lg transition-opacity duration-300"
        >
          <span className="text-[10px] font-mono font-bold tracking-[0.22em] text-indigo-200 uppercase">
            {hoveredConstellation.name}
          </span>
          <span className="mx-1.5 text-indigo-400/50">·</span>
          <span className="text-[10px] font-mono text-indigo-100/75">
            {hoveredConstellation.starNote}
          </span>
        </div>
      )}
    </div>
  );
}
