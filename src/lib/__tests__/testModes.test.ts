import { describe, it, expect, beforeEach } from "vitest";
import { resolveSavedModes } from "../testModes";
import { saveTestModes } from "../storage";
import { MIX_DEFAULT_MODES } from "../../types";

describe("resolveSavedModes", () => {
  beforeEach(() => localStorage.clear());

  it("falls back to category defaults when nothing is saved", () => {
    expect(resolveSavedModes("vocabulary")).toBe("kanji-to-chinese");
    expect(resolveSavedModes("grammar")).toBe("grammar-to-chinese");
    expect(resolveSavedModes(" mix".trim() as "mix")).toEqual(MIX_DEFAULT_MODES);
  });

  it("returns a saved single mode or array", () => {
    saveTestModes("vocabulary", "chinese-to-japanese");
    expect(resolveSavedModes("vocabulary")).toBe("chinese-to-japanese");
    saveTestModes("grammar", ["grammar-to-chinese", "fill-in-grammar"]);
    expect(resolveSavedModes("grammar")).toEqual(["grammar-to-chinese", "fill-in-grammar"]);
  });

  it("drops invalid saved modes and collapses a single survivor to a string", () => {
    saveTestModes("vocabulary", ["bogus", "hiragana-to-chinese"]);
    expect(resolveSavedModes("vocabulary")).toBe("hiragana-to-chinese");
    saveTestModes("grammar", "bogus");
    expect(resolveSavedModes("grammar")).toBe("grammar-to-chinese");
  });
});
