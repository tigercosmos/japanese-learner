import type { VocabItem, GrammarItem, DataItem, Category } from "../types";
import { isVocabItem } from "../types";
import { toSpeechText } from "../lib/grammar";
import GrammarHighlight from "./GrammarHighlight";
import SpeakButton from "./SpeakButton";

interface LearnCardProps {
  item: DataItem;
  category: Category;
}

function LearnExamples({ examples }: { examples?: { sentence: string; chinese?: string }[] }) {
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
                  <GrammarHighlight sentence={ex.sentence} mode="highlight" />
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
  // Built-in vocabulary stores the example after a sentence-level marker.
  // Match that boundary so inline glosses like （例：兩倍） stay in the explanation.
  const detail = item.full_explanation ?? "";
  const example = /(^|[。\n])\s*例(?:句)?[：:]\s*(\S[\s\S]*)/.exec(detail);
  const explanation = example ? detail.slice(0, example.index + example[1].length).trim() : detail;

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
      {example && <LearnExamples examples={[{ sentence: example[2].trim() }]} />}
    </div>
  );
}

function GrammarLearnCard({ item }: { item: GrammarItem }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 space-y-4">
      {/* Grammar pattern */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-1.5">
          <div className="text-3xl font-bold text-gray-900 dark:text-gray-50">{item.japanese}</div>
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

      <LearnExamples examples={item.examples} />
    </div>
  );
}

export default function LearnCard({ item, category }: LearnCardProps) {
  if (category === "vocabulary" || (category === "mix" && isVocabItem(item))) {
    return <VocabLearnCard item={item as VocabItem} />;
  }
  return <GrammarLearnCard item={item as GrammarItem} />;
}
