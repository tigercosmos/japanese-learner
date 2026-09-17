import { describe, it, expect } from "vitest";
import { getMilestoneBadge, findNewMilestone } from "../milestones";

describe("getMilestoneBadge", () => {
  it("returns the badge for the highest threshold reached", () => {
    expect(getMilestoneBadge(0)).toBeUndefined();
    expect(getMilestoneBadge(24)).toBeUndefined();
    expect(getMilestoneBadge(25)).toBe("🌱");
    expect(getMilestoneBadge(60)).toBe("🌿");
    expect(getMilestoneBadge(99)).toBe("🌳");
    expect(getMilestoneBadge(100)).toBe("🏆");
  });
});

describe("findNewMilestone", () => {
  it("returns the highest threshold crossed in this session", () => {
    expect(findNewMilestone(10, 30, [])).toBe(25);
    expect(findNewMilestone(10, 80, [])).toBe(75);
    expect(findNewMilestone(30, 40, [])).toBeUndefined();
  });

  it("skips thresholds already celebrated", () => {
    expect(findNewMilestone(10, 30, [25])).toBeUndefined();
    expect(findNewMilestone(10, 60, [50])).toBe(25);
  });

  it("does not fire when mastery drops", () => {
    expect(findNewMilestone(60, 40, [])).toBeUndefined();
  });
});
