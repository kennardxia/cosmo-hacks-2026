# StudyFort — Offline Study Game Hub

> **Built for Cosmo Hacks 2026**
> - **Division:** Middle & High School (Ages 13–18)
> - **Theme:** *Tech for Student & Community Life*
> - **Format:** Offline-first Progressive Web App (installable on desktop, Android & iOS)

## The Problem
Students often find passive flashcard drilling boring, while many popular study-game platforms require constant internet, paid accounts, or teacher-hosted live lobbies. When internet drops or a student wants to target their own weak spots before an exam, they lose momentum.

## The Solution
**StudyFort** is a zero-API, **100% offline-first** game hub that lets students pick their **grade level** and **subject**, play two distinct polished games, earn gold and critical hits by answering accurate curriculum questions, and automatically turn mistakes into mastered skills.

### Locked Subjects & Grade Tiers
- **4 Subjects:** **English**, **Math**, **Science**, **Computer Science**
- **3 Grade Levels:** **Grades 6–8** (Middle School), **Grades 9–10** (Early High School), **Grades 11–12** (Upper High School)
- **Built-in Question Bank:** **144 curated questions** (12 per Subject × Grade) with instant 1-line explanations.

## Key Features
1. **Bastion TD (HTML5 Canvas Tower Defense — 10 Waves)**
   - Winding 12×7 fortress map with 3 distinct upgradeable turrets (Lv 1 → Lv 3):
     - **Arcane Pulse (`1`):** long-range single-target sniper beam
     - **Frost Spire (`2`):** multi-target chill & slow control
     - **Mortar Forge (`3`):** arcing splash shells for swarms
   - Integrated **Quiz Gold Economy (`Q`):** pauses waves while you answer to earn gold + streak bonuses, plus instant explanations.
   - **Weak-Spot Boss Waves** (Waves 3, 6, 9, 10) prioritize questions you previously missed.
   - Speed toggle (`1× / 2×`), pause (`Space`), sell tower (`70%` refund), and synthesized SFX.
2. **Boss Rush Arena (Fast 90s Duel)**
   - Battle 4 subject-themed guardians (*Lexicon Golem*, *Apex Automaton*, *Bio-Titan*, *Null Sentinel*).
   - Answer within 6 seconds for **1.6× Speed Criticals**, build combo multipliers, and avoid boss counterattacks.
3. **Smart Weak-Spot Queue (Local Spaced Retry)**
   - Every wrong answer is stored in `localStorage` as a Weak Spot and prioritized inside future waves/duels until answered correctly **2 times in a row**.
4. **Custom Class Decks & Zero-Backend Share Links**
   - Create offline question packs via simple pipe-separated lines (`Question | Correct | Wrong1 | Wrong2 | Wrong3 | Explanation`), CSV, or JSON import.
   - Share any deck with classmates or teachers using a **single URL hash link** (`#deck=...`)—no database, login, or server required.
5. **Mastery Dashboard & End-Game Study Recap**
   - Subject × Grade mastery matrix, accuracy, best streak, high scores, and full review of missed concepts after every run.
6. **Offline-Ready PWA + Web Audio SFX**
   - Service Worker caching (`vite-plugin-pwa`) enables full offline play and home-screen installation on Android, iOS, and desktop. Zero external audio files—all sound effects are synthesized via the Web Audio API with a persistent mute toggle.

## How to Run Locally
```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Type-check & build production bundle
npm run typecheck
npm run build

# 4. Preview production build locally (includes PWA service worker)
npm run preview
```

## Tech Stack & Architecture
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Game Rendering:** Custom 60 FPS DPR-scaled HTML5 Canvas engine (`src/games/tower-defense/engine.ts`)
- **Offline Persistence & PWA:** `localStorage` + `vite-plugin-pwa` (Workbox Service Worker)
- **Audio:** Browser Web Audio API synthesizer (`src/utils/audio.ts`)

```text
src/
  config/subjects.ts           # 4 locked subjects, 3 grade tiers, boss metadata
  data/                        # 144 curated questions (english, math, science, cs)
  types/index.ts               # Shared strict TypeScript schemas
  utils/
    audio.ts                   # Web Audio API sound synthesizer
    deckCodec.ts               # CSV/pipe/JSON parser & #deck= URL share codec
    quizPicker.ts              # Weak-Spot priority picker & option shuffler
    storage.ts                 # localStorage persistence & mastery calculations
  games/
    tower-defense/             # Canvas TD engine, wave/tower specs & UI
    boss-rush/                 # 90s Boss Rush duel view
  components/                  # Navbar, Hub, QuizModal, DeckBuilder, Progress, Recap
```

## AI Tools Disclosure
In accordance with **Cosmo Hacks 2026 Official Rules**:
- **Runtime AI:** **None.** StudyFort uses zero external AI APIs, servers, or API keys at runtime.
- **Development AI Assistance:** AI coding assistance (Google Antigravity / Gemini) was used during the official build period to help scaffold the project, implement React/TypeScript UI components and the HTML5 Canvas engine, and draft/double-check question explanations. Product direction, rule compliance, feature scope (4 locked subjects, 3 grade tiers, offline-first PWA architecture, 2 game modes), balancing, and verification were directed and reviewed by the participant.

## Credits & Open-Source Libraries
- [React](https://react.dev/) · [Vite](https://vite.dev/) · [TypeScript](https://www.typescriptlang.org/) · [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/) · [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- Fonts: Google Fonts (*Space Grotesk*, *Plus Jakarta Sans*, *JetBrains Mono*) with offline system-font fallbacks.
