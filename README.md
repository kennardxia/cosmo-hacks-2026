# StudyFort 3D — Cambridge-Aligned 3D WebGL Study Game World

> **Built for Cosmo Hacks 2026**
> - **Division:** Middle & High School (Ages 13–18)
> - **Theme:** *Tech for Student & Community Life*
> - **Engine:** 100% Offline-first **Three.js (WebGL 3D)** + React + TypeScript PWA (zero external models, textures, servers, or AI APIs)

## Why StudyFort 3D?
Most study apps feel like flat multiple-choice worksheets with stickers on top—students get bored fast. Inspired by the engaging real-time mechanics behind **Gimkit**, **Blooket**, **Subway Surfers**, **PolyTrack**, and **Areng 3D Tower Defense**, **StudyFort 3D** puts **Cambridge Pathway (Years 7–13)** revision directly inside **3 real-time 60 FPS 3D WebGL games** where movement, jumping, dashing, orbiting cameras, and unlocking 3D heroes make studying genuinely fun.

---

## Live 3D World & 3 Interactive 3D Games
- **Live 3D Floating Kingdom Hub:** Drag to orbit your sunlit 3D floating island, castle keep, waterfall, and currently equipped 3D Hero.
- **3D Hero Vault (6 Unlockable Playable 3D Skins):** Spend **Study Coins** earned from answering Cambridge questions to inspect in 360° 3D and unlock *Emerald Knight, Sunstone Ranger, Glacier Archmage, Cobalt Vanguard, Solar Paladin*, and the winged *Crimson Dragonlord*—playable across the Hub, Sky Runner 3D, and Arena Survivors 3D.

1. **Bastion 3D Tower Defense (`Three.js` Orbit Camera + Raycasting)**
   - **3 Selectable 3D Biomes:** *Emerald Valley* (with glowing river & timber bridges), *Sunstone Gorge*, and *Frostpeak Citadel*—each with **12 raised 3D stone build pedestals**.
   - **4 Animated 3D Towers (Lv 1 → Lv 3):** *Archer Keep*, *Frost Obelisk*, *Cannon Bastion* (arcing AoE bombs), and *Storm Spire* (jagged 3D chain lightning).
   - **5 Articulated 3D Enemies:** *Goblin Scout, Skeleton Runner, Orc Brute, Iron Knight*, and winged *3D Dragon Warlord Bosses* (Waves 3, 6, 9, 10).
   - **Interactive 3D Controls:** Right-drag or `Q/E` to orbit, scroll to zoom, click 3D pedestals to build/upgrade, press `G` for Quiz Gold, and drop **3D Orbital Meteors (`M`)** onto any spot on the map!

2. **Sky Runner 3D — Quiz Gates (Zero-Pause 3D Action Runner)**
   - Sprint down a floating 4-lane 3D sky highway surrounded by sunlit clouds and floating islands!
   - Steer with `A/D` or `←/→` (or click lanes A–D), press `Space / W / ↑` to **jump over red 3D barriers**, scoop spinning 3D Gold Coins, and **smash directly through the glowing 3D `A / B / C / D` Answer Gate** across 10 escalating zones.
   - Right gate shatters into 3D golden shards with a **Hyper Turbo FOV Boost**; wrong gate displays an instant Cambridge explanation toast without breaking game flow.

3. **Arena Survivors 3D (360° 3D Action-RPG Colosseum)**
   - Move freely in 360° across a sunlit 3D stone colosseum (`WASD` / Arrow keys) with invulnerable **`Space` Dash** and auto-aim energy bolts.
   - Collect magnet-pulled **3D XP Gems** and step onto glowing **Cyan Knowledge Shrines** to open the **Cambridge Power Forge**—answer correctly to stack **3D Orbiting Fire Blades**, **Multi-Bolt Volleys**, **Storm Pulse Auras**, **Winged Boots**, and defeat the **Wave 5 Giant 3D Subject Boss** (*Quill Warden*, *Brass Automaton*, *Alchemist Titan*, or *Logic Colossus*)!

---

## Cambridge Curriculum & Question Engine
- **300 Curated Built-In Questions** (25 per each of 12 Subject × Year tiers) mapped to official Cambridge syllabuses and Cambridge University Press (CUP) coursebooks:

