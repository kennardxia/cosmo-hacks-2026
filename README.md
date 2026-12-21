# StudyFort 3D Desktop

> **Cosmo Hacks 2026 — Middle & High School Division**  
> **Theme:** *Tech for Student & Community Life*  
> **Platform:** 100% Offline Windows Desktop App (Electron + React + TypeScript + Three.js + Stockfish 19 WASM)

StudyFort 3D is a free, **100% offline**, zero-login, zero-server, zero-paid-AI desktop learning studio built for **Cambridge Pathway students (Years 7–13)** across **Mathematics, Science, English, and Computer Science**. Instead of dull flashcards or subscription-locked websites, students study through sculpted 3D worlds, timed exam drills, an offline Stockfish 19 Chess trainer with Game Review, English Wordle vocabulary challenges, 3D CS & Math puzzle games, and a 187-element 3D Science Alchemy Lab—running smoothly at 60 FPS on any Windows laptop with zero internet connection.

---

## Core 5-Tab Desktop Architecture

| Tab | What's Inside |
|---|---|
| **`Home`** | Live sunlit 3D Opening Showcase (`Floating Citadel`, `Colosseum Boss`, `Sky Tiles`), Scholar Rank/XP, Daily Study Streak, Weak-Spot alert, recent timestamped history, and one-click `Continue Playing` / `Start Studying`. |
| **`Quiz`** | Individual Cambridge grades (**`Year 7` through `Year 13`**), 4 subjects (`Mathematics`, `Science`, `English`, `Computer Science`), **4 Difficulty Tiers with scaled timers** (`Easy: 25s / 1.0×`, `Medium: 18s / 1.25×`, `Hard: 12s / 1.6×`, `Extreme Hard: 8s / 2.2×`), standalone **`Quick Quiz · Timed Exam Drill`** (with **Rewind `<` / Forward `>`** step review & **Cancel**), **3 polished 3D Quiz Games** (`Tower Defense`, `Tile Drop`, `Boss Battle`), and the embedded **`Skins · 3D Hero Vault`** (6 unlockable animated `bonedry` hero skins + 3D Model Gallery). |
| **`Games`** | Direct 4-card offline arcade hub: **`Chess`** (Offline Stockfish 19 + Fast Game Review), **`Wordle`** (654 defined English words across Easy / Medium / Hard + 1,365 valid guesses), **`Vault Defuse`** (3D Computer Science cyber-briefcase defusal), and **`Laser Golf`** (3D Mathematics angle & reflection optics table). |
| **`Experiment`** | Dedicated **`Science Alchemy Lab`** — sculpted 3D workbench & bubbling cauldron with **187 Science elements across 181 100%-reachable combinations** (Chemistry, Biology, Physics, Earth & Space), *Little Alchemy 2*-style **Smart Hints**, exhausted-item checkmarks, searchable **Combination List / Discovery Codex**, plus **Rewind / Forward / Clear Desk / Reset**. |
| **`Progress`** | Full timestamped Study & Games History (`Mon, 21 Dec 2026 · 17:42`), **Refresh** & **Clear History** controls, **Saved Stockfish Chess Reviews** (re-open any match straight into Game Review), audited **Weakness Checker** (Weakest Topics accuracy breakdown, Weak-Spot Queue clearing strictly after 2 consecutive correct answers, `Practice Weaknesses Now` drill), 7-Grade × 4-Subject Mastery Matrix, and `.json` Save Export/Restore. |

### Tactile Studio Themes & Desktop Polish
- **Persistent Light & Dark Themes:** Switch smoothly in the top bar between **Tactile Warm Light** (`#F5F7FA` / `#FFFFFF`) and **Obsidian Charcoal Dark** (`#0E1117` / `#161B22`) with zero neon AI-slop clutter.
- **Frameless Native Desktop Shell:** Minimize, Maximize, Close, `F11` Fullscreen toggle, warm musical Web Audio synthesizer (`Master Volume` slider + Mute), and atomic offline persistence to `%APPDATA%\StudyFort 3D\studyfort-save.json` (plus `localStorage` fallback).

---

## Games & Controls

