# Japanese Learner (日語學習卡)

A flashcard web app for learning Japanese vocabulary and grammar, built for Traditional Chinese speakers. It features spaced repetition (SM-2 algorithm), multiple test modes, swipe gestures, and offline-capable progress tracking via localStorage.

**Live demo:** [https://tigercosmos.github.io/japanese-learner/](https://tigercosmos.github.io/japanese-learner/)

## Features

- **Spaced Repetition** - SM-2 algorithm (Anki-style) schedules cards based on your performance, surfacing difficult cards more often
- **Multiple Test Modes** - Vocabulary: Kanji-to-Chinese, Hiragana-to-Chinese, Chinese-to-Japanese. Grammar: Pattern-to-Chinese, Example-to-Chinese, Chinese-to-Grammar, Fill-in-the-blank
- **Mix (綜合) Datasets** - Combine vocabulary and grammar items in a single dataset; each item is automatically tested with its applicable modes
- **Learning Mode** - Browse cards sequentially with full content visible (no flipping, no rating) for initial study; supports daily plans (分天計畫)
- **Dataset Management** - Create, edit, and delete custom datasets and items; modify built-in datasets with reset-to-default option
- **Swipe Gestures** - Swipe left (don't know), down (hard), right (got it) as an alternative to tapping rating buttons; optional color overlay + text assist (toggleable in settings)
- **Keyboard Shortcuts** - Navigate and rate cards with keyboard for efficient desktop use
- **Daily Goal & Streak (每日目標 / 連續天數)** - Set a daily review target in Settings; the home page shows today's progress and your streak. A single missed day is forgiven, two in a row reset the streak
- **Daily Learn (主動學習)** - Pick the levels you are studying (e.g. N5+N4) and how many new words and grammar points per round (default 10 + 5). Each round draws cards you have never seen, in curriculum order; browse them, test them right away, and start another round whenever you want more
- **Today Review (今日複習)** - One tap on the home page runs through every dataset with due cards, one after another
- **Weak-Spot Review (弱點複習)** - Cards you keep failing (low SM-2 ease factor) are collected into a focused session of the 20 weakest
- **Session Feedback** - The end-of-session screen shows streak, today's count vs. goal, the dataset's mastery change, and celebrates 25/50/75/100% mastery milestones (badges appear on dataset cards)
- **Study Log (學習紀錄)** - Stats page with streak history, totals, a 16-week activity heatmap, and datasets ranked by mastery
- **Plan Schedule** - Daily plans (分天計畫) show which day you are on versus the calendar, with a gentle catch-up hint when behind
- **Settings Page** - Configure dark mode, daily goal, swipe assist, and furigana display
- **Furigana (假名標註)** - Optional hiragana ruby above kanji in example sentences (toggle in Settings). Datasets may carry hand-curated readings inline as `{漢字|かんじ}`; for unannotated kanji it falls back to kuroshiro + kuromoji, lazy-loaded on first use
- **Grammar Highlighting** - Bracket notation (e.g., `【grammar】`) renders grammar parts with colored highlights or blanks for fill-in mode
- **Dataset Filtering** - Filter datasets by category (vocabulary/grammar/mix) and JLPT level
- **Progress Statistics** - Track learned, due, and mastered cards per dataset with visual progress bars
- **Random Review** - Review all cards in a shuffled order even when no cards are due
- **Pronunciation** - Text-to-speech for Japanese words using the Web Speech API
- **Google Drive Sync** - Sync progress, activity log, daily-learn state, settings, and custom datasets across devices via Google Drive (optional, requires Google account)
- **Offline-First** - All progress stored in browser localStorage; no backend required
- **Installable (PWA)** - Install to your iPhone/Android/desktop home screen with offline support via service worker
- **Dark Mode** - Toggle between light and dark themes via header or settings page
- **Responsive Design** - Mobile-friendly with centered layout on desktop

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** for styling
- **React Router v7** for client-side routing
- **Vitest** for unit tests
- **Playwright** for end-to-end tests

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
git clone https://github.com/tigercosmos/japanese-learner.git
cd japanese-learner
npm install
```

`npm install` runs `scripts/copy-dict.cjs` to copy the kuromoji dictionary
files into `public/dict/` (used by the furigana feature). The dictionary is
not committed; if `public/dict/` ever goes missing, run `node scripts/copy-dict.cjs`.

### Development

```bash
npm run dev
```

Opens the app at `http://127.0.0.1:5173/japanese-learner/`.

### Build

```bash
npm run build
```

Outputs to `dist/`. Includes a `404.html` copy for GitHub Pages SPA support.

### Testing

```bash
npm run test          # Unit tests (Vitest)
npm run test:watch    # Unit tests in watch mode
npm run test:e2e      # End-to-end tests (Playwright)
npm run test:e2e:ui   # Playwright interactive UI mode
```

### Linting

```bash
npm run lint
```

### Install to Home Screen (PWA)

The app is a Progressive Web App. After visiting the live demo:

- **iPhone / iPad (Safari):** Share button → "Add to Home Screen" (加入主畫面). Launches full-screen like a native app.
- **Android (Chrome):** menu → "Install app" / "Add to Home screen".
- **Desktop (Chrome/Edge):** click the install icon in the address bar.

Once installed, the app works offline. Progress is kept in localStorage — use Google Drive Sync (below) as an off-device backup, since iOS Safari may evict site data after ~7 days of no use.

Icons are generated from `scripts/icons/icon.svg` (and `icon-maskable.svg`). Run `scripts/icons/generate.sh` after editing them to regenerate the PNGs in `public/` (macOS `sips` required).

### Google Drive Sync (Optional)

To enable Google Drive sync, set up a Google Cloud project with OAuth2 credentials:

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/)
2. Enable the Google Drive API
3. Create an OAuth 2.0 Client ID (Web application type)
4. Add your app URL to authorized JavaScript origins
5. Copy `.env.example` to `.env` and set `VITE_GOOGLE_CLIENT_ID`

## Project Structure

```
data/                   JSON datasets (n5_vocab.json, grammar-n5.json, grammar-n4.json, grammar-n3.json, etc.)
src/
  components/           Reusable UI components (Flashcard, RatingButtons, ModeSelector, etc.)
  hooks/                Custom React hooks (useStudySession, useProgress, useDatasetCrud, useGoogleSync, etc.)
  lib/                  Core logic (SM-2 algorithm, grammar parser, storage, category, stats)
    google/             Google Drive sync (GIS auth, Drive API wrapper, sync engine)
  pages/                Route-level page components
  types/                TypeScript type definitions
e2e/                    Playwright end-to-end tests
  fixtures/             Test fixture data (test-vocab.json, test-grammar.json, test-mix.json)
```

## Data Format

Datasets are JSON files in the `data/` directory. Three categories are supported:

**Vocabulary (`category: "vocabulary"`):**
```json
{
  "name": "N3 Vocabulary",
  "category": "vocabulary",
  "level": "N3",
  "data": [
    {
      "id": "vocab-n3-001",
      "japanese": "株式",
      "hiragana": "かぶしき",
      "simple_chinese": "股份",
      "full_explanation": "株式会社（かぶしきがいしゃ）：股份有限公司",
      "examples": [
        {
          "sentence": "{株式|かぶしき}を{発行|はっこう}して、{新|あたら}しい{工場|こうじょう}を{建|た}てる{資金|しきん}を{集|あつ}めた。",
          "chinese": "公司發行股票，籌措興建新工廠的資金。"
        }
      ]
    }
  ]
}
```

**Grammar (`category: "grammar"`):**
```json
{
  "name": "N3 Grammar",
  "category": "grammar",
  "level": "N3",
  "data": [
    {
      "id": "grammar-n3-001",
      "japanese": "うちに",
      "simple_chinese": "在～過程中／趁～",
      "full_explanation": "表示在某狀態持續期間做某事...",
      "examples": [
        {
          "sentence": "勉強している【うちに】眠くなった",
          "chinese": "讀書讀著讀著就睏了"
        }
      ]
    }
  ]
}
```

**Mix (`category: "mix"`):**
```json
{
  "name": "N3 綜合",
  "category": "mix",
  "level": "N3",
  "data": [
    { "id": "v1", "japanese": "勉強", "hiragana": "べんきょう", "simple_chinese": "學習", "full_explanation": "..." },
    { "id": "g1", "japanese": "ている", "simple_chinese": "正在～", "full_explanation": "...", "examples": [...] }
  ]
}
```

Mix datasets contain both vocabulary and grammar items. Item type is detected at runtime by checking for the `hiragana` field (present only on vocabulary items). Each item is tested only with its applicable modes.

Examples can use `{kanji|reading}` for hiragana readings. Grammar examples also use `【bracket】` notation to mark grammar points, supporting multiple brackets per sentence for multi-part patterns.

Vocabulary examples with a `source` field are from [Tatoeba](https://tatoeba.org/en/downloads). Tatoeba uses [CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/) by default, with some sentences released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The [N3](data/n3_vocab.json), [N4](data/n4_vocab.json), and [N5](data/n5_vocab.json) datasets list each contributor in `source.author`. The original sentence is available at `https://tatoeba.org/en/sentences/show/<id>` using `source.id`. This project adds the hiragana readings and Traditional Chinese translations.

## SM-2 Algorithm

Cards are rated on a 3-point scale after each review:

| Button | Label | Effect |
|--------|-------|--------|
| Again  | 不會  | Reset repetitions, review again soon |
| Hard   | 還好  | Increase interval conservatively |
| Good   | 記住了 | Increase interval normally |

The algorithm adjusts ease factor and review intervals to optimize long-term retention. Cards rated "Again" are re-queued within the current session.

## License

MIT
