# StudyFort 3D Desktop — Cambridge-Aligned 100% Offline 3D Study Game World

> **Built for Cosmo Hacks 2026**
> - **Division:** Middle & High School (Ages 13–18)
> - **Theme:** *Tech for Student & Community Life*
> - **Platform:** Native **Windows Desktop App** (Electron + Vite + Three.js WebGL 60 FPS) & Offline Web App — **zero login, zero server, zero runtime AI APIs**

## Why StudyFort 3D Desktop?
Most study apps feel like flat multiple-choice forms, while popular classroom quiz games require constant internet access, live lobbies, or paid accounts. **StudyFort 3D Desktop** turns genuine **Cambridge Pathway (Years 7–13)** revision across **4 core subjects** (*Mathematics, Science, English, Computer Science*) into a bright, sunlit, 60 FPS **3D desktop game studio** that runs **100% offline**—with a calm **Tactile Warm Light** desktop UI, locally bundled fonts, crafted `.glb` 3D models & skeletal animations, pleasant musical Web Audio sound design, atomic native disk saves, and an adaptive Weak-Spot mastery engine.

---

## Tactile Warm Light Desktop Studio & 4-Tab Flow
Designed with a crisp warm-light studio surface (`#F5F7FA`), tactile beveled buttons, subject-coded color accents, a **Master Volume slider + Mute toggle**, **`F11` Fullscreen**, and frameless native Windows controls:

- **`Home`:** Quick welcome overview with Daily Study Streak, Scholar Rank & XP bar, accuracy & mastery stats, a **Continue Playing** shortcut, and a Weak-Spot drill card.
- **`Play` (Effortless 3-Step Flow):**
  1. **Select Subject:** *Mathematics*, *Science*, *English*, or *Computer Science* (with live Cambridge syllabus code badges).
  2. **Select Individual Grade:** **`Year 7`, `Year 8`, `Year 9`, `Year 10`, `Year 11`, `Year 12`, `Year 13`** (every grade maps to its specific Cambridge stage and difficulty progression).
  3. **Choose a 3D Game:** 3 visual cards with live sunlit 3D diorama previews—click **`PLAY`** to launch straight into a full-viewport 3D arena.
- **`Skins` (3D Hero Vault & Model Gallery):** Sunlit 360° draggable turntable showcasing all **6 unlockable Study-Coin hero skins** (*Emerald Knight, Sunstone Ranger, Glacier Archmage, Cobalt Vanguard, Solar Paladin*, and winged *Crimson Dragonlord*) with live BoneDry animation buttons (`Idle`, `Run`, `Jump`, `Attack`), plus a **10-model 3D Gallery** of our crafted bosses, enemies, towers, and citadel.
- **`Progress`:** 8 Scholar Ranks, Daily Streak, Mastery Matrix across all 4 subjects & Cambridge levels, Weak-Spot Review Queue (missed questions return until answered right **twice in a row**), and native OS **Export / Restore `.json`** save backup dialogs.

---

## 3 Playable 3D Games

1. **`Tower Defense` *(Strategy · 10 Waves)***
   - **3 Sculpted Floating Cliff Biomes:** *Emerald Valley* (flowing river, shore stones, timber bridges, waterfalls, cliffside fences), *Sunstone Gorge*, and *Frostpeak Citadel*—each with **12 glowing octagonal pedestals**, drifting clouds, and `InstancedMesh` terrain props.
   - **4 Upgradeable 3D Towers (Lv 1 → Lv 3):** *Archer Keep*, *Frost Obelisk*, *Cannon Bastion*, and *Storm Spire*, with 3D range rings, targeting modes (`FIRST`/`STRONG`/`CLOSE`), and 70% sell refund.
   - **5 Animated Enemies + Winged Dragon Boss:** *Goblin Scout, Skeleton Runner, Orc Brute, Iron Knight*, and the **Winged 3D Dragon Warlord** (Waves 3, 6, 9, 10).
   - **Controls:** Click pedestals to build/upgrade · **Right-drag / `Q`/`E`** to orbit · **Scroll** to zoom · **`G`** for Quiz Gold · **`M`** for the **3-Crystal Orbital Meteor Strike** (charges 1 crystal per consecutive right answer).

