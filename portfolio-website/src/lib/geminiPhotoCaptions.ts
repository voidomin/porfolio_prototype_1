import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";
import seedCaptions from "@/data/drive-captions.json";
import type { GalleryCategory, GalleryImage } from "@/types";

const VALID_CATEGORIES = new Set<GalleryCategory>([
  "nature",
  "portrait",
  "street",
  "architecture",
  "other",
]);

interface CachedCaption {
  title: string;
  description: string;
  alt: string;
  category?: GalleryCategory;
}

const CACHE_FILE = path.join(process.cwd(), "src", "data", ".drive-captions-cache.json");
const memoryCache = new Map<string, CachedCaption>();
let diskLoaded = false;

function loadDiskCache() {
  if (diskLoaded) return;
  diskLoaded = true;
  // Seed from the bundled JSON cache first so serverless deployments (Vercel)
  // serve already-curated captions immediately with zero cold-start latency.
  for (const [k, v] of Object.entries(seedCaptions as Record<string, CachedCaption>)) {
    if (v?.title) memoryCache.set(k, v);
  }
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8")) as Record<
        string,
        CachedCaption
      >;
      for (const [k, v] of Object.entries(parsed)) {
        if (v?.title) memoryCache.set(k, v);
      }
    }
  } catch {
    // Ignore cache read failures (e.g., fresh environment)
  }
}

function saveDiskCache() {
  try {
    const obj: Record<string, CachedCaption> = {};
    memoryCache.forEach((v, k) => {
      obj[k] = v;
    });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(obj, null, 2), "utf-8");
  } catch {
    // Serverless read-only FS (e.g., Vercel) — memoryCache + HTTP s-maxage still handle caching
  }
}

export function isRawCameraFilename(title?: string): boolean {
  if (!title) return true;
  const trimmed = title.trim();
  if (!trimmed || trimmed.toLowerCase() === "untitled") return true;
  return (
    /\b(dsc|dscf|img|pxl|mvimg|dji|gopr)\b/i.test(trimmed) ||
    /^[a-z]{2,5}\d{3,}/i.test(trimmed) ||
    /\b\d{4,}\b/.test(trimmed)
  );
}

async function generateCaptionForPhoto(
  genAI: GoogleGenerativeAI,
  photo: GalleryImage
): Promise<CachedCaption | null> {
  // Fetch a lightweight 640px thumbnail for fast, low-token Vision captioning
  const thumbUrl = photo.src.replace(/=w\d+$/, "=w640");
  const imgRes = await fetch(thumbUrl);
  if (!imgRes.ok) return null;

  const contentType = imgRes.headers.get("content-type") || "image/jpeg";
  const mimeType = contentType.split(";")[0].trim();
  const base64 = Buffer.from(await imgRes.arrayBuffer()).toString("base64");

  const prompt = `You are curating a calm, nature-inspired fine-art photography portfolio. Study this image and return ONLY valid JSON with:
- "title": evocative 2-4 word exhibition title in Title Case (no quotes, no numbers)
- "alt": concise literal accessibility alt-text sentence describing what is visible
- "description": atmospheric one-sentence editorial gallery caption (12-24 words)
- "category": exactly ONE of "nature", "portrait", "street", "architecture", or "other"

Format:
{"title":"...","alt":"...","description":"...","category":"nature"}`;

  const modelCandidates = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];
  for (const modelName of modelCandidates) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent([
        { inlineData: { data: base64, mimeType } },
        prompt,
      ]);
      const raw = result.response.text().trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const parsed = JSON.parse(jsonMatch[0]) as Partial<CachedCaption>;
      if (parsed.title && parsed.description) {
        const rawCat =
          typeof parsed.category === "string" ? parsed.category.trim().toLowerCase() : "";
        const category = VALID_CATEGORIES.has(rawCat as GalleryCategory)
          ? (rawCat as GalleryCategory)
          : "other";
        return {
          title: parsed.title.trim(),
          description: parsed.description.trim(),
          alt: (parsed.alt || parsed.description).trim(),
          category,
        };
      }
    } catch {
      // Try next fallback model
    }
  }

  return null;
}

/** Enriches Google Drive photos that have raw camera filenames (e.g. DSC 7369,
 *  MAC04250C) using Gemini Vision, caching each generated caption permanently
 *  by photo ID so credits are only spent once per image. */
export async function enrichDrivePhotosWithGemini(photos: GalleryImage[]): Promise<GalleryImage[]> {
  if (process.env.NODE_ENV === "test") return photos;

  loadDiskCache();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const needsCaption = apiKey
    ? photos.filter((p) => {
        const existing = memoryCache.get(p.id);
        if (existing && existing.category) return false;
        return !p.description && isRawCameraFilename(p.title);
      })
    : [];

  if (apiKey && needsCaption.length > 0) {
    const genAI = new GoogleGenerativeAI(apiKey);
    // Cap per-request batch to 6 photos to keep response latency snappy
    const batch = needsCaption.slice(0, 6);
    const results = await Promise.allSettled(
      batch.map(async (photo) => {
        const caption = await generateCaptionForPhoto(genAI, photo);
        if (caption) {
          memoryCache.set(photo.id, caption);
        }
      })
    );

    if (results.some((r) => r.status === "fulfilled")) {
      saveDiskCache();
    }
  }

  return photos.map((photo) => {
    if (photo.description && !isRawCameraFilename(photo.title)) return photo;
    const cached = memoryCache.get(photo.id);
    if (!cached) return photo;
    return {
      ...photo,
      title: isRawCameraFilename(photo.title) ? cached.title : photo.title,
      description: photo.description || cached.description,
      alt: cached.alt || photo.alt,
      category: photo.category === "nature" && cached.category ? cached.category : photo.category,
    };
  });
}
