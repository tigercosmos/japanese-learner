import type { DataItem, ProgressStore } from "../types";
import { parseProgressKey } from "./storage";

/**
 * Ease factor below which a card is considered a weak spot.
 * SM-2 starts at 2.5; one "again" drops it to 1.96, and each later "good"
 * adds 0.1 — so a card stays weak until it has been recovered a couple of times.
 */
export const WEAK_EASE_THRESHOLD = 2.1;

/** Cards per "weak spot" review session */
export const WEAK_SESSION_LIMIT = 20;

export interface WeakCard {
  cardId: string;
  datasetId: string;
  /** Lowest ease factor across all modes of this card */
  easeFactor: number;
  failedLast: boolean;
}

interface DatasetLike {
  id: string;
  data: DataItem[];
}

/**
 * Cards the user keeps getting wrong: last rating was "again" or the ease
 * factor has dropped below the threshold in any test mode. Sorted weakest first.
 */
export function getWeakCards(datasets: DatasetLike[], progress: ProgressStore): WeakCard[] {
  const itemsByDataset = new Map(datasets.map((ds) => [ds.id, new Set(ds.data.map((it) => it.id))]));
  const byCard = new Map<string, WeakCard>();

  for (const [key, p] of Object.entries(progress)) {
    const { cardId } = parseProgressKey(key);
    const items = itemsByDataset.get(p.datasetId);
    if (!items || !items.has(cardId)) continue;

    const failedLast = p.lastRating === "again";
    const weak = failedLast || p.easeFactor < WEAK_EASE_THRESHOLD;
    if (!weak) continue;

    const existing = byCard.get(cardId);
    if (!existing) {
      byCard.set(cardId, { cardId, datasetId: p.datasetId, easeFactor: p.easeFactor, failedLast });
    } else {
      existing.easeFactor = Math.min(existing.easeFactor, p.easeFactor);
      existing.failedLast = existing.failedLast || failedLast;
    }
  }

  return [...byCard.values()].sort((a, b) => {
    if (a.failedLast !== b.failedLast) return a.failedLast ? -1 : 1;
    return a.easeFactor - b.easeFactor;
  });
}

/** Group the weakest `limit` cards by dataset, preserving weakest-first order within each group. */
export function groupWeakCardsByDataset(cards: WeakCard[], limit: number): { datasetId: string; cardIds: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const card of cards.slice(0, limit)) {
    const list = groups.get(card.datasetId) ?? [];
    list.push(card.cardId);
    groups.set(card.datasetId, list);
  }
  return [...groups.entries()].map(([datasetId, cardIds]) => ({ datasetId, cardIds }));
}
