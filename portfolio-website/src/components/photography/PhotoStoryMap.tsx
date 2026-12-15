"use client";

import { useState } from "react";
import Image from "next/image";
import { MapPin, Compass, Camera } from "lucide-react";
import type { GalleryImage } from "@/types";

interface PhotoStoryMapProps {
  photos: GalleryImage[];
  onSelectPhoto: (photo: GalleryImage) => void;
}

/** Equirectangular projection into the 1000x500 SVG coordinate space. */
function projectPoint(lat: number, lng: number): { x: number; y: number } {
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const clampedLng = Math.max(-180, Math.min(180, lng));
  return {
    x: ((clampedLng + 180) / 360) * 1000,
    y: ((90 - clampedLat) / 180) * 500,
  };
}

/** Minimalist stylized continent silhouettes for the 1000x500 alpine night map. */
const CONTINENT_PATHS = [
  // North America
  "M 70 110 L 145 78 L 235 88 L 278 135 L 252 195 L 210 218 L 195 248 L 168 232 L 138 190 L 95 155 Z",
  // Greenland
  "M 310 52 L 365 44 L 385 80 L 348 112 L 315 95 Z",
  // South America
  "M 238 258 L 285 262 L 328 310 L 315 385 L 276 442 L 255 415 L 245 342 L 228 292 Z",
  // Europe
  "M 458 102 L 525 84 L 580 96 L 592 140 L 542 158 L 495 162 L 460 142 Z",
  // Africa
  "M 465 182 L 545 178 L 598 228 L 590 315 L 546 392 L 502 365 L 488 282 L 452 242 Z",
  // Asia
  "M 592 92 L 730 74 L 860 98 L 892 152 L 842 208 L 785 235 L 748 272 L 705 256 L 668 212 L 615 215 L 590 165 Z",
  // Japan / East Asia islands
  "M 862 155 L 882 148 L 890 176 L 870 185 Z",
  // Maritime Southeast Asia
  "M 768 278 L 826 276 L 842 296 L 780 302 Z",
  // Australia
  "M 796 328 L 876 322 L 902 368 L 875 412 L 808 402 L 784 366 Z",
  // New Zealand
  "M 932 406 L 950 394 L 954 422 L 936 432 Z",
];

export function PhotoStoryMap({ photos, onSelectPhoto }: PhotoStoryMapProps) {
  const [hoveredPhoto, setHoveredPhoto] = useState<GalleryImage | null>(null);

  const mappedPhotos = photos.filter(
    (p) =>
      p.coordinates &&
      typeof p.coordinates.lat === "number" &&
      typeof p.coordinates.lng === "number"
  );
  const unmappedPhotos = photos.filter((p) => !mappedPhotos.includes(p));

  return (
    <div className="space-y-8">
      {/* Night-sky minimalist world map */}
      <div className="relative rounded-2xl border border-white/10 bg-[#070b14]/90 backdrop-blur-md overflow-hidden shadow-2xl">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2 text-xs font-medium text-stone-300">
            <Compass className="w-4 h-4 text-dawn-400" />
            <span>Field Story Map</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-stone-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-dawn-400 shadow-[0_0_8px_#f0b429]" />
              {mappedPhotos.length} pinned
            </span>
            {unmappedPhotos.length > 0 && (
              <span className="text-stone-500">· {unmappedPhotos.length} awaiting GPS</span>
            )}
          </div>
        </div>

        {/* SVG Map Canvas */}
        <div className="relative w-full aspect-[2/1] min-h-[260px] select-none">
          <svg
            viewBox="0 0 1000 500"
            className="w-full h-full block"
            role="img"
            aria-label="World map showing photography locations"
          >
            <defs>
              <radialGradient id="mapGlow" cx="50%" cy="45%" r="60%">
                <stop offset="0%" stopColor="#172554" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#050811" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="1000" height="500" fill="url(#mapGlow)" />

            {/* Subtle lat/lng graticule */}
            {[100, 200, 250, 300, 400].map((y) => (
              <line
                key={`lat-${y}`}
                x1={0}
                y1={y}
                x2={1000}
                y2={y}
                stroke="rgba(255,255,255,0.045)"
                strokeDasharray={y === 250 ? "4 4" : undefined}
              />
            ))}
            {[166, 333, 500, 666, 833].map((x) => (
              <line
                key={`lng-${x}`}
                x1={x}
                y1={0}
                x2={x}
                y2={500}
                stroke="rgba(255,255,255,0.045)"
              />
            ))}

            {/* Stylized continents */}
            {CONTINENT_PATHS.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="rgba(148, 163, 184, 0.14)"
                stroke="rgba(148, 163, 184, 0.28)"
                strokeWidth="1"
                strokeLinejoin="round"
              />
            ))}

            {/* Glowing golden pins */}
            {mappedPhotos.map((photo) => {
              const { x, y } = projectPoint(photo.coordinates!.lat, photo.coordinates!.lng);
              const isActive = hoveredPhoto?.id === photo.id;
              return (
                <g
                  key={photo.id}
                  transform={`translate(${x}, ${y})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredPhoto(photo)}
                  onMouseLeave={() => setHoveredPhoto(null)}
                  onClick={() => onSelectPhoto(photo)}
                >
                  <circle
                    r={isActive ? 16 : 11}
                    fill="rgba(240, 180, 41, 0.2)"
                    className="transition-all duration-300"
                  />
                  <circle
                    r={isActive ? 6 : 4.5}
                    fill="#f0b429"
                    stroke="#090d16"
                    strokeWidth="1.5"
                    className="transition-all duration-300"
                  />
                </g>
              );
            })}
          </svg>

          {/* Hover preview card */}
          {hoveredPhoto && hoveredPhoto.coordinates && (
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 rounded-xl border border-white/15 bg-stone-950/90 backdrop-blur-md p-3 shadow-2xl flex items-center gap-3">
              <div className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-stone-900">
                <Image
                  src={hoveredPhoto.src}
                  alt={hoveredPhoto.alt}
                  fill
                  sizes="64px"
                  placeholder={hoveredPhoto.blurDataURL ? "blur" : "empty"}
                  blurDataURL={hoveredPhoto.blurDataURL}
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-serif text-white truncate">{hoveredPhoto.title}</p>
                {(hoveredPhoto.location || hoveredPhoto.exif?.location) && (
                  <p className="text-[11px] text-dawn-300 flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {hoveredPhoto.location || hoveredPhoto.exif?.location}
                  </p>
                )}
                <p className="text-[10px] font-mono text-stone-400 mt-1">
                  {hoveredPhoto.coordinates.lat.toFixed(2)}°,{" "}
                  {hoveredPhoto.coordinates.lng.toFixed(2)}° · Click to inspect
                </p>
              </div>
            </div>
          )}

          {/* Subtle empty-pins helper */}
          {mappedPhotos.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="max-w-md text-center rounded-xl border border-white/10 bg-stone-950/80 backdrop-blur-md px-5 py-4">
                <MapPin className="w-5 h-5 text-dawn-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-stone-200">
                  No GPS-tagged frames pinned yet
                </p>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                  GPS coordinates from Google Drive EXIF (or optional{" "}
                  <code className="text-dawn-300">coordinates</code> in{" "}
                  <code className="text-dawn-300">gallery.json</code>) automatically drop glowing
                  pins here.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Unmapped frames filmstrip so every photo remains browsable in Map View */}
      {unmappedPhotos.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3 text-xs uppercase tracking-widest text-stone-400 font-semibold">
            <Camera className="w-3.5 h-3.5 text-dawn-400" />
            <span>Frames Without GPS Coordinates ({unmappedPhotos.length})</span>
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
