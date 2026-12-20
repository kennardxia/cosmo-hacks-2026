# StudyFort — Cambridge-Aligned Offline Study Game Hub

> **Built for Cosmo Hacks 2026**
> - **Division:** Middle & High School (Ages 13–18)
> - **Theme:** *Tech for Student & Community Life*
> - **Format:** 100% Offline-first Progressive Web App (runs in browser & installable on Android, iOS, and desktop)

## The Problem
Passive flashcards lose students' attention quickly, while popular classroom quiz platforms depend on constant internet access, paid subscriptions, or live teacher lobbies. Students revising for **Cambridge Pathway** exams need an offline-first, genuinely fun multi-game hub that adapts to their Year level, targets weak syllabus concepts automatically, and never feels repetitive.

## The Solution
**StudyFort** is a **100% offline-first, zero-API** fantasy-themed study game hub aligned with the **Cambridge Pathway (Years 7–13)** across **4 locked core subjects** (*English, Mathematics, Science, Computer Science*). Crafted in a warm sunlit parchment & storybook-kingdom UI (zero generic dark-purple templates), StudyFort features **4 distinct interactive games**, **300 original curated Cambridge questions + an infinite procedural Math & CS generator**, a **Fisher-Yates Shuffled-Bag Randomizer**, and a **resilient Save v3 & JSON Backup system**.

---

## Cambridge Curriculum & Coursebook Alignment
All **300 curated built-in questions** (25 per Subject × Year tier) plus live procedural **Mathematics & Computer Science** generators map directly to official Cambridge syllabuses and Cambridge University Press (CUP) coursebooks:

| Cambridge Year Tier | English | Mathematics | Science | Computer Science |
| :--- | :--- | :--- | :--- | :--- |
| **Years 7–9** *(Lower Secondary · Stages 7–9)* | **0861** — *Lower Secondary English Learner's Books 7–9* (CUP) | **0862** — *Lower Secondary Mathematics Learner's Books 7–9* (Byrd, Byrd & Pearce, CUP) | **0893** — *Lower Secondary Science Learner's Books 7–9* (Mary Jones et al., CUP) | **0860** — *Lower Secondary Computing Learner's Books 7–9* (Victoria Ellis & Sarah Lawrey, CUP) |
| **Years 10–11** *(Cambridge IGCSE)* | **0500** — *IGCSE First Language English Coursebook* (Marian Cox, CUP) | **0580** — *IGCSE Mathematics Core & Extended Coursebook* (Karen Morrison & Nick Hamshaw, CUP) | **0654 / 0610 / 0620 / 0625** — *IGCSE Biology, Chemistry & Physics Coursebooks* (Jones, Harwood & Sang, CUP) | **0478** — *IGCSE & O Level Computer Science Coursebook* (Sarah Lawrey & Victoria Ellis, CUP) |
| **Years 12–13** *(Cambridge AS & A Level)* | **9093** — *AS & A Level English Language Coursebook* (Mike Gould & Marilyn Rankin, CUP) | **9709** — *AS & A Level Mathematics Coursebooks* (Sue Pemberton & Julian Gilbey, CUP) | **9700 / 9701 / 9702** — *AS & A Level Biology, Chemistry & Physics Coursebooks* (Jones, Ryan & Sang, CUP) | **9618** — *AS & A Level Computer Science Coursebook* (Sylvia Langfield & Dave Duddell, CUP) |

*Note: All practice questions are independently written for revision. StudyFort is an independent student hackathon project and is not affiliated with Cambridge Assessment International Education.*

---

## 4 Interactive Games (One Unified Mastery System)
1. **Kingdom Bastion TD (60 FPS Fantasy HTML5 Canvas Tower Defense)**
   - **3 Selectable Biome Maps:** *Emerald Meadow* (winding river & wooden bridge), *Sunstone Canyon* (desert ridge), and *Frostbridge Keep* (snowy stronghold), each with **12 circular stone build pads**.
   - **4 Hand-Drawn Fantasy Towers (Lv 1 → Lv 3):**
     - **Archer Tower (`1`):** rapid feathered arrows with long range
     - **Ice Obelisk (`2`):** frost shards that chill & slow enemy packs
     - **Cannon Keep (`3`):** heavy mortar shells with splash damage
     - **Storm Spire (`4`):** jagged chain lightning leaping across multiple enemies
   - **5 Animated Enemy Characters:** *Goblin Scout, Skeleton Runner, Orc Brute, Iron Knight*, and the winged *Dragon Warlord Boss* (Boss Waves 3, 6, 9, 10 with live Boss HP banner).
   - **Tactical Controls:** Tower targeting priority (`First` / `Strong` / `Close`), **Quiz-Streak Meteor Strike (`M`)** charged every 3 consecutive right answers, `Q` Quiz Gold overlay (auto-pauses combat), `Space` pause, `1×/2×` speed, and `70%` sell refund.
