const DEFAULT_SITE_URL = "https://goldenhourlabs.vercel.app";

function resolveSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    return new URL(raw).toString().replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = resolveSiteUrl();

export function getSiteHost(): string {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return new URL(DEFAULT_SITE_URL).host;
  }
}
