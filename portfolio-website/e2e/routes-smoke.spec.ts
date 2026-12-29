import { test, expect } from "@playwright/test";

/* ──────────────────────────────────────────────────────────
   Route smoke checks — covers project detail pages, the blog
   index & essay detail page, the /overview print-friendly
   profile, and the custom 404 page.
   ────────────────────────────────────────────────────────── */

test.describe("secondary routes smoke checks", () => {
  test("project detail page renders for Mustang Pipeline", async ({ page }) => {
    await page.goto("/projects/mustang-pipeline");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Mustang/i);
    await expect(page.getByRole("link", { name: /Live/i }).first()).toHaveAttribute(
      "href",
      /align-x-xi\.vercel\.app/
    );
  });

  test("project detail page renders for Taal Lipi Studio", async ({ page }) => {
    await page.goto("/projects/taal-lipi-studio");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Taal Lipi Studio/i);
    await expect(page.getByRole("link", { name: /Live/i }).first()).toHaveAttribute(
      "href",
      /taal-lipi-studio\.vercel\.app/
    );
    await expect(page.getByRole("button", { name: /Play Teentaal/i })).toBeVisible();
  });

  test("project detail page renders sub-projects for React Projects Studio", async ({ page }) => {
    await page.goto("/projects/react-projects-studio");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/React Projects Studio/i);
    await expect(page.getByText(/Vocab Mastery/i).first()).toBeVisible();
  });

  test("blog index lists essays and essay detail page renders", async ({ page }) => {
    await page.goto("/blog");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const firstPostLink = page.locator('a[href="/blog/trusting-a-single-signal"]').first();
    await expect(firstPostLink).toBeVisible();

    await page.goto("/blog/trusting-a-single-signal");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Hundred Mutations/i);
  });

  test("/overview renders profile summary and print action", async ({ page }) => {
    await page.goto("/overview");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Akash/i);
    await expect(page.getByRole("button", { name: /Print/i })).toBeVisible();
  });

  test("unknown route renders custom 404 page with home link", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist-404");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /home|trail|back/i }).first()).toBeVisible();
  });
});
