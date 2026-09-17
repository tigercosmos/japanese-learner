import { useEffect, useMemo, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { useDatasetById, useDatasets } from "../hooks/useDatasets";
import { useStudySession } from "../hooks/useStudySession";
import { useKeyboard } from "../hooks/useKeyboard";
import { useSwipe } from "../hooks/useSwipe";
import { useSettings } from "../hooks/useSettings";
import Flashcard from "../components/Flashcard";
import RatingButtons from "../components/RatingButtons";
import ProgressBar from "../components/ProgressBar";
import SessionSummary from "../components/SessionSummary";
import type { SessionMotivation } from "../components/SessionSummary";
import type { SessionType, QueueEntry, SessionFlow } from "../types";
import { VOCAB_TEST_MODES, GRAMMAR_TEST_MODES, MIX_TEST_MODES } from "../types";
import { loadActivity, loadMilestones, loadProgress, markMilestoneReached } from "../lib/storage";
import { computeStreak, getDayActivity, localDateKey } from "../lib/activity";
import { getStatsForModes } from "../lib/stats";
import { findNewMilestone } from "../lib/milestones";
import { resolveSavedModes } from "../lib/testModes";

interface ReturnTo {
  dayIndex: number;
  totalDays: number;
  datasetId: string;
}

interface StudyLocationState {
  modes: string | string[];
  sessionSize: number;
  sessionType?: SessionType;
  specificCardIds?: string[];
  returnTo?: ReturnTo;
  /** Remaining datasets in a chained session (今日複習 / 弱點複習) */
  queue?: QueueEntry[];
  flow?: SessionFlow;
}

// Build a mode value → label map for display
const MODE_LABELS: Record<string, string> = {};
for (const m of [...VOCAB_TEST_MODES, ...GRAMMAR_TEST_MODES, ...MIX_TEST_MODES]) {
  MODE_LABELS[m.value] = m.label;
}

const FLOW_LABELS: Record<SessionFlow, string> = { today: "今日複習", weak: "弱點複習", "daily-learn": "主動學習測驗" };

/**
 * Remount the session whenever the location changes, so chained sessions
 * (queue → next dataset) start with fresh session state instead of reusing
 * the previous dataset's queue position.
 */
export default function StudyPage() {
  const location = useLocation();
  return <StudySessionView key={location.key} />;
}

function StudySessionView() {
  const { datasetId } = useParams<{ datasetId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const dataset = useDatasetById(datasetId ?? "");
  const allDatasets = useDatasets();
  const { settings } = useSettings();

  const { modes, sessionSize, sessionType, specificCardIds, returnTo, queue, flow } =
    (location.state as StudyLocationState | null) ?? {
      modes: "kanji-to-chinese" as string,
      sessionSize: 20,
    };

  // Snapshot before any rating in this session, for "before → after" feedback
  const [before] = useState(() => {
    const activity = loadActivity();
    const today = getDayActivity(activity, localDateKey());
    const mastery = dataset ? getStatsForModes(dataset.data, loadProgress(), modes, dataset.category).masteryPercent : 0;
    return { mastery, todayReviews: today.reviews, activeToday: today.reviews > 0 };
  });

  const {
    currentCard,
    currentIndex,
    totalCards,
    isFlipped,
    isSessionComplete,
    sessionResult,
    flip,
    rate,
    isMultiMode,
    currentModeLabel,
    uniqueCardCount,
    modesCount,
  } = useStudySession(dataset, modes, sessionSize, sessionType ?? "due", specificCardIds);

  useKeyboard({
    isFlipped,
    onFlip: flip,
    onRate: rate,
    enabled: !isSessionComplete && !!currentCard,
  });

  // Prevent page-level scrolling during study session.
  // On mobile, min-h-screen (100vh) > 100dvh causing scrollable overflow.
  // Accidental scroll while tapping/swiping can push the progress bar out of view.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const { targetRef: swipeRef, swipeState } = useSwipe({
    onSwipe: rate,
    enabled: !isSessionComplete && !!currentCard,
    key: currentIndex,
  });

  // Motivation summary, computed once when the session completes
  const motivation: SessionMotivation | undefined = useMemo(() => {
    if (!isSessionComplete || !dataset || sessionResult.total === 0) return undefined;
    const activity = loadActivity();
    const today = getDayActivity(activity, localDateKey());
    const streak = computeStreak(activity);
    const stats = getStatsForModes(dataset.data, loadProgress(), modes, dataset.category);
    const milestone = findNewMilestone(before.mastery, stats.masteryPercent, loadMilestones()[dataset.id] ?? []);
    return {
      todayReviews: today.reviews,
      dailyGoal: settings.dailyGoal,
      goalJustReached: before.todayReviews < settings.dailyGoal && today.reviews >= settings.dailyGoal,
      streak: streak.current,
      streakExtended: !before.activeToday && streak.activeToday,
      masteryBefore: before.mastery,
      masteryAfter: stats.masteryPercent,
      milestone,
      remainingDue: stats.dueCards,
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSessionComplete, dataset?.id]);

  useEffect(() => {
    if (motivation?.milestone != null && dataset) {
      markMilestoneReached(dataset.id, motivation.milestone);
    }
  }, [motivation, dataset]);

  // Chained sessions: continue with the next dataset in the queue
  const nextInQueue = queue?.[0];
  const nextDataset = nextInQueue ? allDatasets.find((d) => d.id === nextInQueue.datasetId) : undefined;
  const startNextInQueue = () => {
    if (!nextInQueue || !nextDataset) return;
    navigate(`/study/${nextDataset.id}/session`, {
      replace: true,
      state: {
        modes: resolveSavedModes(nextDataset.category),
        sessionSize: nextDataset.data.length,
        sessionType: nextInQueue.cardIds ? "specific" : "due",
        specificCardIds: nextInQueue.cardIds,
        queue: queue!.slice(1),
        flow,
      } satisfies StudyLocationState,
    });
  };
  const queueAction = nextDataset
    ? {
        label: `下一個學習集：${nextDataset.name}${nextInQueue?.cardIds ? `（${nextInQueue.cardIds.length} 張）` : ""}`,
        onClick: startNextInQueue,
      }
    : flow === "daily-learn"
      ? { label: "再學一輪", onClick: () => navigate("/daily-learn", { replace: true }) }
      : undefined;

  if (!dataset) {
    return (
      <div className="text-center py-12 text-gray-400 dark:text-gray-500">
        <p>找不到學習集</p>
      </div>
    );
  }

  if (isSessionComplete) {
    // Build nextAction when returnTo is defined and there's a next day
    const planAction =
      returnTo && returnTo.dayIndex + 1 < returnTo.totalDays
        ? {
            label: "學習下一天",
            onClick: () =>
              navigate(`/learn/${returnTo.datasetId}/session`, {
                state: { planType: "daily", dayIndex: returnTo.dayIndex + 1 },
              }),
          }
        : undefined;

    return (
      <SessionSummary
        result={sessionResult}
        onStudyAgain={() => {
          // Navigate back to setup to start a new session
          navigate(`/study/${datasetId}`, { replace: true });
        }}
        onGoHome={() => navigate("/", { replace: true })}
        nextAction={queueAction ?? planAction}
        uniqueCardCount={isMultiMode ? uniqueCardCount : undefined}
        modesCount={isMultiMode ? modesCount : undefined}
        motivation={motivation}
      />
    );
  }

  if (!currentCard) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-3">✨</div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-2">目前沒有待複習的卡片</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">所有卡片都已經複習完畢！</p>
        <div className="flex flex-col gap-3 max-w-xs mx-auto">
          {queueAction && (
            <button
              onClick={queueAction.onClick}
              className="px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
            >
              {queueAction.label}
            </button>
          )}
          <button
            onClick={() => navigate("/", { replace: true })}
            className="px-6 py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-semibold hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
          >
            回首頁
          </button>
        </div>
      </div>
    );
  }

  // Resolve mode label for display
  const modeLabel = isMultiMode && currentModeLabel ? MODE_LABELS[currentModeLabel] ?? currentModeLabel : undefined;

  return (
    <div className="flex flex-col" style={{ height: "calc(100dvh - 56px - 48px)" }}>
      {flow && (
        <div className="text-xs text-gray-500 dark:text-gray-400 mb-1" data-testid="flow-label">
          {FLOW_LABELS[flow]} · {dataset.name}
          {queue && queue.length > 0 && ` · 還有 ${queue.length} 個學習集`}
        </div>
      )}
      <ProgressBar current={currentIndex} total={totalCards} modeLabel={modeLabel} />

      <div key={currentIndex} className="slide-in flex-1 min-h-0" ref={swipeRef}>
        <Flashcard
          content={currentCard.flashcard}
          isFlipped={isFlipped}
          onFlip={flip}
          swipe={swipeState}
          showSwipeAssist={settings.showSwipeAssist}
        />
      </div>

      <RatingButtons onRate={rate} visible={isFlipped} />

      {/* Swipe hint (mobile) */}
      {settings.showSwipeAssist && (
        <div className="sm:hidden text-center mt-2 text-xs text-gray-400 dark:text-gray-500">
          ← 不會 · ↓ 還好 · → 記住了
        </div>
      )}

      {/* Keyboard hint (desktop only) */}
      <div className="hidden sm:block text-center mt-2 text-xs text-gray-400 dark:text-gray-500">
        空白鍵翻面 · 1 不會 · 2 還好 · 3 記住了 · 可拖曳卡片
      </div>
    </div>
  );
}
