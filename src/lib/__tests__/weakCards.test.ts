import { describe, it, expect } from "vitest";
import { getWeakCards, groupWeakCardsByDataset } from "../weakCards";
import type { CardProgress, DataItem, ProgressStore } from "../../types";

const item = (id: string): DataItem => ({ id, japanese: "x", hiragana: "x", simple_chinese: "x", full_explanation: "x" });
const prog = (cardId: string, datasetId: string, easeFactor: number, lastRating: CardProgress["lastRating"]): CardProgress => ({
  cardId, datasetId, easeFactor, interval: 1, repetitions: 1, nextReview: "2025-01-01", lastRating,
});

const datasets = [
  { id: "a", data: [item("a1"), item("a2"), item("a3")] },
  { id: "b", data: [item("b1")] },
];

describe("getWeakCards", () => {
  it("returns cards failed last time or with low ease, weakest first", () => {
    const progress: ProgressStore = {
      a1: prog("a1", "a", 2.5, "again"),
      a2: prog("a2", "a", 2.0, "good"),
      a3: prog("a3", "a", 2.2, "good"),
      b1: prog("b1", "b", 1.3, "again"),
    };
    const weak = getWeakCards(datasets, progress);
    expect(weak.map((w) => w.cardId)).toEqual(["b1", "a1", "a2"]);
    expect(weak[2].easeFactor).toBe(2.0);
  });

  it("merges multi-mode composite keys into one card using the lowest ease", () => {
    const progress: ProgressStore = {
      "a1::kanji-to-chinese": prog("a1", "a", 2.5, "good"),
      "a1::chinese-to-japanese": prog("a1", "a", 1.4, "again"),
    };
    const weak = getWeakCards(datasets, progress);
    expect(weak).toHaveLength(1);
    expect(weak[0]).toEqual({ cardId: "a1", datasetId: "a", easeFactor: 1.4, failedLast: true });
  });

  it("skips progress for cards or datasets that no longer exist", () => {
    const progress: ProgressStore = {
      gone: prog("gone", "a", 1.3, "again"),
      a1: prog("a1", "deleted-ds", 1.3, "again"),
    };
    expect(getWeakCards(datasets, progress)).toEqual([]);
  });
});

describe("groupWeakCardsByDataset", () => {
  it("takes the weakest N and groups them by dataset in order", () => {
    const cards = [
      { cardId: "b1", datasetId: "b", easeFactor: 1.3, failedLast: true },
      { cardId: "a1", datasetId: "a", easeFactor: 1.4, failedLast: true },
      { cardId: "a2", datasetId: "a", easeFactor: 1.5, failedLast: false },
      { cardId: "b2", datasetId: "b", easeFactor: 1.6, failedLast: false },
    ];
    expect(groupWeakCardsByDataset(cards, 3)).toEqual([
      { datasetId: "b", cardIds: ["b1"] },
      { datasetId: "a", cardIds: ["a1", "a2"] },
    ]);
  });
});
