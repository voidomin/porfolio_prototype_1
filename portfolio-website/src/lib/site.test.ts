/**
 * @jest-environment node
 */

describe("site URL helper", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    jest.resetModules();
    if (originalUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalUrl;
    }
  });

  test("falls back to the default deployment URL when NEXT_PUBLIC_SITE_URL is unset", async () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const { SITE_URL, getSiteHost } = await import("./site");
    expect(SITE_URL).toBe("https://goldenhourlabs.vercel.app");
    expect(getSiteHost()).toBe("goldenhourlabs.vercel.app");
  });

  test("strips trailing slashes from NEXT_PUBLIC_SITE_URL", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.dev///";
    const { SITE_URL, getSiteHost } = await import("./site");
    expect(SITE_URL).toBe("https://example.dev");
    expect(getSiteHost()).toBe("example.dev");
  });

  test("falls back to default host when NEXT_PUBLIC_SITE_URL is malformed", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "not-a-valid-url";
    const { getSiteHost } = await import("./site");
    expect(getSiteHost()).toBe("goldenhourlabs.vercel.app");
  });
});
