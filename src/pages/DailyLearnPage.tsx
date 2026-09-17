import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDatasets } from "../hooks/useDatasets";
import { useDailyLearn } from "../hooks/useDailyLearn";
import { loadProgress } from "../lib/storage";
import { localDateKey } from "../lib/activity";
import {
  compareLevels,
  countRemaining,
  summarizeDay,
  VOCAB_PER_ROUND_OPTIONS,
  GRAMMAR_PER_ROUND_OPTIONS,
} from "../lib/dailyLearn";

function Chip({ active, onClick, children, disabled }: { active: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
        disabled
          ? "bg-gray-100 dark:bg-gray-700 text-gray-300 dark:text-gray-500 cursor-not-allowed"
          : active
            ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900"
            : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
      }`}
    >
      {children}
    </button>
  );
}

export default function DailyLearnPage() {
  const navigate = useNavigate();
  const datasets = useDatasets();
  const { store, updateConfig, startNewRound } = useDailyLearn();
  const today = localDateKey();
  const summary = summarizeDay(store, today);
  const rounds = store.days[today] ?? [];

  const levels = useMemo(
    () => [...new Set(datasets.map((d) => d.level))].sort(compareLevels),
    [datasets],
  );
  const remaining = useMemo(() => countRemaining(datasets, loadProgress(), store), [datasets, store]);
  const nothingLeft = summary.configured && remaining.vocab === 0 && remaining.grammar === 0;

  const toggleLevel = (level: string) => {
    const set = new Set(store.config.levels);
    if (set.has(level)) set.delete(level);
    else set.add(level);
    updateConfig({ levels: [...set].sort(compareLevels) });
  };

  const handleStartRound = () => {
    const index = startNewRound(datasets, loadProgress(), today);
    if (index >= 0) navigate(`/daily-learn/round/${index}`);
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50">主動學習</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          每天從選定等級抽出還沒學過的單字與文法，看完後直接測驗
        </p>
      </div>

      {/* Config */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-6 space-y-4">
        <div>
          <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">學習等級（可複選）</div>
          <div className="flex gap-2 flex-wrap" data-testid="level-chips">
            {levels.map((level) => (
              <Chip key={level} active={store.config.levels.includes(level)} onClick={() => toggleLevel(level)}>
                {level}
              </Chip>
            ))}
          </div>
          {!summary.configured && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">請先選擇至少一個等級</p>
          )}
        </div>
        <div>
          <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">每輪單字數</div>
          <div className="flex gap-2 flex-wrap">
            {VOCAB_PER_ROUND_OPTIONS.map((n) => (
              <Chip key={n} active={store.config.vocabPerRound === n} onClick={() => updateConfig({ vocabPerRound: n })}>
                {n} 個
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">每輪文法數</div>
          <div className="flex gap-2 flex-wrap">
            {GRAMMAR_PER_ROUND_OPTIONS.map((n) => (
              <Chip key={n} active={store.config.grammarPerRound === n} onClick={() => updateConfig({ grammarPerRound: n })}>
                {n} 個
              </Chip>
            ))}
          </div>
        </div>
        {summary.configured && (
          <p className="text-xs text-gray-500 dark:text-gray-400" data-testid="remaining-count">
            尚未學過：單字 {remaining.vocab} 個 · 文法 {remaining.grammar} 個
          </p>
        )}
      </div>

      {/* Today's rounds */}
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">今天的進度</h3>
      {rounds.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">今天還沒開始，按下方按鈕抽出第一輪</p>
      ) : (
        <ul className="space-y-2 mb-4" data-testid="round-list">
          {rounds.map((round, i) => (
            <li key={i}>
              <button
                onClick={() => navigate(`/daily-learn/round/${i}`)}
                className="w-full text-left bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:border-gray-300 dark:hover:border-gray-600 transition-colors tap-active flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-gray-900 dark:text-gray-50">第 {i + 1} 輪</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    單字 {round.vocab.length} 個 · 文法 {round.grammar.length} 個
                  </div>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                  round.completed
                    ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                    : "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                }`}>
                  {round.completed ? "已看完" : "進行中"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {summary.pendingRoundIndex != null ? (
        <button
          onClick={() => navigate(`/daily-learn/round/${summary.pendingRoundIndex}`)}
          data-testid="continue-round"
          className="w-full py-4 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-lg font-bold hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors tap-active"
        >
          繼續第 {summary.pendingRoundIndex + 1} 輪
        </button>
      ) : (
        <button
          onClick={handleStartRound}
          disabled={!summary.configured || nothingLeft}
          data-testid="start-round"
          className={`w-full py-4 rounded-xl text-lg font-bold transition-colors tap-active ${
            !summary.configured || nothingLeft
              ? "bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
              : "bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100"
          }`}
        >
          {nothingLeft
            ? "選定等級的卡片都學過了 🎉"
            : rounds.length === 0
              ? `開始今天的學習（${store.config.vocabPerRound} 單字 + ${store.config.grammarPerRound} 文法）`
              : "再學一輪"}
        </button>
      )}
    </div>
  );
}
