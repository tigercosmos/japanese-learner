import { useNavigate } from "react-router-dom";
import type { StreakInfo } from "../lib/activity";
import type { DailyLearnSummary } from "../lib/dailyLearn";

interface TodayCardProps {
  streak: StreakInfo;
  todayReviews: number;
  dailyGoal: number;
  totalDue: number;
  weakCount: number;
  dailyLearn: DailyLearnSummary;
  onStartToday: () => void;
  onStartWeak: () => void;
}

export default function TodayCard({
  streak,
  todayReviews,
  dailyGoal,
  totalDue,
  weakCount,
  dailyLearn,
  onStartToday,
  onStartWeak,
}: TodayCardProps) {
  const navigate = useNavigate();
  const goalPct = dailyGoal > 0 ? Math.min(100, Math.round((todayReviews / dailyGoal) * 100)) : 0;
  const goalReached = todayReviews >= dailyGoal;

  const streakLabel =
    streak.current === 0
      ? "今天開始累積連續天數"
      : streak.activeToday
        ? `連續 ${streak.current} 天`
        : `連續 ${streak.current} 天 · 今天還沒學`;

  return (
    <section
      className="mb-6 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4"
      data-testid="today-card"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">今日</div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={`text-lg ${streak.current > 0 && streak.activeToday ? "" : "grayscale opacity-60"}`}>🔥</span>
            <span className="font-semibold text-gray-900 dark:text-gray-50" data-testid="streak-label">{streakLabel}</span>
          </div>
          {streak.usedGrace && streak.current > 0 && (
            <div className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">已用掉一次補救機會，別再漏囉</div>
          )}
        </div>
        <button
          onClick={() => navigate("/stats")}
          className="text-sm text-blue-600 dark:text-blue-400 font-medium hover:text-blue-700 dark:hover:text-blue-300 shrink-0"
        >
          學習紀錄 →
        </button>
      </div>

      {/* Daily goal */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
          <span>每日目標</span>
          <span data-testid="daily-goal-progress">
            {goalReached ? "✓ 已達成 · " : ""}{todayReviews} / {dailyGoal} 張
          </span>
        </div>
        <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${goalReached ? "bg-emerald-500" : "bg-blue-500"}`}
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </div>

      {/* Daily learn (主動學習) */}
      <button
        onClick={() => navigate("/daily-learn")}
        data-testid="daily-learn-entry"
        className="w-full mb-3 rounded-xl border border-purple-200 dark:border-purple-900 bg-purple-50 dark:bg-purple-900/20 px-4 py-3 text-left hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors tap-active"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-purple-800 dark:text-purple-200">主動學習</div>
            <div className="text-xs text-purple-700 dark:text-purple-300 mt-0.5">
              {!dailyLearn.configured
                ? "選擇等級，每天學新的單字與文法"
                : dailyLearn.rounds === 0
                  ? "今天還沒學新內容"
                  : `今日新學：單字 ${dailyLearn.vocabToday} · 文法 ${dailyLearn.grammarToday}${dailyLearn.pendingRoundIndex != null ? "（進行中）" : " · 可再學一輪"}`}
            </div>
          </div>
          <span className="text-purple-500 dark:text-purple-300 text-lg">→</span>
        </div>
      </button>

      {/* Actions */}
      <button
        onClick={onStartToday}
        disabled={totalDue === 0}
        data-testid="start-today"
        className={`w-full py-3 rounded-xl font-bold transition-colors tap-active ${
          totalDue === 0
            ? "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
            : "bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100"
        }`}
      >
        {totalDue === 0 ? "今天沒有待複習的卡片 ✨" : `開始今日複習（${totalDue} 張待複習）`}
      </button>
      {weakCount > 0 && (
        <button
          onClick={onStartWeak}
          data-testid="start-weak"
          className="w-full mt-2 py-2.5 rounded-xl border-2 border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors tap-active"
        >
          弱點複習（最弱的 {Math.min(weakCount, 20)} 張）
        </button>
      )}
    </section>
  );
}
