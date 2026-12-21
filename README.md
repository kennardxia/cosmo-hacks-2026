# StudyFort 3D Desktop — High-Detail 100% Offline 3D Study Game World

> **Built for Cosmo Hacks 2026**
> - **Division:** Middle & High School (Ages 13–18)
> - **Theme:** *Tech for Student & Community Life*
> - **Platform:** Native **Windows Desktop App** (Electron + Vite + Three.js WebGL 60 FPS) & Offline Web App — **zero login, zero server, zero runtime AI APIs**

## Why StudyFort 3D Desktop?
Most study apps feel like flat multiple-choice forms, while classroom game websites require constant internet access, paid accounts, or live lobbies. **StudyFort 3D Desktop** turns genuine **Cambridge Pathway (Years 7–13)** revision across **4 core subjects** (*Mathematics, Science, English, Computer Science*) into a bright, sunlit, 60 FPS **3D desktop game world** that runs **100% offline**—featuring **24 locally bundled `.glb` 3D worlds, towers, heroes & bosses** authored in `sculta` and `bonedry`, **500 curated + thousands of verified procedural Cambridge questions**, a timestamped **Progress & Weakness Checker**, customizable **Light / Obsidian Dark** themes, musical Web Audio sound design, and atomic native disk saves.

---

## Clean Studio UI, Customizable Light / Dark Theme & 4-Tab Navigation
- **Persistent Theme Switcher (`Light` | `Dark`):** Switch cleanly between **Tactile Warm Light** (`#F5F7FA` / `#FFFFFF`) and **Obsidian Studio Dark** (`#0E1117` / `#161B22`) right in the top bar—saved persistently to disk.
- **4-Tab Top Bar:** `Home`, `Play`, `Skins`, `Progress` + Study Coins, Daily Streak, `Light | Dark` toggle, Master Volume slider + Mute, Cosmo Hacks AI & Credits Disclosure (`i`), `F11` Fullscreen, and frameless native Windows controls.
- **`Home`:** Daily streak, Scholar Rank & XP bar, accuracy, recent timestamped session summary, Continue Playing button, and Weakness Checker shortcut.
- **`Play` (3-Step Flow):** Pick Subject → Pick Individual Grade (**`Year 7` through `Year 13`**) → Launch any of 3 3D Games with live sunlit 3D diorama previews.
- **`Skins` (3D Hero Vault & Model Gallery):** 360° draggable turntable showcasing 6 Study-Coin hero skins (*Emerald Knight, Sunstone Ranger, Glacier Archmage, Cobalt Vanguard, Solar Paladin, Crimson Dragonlord*) with live BoneDry animation triggers (`Idle`, `Run`, `Jump`, `Attack`) plus a 10-model 3D Gallery.
- **`Progress` (Timestamped Timeline & Weakness Checker):**
  - **Study History:** Subject-filterable session log recording exact **Day, Date, Month, Year (`YYYY`), Time (`HH:MM`)**, Grade & Subject, Game Mode, Score/Percentage, and Rating (`Mastered` / `Passed` / `Needs Work`).
  - **Weakness Checker:** Tracks BOTH curated and procedural wrong answers immediately into `weakSpots` and ranks **Weakest Topics** by lowest accuracy. Click **`Practice Weaknesses Now`** to launch a dedicated interactive **Weakness Drill** (answering right **2× in a row** clears a question; wrong resets streak to `0/2`; clearing all earns `+50 Study Coins`), or drill inside *Tile Drop* / *Boss Battle*.
  - **Cambridge Grade-by-Grade Mastery Matrix (`Years 7–13`)** + native OS **Export / Restore `.json`** backup controls.

---

## 3 High-Detail Playable 3D Games

1. **`Tower Defense` *(Strategy · 10 Waves)***
   - **Sculpted Floating Cliff-Edge Island (`td_island.glb`):** Multi-layered organic oval island with jagged rocky cliff underside, hanging roots, floating rock chunks, North→South meandering river cascading off the front cliff edge as an animated waterfall, **3 arched wooden bridges (`bridge_timber.glb`)**, cobblestone path, wooden fences, Pine + Broadleaf Oak trees, arched runic **Spawn Portal**, and crenellated multi-tower **Castle Stronghold** across 3 biomes (*Emerald Valley, Sunstone Gorge, Frostpeak Citadel*).
   - **4 High-Detail Upgradeable Towers (Lv 1 → Lv 3):** *Archer Keep* (timber watchtower, terracotta roof, ladder & quiver), *Frost Obelisk* (runic slate base + multi-crystal cluster), *Cannon Bastion* (fortified turret, wheeled carriage, brass cannon, cannonballs & crate), and *Storm Spire* (5 copper Tesla coils, brass struts & plasma orb) on 12 glowing cyan-ringed **Stone Pedestals**.
   - **Controls:** Click pedestals to build/upgrade · **Right-drag / `Q`/`E`** to orbit · **Scroll** to zoom · **`G`** for Quiz Gold · **`M`** for 3-Crystal Orbital Meteor Strike.

2. **`Tile Drop` *(Sky Survival · 8 Rounds)***
   - Bright sky-arena survival on a **4×4 grid of 16 beveled gold-trimmed `A / B / C / D` suspended tiles** surrounded by sculpted floating **Ancient Stone Ruin Islands (`ruin_island.glb`)** with boolean-cut archways, broken columns, hanging vines, and broadleaf trees.
   - Run (`WASD`/Arrows), jump (`Space`), **`Dash [Q]`**, **`Shield [E]`**, **`Freeze [R / F]`** (`+2.5s` & cracks 1 wrong tile), or click `A/B/C/D` answer buttons before wrong tiles shatter and drop rivals into the clouds!

