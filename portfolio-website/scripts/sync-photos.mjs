#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Local-only Google Drive → src/data/gallery.json sync script.
 *
 * Usage:
 *   npm run sync-photos
 *
 * Reads GOOGLE_DRIVE_API_KEY, GOOGLE_DRIVE_FOLDER_ID, and GEMINI_API_KEY
 * from .env.local (or process.env), fetches all images from your Google Drive
 * folder, preserves any existing curated titles/descriptions/categories in
 * src/data/gallery.json, generates AI captions ONLY for newly added photos,
 * and prunes photos removed from Drive.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";
import { GoogleGenerativeAI } from "@google/generative-ai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ENV_PATH = path.join(ROOT, ".env.local");
const GALLERY_PATH = path.join(ROOT, "src", "data", "gallery.json");
const LEGACY_CAPTIONS_PATH = path.join(ROOT, "src", "data", "drive-captions.json");

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3/files";
const VALID_CATEGORIES = new Set(["nature", "portrait", "street", "architecture", "other"]);
const MODEL_CANDIDATES = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest"];

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function cleanTitleFromFilename(name) {
  const withoutExt = name.replace(/\.[^/.]+$/, "");
  const normalized = withoutExt.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!normalized) return "Untitled";
  return normalized.replace(/\b\w/g, (c) => c.toUpperCase());
}

function isRawCameraFilename(title) {
  if (!title) return true;
  const trimmed = title.trim();
  if (!trimmed || trimmed.toLowerCase() === "untitled") return true;
  return (
    /\b(dsc|dscf|img|pxl|mvimg|dji|gopr)\b/i.test(trimmed) ||
    /^[a-z]{2,5}\d{3,}/i.test(trimmed) ||
    /\b\d{4,}\b/.test(trimmed)
  );
}

function formatShutterSpeed(exposureTime) {
  if (!exposureTime || exposureTime <= 0) return undefined;
  if (exposureTime >= 1) return `${Number(exposureTime.toFixed(1))}s`;
  const denom = Math.round(1 / exposureTime);
  return denom > 0 ? `1/${denom}s` : undefined;
}

