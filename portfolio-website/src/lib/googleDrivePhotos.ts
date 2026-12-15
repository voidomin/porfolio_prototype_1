import type { GalleryCategory, GalleryImage } from "@/types";

const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3/files";
const VALID_CATEGORIES = new Set<GalleryCategory>([
  "nature",
  "portrait",
  "street",
  "architecture",
  "other",
]);

interface DriveImageMetadata {
  width?: number;
  height?: number;
  cameraMake?: string;
  cameraModel?: string;
  focalLength?: number;
  aperture?: number;
  exposureTime?: number;
  isoSpeed?: number;
  time?: string;
}

interface DriveFileItem {
  id: string;
  name: string;
  description?: string;
  mimeType: string;
  createdTime?: string;
  imageMediaMetadata?: DriveImageMetadata;
}

interface DriveListResponse {
  files?: DriveFileItem[];
}

export function formatTitleFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, "");
  const cleaned = withoutExt
    .replace(/\[featured\]|#featured/gi, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "Untitled";

  return cleaned
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatShutterSpeed(exposureTime?: number): string | undefined {
  if (!exposureTime || exposureTime <= 0) return undefined;
  if (exposureTime >= 1) {
    return `${Number(exposureTime.toFixed(1))}s`;
  }
  const denom = Math.round(1 / exposureTime);
  return `1/${denom}s`;
}

function normalizeCategory(folderName?: string): GalleryCategory {
  if (!folderName) return "nature";
  const lower = folderName.trim().toLowerCase() as GalleryCategory;
  return VALID_CATEGORIES.has(lower) ? lower : "other";
}

function mapDriveFileToGalleryImage(
  file: DriveFileItem,
  category: GalleryCategory,
  index: number
): GalleryImage {
  const meta = file.imageMediaMetadata;
  const rawDesc = file.description?.trim() ?? "";
  const isTaggedFeatured = /\[featured\]|#featured/i.test(`${file.name} ${rawDesc}`);
  const cleanDesc = rawDesc.replace(/\[featured\]|#featured/gi, "").trim();

  const cameraParts = [meta?.cameraMake?.trim(), meta?.cameraModel?.trim()].filter(Boolean);
  // Avoid duplicating make when model already starts with make (e.g. "Canon" + "Canon EOS R6")
  const camera =
    cameraParts.length === 2 &&
    cameraParts[1]!.toLowerCase().startsWith(cameraParts[0]!.toLowerCase())
      ? cameraParts[1]
      : cameraParts.join(" ") || undefined;

  const exif = {
    camera,
    focalLength: meta?.focalLength ? `${Math.round(meta.focalLength)}mm` : undefined,
    aperture: meta?.aperture ? `f/${Number(meta.aperture.toFixed(1))}` : undefined,
    shutterSpeed: formatShutterSpeed(meta?.exposureTime),
    iso: meta?.isoSpeed ? String(meta.isoSpeed) : undefined,
  };
  const hasExif = Object.values(exif).some(Boolean);

  const createdRaw =
    meta?.time?.split(" ")[0]?.replace(/:/g, "-") ?? file.createdTime?.split("T")[0];
  const createdAt = createdRaw || new Date().toISOString().split("T")[0];
  const title = formatTitleFromFilename(file.name);

  return {
    id: `gdrive-${file.id}`,
    src: `https://lh3.googleusercontent.com/d/${file.id}=w1600`,
    alt: cleanDesc || `${title} — photography by Akash`,
    title,
    description: cleanDesc || undefined,
    category,
    width: meta?.width ?? 1600,
    height: meta?.height ?? 1067,
    featured: isTaggedFeatured || index < 6,
    createdAt,
    exif: hasExif ? exif : undefined,
  };
}

async function listDriveFiles(
  apiKey: string,
  query: string,
  fields: string
): Promise<DriveFileItem[]> {
  const params = new URLSearchParams({
    q: query,
    key: apiKey,
    fields: `files(${fields})`,
    pageSize: "100",
    orderBy: "createdTime desc",
  });

  const res = await fetch(`${DRIVE_API_BASE}?${params.toString()}`, {
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    throw new Error(`Google Drive API responded with ${res.status}`);
  }

  const data = (await res.json()) as DriveListResponse;
  return Array.isArray(data.files) ? data.files : [];
}

export function extractDriveFolderId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : trimmed;
}

/** Fetches images from a public Google Drive folder (and optional category
 *  subfolders named nature / portrait / street / architecture / other). */
export async function fetchGoogleDrivePhotos(
  apiKey: string,
  rootFolderInput: string
): Promise<GalleryImage[]> {
  const rootFolderId = extractDriveFolderId(rootFolderInput);
  const imageFields = "id,name,description,mimeType,createdTime,imageMediaMetadata";

  // 1. Fetch direct images + immediate subfolders in parallel
  const [rootImages, subfolders] = await Promise.all([
    listDriveFiles(
      apiKey,
      `'${rootFolderId}' in parents and mimeType contains 'image/' and trashed = false`,
      imageFields
    ),
    listDriveFiles(
      apiKey,
      `'${rootFolderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
      "id,name,mimeType"
    ),
  ]);

  const subfolderResults = await Promise.all(
    subfolders.map(async (folder) => {
      const files = await listDriveFiles(
        apiKey,
        `'${folder.id}' in parents and mimeType contains 'image/' and trashed = false`,
        imageFields
      );
      const category = normalizeCategory(folder.name);
      return files.map((file) => ({ file, category }));
    })
  );

  const combined: { file: DriveFileItem; category: GalleryCategory }[] = [
    ...rootImages.map((file) => ({ file, category: "nature" as GalleryCategory })),
    ...subfolderResults.flat(),
  ];

  // Sort newest first across all folders
  combined.sort((a, b) => {
    const tA = new Date(a.file.createdTime ?? 0).getTime();
    const tB = new Date(b.file.createdTime ?? 0).getTime();
    return tB - tA;
  });

  return combined.map(({ file, category }, idx) => mapDriveFileToGalleryImage(file, category, idx));
}
