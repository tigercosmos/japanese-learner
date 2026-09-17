import { MASTERY_MILESTONES } from "../types";

const BADGES: Record<number, string> = { 25: "🌱", 50: "🌿", 75: "🌳", 100: "🏆" };

/** Badge for the highest mastery milestone reached, or undefined below 25%. */
export function getMilestoneBadge(masteryPercent: number): string | undefined {
  let badge: string | undefined;
  for (const t of MASTERY_MILESTONES) {
    if (masteryPercent >= t) badge = BADGES[t];
  }
  return badge;
}

/**
 * Highest milestone crossed when mastery moves from `before` to `after`,
 * excluding thresholds already celebrated. Undefined when none.
 */
export function findNewMilestone(before: number, after: number, celebrated: number[]): number | undefined {
  let found: number | undefined;
  for (const t of MASTERY_MILESTONES) {
    if (before < t && after >= t && !celebrated.includes(t)) found = t;
  }
  return found;
}
