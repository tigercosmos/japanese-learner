import { describe, it, expect } from "vitest";
import {
  localDateKey,
  computeStreak,
  buildHeatmap,
  getActivityTotals,
  getDayActivity,
} from "../activity";
import type { ActivityStore } from "../../types";

const day = (reviews: number) => ({ reviews, good: reviews, hard: 0, again: 0 });

describe("localDateKey", () => {
  it("formats local dates with zero padding", () => {
    expect(localDateKey(new Date(2025, 0, 5))).toBe("2025-01-05");
    expect(localDateKey(new Date(2025, 11, 31))).toBe("2025-12-31");
  });
});

describe("computeStreak", () => {
  it("returns 0 for an empty store", () => {
    const s = computeStreak({}, "2025-06-15");
    expect(s).toEqual({ current: 0, longest: 0, activeToday: false, usedGrace: false });
  });

  it("counts consecutive days ending today", () => {
    const store: ActivityStore = {
      "2025-06-13": day(5),
      "2025-06-14": day(5),
      "2025-06-15": day(5),
    };
    const s = computeStreak(store, "2025-06-15");
    expect(s.current).toBe(3);
    expect(s.activeToday).toBe(true);
    expect(s.usedGrace).toBe(false);
  });

  it("keeps the streak alive when today has no activity yet", () => {
    const store: ActivityStore = { "2025-06-13": day(1), "2025-06-14": day(1) };
    const s = computeStreak(store, "2025-06-15");
    expect(s.current).toBe(2);
    expect(s.activeToday).toBe(false);
  });

  it("forgives a single missed day but does not count it", () => {
    const store: ActivityStore = {
      "2025-06-11": day(1),
      "2025-06-12": day(1),
      // 06-13 missed
      "2025-06-14": day(1),
      "2025-06-15": day(1),
    };
    const s = computeStreak(store, "2025-06-15");
    expect(s.current).toBe(4);
    expect(s.usedGrace).toBe(true);
  });

  it("breaks the streak after two consecutive missed days", () => {
    const store: ActivityStore = {
      "2025-06-10": day(1),
      "2025-06-11": day(1),
      // 06-12, 06-13 missed
      "2025-06-14": day(1),
      "2025-06-15": day(1),
    };
    expect(computeStreak(store, "2025-06-15").current).toBe(2);
  });

  it("resets to 0 when yesterday and the day before were both missed", () => {
    const store: ActivityStore = { "2025-06-10": day(1), "2025-06-11": day(1) };
    const s = computeStreak(store, "2025-06-15");
    expect(s.current).toBe(0);
    expect(s.usedGrace).toBe(false);
    expect(s.longest).toBe(2);
  });

  it("ignores days with zero reviews", () => {
    const store: ActivityStore = { "2025-06-14": day(0), "2025-06-15": day(3) };
    expect(computeStreak(store, "2025-06-15").current).toBe(1);
  });

  it("tracks the longest streak across history with the same grace rule", () => {
    const store: ActivityStore = {
      "2025-05-01": day(1),
      "2025-05-02": day(1),
      "2025-05-04": day(1), // one-day gap forgiven → run of 3
      "2025-05-05": day(1), // 4
      "2025-05-08": day(1), // break
      "2025-06-15": day(1),
    };
    const s = computeStreak(store, "2025-06-15");
    expect(s.longest).toBe(4);
    expect(s.current).toBe(1);
  });
});

describe("buildHeatmap", () => {
  it("builds week-aligned columns ending on the current week", () => {
    // 2025-06-15 is a Sunday
    const store: ActivityStore = { "2025-06-15": day(12), "2025-06-01": day(2) };
    const cols = buildHeatmap(store, 3, "2025-06-15");
    expect(cols).toHaveLength(3);
    expect(cols.every((c) => c.length === 7)).toBe(true);
    expect(cols[0][0].date).toBe("2025-06-01");
    expect(cols[0][0].count).toBe(2);
    expect(cols[2][0]).toEqual({ date: "2025-06-15", count: 12, future: false });
    expect(cols[2][1]).toEqual({ date: "2025-06-16", count: 0, future: true });
  });
});

describe("getActivityTotals / getDayActivity", () => {
  it("sums totals and the trailing 7 days", () => {
    const store: ActivityStore = {
      "2025-06-01": day(10),
      "2025-06-08": day(4), // 8th day back → outside the 7-day window
      "2025-06-09": day(4), // 7th day back → inside
      "2025-06-10": day(4),
      "2025-06-15": day(6),
      "2025-06-16": day(0),
    };
    expect(getActivityTotals(store, "2025-06-15")).toEqual({ totalReviews: 28, activeDays: 5, last7Days: 14 });
    expect(getDayActivity(store, "2025-06-15").reviews).toBe(6);
    expect(getDayActivity(store, "2025-06-20")).toEqual({ reviews: 0, good: 0, hard: 0, again: 0 });
  });
});
