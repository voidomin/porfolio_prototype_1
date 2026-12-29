import type { GalleryImage } from "@/types";

export interface PhotoStack {
  /** Stack identifier (either explicit `stackId` or the single photo's `id`). */
  id: string;
  /** Primary visible cover frame (first photo in the stack). */
  cover: GalleryImage;
  /** All frames belonging to this stack (length 1 for standalone photos). */
  items: GalleryImage[];
  /** True when two or more similar photos are grouped together. */
  isStack: boolean;
}

/**
 * Groups photos that share a `stackId` into single Google Photos-style stacks
 * while preserving the original display order of the first photo in each group.
 */
export function groupPhotosIntoStacks(photos: GalleryImage[]): PhotoStack[] {
  const stacks: PhotoStack[] = [];
  const stackIndexById = new Map<string, number>();

  for (const photo of photos) {
    const key = photo.stackId?.trim();
    if (key) {
      const existingIdx = stackIndexById.get(key);
      if (existingIdx !== undefined) {
        const existing = stacks[existingIdx];
        existing.items.push(photo);
        existing.isStack = existing.items.length > 1;
        continue;
      }
      stackIndexById.set(key, stacks.length);
      stacks.push({
        id: key,
        cover: photo,
        items: [photo],
        isStack: false,
      });
    } else {
      stacks.push({
        id: photo.id,
        cover: photo,
        items: [photo],
        isStack: false,
      });
    }
  }

  return stacks;
}

/**
 * Returns all frames in the same stack as `photo` (or `[photo]` if unstacked).
 */
export function getStackForPhoto(
  photos: GalleryImage[],
  photo: GalleryImage | null
): GalleryImage[] {
  if (!photo) return [];
  const key = photo.stackId?.trim();
  if (!key) return [photo];
  const siblings = photos.filter((p) => p.stackId?.trim() === key);
  return siblings.length > 1 ? siblings : [photo];
}