### Quiz 3D Games (`Quiz` Tab)
1. **Quick Quiz · Timed Exam Drill:** 10 randomized Cambridge questions scaled to `25s / 18s / 12s / 8s`. Keys `A–D` / `1–4` answer, `←` / `→` **Rewind / Forward** through answered steps, `Cancel Quiz` exits cleanly.
2. **Tower Defense (3D):** Sculpted floating cliff island across 3 biomes (`Emerald Valley`, `Sunstone Gorge`, `Frostpeak Citadel`), 12 build pedestals, 4 upgradeable towers Lv 1–3 (`1–4`), right-drag or `Q/E` orbit camera, `G` Quiz Gold, `M` 3-Crystal Orbital Meteor, 10 waves + winged Dragon Boss.
3. **Tile Drop (3D):** *Fall Guys*-style 4×4 sky grid against 7 animated AI rivals. Move with `WASD`/Arrows, `Space` jump, `Q` dash, `F` 50/50 hint perk, or click A/B/C/D cards to sprint onto the right tile before wrong tiles drop into the clouds.
4. **Boss Battle (3D Turn RPG):** Sunlit colosseum 1v1 duel against 4 animated Subject Bosses (`Brass Automaton`, `Alchemist Titan`, `Quill Warden`, `Logic Colossus`). Pick moves (`1–4`: Quick Strike, Power Spell, Guard, Heal) and answer Cambridge questions rapidly for a **Speed Critical Stagger** across 3 escalating phases.

### Standalone Games (`Games` Tab)
5. **Chess (Stockfish 19 Offline + Game Review):** Play vs lightweight Stockfish 19 Lite Single WASM (`Easy / Medium / Hard` + custom **AI Skill `0–20` (~1200–3100 ELO)** slider) as White or Black, drag or click pieces, step through every move with **`Start |<` / `Rewind <` / `Forward >` / `End >|`**, and run fast Depth-10 **Game Review** showing vertical **Eval Bar**, **White & Black Accuracy %**, **Best / Good / Inaccuracy `?!` / Mistake `?` / Blunder `??`** classifications (logistic win-chance drop, `k ≈ 0.00368`), green **Best Move arrows** + coordinate hint, and **Retry Mistake**.
6. **Wordle (English Vocabulary):** 654 defined 5-letter target words across **Easy (200)**, **Medium / Cambridge (198)**, and **Hard / Rare (256)** with physical + on-screen keyboard, streak tracking, and post-round part-of-speech & definition cards.
7. **Vault Defuse (3D Computer Science):** Click directly on the sculpted 3D metallic briefcase (or tactile bottom deck) to solve 3 randomized CS modules before the LED timer hits `00:00` — **Binary / Hex / Two's Complement switches**, **Logic Gate (`AND/OR/NOT/XOR/NAND/NOR`) / Parity / Trace Table / SQL wire cutter**, and **Caesar Cipher / RPN / Hash Modulo brass dial** — with `Rewind [Ctrl+Z]`, `Forward [Ctrl+Y]`, and `Cancel Game`.
8. **Laser Golf (3D Mathematics):** Aim a sculpted 3D brass optics cannon on a floating sky table using the circular protractor dial (`-` / `+` / slider) and press **`FIRE!`** to bounce laser beams off mirrors through 3 golden stars into the hole. Scales from beginner non-trig geometry (`Easy`: `180°`, `90°`, triangles) to slopes/bearings/SOH-CAH-TOA (`Medium`) and inverse trig/multi-bounce/cosine rule (`Hard`), with `Rewind`, `Forward`, and `Cancel`.

### Science Experiment (`Experiment` Tab)
9. **Science Alchemy Lab (3D):** Click or drag-and-drop Science elements into the 3D bubbling cauldron to discover all **187 elements across 181 verified recipes** spanning Chemistry, Biology, Physics, and Earth & Space. Includes **Smart Hints**, exhausted-item indicators (`✓`), a searchable **Combination List / Discovery Codex**, **Rewind / Forward**, **Clear Desk**, and **Reset**.

---

## Automated Verification & Curriculum Audit

Run the full automated audit suite anytime with:

```bash
npm run verify:questions
```