2. **Colosseum Boss Duel (90-Second Action Arena)**
   - Animated SVG **Scholar Knight** vs 4 subject-themed guardians (*Quill Warden*, *Brass Automaton*, *Alchemist Titan*, *Logic Colossus*) with sword lunge, shake, and floating damage popups.
   - Live **6-second Speed CRIT bar** (**1.6× Critical Damage**) and **Heal / Shield Ward Potions** earned on every 3-answer combo streak.
3. **Dungeon Escape (Branching 5-Floor Ancient Temple)**
   - Choose your route on every floor between **Safe Paths** and **High-Risk Treasure / Trap Chambers**.
   - Manage **Torches** and collect **Relic Keys** to unlock the **Royal Crown Seal** on Floor 5.
4. **Meteor Defender (60 FPS Sky Arcade Shooter)**
   - Defend a hillside village across **10 escalating waves** by clicking falling flaming **`A / B / C / D`** meteors directly on the canvas (or pressing `A–D` / `1–4`) to aim and fire the central watchtower cannon before impact.

---

## Randomized Question Engine & Save Progress System
- **True Shuffled-Bag Randomizer (`RandomQuestionDeck`):** Uses Fisher-Yates shuffling so every run starts on an unpredictable question, shuffles all 4 options on every draw, and cycles through all 25 curated questions before any repeat.
- **Procedural Math & CS Engine:** Mixes dynamically generated Cambridge Mathematics (`0862` / `0580` / `9709`: equations, percentages, gradients, 3-figure bearings, circle theorems, quadratics, calculus, SUVAT, binomial expectation) and Computer Science (`0860` / `0478` / `9618`: binary, hex, 8-bit even parity, two's complement, hash modulo slots, RPN) questions into runs for virtually endless variety.
- **Save Progress v3 & Portable JSON Backup:**
  - Immediate auto-save to `localStorage` (`studyfort_save_v3`, with automatic migration from legacy saves) on every single answered question and completed run.
  - Tracks **Scholar Rank (8 Tiers)**, **XP**, **Daily Study Streak**, **4-game personal bests**, **300-question Cambridge Subject × Year Mastery Matrix**, and **Recent Runs**.
  - **Smart Weak-Spot Spaced Retry:** Missed static questions enter the Weak-Spot Queue and clear only after **2 correct answers in a row**.
  - **Export Save / Restore Save (`.json`):** Back up or transfer your entire study record offline between devices with one click inside the **Progress** dashboard.
- **Offline-Ready PWA + Synthesized Web Audio SFX:** Powered by Workbox (`vite-plugin-pwa`) and zero-asset Web Audio API synthesis with a persistent mute toggle.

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
  config/subjects.ts           # 4 locked subjects, 3 Cambridge Year tiers, CUP coursebooks & Scholar Ranks
  data/
    english.ts / englishExtra.ts   # 75 Cambridge English questions (0861 / 0500 / 9093)
    math.ts / mathExtra.ts         # 75 Cambridge Math questions (0862 / 0580 / 9709)
    science.ts / scienceExtra.ts   # 75 Cambridge Science questions (0893 / 0610-0625 / 9700-9702)
    cs.ts / csExtra.ts             # 75 Cambridge CS questions (0860 / 0478 / 9618)
    procedural.ts                  # On-the-fly Cambridge Math & CS question generator
  types/index.ts               # Strict TypeScript domain models
  utils/
    audio.ts                   # Web Audio API sound synthesizer (zero audio assets)
    quizPicker.ts              # Fisher-Yates Shuffled-Bag Randomizer & Weak-Spot prioritiser
    storage.ts                 # Save v3 auto-save, Weak-Spot tracker, JSON backup & legacy migration
  games/
    tower-defense/             # Kingdom Bastion TD (3 maps, 4 towers, 5 enemies, Meteor Strike)
    boss-duel/                 # Colosseum Boss Duel (animated SVG arena, CRIT bar, potions)
    dungeon-escape/            # Dungeon Escape (5-floor branching temple expedition)
    meteor-defender/           # Meteor Defender (60 FPS canvas village cannon shooter)
  components/                  # Navbar (Play & Progress), HubView, QuizModal, ProgressView, StudyRecapView
```

## AI Tools Disclosure
In accordance with **Cosmo Hacks 2026 Official Rules**:
- **Runtime AI:** **None.** StudyFort uses zero external AI APIs, servers, or API keys at runtime.
- **Development AI Assistance:** AI coding assistance (Google Antigravity / Gemini) was used during the official build period to help scaffold the app, design the Canvas/SVG game engines, and author/verify original practice questions aligned with Cambridge syllabus topics. Scope, locked subjects, Cambridge Year tiers, visual direction, game features, and final verification were directed and reviewed by the participant.

## Credits & Open-Source Libraries
- [React](https://react.dev/) · [Vite](https://vite.dev/) · [TypeScript](https://www.typescriptlang.org/) · [Tailwind CSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/) · [vite-plugin-pwa](https://vite-pwa-org.netlify.app/)
- Fonts: Google Fonts (*Fredoka*, *Plus Jakarta Sans*, *JetBrains Mono*) with offline system-font fallbacks.
