import type { GalleryImage } from "@/types";
import { getStackForPhoto, groupPhotosIntoStacks } from "./photoStacks";

function makePhoto(id: string, stackId?: string): GalleryImage {
  return {
    id,
    src: `/images/${id}.jpg`,
    alt: id,
    title: id,
    category: "nature",
    width: 1600,
    height: 1200,
    featured: true,
    createdAt: "2026-01-01",
    ...(stackId ? { stackId } : {}),
  };
}

describe("photoStacks", () => {
  it("groups photos sharing a stackId into a single stack while preserving order", () => {
    const photos = [
      makePhoto("a"),
      makePhoto("b1", "bridge-stack"),
      makePhoto("c"),
      makePhoto("b2", "bridge-stack"),
    ];

    const stacks = groupPhotosIntoStacks(photos);

    expect(stacks).toHaveLength(3);
    expect(stacks[0]).toMatchObject({ id: "a", isStack: false });
    expect(stacks[1]).toMatchObject({ id: "bridge-stack", isStack: true });
    expect(stacks[1].cover.id).toBe("b1");
    expect(stacks[1].items.map((p) => p.id)).toEqual(["b1", "b2"]);
    expect(stacks[2]).toMatchObject({ id: "c", isStack: false });
  });

  it("treats a solo photo with a stackId as non-stacked (isStack: false)", () => {
    const photos = [makePhoto("solo", "lonely-stack")];
    const stacks = groupPhotosIntoStacks(photos);

    expect(stacks).toHaveLength(1);
    expect(stacks[0].isStack).toBe(false);
    expect(getStackForPhoto(photos, photos[0])).toEqual([photos[0]]);
  });

  it("returns all siblings for a stacked photo via getStackForPhoto", () => {
    const photos = [
      makePhoto("a"),
      makePhoto("b1", "bridge-stack"),
      makePhoto("b2", "bridge-stack"),
    ];

    expect(getStackForPhoto(photos, photos[1]).map((p) => p.id)).toEqual(["b1", "b2"]);
    expect(getStackForPhoto(photos, photos[0]).map((p) => p.id)).toEqual(["a"]);
    expect(getStackForPhoto(photos, null)).toEqual([]);
  });
});
