"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionValue,
  animate,
} from "motion/react";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";
import {
  Camera,
  MapPin,
  Calendar,
  Aperture,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowRight,
  ImageOff,
  Layers,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { GalleryImage } from "@/types";
import { galleryImages } from "@/data/portfolio";
import { groupPhotosIntoStacks, getStackForPhoto } from "@/lib/photoStacks";
import { glowBloomReveal } from "@/lib/revealVariants";
import { ChapterMarker } from "@/components/ui/ChapterMarker";
import { useFocusTrap } from "@/hooks/useFocusTrap";
/* ──────────────────────────────────────────────────────────
   PhotographySection – "Chapter 6: Golden Hour"
   A highly elegant, premium photography portfolio.
   Uses an art-gallery matte frame aesthetic with gentle transitions
   and a comprehensive EXIF camera metadata lightbox.
   No 3D tilt or card-clones - completely unique look and feel.
   ────────────────────────────────────────────────────────── */

export const PhotographySection = () => {
  const photos = galleryImages;
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryImage | null>(null);
  const [photoIndex, setPhotoIndex] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const [retryCounts, setRetryCounts] = useState<Record<string, number>>({});
  const markImageFailed = (id: string) => {
    const attempts = retryCounts[id] ?? 0;
    if (attempts < 1) {
      setTimeout(() => {
        setRetryCounts((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
      }, 800);
      return;
    }
    setFailedImages((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  };
  const retryImage = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setFailedImages((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setRetryCounts((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };
  const markImageLoaded = (id: string) =>
    setLoadedImages((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));

  const carouselContainerRef = useRef<HTMLDivElement>(null);
  const carouselTrackRef = useRef<HTMLDivElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const [dragConstraintsLeft, setDragConstraintsLeft] = useState(0);
  const carouselX = useMotionValue(0);

  const slideCarousel = (direction: -1 | 1) => {
    const step = 360;
    const target = Math.max(dragConstraintsLeft, Math.min(0, carouselX.get() - direction * step));
    animate(carouselX, target, { type: "spring", stiffness: 260, damping: 30 });
  };

  useFocusTrap(Boolean(selectedPhoto), lightboxRef);

  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useSafeReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const glowNearY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-30, 30]
  );
  const glowFarY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [-15, 15]);

  // Memoized — only recomputes when photos or the active category filter changes
  const filteredPhotos = useMemo(
    () =>
      photos.filter((photo) => {
        if (activeCategory === "all") return true;
        return photo.category.toLowerCase() === activeCategory.toLowerCase();
      }),
    [photos, activeCategory]
  );

  const homepagePhotos = useMemo(() => {
    const featured = filteredPhotos.filter((p) => p.featured);
    return featured.length > 0 ? featured.slice(0, 6) : filteredPhotos.slice(0, 6);
  }, [filteredPhotos]);

  const homepageStacks = useMemo(() => groupPhotosIntoStacks(homepagePhotos), [homepagePhotos]);
  const [stackSlideById, setStackSlideById] = useState<Record<string, number>>({});

  const stepHomepageStack = (
    stackId: string,
    total: number,
    delta: number,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setStackSlideById((prev) => {
      const current = prev[stackId] ?? 0;
      return { ...prev, [stackId]: (current + delta + total) % total };
    });
  };

  // Supported categories matching the upload form
  const categories = [
    { id: "all", label: "All" },
    { id: "nature", label: "Nature" },
    { id: "portrait", label: "Portrait" },
    { id: "street", label: "Street" },
    { id: "architecture", label: "Architecture" },
    { id: "other", label: "Other" },
  ];

  // Open lightbox at specific index
  const openLightbox = (photo: GalleryImage) => {
    const idx = homepagePhotos.findIndex((p) => p.id === photo.id);
    setPhotoIndex(idx === -1 ? 0 : idx);
    setSelectedPhoto(photo);
  };

  // Navigate lightbox
  const nextPhoto = useCallback(() => {
    if (homepagePhotos.length === 0) return;
    const nextIdx = (photoIndex + 1) % homepagePhotos.length;
    setPhotoIndex(nextIdx);
    setSelectedPhoto(homepagePhotos[nextIdx]);
  }, [photoIndex, homepagePhotos]);

  const prevPhoto = useCallback(() => {
    if (homepagePhotos.length === 0) return;
    const prevIdx = (photoIndex - 1 + homepagePhotos.length) % homepagePhotos.length;
    setPhotoIndex(prevIdx);
    setSelectedPhoto(homepagePhotos[prevIdx]);
  }, [photoIndex, homepagePhotos]);

  // Keyboard navigation + body scroll lock when lightbox is open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedPhoto) return;
      if (e.key === "ArrowRight") nextPhoto();
      if (e.key === "ArrowLeft") prevPhoto();
      if (e.key === "Escape") setSelectedPhoto(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPhoto, nextPhoto, prevPhoto]);

  // Lock body scroll while lightbox is open
  useEffect(() => {
    if (selectedPhoto) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedPhoto]);

  // Update drag constraints
  useEffect(() => {
    const updateConstraints = () => {
      if (carouselTrackRef.current && carouselContainerRef.current) {
        const trackWidth = carouselTrackRef.current.scrollWidth;
        const containerWidth = carouselContainerRef.current.offsetWidth;
        const maxScroll = trackWidth - containerWidth;
        setDragConstraintsLeft(maxScroll > 0 ? -maxScroll : 0);
      }
    };

    updateConstraints();
    carouselX.set(0);
    const timer = setTimeout(updateConstraints, 1000);
    window.addEventListener("resize", updateConstraints);
    return () => {
      window.removeEventListener("resize", updateConstraints);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homepagePhotos]);

  return (
    <section
      id="photography"
      ref={sectionRef}
      className="relative py-24 md:py-32 overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, rgba(252, 232, 230, 0.2) 0%, rgba(253, 237, 183, 0.25) 15%, rgba(251, 223, 133, 0.2) 50%, rgba(253, 237, 183, 0.25) 85%, rgba(252, 232, 230, 0.2) 100%)",
      }}
    >
      {/* Golden hour glowing atmosphere — depth-parallax drift */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(240,180,41,0.18),transparent_60%)]"
          style={{ y: glowNearY }}
        />
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_70%,rgba(251,223,133,0.12),transparent_50%)]"
          style={{ y: glowFarY }}
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12">
        {/* Section header — a warm glow blooms in, matching golden hour light */}
        <motion.div
          className="relative text-center mb-16"
          variants={glowBloomReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          <div
            aria-hidden
            className="absolute inset-x-0 -top-10 h-40 pointer-events-none z-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(240,180,41,0.25),transparent_65%)]"
          />
          <ChapterMarker color="#fbdf85" className="relative z-10" />
          <p className="relative z-10 text-dawn-200/90 text-sm font-semibold tracking-[0.3em] uppercase mb-3 drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
            Chapter Six
          </p>
          <h2 className="relative z-10 text-4xl md:text-5xl font-bold text-white mb-4 font-sans drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
            Golden <span className="text-dawn-300">Hour</span>
          </h2>
          <p className="relative z-10 text-dawn-50/85 max-w-lg mx-auto text-sm leading-relaxed drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
            Moments captured in transit. Stored with camera exposure profiles (EXIF) to preserve the
            exact light and setting of each memory.
          </p>
        </motion.div>

        {/* Categories tag navigation + Desktop Carousel Controls */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-10">
          <div className="inline-flex flex-wrap justify-center p-1.5 rounded-2xl bg-night-950/55 backdrop-blur-md border border-white/15 shadow-lg">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-4 sm:px-5 py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "bg-dawn-400 text-stone-950 shadow-md"
                      : "text-white/75 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {dragConstraintsLeft < 0 && (
            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => slideCarousel(-1)}
                aria-label="Scroll gallery left"
                className="w-10 h-10 rounded-full bg-night-950/60 hover:bg-night-950/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center shadow-md transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => slideCarousel(1)}
                aria-label="Scroll gallery right"
                className="w-10 h-10 rounded-full bg-night-950/60 hover:bg-night-950/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center shadow-md transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Art Gallery Photography Carousel */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        >
          <div ref={carouselContainerRef} className="relative w-full overflow-hidden py-4">
            <motion.div
              ref={carouselTrackRef}
              style={{ x: carouselX }}
              drag="x"
              dragConstraints={{ left: dragConstraintsLeft, right: 0 }}
              dragElastic={0.25}
              dragTransition={{ power: 0.3, timeConstant: 250 }}
              onDragStart={() => setIsDragging(true)}
              onDragEnd={() => setTimeout(() => setIsDragging(false), 50)}
              className="flex gap-8 cursor-grab active:cursor-grabbing w-max pl-4 pr-20"
            >
              {homepageStacks.map((stack) => {
                const activeSlide = Math.min(stackSlideById[stack.id] ?? 0, stack.items.length - 1);
                const photo = stack.items[activeSlide] ?? stack.cover;

                return (
                  <div key={stack.id} className="group relative select-none shrink-0 text-left">
                    {stack.isStack && (
                      <div
                        aria-hidden
                        className="pointer-events-none absolute -top-2 inset-x-3 bottom-2 rounded-xl bg-white/85 border border-stone-200/80 shadow-md"
                      />
                    )}
                    <div className="relative bg-white p-4 pb-6 rounded-xl shadow-xl shadow-stone-900/5 border border-stone-100 hover:shadow-2xl hover:shadow-stone-900/10 transition-all duration-500">
                      {/* pulse-shimmer bg shows until the Next.js Image renders on top */}
                      <div
                        className="relative rounded-lg overflow-hidden pulse-shimmer h-[180px] sm:h-[240px] md:h-[280px]"
                        style={{
                          aspectRatio:
                            photo.width && photo.height ? `${photo.width}/${photo.height}` : "3/2",
                        }}
                      >
                        <button
                          type="button"
                          className="absolute inset-0 w-full h-full cursor-pointer text-left"
                          onClick={() => {
                            if (isDragging) return;
                            if (failedImages.has(photo.id)) {
                              retryImage(photo.id);
                            } else {
                              openLightbox(photo);
                            }
                          }}
                        >
                          {failedImages.has(photo.id) ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-stone-100 text-stone-500">
                              <ImageOff className="w-6 h-6" />
                              <span className="text-[10px] uppercase tracking-wider font-semibold">
                                Image unavailable
                              </span>
                              <span className="mt-1 px-2.5 py-1 rounded-full bg-stone-800 text-white text-[10px] font-semibold uppercase tracking-wider">
                                Click to retry
                              </span>
                            </div>
                          ) : (
                            <Image
                              key={`${photo.id}-${retryCounts[photo.id] ?? 0}`}
                              src={photo.src}
                              alt={photo.alt}
                              fill
                              sizes="(max-width: 640px) 180px, (max-width: 1024px) 240px, 280px"
                              quality={90}
                              placeholder={photo.blurDataURL ? "blur" : "empty"}
                              blurDataURL={photo.blurDataURL}
                              onLoad={() => markImageLoaded(photo.id)}
                              onError={() => markImageFailed(photo.id)}
                              className={`object-cover transition-all duration-700 ease-out group-hover:scale-105 pointer-events-none ${
                                loadedImages.has(photo.id) || photo.blurDataURL
                                  ? "opacity-100"
                                  : "opacity-0"
                              }`}
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end justify-between p-4">
                            {photo.exif?.location && (
                              <span className="text-white text-[10px] font-bold tracking-wider uppercase flex items-center gap-1.5 drop-shadow-sm">
                                <MapPin className="w-3.5 h-3.5 text-dawn-400" />
                                {photo.exif.location}
                              </span>
                            )}
                            <span className="p-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white hover:text-stone-900 transition-all duration-300 shadow">
                              <Maximize2 className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </button>

                        {stack.isStack && (
                          <>
                            <div
                              className="pointer-events-none absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-stone-950/75 px-2.5 py-1 text-[10px] font-mono font-semibold text-white backdrop-blur-md border border-white/15"
                              aria-label={`Photo stack: ${activeSlide + 1} of ${stack.items.length}`}
                            >
                              <Layers className="w-3 h-3 text-dawn-400" />
                              <span>
                                {activeSlide + 1}/{stack.items.length}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) =>
                                stepHomepageStack(stack.id, stack.items.length, -1, e)
                              }
                              aria-label="Previous photo in stack"
                              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-stone-950/75 text-white border border-white/15 backdrop-blur-md opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:bg-dawn-400 hover:text-stone-950 transition-all cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => stepHomepageStack(stack.id, stack.items.length, 1, e)}
                              aria-label="Next photo in stack"
                              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-stone-950/75 text-white border border-white/15 backdrop-blur-md opacity-90 md:opacity-0 md:group-hover:opacity-100 hover:bg-dawn-400 hover:text-stone-950 transition-all cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isDragging) openLightbox(photo);
                        }}
                        className="mt-4 px-1 text-center w-full max-w-full cursor-pointer block"
                      >
                        <h3 className="text-stone-800 font-semibold tracking-wide text-sm font-sans truncate">
                          {photo.title || "Untitled"}
                        </h3>
                        {photo.exif?.camera && (
                          <p className="text-stone-400/80 text-[10px] tracking-widest uppercase mt-1 truncate">
                            {photo.exif.camera}
                          </p>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </motion.div>

        {/* Full Gallery & 3D Story Map CTAs — always visible */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 mt-12">
          <Link
            href="/photography"
            className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-night-950/75 hover:bg-night-950/95 backdrop-blur-md text-white border border-white/20 hover:border-dawn-400/60 text-xs font-bold uppercase tracking-widest transition-all duration-300 shadow-lg"
          >
            <Camera className="w-4 h-4 text-dawn-400" />
            Explore Full Gallery
            <ArrowRight className="w-4 h-4 text-dawn-400 group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
          <Link
            href="/photography?view=map"
            className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-dawn-400 hover:bg-dawn-300 text-stone-950 text-xs font-bold uppercase tracking-widest transition-all duration-300 shadow-lg shadow-dawn-900/20"
          >
            <MapPin className="w-4 h-4" />
            3D Story Map
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
        </div>
      </div>

      {/* ─── Immersive Fullscreen EXIF Lightbox Modal ─── */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            ref={lightboxRef}
            tabIndex={-1}
            className="fixed inset-0 z-[200] overflow-y-auto bg-stone-950/95 backdrop-blur-xl focus:outline-none"
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedPhoto.title || "Photo"} — full view`}
          >
            {/* Click backdrop to close */}
            <div className="fixed inset-0 cursor-default" onClick={() => setSelectedPhoto(null)} />

            {/* Centering wrapper — sits above backdrop, centers content */}
            <div className="relative z-10 min-h-full flex items-center justify-center p-4 md:p-8">
              {/* Main Lightbox Canvas */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="relative w-full max-w-6xl flex flex-col lg:flex-row rounded-2xl overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* ── Image pane ── */}
                <div className="relative bg-stone-950 flex items-center justify-center lg:flex-1 min-h-[220px]">
                  {/* Blurred bg fill — hides any remaining empty strips */}
                  <div
                    className="absolute inset-0 scale-110 blur-2xl opacity-40 pointer-events-none"
                    style={{
                      backgroundImage: `url(${
                        selectedPhoto.blurDataURL ||
                        `/_next/image?url=${encodeURIComponent(selectedPhoto.src)}&w=640&q=75`
                      })`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  />
                  {failedImages.has(selectedPhoto.id) ? (
                    <div className="relative z-10 flex flex-col items-center justify-center gap-3 text-stone-400 py-24">
                      <ImageOff className="w-10 h-10" />
                      <span className="text-xs uppercase tracking-wider font-semibold">
                        Image unavailable
                      </span>
                      <button
                        type="button"
                        onClick={(e) => retryImage(selectedPhoto.id, e)}
                        className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold uppercase tracking-wider transition cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  ) : (
                    <Image
                      key={`lb-${selectedPhoto.id}-${retryCounts[selectedPhoto.id] ?? 0}`}
                      src={selectedPhoto.src}
                      alt={selectedPhoto.alt}
                      width={selectedPhoto.width || 1600}
                      height={selectedPhoto.height || 1200}
                      sizes="(max-width: 1024px) 100vw, 70vw"
                      quality={90}
                      placeholder={selectedPhoto.blurDataURL ? "blur" : "empty"}
                      blurDataURL={selectedPhoto.blurDataURL}
                      onError={() => markImageFailed(selectedPhoto.id)}
                      className="relative z-10 block max-w-full w-auto h-auto object-contain select-none"
                      style={{ maxHeight: "min(90vh, 70vw)" }}
                      draggable={false}
                    />
                  )}

                  {/* Stack Picker Tray in Homepage Lightbox */}
                  {(() => {
                    const stackItems = getStackForPhoto(homepagePhotos, selectedPhoto);
                    if (stackItems.length <= 1) return null;
                    const stackPos = Math.max(
                      0,
                      stackItems.findIndex((item) => item.id === selectedPhoto.id)
                    );
                    return (
                      <div
                        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 rounded-2xl bg-stone-950/85 border border-white/15 px-3 py-2 backdrop-blur-md shadow-2xl"
                        aria-label="Photo stack selector"
                      >
                        <span className="hidden sm:inline-flex items-center gap-1.5 pr-1 text-[10px] font-mono uppercase tracking-wider text-stone-300">
                          <Layers className="w-3.5 h-3.5 text-dawn-400" />
                          {stackPos + 1}/{stackItems.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {stackItems.map((item, idx) => {
                            const isCurrent = item.id === selectedPhoto.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => openLightbox(item)}
                                aria-label={`Select stack photo ${idx + 1}: ${item.title || "Untitled"}`}
                                aria-current={isCurrent ? "true" : undefined}
                                className={`relative h-9 w-12 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                                  isCurrent
                                    ? "border-dawn-400 scale-105 shadow-md"
                                    : "border-white/15 opacity-60 hover:opacity-100"
                                }`}
                              >
                                <Image
                                  src={item.src}
                                  alt={item.title || item.alt}
                                  fill
                                  sizes="48px"
                                  className="object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Photo counter pill */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-stone-950/70 backdrop-blur-sm border border-white/10 text-[10px] font-bold text-stone-400 tabular-nums">
                    {photoIndex + 1} / {homepagePhotos.length}
                  </div>
                </div>

                {/* ── Info panel ── */}
                <div
                  className="lg:w-72 xl:w-80 shrink-0 flex flex-col bg-stone-950/95 backdrop-blur-xl border-t lg:border-t-0 lg:border-l border-white/[0.08] overflow-y-auto"
                  data-lenis-prevent
                  style={{ maxHeight: "90vh" }}
                >
                  {/* Close button inside panel */}
                  <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-white/5">
                    <span className="text-[9px] uppercase tracking-[0.3em] text-dawn-500 font-bold">
                      Exhibition
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(null)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-stone-400 hover:text-white transition cursor-pointer"
                      aria-label="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 px-6 py-5 space-y-5">
                    {/* Title & description */}
                    <div>
                      <h3 className="text-xl font-bold text-white leading-snug">
                        {selectedPhoto.title || "Untitled"}
                      </h3>
                      {selectedPhoto.description && (
                        <p className="text-stone-400 text-sm mt-2.5 leading-relaxed">
                          {selectedPhoto.description}
                        </p>
                      )}
                    </div>

                    {/* Location + date + frame details */}
                    <div className="flex flex-col gap-2.5 pt-2 border-t border-white/10">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-stone-400 uppercase tracking-wider text-[10px] font-semibold">
                          Collection
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-dawn-500/15 border border-dawn-400/25 text-dawn-300 text-[10px] font-bold uppercase tracking-wider">
                          {selectedPhoto.category}
                        </span>
                      </div>
                      {selectedPhoto.width > 0 && selectedPhoto.height > 0 && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-stone-400 uppercase tracking-wider text-[10px] font-semibold">
                            Dimensions
                          </span>
                          <span className="text-stone-300 font-mono text-[11px]">
                            {selectedPhoto.width} × {selectedPhoto.height}
                          </span>
                        </div>
                      )}
                      {selectedPhoto.exif?.location && (
                        <div className="flex items-center gap-2 text-xs text-stone-300">
                          <MapPin className="w-3.5 h-3.5 text-dawn-400 shrink-0" />
                          <span>{selectedPhoto.exif.location}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-xs text-stone-400">
                        <Calendar className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                        <span>{selectedPhoto.createdAt}</span>
                      </div>
                    </div>

                    {/* EXIF — only shown if any camera/exposure data present */}
                    {selectedPhoto.exif &&
                      Boolean(
                        selectedPhoto.exif.camera ||
                        selectedPhoto.exif.lens ||
                        selectedPhoto.exif.focalLength ||
                        selectedPhoto.exif.aperture ||
                        selectedPhoto.exif.shutterSpeed ||
                        selectedPhoto.exif.iso
                      ) && (
                        <>
                          <div className="border-t border-white/5 pt-5">
                            <p className="text-[9px] uppercase tracking-[0.25em] text-stone-600 font-bold mb-3">
                              Camera &amp; Exposure
                            </p>
                            <div className="space-y-2.5">
                              {selectedPhoto.exif.camera && (
                                <div className="flex items-center gap-3">
                                  <Camera className="w-3.5 h-3.5 text-dawn-500 shrink-0" />
                                  <div>
                                    <p className="text-[9px] text-stone-600 uppercase tracking-wider">
                                      Body
                                    </p>
                                    <p className="text-xs text-white font-medium">
                                      {selectedPhoto.exif.camera}
                                    </p>
                                  </div>
                                </div>
                              )}
                              {selectedPhoto.exif.lens && (
                                <div className="flex items-center gap-3">
                                  <Aperture className="w-3.5 h-3.5 text-dawn-500 shrink-0" />
                                  <div>
                                    <p className="text-[9px] text-stone-600 uppercase tracking-wider">
                                      Lens
                                    </p>
                                    <p className="text-xs text-white font-medium">
                                      {selectedPhoto.exif.lens}
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Exposure grid */}
                            {(selectedPhoto.exif.focalLength ||
                              selectedPhoto.exif.aperture ||
                              selectedPhoto.exif.shutterSpeed ||
                              selectedPhoto.exif.iso) && (
                              <div className="grid grid-cols-2 gap-2 mt-3">
                                {[
                                  { label: "Focal", value: selectedPhoto.exif.focalLength },
                                  { label: "Aperture", value: selectedPhoto.exif.aperture },
                                  { label: "Shutter", value: selectedPhoto.exif.shutterSpeed },
                                  { label: "ISO", value: selectedPhoto.exif.iso },
                                ]
                                  .filter((x) => x.value)
                                  .map((x) => (
                                    <div
                                      key={x.label}
                                      className="bg-white/4 rounded-lg px-3 py-2.5 border border-white/5"
                                    >
                                      <p className="text-[9px] text-stone-600 uppercase tracking-wider mb-0.5">
                                        {x.label}
                                      </p>
                                      <p className="text-xs text-white font-bold font-mono">
                                        {x.value}
                                      </p>
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                  </div>

                  {/* Navigation footer */}
                  <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={prevPhoto}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-stone-300 hover:text-white text-xs font-semibold transition cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Prev
                    </button>
                    <button
                      type="button"
                      onClick={nextPhoto}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-stone-300 hover:text-white text-xs font-semibold transition cursor-pointer"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
            {/* end centering wrapper */}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