3. **`Boss Battle` *(Turn-Based 3D RPG Duel)***
   - Smooth, cinematic **1v1 turn-based 3D RPG battle** inside a **12-arch boolean-cut Sunstone Colosseum (`colosseum_arena.glb`)** framed by floating waterfall sky islands against **4 animated Giant Subject Bosses** (*Quill Warden*, *Brass Automaton*, *Alchemist Titan*, *Logic Colossus*) sculpted with real involute Sculta gears, glowing cyan arc-reactor core, and piston limbs across 3 phases.
   - Pick **`[1] Quick Strike`**, **`[2] Power Spell`**, **`[3] Guard`** (raises rotating 3D Aegis Shield dome), or **`[4] Heal`**—answer a Cambridge question in **< 6 seconds** for a **Speed CRIT** that staggers the boss!

---

## Verified Cambridge Curriculum (`500` Curated + Thousands of Procedural Questions)
- **500 Curated Cambridge Questions** covering individual grades **Year 7 through Year 13** across all 4 subjects (`0861/0862/0893/0860`, IGCSE `0500/0580/0610-0625/0478`, AS & A Level `9093/9709/9700-9702/9618`).
- **Deep 4-Subject × 7-Grade Procedural Engine (`src/data/procedural.ts`):** Generates thousands of randomized exact-answer questions across Mathematics, Science formulas, Computer Science (binary, hex, two's complement, parity, logic gates, modulo, trace tables, RPN, Big-O), and combinatorial English (word classes, active/passive voice, clause structure, rhetoric, linguistics).
- **Automated Accuracy Verification (`npm run verify:questions`):** Audits all **500 curated questions** and **14,000 sampled procedural questions** (`500` per every `4 × 7 = 28` bucket) with independent formula recomputation—verified **0 errors, 0 duplicate options, 0 rounding mismatches**.

---

## 3D Asset Pipeline (`sculta` + `bonedry`) & Musical Audio
- **24 Crafted `.glb` Assets (~2.08 MB total)** in `public/assets/models/`, reproducibly generated by `tools/generate-assets/generate-all.mjs`:
  - **`sculta` (18 Watertight Stylized Worlds, Towers & Props):** `td_island.glb`, `ruin_island.glb`, `colosseum_arena.glb`, `castle_keep.glb`, `bridge_timber.glb`, `spawn_portal.glb`, `build_pedestal.glb`, `tower_archer.glb`, `tower_ice.glb`, `tower_cannon.glb`, `tower_lightning.glb`, `crystal_shrine.glb`, `skytile_pad.glb`, `island_hub.glb`, `prop_tree_pine.glb`, `prop_tree_oak.glb`, `prop_cactus.glb`, `prop_rock.glb`.
  - **`bonedry` (6 Front-Facing `+Z` Multi-Joint Animated Rigs):** `hero_knight.glb` (6 clips), `boss_colossus.glb` (Clockwork Brass Automaton, 5 clips), `enemy_dragon.glb` (winged dragon, roaring jaw & 2-segment wings/tail), `enemy_orc.glb`, `enemy_knight.glb`, `enemy_goblin.glb`.
- **Warm Musical Web Audio (`src/utils/audio.ts`):** Filtered sine/triangle chimes, pentatonic streak progressions, soft thuds, and persistent Master Volume + Mute control.

---

## Local Development, Verification & Desktop Packaging
```bash
# 1. Install dependencies
npm install

# 2. Run as Native Electron Desktop App (dev mode)
npm run desktop:dev

# 3. Verify TypeScript & run Automated Cambridge Question Accuracy Audit (500 curated + 14,000 procedural)
npm run typecheck
npm run verify:questions

# 4. Package standalone Windows Portable & Setup .exe (outputs to release/)
npm run desktop:build

# (Optional) Regenerate all 24 .glb assets when local sculta/ & bonedry/ folders are present
npm run assets:generate
```

## AI Tools & Credits Disclosure
In accordance with **Cosmo Hacks 2026 Official Rules**:
- **Runtime AI:** **None.** StudyFort 3D Desktop uses zero external AI APIs, cloud servers, or API keys at runtime.
- **3D Authoring Tools:** Local pure-Rust WASM engines `sculta` (procedural 3D CAD/polyhedral modeling) and `bonedry` (skeletal rigging and procedural animation) were used to author all 24 `.glb` assets.
- **Development AI Assistance:** AI coding assistance (Google Antigravity / Gemini) was used during the official Cosmo Hacks 2026 build window to help implement the Electron desktop shell, Three.js 3D game engines, Light/Dark studio UI, automated verification suite, musical Web Audio synth, and original Cambridge practice questions. Product direction, reference curation, testing, and final review were led by the student participant.
- **Open-Source Libraries:** Electron, electron-builder, React, Vite, TypeScript, Tailwind CSS, Three.js, Lucide Icons, and `@fontsource` (bundled offline *Fredoka*, *Plus Jakarta Sans*, and *JetBrains Mono*).

*Disclaimer: Independent student hackathon project; not affiliated with Cambridge Assessment International Education.*
