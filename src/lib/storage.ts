import type { ProgressStore, StudyPlan, LearnPosition, CustomDataStore, Category, ActivityStore, Rating, DailyLearnStore } from "../types";
import { DAILY_LEARN_DEFAULT_CONFIG } from "../types";
import { localDateKey } from "./activity";
import type { SyncMetadata } from "./google/syncTypes";
import { SYNC_META_KEY } from "./google/syncTypes";

const PROGRESS_KEY = "jp-learner:progress";
const SETTINGS_KEY = "jp-learner:settings";
const CUSTOM_DATA_KEY = "jp-learner:custom-data";
const ACTIVITY_KEY = "jp-learner:activity";
const MILESTONES_KEY = "jp-learner:milestones";
const DAILY_LEARN_KEY = "jp-learner:daily-learn";

// ========== Progress ==========

export function loadProgress(): ProgressStore {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress: ProgressStore): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  notifySyncNeeded();
}

// ========== Settings ==========

export interface AppSettings {
  defaultSessionSize: number;
  showSwipeAssist: boolean;
  showFurigana: boolean;
  /** Target number of card reviews per day */
  dailyGoal: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  defaultSessionSize: 20,
  showSwipeAssist: true,
  showFurigana: false,
  dailyGoal: 20,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  notifySyncNeeded();
}

// ========== Activity Log ==========

export function loadActivity(): ActivityStore {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveActivity(store: ActivityStore): void {
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(store));
  notifySyncNeeded();
}

/** Record one card review in today's activity entry. */
export function recordReview(rating: Rating, date: string = localDateKey()): ActivityStore {
  const store = loadActivity();
  const day = store[date] ?? { reviews: 0, good: 0, hard: 0, again: 0 };
  store[date] = { ...day, reviews: day.reviews + 1, [rating]: day[rating] + 1 };
  saveActivity(store);
  return store;
}

// ========== Daily Learn (主動學習) ==========

export function emptyDailyLearnStore(): DailyLearnStore {
  return { config: { ...DAILY_LEARN_DEFAULT_CONFIG }, days: {}, assigned: [] };
}

export function loadDailyLearn(): DailyLearnStore {
  try {
    const raw = localStorage.getItem(DAILY_LEARN_KEY);
    if (!raw) return emptyDailyLearnStore();
    const parsed = JSON.parse(raw) as Partial<DailyLearnStore>;
    return {
      config: { ...DAILY_LEARN_DEFAULT_CONFIG, ...(parsed.config ?? {}) },
      days: parsed.days ?? {},
      assigned: parsed.assigned ?? [],
    };
  } catch {
    return emptyDailyLearnStore();
  }
}

export function saveDailyLearn(store: DailyLearnStore): void {
  localStorage.setItem(DAILY_LEARN_KEY, JSON.stringify(store));
  notifySyncNeeded();
}

// ========== Mastery Milestones (celebrated thresholds per dataset) ==========

export type MilestoneStore = Record<string, number[]>;

