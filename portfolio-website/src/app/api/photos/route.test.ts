/**
 * @jest-environment node
 */
import { GET } from "./route";
import { galleryImages } from "@/data/portfolio";

const ORIG_KEY = process.env.GOOGLE_DRIVE_API_KEY;
const ORIG_FOLDER = process.env.GOOGLE_DRIVE_FOLDER_ID;
const ORIG_FETCH = global.fetch;

afterEach(() => {
  if (ORIG_KEY === undefined) delete process.env.GOOGLE_DRIVE_API_KEY;
  else process.env.GOOGLE_DRIVE_API_KEY = ORIG_KEY;

  if (ORIG_FOLDER === undefined) delete process.env.GOOGLE_DRIVE_FOLDER_ID;
  else process.env.GOOGLE_DRIVE_FOLDER_ID = ORIG_FOLDER;

  global.fetch = ORIG_FETCH;
});

describe("GET /api/photos", () => {
  test("falls back to local galleryImages when Google Drive env vars are unset", async () => {
    delete process.env.GOOGLE_DRIVE_API_KEY;
    delete process.env.GOOGLE_DRIVE_FOLDER_ID;

    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.source).toBe("local");
    expect(data.photos).toEqual(galleryImages);
  });

  test("fetches root and category subfolder photos with formatted EXIF from Google Drive", async () => {
    process.env.GOOGLE_DRIVE_API_KEY = "test-drive-key";
    process.env.GOOGLE_DRIVE_FOLDER_ID = "root-folder-123";

    global.fetch = jest
      .fn()
      // 1. Root images
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          files: [
            {
              id: "file-1",
              name: "misty_ridge_dawn.jpg",
              description: "Early morning light in Coorg",
              mimeType: "image/jpeg",
              createdTime: "2026-08-12T06:00:00Z",
              imageMediaMetadata: {
                width: 4000,
                height: 2667,
                cameraMake: "Sony",
                cameraModel: "Sony A7 IV",
                focalLength: 35.2,
                aperture: 2.8,
                exposureTime: 0.004,
                isoSpeed: 200,
              },
            },
          ],
        }),
      })
      // 2. Subfolders
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          files: [
            {
              id: "sub-street",
              name: "Street",
              mimeType: "application/vnd.google-apps.folder",
            },
          ],
        }),
      })
      // 3. Images inside Street subfolder
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          files: [
            {
              id: "file-2",
              name: "bangalore-rain-walk.webp",
              mimeType: "image/webp",
              createdTime: "2026-09-01T18:30:00Z",
              imageMediaMetadata: {
                width: 1800,
                height: 2400,
              },
            },
          ],
        }),
      }) as unknown as typeof fetch;

    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.source).toBe("google-drive");
    expect(data.photos).toHaveLength(2);

    // Sorted newest first
    expect(data.photos[0]).toMatchObject({
      id: "gdrive-file-2",
      title: "Bangalore Rain Walk",
      category: "street",
      src: "https://lh3.googleusercontent.com/d/file-2=w1600",
      width: 1800,
      height: 2400,
    });

    expect(data.photos[1]).toMatchObject({
      id: "gdrive-file-1",
      title: "Misty Ridge Dawn",
      description: "Early morning light in Coorg",
      category: "nature",
      src: "https://lh3.googleusercontent.com/d/file-1=w1600",
      exif: {
        camera: "Sony A7 IV",
        focalLength: "35mm",
        aperture: "f/2.8",
        shutterSpeed: "1/250s",
        iso: "200",
      },
    });
  });

  test("falls back gracefully to local gallery on Drive API error", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    process.env.GOOGLE_DRIVE_API_KEY = "test-drive-key";
    process.env.GOOGLE_DRIVE_FOLDER_ID = "root-folder-123";

    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: false, status: 403 }) as unknown as typeof fetch;

    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.source).toBe("local");
    expect(data.photos).toEqual(galleryImages);
    errorSpy.mockRestore();
  });
});
