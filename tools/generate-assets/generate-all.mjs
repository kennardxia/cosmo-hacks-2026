#!/usr/bin/env node
/**
 * Reproducible 3D Asset Generation Pipeline for StudyFort 3D Desktop
 * Uses local pure-Rust WASM engines:
 *   - Sculta  (sculta/bin/sculta.mjs)     -> watertight stylized .glb props & architecture
 *   - BoneDry (bonedry/npm/bin/bonedry.mjs) -> rigged & animated .glb characters & dragon boss
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const SCULTA_CLI = path.join(ROOT, 'sculta', 'bin', 'sculta.mjs');
const BONEDRY_CLI = path.join(ROOT, 'bonedry', 'npm', 'bin', 'bonedry.mjs');

const SCULTA_DIR = path.join(__dirname, 'sculta');
const BONEDRY_DIR = path.join(__dirname, 'bonedry');
const OUT_MODELS = path.join(ROOT, 'public', 'assets', 'models');
const OUT_PREVIEWS = path.join(__dirname, 'previews');

for (const d of [SCULTA_DIR, BONEDRY_DIR, OUT_MODELS, OUT_PREVIEWS]) {
  fs.mkdirSync(d, { recursive: true });
}

// ============================================================================
// 1. SCULTA RECIPES (Z-up meters -> exported as Y-up glTF 2.0 .glb)
// ============================================================================
const SCULTA_RECIPES = {
  build_pedestal: `
# Octagonal stone pedestal with inlaid golden rune ring
base = cyl(1.08, 0.24, segs=8, z0=0)
  | bevel(top_rim, 0.05, segs=1)
  | mat("ped_stone", color=(0.76, 0.72, 0.64), roughness=0.84)

rune_ring = pipe(0.78, 0.62, 0.06, segs=8, z0=0.22)
  | mat("ped_gold", color=(0.95, 0.72, 0.20), metallic=0.55, roughness=0.32)

inner_cap = cyl(0.60, 0.05, segs=8, z0=0.22)
  | mat("ped_slate", color=(0.36, 0.43, 0.50), roughness=0.72)
`,

  tower_archer: `
# Stylized Fantasy Archer Watchtower (stone base + timber parapet + emerald roof + ballista)
stone_base = cone(0.86, 0.68, 1.35, segs=8, z0=0)
  | mat("arch_stone", color=(0.80, 0.76, 0.68), roughness=0.84)

timber_deck = box(1.36, 1.36, 0.24, z0=1.32)
  | bevel(vertical, 0.08, segs=1)
  | mat("arch_wood", color=(0.56, 0.35, 0.18), roughness=0.82)

posts = box(0.14, 0.14, 0.92, at=[(-0.52, -0.52, 1.98), (0.52, -0.52, 1.98), (-0.52, 0.52, 1.98), (0.52, 0.52, 1.98)])
  | mat("arch_post", color=(0.45, 0.27, 0.14), roughness=0.84)

roof = cone(1.05, 0.04, 0.95, segs=4, z0=2.36)
  | rot(0, 0, 45)
  | mat("arch_emerald", color=(0.14, 0.74, 0.38), roughness=0.52)

finial = icosphere(0.14, subdiv=1, at=(0, 0, 3.32))
  | mat("arch_gold", color=(0.96, 0.72, 0.19), metallic=0.65, roughness=0.28)

bow_frame = box(0.92, 0.14, 0.12, at=(0, 0.34, 1.72))
  | add(box(0.14, 0.76, 0.12, at=(0, 0.16, 1.72)))
  | mat("arch_crossbow", color=(0.88, 0.66, 0.22), metallic=0.45, roughness=0.35)
`,

  tower_ice: `
# Stylized Frost Obelisk (slate plinth + frost runes + hovering faceted crystal + ice halo)
plinth = cone(0.86, 0.64, 1.15, segs=6, z0=0)
  | mat("ice_slate", color=(0.35, 0.45, 0.56), roughness=0.72)

collar = cyl(0.72, 0.16, segs=6, z0=1.10)
  | mat("ice_trim", color=(0.82, 0.94, 0.99), metallic=0.35, roughness=0.3)

crystal_low = cone(0.05, 0.48, 0.75, segs=6, z0=1.42)
crystal_high = cone(0.48, 0.03, 1.05, segs=6, z0=2.14)
crystal = crystal_low
  | add(crystal_high)
  | mat("ice_crystal", color=(0.24, 0.78, 0.98), metallic=0.15, roughness=0.18, emissive=(0.18, 0.68, 0.98), emissive_strength=1.4)

halo = torus(0.68, 0.08, segs=12, rings=6, at=(0, 0, 2.05))
  | mat("ice_halo", color=(0.86, 0.96, 1.0), metallic=0.25, roughness=0.22)
`,

  tower_cannon: `
# Stylized Cannon Bastion (heavy masonry + iron bands + swivel mount + mortar barrel)
bastion = cyl(0.88, 1.12, segs=8, z0=0)
  | bevel(top_rim, 0.06, segs=1)
  | mat("can_stone", color=(0.74, 0.70, 0.62), roughness=0.86)

iron_band = pipe(0.92, 0.84, 0.16, segs=8, z0=0.52)
  | mat("can_iron", color=(0.24, 0.28, 0.34), metallic=0.75, roughness=0.38)

turret_base = cyl(0.62, 0.44, segs=8, z0=1.08)
  | mat("can_mount", color=(0.32, 0.36, 0.42), metallic=0.65, roughness=0.4)

barrel = cone(0.32, 0.24, 1.32, segs=10)
  | rot(-72, 0, 0)
  | move(0, 0.35, 1.56)
  | mat("can_barrel", color=(0.20, 0.24, 0.30), metallic=0.82, roughness=0.32)

muzzle_ring = torus(0.26, 0.06, segs=12, rings=6)
  | rot(-72, 0, 0)
  | move(0, 0.98, 1.76)
  | mat("can_crimson", color=(0.92, 0.34, 0.22), metallic=0.45, roughness=0.35)
`,

  tower_lightning: `
# Stylized Storm Spire (obsidian base + brass conductor coils + electric storm orb)
base = cone(0.86, 0.56, 1.18, segs=8, z0=0)
  | mat("storm_stone", color=(0.28, 0.33, 0.40), roughness=0.72)

pylon = cone(0.28, 0.18, 1.55, segs=8, z0=1.10)
  | mat("storm_brass", color=(0.86, 0.66, 0.24), metallic=0.78, roughness=0.28)

coil_1 = torus(0.58, 0.08, segs=12, rings=6, at=(0, 0, 1.55))
  | mat("storm_gold_1", color=(0.96, 0.74, 0.20), metallic=0.82, roughness=0.25)

coil_2 = torus(0.46, 0.07, segs=12, rings=6, at=(0, 0, 2.02))
  | mat("storm_gold_2", color=(0.96, 0.74, 0.20), metallic=0.82, roughness=0.25)

coil_3 = torus(0.34, 0.06, segs=12, rings=6, at=(0, 0, 2.44))
  | mat("storm_gold_3", color=(0.96, 0.74, 0.20), metallic=0.82, roughness=0.25)

orb = icosphere(0.36, subdiv=1, at=(0, 0, 2.94))
  | mat("storm_orb", color=(0.99, 0.88, 0.32), emissive=(0.98, 0.78, 0.18), emissive_strength=1.8, roughness=0.18)
`,

  castle_keep: `
# Stylized Fantasy Castle Stronghold
main_keep = box(2.8, 2.2, 2.4, z0=0)
  | mat("keep_stone", color=(0.85, 0.81, 0.74), roughness=0.84)

turrets = cyl(0.54, 3.1, segs=8, at=[(-1.32, -1.0, 1.55), (1.32, -1.0, 1.55), (-1.32, 1.0, 1.55), (1.32, 1.0, 1.55)])
  | mat("keep_turret", color=(0.66, 0.62, 0.56), roughness=0.86)

turret_roofs = cone(0.74, 0.04, 1.25, segs=8, at=[(-1.32, -1.0, 3.70), (1.32, -1.0, 3.70), (-1.32, 1.0, 3.70), (1.32, 1.0, 3.70)])
  | mat("keep_roof", color=(0.82, 0.28, 0.20), roughness=0.6)

spire = cyl(0.68, 1.85, segs=8, z0=2.32)
  | mat("keep_spire", color=(0.88, 0.84, 0.76), roughness=0.82)

spire_roof = cone(0.98, 0.04, 1.65, segs=8, z0=4.12)
  | mat("keep_spire_roof", color=(0.82, 0.28, 0.20), roughness=0.58)

flagpole = cyl(0.05, 1.1, segs=6, z0=5.65)
  | add(box(0.78, 0.07, 0.38, at=(0.38, 0, 6.45)))
  | mat("keep_gold", color=(0.96, 0.74, 0.20), metallic=0.65, roughness=0.28)

gate = box(1.05, 0.22, 1.42, at=(0, -1.12, 0.71))
  | mat("keep_gate", color=(0.44, 0.26, 0.14), roughness=0.88)
`,

  spawn_portal: `
# Dark Stone Siege Spawn Portal with Glowing Rift
pillars = [box(0.68, 0.68, 2.85, at=(0, sy * 1.15, 1.42)) for sy in [-1, 1]]
  | mat("port_stone", color=(0.24, 0.29, 0.36), roughness=0.82)

lintel = box(0.84, 3.15, 0.65, at=(0, 0, 2.95))
  | bevel(all, 0.06, segs=1)
  | mat("port_crimson", color=(0.66, 0.14, 0.14), roughness=0.62)

rift = box(0.18, 1.85, 2.35, at=(0, 0, 1.35))
  | mat("port_glow", color=(0.98, 0.46, 0.12), emissive=(0.98, 0.42, 0.08), emissive_strength=1.8, alpha=0.78)
`,

  crystal_shrine: `
# Floating Mana Crystal Shrine / Beacon
plinth = cone(0.82, 0.60, 0.65, segs=6, z0=0)
  | mat("shr_stone", color=(0.74, 0.70, 0.62), roughness=0.82)

ring = torus(0.66, 0.07, segs=10, rings=5, at=(0, 0, 0.66))
  | mat("shr_gold", color=(0.96, 0.74, 0.20), metallic=0.6, roughness=0.3)

crystal = cone(0.04, 0.44, 0.68, segs=6, z0=0.92)
  | add(cone(0.44, 0.03, 0.82, segs=6, z0=1.58))
  | mat("shr_crystal", color=(0.22, 0.78, 0.98), emissive=(0.14, 0.68, 0.98), emissive_strength=1.6, roughness=0.2)
`,

  prop_tree_pine: `
# Stylized 3-Tier Low-Poly Pine Tree
trunk = cone(0.24, 0.16, 0.95, segs=6, z0=0)
  | mat("pine_trunk", color=(0.45, 0.28, 0.15), roughness=0.9)

tier_1 = cone(0.94, 0.08, 1.28, segs=6, z0=0.78)
  | mat("pine_leaf_1", color=(0.18, 0.54, 0.26), roughness=0.8)

tier_2 = cone(0.72, 0.06, 1.10, segs=6, z0=1.52)
  | mat("pine_leaf_2", color=(0.24, 0.66, 0.30), roughness=0.78)

tier_3 = cone(0.46, 0.03, 0.85, segs=6, z0=2.20)
  | mat("pine_leaf_3", color=(0.32, 0.76, 0.36), roughness=0.76)
`,

  prop_cactus: `
# Stylized Saguaro Cactus
trunk = cyl(0.24, 1.9, segs=7, z0=0)
  | add(icosphere(0.24, subdiv=1, at=(0, 0, 1.9)))
  | add(box(0.62, 0.22, 0.22, at=(0.34, 0, 1.05)))
  | add(cyl(0.15, 0.65, segs=6, at=(0.58, 0, 1.38)))
  | add(box(0.54, 0.22, 0.22, at=(-0.30, 0, 0.82)))
  | add(cyl(0.14, 0.54, segs=6, at=(-0.50, 0, 1.08)))
  | mat("cactus_green", color=(0.30, 0.62, 0.25), roughness=0.78)
`,

  prop_rock: `
# Faceted Stylized Boulder Cluster
boulder_main = icosphere(0.68, subdiv=1) | scale(1.2, 0.95, 0.78) | align_z0(0)
  | mat("rock_base", color=(0.56, 0.54, 0.50), roughness=0.92)

boulder_side = icosphere(0.42, subdiv=1) | scale(1.1, 0.85, 0.75) | move(0.62, 0.26, 0.24)
  | mat("rock_side", color=(0.48, 0.46, 0.43), roughness=0.92)
`,

  dragon_mesh: `
# Multi-part Stylized Winged Dragon (for BoneDry wing-flap rigging!)
torso = box(1.25, 1.75, 0.96, at=(0, 0, 1.45))
  | bevel(all, 0.14, segs=1)
  | mat("drag_body", color=(0.74, 0.12, 0.12), roughness=0.52)

head = box(0.82, 1.02, 0.72, at=(0, 1.18, 1.98))
  | bevel(all, 0.08, segs=1)
  | add(cone(0.12, 0.02, 0.58, segs=5, at=(-0.28, 0.85, 2.52)))
  | add(cone(0.12, 0.02, 0.58, segs=5, at=(0.28, 0.85, 2.52)))
  | mat("drag_head", color=(0.82, 0.16, 0.14), roughness=0.48)

wing_L = box(1.85, 1.05, 0.12, at=(-1.48, 0, 1.78))
  | mat("drag_wing_L", color=(0.92, 0.36, 0.14), roughness=0.58)

wing_R = box(1.85, 1.05, 0.12, at=(1.48, 0, 1.78))
  | mat("drag_wing_R", color=(0.92, 0.36, 0.14), roughness=0.58)

tail = cone(0.34, 0.04, 1.45, segs=6)
  | rot(90, 0, 0)
  | move(0, -1.45, 1.38)
  | mat("drag_tail", color=(0.68, 0.10, 0.10), roughness=0.55)
`,
};

// ============================================================================
// 2. BONEDRY RECIPES (Rigged & multi-clip animated glTF 2.0 .glb)
// ============================================================================
const BONEDRY_RECIPES = {
  hero_knight: `
// Playable StudyFort Hero: GVB+CoR biped + sword + shield + XPBD cape + 6 packed animations
rig = biped_rig("studyfort_hero", res=24, stiffness=0.55, cor=true, mode="cor")
  | socket("weapon_R", parent="forearm_R", at=(0.0, 0.0, 0.22), rot=(0, 80, 0))
  | equip("sword", socket="weapon_R", scale=1.0)
  | socket("shield_L", parent="forearm_L", at=(0.0, 0.0, 0.16), rot=(0, 0, 90))
  | equip("shield", socket="shield_L", scale=0.85)
  | cloth_cape("cape", attach="chest", width_top=0.38, width_bottom=0.64, length=0.88, cols=5, rows=6, color=(0.84, 0.24, 0.20))

idle = rig
  | animate(name="idle", duration=1.4, fps=24, loop=true)
  | idle_breathe(amp=1.0)
  | cloth_sim(wind=(-0.3, 0.0, 0.0), gust=0.2, substeps=5, iterations=4)

run = rig
  | animate(name="run", duration=0.68, fps=24, loop=true)
  | run_cycle(speed=3.4, stride=1.2)
  | cloth_sim(wind=(-1.4, 0.1, 0.0), gust=0.45, substeps=5, iterations=4)

jump = rig
  | animate(name="jump", duration=0.62, fps=24, loop=false)
  | jump_arc(height=0.68, forward=0.35)

attack = rig
  | animate(name="attack", duration=0.56, fps=24, loop=false)
  | swing_attack(arm="right", damage=30, radius=0.24)

hit = rig
  | animate(name="hit", duration=0.48, fps=24, loop=false)
  | hit_react(dir=(-1, 0, 0), strength=1.0)

fall = rig
  | animate(name="fall", duration=0.85, fps=24, loop=false)
  | idle_breathe(amp=0.4)
  | ragdoll_death(at=0.05, duration=0.80, impulse=(0.0, -0.4, -2.6))

pack = pack_clips([idle, run, jump, attack, hit, fall])
  | lint(swept_collision=false)
`,

  enemy_goblin: `
// Agile Goblin Scout Raider
rig = biped_rig("goblin_scout", res=20, stiffness=0.5, cor=true, mode="cor")
  | scale_rig(0.76)
  | socket("weapon_R", parent="forearm_R", at=(0.0, 0.0, 0.18), rot=(0, 80, 0))
  | equip("axe", socket="weapon_R", scale=0.85)

run = rig
  | animate(name="run", duration=0.58, fps=24, loop=true)
  | run_cycle(speed=3.8, stride=1.15)

walk = rig
  | animate(name="walk", duration=0.8, fps=24, loop=true)
  | walk_cycle(speed=2.2, stride=0.95)

hit = rig
  | animate(name="hit", duration=0.42, fps=24, loop=false)
  | hit_react(dir=(-1, 0, 0), strength=0.9)

pack = pack_clips([run, walk, hit])
  | lint(swept_collision=false)
`,

  enemy_orc: `
// Heavy Orc Brute
rig = biped_rig("orc_brute", res=22, stiffness=0.6, cor=true, mode="cor")
  | scale_rig(1.18)
  | socket("weapon_R", parent="forearm_R", at=(0.0, 0.0, 0.24), rot=(0, 80, 0))
  | equip("greatsword", socket="weapon_R", scale=1.05)

walk = rig
  | animate(name="walk", duration=0.96, fps=24, loop=true)
  | walk_cycle(speed=1.8, stride=0.95)

attack = rig
  | animate(name="attack", duration=0.72, fps=24, loop=false)
  | swing_attack(arm="right", damage=45, radius=0.3)

hit = rig
  | animate(name="hit", duration=0.45, fps=24, loop=false)
  | hit_react(dir=(-1, 0, 0), strength=0.8)

pack = pack_clips([walk, attack, hit])
  | lint(swept_collision=false)
`,

  enemy_knight: `
// Armoured Iron Knight Enemy
rig = biped_rig("iron_knight", res=22, stiffness=0.6, cor=true, mode="cor")
  | scale_rig(1.06)
  | socket("weapon_R", parent="forearm_R", at=(0.0, 0.0, 0.22), rot=(0, 80, 0))
  | equip("sword", socket="weapon_R", scale=1.0)
  | socket("shield_L", parent="forearm_L", at=(0.0, 0.0, 0.16), rot=(0, 0, 90))
  | equip("shield", socket="shield_L", scale=0.95)

walk = rig
  | animate(name="walk", duration=0.88, fps=24, loop=true)
  | walk_cycle(speed=2.1, stride=1.0)

attack = rig
  | animate(name="attack", duration=0.62, fps=24, loop=false)
  | swing_attack(arm="right", damage=35, radius=0.26)

hit = rig
  | animate(name="hit", duration=0.44, fps=24, loop=false)
  | hit_react(dir=(-1, 0, 0), strength=0.85)

pack = pack_clips([walk, attack, hit])
  | lint(swept_collision=false)
`,

  boss_colossus: `
// Giant Subject Boss Rig for Boss Raid 3D: Relic Duel
rig = biped_rig("subject_boss", res=24, stiffness=0.62, cor=true, mode="cor")
  | scale_rig(1.75)
  | socket("weapon_R", parent="forearm_R", at=(0.0, 0.0, 0.34), rot=(0, 80, 0))
  | equip("greatsword", socket="weapon_R", scale=1.55)
  | cloth_cape("boss_cape", attach="chest", width_top=0.68, width_bottom=1.18, length=1.55, cols=5, rows=6, color=(0.78, 0.18, 0.14))

idle = rig
  | animate(name="idle", duration=1.6, fps=24, loop=true)
  | idle_breathe(amp=1.1)
  | cloth_sim(wind=(-0.35, 0.0, 0.0), gust=0.25, substeps=5, iterations=4)

walk = rig
  | animate(name="walk", duration=1.05, fps=24, loop=true)
  | walk_cycle(speed=1.6, stride=0.9)
  | cloth_sim(wind=(-0.8, 0.0, 0.0), gust=0.35, substeps=5, iterations=4)

attack = rig
  | animate(name="attack", duration=0.78, fps=24, loop=false)
  | swing_attack(arm="right", damage=60, radius=0.45)

hit = rig
  | animate(name="hit", duration=0.58, fps=24, loop=false)
  | hit_react(dir=(-1, 0, 0), strength=1.15)

fall = rig
  | animate(name="fall", duration=1.0, fps=24, loop=false)
  | idle_breathe(amp=0.4)
  | ragdoll_death(at=0.08, duration=0.92, impulse=(-1.8, 0.2, 0.8))

pack = pack_clips([idle, walk, attack, hit, fall])
  | lint(swept_collision=false)
`,
};

const DRAGON_RIG_BD = `
// Rig & animate multi-part Sculta Dragon with flapping wings
rig = load()
  | rig_from_parts(root="torso", name="dragon_warlord", density=600)
  | joint("j_head", parent="torso", child="head", type="fixed")
  | joint("j_wing_L", parent="torso", child="wing_L", type="hinge", anchor=(-0.58, 0.0, 1.78), axis=(0, 1, 0))
  | joint("j_wing_R", parent="torso", child="wing_R", type="hinge", anchor=(0.58, 0.0, 1.78), axis=(0, 1, 0))
  | joint("j_tail", parent="torso", child="tail", type="hinge", anchor=(0.0, -0.82, 1.38), axis=(0, 0, 1))

fly = rig
  | animate(name="fly", duration=0.84, fps=24, loop=true)
  | actuate("j_wing_L", from=-30, to=30, wave="sin")
  | actuate("j_wing_R", from=30, to=-30, wave="sin")
  | actuate("j_tail", from=-14, to=14, wave="sin")
  | lint(swept_collision=false)
`;

function runTool(cli, args, label) {
  try {
    const out = execFileSync(process.execPath, [cli, ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    console.log(`[OK] ${label}`);
    return { ok: true, out };
  } catch (err) {
    console.error(`[FAIL] ${label}:`, err.stderr || err.stdout || err.message);
    return { ok: false, err };
  }
}

console.log('=== Step 1: Generating Sculta 3D Architecture & Props ===');
let scultaOk = 0;
for (const [name, code] of Object.entries(SCULTA_RECIPES)) {
  const scriptPath = path.join(SCULTA_DIR, `${name}.sculta`);
  const glbPath = path.join(OUT_MODELS, `${name}.glb`);
  const pngPath = path.join(OUT_PREVIEWS, `${name}.png`);
  fs.writeFileSync(scriptPath, code.trim() + '\n', 'utf8');
  const res = runTool(
    SCULTA_CLI,
    ['eval', '--strict', '--scene', '--out', glbPath, '--render', pngPath, '--view', 'iso', '--size', '384', scriptPath],
    `sculta/${name}.glb`
  );
  if (res.ok) scultaOk++;
}

console.log('\n=== Step 2: Generating BoneDry Rigged & Animated Characters ===');
let bonedryOk = 0;
for (const [name, code] of Object.entries(BONEDRY_RECIPES)) {
  const scriptPath = path.join(BONEDRY_DIR, `${name}.bd`);
  const glbPath = path.join(OUT_MODELS, `${name}.glb`);
  const pngPath = path.join(OUT_PREVIEWS, `${name}.png`);
  fs.writeFileSync(scriptPath, code.trim() + '\n', 'utf8');
  const res = runTool(
    BONEDRY_CLI,
    ['eval', scriptPath, '--out', glbPath, '--out', pngPath],
    `bonedry/${name}.glb`
  );
  if (res.ok) bonedryOk++;
}

// Step 3: Sculta -> BoneDry Winged Dragon Boss Interop
const dragonScript = path.join(BONEDRY_DIR, 'enemy_dragon.bd');
fs.writeFileSync(dragonScript, DRAGON_RIG_BD.trim() + '\n', 'utf8');
const dragonIn = path.join(OUT_MODELS, 'dragon_mesh.glb');
if (fs.existsSync(dragonIn)) {
  const res = runTool(
    BONEDRY_CLI,
    [
      'eval',
      '--in',
      dragonIn,
      dragonScript,
      '--out',
      path.join(OUT_MODELS, 'enemy_dragon.glb'),
      '--out',
      path.join(OUT_PREVIEWS, 'enemy_dragon.png'),
    ],
    'bonedry/enemy_dragon.glb (from sculta dragon_mesh.glb)'
  );
  if (res.ok) {
    bonedryOk++;
    fs.unlinkSync(dragonIn); // Keep only the rigged enemy_dragon.glb in public/assets/models
  }
}

console.log(`\nAsset generation summary: Sculta ${scultaOk}/${Object.keys(SCULTA_RECIPES).length}, BoneDry ${bonedryOk}/${Object.keys(BONEDRY_RECIPES).length + 1}`);
const files = fs.readdirSync(OUT_MODELS).filter((f) => f.endsWith('.glb'));
let totalKb = 0;
for (const f of files) {
  const kb = Math.round(fs.statSync(path.join(OUT_MODELS, f)).size / 1024);
  totalKb += kb;
  console.log(`  - ${f} (${kb} KB)`);
}
console.log(`Total .glb payload: ${totalKb} KB across ${files.length} models.`);
