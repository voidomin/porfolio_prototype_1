"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  MapPin,
  Compass,
  Camera,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Globe2,
  Plus,
  Minus,
  Crosshair,
  X,
} from "lucide-react";
import type { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import type { GalleryImage } from "@/types";

interface PhotoStoryMapProps {
  photos: GalleryImage[];
  onSelectPhoto: (photo: GalleryImage) => void;
}

interface LocationCluster {
  key: string;
  label: string;
  lat: number;
  lng: number;
  photos: GalleryImage[];
}

const DARK_STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const TERRARIUM_DEM_TILES =
  "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

interface CategoryMood {
  border: string;
  glow: string;
  badgeBg: string;
}

function getCategoryMood(category?: string): CategoryMood {
  switch (category?.toLowerCase()) {
    case "portrait":
      return {
        border: "#fb7185",
        glow: "rgba(251, 113, 133, 0.45)",
        badgeBg: "#fb7185",
      };
    case "architecture":
      return {
        border: "#38bdf8",
        glow: "rgba(56, 189, 248, 0.45)",
        badgeBg: "#38bdf8",
      };
    case "street":
      return {
        border: "#a78bfa",
        glow: "rgba(167, 139, 250, 0.45)",
        badgeBg: "#a78bfa",
      };
    case "nature":
      return {
        border: "#f0b429",
        glow: "rgba(240, 180, 41, 0.45)",
        badgeBg: "#f0b429",
      };
    default:
      return {
        border: "#e2e8f0",
        glow: "rgba(226, 232, 240, 0.35)",
        badgeBg: "#e2e8f0",
      };
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function PhotoStoryMap({ photos, onSelectPhoto }: PhotoStoryMapProps) {
  const { clusters, unmappedPhotos } = useMemo(() => {
    const map = new Map<string, LocationCluster>();
    const unmapped: GalleryImage[] = [];

    for (const photo of photos) {
      const coords = photo.coordinates;
      if (!coords || typeof coords.lat !== "number" || typeof coords.lng !== "number") {
        unmapped.push(photo);
        continue;
      }

      const key = `${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}`;
      const existing = map.get(key);
      if (existing) {
        existing.photos.push(photo);
      } else {
        map.set(key, {
          key,
          label: photo.location || photo.exif?.location || `${coords.lat.toFixed(2)}°N`,
          lat: coords.lat,
          lng: coords.lng,
          photos: [photo],
        });
      }
    }

    return { clusters: Array.from(map.values()), unmappedPhotos: unmapped };
  }, [photos]);

  const [selectedClusterIdx, setSelectedClusterIdx] = useState<number | null>(null);
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const markerElsRef = useRef<HTMLButtonElement[]>([]);

  const activeCluster =
    selectedClusterIdx !== null && clusters[selectedClusterIdx]
      ? clusters[selectedClusterIdx]
      : null;
  const activePhotos = activeCluster?.photos ?? [];
  const activePhoto =
    activePhotos[Math.min(selectedFrameIdx, Math.max(0, activePhotos.length - 1))] ?? null;

  const fitAllClusters = (mapInstance?: MapLibreMap | null) => {
    const m = mapInstance ?? mapRef.current;
    if (!m || clusters.length === 0) return;

    if (clusters.length === 1) {
      m.flyTo({
        center: [clusters[0].lng, clusters[0].lat],
        zoom: 5.2,
        pitch: 28,
        bearing: 0,
        duration: 1200,
      });
      return;
    }

    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const c of clusters) {
      if (c.lng < minLng) minLng = c.lng;
      if (c.lng > maxLng) maxLng = c.lng;
      if (c.lat < minLat) minLat = c.lat;
      if (c.lat > maxLat) maxLat = c.lat;
    }

    m.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      {
        padding: { top: 90, bottom: 90, left: 100, right: 100 },
        maxZoom: 5.5,
        pitch: 26,
        bearing: 0,
        duration: 1200,
      }
    );
  };

  const flyToCluster = (idx: number) => {
    setSelectedClusterIdx(idx);
    setSelectedFrameIdx(0);
    const target = clusters[idx];
    if (target && mapRef.current) {
      mapRef.current.flyTo({
        center: [target.lng, target.lat],
        zoom: 5.8,
        pitch: 42,
        duration: 1250,
        essential: true,
      });
    }
  };

  const dismissCard = () => {
    setSelectedClusterIdx(null);
    fitAllClusters();
  };

  const stepCluster = (delta: number) => {
    if (clusters.length === 0) return;
    const base = selectedClusterIdx ?? 0;
    const next = (base + delta + clusters.length) % clusters.length;
    flyToCluster(next);
  };

  const zoomToGlobe = () => {
    setSelectedClusterIdx(null);
    const m = mapRef.current;
    if (!m) return;
    m.flyTo({
      center: [78.96, 20.59],
      zoom: 1.65,
      pitch: 14,
      bearing: 0,
      duration: 1400,
    });
  };

  // Exit Fullscreen Exhibition Mode on Escape & resize MapLibre canvas smoothly
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    const timer = setTimeout(() => {
      mapRef.current?.resize();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        // Don't exit fullscreen atlas if a higher-level lightbox dialog is open
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isFullscreen]);

  // Mount MapLibre GL v5 3D Topographic Globe
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || typeof window === "undefined") return;

    let cancelled = false;

    import("maplibre-gl")
      .then((maplibregl) => {
        if (cancelled || !mapContainerRef.current) return;

        if (typeof maplibregl.setWorkerUrl === "function") {
          maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
        }

        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: DARK_STYLE_URL,
          center: [78.96, 20.0],
          zoom: 3.8,
          pitch: 26,
          bearing: 0,
          attributionControl: false,
        });

        mapRef.current = map;

        // Clicking open map background dismisses the active floating photo card
        map.on("click", () => {
          setSelectedClusterIdx(null);
        });

        map.on("style.load", () => {
          if (cancelled) return;

          // Native 3D Globe projection
          try {
            map.setProjection({ type: "globe" });
          } catch {
            // Fallback to mercator if projection unsupported
          }

          // Atmospheric twilight horizon halo around the curved Earth limb
          try {
            map.setSky({
              "sky-color": "#091326",
              "sky-horizon-blend": 0.45,
              "horizon-color": "#1e3a5f",
              "horizon-fog-blend": 0.6,
              "fog-color": "#050912",
              "fog-ground-blend": 0.75,
              "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.85, 5, 0.4, 7, 0],
            });
          } catch {
            // Ignore if style sky is unsupported
          }

          // Real topographic hillshade + 3D terrain peak extrusion (Himalayas & Western Ghats)
          if (!map.getSource("terrain-dem")) {
            map.addSource("terrain-dem", {
              type: "raster-dem",
              tiles: [TERRARIUM_DEM_TILES],
              encoding: "terrarium",
              tileSize: 256,
              maxzoom: 12,
            });

            const layers = map.getStyle().layers ?? [];
            const firstLabelLayerId = layers.find((l) => l.type === "symbol")?.id;

            map.addLayer(
              {
                id: "alpine-hillshade",
                type: "hillshade",
                source: "terrain-dem",
                paint: {
                  "hillshade-shadow-color": "#020617",
                  "hillshade-highlight-color": "#94a3b8",
                  "hillshade-accent-color": "#38bdf8",
                  "hillshade-exaggeration": 0.72,
                  "hillshade-illumination-direction": 315,
                },
              },
              firstLabelLayerId
            );
          }

          if (!map.getSource("terrain-elevation")) {
            map.addSource("terrain-elevation", {
              type: "raster-dem",
              tiles: [TERRARIUM_DEM_TILES],
              encoding: "terrarium",
              tileSize: 256,
              maxzoom: 12,
            });
            try {
              map.setTerrain({ source: "terrain-elevation", exaggeration: 1.6 });
            } catch {
              // Non-fatal if GPU does not support 3D terrain mesh
            }
          }

          // Interactive on-map photo thumbnail markers with mood-colored halos & hover micro-cards
          markersRef.current.forEach((mk) => mk.remove());
          markersRef.current = [];
          markerElsRef.current = [];

          clusters.forEach((cluster, idx) => {
            const leadPhoto = cluster.photos[0];
            const thumbSrc = `/_next/image?url=${encodeURIComponent(leadPhoto.src)}&w=128&q=75`;
            const shortCity = escapeHtml(cluster.label.split(",")[0]);
            const photoTitle = escapeHtml(leadPhoto.title || shortCity);
            const subMeta = escapeHtml(
              leadPhoto.exif?.camera || leadPhoto.category || "Photography"
            );
            const mood = getCategoryMood(leadPhoto.category);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.setAttribute("aria-label", `Open photos from ${cluster.label}`);
            btn.dataset.borderColor = mood.border;
            btn.dataset.glowColor = mood.glow;
            btn.className =
              "group relative flex flex-col items-center cursor-pointer focus:outline-none";

            const countBadge =
              cluster.photos.length > 1
                ? `<span style="background:${mood.badgeBg}" class="absolute -top-1.5 -right-1.5 z-10 inline-flex items-center justify-center w-5 h-5 rounded-full text-stone-950 text-[10px] font-bold border-2 border-slate-950 shadow-md">${cluster.photos.length}</span>`
                : "";

            btn.innerHTML = `
              <span class="pointer-events-none absolute bottom-full mb-2.5 px-2.5 py-1.5 rounded-xl bg-slate-950/95 border border-white/15 shadow-2xl backdrop-blur-md whitespace-nowrap opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 z-30 text-left">
                <span class="block text-[11px] font-semibold text-white leading-tight">${photoTitle}</span>
                <span class="block text-[9px] font-mono uppercase tracking-wider text-stone-400 mt-0.5">${subMeta}</span>
              </span>
              <span data-frame="true" style="border-color:${mood.border};box-shadow:0 6px 22px rgba(0,0,0,0.75), 0 0 18px ${mood.glow}" class="relative block w-12 h-12 rounded-xl overflow-hidden border-2 bg-slate-900 transition-transform duration-300 group-hover:scale-110">
                <img src="${thumbSrc}" alt="${photoTitle}" class="w-full h-full object-cover pointer-events-none" />
              </span>
              ${countBadge}
              <span style="background:${mood.border}" class="w-2 h-2 -mt-1 rotate-45 border-r border-b border-slate-950"></span>
              <span data-label="true" style="border-color:${mood.glow}" class="mt-1 px-2 py-0.5 rounded-full bg-slate-950/85 border text-[10px] font-semibold tracking-wide text-stone-100 whitespace-nowrap shadow-lg backdrop-blur-md transition-all duration-300">
                ${shortCity}
              </span>
            `;

            btn.addEventListener("click", (e) => {
              e.stopPropagation();
              flyToCluster(idx);
            });

            const marker = new maplibregl.Marker({ element: btn, anchor: "bottom" })
              .setLngLat([cluster.lng, cluster.lat])
              .addTo(map);

            markersRef.current.push(marker);
            markerElsRef.current.push(btn);
          });

          setMapReady(true);
          fitAllClusters(map);
        });
      })
      .catch(() => {
        // Gracefully ignore in non-WebGL test environments
      });

    return () => {
      cancelled = true;
      markersRef.current.forEach((mk) => mk.remove());
      markersRef.current = [];
      markerElsRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clusters]);

  // Highlight active on-map photo thumbnail when a location card is open
  useEffect(() => {
    markerElsRef.current.forEach((el, idx) => {
      const isActive = selectedClusterIdx === idx;
      const borderColor = el.dataset.borderColor || "#f0b429";
      const glowColor = el.dataset.glowColor || "rgba(240,180,41,0.45)";
      const frame = el.querySelector<HTMLElement>('[data-frame="true"]');
      const label = el.querySelector<HTMLElement>('[data-label="true"]');
      if (frame) {
        frame.style.transform = isActive ? "scale(1.18)" : "";
        frame.style.borderColor = isActive ? "#ffffff" : borderColor;
        frame.style.boxShadow = isActive
          ? `0 0 0 4px ${glowColor}, 0 10px 28px rgba(0,0,0,0.85)`
          : `0 6px 22px rgba(0,0,0,0.75), 0 0 18px ${glowColor}`;
      }
      if (label) {
        label.style.borderColor = isActive ? borderColor : glowColor;
        label.style.backgroundColor = isActive ? "rgba(15,23,42,0.98)" : "rgba(2,6,23,0.85)";
      }
    });
  }, [selectedClusterIdx, mapReady]);

  return (
    <div className="space-y-8">
      {/* Full-Width (or Fullscreen Exhibition) 3D Topographic Field Atlas */}
      <div
        className={
          isFullscreen
            ? "fixed inset-0 z-[150] bg-[#040710] flex flex-col"
            : "rounded-2xl border border-white/10 bg-[#040710] overflow-hidden shadow-2xl"
        }
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-2.5 text-xs font-medium text-stone-200">
            <Compass className="w-4 h-4 text-dawn-400" />
            <span className="tracking-wide">3D Topographic Field Atlas</span>
            <span className="hidden sm:inline text-stone-500">·</span>
            <span className="hidden sm:inline font-mono text-[11px] text-stone-400">
              {clusters.length} {clusters.length === 1 ? "destination" : "destinations"} ·{" "}
              {photos.length - unmappedPhotos.length} frames
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedClusterIdx(null);
                fitAllClusters();
              }}
              className="px-3 py-1.5 rounded-lg bg-stone-900/80 border border-white/10 hover:border-dawn-400/50 text-[11px] font-semibold uppercase tracking-wider text-stone-200 hover:text-white transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5 text-dawn-400 shrink-0" />
              Reset View
            </button>
            <button
              type="button"
              onClick={zoomToGlobe}
              className="px-3 py-1.5 rounded-lg bg-stone-900/80 border border-white/10 hover:border-dawn-400/50 text-[11px] font-semibold uppercase tracking-wider text-stone-200 hover:text-white transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Globe2 className="w-3.5 h-3.5 text-dawn-400" />
              Globe
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? "Exit fullscreen atlas" : "Enter fullscreen atlas"}
              className="px-3 py-1.5 rounded-lg bg-stone-900/80 border border-white/10 hover:border-dawn-400/50 text-[11px] font-semibold uppercase tracking-wider text-stone-200 hover:text-white transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 text-dawn-400" />
                  Exit
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-dawn-400" />
                  Fullscreen
                </>
              )}
            </button>
          </div>
        </div>

        {/* Full-Width Map Canvas */}
        <div
          data-lenis-prevent
          className={
            isFullscreen
              ? "relative flex-1 w-full bg-[#040710] overflow-hidden"
              : "relative w-full h-[68vh] min-h-[520px] max-h-[760px] bg-[#040710] overflow-hidden"
          }
        >
          <div ref={mapContainerRef} className="absolute inset-0 w-full h-full" />

          {/* Subtle loading shimmer until tiles/style mount */}
          {!mapReady && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#040710]/85 z-10">
              <div className="flex items-center gap-2.5 text-xs font-mono text-stone-400">
                <Globe2 className="w-4 h-4 text-dawn-400 animate-pulse" />
                <span>Loading 3D topographic relief…</span>
              </div>
            </div>
          )}

          {/* Floating Zoom Controls */}
          <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn({ duration: 400 })}
              aria-label="Zoom in"
              className="w-8 h-8 rounded-lg bg-stone-950/85 hover:bg-stone-900 border border-white/15 text-stone-200 hover:text-white flex items-center justify-center backdrop-blur-md shadow-lg transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut({ duration: 400 })}
              aria-label="Zoom out"
              className="w-8 h-8 rounded-lg bg-stone-950/85 hover:bg-stone-900 border border-white/15 text-stone-200 hover:text-white flex items-center justify-center backdrop-blur-md shadow-lg transition cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {/* Click-to-Open Floating Glass Field Note Card (bottom-sheet on mobile, right-docked on sm+) */}
          {activeCluster && activePhoto && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-3 bottom-3 sm:bottom-14 top-auto max-h-[68%] sm:inset-x-auto sm:top-4 sm:right-4 sm:max-h-none z-20 sm:w-[370px] rounded-2xl border border-white/15 bg-stone-950/[0.94] backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-dawn-400 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{activeCluster.label.split(",")[0]}</span>
                </span>
                <div className="flex items-center gap-1">
                  {clusters.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => stepCluster(-1)}
                        aria-label="Previous location"
                        className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-stone-300 hover:text-white hover:border-dawn-400/50 transition cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepCluster(1)}
                        aria-label="Next location"
                        className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-stone-300 hover:text-white hover:border-dawn-400/50 transition cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={dismissCard}
                    aria-label="Close photo card"
                    className="ml-1 p-1.5 rounded-lg border border-white/10 bg-white/5 text-stone-300 hover:text-white hover:bg-white/15 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Card Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                <button
                  type="button"
                  onClick={() => onSelectPhoto(activePhoto)}
                  className="group relative block w-full aspect-[16/10] rounded-xl overflow-hidden border border-white/10 bg-stone-900 cursor-pointer text-left"
                >
                  <Image
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    fill
                    sizes="360px"
                    quality={90}
                    placeholder={activePhoto.blurDataURL ? "blur" : "empty"}
                    blurDataURL={activePhoto.blurDataURL}
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-transparent to-transparent flex items-end justify-between p-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-stone-950/75 backdrop-blur-md border border-white/15 text-[10px] font-semibold uppercase tracking-wider text-dawn-300">
                      {activePhoto.category}
                    </span>
                    <span className="p-1.5 rounded-full bg-stone-950/75 backdrop-blur-md border border-white/15 text-white group-hover:bg-dawn-400 group-hover:text-stone-950 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>

                {activePhotos.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activePhotos.map((frame, idx) => {
                      const isSelected = frame.id === activePhoto.id;
                      return (
                        <button
                          key={frame.id}
                          type="button"
                          onClick={() => setSelectedFrameIdx(idx)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition cursor-pointer ${
                            isSelected
                              ? "border-dawn-400/70 bg-dawn-400/15 text-white"
                              : "border-white/10 bg-white/[0.03] text-stone-400 hover:text-stone-200"
                          }`}
                        >
                          <span className="font-mono text-[10px] text-dawn-300">0{idx + 1}</span>
                          <span className="truncate max-w-[125px]">{frame.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div>
                  <h3 className="text-lg font-serif font-semibold text-white tracking-tight">
                    {activePhoto.title}
                  </h3>
                  <p className="text-xs font-medium text-dawn-300 mt-0.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {activeCluster.label}
                  </p>
                  {activePhoto.description && (
                    <p className="text-xs text-stone-300/90 leading-relaxed mt-2.5">
                      {activePhoto.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2.5 border-t border-white/10 text-[10px] font-mono text-stone-400">
                  <span>
                    {Math.abs(activeCluster.lat).toFixed(2)}°{activeCluster.lat >= 0 ? "N" : "S"},{" "}
                    {Math.abs(activeCluster.lng).toFixed(2)}°{activeCluster.lng >= 0 ? "E" : "W"}
                  </span>
                  {activePhoto.exif?.camera && (
                    <span className="inline-flex items-center gap-1">
                      <Camera className="w-3 h-3 text-stone-500" />
                      {activePhoto.exif.camera}
                    </span>
                  )}
                </div>
              </div>

              {/* Card Footer CTA */}
              <div className="p-3.5 border-t border-white/10 bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => onSelectPhoto(activePhoto)}
                  className="w-full py-2.5 px-4 rounded-xl bg-white text-stone-950 hover:bg-dawn-400 font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Inspect Full Frame & EXIF
                </button>
              </div>
            </div>
          )}

          {/* Bottom Bar: Quick Location Pills + Mood Legend + Hint */}
          <div
            className={`pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex-wrap items-center justify-between gap-2 ${
              activeCluster ? "hidden sm:flex" : "flex"
            }`}
          >
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {clusters.map((cluster, idx) => {
                const mood = getCategoryMood(cluster.photos[0]?.category);
                return (
                  <button
                    key={cluster.key}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      flyToCluster(idx);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium backdrop-blur-md transition cursor-pointer ${
                      idx === selectedClusterIdx
                        ? "bg-white text-stone-950 font-semibold shadow-md"
                        : "bg-stone-950/80 text-stone-200 border border-white/15 hover:border-white/40 hover:text-white"
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: mood.border }}
                    />
                    {cluster.label.split(",")[0]}
                  </button>
                );
              })}
            </div>

            <span className="hidden md:inline px-2.5 py-1 rounded-full bg-stone-950/75 border border-white/10 backdrop-blur-md text-[10px] font-mono text-stone-400">
              Hover or click a pin · Drag to pan · Scroll to zoom · Right-drag to tilt · © OSM ·
              CARTO · Mapzen DEM
            </span>
          </div>
        </div>
      </div>

      {/* Unmapped frames filmstrip if any future photos lack a location */}
      {unmappedPhotos.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3 text-xs uppercase tracking-widest text-stone-400 font-semibold">
            <Camera className="w-3.5 h-3.5 text-dawn-400" />
            <span>Frames Without Location ({unmappedPhotos.length})</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {unmappedPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onSelectPhoto(photo)}
                className="group text-left rounded-xl overflow-hidden border border-white/10 bg-stone-950/60 hover:border-dawn-400/50 transition-all cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-900">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 640px) 50vw, 20vw"
                    placeholder={photo.blurDataURL ? "blur" : "empty"}
                    blurDataURL={photo.blurDataURL}
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-medium text-stone-200 truncate">{photo.title}</p>
                  <p className="text-[10px] uppercase tracking-wider text-stone-500 mt-0.5">
                    {photo.category}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
