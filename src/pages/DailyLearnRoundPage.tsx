import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDatasets } from "../hooks/useDatasets";
import { useDailyLearn } from "../hooks/useDailyLearn";
import LearnCard from "../components/LearnCard";
import ProgressBar from "../components/ProgressBar";
import { loadProgress } from "../lib/storage";
import { localDateKey } from "../lib/activity";
import { roundToQueue } from "../lib/dailyLearn";
import { resolveSavedModes } from "../lib/testModes";
import type { DataItem, QueueEntry } from "../types";
import { isVocabItem } from "../types";

interface ResolvedCard {
  item: DataItem;
  datasetId: string;
}

export default function DailyLearnRoundPage() {
  const { roundIndex: roundIndexParam } = useParams<{ roundIndex: string }>();
  const roundIndex = Number(roundIndexParam);
  const navigate = useNavigate();
  const datasets = useDatasets();
  const { store, completeRound, startNewRound } = useDailyLearn();
  const today = localDateKey();
  const round = store.days[today]?.[roundIndex];

  const cards: ResolvedCard[] = useMemo(() => {
    if (!round) return [];
    const byId = new Map(datasets.map((d) => [d.id, d]));
    const resolve = (refs: { datasetId: string; cardId: string }[]) =>
      refs.flatMap((ref) => {
        const item = byId.get(ref.datasetId)?.data.find((it) => it.id === ref.cardId);
        return item ? [{ item, datasetId: ref.datasetId }] : [];
      });
    return [...resolve(round.vocab), ...resolve(round.grammar)];
  }, [round, datasets]);

  const [index, setIndex] = useState(0);
  const total = cards.length;
  const current = cards[index];
  const isComplete = total > 0 && index >= total;
  const vocabCount = round?.vocab.length ?? 0;

  // Mark the round as browsed once the completion screen is reached
  useEffect(() => {
    if (isComplete && round && !round.completed) completeRound(today, roundIndex);
  }, [isComplete, round, today, roundIndex, completeRound]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight" || e.code === "Space") {
        e.preventDefault();
        setIndex((i) => Math.min(i + 1, total));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [total]);

  const startTest = () => {
    if (!round) return;
    const queue: QueueEntry[] = roundToQueue(round);
    const [first, ...rest] = queue;
    const ds = first ? datasets.find((d) => d.id === first.datasetId) : undefined;
    if (!first || !ds) return;
    navigate(`/study/${ds.id}/session`, {
      state: {
        modes: resolveSavedModes(ds.category),
        sessionSize: first.cardIds!.length,
        sessionType: "specific",
        specificCardIds: first.cardIds,
        queue: rest,
        flow: "daily-learn",
      },
    });
  };

  const startAnotherRound = () => {
    const next = startNewRound(datasets, loadProgress(), today);
    if (next >= 0) {
      setIndex(0);
      navigate(`/daily-learn/round/${next}`, { replace: true });
    } else {
      navigate("/daily-learn");
    }
  };

  if (!round || total === 0) {
    return (
      <div className="text-center py-12 text-gray-400 dark:text-gray-500">
        <p>找不到這一輪的卡片</p>
        <button onClick={() => navigate("/daily-learn")} className="mt-4 text-blue-600 dark:text-blue-400 font-medium">
          回主動學習
        </button>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="text-center py-8">
        <div className="text-4xl mb-2">📖</div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-2">第 {roundIndex + 1} 輪看完了！</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          單字 {vocabCount} 個 · 文法 {total - vocabCount} 個
        </p>
        <div className="flex flex-col gap-3 max-w-xs mx-auto">
          <button
            onClick={startTest}
            data-testid="test-round"
            className="py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-semibold hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors tap-active"
          >
            測驗這一輪
          </button>
          <button
            onClick={startAnotherRound}
            data-testid="another-round"
            className="py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors tap-active"
          >
            再學一輪
          </button>
          <button
            onClick={() => setIndex(0)}
            className="py-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors tap-active"
          >
            從頭再看
          </button>
          <button onClick={() => navigate("/")} className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
            回首頁
          </button>
        </div>
      </div>
    );
  }

  const isVocab = isVocabItem(current.item);
  return (
    <div>
      <div className="flex items-center justify-between mb-1 text-xs text-gray-500 dark:text-gray-400" data-testid="round-label">
        <span>主動學習 · 第 {roundIndex + 1} 輪</span>
        <span className={`font-medium px-2 py-0.5 rounded-lg ${
          isVocab
            ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
            : "bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300"
        }`}>
          {isVocab ? "單字" : "文法"}
        </span>
      </div>
      <ProgressBar current={index + 1} total={total} />

      <div key={index} className="slide-in">
        <LearnCard item={current.item} category={isVocab ? "vocabulary" : "grammar"} alwaysShowFurigana />
      </div>

      <div className="flex gap-3 mt-6">
        <button
          onClick={() => setIndex((i) => Math.max(i - 1, 0))}
          disabled={index === 0}
          className={`flex-1 py-3 rounded-xl font-semibold transition-colors tap-active ${
            index === 0
              ? "bg-gray-100 dark:bg-gray-700 text-gray-300 dark:text-gray-500 cursor-not-allowed"
              : "border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          ← 上一張
        </button>
        <button
          onClick={() => setIndex((i) => i + 1)}
          className="flex-1 py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-semibold hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors tap-active"
        >
          {index === total - 1 ? "完成" : "下一張 →"}
        </button>
      </div>

      <div className="hidden sm:block text-center mt-4 text-xs text-gray-400 dark:text-gray-500">
        ← 上一張 · → 下一張
      </div>
    </div>
  );
}
