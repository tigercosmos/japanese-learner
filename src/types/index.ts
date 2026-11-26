// ========== Dataset Types ==========

export type Category = "vocabulary" | "grammar" | "mix";

export interface VocabItem {
  id: string;
  japanese: string;
  hiragana: string;
  simple_chinese: string;
  full_explanation: string;
  examples?: ExampleSentence[];
}

export interface ExampleSentence {
  sentence: string; // Supports {kanji|reading} and 【grammar】 notation
  chinese: string;
  source?: { id: string; author: string }; // Tatoeba attribution
}

export interface GrammarItem {
  id: string;
  japanese: string;
  /** Pattern with explicit {kanji|reading} annotations and plain explanatory text. */
  annotated_japanese?: string;
  simple_chinese: string;
  full_explanation: string;
  examples: ExampleSentence[];
}

export type DataItem = VocabItem | GrammarItem;

/** Type guard: VocabItem has `hiragana`, GrammarItem does not */
export function isVocabItem(item: DataItem): item is VocabItem {
  return "hiragana" in item;
}

export interface Dataset<T extends DataItem = DataItem> {
  name: string;
  category: Category;
  level: string;
  data: T[];
}

export type VocabDataset = Dataset<VocabItem>;
export type GrammarDataset = Dataset<GrammarItem>;

// ========== Test Mode Types ==========

export type VocabTestMode = "kanji-to-chinese" | "hiragana-to-chinese" | "chinese-to-japanese" | "random";

export type GrammarTestMode =
  | "grammar-to-chinese"
  | "example-to-chinese"
  | "chinese-to-grammar"
  | "fill-in-grammar"
  | "random";

export type TestMode = VocabTestMode | GrammarTestMode;

export type ConcreteVocabTestMode = Exclude<VocabTestMode, "random">;
export type ConcreteGrammarTestMode = Exclude<GrammarTestMode, "random">;
export type ConcreteTestMode = ConcreteVocabTestMode | ConcreteGrammarTestMode;

export const CONCRETE_VOCAB_MODES: ConcreteVocabTestMode[] = [
  "kanji-to-chinese",
  "hiragana-to-chinese",
  "chinese-to-japanese",
];

export const CONCRETE_GRAMMAR_MODES: ConcreteGrammarTestMode[] = [
  "grammar-to-chinese",
  "example-to-chinese",
  "chinese-to-grammar",
  "fill-in-grammar",
];

export const VOCAB_TEST_MODES: { value: VocabTestMode; label: string; description: string }[] = [
  { value: "kanji-to-chinese", label: "漢字 → 中文", description: "看漢字，回想中文意思" },
  { value: "hiragana-to-chinese", label: "假名 → 中文", description: "看假名，回想中文意思" },
  { value: "chinese-to-japanese", label: "中文 → 日文", description: "看中文，回想日文寫法" },
  { value: "random", label: "隨機", description: "每張卡片隨機選擇模式" },
];

export const GRAMMAR_TEST_MODES: { value: GrammarTestMode; label: string; description: string }[] = [
  { value: "grammar-to-chinese", label: "文法 → 中文", description: "看文法句型，回想中文意思" },
  { value: "example-to-chinese", label: "例句 → 中文", description: "看例句（標記文法），回想中文意思" },
  { value: "chinese-to-grammar", label: "中文 → 文法", description: "看中文意思，回想日文文法" },
  { value: "fill-in-grammar", label: "填空 → 文法", description: "看挖空例句和中文翻譯，回想文法" },
  { value: "random", label: "隨機", description: "每張卡片隨機選擇模式" },
];

// ========== Mix Mode Types ==========

/** All 7 concrete modes + random, for mix datasets */
export const MIX_TEST_MODES: { value: string; label: string; description: string; group: "vocab" | "grammar" }[] = [
  { value: "kanji-to-chinese", label: "漢字 → 中文", description: "看漢字，回想中文意思", group: "vocab" },
  { value: "hiragana-to-chinese", label: "假名 → 中文", description: "看假名，回想中文意思", group: "vocab" },
  { value: "chinese-to-japanese", label: "中文 → 日文", description: "看中文，回想日文寫法", group: "vocab" },
  { value: "grammar-to-chinese", label: "文法 → 中文", description: "看文法句型，回想中文意思", group: "grammar" },
  { value: "example-to-chinese", label: "例句 → 中文", description: "看例句（標記文法），回想中文意思", group: "grammar" },
  { value: "chinese-to-grammar", label: "中文 → 文法", description: "看中文意思，回想日文文法", group: "grammar" },
  { value: "fill-in-grammar", label: "填空 → 文法", description: "看挖空例句和中文翻譯，回想文法", group: "grammar" },
];

