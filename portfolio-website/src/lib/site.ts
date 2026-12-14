const DEFAULT_SITE_URL = "https://goldenhourlabs.vercel.app";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL).replace(/\/+$/, "");

export function getSiteHost(): string {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return new URL(DEFAULT_SITE_URL).host;
  }
}
