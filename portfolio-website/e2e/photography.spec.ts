import { test, expect } from "@playwright/test";

/* ──────────────────────────────────────────────────────────
   Photography lightbox, homepage CTAs, and 3D Story Map E2E
   coverage across the homepage carousel and /photography.
   ────────────────────────────────────────────────────────── */

test.describe("photography lightbox and CTAs", () => {
  test("opens on a thumbnail click, navigates with arrow keys, and closes on Escape", async ({
    page,
  }) => {
    await page.goto("/#photography");
    const section = page.locator("#photography");
    await section.scrollIntoViewIfNeeded();

    // Homepage Gallery & 3D Story Map CTAs are always visible
    await expect(section.getByRole("link", { name: /Explore Full Gallery/i })).toBeVisible();
    await expect(section.getByRole("link", { name: /3D Story Map/i })).toBeVisible();

    const firstThumbnail = section.locator(".group button").first();
    await firstThumbnail.click();

    const lightbox = page.getByRole("dialog", { name: /full view$/ });
    await expect(lightbox).toBeVisible();
    const firstTitle = await lightbox.getAttribute("aria-label");

    await page.keyboard.press("ArrowRight");
    await expect
      .poll(async () => lightbox.getAttribute("aria-label"), { timeout: 5000 })
      .not.toBe(firstTitle);

    await page.keyboard.press("Escape");
    await expect(lightbox).not.toBeVisible();
  });

  test("deep-links to /photography?view=map, opens and dismisses a location card, and toggles fullscreen", async ({
    page,
  }) => {
    await page.goto("/photography?view=map");

    // 3D Topographic Field Atlas header mounts cleanly
    await expect(page.getByText("3D Topographic Field Atlas")).toBeVisible({ timeout: 10000 });

    // Open a location card via bottom location pill (works reliably even without WebGL tile network)
    const kanyakumariPill = page.getByRole("button", { name: "Kanyakumari" }).first();
    await expect(kanyakumariPill).toBeVisible();
    await kanyakumariPill.click();

    await expect(page.getByRole("button", { name: /Inspect Full Frame & EXIF/i })).toBeVisible();

    // Dismiss the floating card back to full unobstructed map
    await page.getByRole("button", { name: "Close photo card" }).click();
    await expect(page.getByRole("button", { name: /Inspect Full Frame & EXIF/i })).not.toBeVisible();

    // Toggle Fullscreen Exhibition Mode on and off
    await page.getByRole("button", { name: "Enter fullscreen atlas" }).click();
    await expect(page.getByRole("button", { name: "Exit fullscreen atlas" })).toBeVisible();
    await page.getByRole("button", { name: "Exit fullscreen atlas" }).click();
    await expect(page.getByRole("button", { name: "Enter fullscreen atlas" })).toBeVisible();
  });
});