2. **`Tile Drop` *(Sky Survival · 8 Rounds)***
   - Bright sky-arena survival on a **4×4 grid of 16 beveled gold-trimmed `A / B / C / D` suspended tiles** against **7 animated 3D AI rivals**.
   - A Cambridge question + live countdown appears overhead; run (`WASD`/Arrows), sprint (`Shift`), jump (`Space`), or click an `A/B/C/D` answer button to leap onto the safe sector before the **3 wrong tiles shatter** and drop contestants into the clouds!
   - Earn streak perks: **Speed Boost**, **`FREEZE [F]`** (eliminates 1 wrong tile & adds `+2.5s` to the clock), and **Cloud Rescue Shield**.

3. **`Boss Battle` *(Turn-Based 3D RPG Duel)***
   - Smooth, cinematic **1v1 turn-based 3D RPG battle** inside a sunlit arched sandstone colosseum against **4 animated Giant Subject Bosses** (*Quill Warden*, *Brass Automaton*, *Alchemist Titan*, *Logic Colossus*) across **3 escalating phases**.
   - Pick from 4 tactical moves: **`[1] Quick Strike`**, **`[2] Power Spell`**, **`[3] Guard`** (raises a glowing 3D Aegis Shield dome), or **`[4] Heal`**—then answer a Cambridge question to unleash animated 3D attacks with dynamic camera zoom, spell beams, and floating damage popups.
   - Answering right in **under 6 seconds** triggers a **Speed CRIT** that deals bonus damage and **staggers the boss** so it skips its counterattack!

---

## True Grade-by-Grade Cambridge Curriculum & Endless Question Pool
- **384 Curated Cambridge Questions** spanning every individual grade **Year 7 through Year 13**, mapped to official Cambridge Pathway syllabuses & CUP coursebooks:

| Individual Grades | Cambridge Stage | English | Mathematics | Science | Computer Science |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Year 7 · Year 8 · Year 9** | Lower Secondary (Stages 7–9) | **0861** (*Lower Sec. English 7–9*) | **0862** (*Lower Sec. Math 7–9*) | **0893** (*Lower Sec. Science 7–9*) | **0860** (*Lower Sec. Computing 7–9*) |
| **Year 10 · Year 11** | Cambridge IGCSE | **0500** (*First Language English*) | **0580** (*IGCSE Math Core & Ext.*) | **0610 / 0620 / 0625** (*Bio/Chem/Phys*) | **0478** (*IGCSE Computer Science*) |
| **Year 12 · Year 13** | Cambridge AS & A Level | **9093** (*AS & A Level English*) | **9709** (*AS & A Level Math*) | **9700 / 9701 / 9702** (*AS & A Sciences*) | **9618** (*AS & A Level CS*) |

- **4-Subject × 7-Grade Procedural Question Engine (`src/data/procedural.ts`):** Generates fresh randomized questions across **Mathematics** (arithmetic, algebra, quadratics, trig, differentiation, vectors), **Science** (density, speed/acceleration, Ohm's law, power, moles/stoichiometry, kinetic energy), **Computer Science** (binary/hex/denary, two's complement, logic gates, bitwise shifts, trace tables, RPN), and **English** (grammar, syntax, literary devices, rhetoric, linguistics)—yielding thousands of unique practice variations.
- **Fisher-Yates Shuffled-Bag Randomizer (`src/utils/quizPicker.ts`):** Guarantees randomized answer order, zero back-to-back repeats, and automatic Weak-Spot prioritization.

---

## 3D Asset Pipeline (`sculta` + `bonedry`) & Musical Audio
- **21 Crafted `.glb` Assets (~1.47 MB total)** in `public/assets/models/`, reproducibly generated via `tools/generate-assets/generate-all.mjs`:
  - **`sculta` (15 Watertight Stylized Models):** Boolean-cut Gothic `castle_keep.glb` (arched windows, iron portcullis ribs, battlements), `island_hub.glb`, `colosseum_arena.glb`, `skytile_pad.glb`, all 4 towers (`tower_archer`, `tower_ice`, `tower_cannon`, `tower_lightning`), `spawn_portal`, `build_pedestal`, `crystal_shrine`, `bridge_timber`, and biome props.
  - **`bonedry` (6 Front-Facing Multi-Joint Animated Rigs):** Direct `sculta -> bonedry` interop preserving sculpted armor & PBR materials across `hero_knight.glb` (6 clips: `idle`, `run`, `jump`, `attack`, `hit`, `fall`), `boss_colossus.glb` (5 clips), `enemy_dragon.glb` (2-segment flapping wings + roaring jaw + tail), `enemy_orc.glb`, `enemy_knight.glb`, and `enemy_goblin.glb`.
  - Loaded via Three.js `GLTFLoader` + `SkeletonUtils.clone()` + `AnimationMixer` (`src/three/assetLoader.ts`) with bright sunlit `ACESFilmicToneMapping`, full GPU disposal (`disposeScene`), and procedural fallbacks.