Verified passing with **0 errors**:
- **500 curated Cambridge questions** across all **28 `(Subject × Year 7–13)`** buckets (`0862/0580/9709`, `0893/0610–0625/9700–9702`, `0861/0500/9093`, `0860/0478/9618`).
- **14,000 sampled procedural questions** (`4,703+` unique variations, `5,567` independent formula recomputations verified with zero `NaN`, duplicate options, or rounding mismatches).
- **187 Science Alchemy elements / 181 recipes**: **100% BFS reachability** from the 6 starters (`Hydrogen, Oxygen, Carbon, Water, Energy, Earth`), zero orphan/broken chains.
- **654 defined Wordle target words** (`200 Easy`, `198 Medium`, `256 Hard`) + **1,365 valid 5-letter guesses**, zero duplicates or invalid entries.

---

## 3D Asset Pipeline (`sculta` & `bonedry`)

All **27 active local `.glb` 3D assets** in `public/assets/models/` were generated reproducibly via [tools/generate-assets/generate-all.mjs](tools/generate-assets/generate-all.mjs):
- **21 Static Sculpted Models (`sculta`):** Floating Tower Defense cliff island, castle keep, 4 stylized towers (Archer, Frost, Cannon, Storm), spawn portal, bridges, pedestals, ruin islands, colosseum arena, trees/rocks, **`vault_briefcase.glb`**, **`golf_table.glb`**, **`golf_cannon.glb`**, and **`alchemy_desk.glb`**.
- **6 Rigged & Animated Characters (`sculta` + `bonedry`):** Front-facing (`+Z`) Playable Hero (supporting all 6 Vault skins with `idle`, `run`, `jump`, `attack`, `hit`, `fall`), Goblin Scout, Orc Warbrute, Dread Knight, Winged Dragon Boss (`fly`), and Clockwork Relic Colossus.

---

## Running & Building Locally

### Prerequisites
- Node.js 20+ and npm (Windows 10/11 x64 for `.exe` packaging)

### Commands
```bash
# Install dependencies
npm install

# Run full TypeScript + Curriculum/Alchemy/Wordle data audit
npx tsc --noEmit
npm run verify:questions

# Launch Electron Desktop App in development mode
npm run desktop:dev

# Package offline Windows Portable .exe & NSIS Setup Installer into release/
npm run desktop:build
```

Packaged executables are emitted to `release/`:
- `release/StudyFort-3D-2.0.0-Portable-x64.exe` (single-file portable Windows launcher — double-click to run 100% offline!)
- `release/StudyFort-3D-2.0.0-Setup-x64.exe` (standard Windows installer)

---

## Stockfish 19 License & GPLv3 Compliance

StudyFort 3D Desktop bundles **unmodified** single-threaded WebAssembly binaries of **Stockfish 19** (`public/stockfish/stockfish-19-lite-single.js` and `public/stockfish/stockfish-19-lite-single.wasm`, ~1.83 MB total), executed solely as an isolated offline Web Worker for chess move generation and Game Review.

- **License:** GNU General Public License v3.0 (GPLv3) — full notice included in [public/stockfish/LICENSE-GPLv3.txt](public/stockfish/LICENSE-GPLv3.txt) and in the in-app Credits modal.
- **Official Stockfish Engine Source:** https://github.com/official-stockfish/Stockfish
- **stockfish.js WebAssembly Port:** https://github.com/nmrugg/stockfish.js

---

## AI Tools & Credits Disclosure (Cosmo Hacks 2026)

- **Zero Runtime Paid AI:** StudyFort 3D runs 100% offline with no cloud AI endpoints, external API keys, telemetry, or login requirements.
- **Development Assistance:** AI coding assistants (Google Antigravity / Gemini) assisted during the official hackathon build period with Electron packaging, Three.js 3D scene programming, React/TypeScript UI engineering, automated verification tooling, and drafting original practice questions, vocabulary entries, and science alchemy descriptions. Product vision, reference art direction, gameplay scope, testing, and final review were directed by the student participant.
- **Curriculum Disclaimer:** Practice content is independently authored to align with Cambridge Pathway syllabuses (Years 7–13) and is not endorsed by or affiliated with Cambridge Assessment International Education.
