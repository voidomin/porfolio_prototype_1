import { getLunarPhase } from "./lunarPhase";

describe("getLunarPhase", () => {
  test("computes New Moon at the J2000 reference epoch", () => {
    const info = getLunarPhase(new Date(Date.UTC(2000, 0, 6, 18, 14, 0)));
    expect(info.name).toBe("New Moon");
    expect(info.illumination).toBeCloseTo(0, 3);
    expect(info.lightDir[2]).toBeLessThan(-0.9);
  });

  test("computes Full Moon half a synodic month after New Moon", () => {
    const halfMonthMs = (29.53058867 / 2) * 86_400_000;
    const info = getLunarPhase(new Date(Date.UTC(2000, 0, 6, 18, 14, 0) + halfMonthMs));
    expect(info.name).toBe("Full Moon");
    expect(info.illumination).toBeCloseTo(1, 3);
    expect(info.lightDir[2]).toBeGreaterThan(0.9);
  });

  test("computes First Quarter (right half lit) at 25% cycle", () => {
    const quarterMs = (29.53058867 / 4) * 86_400_000;
    const info = getLunarPhase(new Date(Date.UTC(2000, 0, 6, 18, 14, 0) + quarterMs));
    expect(info.name).toBe("First Quarter");
    expect(info.illumination).toBeCloseTo(0.5, 2);
    expect(info.lightDir[0]).toBeGreaterThan(0.9);
  });
});