function formatDriveDate(raw) {
  if (!raw) return undefined;
  const match = raw.match(/^(\d{4})[:\-](\d{2})[:\-](\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  return undefined;
}

function buildExif(meta) {
  if (!meta) return undefined;
  const camera = [meta.cameraMake, meta.cameraModel].filter(Boolean).join(" ").trim() || undefined;
  const focalLength =
    typeof meta.focalLength === "number" ? `${Math.round(meta.focalLength)}mm` : undefined;
  const aperture =
    typeof meta.aperture === "number" ? `f/${Number(meta.aperture.toFixed(1))}` : undefined;
  const shutterSpeed = formatShutterSpeed(meta.exposureTime);
  const iso = typeof meta.isoSpeed === "number" ? String(meta.isoSpeed) : undefined;

  if (!camera && !focalLength && !aperture && !shutterSpeed && !iso) return undefined;
  return {
    ...(camera && { camera }),
    ...(focalLength && { focalLength }),
    ...(aperture && { aperture }),
    ...(shutterSpeed && { shutterSpeed }),
    ...(iso && { iso }),
  };
}

async function fetchDriveFiles(apiKey, folderId) {
  if (!/^[a-zA-Z0-9_-]+$/.test(folderId)) {
    throw new Error("Invalid GOOGLE_DRIVE_FOLDER_ID format.");
  }
  const files = [];
  let pageToken;

  do {
    const query = `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`;
    const params = new URLSearchParams({
      q: query,
      key: apiKey,
      fields:
        "nextPageToken,files(id,name,description,mimeType,createdTime,imageMediaMetadata(width,height,time,cameraMake,cameraModel,focalLength,aperture,exposureTime,isoSpeed,location(latitude,longitude)))",
      orderBy: "createdTime desc",
      pageSize: "100",
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetch(`${DRIVE_API_BASE}?${params.toString()}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Google Drive API error (${res.status}): ${body.slice(0, 200)}`);
    }

    const data = await res.json();
    if (Array.isArray(data.files)) files.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken);

  return files;
}

async function geocodePlaceName(placeName) {
  if (!placeName) return undefined;
  try {
    // Respect Nominatim usage policy (max 1 req/sec)
    await new Promise((r) => setTimeout(r, 1100));
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(placeName)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "goldenhourlabs-portfolio-sync/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return undefined;
    const rows = await res.json();
    const first = Array.isArray(rows) ? rows[0] : null;
    if (first && first.lat && first.lon) {
      return {
        lat: Number(Number(first.lat).toFixed(4)),
        lng: Number(Number(first.lon).toFixed(4)),
      };
    }
  } catch {
    // Non-fatal: leave unpinned if offline or geocoder unavailable
  }
  return undefined;
}

/** Extract an explicit place name from a Google Drive description such as
 *  "Location: Varanasi, Uttar Pradesh" or a short place-only description. */
function extractLocationHint(driveDesc) {
  if (!driveDesc) return undefined;
  const trimmed = driveDesc.trim();
  const explicit = trimmed.match(/location\s*:\s*([^\n|]+)/i);
  if (explicit) return explicit[1].trim();
  // Short plain place name (e.g. "Kanyakumari, Tamil Nadu") with no sentence punctuation
  if (trimmed.length <= 60 && !/[.!?]/.test(trimmed) && !/stack\s*:/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

/** Extract an explicit stack override from a Google Drive description such as
 *  "Stack: kanyakumari-bridge" or "Stack: none" to opt out of auto-stacking. */
function extractStackHint(driveDesc) {
  if (!driveDesc) return undefined;
  const match = driveDesc.match(/stack\s*:\s*([^\n|]+)/i);
  if (!match) return undefined;
  const slug = match[1]
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || undefined;
}

/** Compute a 64-bit perceptual difference hash (dHash) from an image buffer.
 *  Because dHash compares horizontal grayscale luminance gradients (9x8), it
 *  matches exposure brackets, burst shots, and color vs. B&W edits reliably. */
async function computeDHash(buf) {
  const { data } = await sharp(buf)
    .resize(9, 8, { fit: "fill" })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bits = "";
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left = data[row * 9 + col];
      const right = data[row * 9 + col + 1];
      bits += left > right ? "1" : "0";
    }
  }
  return BigInt(`0b${bits}`).toString(16).padStart(16, "0");
}

function hammingDistanceHex64(a, b) {
  if (!a || !b || a.length !== 16 || b.length !== 16) return 64;
  let xor = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let dist = 0;
  while (xor > 0n) {
    dist += Number(xor & 1n);
    xor >>= 1n;
  }
  return dist;
}

async function extractVisualFingerprints(src) {
  try {
    const thumbUrl = src.replace(/=w\d+$/, "=w320");
    const res = await fetch(thumbUrl);
    if (!res.ok) return {};
    const buf = Buffer.from(await res.arrayBuffer());
    const [tiny, visualHash] = await Promise.all([
      sharp(buf).resize(16, 16, { fit: "inside" }).webp({ quality: 45 }).toBuffer(),
      computeDHash(buf),
    ]);
    return {
      blurDataURL: `data:image/webp;base64,${tiny.toString("base64")}`,
      visualHash,
    };
  } catch {
    return {};
  }
}

/**
 * Automatically groups visually similar photos (bursts, exposure brackets,
 * color/B&W variants) into Google Photos-style stacks using 64-bit dHash
 * Hamming distance. Preserves manual stackIds and honors `stack: none`.
 */
function assignAutomaticStacks(photos, optOutIds) {
  const n = photos.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (let i = 0; i < n; i++) {
    if (optOutIds.has(photos[i].id) || !photos[i].visualHash) continue;
    for (let j = i + 1; j < n; j++) {
      if (optOutIds.has(photos[j].id) || !photos[j].visualHash) continue;
      // Do not merge two different explicit manual stacks
      if (
        photos[i].stackId &&
        photos[j].stackId &&
        photos[i].stackId !== photos[j].stackId &&
        !photos[i].stackId.startsWith("auto-stack-") &&
        !photos[j].stackId.startsWith("auto-stack-")
      ) {
        continue;
      }

      const dist = hammingDistanceHex64(photos[i].visualHash, photos[j].visualHash);
      const sameDayOrPlace =
        (photos[i].createdAt && photos[i].createdAt === photos[j].createdAt) ||
        (photos[i].location && photos[i].location === photos[j].location);
      const threshold = sameDayOrPlace ? 16 : 12;

      if (dist <= threshold) {
        union(i, j);
      }
    }
  }

  const clusters = new Map();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    if (!clusters.has(root)) clusters.set(root, []);
    clusters.get(root).push(i);
  }

  let autoStackCount = 0;
  for (const indices of clusters.values()) {
    if (indices.length < 2) continue;
    // Prefer any existing curated stackId within the cluster
    const existingManual = indices
      .map((idx) => photos[idx].stackId)
      .find((sid) => sid && !sid.startsWith("auto-stack-"));
    const stackId =
      existingManual || `auto-stack-${photos[indices[0]].id.replace(/^gdrive-/, "").slice(0, 8)}`;
    for (const idx of indices) {
      photos[idx].stackId = stackId;
    }
    autoStackCount++;
  }
  return autoStackCount;
}

async function generateCaption(genAI, src) {
  const thumbUrl = src.replace(/=w\d+$/, "=w640");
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

  for (const modelName of MODEL_CANDIDATES) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent([
        { inlineData: { data: base64, mimeType } },
        prompt,
      ]);
      const raw = result.response.text().trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.title && parsed.description) {
        const rawCat =
          typeof parsed.category === "string" ? parsed.category.trim().toLowerCase() : "";
        const category = VALID_CATEGORIES.has(rawCat) ? rawCat : "other";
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

async function main() {
  loadEnvFile(ENV_PATH);

  const driveKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!driveKey || !folderId) {
    console.error(
      "Missing GOOGLE_DRIVE_API_KEY or GOOGLE_DRIVE_FOLDER_ID in .env.local. Aborting."
    );
    process.exit(1);
  }

  // Load existing gallery entries + any legacy captions so curated metadata is never lost
  const existingById = new Map();
  if (fs.existsSync(GALLERY_PATH)) {
    try {
      const current = JSON.parse(fs.readFileSync(GALLERY_PATH, "utf-8"));
      if (Array.isArray(current)) {
        for (const item of current) {
          if (item?.id?.startsWith("gdrive-")) existingById.set(item.id, item);
        }
      }
    } catch {
      // Start fresh if malformed
    }
  }

  const legacyCaptions = new Map();
  if (fs.existsSync(LEGACY_CAPTIONS_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(LEGACY_CAPTIONS_PATH, "utf-8"));
      for (const [k, v] of Object.entries(parsed)) {
        if (v?.title) legacyCaptions.set(k, v);
      }
    } catch {
      // Ignore
    }
  }

  console.log("Fetching photos from Google Drive folder...");
  const driveFiles = await fetchDriveFiles(driveKey, folderId);
  console.log(`Found ${driveFiles.length} image(s) in Google Drive.`);

  const genAI = geminiKey ? new GoogleGenerativeAI(geminiKey) : null;
  const synced = [];
  const stackOptOutIds = new Set();
  let addedCount = 0;
  let keptCount = 0;
  let captionedCount = 0;

  for (let i = 0; i < driveFiles.length; i++) {
    const file = driveFiles[i];
    const id = `gdrive-${file.id}`;
    const src = `https://lh3.googleusercontent.com/d/${file.id}=w1600`;
    const meta = file.imageMediaMetadata;
    const width = meta?.width && meta.width > 0 ? meta.width : 1600;
    const height = meta?.height && meta.height > 0 ? meta.height : 1200;
    const exif = buildExif(meta);
    const createdAt = formatDriveDate(meta?.time) || formatDriveDate(file.createdTime);

    const existing = existingById.get(id);
    const legacy = legacyCaptions.get(id);

    let title = existing?.title || legacy?.title || cleanTitleFromFilename(file.name);
    let description = existing?.description || legacy?.description || file.description?.trim() || "";
    let alt = existing?.alt || legacy?.alt || `${title} — photography by Akash`;
    let category = existing?.category || legacy?.category || "nature";
    const featured = existing?.featured ?? i < 8;
    const location = existing?.location || extractLocationHint(file.description);
    const driveLoc = meta?.location;
    let coordinates =
      existing?.coordinates ||
      (typeof driveLoc?.latitude === "number" &&
      typeof driveLoc?.longitude === "number" &&
      (driveLoc.latitude !== 0 || driveLoc.longitude !== 0)
        ? {
            lat: Number(driveLoc.latitude.toFixed(4)),
            lng: Number(driveLoc.longitude.toFixed(4)),
          }
        : undefined);
    if (!coordinates && location) {
      console.log(`  Geocoding "${location}" for ${file.name}...`);
      coordinates = await geocodePlaceName(location);
    }
    const mergedExif =
      exif || location ? { ...(exif || {}), ...(location ? { location } : {}) } : undefined;
    const needsFingerprints = !existing?.blurDataURL || !existing?.visualHash;
    const fingerprints = needsFingerprints ? await extractVisualFingerprints(src) : {};
    const blurDataURL = existing?.blurDataURL || fingerprints.blurDataURL;
    const visualHash = existing?.visualHash || fingerprints.visualHash;

    const stackHint = extractStackHint(file.description);
    if (stackHint === "none") {
      stackOptOutIds.add(id);
    }
    const stackId =
      stackHint && stackHint !== "none"
        ? stackHint
        : stackHint === "none"
          ? undefined
          : existing?.stackId;

    if (existing) {
      keptCount++;
    } else {
      addedCount++;
    }

    // Generate AI caption ONLY for photos that don't yet have curated metadata
    if (genAI && !description && isRawCameraFilename(title)) {
      console.log(`  Generating AI caption for ${file.name}...`);
      const caption = await generateCaption(genAI, src);
      if (caption) {
        title = caption.title;
        description = caption.description;
        alt = caption.alt;
        category = caption.category;
        captionedCount++;
      }
    }

    synced.push({
      id,
      src,
      alt,
      title,
      ...(description && { description }),
      category,
      width,
      height,
      featured,
      ...(blurDataURL && { blurDataURL }),
      ...(visualHash && { visualHash }),
      ...(stackId && { stackId }),
      ...(location && { location }),
      ...(coordinates && { coordinates }),
      ...(createdAt && { createdAt }),
      ...(mergedExif && { exif: mergedExif }),
    });
  }

  const stackCount = assignAutomaticStacks(synced, stackOptOutIds);

  const removedCount = [...existingById.keys()].filter(
    (id) => !synced.some((item) => item.id === id)
  ).length;

  const tmpPath = `${GALLERY_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(synced, null, 2) + "\n", "utf-8");
  fs.renameSync(tmpPath, GALLERY_PATH);

  console.log("\nSync complete -> src/data/gallery.json");
  console.log(
    `  Total: ${synced.length} | Kept: ${keptCount} | Added: ${addedCount} | AI-captioned: ${captionedCount} | Stacks: ${stackCount} | Removed: ${removedCount}`
  );
  for (const photo of synced) {
    console.log(`  - [${photo.category}] ${photo.title}${photo.exif?.camera ? ` (${photo.exif.camera})` : ""}`);
  }
}

main().catch((err) => {
  console.error("sync-photos failed:", err.message || err);
  process.exit(1);
});