- **Pleasant Musical Web Audio (`src/utils/audio.ts`):** Warm filtered sine/triangle synth with smooth ADSR envelopes, pentatonic chime streaks, soft wooden thuds on misses, and live **Master Volume** + Mute controls.

---

## Local Development & Desktop Packaging Commands
```bash
# 1. Install dependencies
npm install

# 2. Run as Native Electron Desktop App (dev mode with live reload)
npm run desktop:dev

# 3. Run in browser (Vite web dev server)
npm run dev

# 4. Type-check & verify Vite production bundle
npm run typecheck
npm run build

# 5. Package standalone Windows Portable & Setup .exe (outputs to release/)
npm run desktop:build

# (Optional) Regenerate all 21 .glb 3D assets if local sculta/ & bonedry/ folders are present
npm run assets:generate
```

## Architecture
```text
electron/
  main.ts / preload.ts         # Frameless Electron shell, F11 fullscreen, atomic IPC save & OS file dialogs
  build-electron.mjs           # esbuild compiler -> dist-electron/main.cjs & preload.cjs
  dev-desktop.mjs              # Launches Vite + Electron seamlessly on Windows
  build-desktop.mjs            # Compiles Electron + offline Vite (base="./") + Windows .exe via electron-builder
public/assets/models/          # 21 crafted sculta & bonedry .glb models (~1.47 MB total)
tools/generate-assets/         # Reproducible sculta (.sculta) & bonedry (.bd) generation pipeline
src/
  three/
    sceneKit.ts                # Sunlit Three.js renderer, ACESFilmic lighting, clouds, particles & fallbacks
    assetLoader.ts             # GLTFLoader cache, SkeletonUtils.clone(), AnimationMixer & 6-skin tinting
  config/                      # 4 Cambridge subjects, individual Years 7–13, 12 CUP syllabuses, 6 skins, 8 ranks
  data/                        # 384 curated Cambridge questions + 4-subject × 7-grade procedural generator
  utils/                       # Fisher-Yates randomizer, Save v4 + Electron IPC bridge, musical Web Audio synth
  games/
    td-3d/                     # Tower Defense (3 floating biomes, 4 towers, Dragon Boss, 3-Crystal Meteor)
    skytiles-3d/               # Tile Drop (4×4 beveled gold sky grid vs 7 BoneDry AI rivals)
    bossraid-3d/               # Boss Battle (Cinematic Turn-Based 3D RPG Colosseum duel, 3 Boss phases)
  components/                  # Tactile Warm Light Navbar, Home, 3-Step Play, 3D Skins Vault, Progress, QuizModal
```

## AI Tools & Credits Disclosure
In accordance with **Cosmo Hacks 2026 Official Rules**:
- **Runtime AI:** **None.** StudyFort 3D Desktop uses zero external AI APIs, cloud servers, or API keys at runtime.
- **3D Authoring Tools:** Local pure-Rust WASM engines `sculta` (procedural 3D CAD/meshes) and `bonedry` (skeletal rigging and procedural animations) were used to author all 21 `.glb` assets.
- **Development AI Assistance:** AI coding assistance (Google Antigravity / Gemini) was used during the official Cosmo Hacks 2026 build window to help implement the Electron desktop wrapper, Three.js 3D game engines, Tactile Warm Light React/TypeScript UI, musical Web Audio synth, and original Cambridge practice questions. Product direction, visual references, gameplay design, testing, and final review were led by the student participant.
- **Open-Source Libraries:** Electron, electron-builder, React, Vite, TypeScript, Tailwind CSS, Three.js, Lucide Icons, and `@fontsource` (bundled offline *Fredoka*, *Plus Jakarta Sans*, and *JetBrains Mono*).

*Disclaimer: Independent student hackathon project; not affiliated with Cambridge Assessment International Education.*
