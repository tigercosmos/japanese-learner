import { useNavigate } from "react-router-dom";
import { useDatasetMetas } from "../hooks/useDatasets";
import ActivityHeatmap from "../components/ActivityHeatmap";
import { loadActivity } from "../lib/storage";
import { computeStreak, getActivityTotals, getDayActivity, localDateKey } from "../lib/activity";
import { getMilestoneBadge } from "../lib/milestones";

export default function StatsPage() {
  const navigate = useNavigate();
  const activity = loadActivity();
  const streak = computeStreak(activity);
  const totals = getActivityTotals(activity);
  const today = getDayActivity(activity, localDateKey());
  const metas = useDatasetMetas();

  const tiles = [
    { label: "連續天數", value: `${streak.current}`, unit: "天", color: "text-orange-600 dark:text-orange-300" },
    { label: "最長連續", value: `${streak.longest}`, unit: "天", color: "text-gray-900 dark:text-gray-50" },
    { label: "今日複習", value: `${today.reviews}`, unit: "張", color: "text-blue-600 dark:text-blue-400" },
    { label: "近 7 天", value: `${totals.last7Days}`, unit: "張", color: "text-blue-600 dark:text-blue-400" },
    { label: "累計複習", value: `${totals.totalReviews}`, unit: "張", color: "text-emerald-600 dark:text-emerald-400" },
    { label: "學習天數", value: `${totals.activeDays}`, unit: "天", color: "text-emerald-600 dark:text-emerald-400" },
  ];

  const ranked = [...metas]
    .map((m) => ({ ...m, pct: m.totalCards > 0 ? Math.round((m.masteredCards / m.totalCards) * 100) : 0 }))
    .filter((m) => m.learnedCards > 0)
    .sort((a, b) => b.pct - a.pct);

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">學習紀錄</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        連續天數容許漏一天，連續漏兩天才會歸零
      </p>

      <div className="grid grid-cols-3 gap-2 mb-6">
        {tiles.map((t) => (
          <div key={t.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-3 text-center">
            <div className={`text-xl font-bold ${t.color}`}>
              {t.value}
              <span className="text-xs font-medium text-gray-400 dark:text-gray-500 ml-0.5">{t.unit}</span>
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-6">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">近 16 週</h3>
        <ActivityHeatmap activity={activity} weeks={16} />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">學習集熟練度</h3>
        {ranked.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500">還沒有學習紀錄，去複習一組卡片吧</p>
        ) : (
          <ul className="space-y-3">
            {ranked.map((m) => {
              const badge = getMilestoneBadge(m.pct);
              return (
                <li key={m.id}>
                  <button
                    onClick={() => navigate(`/study/${m.id}`)}
                    className="w-full text-left"
                  >
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-gray-900 dark:text-gray-50 truncate">
                        {badge && <span className="mr-1">{badge}</span>}
                        {m.name}
                      </span>
                      <span className="text-gray-500 dark:text-gray-400 shrink-0 ml-2">
                        {m.masteredCards} / {m.totalCards} · {m.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${m.pct}%` }} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
