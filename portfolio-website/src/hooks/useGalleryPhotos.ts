"use client";

import { useEffect, useState } from "react";
import { galleryImages } from "@/data/portfolio";
import type { GalleryImage } from "@/types";

interface PhotosApiResponse {
  photos?: GalleryImage[];
  source?: "google-drive" | "local";
}

/** Hydrates the gallery from /api/photos (Google Drive when configured) while
 *  falling back seamlessly to the bundled local galleryImages with zero flicker. */
export function useGalleryPhotos(): GalleryImage[] {
  const [photos, setPhotos] = useState<GalleryImage[]>(galleryImages);

  useEffect(() => {
    if (typeof fetch !== "function") return;
    let cancelled = false;

    fetch("/api/photos")
      .then((res) => (res.ok ? (res.json() as Promise<PhotosApiResponse>) : null))
      .then((data) => {
        if (
          !cancelled &&
          data?.source === "google-drive" &&
          Array.isArray(data.photos) &&
          data.photos.length > 0
        ) {
          setPhotos(data.photos);
        }
      })
      .catch(() => {
        // Keep local fallback silently on transient network error
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return photos;
}
