import { describe, it, expect } from "vitest";
import {
  compareLevels,
  pickNewCards,
  addRound,
  markRoundCompleted,
  summarizeDay,
  roundToQueue,
  countRemaining,
} from "../dailyLearn";
import type { DailyLearnStore, DataItem, ProgressStore } from "../../types";

const vocab = (id: string): DataItem => ({ id, japanese: "x", hiragana: "x", simple_chinese: "x", full_explanation: "x" });
const grammar = (id: string): DataItem => ({ id, japanese: "x", simple_chinese: "x", full_explanation: "x", examples: [] });

const datasets = [
  { id: "n4-vocab", level: "N4", category: "vocabulary", data: [vocab("v4a"), vocab("v4b")] },
  { id: "n5-vocab", level: "N5", category: "vocabulary", data: [vocab("v5a"), vocab("v5b"), vocab("v5c")] },
  { id: "n5-grammar", level: "N5", category: "grammar", data: [grammar("g5a"), grammar("g5b")] },
  { id: "n5-mix", level: "N5", category: "mix", data: [vocab("mv"), grammar("mg")] },
  { id: "n3-vocab", level: "N3", category: "vocabulary", data: [vocab("v3a")] },
];

const storeWith = (levels: string[], vocabPerRound = 2, grammarPerRound = 1): DailyLearnStore => ({
  config: { levels, vocabPerRound, grammarPerRound },
  days: {},
  assigned: [],
});

describe("compareLevels", () => {
  it("orders JLPT levels easiest first and other levels after", () => {
    expect(["N3", "T1", "N5", "A", "N4"].sort(compareLevels)).toEqual(["N5", "N4", "N3", "A", "T1"]);
  });
});

describe("pickNewCards", () => {
  it("walks easiest level first, in file order, across vocab and mix datasets", () => {
    const picked = pickNewCards(datasets, {}, new Set(), ["N4", "N5"], "vocab", 5);
    expect(picked.map((r) => r.cardId)).toEqual(["mv", "v5a", "v5b", "v5c", "v4a"]);
  });

  it("only picks grammar items for the grammar kind", () => {
    const picked = pickNewCards(datasets, {}, new Set(), ["N5"], "grammar", 10);
    expect(picked.map((r) => r.cardId)).toEqual(["g5a", "g5b", "mg"]);
  });

  it("skips cards with review progress (any key form) and already-assigned cards", () => {
    const progress: ProgressStore = {
      "v5a": { cardId: "v5a", datasetId: "n5-vocab", easeFactor: 2.5, interval: 1, repetitions: 1, nextReview: "2025-01-01", lastRating: "good" },
      "v5b::kanji-to-chinese": { cardId: "v5b", datasetId: "n5-vocab", easeFactor: 2.5, interval: 1, repetitions: 1, nextReview: "2025-01-01", lastRating: "good" },
    };
    const picked = pickNewCards(datasets, progress, new Set(["n5-mix/mv"]), ["N5"], "vocab", 10);
    expect(picked.map((r) => r.cardId)).toEqual(["v5c"]);
  });

  it("returns nothing without levels or count", () => {
    expect(pickNewCards(datasets, {}, new Set(), [], "vocab", 5)).toEqual([]);
    expect(pickNewCards(datasets, {}, new Set(), ["N5"], "vocab", 0)).toEqual([]);
  });
});

describe("addRound / markRoundCompleted / summarizeDay", () => {
  it("appends rounds and never reuses a card", () => {
    const s1 = addRound(storeWith(["N5"]), datasets, {}, "2025-06-15")!;
    expect(s1.days["2025-06-15"]).toHaveLength(1);
    expect(s1.days["2025-06-15"][0].vocab.map((r) => r.cardId)).toEqual(["mv", "v5a"]);
    expect(s1.days["2025-06-15"][0].grammar.map((r) => r.cardId)).toEqual(["g5a"]);
    expect(s1.assigned).toEqual(["n5-mix/mv", "n5-vocab/v5a", "n5-grammar/g5a"]);

    const s2 = addRound(s1, datasets, {}, "2025-06-15")!;
    expect(s2.days["2025-06-15"]).toHaveLength(2);
    expect(s2.days["2025-06-15"][1].vocab.map((r) => r.cardId)).toEqual(["v5b", "v5c"]);
    expect(s2.days["2025-06-15"][1].grammar.map((r) => r.cardId)).toEqual(["g5b"]);

    const s3 = addRound(s2, datasets, {}, "2025-06-16")!;
    expect(s3.days["2025-06-16"][0].vocab).toEqual([]);
    expect(s3.days["2025-06-16"][0].grammar.map((r) => r.cardId)).toEqual(["mg"]);

    expect(addRound(s3, datasets, {}, "2025-06-16")).toBeNull();
    expect(countRemaining(datasets, {}, s3)).toEqual({ vocab: 0, grammar: 0 });
  });

  it("summarizes today's rounds and the first pending one", () => {
    let s = addRound(storeWith(["N5"]), datasets, {}, "2025-06-15")!;
    s = addRound(s, datasets, {}, "2025-06-15")!;
    expect(summarizeDay(s, "2025-06-15")).toEqual({
      configured: true, rounds: 2, completedRounds: 0, vocabToday: 4, grammarToday: 2, pendingRoundIndex: 0,
    });
    s = markRoundCompleted(s, "2025-06-15", 0);
    expect(summarizeDay(s, "2025-06-15").pendingRoundIndex).toBe(1);
    s = markRoundCompleted(s, "2025-06-15", 1);
    expect(summarizeDay(s, "2025-06-15")).toMatchObject({ completedRounds: 2, pendingRoundIndex: undefined });
    expect(summarizeDay(s, "2025-06-16")).toMatchObject({ rounds: 0, configured: true });
    expect(markRoundCompleted(s, "2025-06-15", 9)).toBe(s);
  });
});

describe("roundToQueue", () => {
  it("groups a round by dataset, vocab first", () => {
    const round = {
      vocab: [{ datasetId: "a", cardId: "v1" }, { datasetId: "b", cardId: "v2" }, { datasetId: "a", cardId: "v3" }],
      grammar: [{ datasetId: "c", cardId: "g1" }, { datasetId: "a", cardId: "g2" }],
      completed: false,
    };
    expect(roundToQueue(round)).toEqual([
      { datasetId: "a", cardIds: ["v1", "v3", "g2"] },
      { datasetId: "b", cardIds: ["v2"] },
      { datasetId: "c", cardIds: ["g1"] },
    ]);
  });
});
