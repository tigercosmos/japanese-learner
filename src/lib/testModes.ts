import type { Category } from "../types";
import { VOCAB_TEST_MODES, GRAMMAR_TEST_MODES, MIX_TEST_MODES, MIX_DEFAULT_MODES } from "../types";
import { loadTestModes } from "./storage";

/** Test mode options applicable to a dataset category */
export function getModeOptions(category: Category) {
  return category === "mix" ? MIX_TEST_MODES : category === "vocabulary" ? VOCAB_TEST_MODES : GRAMMAR_TEST_MODES;
}

/**
 * Resolve the user's saved test mode(s) for a category, falling back to the
 * category default when nothing valid is saved. Mirrors SetupPage's default logic
 * so sessions started from elsewhere (learn mode, home page) use the same modes.
 */
export function resolveSavedModes(category: Category): string | string[] {
  const options = getModeOptions(category);
  const defaults: string[] = category === "mix" ? MIX_DEFAULT_MODES : [options[0].value];
  const asValue = (arr: string[]): string | string[] => (arr.length === 1 ? arr[0] : arr);

  const saved = loadTestModes(category);
  if (saved == null) return asValue(defaults);
  if (Array.isArray(saved)) {
    const valid = saved.filter((s) => options.some((m) => m.value === s));
    return valid.length === 0 ? asValue(defaults) : asValue(valid);
  }
  return options.some((m) => m.value === saved) ? saved : asValue(defaults);
}
