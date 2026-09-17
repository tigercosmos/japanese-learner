import { useEffect, useState } from "react";
import type { SessionResult } from "../types";

export interface SessionMotivation {
  todayReviews: number;
  dailyGoal: number;
  /** Whether this session pushed today's count past the daily goal */
  goalJustReached: boolean;
  streak: number;
  /** True when this session is the first activity today (streak just extended) */
  streakExtended: boolean;
  masteryBefore: number;
  masteryAfter: number;
  /** Mastery threshold crossed during this session, if any */
  milestone?: number;
  /** Cards still due in this dataset after the session */
  remainingDue: number;
}

interface SessionSummaryProps {
  result: SessionResult;
  onStudyAgain: () => void;
  onGoHome: () => void;
  nextAction?: { label: string; onClick: () => void };
  uniqueCardCount?: number;
  modesCount?: number;
  motivation?: SessionMotivation;
}

const MILESTONE_TEXT: Record<number, { emoji: string; title: string }> = {
  25: { emoji: "🌱", title: "熟練度突破 25%" },
  50: { emoji: "🌿", title: "熟練度過半了" },
  75: { emoji: "🌳", title: "熟練度達 75%" },
  100: { emoji: "🏆", title: "全部熟練！" },
};

export default function SessionSummary({
  result,
  onStudyAgain,
  onGoHome,
  nextAction,
  uniqueCardCount,
  modesCount,
  motivation,
}: SessionSummaryProps) {
  const { total, good, hard, again } = result;

  const isMultiMode = uniqueCardCount != null && modesCount != null && modesCount > 1;

  // Animate the mastery bar from "before" to "after" on mount
  const [masteryWidth, setMasteryWidth] = useState(motivation?.masteryBefore ?? 0);
  useEffect(() => {
    if (!motivation) return;
    const id = requestAnimationFrame(() => setMasteryWidth(motivation.masteryAfter));
    return () => cancelAnimationFrame(id);
  }, [motivation]);

  const milestone = motivation?.milestone != null ? MILESTONE_TEXT[motivation.milestone] : undefined;
  const headline = milestone ? milestone.title : motivation?.goalJustReached ? "今日目標達成！" : "學習完成！";
  const headlineEmoji = milestone ? milestone.emoji : motivation?.goalJustReached ? "🎯" : "🎉";

  return (
    <div className="text-center">
      <div className="text-4xl mb-2">{headlineEmoji}</div>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-6">{headline}</h2>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-emerald-50 dark:bg-emerald-900/30 rounded-xl p-4">
          <div className="text-3xl font-bold text-emerald-600">{good}</div>
          <div className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">記住了</div>
        </div>
        <div className="bg-amber-50 dark:bg-amber-900/30 rounded-xl p-4">
          <div className="text-3xl font-bold text-amber-600">{hard}</div>
          <div className="text-sm text-amber-700 dark:text-amber-400 mt-1">還好</div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/30 rounded-xl p-4">
          <div className="text-3xl font-bold text-red-600">{again}</div>
          <div className="text-sm text-red-700 dark:text-red-400 mt-1">不會</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
          {isMultiMode
            ? `${uniqueCardCount} 張卡片 × ${modesCount} 種模式 = ${total} 次測驗`
            : `本次共複習 ${total} 張卡片`}
        </div>
        <div className="flex h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-700">
          {good > 0 && (
            <div
              className="bg-emerald-500 transition-all"
              style={{ width: `${(good / total) * 100}%` }}
            />
          )}
          {hard > 0 && (
            <div
              className="bg-amber-500 transition-all"
              style={{ width: `${(hard / total) * 100}%` }}
            />
          )}
          {again > 0 && (
            <div
              className="bg-red-500 transition-all"
              style={{ width: `${(again / total) * 100}%` }}
            />
          )}
        </div>
      </div>

      {motivation && (
        <div
          className="mb-6 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-left space-y-4"
          data-testid="session-motivation"
        >
          {/* Streak + daily goal */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-orange-50 dark:bg-orange-900/20 p-3">
              <div className="text-xs text-orange-700 dark:text-orange-300">連續學習</div>
              <div className="text-xl font-bold text-orange-600 dark:text-orange-300">
                🔥 {motivation.streak} 天
                {motivation.streakExtended && <span className="ml-1 text-xs font-medium">+1</span>}
              </div>
            </div>
            <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3">
              <div className="text-xs text-blue-700 dark:text-blue-300">今日累計</div>
              <div className="text-xl font-bold text-blue-600 dark:text-blue-300">
                {motivation.todayReviews}
                <span className="text-sm font-medium text-blue-500 dark:text-blue-400"> / {motivation.dailyGoal}</span>
                {motivation.todayReviews >= motivation.dailyGoal && <span className="ml-1 text-sm">✓</span>}
              </div>
            </div>
          </div>

          {/* Mastery change */}
          <div>
            <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
              <span>本學習集熟練度</span>
              <span data-testid="mastery-change">
                {motivation.masteryBefore}% → <span className="font-semibold text-emerald-600 dark:text-emerald-400">{motivation.masteryAfter}%</span>
              </span>
            </div>
            <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${masteryWidth}%` }}
              />
            </div>
          </div>

          {motivation.remainingDue > 0 && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              這個學習集今天還有 {motivation.remainingDue} 張待複習
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className={`flex gap-3 ${nextAction ? "flex-col" : ""}`}>
        <button
          onClick={onStudyAgain}
          className="flex-1 py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-semibold hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors tap-active"
        >
          再來一次
        </button>
        {nextAction && (
          <button
            onClick={nextAction.onClick}
            className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors tap-active"
          >
            {nextAction.label}
          </button>
        )}
        <button
          onClick={onGoHome}
          className="flex-1 py-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors tap-active"
        >
          回首頁
        </button>
      </div>
    </div>
  );
}
