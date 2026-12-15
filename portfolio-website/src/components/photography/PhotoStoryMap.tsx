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
  Globe2,
  Calendar,
  Plus,
  Minus,
  Crosshair,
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
  earliestDate: string;
  photos: GalleryImage[];
}

const DARK_STYLE_URL = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const TERRARIUM_DEM_TILES =
  "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

/** Interpolate gently curved arcs between consecutive stops so the expedition
 *  trail flows smoothly across the 3D globe surface. */
function buildCurvedTrailGeoJSON(clusters: LocationCluster[]) {
  const coordinates: [number, number][] = [];
  if (clusters.length < 2) {
    return {
      type: "FeatureCollection" as const,
      features: [],
    };
  }

  const stepsPerLeg = 24;
  for (let i = 0; i < clusters.length - 1; i++) {
    const a = clusters[i];
    const b = clusters[i + 1];
    const dLng = b.lng - a.lng;
    const dLat = b.lat - a.lat;
    // Slight perpendicular curve offset for visual elegance
    const midLng = (a.lng + b.lng) / 2 - dLat * 0.12;
    const midLat = (a.lat + b.lat) / 2 + dLng * 0.12;

    for (let s = 0; s <= stepsPerLeg; s++) {
      if (i > 0 && s === 0) continue;
      const t = s / stepsPerLeg;
      const oneMinusT = 1 - t;
      const lng = oneMinusT * oneMinusT * a.lng + 2 * oneMinusT * t * midLng + t * t * b.lng;
      const lat = oneMinusT * oneMinusT * a.lat + 2 * oneMinusT * t * midLat + t * t * b.lat;
      coordinates.push([lng, lat]);
    }
  }

  return {
    type: "FeatureCollection" as const,
    features: [
      {
        type: "Feature" as const,
        properties: {},
        geometry: {
          type: "LineString" as const,
          coordinates,
        },
      },
    ],
  };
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
        if (photo.createdAt && photo.createdAt < existing.earliestDate) {
          existing.earliestDate = photo.createdAt;
        }
      } else {
        map.set(key, {
          key,
          label: photo.location || photo.exif?.location || `${coords.lat.toFixed(2)}°N`,
          lat: coords.lat,
          lng: coords.lng,
          earliestDate: photo.createdAt || "9999-99-99",
          photos: [photo],
        });
      }
    }

    const sorted = Array.from(map.values()).sort((a, b) =>
      a.earliestDate.localeCompare(b.earliestDate)
    );
    return { clusters: sorted, unmappedPhotos: unmapped };
  }, [photos]);

  const [selectedClusterIdx, setSelectedClusterIdx] = useState(0);
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0);
  const [mapReady, setMapReady] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const markerElsRef = useRef<HTMLButtonElement[]>([]);

  const safeClusterIdx =
    clusters.length > 0 ? Math.min(selectedClusterIdx, clusters.length - 1) : 0;
  const activeCluster = clusters[safeClusterIdx] ?? null;
  const activePhotos = activeCluster?.photos ?? [];
  const activePhoto =
    activePhotos[Math.min(selectedFrameIdx, Math.max(0, activePhotos.length - 1))];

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
        padding: { top: 70, bottom: 70, left: 70, right: 70 },
        maxZoom: 5.5,
        pitch: 24,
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
        zoom: 5.4,
        pitch: 36,
        duration: 1300,
        essential: true,
      });
    }
  };

  const stepCluster = (delta: number) => {
    if (clusters.length === 0) return;
    const next = (safeClusterIdx + delta + clusters.length) % clusters.length;
    flyToCluster(next);
  };

  const zoomToGlobe = () => {
    const m = mapRef.current;
    if (!m) return;
    const center: [number, number] = activeCluster
      ? [activeCluster.lng, activeCluster.lat]
      : [78.96, 20.59];
    m.flyTo({
      center,
      zoom: 1.55,
      pitch: 12,
      bearing: 0,
      duration: 1400,
    });
  };

  // Mount MapLibre GL v5 3D Topographic Globe
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || typeof window === "undefined") return;

    let cancelled = false;

    import("maplibre-gl")
      .then((maplibregl) => {
        if (cancelled || !mapContainerRef.current) return;

        // Serve the MapLibre v5 ES module worker from /public so both Next.js
        // webpack dev and Turbopack production load it cleanly with strict CSP.
        if (typeof maplibregl.setWorkerUrl === "function") {
          maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
        }

        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: DARK_STYLE_URL,
          center: [78.96, 20.0],
          zoom: 3.7,
          pitch: 24,
          bearing: 0,
          attributionControl: false,
        });

        mapRef.current = map;

        map.on("style.load", () => {
          if (cancelled) return;

          // Native 3D Globe projection (smoothly transitions from regional relief to full Earth)
          try {
            map.setProjection({ type: "globe" });
          } catch {
            // Fallback to mercator if projection unsupported
          }

          // Real topographic hillshade relief (Himalayas, Western Ghats, Eastern Ghats)
          if (!map.getSource("terrain-dem")) {
            map.addSource("terrain-dem", {
              type: "raster-dem",
              tiles: [TERRARIUM_DEM_TILES],
              encoding: "terrarium",
              tileSize: 256,
              maxzoom: 12,
            });

            // Insert hillshade right below the first symbol/label layer so city names remain crisp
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

          // Golden curved chronological expedition trail
          if (!map.getSource("expedition-trail")) {
            map.addSource("expedition-trail", {
              type: "geojson",
              data: buildCurvedTrailGeoJSON(clusters),
            });

            map.addLayer({
              id: "expedition-trail-glow",
              type: "line",
              source: "expedition-trail",
              paint: {
                "line-color": "#f0b429",
                "line-width": 5,
                "line-opacity": 0.18,
                "line-blur": 4,
              },
            });

            map.addLayer({
              id: "expedition-trail-line",
              type: "line",
              source: "expedition-trail",
              paint: {
                "line-color": "#fcd34d",
                "line-width": 1.8,
                "line-opacity": 0.75,
                "line-dasharray": [3, 3],
              },
            });
          }

          // Interactive golden pins
          markersRef.current.forEach((mk) => mk.remove());
          markersRef.current = [];
          markerElsRef.current = [];

          clusters.forEach((cluster, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.setAttribute("aria-label", `Inspect ${cluster.label}`);
            btn.className =
              "group relative flex items-center gap-1.5 cursor-pointer focus:outline-none";

            const shortCity = cluster.label.split(",")[0];
            const countBadge =
              cluster.photos.length > 1
                ? `<span class="ml-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-dawn-400 text-stone-950 text-[9px] font-bold">${cluster.photos.length}</span>`
                : "";

            btn.innerHTML = `
              <span class="relative flex items-center justify-center w-5 h-5">
                <span data-halo="true" class="absolute inset-0 rounded-full bg-amber-400/35 transition-transform duration-300"></span>
                <span data-dot="true" class="relative w-3 h-3 rounded-full bg-amber-400 border-2 border-slate-950 shadow-[0_0_12px_rgba(240,180,41,0.9)] transition-transform duration-300"></span>
              </span>
              <span data-label="true" class="px-2 py-0.5 rounded-full bg-slate-950/85 border border-amber-400/35 text-[10px] font-semibold tracking-wide text-stone-100 whitespace-nowrap shadow-lg backdrop-blur-md transition-all duration-300">
                ${shortCity}${countBadge}
              </span>
            `;

            btn.addEventListener("click", (e) => {
              e.stopPropagation();
              flyToCluster(idx);
            });

            const marker = new maplibregl.Marker({ element: btn, anchor: "left" })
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

  // Highlight the active marker pin whenever selectedClusterIdx changes
  useEffect(() => {
    markerElsRef.current.forEach((el, idx) => {
      const isActive = idx === safeClusterIdx;
      const halo = el.querySelector<HTMLElement>('[data-halo="true"]');
      const dot = el.querySelector<HTMLElement>('[data-dot="true"]');
      const label = el.querySelector<HTMLElement>('[data-label="true"]');
      if (halo) {
        halo.style.transform = isActive ? "scale(2.1)" : "scale(1.2)";
        halo.style.opacity = isActive ? "0.85" : "0.45";
      }
      if (dot) {
        dot.style.transform = isActive ? "scale(1.25)" : "scale(1)";
      }
      if (label) {
        label.style.borderColor = isActive ? "rgba(240,180,41,0.9)" : "rgba(240,180,41,0.3)";
        label.style.backgroundColor = isActive ? "rgba(15,23,42,0.96)" : "rgba(2,6,23,0.78)";
      }
    });
  }, [safeClusterIdx, mapReady]);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-white/10 bg-[#070b14]/90 backdrop-blur-md overflow-hidden shadow-2xl">
        {/* Unified Atlas Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-white/[0.02]">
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
              onClick={() => fitAllClusters()}
              className="px-3 py-1.5 rounded-lg bg-stone-900/80 border border-white/10 hover:border-dawn-400/50 text-[11px] font-semibold uppercase tracking-wider text-stone-200 hover:text-white transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5 text-dawn-400" />
              Fit Trail
            </button>
            <button
              type="button"
              onClick={zoomToGlobe}
              className="px-3 py-1.5 rounded-lg bg-stone-900/80 border border-white/10 hover:border-dawn-400/50 text-[11px] font-semibold uppercase tracking-wider text-stone-200 hover:text-white transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Globe2 className="w-3.5 h-3.5 text-dawn-400" />
              Globe
            </button>
          </div>
        </div>

        {/* Split Editorial Layout: Interactive 3D Globe (Left) + Field Note Card (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Unified Pan & Zoom 3D Topographic Globe */}
          <div
            data-lenis-prevent
            className="lg:col-span-7 relative min-h-[420px] sm:min-h-[520px] border-b lg:border-b-0 lg:border-r border-white/10 bg-[#040710] overflow-hidden"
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
            <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5">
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

            {/* Subtle interaction hint + compact attribution */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 text-[10px] font-mono text-stone-400/80">
              <span className="px-2.5 py-1 rounded-full bg-stone-950/75 border border-white/10 backdrop-blur-md">
                Drag to pan · Scroll to zoom · Right-drag to tilt
              </span>
              <span className="hidden sm:inline px-2 py-0.5 rounded bg-stone-950/60 text-stone-500">
                © OSM · CARTO · Mapzen DEM
              </span>
            </div>
          </div>

          {/* Right: Active Field Note Card */}
          <div className="lg:col-span-5 flex flex-col justify-between p-5 sm:p-6 bg-white/[0.015]">
            {activeCluster && activePhoto ? (
              <>
                <div className="space-y-4">
                  {/* Stop indicator + Prev/Next trail navigation */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-dawn-400">
                      <MapPin className="w-3.5 h-3.5" />
                      Stop {safeClusterIdx + 1} of {clusters.length}
                    </span>
                    {clusters.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => stepCluster(-1)}
                          aria-label="Previous location"
                          className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-stone-300 hover:text-white hover:border-dawn-400/50 transition cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepCluster(1)}
                          aria-label="Next location"
                          className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-stone-300 hover:text-white hover:border-dawn-400/50 transition cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Active Photo Preview */}
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(activePhoto)}
                    className="group relative block w-full aspect-[16/10] rounded-xl overflow-hidden border border-white/10 bg-stone-900 cursor-pointer text-left"
                  >
                    <Image
                      src={activePhoto.src}
                      alt={activePhoto.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      quality={90}
                      placeholder={activePhoto.blurDataURL ? "blur" : "empty"}
                      blurDataURL={activePhoto.blurDataURL}
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950/75 via-transparent to-transparent flex items-end justify-between p-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-stone-950/70 backdrop-blur-md border border-white/15 text-[10px] font-semibold uppercase tracking-wider text-dawn-300">
                        {activePhoto.category}
                      </span>
                      <span className="p-2 rounded-full bg-stone-950/70 backdrop-blur-md border border-white/15 text-white group-hover:bg-dawn-400 group-hover:text-stone-950 transition">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>

                  {/* Multi-frame switcher when a location has multiple photos (e.g. Kanyakumari) */}
                  {activePhotos.length > 1 && (
                    <div className="flex items-center gap-2">
                      {activePhotos.map((frame, idx) => {
                        const isSelected = frame.id === activePhoto.id;
                        return (
                          <button
                            key={frame.id}
                            type="button"
                            onClick={() => setSelectedFrameIdx(idx)}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition cursor-pointer ${
                              isSelected
                                ? "border-dawn-400/70 bg-dawn-400/15 text-white"
                                : "border-white/10 bg-white/[0.03] text-stone-400 hover:text-stone-200"
                            }`}
                          >
                            <span className="font-mono text-[10px] text-dawn-300">0{idx + 1}</span>
                            <span className="truncate max-w-[140px]">{frame.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Editorial Story Copy */}
                  <div>
                    <h3 className="text-xl font-serif font-semibold text-white tracking-tight">
                      {activePhoto.title}
                    </h3>
                    <p className="text-xs font-medium text-dawn-300 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {activeCluster.label}
                    </p>
                    {activePhoto.description && (
                      <p className="text-sm text-stone-300/90 leading-relaxed mt-3">
                        {activePhoto.description}
                      </p>
                    )}
                  </div>

                  {/* Coordinates + Camera EXIF strip */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-white/10 text-[11px] font-mono text-stone-400">
                    <span>
                      {activeCluster.lat.toFixed(2)}°N, {activeCluster.lng.toFixed(2)}°E
                    </span>
                    {activePhoto.createdAt && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-stone-500" />
                        {activePhoto.createdAt}
                      </span>
                    )}
                    {activePhoto.exif?.camera && (
                      <span className="inline-flex items-center gap-1">
                        <Camera className="w-3 h-3 text-stone-500" />
                        {activePhoto.exif.camera}
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom CTA + Quick Destination Pills */}
                <div className="mt-6 pt-4 border-t border-white/10 space-y-3">
                  <button
                    type="button"
                    onClick={() => onSelectPhoto(activePhoto)}
                    className="w-full py-2.5 px-4 rounded-xl bg-white text-stone-950 hover:bg-dawn-400 font-semibold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    Inspect Full Frame & EXIF
                  </button>

                  {clusters.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {clusters.map((cluster, idx) => (
                        <button
                          key={cluster.key}
                          type="button"
                          onClick={() => flyToCluster(idx)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-medium transition cursor-pointer ${
                            idx === safeClusterIdx
                              ? "bg-dawn-400/20 text-dawn-200 border border-dawn-400/40"
                              : "bg-white/[0.04] text-stone-400 border border-white/10 hover:text-stone-200"
                          }`}
                        >
                          {cluster.label.split(",")[0]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="m-auto text-center py-12">
                <MapPin className="w-6 h-6 text-dawn-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-stone-200">No pinned locations yet</p>
                <p className="text-xs text-stone-400 mt-1 max-w-xs mx-auto">
                  Add a city name in your Google Drive photo description and run{" "}
                  <code className="text-dawn-300">npm run sync-photos</code> to pin it here.
                </p>
              </div>
            )}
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