export const MIX_DEFAULT_MODES: string[] = ["kanji-to-chinese", "grammar-to-chinese"];

export const VOCAB_MODE_VALUES = new Set<string>(["kanji-to-chinese", "hiragana-to-chinese", "chinese-to-japanese"]);
export const GRAMMAR_MODE_VALUES = new Set<string>(["grammar-to-chinese", "example-to-chinese", "chinese-to-grammar", "fill-in-grammar"]);

// ========== Flashcard Types ==========

export interface FlashcardContent {
  front: {
    primary: string;
    secondary?: string;
  };
  back: {
    primary: string;
    secondary?: string;
    detail?: string;
    /** Japanese text to display and speak on the back face */
    pronunciation?: string;
    /** When true, render a speak button next to back.secondary (treats secondary as Japanese) */
    secondaryIsJapanese?: boolean;
  };
}

// ========== SM-2 Progress Types ==========

export type Rating = "again" | "hard" | "good";

export const RATING_CONFIG: Record<Rating, { label: string; quality: number; color: string }> = {
  again: { label: "不會", quality: 1, color: "bg-red-500 hover:bg-red-600" },
  hard: { label: "還好", quality: 3, color: "bg-amber-500 hover:bg-amber-600" },
  good: { label: "記住了", quality: 5, color: "bg-emerald-500 hover:bg-emerald-600" },
};

export interface CardProgress {
  cardId: string;
  datasetId: string;
  easeFactor: number;    // default 2.5, min 1.3
  interval: number;      // days until next review
  repetitions: number;   // consecutive correct count
  nextReview: string;    // ISO date string
  lastRating: Rating;
}

export interface ProgressStore {
  [cardId: string]: CardProgress;
}

// ========== Activity Log (daily review counts) ==========

export interface DayActivity {
  reviews: number;
  good: number;
  hard: number;
  again: number;
}

/** Keyed by local date "YYYY-MM-DD" */
export interface ActivityStore {
  [date: string]: DayActivity;
}

/** Mastery thresholds (percent) that trigger a milestone celebration */
export const MASTERY_MILESTONES = [25, 50, 75, 100] as const;

/** One dataset to study next in a chained session (今日複習 / 弱點複習) */
export interface QueueEntry {
  datasetId: string;
  /** When set, only these cards are studied (weak-spot review); otherwise all due cards */
  cardIds?: string[];
}

export type SessionFlow = "today" | "weak" | "daily-learn";

// ========== Daily Learn (主動學習) ==========

export interface CardRef {
  datasetId: string;
  cardId: string;
}

export interface DailyLearnRound {
  vocab: CardRef[];
  grammar: CardRef[];
  /** Set once the user has browsed every card in the round */
  completed: boolean;
}

export interface DailyLearnConfig {
  /** Dataset levels to draw new cards from, e.g. ["N5", "N4"]; empty = not configured */
  levels: string[];
  vocabPerRound: number;
  grammarPerRound: number;
}

export interface DailyLearnStore {
  config: DailyLearnConfig;
  /** Rounds per local date "YYYY-MM-DD" */
  days: { [date: string]: DailyLearnRound[] };
  /** "datasetId/cardId" of every card ever assigned to a round, so it is never picked again */
  assigned: string[];
}

export const DAILY_LEARN_DEFAULT_CONFIG: DailyLearnConfig = { levels: [], vocabPerRound: 10, grammarPerRound: 5 };

export interface SessionResult {
  total: number;
  good: number;
  hard: number;
  again: number;
  cards: { cardId: string; rating: Rating; mode?: string }[];
}

// ========== Study Plan Types ==========

export interface StudyPlan {
  datasetId: string;
  totalDays: number;     // 0 = "all at once"
  cardIds: string[][];   // [day0cardIds, day1cardIds, ...]
  createdAt: string;     // ISO date
}

export interface LearnPosition {
  datasetId: string;
  planType: "all" | "daily";
  dayIndex: number;      // 0 for "all" mode
  cardIndex: number;
  updatedAt: string;     // ISO date
}

// ========== Custom Data Store ==========

export interface CustomDataStore {
  /** All user-managed datasets (both user-created and copied-from-builtin) */
  datasets: Record<string, Dataset>;
}

// ========== Dataset Metadata (for listing) ==========

export type SessionType = "due" | "random" | "specific";

export interface DatasetMeta {
  id: string;             // filename-derived identifier
  name: string;
  category: Category;
  level: string;
  totalCards: number;
  dueCards: number;
  learnedCards: number;   // cards reviewed at least once
  masteredCards: number;  // cards with repetitions >= 3
}
