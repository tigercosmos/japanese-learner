import { useCallback, useState } from "react";
import type { DailyLearnConfig, DailyLearnStore, DataItem, ProgressStore } from "../types";
import { loadDailyLearn, saveDailyLearn } from "../lib/storage";
import { addRound, markRoundCompleted } from "../lib/dailyLearn";

interface DatasetLike {
  id: string;
  level: string;
  category: string;
  data: DataItem[];
}

export function useDailyLearn() {
  const [store, setStore] = useState<DailyLearnStore>(() => loadDailyLearn());

  const persist = useCallback((next: DailyLearnStore) => {
    saveDailyLearn(next);
    setStore(next);
  }, []);

  const updateConfig = useCallback(
    (patch: Partial<DailyLearnConfig>) => {
      persist({ ...store, config: { ...store.config, ...patch } });
    },
    [store, persist],
  );

  /** Returns the index of the new round, or -1 when no unseen cards remain. */
  const startNewRound = useCallback(
    (datasets: DatasetLike[], progress: ProgressStore, date: string): number => {
      const next = addRound(store, datasets, progress, date);
      if (!next) return -1;
      persist(next);
      return (next.days[date]?.length ?? 1) - 1;
    },
    [store, persist],
  );

  const completeRound = useCallback(
    (date: string, roundIndex: number) => {
      persist(markRoundCompleted(store, date, roundIndex));
    },
    [store, persist],
  );

  return { store, updateConfig, startNewRound, completeRound };
}
