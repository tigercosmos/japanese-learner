import { expect, it } from "vitest";
import n3 from "../../../data/n3_vocab.json";
import n4 from "../../../data/n4_vocab.json";
import n5 from "../../../data/n5_vocab.json";
import type { VocabItem } from "../../types";
import { parseGrammarSentence } from "../grammar";
import { hasKanji } from "../furigana";

it("provides translated, fully annotated examples for all built-in vocabulary", () => {
  const words: VocabItem[] = [...n3.data, ...n4.data, ...n5.data];

  for (const word of words) {
    const examples = word.examples ?? [];
    expect(examples.length, word.id).toBeGreaterThan(0);
    for (const example of examples) {
      expect(example.chinese, word.id).toMatch(/\p{Script=Han}/u);
      expect(example.chinese, word.id).not.toMatch(/[ぁ-ゖァ-ヺ]/);

      const parts = parseGrammarSentence(example.sentence);
      expect(parts.length, word.id).toBeGreaterThan(0);
      for (const part of parts.filter((part) => hasKanji(part.text))) {
        expect(part.reading, `${word.id}: ${part.text}`).toMatch(/^[ぁ-ゖー]+$/);
      }
    }
  }
});
