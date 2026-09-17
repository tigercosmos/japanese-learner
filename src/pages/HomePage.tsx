import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDatasetMetas, useDatasets } from "../hooks/useDatasets";
import { useSettings } from "../hooks/useSettings";
import DatasetCard from "../components/DatasetCard";
import FilterBar from "../components/FilterBar";
import TodayCard from "../components/TodayCard";
import { loadActivity, loadProgress, loadDailyLearn } from "../lib/storage";
import { summarizeDay } from "../lib/dailyLearn";
import { computeStreak, getDayActivity, localDateKey } from "../lib/activity";
import { getWeakCards, groupWeakCardsByDataset, WEAK_SESSION_LIMIT } from "../lib/weakCards";
import { resolveSavedModes } from "../lib/testModes";
import type { QueueEntry } from "../types";

export default function HomePage() {
  const [categoryFilter, setCategoryFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const datasets = useDatasets();
  const allMetas = useDatasetMetas();
  const metas = useDatasetMetas(categoryFilter || undefined, levelFilter || undefined);
  const navigate = useNavigate();
  const { settings } = useSettings();

  // Extract unique categories and levels for filter bar
  const categories = useMemo(
    () => [...new Set(datasets.map((d) => d.category))],
    [datasets],
  );
  const levels = useMemo(
    () => [...new Set(datasets.map((d) => d.level))].sort(),
    [datasets],
  );

  // Today's motivation snapshot (fresh on every render — cheap, and the page
  // remounts after each session so the numbers stay current)
  const activity = loadActivity();
  const streak = computeStreak(activity);
  const todayReviews = getDayActivity(activity, localDateKey()).reviews;
  const totalDue = allMetas.reduce((sum, m) => sum + m.dueCards, 0);
  const weakCards = useMemo(() => getWeakCards(datasets, loadProgress()), [datasets]);
  const dailyLearn = summarizeDay(loadDailyLearn());

  const startQueue = (queue: QueueEntry[], flow: "today" | "weak") => {
    const [first, ...rest] = queue;
    if (!first) return;
    const ds = datasets.find((d) => d.id === first.datasetId);
    if (!ds) return;
    navigate(`/study/${first.datasetId}/session`, {
      state: {
        modes: resolveSavedModes(ds.category),
        sessionSize: ds.data.length,
        sessionType: first.cardIds ? "specific" : "due",
        specificCardIds: first.cardIds,
        queue: rest,
        flow,
      },
    });
  };

  const handleStartToday = () => {
    const queue: QueueEntry[] = [...allMetas]
      .filter((m) => m.dueCards > 0)
      .sort((a, b) => b.dueCards - a.dueCards)
      .map((m) => ({ datasetId: m.id }));
    startQueue(queue, "today");
  };

  const handleStartWeak = () => {
    const queue: QueueEntry[] = groupWeakCardsByDataset(weakCards, WEAK_SESSION_LIMIT);
    startQueue(queue, "weak");
  };

  return (
    <div>
      <TodayCard
        streak={streak}
        todayReviews={todayReviews}
        dailyGoal={settings.dailyGoal}
        totalDue={totalDue}
        weakCount={weakCards.length}
        dailyLearn={dailyLearn}
        onStartToday={handleStartToday}
        onStartWeak={handleStartWeak}
      />

      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-1">學習集</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">選擇一個學習集開始複習</p>
      </div>

      {/* Create new dataset button */}
      <button
        onClick={() => navigate("/manage/new")}
        className="w-full mb-4 py-3 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 font-semibold hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors tap-active"
      >
        + 新增學習集
      </button>

      <FilterBar
        categories={categories}
        levels={levels}
        selectedCategory={categoryFilter}
        selectedLevel={levelFilter}
        onCategoryChange={setCategoryFilter}
        onLevelChange={setLevelFilter}
      />

      {metas.length === 0 ? (
        <div className="text-center py-12 text-gray-400 dark:text-gray-500">
          <div className="text-4xl mb-3">📚</div>
          <p>沒有找到符合條件的學習集</p>
        </div>
      ) : (
        <div className="space-y-3">
          {metas.map((meta) => (
            <DatasetCard key={meta.id} dataset={meta} />
          ))}
        </div>
      )}
    </div>
  );
}
