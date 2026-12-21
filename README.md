# StudyFort 3D Desktop — Cambridge-Aligned 100% Offline 3D Study Game World

> **Built for Cosmo Hacks 2026**
> - **Division:** Middle & High School (Ages 13–18)
> - **Theme:** *Tech for Student & Community Life*
> - **Platform:** Native **Windows Desktop App** (Electron + Vite + Three.js WebGL 60 FPS) & Offline Web App — **zero login, zero server, zero runtime AI APIs**

## Why StudyFort 3D Desktop?
Most study apps feel like flat multiple-choice forms with stickers on top, and popular classroom game sites require constant internet access, paid subscriptions, or live lobbies. **StudyFort 3D Desktop** turns genuine **Cambridge Pathway (Years 7–13)** revision across **4 core subjects** (*English, Mathematics, Science, Computer Science*) into a bright, sunlit, 60 FPS **3D indie game studio desktop app** that runs **100% offline**—complete with locally bundled fonts, crafted `.glb` 3D models & rigged animations, atomic native disk saves, and an adaptive Weak-Spot mastery engine.

---

## Interactive Desktop Game Launcher & 3 Core 3D Games
- **Interactive Desktop Game Launcher (Live 3D Mode Stage):** Two-column native desktop studio interface with Cambridge Year/Subject loadout cards, Scholar Rank medallion, Weak-Spot quick-drill banner, and a live 360° draggable Three.js showcase stage that dynamically previews whichever 3D world you select (*Bastion Fortress + Flapping Dragon*, *SkyTiles Arena*, or *Colosseum Boss Duel*) with live BoneDry animation triggers (`Idle`, `Run`, `Jump`, `Attack`, `Hit`) and turntable spin controls.
- **3D Vault & Craft Model Gallery:** Inspect all **6 unlockable playable 3D Hero skins** (*Emerald Knight, Sunstone Ranger, Glacier Archmage, Cobalt Vanguard, Solar Paladin*, and winged *Crimson Dragonlord*) AND browse our **10-model Sculta + BoneDry 3D Gallery** (*Dragon Warlord Boss, Relic Colossus Boss, Orc Warbrute, Dread Iron Knight, Goblin Scout, Citadel Stronghold*, and all 4 towers) on a 360° turntable with live multi-joint BoneDry animation clips.

1. **Bastion 3D Tower Defense**
   - **Sculpted Floating Cliff Biomes:** *Emerald Valley* (animated flowing river, shore stones, timber bridges, cliff waterfalls), *Sunstone Gorge*, and *Frostpeak Citadel*—each with **12 octagonal stone pedestals**, drifting clouds, bobbing mini-islands, and GPU `InstancedMesh` cobblestones & foliage.
   - **4 Crafted 3D Towers (Lv 1 → Lv 3):** *Archer Keep*, *Frost Obelisk*, *Cannon Bastion*, and *Storm Spire*—each with range rings, targeting modes (`FIRST`/`STRONG`/`CLOSE`), and 70% sell refund.
   - **5 Animated 3D Enemies + 10 Waves:** *Goblin Scout, Skeleton Runner, Orc Brute, Iron Knight*, and our **Winged 3D Dragon Warlord Boss** (Waves 3, 6, 9, 10).
   - **Controls:** Click 3D pedestals to build/upgrade · **Right-drag / `Q`/`E`** to orbit · **Scroll** to zoom · **`G`** for Quiz Gold · **`M`** for **3-Crystal Orbital Meteor Strike** (lights up 1 crystal per consecutive correct answer).

2. **SkyTiles 3D: Quiz Drop *(8-Player Sky Survival)***
   - *Fall Guys / Color Block*-inspired sky survival arena against **7 animated 3D AI rivals** across **8 escalating rounds**.
   - A Cambridge question displays with an 8–10s live countdown as everyone sprints (`WASD`/Arrows) and jumps (`Space`)—or clicks an `A/B/C/D` tile card—onto color-coded suspended sky platforms.
   - When time expires, the **3 wrong tiles shatter** and send anyone on them plunging into the clouds with real skeletal fall animations! Earn streak perks (**Speed Feather**, **50/50 Hint Pulse `[F]`**, and **Cloud Rescue Shield**) while missed questions log straight into your Weak-Spot Queue with concise explanations.

3. **Boss Raid 3D: Relic Duel *(Cinematic 1v1 3-Phase Boss Fight)***
   - Face 4 towering animated **Giant Subject Bosses** (*Quill Warden*, *Brass Automaton*, *Alchemist Titan*, *Logic Colossus*) inside a sunlit floating stone colosseum.
   - Move freely in 360° (`WASD`/Arrows) and trigger invulnerable **`Space` Dash** to evade glowing red floor attack telegraphs (Meteor Slams, Crimson Cleave Beams, and dash-through Relic Shockwaves) across **3 escalating boss phases**.
   - Scoop **3 glowing Mana Shards** around the colosseum and press **`E`** for a **Spellcast Quiz Burst**—answer right in **< 6 seconds** for a **Critical Relic Beam (`265 DMG`)** that **staggers the boss for 2.5s**!

---