export function loadMilestones(): MilestoneStore {
  try {
    const raw = localStorage.getItem(MILESTONES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function markMilestoneReached(datasetId: string, threshold: number): void {
  const store = loadMilestones();
  const reached = new Set(store[datasetId] ?? []);
  reached.add(threshold);
  store[datasetId] = [...reached].sort((a, b) => a - b);
  localStorage.setItem(MILESTONES_KEY, JSON.stringify(store));
}

// ========== Progress Key Helpers (multi-mode) ==========

export function makeProgressKey(cardId: string, mode?: string): string {
  return mode ? `${cardId}::${mode}` : cardId;
}

export function parseProgressKey(key: string): { cardId: string; mode?: string } {
  const idx = key.indexOf("::");
  if (idx === -1) return { cardId: key };
  return { cardId: key.slice(0, idx), mode: key.slice(idx + 2) };
}

// ========== Test Mode Preference ==========

const TEST_MODE_KEY = "jp-learner:test-mode";

export function loadTestModes(category: Category): string | string[] | null {
  try {
    const raw = localStorage.getItem(TEST_MODE_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw);
    const val = stored[category];
    if (val == null) return null;
    // Backward compatible: old string values still load correctly
    return val;
  } catch {
    return null;
  }
}

export function saveTestModes(category: Category, modes: string | string[]): void {
  try {
    const raw = localStorage.getItem(TEST_MODE_KEY);
    const stored = raw ? JSON.parse(raw) : {};
    stored[category] = modes;
    localStorage.setItem(TEST_MODE_KEY, JSON.stringify(stored));
    notifySyncNeeded();
  } catch {
    // ignore
  }
}

/** @deprecated Use loadTestModes instead */
export const loadTestMode = (category: Category): string | null => {
  const val = loadTestModes(category);
  if (Array.isArray(val)) return val[0] ?? null;
  return val;
};

/** @deprecated Use saveTestModes instead */
export const saveTestMode = (category: Category, mode: string): void => {
  saveTestModes(category, mode);
};

// ========== Study Plan ==========

function studyPlanKey(datasetId: string): string {
  return `jp-learner:study-plan-${datasetId}`;
}

export function loadStudyPlan(datasetId: string): StudyPlan | null {
  try {
    const raw = localStorage.getItem(studyPlanKey(datasetId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStudyPlan(plan: StudyPlan): void {
  localStorage.setItem(studyPlanKey(plan.datasetId), JSON.stringify(plan));
  notifySyncNeeded();
}

export function clearStudyPlan(datasetId: string): void {
  localStorage.removeItem(studyPlanKey(datasetId));
  notifySyncNeeded();
}

// ========== Learn Position ==========

function learnPositionKey(datasetId: string): string {
  return `jp-learner:learn-position-${datasetId}`;
}

function isValidLearnPosition(value: unknown): value is LearnPosition {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.datasetId === "string" &&
    (v.planType === "all" || v.planType === "daily") &&
    typeof v.dayIndex === "number" &&
    Number.isInteger(v.dayIndex) &&
    v.dayIndex >= 0 &&
    typeof v.cardIndex === "number" &&
    Number.isInteger(v.cardIndex) &&
    v.cardIndex >= 0 &&
    typeof v.updatedAt === "string"
  );
}

export function loadLearnPosition(datasetId: string): LearnPosition | null {
  try {
    const raw = localStorage.getItem(learnPositionKey(datasetId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidLearnPosition(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLearnPosition(position: LearnPosition): void {
  localStorage.setItem(learnPositionKey(position.datasetId), JSON.stringify(position));
}

export function clearLearnPosition(datasetId: string): void {
  localStorage.removeItem(learnPositionKey(datasetId));
}

// ========== Custom Data ==========

const customDataListeners = new Set<() => void>();
let customDataVersion = 0;

export function subscribeCustomData(cb: () => void): () => void {
  customDataListeners.add(cb);
  return () => customDataListeners.delete(cb);
}

export function getCustomDataSnapshot(): number {
  return customDataVersion;
}

function notifyCustomDataChange(): void {
  customDataVersion++;
  customDataListeners.forEach((fn) => fn());
}

export function loadCustomData(): CustomDataStore {
  try {
    const raw = localStorage.getItem(CUSTOM_DATA_KEY);
    return raw ? JSON.parse(raw) : { datasets: {} };
  } catch {
    return { datasets: {} };
  }
}

export function saveCustomData(store: CustomDataStore): void {
  localStorage.setItem(CUSTOM_DATA_KEY, JSON.stringify(store));
  notifyCustomDataChange();
  notifySyncNeeded();
}

export function generateId(prefix: string): string {
  const ts = Date.now();
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${ts}-${rand}`;
}

// ========== Sync Notification ==========

const syncListeners = new Set<() => void>();

export function subscribeSyncNeeded(cb: () => void): () => void {
  syncListeners.add(cb);
  return () => syncListeners.delete(cb);
}

export function notifySyncNeeded(): void {
  syncListeners.forEach((fn) => {
    try { fn(); } catch { /* listener errors must not break callers */ }
  });
}

// ========== Sync Metadata ==========

export function loadSyncMetadata(): SyncMetadata | null {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSyncMetadata(meta: SyncMetadata): void {
  localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
}

export function clearSyncMetadata(): void {
  localStorage.removeItem(SYNC_META_KEY);
}

// ========== Study Plan Key Enumeration (for sync) ==========

export const STUDY_PLAN_PREFIX = "jp-learner:study-plan-";

export function getAllStudyPlanKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(STUDY_PLAN_PREFIX)) keys.push(key);
  }
  return keys;
}

export function getDatasetIdFromPlanKey(key: string): string {
  return key.slice(STUDY_PLAN_PREFIX.length);
}

// ========== Raw localStorage Keys (for sync engine) ==========

export const STORAGE_KEYS = {
  progress: PROGRESS_KEY,
  settings: SETTINGS_KEY,
  customData: CUSTOM_DATA_KEY,
  testMode: TEST_MODE_KEY,
  activity: ACTIVITY_KEY,
  dailyLearn: DAILY_LEARN_KEY,
} as const;