| Cambridge Year Tier | English | Mathematics | Science | Computer Science |
| :--- | :--- | :--- | :--- | :--- |
| **Years 7–9** *(Lower Secondary · Stages 7–9)* | **0861** — *Lower Secondary English Learner's Books 7–9* (CUP) | **0862** — *Lower Secondary Mathematics Learner's Books 7–9* (Byrd et al., CUP) | **0893** — *Lower Secondary Science Learner's Books 7–9* (Jones et al., CUP) | **0860** — *Lower Secondary Computing Learner's Books 7–9* (Ellis & Lawrey, CUP) |
| **Years 10–11** *(Cambridge IGCSE)* | **0500** — *IGCSE First Language English Coursebook* (Cox, CUP) | **0580** — *IGCSE Mathematics Core & Extended Coursebook* (Morrison & Hamshaw, CUP) | **0610 / 0620 / 0625** — *IGCSE Biology, Chemistry & Physics* (CUP) | **0478** — *IGCSE Computer Science Coursebook* (Lawrey & Ellis, CUP) |
| **Years 12–13** *(Cambridge AS & A Level)* | **9093** — *AS & A Level English Language Coursebook* (Gould & Rankin, CUP) | **9709** — *AS & A Level Mathematics Coursebooks* (Pemberton & Gilbey, CUP) | **9700 / 9701 / 9702** — *AS & A Level Biology, Chemistry & Physics* (CUP) | **9618** — *AS & A Level Computer Science Coursebook* (Langfield & Duddell, CUP) |

- **Procedural Math & CS Engine:** Generates fresh Cambridge Mathematics (`0862`/`0580`/`9709`) and Computer Science (`0860`/`0478`/`9618`) problems on the fly.
- **Fisher-Yates Shuffled-Bag Randomizer:** Every run starts on a random question, shuffles all 4 options on every draw, and cycles the entire bag before repeating.
- **Save v4 & Portable JSON Backup:** Synchronous `localStorage` auto-save (`studyfort_save_v4`), 8 Scholar Ranks, Daily Streak, Weak-Spot Spaced Retry (2 consecutive right answers to clear), Study Coins & 3D Skin unlocks, plus 1-click **Export Save / Restore Save (`.json`)**.

---

## How to Run Locally
```bash
npm install
npm run dev
npm run typecheck
npm run build
```

## Architecture
```text
src/
  three/sceneKit.ts            # Shared Three.js renderer, sunlit lighting, 6 3D Hero rigs, monsters, props & particles
  config/
    skins.ts                   # 6 unlockable 3D Hero skins (Starter -> Legendary Dragonlord)
    subjects.ts                # 4 locked Cambridge subjects, 3 Year tiers, CUP coursebooks & Scholar Ranks
  data/                        # 300 curated Cambridge questions + procedural.ts Math/CS generator
  utils/
    audio.ts                   # Zero-asset Web Audio 3D game SFX synthesizer
    quizPicker.ts              # Fisher-Yates Shuffled-Bag Randomizer
    storage.ts                 # Save v4 auto-save, coins, skin unlocks, JSON backup & legacy migration
  games/
    td-3d/                     # Bastion 3D Tower Defense (3 biomes, orbit cam, 4 towers, 3D meteor)
    runner-3d/                 # Sky Runner 3D (4 lanes, jump barriers, coins, smashable 3D Quiz Gates)
    arena-3d/                  # Arena Survivors 3D (360° WASD + Dash, Orbiting 3D Blades, Wave 5 3D Boss)
  components/                  # Hub3DCanvas, HubView, VaultView (360° 3D turntable), Navbar, QuizModal, Progress, Recap
```

## AI Tools Disclosure
In accordance with **Cosmo Hacks 2026 Official Rules**:
- **Runtime AI:** **None.** StudyFort 3D runs 100% offline in the browser with zero external APIs or API keys.
- **Development AI Assistance:** AI coding assistance (Google Antigravity / Gemini) was used during the official build period to help architect the Three.js 3D game engines, React/TypeScript HUD, and original Cambridge syllabus practice questions. Direction, game concepts, quality evaluation, and final review were driven by the participant.

*Disclaimer: Independent student hackathon project; not affiliated with Cambridge Assessment International Education.*
