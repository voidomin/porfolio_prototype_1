import fs from "node:fs";
import path from "node:path";
import {
  blogPosts,
  experienceTimeline,
  galleryImages,
  projects,
  publications,
  skills,
} from "./portfolio";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_REMOTE_IMAGE_PREFIX = "https://lh3.googleusercontent.com/";

function assertImageExistsOrAllowed(src: string, context: string) {
  if (src.startsWith(ALLOWED_REMOTE_IMAGE_PREFIX)) {
    return;
  }
  if (src.startsWith("/images/blog/")) {
    // Dynamic ImageResponse route under src/app/images/blog/<slug>/route.tsx
    const routePath = path.join(process.cwd(), "src", "app", src.slice(1), "route.tsx");
    expect({ context, src, exists: fs.existsSync(routePath) }).toEqual({
      context,
      src,
      exists: true,
    });
    return;
  }
  expect(src.startsWith("/")).toBe(true);
  const filePath = path.join(PUBLIC_DIR, src.slice(1));
  expect({ context, src, exists: fs.existsSync(filePath) }).toEqual({
    context,
    src,
    exists: true,
  });
}

describe("portfolio data integrity", () => {
  it("projects have unique ids/slugs, valid dates, valid URLs, and existing local assets", () => {
    const ids = new Set<string>();
    const slugs = new Set<string>();

    expect(projects.length).toBeGreaterThan(0);

    for (const project of projects) {
      expect(ids.has(project.id)).toBe(false);
      expect(slugs.has(project.slug)).toBe(false);
      ids.add(project.id);
      slugs.add(project.slug);

      expect(project.createdAt).toMatch(ISO_DATE_RE);
      expect(project.updatedAt).toMatch(ISO_DATE_RE);
      expect(project.title.trim().length).toBeGreaterThan(0);
      expect(project.technologies.length).toBeGreaterThan(0);

      assertImageExistsOrAllowed(project.image, `project:${project.slug}`);
      for (const img of project.images ?? []) {
        assertImageExistsOrAllowed(img, `project:${project.slug}:gallery`);
      }

      if (project.demoUrl) {
        expect(() => new URL(project.demoUrl!)).not.toThrow();
      }
      if (project.githubUrl) {
        expect(() => new URL(project.githubUrl!)).not.toThrow();
      }

      for (const sub of project.subProjects ?? []) {
        if (sub.image) {
          assertImageExistsOrAllowed(sub.image, `subproject:${sub.id}`);
        }
        if (sub.demoUrl) {
          expect(() => new URL(sub.demoUrl!)).not.toThrow();
        }
      }
    }
  });

  it("experience timeline entries have unique ids and non-empty roles/organizations", () => {
    const ids = new Set<string>();
    expect(experienceTimeline.length).toBeGreaterThan(0);

    for (const item of experienceTimeline) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(item.organization.trim().length).toBeGreaterThan(0);
      expect(item.period.trim().length).toBeGreaterThan(0);
    }
  });

  it("gallery images have unique ids, valid URLs, and valid coordinate bounds", () => {
    const ids = new Set<string>();
    expect(galleryImages.length).toBeGreaterThan(0);

    for (const photo of galleryImages) {
      expect(ids.has(photo.id)).toBe(false);
      ids.add(photo.id);

      assertImageExistsOrAllowed(photo.src, `gallery:${photo.id}`);
      expect(photo.width).toBeGreaterThan(0);
      expect(photo.height).toBeGreaterThan(0);

      if (photo.coordinates) {
        expect(photo.coordinates.lat).toBeGreaterThanOrEqual(-90);
        expect(photo.coordinates.lat).toBeLessThanOrEqual(90);
        expect(photo.coordinates.lng).toBeGreaterThanOrEqual(-180);
        expect(photo.coordinates.lng).toBeLessThanOrEqual(180);
      }
    }
  });

  it("blog posts have unique ids/slugs, valid ISO dates, and valid cover routes or assets", () => {
    const ids = new Set<string>();
    const slugs = new Set<string>();
    expect(blogPosts.length).toBeGreaterThan(0);

    for (const post of blogPosts) {
      expect(ids.has(post.id)).toBe(false);
      expect(slugs.has(post.slug)).toBe(false);
      ids.add(post.id);
      slugs.add(post.slug);

      expect(post.publishedAt).toMatch(ISO_DATE_RE);
      expect(post.updatedAt).toMatch(ISO_DATE_RE);
      expect(post.readingTime).toBeGreaterThan(0);
      assertImageExistsOrAllowed(post.image, `blog:${post.slug}`);
    }
  });

  it("skills reference only existing project slugs, experience ids, and publication ids", () => {
    const projectSlugs = new Set(projects.map((p) => p.slug));
    const experienceIds = new Set(experienceTimeline.map((e) => e.id));
    const publicationIds = new Set(publications.map((p) => p.id));
    const skillIds = new Set<string>();

    for (const skill of skills) {
      expect(skillIds.has(skill.id)).toBe(false);
      skillIds.add(skill.id);

      for (const slug of skill.relatedProjects ?? []) {
        expect(projectSlugs.has(slug)).toBe(true);
      }
      for (const expId of skill.relatedExperience ?? []) {
        expect(experienceIds.has(expId)).toBe(true);
      }
      for (const pubId of skill.relatedPublications ?? []) {
        expect(publicationIds.has(pubId)).toBe(true);
      }
    }
  });
});
