# StudyFort — Cambridge-Aligned Offline Study Game Hub

> **Built for Cosmo Hacks 2026**
> - **Division:** Middle & High School (Ages 13–18)
> - **Theme:** *Tech for Student & Community Life*
> - **Format:** Offline-first Progressive Web App (runs in browser & installable on Android, iOS, and desktop)

## The Problem
Many students struggle to stay motivated with passive flashcards, while popular quiz-game platforms rely on constant internet access, paid tiers, or live teacher lobbies. When connectivity drops or students want targeted exam revision by Cambridge Year and syllabus topic, they lose momentum.

## The Solution
**StudyFort** is a **100% offline-first, zero-API** study game hub aligned with the **Cambridge Pathway (Years 7–13)**. Students choose their **Cambridge Year tier** and **subject**, play two polished games sharing one unified economy and Weak-Spot tracker, earn gold and Speed Criticals by answering accurate syllabus-tagged questions, and share custom revision decks with classmates via a single URL link.

---

## Cambridge Curriculum & Coursebook Alignment
All **144 original built-in questions** (12 per Subject × Year tier) map directly to official Cambridge syllabuses and Cambridge University Press coursebooks:

| Cambridge Year Tier | English | Mathematics | Science | Computer Science |
| :--- | :--- | :--- | :--- | :--- |
| **Years 7–9** *(Lower Secondary · Stages 7–9)* | **0861** — *Lower Secondary English Learner's Books 7–9* (CUP) | **0862** — *Lower Secondary Mathematics Learner's Books 7–9* (Byrd, Byrd & Pearce, CUP) | **0893** — *Lower Secondary Science Learner's Books 7–9* (Mary Jones et al., CUP) | **0860** — *Lower Secondary Computing Learner's Books 7–9* (Victoria Ellis & Sarah Lawrey, CUP) |
| **Years 10–11** *(Cambridge IGCSE)* | **0500** — *IGCSE First Language English Coursebook* (Marian Cox, CUP) | **0580** — *IGCSE Mathematics Core & Extended Coursebook* (Karen Morrison & Nick Hamshaw, CUP) | **0654 / 0610 / 0620 / 0625** — *IGCSE Biology, Chemistry & Physics Coursebooks* (Jones, Harwood & Sang, CUP) | **0478** — *IGCSE & O Level Computer Science Coursebook* (Sarah Lawrey & Victoria Ellis, CUP) |
| **Years 12–13** *(Cambridge AS & A Level)* | **9093** — *AS & A Level English Language Coursebook* (Mike Gould & Marilyn Rankin, CUP) | **9709** — *AS & A Level Mathematics Coursebooks* (Sue Pemberton & Julian Gilbey, CUP) | **9700 / 9701 / 9702** — *AS & A Level Biology, Chemistry & Physics Coursebooks* (Jones, Ryan & Sang, CUP) | **9618** — *AS & A Level Computer Science Coursebook* (Sylvia Langfield & Dave Duddell, CUP) |

*Note: All practice questions are independently written for revision. StudyFort is a student hackathon project and is not affiliated with Cambridge Assessment International Education.*

---

## Key Features
1. **Bastion TD (HTML5 Canvas Tower Defense — 10 Waves)**
   - Winding 12×7 fortress map with 3 distinct upgradeable turrets (Lv 1 → Lv 3 with live stat-delta previews):
     - **Arcane Pulse (`1`):** long-range single-target sniper beam
     - **Frost Spire (`2`):** multi-target chill & slow control
     - **Mortar Forge (`3`):** arcing splash shells for enemy swarms
   - **Integrated Quiz Gold Economy (`Q`):** pauses waves while you answer syllabus-tagged questions to earn gold + streak bonuses and instant explanations.
   - **Next-Wave Enemy Preview**, **Weak-Spot Boss Waves** (Waves 3, 6, 9, 10), pause overlay (`Space`), `1×/2×` speed toggle, tower selling (`70%` refund), and synthesized SFX.
2. **Boss Rush Arena (Fast 90-Second Duel)**
   - Battle 4 subject-themed guardians (*Lexicon Golem*, *Apex Automaton*, *Bio-Titan*, *Null Sentinel*).
   - Live **6-second Speed CRIT bar** for **1.6× Critical Damage**, combo overdrive streaks, and instant explanations on every round.
3. **Smart Weak-Spot Queue (Local Spaced Retry)**
   - Wrong answers are flagged in `localStorage` and prioritised in future Boss Waves and duels until answered correctly **2 times in a row**.
4. **Custom Class Decks & Zero-Backend Share Links**
   - Create offline revision packs from pipe-separated lines (`Question | Correct | Wrong1 | Wrong2 | Wrong3 | Explanation`), CSV, or JSON files.
   - Share any deck with classmates or teachers using a **single URL hash link** (`#deck=...`)—no database, login, or server required.
5. **Mastery Dashboard & End-Game Study Recap**
   - Full Cambridge Subject × Year mastery matrix, accuracy, best streak, high scores, and syllabus-tagged review of every missed concept.
6. **Offline-Ready PWA + Web Audio SFX**
   - Workbox Service Worker (`vite-plugin-pwa`) enables full offline use and installation on Android, iOS, and desktop. All sound effects are synthesized via the browser Web Audio API (zero external audio files) with a persistent mute toggle.

---

## How to Run Locally
```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Type-check & build production PWA bundle
npm run typecheck
npm run build

# 4. Preview production build locally
npm run preview
```

## Architecture
```text
src/
  config/subjects.ts           # 4 locked subjects, 3 Cambridge Year tiers, syllabus & CUP textbook metadata
  data/                        # 144 original Cambridge-aligned questions (english, math, science, cs)
  types/index.ts               # Strict TypeScript domain models
  utils/
    audio.ts                   # Web Audio API sound synthesizer
    deckCodec.ts               # Pipe/CSV/JSON parser & #deck= URL share codec
    quizPicker.ts              # Weak-Spot priority picker & option shuffler
    storage.ts                 # localStorage persistence, mastery & legacy migration
  games/
    tower-defense/             # 60 FPS Canvas TD engine, wave/tower specs & HUD
    boss-rush/                 # 90s Boss Rush duel arena & Speed CRIT bar
  components/                  # Navbar, Hub, QuizModal, DeckBuilder, Progress, Recap
```

## AI Tools Disclosure
In accordance with **Cosmo Hacks 2026 Official Rules**:
- **Runtime AI:** **None.** StudyFort uses zero external AI APIs, servers, or API keys at runtime.
- **Development AI Assistance:** AI coding assistance (Google Antigravity / Gemini) was used during the official build period to help scaffold the app, implement React/TypeScript UI and Canvas gameplay, and align original practice questions with official Cambridge syllabus topics. Scope, locked subjects, Cambridge Year tiers, design polish, and verification were directed and reviewed by the participant.

## Credits & Open-Source Libraries
- [React](https://react.dev/) · [Vite](https://vite.dev/) · [TypeScript](https://www.typescriptlang.org/) · [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/) · [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- Fonts: Google Fonts (*Space Grotesk*, *Plus Jakarta Sans*, *JetBrains Mono*) with offline system-font fallbacks.
