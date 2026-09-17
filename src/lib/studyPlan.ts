/**
 * Split card IDs sequentially across totalDays.
 * Early days get an extra card when cards don't divide evenly.
 * Example: 10 cards / 3 days → [4, 3, 3]
 */
export function splitCards(allCardIds: string[], totalDays: number): string[][] {
  const cardIds: string[][] = [];
  const totalCards = allCardIds.length;
  const baseSize = Math.floor(totalCards / totalDays);
  const remainder = totalCards % totalDays;

  let start = 0;
  for (let i = 0; i < totalDays; i++) {
    const size = i < remainder ? baseSize + 1 : baseSize;
    cardIds.push(allCardIds.slice(start, start + size));
    start += size;
  }

  return cardIds;
}

export interface PlanSchedule {
  /** 1-based day the user is currently on */
  currentDay: number;
  /** 1-based day the calendar says they should be on (clamped to totalDays) */
  scheduledDay: number;
  /** Positive when behind schedule, negative when ahead, 0 when on track */
  behindDays: number;
  /** Days fully completed (0..totalDays) */
  completedDays: number;
  totalDays: number;
}

/**
 * Compare where the user is in a daily plan against the calendar.
 * Day 1 is the plan's creation date; each following calendar day is the next plan day.
 */
export function getPlanSchedule(
  plan: { totalDays: number; createdAt: string },
  currentDayIndex: number,
  now: Date = new Date(),
): PlanSchedule {
  const created = new Date(plan.createdAt);
  const startOfCreated = new Date(created.getFullYear(), created.getMonth(), created.getDate());
  const startOfNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const elapsed = Math.max(0, Math.round((startOfNow.getTime() - startOfCreated.getTime()) / 86_400_000));

  const totalDays = plan.totalDays;
  const scheduledDay = Math.min(totalDays, elapsed + 1);
  const currentDay = Math.min(totalDays, Math.max(1, currentDayIndex + 1));
  const completedDays = Math.min(totalDays, Math.max(0, currentDayIndex));

  return {
    currentDay,
    scheduledDay,
    behindDays: scheduledDay - currentDay,
    completedDays,
    totalDays,
  };
}
