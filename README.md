# 🏔️ Golden Hour Labs — Nature Storytelling Portfolio

An immersive, scroll-driven portfolio website built with **Next.js 16 (App Router)**, **Three.js / React Three Fiber**, and **MapLibre GL** — designed as a continuous day-to-night alpine journey from dawn to starlit night.

Live site: **https://goldenhourlabs.vercel.app**

---

## ✨ Highlights

- **Unified 3D Living Alpine World (`LivingNatureScene.tsx`)**
  - Continuous GLSL sky dome transitioning from dawn gold → alpine afternoon → twilight → starlit night.
  - Sculpted alpine mountain ridges, Dawn half-sun + volumetric god-rays, and Chapter 4 reflective alpine water shimmer.
  - **Real-date 3D Lunar Phase shader** synced to today's astronomical moon phase, with an interactive Footer Moon scrubber.
  - **Interactive Night Constellations** (`ORION`, `CASSIOPEIA`, `URSA MAJOR`) with pointer-reactive hover labels.
  - **Live Visitor Weather (`/api/weather`)** powered by Open-Meteo with 3D rain streaks, 3D drifting snowflakes, atmospheric mist, and a Footer `Clear / Mist / Rain / Snow` switcher.
  - **Procedural Web Audio Soundscape (`SoundscapeManager.tsx`)** synced to scroll chapters and live weather (dawn birdsong, river murmur, rain, wind, crickets, campfire).
- **Photography Gallery & 3D Topographic Field Atlas (`/photography`)**
  - Grid, Cinematic Filmstrip, and full-width **3D Topographic Field Atlas** (MapLibre GL v5 native 3D globe + Mapzen/AWS Terrarium DEM hillshade & 3D terrain peak extrusion + atmospheric horizon glow + fullscreen exhibition mode + mood-colored on-map photo thumbnails).
  - **Local-First Google Drive Sync (`npm run sync-photos`)** — fetches Drive photos & EXIF locally, generates AI titles/descriptions/categories via Gemini Vision only for new photos, bakes 16px WebP `blurDataURL` placeholders with `sharp`, and auto-geocodes place names via OpenStreetMap Nominatim into `src/data/gallery.json`. Zero Drive or Gemini API keys needed in production.
- **Interactive Engineering Case Studies (`/projects/[slug]`)**
  - Architecture flow diagrams, engineering trade-offs, `"Applied In"` skill cross-linking, dynamic `1200×630` Open Graph share cards, and an interactive **3D Protein Superposition Viewer** on `/projects/mustang-pipeline`.
- **Hardened Security & Accessibility**
  - Production **Content-Security-Policy (CSP)**, **HSTS**, `X-Frame-Options`, `X-Content-Type-Options`, and `Permissions-Policy` headers.
  - Hardened `/api/contact` with IP rate limiting, honeypot spam protection, HTML escaping, and Resend error validation.
  - `Cmd/Ctrl+K` Command Palette, Lenis smooth scrolling, focus-trapped modals, and `prefers-reduced-motion` support.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling & Motion**: Tailwind CSS + Motion (Framer Motion) + Lenis
- **3D & Mapping**: Three.js + React Three Fiber + MapLibre GL v5
- **Email & Data**: Resend (contact form), GitHub GraphQL API (activity trail), Open-Meteo (live weather)
- **Testing**: Jest + React Testing Library + Playwright E2E

---

## 🚀 Getting Started

```bash
cd portfolio-website
npm install

# Run local development server (Turbopack)
npm run dev
# (Optional webpack fallback: npm run dev:webpack)
# Open http://localhost:3000
```

### Environment Variables (`portfolio-website/.env.local`)

| Variable | Required in Production (Vercel) | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical URL (`https://goldenhourlabs.vercel.app`) |
| `RESEND_API_KEY` | Yes | Contact form email delivery (`/api/contact`) |
| `GITHUB_TOKEN` | Yes | GitHub contribution activity (`/api/github-activity`) |
| `GOOGLE_DRIVE_API_KEY` | Local only (`sync-photos`) | Fetch curated photos from Google Drive folder |
| `GOOGLE_DRIVE_FOLDER_ID` | Local only (`sync-photos`) | Google Drive folder ID for gallery sync |
| `GEMINI_API_KEY` | Local only (`sync-photos`) | Auto-caption newly added Drive photos locally |

### Common Commands

```bash
# Sync new Google Drive photos locally (generates captions, blurDataURL & geocodes places)
npm run sync-photos

# Type-check, lint, and unit tests
npm run type-check
npm run lint
npm test -- --watchAll=false

# End-to-end Playwright suite
npm run test:e2e

# Production build
npm run build
```
