import type { ActivityStore, DayActivity } from "../types";

/** Local calendar date as "YYYY-MM-DD" (not UTC, so "today" matches the user's clock). */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDate(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

const EMPTY_DAY: DayActivity = { reviews: 0, good: 0, hard: 0, again: 0 };

export function getDayActivity(store: ActivityStore, date: string): DayActivity {
  return store[date] ?? EMPTY_DAY;
}

function isActive(store: ActivityStore, date: string): boolean {
  return (store[date]?.reviews ?? 0) > 0;
}

export interface StreakInfo {
  /** Consecutive active days ending today (or yesterday if today has no activity yet) */
  current: number;
  /** Best streak ever recorded */
  longest: number;
  /** True when today already counts toward the streak */
  activeToday: boolean;
  /** True when the current streak is only alive because one missed day was forgiven */
  usedGrace: boolean;
}

/**
 * Streak with one-day grace: a single missed day does not break the streak,
 * two consecutive missed days do. Missed days never add to the count.
 */
export function computeStreak(store: ActivityStore, today: string = localDateKey()): StreakInfo {
  const activeToday = isActive(store, today);

  // Current streak: walk backwards from today.
  let current = 0;
  let usedGrace = false;
  let pendingGrace = false; // a skipped day that only "counts" if an active day precedes it
  let cursor = parseDateKey(today);
  // Today not yet studied is not a miss — the streak is still alive until tomorrow.
  if (!activeToday) cursor = shiftDate(cursor, -1);

  const MAX_DAYS = 3660;
  for (let i = 0; i < MAX_DAYS; i++) {
    const key = localDateKey(cursor);
    if (isActive(store, key)) {
      current++;
      if (pendingGrace) usedGrace = true;
    } else if (!pendingGrace) {
      pendingGrace = true;
    } else {
      break;
    }
    cursor = shiftDate(cursor, -1);
  }

  // Longest streak: scan all active dates in order with the same grace rule.
  const dates = Object.keys(store).filter((k) => isActive(store, k)).sort();
  let longest = 0;
  let run = 0;
  let runGrace = false;
  let prev: Date | null = null;
  for (const key of dates) {
    const d = parseDateKey(key);
    if (prev === null) {
      run = 1;
      runGrace = false;
    } else {
      const diffDays = Math.round((d.getTime() - prev.getTime()) / 86_400_000);
      if (diffDays === 1) {
        run++;
      } else if (diffDays === 2 && !runGrace) {
        run++;
        runGrace = true;
      } else {
        run = 1;
        runGrace = false;
      }
    }
    if (run > longest) longest = run;
    prev = d;
  }

  return { current, longest: Math.max(longest, current), activeToday, usedGrace };
}

export interface HeatmapCell {
  date: string;
  count: number;
  /** True for dates after today (rendered as empty placeholders) */
  future: boolean;
}

/**
 * Build a week-aligned grid ending on today's week: `weeks` columns × 7 rows,
 * each column starting on Sunday. Returned as an array of columns.
 */
export function buildHeatmap(
  store: ActivityStore,
  weeks: number,
  today: string = localDateKey(),
): HeatmapCell[][] {
  const todayDate = parseDateKey(today);
  const endOfWeek = shiftDate(todayDate, 6 - todayDate.getDay());
  const start = shiftDate(endOfWeek, -(weeks * 7 - 1));

  const columns: HeatmapCell[][] = [];
  let cursor = start;
  for (let w = 0; w < weeks; w++) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const key = localDateKey(cursor);
      col.push({
        date: key,
        count: store[key]?.reviews ?? 0,
        future: cursor.getTime() > todayDate.getTime(),
      });
      cursor = shiftDate(cursor, 1);
    }
    columns.push(col);
  }
  return columns;
}

export interface ActivityTotals {
  totalReviews: number;
  activeDays: number;
  /** Reviews in the last 7 days including today */
  last7Days: number;
}

export function getActivityTotals(store: ActivityStore, today: string = localDateKey()): ActivityTotals {
  let totalReviews = 0;
  let activeDays = 0;
  for (const day of Object.values(store)) {
    totalReviews += day.reviews;
    if (day.reviews > 0) activeDays++;
  }
  let last7Days = 0;
  let cursor = parseDateKey(today);
  for (let i = 0; i < 7; i++) {
    last7Days += store[localDateKey(cursor)]?.reviews ?? 0;
    cursor = shiftDate(cursor, -1);
  }
  return { totalReviews, activeDays, last7Days };
}
