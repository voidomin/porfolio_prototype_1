import { NextResponse } from "next/server";
import { galleryImages } from "@/data/portfolio";
import { fetchGoogleDrivePhotos } from "@/lib/googleDrivePhotos";
import { enrichDrivePhotosWithGemini } from "@/lib/geminiPhotoCaptions";

export async function GET() {
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();

  if (!apiKey || !folderId) {
    return NextResponse.json(
      { photos: galleryImages, source: "local" },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  }

  try {
    const drivePhotos = await fetchGoogleDrivePhotos(apiKey, folderId);

    if (drivePhotos.length === 0) {
      return NextResponse.json(
        { photos: galleryImages, source: "local" },
        {
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
          },
        }
      );
    }

    const enrichedPhotos = await enrichDrivePhotosWithGemini(drivePhotos);

    return NextResponse.json(
      { photos: enrichedPhotos, source: "google-drive" },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("[/api/photos] Google Drive fetch failed, falling back to local gallery:", error);
    return NextResponse.json(
      { photos: galleryImages, source: "local" },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  }
}