## 3D Asset Pipeline (`sculta` + `bonedry`)
All **21 studio-grade `.glb` 3D assets (~1.45 MB total)** live in `public/assets/models/` and are reproducibly generated from pure-Rust headless WASM scripts stored in `tools/generate-assets/generate-all.mjs`:
- **`sculta` (15 Watertight Stylized 3D Worlds, Towers & Props):** `tower_archer.glb`, `tower_ice.glb`, `tower_cannon.glb`, `tower_lightning.glb`, `castle_keep.glb`, `spawn_portal.glb`, `build_pedestal.glb`, `crystal_shrine.glb`, `bridge_timber.glb`, `skytile_pad.glb`, `island_hub.glb`, `colosseum_arena.glb`, `prop_tree_pine.glb`, `prop_cactus.glb`, `prop_rock.glb`, plus multi-part articulated character/boss/dragon meshes featuring lofted cuirasses, armet helms, tapered bezier-swept horns, diamond blades, embossed kite shields, and ribbed wings.
- **`bonedry` (6 Multi-Joint Articulated Character & Boss Rigs):** Direct `sculta -> bonedry` interop (`load() | rig_from_parts(...) | joint(...) | pack_clips(...)`) preserving 100% of Sculta's sculpted armor and PBR materials with spine/elbow/knee/jaw/2-segment-wing articulation across `hero_knight.glb` (6 clips: `idle`, `run`, `jump`, `attack`, `hit`, `fall`), `boss_colossus.glb` (5 clips), `enemy_dragon.glb` (2-segment flapping wingbeat + roaring jaw + whipping tail), `enemy_orc.glb`, `enemy_knight.glb`, and `enemy_goblin.glb`.
- Loaded in Three.js via `GLTFLoader` + `SkeletonUtils.clone()` + `AnimationMixer` (`src/three/assetLoader.ts`) with action-locked one-shot clips, smooth angle interpolation, turn banking, jump squash-and-stretch, full GPU disposal (`disposeScene`), and safe procedural fallbacks.

---

## Cambridge Curriculum & Adaptive Save Engine
- **300 Curated Built-In Questions** (25 per each of 12 Subject × Year tiers) mapped to official Cambridge syllabuses & CUP coursebooks:

| Cambridge Year Tier | English | Mathematics | Science | Computer Science |
| :--- | :--- | :--- | :--- | :--- |
| **Years 7–9** *(Lower Secondary)* | **0861** — *Lower Secondary English 7–9* (CUP) | **0862** — *Lower Secondary Math 7–9* (CUP) | **0893** — *Lower Secondary Science 7–9* (CUP) | **0860** — *Lower Secondary Computing 7–9* (CUP) |
| **Years 10–11** *(Cambridge IGCSE)* | **0500** — *IGCSE First Language English* (CUP) | **0580** — *IGCSE Math Core & Extended* (CUP) | **0610 / 0620 / 0625** — *IGCSE Bio/Chem/Phys* (CUP) | **0478** — *IGCSE Computer Science* (CUP) |
| **Years 12–13** *(AS & A Level)* | **9093** — *AS & A Level English Language* (CUP) | **9709** — *AS & A Level Mathematics* (CUP) | **9700 / 9701 / 9702** — *AS & A Level Sciences* (CUP) | **9618** — *AS & A Level Computer Science* (CUP) |

- **Procedural Math & CS Drills** (`src/data/procedural.ts`) + **Fisher-Yates Shuffled-Bag Randomizer** (`src/utils/quizPicker.ts`).
- **Native Desktop Save & Mastery System:** Atomic Electron IPC saves to `userData/studyfort-save.json` (auto-migrating `studyfort_save_v4`), 8 Scholar Ranks, Daily Streak, 300-Question Mastery Matrix, Weak-Spot Queue (clears only after **2 consecutive right answers**), plus native OS **Export / Restore `.json`** backup dialogs.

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
public/assets/models/          # 21 crafted sculta & bonedry .glb models (~1.45 MB total)
tools/generate-assets/         # Reproducible sculta (.sculta) & bonedry (.bd) generation pipeline
src/
  three/
    sceneKit.ts                # Sunlit Three.js renderer, lighting, clouds, particles & procedural fallbacks
    assetLoader.ts             # GLTFLoader cache, SkeletonUtils.clone(), AnimationMixer & 6-skin tinting
  config/                      # 4 locked Cambridge subjects, 12 CUP syllabuses, 6 3D hero skins, Scholar Ranks
  data/                        # 300 curated Cambridge questions + procedural Math/CS generator
  utils/                       # Fisher-Yates randomizer, Save v4 + Electron IPC bridge, Web Audio SFX synth
  games/
    td-3d/                     # Bastion 3D Tower Defense (3 floating biomes, 4 towers, Dragon Boss, 3-Crystal Meteor)
    skytiles-3d/               # SkyTiles 3D: Quiz Drop (8-player sky survival vs 7 BoneDry AI rivals)
    bossraid-3d/               # Boss Raid 3D: Relic Duel (1v1 3-phase boss fight with red floor telegraphs & Crits)
  components/                  # Frameless desktop Navbar, full-viewport Hub, 360° 3D Vault, QuizModal, Progress, Recap
```

## AI Tools & Credits Disclosure
In accordance with **Cosmo Hacks 2026 Official Rules**:
- **Runtime AI:** **None.** StudyFort 3D Desktop uses zero external AI APIs, cloud servers, or API keys at runtime.
- **3D Authoring Tools:** Local pure-Rust WASM engines `sculta` (procedural 3D CAD/meshes) and `bonedry` (skeletal rigging, cloth physics, and procedural animations) were used to author all 21 `.glb` assets.
- **Development AI Assistance:** AI coding assistance (Google Antigravity / Gemini) was used during the official Cosmo Hacks 2026 build window to help implement the Electron desktop wrapper, Three.js 3D game engines, React/TypeScript HUD, and original Cambridge practice questions. Direction, product design, gameplay choices, verification, and final review were led by the student participant.
- **Open-Source Libraries:** Electron, electron-builder, React, Vite, TypeScript, Tailwind CSS, Three.js, Lucide Icons, and `@fontsource` (bundled offline *Fredoka*, *Plus Jakarta Sans*, and *JetBrains Mono*).

*Disclaimer: Independent student hackathon project; not affiliated with Cambridge Assessment International Education.*
