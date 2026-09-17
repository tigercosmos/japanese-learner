import type { CardRef, DailyLearnRound, DailyLearnStore, DataItem, ProgressStore } from "../types";
import { isVocabItem } from "../types";
import { parseProgressKey } from "./storage";
import { localDateKey } from "./activity";

interface DatasetLike {
  id: string;
  level: string;
  category: string;
  data: DataItem[];
}

export const VOCAB_PER_ROUND_OPTIONS = [5, 10, 15, 20];
export const GRAMMAR_PER_ROUND_OPTIONS = [3, 5, 8, 10];

export function cardRefKey(ref: CardRef): string {
  return `${ref.datasetId}/${ref.cardId}`;
}

/** JLPT levels from easiest (N5) to hardest (N1); other levels sort after them alphabetically. */
export function compareLevels(a: string, b: string): number {
  const na = /^N(\d)$/i.exec(a);
  const nb = /^N(\d)$/i.exec(b);
  if (na && nb) return Number(nb[1]) - Number(na[1]);
  if (na) return -1;
  if (nb) return 1;
  return a.localeCompare(b);
}

/** Every card id that has any progress entry (plain or composite key). */
function reviewedCardIds(progress: ProgressStore): Set<string> {
  const ids = new Set<string>();
  for (const key of Object.keys(progress)) ids.add(parseProgressKey(key).cardId);
  return ids;
}

/**
 * Pick the next `count` never-seen cards of one kind from datasets in the chosen
 * levels. Datasets are visited from easiest level to hardest and cards in file
 * order, so the sequence works like a curriculum. Cards that already have review
 * progress or were assigned to an earlier round are skipped.
 */
export function pickNewCards(
  datasets: DatasetLike[],
  progress: ProgressStore,
  assigned: Set<string>,
  levels: string[],
  kind: "vocab" | "grammar",
  count: number,
): CardRef[] {
  if (count <= 0 || levels.length === 0) return [];
  const reviewed = reviewedCardIds(progress);
  const levelSet = new Set(levels);
  const candidates = datasets
    .filter((ds) => levelSet.has(ds.level))
    .sort((a, b) => compareLevels(a.level, b.level) || a.id.localeCompare(b.id));

  const picked: CardRef[] = [];
  for (const ds of candidates) {
    for (const item of ds.data) {
      const isVocab = isVocabItem(item);
      if ((kind === "vocab") !== isVocab) continue;
      const ref = { datasetId: ds.id, cardId: item.id };
      if (reviewed.has(item.id) || assigned.has(cardRefKey(ref))) continue;
      picked.push(ref);
      if (picked.length >= count) return picked;
    }
  }
  return picked;
}

/** Number of unseen cards still available per kind for the configured levels. */
export function countRemaining(
  datasets: DatasetLike[],
  progress: ProgressStore,
  store: DailyLearnStore,
): { vocab: number; grammar: number } {
  const assigned = new Set(store.assigned);
  return {
    vocab: pickNewCards(datasets, progress, assigned, store.config.levels, "vocab", Infinity).length,
    grammar: pickNewCards(datasets, progress, assigned, store.config.levels, "grammar", Infinity).length,
  };
}

/**
 * Append a new round for `date`. Returns the updated store, or null when there
 * are no unseen cards left for the configured levels.
 */
export function addRound(
  store: DailyLearnStore,
  datasets: DatasetLike[],
  progress: ProgressStore,
  date: string = localDateKey(),
): DailyLearnStore | null {
  const assigned = new Set(store.assigned);
  const vocab = pickNewCards(datasets, progress, assigned, store.config.levels, "vocab", store.config.vocabPerRound);
  const grammar = pickNewCards(datasets, progress, assigned, store.config.levels, "grammar", store.config.grammarPerRound);
  if (vocab.length === 0 && grammar.length === 0) return null;

  const round: DailyLearnRound = { vocab, grammar, completed: false };
  const refs = [...vocab, ...grammar].map(cardRefKey);
  return {
    ...store,
    days: { ...store.days, [date]: [...(store.days[date] ?? []), round] },
    assigned: [...store.assigned, ...refs],
  };
}

export function markRoundCompleted(store: DailyLearnStore, date: string, roundIndex: number): DailyLearnStore {
  const rounds = store.days[date] ?? [];
  if (!rounds[roundIndex]) return store;
  const updated = rounds.map((r, i) => (i === roundIndex ? { ...r, completed: true } : r));
  return { ...store, days: { ...store.days, [date]: updated } };
}

export interface DailyLearnSummary {
  configured: boolean;
  rounds: number;
  completedRounds: number;
  vocabToday: number;
  grammarToday: number;
  /** Index of the first round not yet browsed, or undefined when all are done */
  pendingRoundIndex?: number;
}

export function summarizeDay(store: DailyLearnStore, date: string = localDateKey()): DailyLearnSummary {
  const rounds = store.days[date] ?? [];
  const pending = rounds.findIndex((r) => !r.completed);
  return {
    configured: store.config.levels.length > 0,
    rounds: rounds.length,
    completedRounds: rounds.filter((r) => r.completed).length,
    vocabToday: rounds.reduce((n, r) => n + r.vocab.length, 0),
    grammarToday: rounds.reduce((n, r) => n + r.grammar.length, 0),
    pendingRoundIndex: pending === -1 ? undefined : pending,
  };
}

/** Group a round's cards by dataset for a chained test session (vocab first, then grammar). */
export function roundToQueue(round: DailyLearnRound): { datasetId: string; cardIds: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const ref of [...round.vocab, ...round.grammar]) {
    const list = groups.get(ref.datasetId) ?? [];
    list.push(ref.cardId);
    groups.set(ref.datasetId, list);
  }
  return [...groups.entries()].map(([datasetId, cardIds]) => ({ datasetId, cardIds }));
}
