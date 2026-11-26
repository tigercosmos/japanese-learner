import type { VocabItem, GrammarItem, DataItem, Category, ExampleSentence } from "../types";
import { isVocabItem } from "../types";
import { parseGrammarSentence, toSpeechText } from "../lib/grammar";
import Furigana from "./Furigana";
import GrammarHighlight from "./GrammarHighlight";
import SpeakButton from "./SpeakButton";

interface LearnCardProps {
  item: DataItem;
  category: Category;
  alwaysShowFurigana?: boolean;
}

function LearnExamples({ examples, alwaysShowFurigana }: {
  examples?: ExampleSentence[];
  alwaysShowFurigana?: boolean;
}) {
  if (!examples?.length) return null;

  return (
    <>
      <div className="border-t border-gray-100 dark:border-gray-700" />
      <div className="space-y-3">
        <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">例句</div>
        {examples.map((ex, i) => {
          const speakable = toSpeechText(ex.sentence);
          return (
            <div key={i} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
              <div className="flex items-center gap-1.5">
                <div className="text-base text-gray-900 dark:text-gray-50 leading-relaxed flex-1 min-w-0">
                  <GrammarHighlight sentence={ex.sentence} mode="highlight" alwaysShowFurigana={alwaysShowFurigana} />
                </div>
                <SpeakButton text={speakable} size="sm" label={speakable} />
              </div>
              {ex.chinese && <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{ex.chinese}</div>}
            </div>
          );
        })}
      </div>
    </>
  );
}

function VocabLearnCard({ item }: { item: VocabItem }) {
  // Older custom copies may still have a sentence appended to the explanation.
  const detail = item.full_explanation ?? "";
  const example = item.examples === undefined
    ? /(^|[。\n])\s*例(?:句)?[：:]\s*(\S[\s\S]*)/.exec(detail)
    : null;
  const explanation = example ? detail.slice(0, example.index + example[1].length).trim() : detail;
  const examples = example ? [{ sentence: example[2].trim(), chinese: "" }] : item.examples;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 space-y-4">
      {/* Japanese */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-1.5">
          <div className="text-4xl font-bold text-gray-900 dark:text-gray-50">{item.japanese}</div>
          <SpeakButton text={item.japanese} label={item.japanese} />
        </div>
        <div className="text-lg text-gray-500 dark:text-gray-400 mt-1">{item.hiragana}</div>
      </div>

      <div className="border-t border-gray-100 dark:border-gray-700" />

      {/* Chinese meaning */}
      <div className="text-center">
        <div className="text-xl font-semibold text-blue-700 dark:text-blue-400">{item.simple_chinese}</div>
      </div>

      {/* Full explanation */}
      {explanation && (
        <>
          <div className="border-t border-gray-100 dark:border-gray-700" />
          <div className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{explanation}</div>
        </>
      )}
      <LearnExamples examples={examples} alwaysShowFurigana />
    </div>
  );
}

function GrammarPattern({ item }: { item: GrammarItem }) {
  const annotated = item.annotated_japanese;
  // A custom copy may have changed its pattern since the readings were added.
  if (!annotated || toSpeechText(annotated) !== item.japanese) {
    return <Furigana text={item.japanese} alwaysShow />;
  }

  return parseGrammarSentence(annotated).map(({ text, reading }, index) =>
    reading ? <Furigana key={index} text={text} reading={reading} alwaysShow /> : text,
  );
}

function GrammarLearnCard({ item, alwaysShowFurigana }: {
  item: GrammarItem;
  alwaysShowFurigana?: boolean;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 space-y-4">
      {/* Grammar pattern */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-1.5">
          <div className="text-3xl font-bold text-gray-900 dark:text-gray-50">
            {alwaysShowFurigana ? <GrammarPattern item={item} /> : item.japanese}
          </div>
          <SpeakButton text={item.japanese} label={item.japanese} />
        </div>
      </div>

      <div className="border-t border-gray-100 dark:border-gray-700" />

      {/* Chinese meaning */}
      <div className="text-center">
        <div className="text-xl font-semibold text-blue-700 dark:text-blue-400">{item.simple_chinese}</div>
      </div>

      {/* Full explanation */}
      {item.full_explanation && (
        <>
          <div className="border-t border-gray-100 dark:border-gray-700" />
          <div className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{item.full_explanation}</div>
        </>
      )}

      <LearnExamples examples={item.examples} alwaysShowFurigana={alwaysShowFurigana} />
    </div>
  );
}

export default function LearnCard({ item, category, alwaysShowFurigana }: LearnCardProps) {
  if (category === "vocabulary" || (category === "mix" && isVocabItem(item))) {
    return <VocabLearnCard item={item as VocabItem} />;
  }
  return <GrammarLearnCard item={item as GrammarItem} alwaysShowFurigana={alwaysShowFurigana} />;
}
