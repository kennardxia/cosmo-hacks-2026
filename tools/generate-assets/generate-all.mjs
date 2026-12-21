#!/usr/bin/env node
/**
 * StudyFort 3D — High-Detail Sculta + BoneDry 3D Asset Pipeline (v3 Studio Master)
 *
 * 1) SCULTA (pure-Rust headless CAD/polyhedral engine):
 *    Sculpts 18 watertight stylized architectural, world, island, tower & prop .glb models
 *    matching our reference sheets (beveled stone masonry, arched bridges, floating cliff-edge
 *    TD island with hanging roots & floating boulders, arched ruin islands, multi-crystal frost
 *    obelisk, copper Tesla storm spire, rune-carved arched spawn portal, clockwork boss gears)
 *    PLUS 6 heroic-proportioned multi-part articulated characters, monsters, dragon & clockwork boss.
 *
 * 2) BONEDRY (pure-Rust headless rigging & kinematics engine):
 *    Imports our multi-part sculpted Sculta .glb meshes via `load()`, rigs multi-joint articulated
 *    hierarchies, and exports expressive multi-clip animated .glb files (`pack_clips`) + contact sheets!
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
const RAW_MESH_DIR = path.join(__dirname, 'raw_meshes');
const OUT_MODELS = path.join(ROOT, 'public', 'assets', 'models');
const OUT_PREVIEWS = path.join(__dirname, 'previews');

for (const d of [SCULTA_DIR, BONEDRY_DIR, RAW_MESH_DIR, OUT_MODELS, OUT_PREVIEWS]) {
  fs.mkdirSync(d, { recursive: true });
}

// ============================================================================
// PART A: 18 HIGH-CRAFT SCULTA WORLDS, TOWERS, ARCHITECTURE & PROPS
// ============================================================================
const SCULTA_STATIC_MODELS = {
  // 06. STONE PEDESTAL — Octagonal Beveled Foundation with 4 Stepped Stair Ramps & Glowing Cyan Energy Ring
  build_pedestal: `
smooth(32)
plinth_low = cyl(1.24, 0.16, segs=8, z0=0)
  | bevel(top_rim, 0.04, segs=1)
  | mat("ped_stone_dark", color=(0.50, 0.50, 0.48), roughness=0.88)

plinth_mid = cyl(1.08, 0.18, segs=8, z0=0.14)
  | bevel(top_rim, 0.045, segs=1)
  | mat("ped_stone_mid", color=(0.68, 0.67, 0.64), roughness=0.84)

plinth_top = cyl(0.92, 0.12, segs=8, z0=0.30)
  | bevel(top_rim, 0.03, segs=1)
  | mat("ped_stone_light", color=(0.80, 0.79, 0.75), roughness=0.78)

# 4 mini stepped stair ramps around the octagon (Reference Sheet #06)
stair_low = [box(0.46, 0.24, 0.12) | bevel(top_rim, 0.02, segs=1) | rot(0, 0, i * 90) | move(1.16 * cos(i * pi / 2), 1.16 * sin(i * pi / 2), 0.06) for i in range(4)]
  | mat("ped_stairs_a", color=(0.60, 0.60, 0.57), roughness=0.86)
stair_hi = [box(0.42, 0.18, 0.22) | bevel(top_rim, 0.02, segs=1) | rot(0, 0, i * 90) | move(1.02 * cos(i * pi / 2), 1.02 * sin(i * pi / 2), 0.11) for i in range(4)]
  | mat("ped_stairs_b", color=(0.72, 0.71, 0.68), roughness=0.82)

# Corner carved stone buttresses
buttresses = [box(0.18, 0.22, 0.30) | bevel(top_rim, 0.03, segs=1) | rot(0, 0, 45 + i * 90) | move(1.06 * cos(pi / 4 + i * pi / 2), 1.06 * sin(pi / 4 + i * pi / 2), 0.15) for i in range(4)]
  | mat("ped_buttress", color=(0.56, 0.56, 0.53), roughness=0.86)

energy_ring = torus(0.62, 0.068, segs=24, rings=8, at=(0, 0, 0.42))
  | mat("ped_cyan_ring", color=(0.30, 0.90, 1.0), emissive=(0.14, 0.78, 1.0), emissive_strength=1.8, roughness=0.20)

inner_disc = cyl(0.55, 0.06, segs=16, z0=0.38)
  | mat("ped_slate", color=(0.58, 0.62, 0.66), roughness=0.72)

side_runes = [box(0.16, 0.04, 0.10) | rot(0, 0, i * 45) | move(1.08 * cos(i * pi / 4), 1.08 * sin(i * pi / 4), 0.22) for i in range(8)]
  | mat("ped_runes", color=(0.34, 0.90, 1.0), emissive=(0.18, 0.78, 1.0), emissive_strength=1.35)
`,

  // 01. ARCHER KEEP — Wooden & Beveled Stone Watchtower, Arched Door & Steps, Timber Balcony, Terracotta Roof, Flag, Ladder & Quiver
  tower_archer: `
smooth(34)
plinth = box(1.88, 1.88, 0.28, z0=0)
  | bevel(top_rim, 0.06, segs=1)
  | mat("arch_plinth", color=(0.56, 0.55, 0.52), roughness=0.88)

steps = box(0.76, 0.34, 0.14, at=(0, -1.04, 0.07))
  | add(box(0.68, 0.24, 0.24, at=(0, -0.96, 0.12)))
  | mat("arch_steps", color=(0.66, 0.65, 0.61), roughness=0.86)

_door_cut = box(0.52, 0.56, 0.66, at=(0, -0.78, 0.60))
  | add(cyl(0.26, 0.56, segs=12, axis=y, at=(0, -0.78, 0.92)))
_win_cut = box(0.28, 0.44, 0.38, at=[(-0.76, 0, 1.12), (0.76, 0, 1.12)])

tower_shaft = loft([
  (0.24, [(-0.82, -0.82), (0.82, -0.82), (0.82, 0.82), (-0.82, 0.82)]),
  (1.74, [(-0.70, -0.70), (0.70, -0.70), (0.70, 0.70), (-0.70, 0.70)])
], segs=16)
  | cut(_door_cut)
  | cut(_win_cut)
  | mat("arch_stone", color=(0.76, 0.74, 0.68), roughness=0.82)

# Heavy oak corner timber beams
corner_beams = box(0.16, 0.16, 1.56, at=[(-0.76, -0.76, 1.00), (0.76, -0.76, 1.00), (-0.76, 0.76, 1.00), (0.76, 0.76, 1.00)])
  | mat("arch_timber_dark", color=(0.45, 0.28, 0.15), roughness=0.84)

door_wood = box(0.46, 0.12, 0.84, at=(0, -0.72, 0.68))
  | add(box(0.50, 0.08, 0.07, at=[(0, -0.76, 0.48), (0, -0.76, 0.82)]))
  | mat("arch_door", color=(0.48, 0.30, 0.16), roughness=0.84)

# Cantilevered timber watchtower balcony with railings & diagonal corbels
balcony_deck = box(1.94, 1.94, 0.20, z0=1.70)
  | bevel(all, 0.04, segs=1)
  | mat("arch_wood", color=(0.64, 0.43, 0.23), roughness=0.78)

brackets = box(0.14, 0.34, 0.36, at=[(-0.60, -0.76, 1.54), (0.60, -0.76, 1.54), (-0.60, 0.76, 1.54), (0.60, 0.76, 1.54), (-0.76, -0.60, 1.54), (-0.76, 0.60, 1.54), (0.76, -0.60, 1.54), (0.76, 0.60, 1.54)])
  | mat("arch_corbels", color=(0.48, 0.30, 0.16), roughness=0.84)

parapet_walls = box(1.88, 0.12, 0.46, at=[(0, -0.88, 2.12), (0, 0.88, 2.12)])
  | add(box(0.12, 1.88, 0.46, at=[(-0.88, 0, 2.12), (0.88, 0, 2.12)]))
  | bevel(top_rim, 0.02, segs=1)
  | mat("arch_parapet", color=(0.68, 0.46, 0.25), roughness=0.78)

posts = box(0.15, 0.15, 1.18, at=[(-0.84, -0.84, 2.48), (0.84, -0.84, 2.48), (-0.84, 0.84, 2.48), (0.84, 0.84, 2.48)])
  | mat("arch_posts", color=(0.46, 0.29, 0.15), roughness=0.82)

# Sloped terracotta shingle pyramidal roof + small dormer peaks
roof_eave = cone(1.62, 1.16, 0.36, segs=4, z0=2.96)
  | rot(0, 0, 45)
  | mat("arch_terracotta_low", color=(0.78, 0.37, 0.22), roughness=0.58)

roof_peak = cone(1.18, 0.06, 0.96, segs=4, z0=3.30)
  | rot(0, 0, 45)
  | mat("arch_terracotta_hi", color=(0.86, 0.44, 0.26), roughness=0.54)

dormers = [cone(0.32, 0.04, 0.36, segs=4) | rot(0, 0, 45) | move(0.60 * cos(i * pi / 2), 0.60 * sin(i * pi / 2), 3.38) for i in range(4)]
  | mat("arch_dormer", color=(0.82, 0.40, 0.24), roughness=0.56)

flagpole = cyl(0.045, 0.86, segs=8, z0=4.18)
  | mat("arch_pole", color=(0.52, 0.34, 0.18), roughness=0.76)

flag = sheet([
  [(0.03, 0.0, 4.54), (0.28, 0.06, 4.56), (0.58, -0.05, 4.60), (0.82, 0.04, 4.64)],
  [(0.03, 0.0, 4.92), (0.28, 0.06, 4.90), (0.58, -0.04, 4.94), (0.82, 0.04, 4.86)]
], t=0.04)
  | mat("arch_gold_flag", color=(0.98, 0.78, 0.24), metallic=0.22, roughness=0.45)

# Rear wooden access ladder + quiver of arrows beside base
ladder = box(0.07, 0.07, 1.98, at=[(-0.20, 0.94, 0.98), (0.20, 0.94, 0.98)])
  | add([box(0.42, 0.05, 0.05, at=(0, 0.94, 0.26 + i * 0.28)) for i in range(6)])
  | rot(-8, 0, 0)
  | mat("arch_ladder", color=(0.54, 0.35, 0.18), roughness=0.84)

quiver = cyl(0.14, 0.48, segs=8, at=(-1.06, -0.45, 0.28)) | rot(0, 12, 0)
  | mat("arch_quiver", color=(0.48, 0.28, 0.14), roughness=0.82)
`,

  // 02. FROST OBELISK — Runic Beveled Slate Pedestal with Multi-Faceted Cyan Crystal Cluster & Frost Snow Tufts
  tower_ice: `
smooth(26)
base_low = cyl(1.20, 0.24, segs=8, z0=0)
  | bevel(top_rim, 0.05, segs=1)
  | mat("ice_base_dark", color=(0.30, 0.38, 0.48), roughness=0.72)

base_mid = cone(1.12, 0.92, 0.68, segs=8, z0=0.22)
  | bevel(top_rim, 0.05, segs=1)
  | mat("ice_slate", color=(0.40, 0.50, 0.62), roughness=0.62)

# Glowing carved runes along octagonal faces
runes = [box(0.18, 0.05, 0.24) | rot(0, 0, i * 45) | move(1.01 * cos(i * pi / 4), 1.01 * sin(i * pi / 4), 0.52) for i in range(8)]
  | mat("ice_runes", color=(0.38, 0.94, 1.0), emissive=(0.18, 0.80, 1.0), emissive_strength=1.8)

snow_tufts = [icosphere(0.24, subdiv=1) | scale(1.3, 1.1, 0.45) | move(0.84 * cos(i * pi / 3), 0.84 * sin(i * pi / 3), 0.90) for i in range(6)]
  | mat("ice_snow", color=(0.92, 0.98, 1.0), roughness=0.32)

# Dramatic multi-crystal cluster (Tall central obelisk + 6 angled surrounding crystal spires!)
main_crystal = revolve([(0.02, 0), (0.48, 0.28), (0.54, 1.48), (0.36, 2.38), (0.02, 3.06)], segs=6)
  | move(0, 0, 0.78)
  | mat("ice_crystal_main", color=(0.34, 0.88, 1.0), metallic=0.14, roughness=0.14, emissive=(0.18, 0.72, 0.98), emissive_strength=1.25)

shard_1 = revolve([(0.02, 0), (0.28, 0.20), (0.26, 1.25), (0.02, 1.98)], segs=5) | rot(22, -16, 0) | move(0.62, 0.28, 0.72)
shard_2 = revolve([(0.02, 0), (0.26, 0.20), (0.24, 1.18), (0.02, 1.88)], segs=5) | rot(-20, 20, 0) | move(-0.60, -0.26, 0.72)
shard_3 = revolve([(0.02, 0), (0.24, 0.18), (0.22, 1.05), (0.02, 1.66)], segs=5) | rot(-24, -18, 0) | move(0.48, -0.48, 0.72)
shard_4 = revolve([(0.02, 0), (0.24, 0.18), (0.22, 1.12), (0.02, 1.72)], segs=5) | rot(24, 18, 0) | move(-0.48, 0.48, 0.72)
shard_5 = revolve([(0.02, 0), (0.19, 0.14), (0.17, 0.78), (0.02, 1.24)], segs=5) | rot(30, 0, 0) | move(0.0, 0.70, 0.74)
shard_6 = revolve([(0.02, 0), (0.19, 0.14), (0.17, 0.74), (0.02, 1.18)], segs=5) | rot(-30, 0, 0) | move(0.0, -0.70, 0.74)
sub_crystals = union([shard_1, shard_2, shard_3, shard_4, shard_5, shard_6])
  | mat("ice_crystal_sub", color=(0.56, 0.94, 1.0), metallic=0.12, roughness=0.16, emissive=(0.22, 0.76, 1.0), emissive_strength=1.0)
`,

  // 03. CANNON BASTION — Heavy Octagonal Fortified Stone Turret, Timber Corner Straps, Battlements, Wheeled Carriage, Brass-Ringed Cannon, Balls & Crate
  tower_cannon: `
smooth(36)
plinth = cyl(1.22, 0.24, segs=8, z0=0)
  | bevel(top_rim, 0.05, segs=1)
  | mat("can_plinth", color=(0.54, 0.53, 0.50), roughness=0.88)

drum = cone(1.12, 1.04, 1.32, segs=8, z0=0.22)
  | mat("can_stone", color=(0.72, 0.70, 0.65), roughness=0.82)

# Vertical dark timber framing ribs + iron collar band
timber_ribs = [box(0.14, 0.16, 1.32) | rot(0, 0, i * 45) | move(1.06 * cos(i * pi / 4), 1.06 * sin(i * pi / 4), 0.88) for i in range(8)]
  | mat("can_timber", color=(0.48, 0.31, 0.17), roughness=0.84)

iron_band = pipe(1.12, 1.00, 0.14, segs=8, z0=0.82)
  | mat("can_iron", color=(0.26, 0.29, 0.34), metallic=0.78, roughness=0.34)

parapet_ledge = cyl(1.18, 0.20, segs=8, z0=1.48)
  | bevel(all, 0.04, segs=1)
  | mat("can_ledge", color=(0.64, 0.62, 0.58), roughness=0.84)

merlons = [box(0.36, 0.22, 0.34) | bevel(top_rim, 0.03, segs=1) | rot(0, 0, i * 45) | move(1.00 * cos(i * pi / 4), 1.00 * sin(i * pi / 4), 1.82) for i in range(8)]
  | mat("can_merlon", color=(0.76, 0.74, 0.69), roughness=0.82)

carriage = box(0.76, 1.06, 0.38, z0=1.66)
  | bevel(all, 0.04, segs=1)
  | mat("can_wood", color=(0.55, 0.34, 0.18), roughness=0.78)

wheels = cyl(0.28, 0.12, segs=12, axis=x, at=[(-0.46, 0.22, 1.84), (0.46, 0.22, 1.84), (-0.46, -0.26, 1.84), (0.46, -0.26, 1.84)])
  | mat("can_wheels", color=(0.36, 0.23, 0.13), roughness=0.82)

barrel = revolve([(0.01, 0), (0.36, 0.08), (0.38, 0.42), (0.30, 1.12), (0.33, 1.46), (0.38, 1.62), (0.24, 1.62), (0.22, 1.24), (0.01, 1.24)], segs=18)
  | rot(-72, 0, 0)
  | move(0, -0.18, 2.06)
  | mat("can_barrel", color=(0.30, 0.31, 0.34), metallic=0.84, roughness=0.28)

brass_rings = torus(0.35, 0.055, segs=18, rings=8) | rot(-72, 0, 0) | move(0, 0.42, 2.26)
  | add(torus(0.34, 0.055, segs=18, rings=8) | rot(-72, 0, 0) | move(0, 1.16, 2.50))
  | mat("can_brass", color=(0.86, 0.66, 0.26), metallic=0.82, roughness=0.26)

# Stacked cannonballs & ammo crate at base (Reference Sheet #03)
cannonballs = icosphere(0.15, subdiv=1, at=[(-1.14, -0.58, 0.15), (-0.86, -0.66, 0.15), (-1.00, -0.40, 0.15), (-1.00, -0.55, 0.38)])
  | mat("can_balls", color=(0.20, 0.22, 0.26), metallic=0.76, roughness=0.30)

ammo_crate = box(0.56, 0.50, 0.48, at=(1.12, -0.52, 0.24))
  | bevel(all, 0.03, segs=1)
  | mat("can_crate", color=(0.64, 0.44, 0.22), roughness=0.80)
`,

  // 04. STORM SPIRE — Ornate Octagonal Pedestal, 5 Tiered Copper Tesla Coils, 3 Vertical Brass Struts, 3 Lightning Rods & Crackling Blue Plasma Orb
  tower_lightning: `
smooth(36)
plinth = cyl(1.16, 0.26, segs=8, z0=0)
  | bevel(top_rim, 0.05, segs=1)
  | mat("storm_plinth", color=(0.52, 0.52, 0.54), roughness=0.82)

pedestal = cyl(0.96, 1.08, segs=8, z0=0.24)
  | bevel(top_rim, 0.05, segs=1)
  | mat("storm_stone", color=(0.68, 0.68, 0.68), roughness=0.76)

pedestal_cap = cyl(1.12, 0.20, segs=8, z0=1.28)
  | bevel(all, 0.04, segs=1)
  | mat("storm_cap", color=(0.56, 0.56, 0.58), roughness=0.78)

# Gothic stone relief strips around pedestal
pilasters = [box(0.12, 0.14, 0.98) | rot(0, 0, i * 45) | move(0.95 * cos(i * pi / 4), 0.95 * sin(i * pi / 4), 0.78) for i in range(8)]
  | mat("storm_trim", color=(0.50, 0.46, 0.42), roughness=0.74)

# Glowing azure central Tesla plasma column
core_tube = cyl(0.28, 1.72, segs=16, z0=1.48)
  | mat("storm_core_blue", color=(0.30, 0.82, 1.0), emissive=(0.16, 0.68, 1.0), emissive_strength=1.55, roughness=0.18)

# 5 tiered copper induction coils + 3 vertical support struts (Reference Sheet #04)
copper_base = cyl(0.68, 0.16, segs=16, z0=1.46)
  | mat("storm_copper_base", color=(0.82, 0.52, 0.28), metallic=0.84, roughness=0.26)

coils = torus(0.60, 0.072, segs=22, rings=8, at=(0, 0, 1.74))
  | add(torus(0.54, 0.068, segs=22, rings=8, at=(0, 0, 2.04)))
  | add(torus(0.48, 0.064, segs=22, rings=8, at=(0, 0, 2.34)))
  | add(torus(0.42, 0.060, segs=22, rings=8, at=(0, 0, 2.64)))
  | add(torus(0.36, 0.056, segs=22, rings=8, at=(0, 0, 2.94)))
  | mat("storm_copper", color=(0.86, 0.56, 0.30), metallic=0.86, roughness=0.24)

struts = [cyl(0.055, 1.56, segs=8, at=(0.56 * cos(i * 2 * pi / 3), 0.56 * sin(i * 2 * pi / 3), 2.28)) for i in range(3)]
  | mat("storm_brass", color=(0.88, 0.70, 0.32), metallic=0.84, roughness=0.24)

# 3 angled lightning emitter rods topped with brass spheres
rods = [cyl(0.04, 0.44, segs=8) | rot(26 * sin(i * 2 * pi / 3), -26 * cos(i * 2 * pi / 3), 0) | move(0.56 * cos(i * 2 * pi / 3), 0.56 * sin(i * 2 * pi / 3), 3.16) for i in range(3)]
  | add([icosphere(0.085, subdiv=1, at=(0.66 * cos(i * 2 * pi / 3), 0.66 * sin(i * 2 * pi / 3), 3.36)) for i in range(3)])
  | mat("storm_rods", color=(0.90, 0.64, 0.32), metallic=0.86, roughness=0.22)

orb = icosphere(0.44, subdiv=2, at=(0, 0, 3.68))
  | mat("storm_orb", color=(0.48, 0.90, 1.0), emissive=(0.24, 0.78, 1.0), emissive_strength=2.2, roughness=0.10)
`,

  // 05. SPAWN PORTAL — Weathered Curved Stone Archway with Carved Glowing Runes, Stepped Dais, Tree Roots, Floating Stones & Golden Swirling Rift
  spawn_portal: `
smooth(34)
dais_low = cyl(2.15, 0.22, segs=12, z0=0)
  | bevel(top_rim, 0.05, segs=1)
  | mat("port_dais_low", color=(0.58, 0.57, 0.53), roughness=0.88)

dais_top = cyl(1.78, 0.18, segs=12, z0=0.20)
  | bevel(top_rim, 0.04, segs=1)
  | mat("port_dais_top", color=(0.72, 0.70, 0.65), roughness=0.84)

# Curved weathered stone archway (11 segmented stone arch blocks + side pillars!)
pillars = box(0.78, 0.72, 1.96, at=[(0, -1.24, 1.32), (0, 1.24, 1.32)])
  | bevel(all, 0.08, segs=1)
  | mat("port_pillar", color=(0.68, 0.67, 0.62), roughness=0.84)

arch_blocks = [box(0.84, 0.62, 0.68) | bevel(all, 0.07, segs=1) | rot(i * 22.5 - 90, 0, 0) | move(0, 1.24 * sin((i * 22.5 - 90) * pi / 180), 2.26 + 1.24 * cos((i * 22.5 - 90) * pi / 180)) for i in range(9)]
  | mat("port_arch", color=(0.74, 0.72, 0.67), roughness=0.82)

# Glowing golden runes embedded into arch stones
runes = [box(0.90, 0.16, 0.22) | rot(i * 30 - 60, 0, 0) | move(0, 1.24 * sin((i * 30 - 60) * pi / 180), 2.26 + 1.24 * cos((i * 30 - 60) * pi / 180)) for i in range(5)]
  | mat("port_runes", color=(1.0, 0.86, 0.36), emissive=(1.0, 0.66, 0.16), emissive_strength=1.8)

# Twisting dark tree roots grasping the stone pillars
roots = tube([(0.10, -1.78, 0.18), (0.34, -1.52, 0.68), (0.28, -1.32, 1.28)], r=0.11)
  | add(tube([(-0.10, 1.78, 0.18), (-0.32, 1.50, 0.74), (-0.24, 1.28, 1.34)], r=0.11))
  | mat("port_roots", color=(0.40, 0.28, 0.18), roughness=0.90)

# Floating orbiting rune rocks around the archway
float_rocks = icosphere(0.24, subdiv=1, at=[(0.12, -1.94, 2.38), (-0.14, 1.98, 2.66), (0.08, -1.58, 3.64), (-0.10, 1.54, 3.58)])
  | scale(0.9, 1.2, 1.1)
  | mat("port_float_rock", color=(0.64, 0.62, 0.58), roughness=0.88)

# Radiant swirling golden-orange vortex energy field inside the arch
rift = cyl(1.06, 0.16, segs=20, axis=x, at=(0, 0, 1.92))
  | add(box(0.16, 2.04, 1.62, at=(0, 0, 1.16)))
  | mat("port_rift", color=(1.0, 0.68, 0.20), emissive=(1.0, 0.52, 0.10), emissive_strength=2.2, alpha=0.88)
`,

  // CASTLE STRONGHOLD — Multi-Tower Medieval Fortress with Crenellated Round Towers, Studded Oak Gate, Terracotta Central Keep & Golden Flag (Reference Image 2 #03)
  castle_keep: `
smooth(34)
plinth = box(4.10, 3.30, 0.38, z0=0)
  | bevel(top_rim, 0.08, segs=1)
  | mat("keep_plinth", color=(0.56, 0.54, 0.50), roughness=0.88)

_arch_cut = box(1.16, 1.05, 1.12, at=(0, -1.36, 0.90))
  | add(cyl(0.58, 1.05, segs=14, axis=y, at=(0, -1.36, 1.46)))
_win_cuts = [
  box(0.24, 0.65, 0.54, at=(-1.02, -1.34, 1.96)),
  box(0.24, 0.65, 0.54, at=(1.02, -1.34, 1.96)),
  box(0.24, 0.65, 0.54, at=(-1.02, 1.34, 1.96)),
  box(0.24, 0.65, 0.54, at=(1.02, 1.34, 1.96))
]

curtain = box(3.40, 2.66, 2.46, z0=0.32)
  | cut(_arch_cut)
  | cut(_win_cuts)
  | mat("keep_stone", color=(0.82, 0.79, 0.72), roughness=0.82)

win_glow = box(0.18, 0.10, 0.44, at=[(-1.02, -1.26, 1.96), (1.02, -1.26, 1.96), (-1.02, 1.26, 1.96), (1.02, 1.26, 1.96)])
  | mat("keep_win_glow", color=(1.0, 0.86, 0.46), emissive=(1.0, 0.70, 0.22), emissive_strength=1.5)

stone_cornice = box(3.60, 2.86, 0.18, z0=2.66)
  | bevel(all, 0.03, segs=1)
  | mat("keep_cornice", color=(0.70, 0.68, 0.62), roughness=0.84)

merlons = box(0.36, 0.24, 0.36, at=[(-1.14, -1.28, 3.00), (-0.38, -1.28, 3.00), (0.38, -1.28, 3.00), (1.14, -1.28, 3.00), (-1.14, 1.28, 3.00), (-0.38, 1.28, 3.00), (0.38, 1.28, 3.00), (1.14, 1.28, 3.00)])
  | bevel(top_rim, 0.03, segs=1)
  | mat("keep_merlon", color=(0.78, 0.76, 0.70), roughness=0.84)

gate_wood = box(1.06, 0.18, 1.56, at=(0, -1.16, 1.08))
  | mat("keep_gate", color=(0.48, 0.30, 0.16), roughness=0.84)

portcullis = box(0.06, 0.12, 1.50, at=[(-0.32, -1.26, 1.08), (0, -1.26, 1.08), (0.32, -1.26, 1.08)])
  | add(box(1.02, 0.12, 0.07, at=[(0, -1.26, 0.74), (0, -1.26, 1.22)]))
  | mat("keep_iron", color=(0.24, 0.28, 0.34), metallic=0.78, roughness=0.34)

# 4 Crenellated Round Corner Turrets (matching Reference Image 2 #03!)
turrets = cyl(0.68, 3.38, segs=12, at=[(-1.70, -1.32, 2.02), (1.70, -1.32, 2.02), (-1.70, 1.32, 2.02), (1.70, 1.32, 2.02)])
  | mat("keep_turret", color=(0.76, 0.74, 0.68), roughness=0.82)

turret_crowns = cyl(0.80, 0.26, segs=12, at=[(-1.70, -1.32, 3.74), (1.70, -1.32, 3.74), (-1.70, 1.32, 3.74), (1.70, 1.32, 3.74)])
  | bevel(all, 0.04, segs=1)
  | mat("keep_collar", color=(0.66, 0.64, 0.58), roughness=0.84)

# Battlement merlons crowning each round turret
_tmerl = [box(0.24, 0.20, 0.32) | bevel(top_rim, 0.025, segs=1) | rot(0, 0, i * 60) | move(0.66 * cos(i * pi / 3), 0.66 * sin(i * pi / 3), 0.26) for i in range(6)]
turret_merlons = union([
  union(_tmerl) | move(-1.70, -1.32, 3.76),
  union(_tmerl) | move(1.70, -1.32, 3.76),
  union(_tmerl) | move(-1.70, 1.32, 3.76),
  union(_tmerl) | move(1.70, 1.32, 3.76)
])
  | mat("keep_tmerlon", color=(0.80, 0.78, 0.72), roughness=0.82)

# Central Square Keep Tower + Sloped Terracotta Shingle Roof + Royal Golden Banner!
central_keep = box(1.72, 1.62, 2.18, z0=2.72)
  | bevel(vertical, 0.08, segs=1)
  | mat("keep_spire", color=(0.86, 0.84, 0.77), roughness=0.80)

keep_roof = cone(1.52, 0.06, 1.88, segs=4, z0=4.84)
  | rot(0, 0, 45)
  | mat("keep_spire_roof", color=(0.84, 0.34, 0.20), roughness=0.52)

flagpole = cyl(0.055, 1.60, segs=8, at=(1.70, -1.32, 4.74))
  | mat("keep_gold", color=(0.94, 0.76, 0.26), metallic=0.72, roughness=0.26)

banner = sheet([
  [(1.74, -1.32, 5.10), (2.10, -1.24, 5.12), (2.48, -1.38, 5.16), (2.82, -1.28, 5.18)],
  [(1.74, -1.32, 5.56), (2.10, -1.23, 5.54), (2.48, -1.37, 5.58), (2.82, -1.28, 5.52)]
], t=0.05)
  | mat("keep_banner", color=(0.98, 0.78, 0.20), metallic=0.22, roughness=0.44)
`,

  // ARCHED TIMBER BRIDGE — Curved Plank Arch Deck, Curved Timber Handrails, Balusters & Stone Abutments (Reference Image 2 #03)
  bridge_timber: `
smooth(32)
abutments = box(2.65, 0.62, 0.64, at=[(0, -1.86, 0.16), (0, 1.86, 0.16)])
  | bevel(top_rim, 0.06, segs=1)
  | mat("br_stone", color=(0.64, 0.62, 0.58), roughness=0.88)

# 11 curved arched wooden deck planks following a graceful bridge arch!
planks = [box(2.36, 0.30, 0.16) | bevel(all, 0.02, segs=1) | rot((i - 5) * -4.2, 0, 0) | move(0, (i - 5) * 0.34, 0.36 + 0.42 * cos((i - 5) * 0.26)) for i in range(11)]
  | mat("br_plank", color=(0.62, 0.40, 0.20), roughness=0.82)

# Curved wooden arch support beams underneath + curved side handrails aligned cleanly with posts!
arch_beams = [
  tube([(-1.06, (i - 4) * 0.44, 0.20 + 0.40 * cos((i - 4) * 0.32)) for i in range(9)], r=0.11),
  tube([(1.06, (i - 4) * 0.44, 0.20 + 0.40 * cos((i - 4) * 0.32)) for i in range(9)], r=0.11)
]
  | mat("br_beam", color=(0.44, 0.27, 0.13), roughness=0.86)

handrails = [
  tube([(-1.08, (i - 4) * 0.40, 1.12 + 0.34 * cos((i - 4) * 0.28)) for i in range(9)], r=0.075),
  tube([(1.08, (i - 4) * 0.40, 1.12 + 0.34 * cos((i - 4) * 0.28)) for i in range(9)], r=0.075),
  tube([(-1.08, (i - 4) * 0.40, 0.80 + 0.34 * cos((i - 4) * 0.28)) for i in range(9)], r=0.05),
  tube([(1.08, (i - 4) * 0.40, 0.80 + 0.34 * cos((i - 4) * 0.28)) for i in range(9)], r=0.05)
]
  | mat("br_rail", color=(0.68, 0.45, 0.23), roughness=0.80)

posts = [box(0.14, 0.14, 0.88) | move(-1.08, (i - 2) * 0.78, 0.74 + 0.34 * cos((i - 2) * 0.55)) for i in range(5)]
  | add([box(0.14, 0.14, 0.88) | move(1.08, (i - 2) * 0.78, 0.74 + 0.34 * cos((i - 2) * 0.55)) for i in range(5)])
  | mat("br_post", color=(0.46, 0.28, 0.14), roughness=0.86)
`,

  // BRAND NEW: SCULPTED FLOATING CLIFF-EDGE TD ISLAND (Matches Reference Image 2 #01 & #02!)
  td_island: `
smooth(26)
# Organic rounded-oval scalloped floating island top turf (~38 x 26 world units at scale 1)
def oval_pt(i, sx, sy, jit=0.0) = (sx * cos(i * 2 * pi / 16) * (1.0 + jit * sin(i * 2.7)), sy * sin(i * 2 * pi / 16) * (1.0 + jit * cos(i * 2.1)))

grass_top = extrude2d([oval_pt(i, 18.6, 12.6, 0.03) for i in range(16)], -1.10, 0.0)
  | bevel(top_rim, 0.30, segs=1)
  | mat("isl_grass", color=(0.39, 0.72, 0.27), roughness=0.84)

# Multi-layered jagged rocky cliff underside tapering down into crags (Reference Image 2 #02!)
cliff_body = loft([
  (-1.05, [oval_pt(i, 17.8, 12.0, 0.03) for i in range(16)]),
  (-3.30, [oval_pt(i, 15.2, 10.2, 0.08) for i in range(16)]),
  (-6.40, [oval_pt(i, 10.6, 7.2, 0.11) for i in range(16)]),
  (-9.60, [oval_pt(i, 4.6, 3.2, 0.06) for i in range(16)]),
  (-11.40, [oval_pt(i, 0.9, 0.7, 0.0) for i in range(16)])
], segs=16)
  | mat("isl_cliff", color=(0.56, 0.40, 0.27), roughness=0.94)

# Faceted rocky strata ledges jutting out strictly below the grassy cliff rim!
crag_ledges = [
  icosphere(2.4, subdiv=1) | scale(1.4, 1.1, 0.85) | move(-13.8, 5.2, -4.4),
  icosphere(2.5, subdiv=1) | scale(1.3, 1.2, 0.90) | move(-13.6, -5.6, -4.6),
  icosphere(2.5, subdiv=1) | scale(1.4, 1.1, 0.85) | move(13.8, 5.2, -4.5),
  icosphere(2.4, subdiv=1) | scale(1.3, 1.1, 0.85) | move(13.6, -5.4, -4.4),
  icosphere(2.8, subdiv=1) | scale(1.5, 1.0, 0.95) | move(-5.8, -9.0, -5.0),
  icosphere(2.8, subdiv=1) | scale(1.5, 1.0, 0.95) | move(6.2, -8.8, -5.1),
  icosphere(2.7, subdiv=1) | scale(1.4, 1.0, 0.95) | move(-6.0, 9.0, -4.8),
  icosphere(2.7, subdiv=1) | scale(1.4, 1.0, 0.95) | move(6.0, 9.0, -4.9)
]
  | mat("isl_crag_dark", color=(0.46, 0.33, 0.22), roughness=0.96)

# Twisted hanging roots protruding from underside cliffs
roots = tube([(-10.5, -7.8, -2.8), (-11.2, -8.4, -5.0), (-10.6, -8.8, -7.2)], r=0.22)
  | add(tube([(9.8, -7.6, -2.8), (10.6, -8.2, -5.2), (10.0, -8.6, -7.4)], r=0.22))
  | add(tube([(-4.2, -8.6, -4.6), (-4.6, -9.2, -7.4), (-4.0, -9.5, -9.4)], r=0.20))
  | add(tube([(5.2, 8.2, -3.6), (5.8, 8.8, -6.2)], r=0.20))
  | mat("isl_roots", color=(0.35, 0.23, 0.14), roughness=0.92)

# Floating detached rock chunks beneath & around the island
float_chunks = [
  icosphere(1.25, subdiv=1) | scale(1.2, 0.9, 1.1) | move(-14.6, -7.8, -6.8),
  icosphere(0.95, subdiv=1) | scale(1.0, 1.2, 0.9) | move(14.8, -7.4, -7.4),
  icosphere(1.15, subdiv=1) | scale(1.1, 0.8, 1.3) | move(-7.8, -10.8, -8.8),
  icosphere(0.88, subdiv=1) | scale(1.1, 1.0, 0.9) | move(8.4, -10.6, -9.4),
  icosphere(1.05, subdiv=1) | scale(1.2, 0.9, 1.0) | move(-16.2, 7.6, -5.8),
  icosphere(1.00, subdiv=1) | scale(1.1, 1.0, 0.9) | move(16.4, 7.2, -6.2)
]
  | mat("isl_float_rock", color=(0.50, 0.37, 0.25), roughness=0.95)
`,

  // BRAND NEW: SCULPTED FLOATING STONE RUIN ISLAND (For Tile Drop background! Matches Reference Image 5!)
  ruin_island: `
smooth(26)
cliff = revolve([(0.12, 0), (1.35, 1.25), (2.45, 2.35), (3.15, 3.15), (3.35, 3.65), (0.12, 3.65)], segs=10)
  | move(0, 0, -3.65)
  | mat("ruin_cliff", color=(0.56, 0.43, 0.30), roughness=0.94)

grass = cyl(3.40, 0.42, segs=10, z0=-0.34)
  | bevel(top_rim, 0.12, segs=1)
  | mat("ruin_grass", color=(0.42, 0.72, 0.30), roughness=0.84)

# Weathered Ancient Stone Archway (Boolean-Cut Semicircular Opening!)
_arch_hole = box(1.38, 1.20, 1.56, at=(0, 0, 0.86))
  | add(cyl(0.69, 1.20, segs=12, axis=y, at=(0, 0, 1.64)))
arch_wall = box(2.56, 0.68, 2.74, z0=0.06)
  | bevel(all, 0.06, segs=1)
  | cut(_arch_hole)
  | move(-0.20, 0.20, 0)
  | mat("ruin_stone", color=(0.82, 0.77, 0.66), roughness=0.86)

cornice = box(2.84, 0.84, 0.24, at=(-0.20, 0.20, 2.86))
  | bevel(all, 0.04, segs=1)
  | mat("ruin_cap", color=(0.76, 0.71, 0.60), roughness=0.88)

# Broken Fluted Stone Column + Mossy Rubble Blocks
broken_col = cyl(0.32, 1.52, segs=10, at=(1.56, -0.68, 0.82))
  | mat("ruin_col", color=(0.80, 0.75, 0.65), roughness=0.86)

rubble = box(0.76, 0.56, 0.42, at=(-1.62, -0.92, 0.26)) | rot(0, 0, 22)
  | add(box(0.52, 0.46, 0.32, at=(1.32, 0.94, 0.22)) | rot(0, 0, -18))
  | mat("ruin_rubble", color=(0.74, 0.69, 0.59), roughness=0.88)

# Stylized Broadleaf Tree beside the Ruin Arch
tree_trunk = cyl(0.20, 1.48, segs=8, at=(1.96, 0.64, 0.76))
  | mat("ruin_trunk", color=(0.46, 0.29, 0.16), roughness=0.90)

tree_canopy = icosphere(1.06, subdiv=1, at=(1.96, 0.64, 2.10))
  | add(icosphere(0.76, subdiv=1, at=(2.58, 0.24, 1.88)))
  | add(icosphere(0.72, subdiv=1, at=(1.42, 1.06, 1.94)))
  | mat("ruin_leaves", color=(0.34, 0.70, 0.28), roughness=0.76)

# Hanging green vines & orbiting rock shards
vines = tube([(-1.26, -0.22, 2.66), (-1.40, -0.44, 1.52), (-1.28, -0.60, 0.52)], r=0.075)
  | add(tube([(0.98, 0.44, 2.64), (1.14, 0.62, 1.48)], r=0.07))
  | mat("ruin_vines", color=(0.24, 0.60, 0.22), roughness=0.78)

shards = icosphere(0.46, subdiv=1, at=[(-3.6, -1.2, -1.6), (3.4, -1.4, -2.0)])
  | mat("ruin_shards", color=(0.64, 0.52, 0.38), roughness=0.92)
`,

  // BRAND NEW: STYLIZED BROADLEAF OAK TREE (Matches Reference Images 2 & 5!)
  prop_tree_oak: `
smooth(28)
trunk = revolve([(0.34, 0), (0.24, 0.48), (0.20, 1.32), (0.16, 1.75), (0.01, 1.78)], segs=8)
  | add(cyl(0.11, 0.68, segs=6) | rot(32, 0, -28) | move(0.28, 0.10, 1.48))
  | add(cyl(0.10, 0.62, segs=6) | rot(-28, 0, 26) | move(-0.26, -0.08, 1.42))
  | mat("oak_trunk", color=(0.48, 0.30, 0.16), roughness=0.90)

canopy_a = icosphere(1.12, subdiv=1, at=(0, 0, 2.48))
  | mat("oak_leaf_1", color=(0.26, 0.64, 0.26), roughness=0.76)
canopy_b = icosphere(0.84, subdiv=1, at=[(0.74, 0.24, 2.18), (-0.72, -0.22, 2.22), (0.12, -0.70, 2.14)])
  | mat("oak_leaf_2", color=(0.35, 0.74, 0.31), roughness=0.74)
canopy_c = icosphere(0.68, subdiv=1, at=[(-0.34, 0.66, 2.34), (0.28, 0.14, 3.06)])
  | mat("oak_leaf_3", color=(0.45, 0.82, 0.36), roughness=0.72)
`,

  crystal_shrine: `
smooth(36)
plinth = revolve([(0.88, 0), (0.84, 0.20), (0.64, 0.62), (0.72, 0.74), (0.01, 0.74)], segs=6)
  | mat("shr_stone", color=(0.78, 0.74, 0.66), roughness=0.80)
gold_rim = torus(0.68, 0.075, segs=16, rings=6, at=(0, 0, 0.74))
  | mat("shr_gold", color=(0.98, 0.76, 0.22), metallic=0.76, roughness=0.24)
claws = [
  arc_tube(center=(0.45, 0, 1.02), rx=0.22, rz=0.45, start=-60, end=80, r=0.06),
  arc_tube(center=(-0.45, 0, 1.02), rx=0.22, rz=0.45, start=100, end=240, r=0.06)
]
  | mat("shr_claws", color=(0.96, 0.74, 0.20), metallic=0.78, roughness=0.24)
crystal = revolve([(0.02, 0), (0.44, 0.62), (0.02, 1.50)], segs=6)
  | move(0, 0, 0.98)
  | mat("shr_crystal", color=(0.24, 0.86, 1.0), emissive=(0.14, 0.76, 0.99), emissive_strength=2.0, roughness=0.12)
`,

  skytile_pad: `
smooth(32)
# Sculpted Double-Beveled Gold-Rimmed Sky Tile Chassis with Underside Sky-Thruster Crystal
frame = box(7.5, 7.5, 0.56, z0=-0.56)
  | bevel(all, 0.16, segs=2)
  | mat("tile_gold_frame", color=(0.88, 0.70, 0.28), metallic=0.48, roughness=0.36)

under_cone = revolve([(0.06, 0), (1.35, 0.78), (2.85, 1.40), (3.08, 1.50), (0.06, 1.50)], segs=8)
  | move(0, 0, -2.06)
  | mat("tile_stone", color=(0.44, 0.48, 0.54), roughness=0.82)

thruster = cone(0.72, 0.12, 0.82, segs=6, z0=-2.54)
  | mat("tile_glow", color=(0.30, 0.86, 1.0), emissive=(0.16, 0.74, 0.99), emissive_strength=1.65)
`,

  island_hub: `
smooth(32)
meadow = revolve([(0.05, 0), (4.6, 1.8), (6.8, 3.6), (7.6, 4.9), (7.9, 5.65), (7.6, 5.85), (0.05, 5.85)], segs=14)
  | move(0, 0, -5.85)
  | mat("isl_rock", color=(0.52, 0.40, 0.29), roughness=0.94)
grass_cap = cyl(7.85, 0.55, segs=14, z0=-0.42)
  | bevel(top_rim, 0.14, segs=1)
  | mat("isl_grass", color=(0.36, 0.72, 0.29), roughness=0.82)
courtyard = cyl(3.95, 0.18, segs=10, at=(0, 1.35, 0.14))
  | bevel(top_rim, 0.04, segs=1)
  | mat("isl_plaza", color=(0.85, 0.80, 0.72), roughness=0.84)
courtyard_ring = pipe(3.98, 3.72, 0.20, segs=10, at=(0, 1.35, 0.15))
  | mat("isl_gold", color=(0.94, 0.72, 0.24), metallic=0.55, roughness=0.36)
steps = box(2.4, 0.55, 0.16, at=(0, -0.55, 0.16))
  | add(box(2.1, 0.55, 0.28, at=(0, -1.02, 0.22)))
  | mat("isl_steps", color=(0.76, 0.72, 0.64), roughness=0.85)
`,

  // TIERED ARCHED SUNSTONE COLOSSEUM — Boolean-Cut Arched Gallery Wall, Engraved Rings, Columns, Banners & Braziers
  colosseum_arena: `
smooth(34)
rock_cone = revolve([(0.10, 0), (7.5, 4.2), (12.8, 7.6), (13.9, 8.6), (0.10, 8.6)], segs=16)
  | move(0, 0, -9.2)
  | mat("col_cliff", color=(0.50, 0.39, 0.29), roughness=0.95)

arena_floor = cyl(13.8, 0.95, segs=28, z0=-0.95)
  | bevel(top_rim, 0.12, segs=1)
  | mat("col_sandstone", color=(0.88, 0.82, 0.70), roughness=0.82)

# Engraved concentric colosseum arena rings
ring_outer = pipe(10.6, 10.1, 0.06, segs=32, z0=0.01)
  | mat("col_ring_gold", color=(0.78, 0.70, 0.56), roughness=0.82)
ring_inner = pipe(5.4, 4.9, 0.06, segs=28, z0=0.01)
  | mat("col_ring_inner", color=(0.74, 0.67, 0.54), roughness=0.84)

curb = pipe(14.0, 13.0, 0.70, segs=28, z0=-0.05)
  | bevel(top_rim, 0.08, segs=1)
  | mat("col_curb", color=(0.78, 0.72, 0.61), roughness=0.86)

# Tiered Arched Outer Wall Segments (12 boolean-cut semicircular stone arches!)
_arch_void = box(2.4, 2.2, 2.1, at=(0, 0, 1.35))
  | add(cyl(1.2, 2.2, segs=12, axis=y, at=(0, 0, 2.40)))
_wall_seg = box(3.65, 1.05, 4.25, z0=0.55)
  | cut(_arch_void)
  | bevel(top_rim, 0.06, segs=1)
arch_gallery = [_wall_seg | rot(0, 0, i * 30 + 90) | move(13.55 * cos(i * pi / 6), 13.55 * sin(i * pi / 6), 0) for i in range(12)]
  | mat("col_wall", color=(0.84, 0.78, 0.67), roughness=0.84)

top_cornice = pipe(14.25, 12.90, 0.36, segs=24, z0=4.74)
  | bevel(all, 0.05, segs=1)
  | mat("col_cornice", color=(0.76, 0.70, 0.59), roughness=0.86)

_col = revolve([(0.66, 0), (0.66, 0.34), (0.52, 0.52), (0.46, 4.15), (0.64, 4.45), (0.70, 4.72), (0.01, 4.72)], segs=10)
columns = [_col | move(13.25 * cos(pi / 12 + i * pi / 6), 13.25 * sin(pi / 12 + i * pi / 6), 0.30) for i in range(12)]
  | mat("col_pillar", color=(0.86, 0.81, 0.71), roughness=0.80)

_braz = revolve([(0.48, 0), (0.36, 0.55), (0.68, 1.05), (0.55, 1.15), (0.01, 1.15)], segs=10)
braziers = [_braz | move(11.4 * cos(pi / 4 + i * pi / 2), 11.4 * sin(pi / 4 + i * pi / 2), 0) for i in range(4)]
  | mat("col_bronze", color=(0.72, 0.48, 0.18), metallic=0.72, roughness=0.35)

flames = [icosphere(0.38, subdiv=1, at=(11.4 * cos(pi / 4 + i * pi / 2), 11.4 * sin(pi / 4 + i * pi / 2), 1.42)) for i in range(4)]
  | mat("col_flame", color=(1.0, 0.56, 0.14), emissive=(1.0, 0.46, 0.08), emissive_strength=2.2)
`,

  prop_tree_pine: `
smooth(32)
trunk = revolve([(0.30, 0), (0.22, 0.55), (0.16, 1.15), (0.01, 1.15)], segs=8)
  | mat("pine_trunk", color=(0.46, 0.28, 0.15), roughness=0.90)
tier1 = cone(1.08, 0.18, 1.25, segs=7, z0=0.82)
  | mat("pine_leaf_1", color=(0.18, 0.52, 0.25), roughness=0.78)
tier2 = cone(0.86, 0.12, 1.15, segs=7, z0=1.52)
  | rot(0, 0, 26)
  | mat("pine_leaf_2", color=(0.24, 0.66, 0.30), roughness=0.76)
tier3 = cone(0.58, 0.03, 0.95, segs=7, z0=2.22)
  | rot(0, 0, 52)
  | mat("pine_leaf_3", color=(0.33, 0.78, 0.36), roughness=0.74)
`,

  prop_cactus: `
smooth(40)
body = revolve([(0.28, 0), (0.30, 0.9), (0.27, 1.85), (0.16, 2.08), (0.01, 2.12)], segs=10)
  | add(arc_tube(center=(0.42, 0, 1.12), rx=0.28, rz=0.32, start=-90, end=20, r=0.14))
  | add(cyl(0.14, 0.58, segs=8, at=(0.68, 0, 1.46)))
  | add(arc_tube(center=(-0.38, 0, 0.88), rx=0.25, rz=0.28, start=160, end=270, r=0.13))
  | add(cyl(0.13, 0.48, segs=8, at=(-0.62, 0, 1.14)))
  | mat("cactus_body", color=(0.26, 0.60, 0.24), roughness=0.78)
flower = icosphere(0.14, subdiv=1, at=(0, 0, 2.16))
  | mat("cactus_bloom", color=(0.98, 0.44, 0.22), roughness=0.50)
`,

  prop_rock: `
smooth(24)
rock_a = icosphere(0.74, subdiv=1) | scale(1.25, 0.95, 0.72) | align_z0(0)
  | mat("rock_a", color=(0.58, 0.56, 0.52), roughness=0.92)
rock_b = icosphere(0.48, subdiv=1) | scale(1.15, 0.88, 0.68) | move(0.66, 0.28, 0.26)
  | mat("rock_b", color=(0.50, 0.48, 0.44), roughness=0.94)
rock_c = icosphere(0.32, subdiv=1) | move(-0.56, 0.32, 0.20)
  | mat("rock_c", color=(0.66, 0.64, 0.60), roughness=0.90)
`,

  // 19) VAULT DEFUSE — Metallic Cyber-Briefcase Chassis with Open Lid, Latches, Handle & 3 Recessed Module Bays
  vault_briefcase: `
smooth(32)
_bay_cut = box(8.2, 4.9, 0.95, at=(0, 0, 1.32))
lower_shell = box(9.0, 5.7, 1.55, z0=0)
  | bevel(all, 0.14, segs=1)
  | cut(_bay_cut)
  | mat("vc_aluminum", color=(0.62, 0.66, 0.72), metallic=0.72, roughness=0.34)

# Inner dark anodized control deck plate
deck_plate = box(8.3, 5.0, 0.22, z0=0.82)
  | mat("vc_deck", color=(0.15, 0.18, 0.23), metallic=0.42, roughness=0.52)

# Module frame dividers & top LED timer bezel housing
dividers = box(0.14, 3.6, 0.14, at=[(-1.38, -0.52, 1.06), (1.38, -0.52, 1.06)])
  | add(box(8.1, 0.14, 0.14, at=(0, 1.32, 1.06)))
  | mat("vc_trim", color=(0.34, 0.38, 0.45), metallic=0.62, roughness=0.38)

timer_housing = box(2.5, 0.84, 0.28, at=(-0.95, 1.92, 1.12))
  | bevel(all, 0.04, segs=1)
  | mat("vc_bezel", color=(0.10, 0.12, 0.16), metallic=0.45, roughness=0.42)

# Heavy corner bumper guards + front latches + carry handle
corners = box(0.65, 0.65, 1.62, at=[(-4.35, -2.72, 0.80), (4.35, -2.72, 0.80), (-4.35, 2.72, 0.80), (4.35, 2.72, 0.80)])
  | bevel(all, 0.08, segs=1)
  | mat("vc_bumper", color=(0.24, 0.28, 0.34), metallic=0.55, roughness=0.44)

latches = box(0.72, 0.26, 0.56, at=[(-2.45, -2.92, 0.92), (2.45, -2.92, 0.92)])
  | bevel(all, 0.04, segs=1)
  | mat("vc_latch", color=(0.82, 0.85, 0.90), metallic=0.82, roughness=0.24)

handle = box(2.2, 0.24, 0.22, at=(0, -3.32, 0.72))
  | add(box(0.24, 0.52, 0.22, at=[(-1.0, -3.08, 0.72), (1.0, -3.08, 0.72)]))
  | bevel(all, 0.04, segs=1)
  | mat("vc_handle", color=(0.20, 0.23, 0.28), metallic=0.50, roughness=0.48)

# Open hinged upper lid angled cleanly behind the control bay
_lid_in = box(8.2, 4.9, 0.52, at=(0, 0, -0.22))
open_lid = box(9.0, 5.7, 0.72)
  | bevel(all, 0.12, segs=1)
  | cut(_lid_in)
  | rot(-72, 0, 0)
  | move(0, 3.65, 4.05)
  | mat("vc_lid", color=(0.56, 0.60, 0.66), metallic=0.70, roughness=0.36)
`,

  // 20) LASER GOLF — Sculpted Floating Oak & Brass Optics Felt Table with Rocky Cliff Underside (Reference Image 2!)
  golf_table: `
smooth(30)
# Layered rocky floating cliff underside beneath the optics table
rock_under = loft([
  (-0.55, [(-6.4, -4.0), (6.4, -4.0), (6.4, 4.0), (-6.4, 4.0)]),
  (-1.85, [(-5.4, -3.2), (5.4, -3.2), (5.4, 3.2), (-5.4, 3.2)]),
  (-3.35, [(-2.6, -1.6), (2.6, -1.6), (2.6, 1.6), (-2.6, 1.6)]),
  (-4.20, [(-0.5, -0.3), (0.5, -0.3), (0.5, 0.3), (-0.5, 0.3)])
], segs=16)
  | mat("gt_rock", color=(0.56, 0.44, 0.32), roughness=0.94)

# Smooth emerald baize optics playing surface
felt_bed = box(13.2, 8.2, 0.45, z0=-0.45)
  | mat("gt_felt", color=(0.20, 0.60, 0.34), roughness=0.84)

# Heavy beveled walnut-oak perimeter cushion rails
rails = box(14.4, 0.72, 0.92, at=[(0, -4.36, 0.02), (0, 4.36, 0.02)])
  | add(box(0.72, 8.2, 0.92, at=[(-6.84, 0, 0.02), (6.84, 0, 0.02)]))
  | bevel(all, 0.08, segs=1)
  | mat("gt_oak", color=(0.56, 0.35, 0.19), roughness=0.72)

# Gleaming gilded brass corner plates & mid-rail clasps (Reference Image 2!)
brass_corners = box(1.32, 1.32, 1.00, at=[(-6.64, -4.16, 0.05), (6.64, -4.16, 0.05), (-6.64, 4.16, 0.05), (6.64, 4.16, 0.05)])
  | bevel(all, 0.06, segs=1)
  | add(box(0.86, 0.84, 0.98, at=[(0, -4.36, 0.05), (0, 4.36, 0.05)]))
  | mat("gt_brass", color=(0.90, 0.70, 0.28), metallic=0.82, roughness=0.24)
`,

  // 21) LASER GOLF CANNON — Gear-Swivel Brass Optics Laser Launcher (Reference Image 2!)
  golf_cannon: `
smooth(36)
swivel_gear = gear(16, module=0.075, h=0.22, bore=0.14, z0=0)
  | mat("gc_gear", color=(0.86, 0.66, 0.24), metallic=0.84, roughness=0.26)

pedestal = cyl(0.54, 0.24, segs=16, z0=0.20)
  | bevel(top_rim, 0.04, segs=1)
  | add(box(0.18, 0.42, 0.62, at=[(-0.34, 0, 0.68), (0.34, 0, 0.68)]) | bevel(all, 0.03, segs=1))
  | mat("gc_mount", color=(0.76, 0.56, 0.22), metallic=0.80, roughness=0.28)

barrel = revolve([(0.01, 0), (0.30, 0.08), (0.32, 0.46), (0.24, 1.15), (0.28, 1.36), (0.20, 1.38), (0.01, 1.38)], segs=18)
  | rot(-90, 0, 0)
  | move(0, -0.24, 0.92)
  | mat("gc_barrel", color=(0.88, 0.68, 0.26), metallic=0.86, roughness=0.22)

lens_tip = icosphere(0.19, subdiv=2, at=(0, 1.16, 0.92))
  | mat("gc_lens", color=(1.0, 0.92, 0.46), emissive=(1.0, 0.80, 0.18), emissive_strength=2.2)
`,

  // 22) SCIENCE ALCHEMY LAB — Sculpted Oak Workbench, Bubbling Cast-Iron Cauldron, Stone Hearth & Glowing Glass Flasks
  alchemy_desk: `
smooth(34)
# Heavy beveled oak alchemy tabletop + sturdy carved corner legs
table_top = box(10.6, 5.4, 0.46, z0=-0.46)
  | bevel(all, 0.08, segs=1)
  | mat("al_oak", color=(0.52, 0.34, 0.19), roughness=0.78)

legs = box(0.56, 0.56, 2.8, at=[(-4.6, -2.1, -1.85), (4.6, -2.1, -1.85), (-4.6, 2.1, -1.85), (4.6, 2.1, -1.85)])
  | bevel(vertical, 0.06, segs=1)
  | mat("al_legs", color=(0.42, 0.26, 0.14), roughness=0.84)

# Stone hearth ring + glowing embers under central cauldron
hearth = pipe(1.68, 1.24, 0.30, segs=12, z0=0)
  | bevel(top_rim, 0.04, segs=1)
  | mat("al_hearth", color=(0.54, 0.52, 0.50), roughness=0.88)

embers = icosphere(0.72, subdiv=1) | scale(1.4, 1.4, 0.35) | move(0, 0, 0.16)
  | mat("al_embers", color=(1.0, 0.46, 0.12), emissive=(1.0, 0.36, 0.06), emissive_strength=2.0)

# Sculpted Cast-Iron Alchemist Cauldron with Flared Rim & Brass Side Rings!
cauldron = revolve([(0.02, 0), (1.02, 0.12), (1.46, 0.68), (1.50, 1.26), (1.28, 1.62), (1.42, 1.76), (1.14, 1.76), (1.08, 1.38), (0.02, 1.38)], segs=22)
  | move(0, 0, 0.26)
  | mat("al_iron", color=(0.20, 0.23, 0.28), metallic=0.78, roughness=0.34)

cauldron_handles = torus(0.28, 0.055, segs=14, rings=6) | rot(0, 90, 0) | move(-1.54, 0, 1.22)
  | add(torus(0.28, 0.055, segs=14, rings=6) | rot(0, 90, 0) | move(1.54, 0, 1.22))
  | mat("al_brass", color=(0.90, 0.70, 0.26), metallic=0.82, roughness=0.26)

# 3 Stylized Potion Flasks & Beakers flanking the cauldron
flask_emerald = revolve([(0.02, 0), (0.58, 0.14), (0.62, 0.54), (0.20, 1.02), (0.22, 1.48), (0.28, 1.56), (0.02, 1.56)], segs=14)
  | move(-3.45, 0.65, 0)
  | mat("al_flask_green", color=(0.20, 0.86, 0.56), emissive=(0.10, 0.68, 0.40), emissive_strength=0.95, roughness=0.18)

flask_sapphire = revolve([(0.02, 0), (0.52, 0.12), (0.56, 0.48), (0.18, 0.96), (0.20, 1.36), (0.26, 1.44), (0.02, 1.44)], segs=14)
  | move(3.55, 0.48, 0)
  | mat("al_flask_blue", color=(0.24, 0.72, 1.0), emissive=(0.12, 0.56, 0.95), emissive_strength=0.95, roughness=0.18)

flask_amber = revolve([(0.02, 0), (0.44, 0.10), (0.46, 0.44), (0.16, 0.84), (0.18, 1.18), (0.23, 1.24), (0.02, 1.24)], segs=14)
  | move(-2.45, -1.25, 0)
  | mat("al_flask_amber", color=(0.98, 0.68, 0.18), emissive=(0.90, 0.50, 0.10), emissive_strength=0.90, roughness=0.18)

# Stacked Leather Grimoire Tome on the Right Edge of Desk
grimoire = box(1.32, 1.68, 0.34, at=(3.40, -1.25, 0.17))
  | bevel(all, 0.04, segs=1)
  | rot(0, 0, -14)
  | mat("al_book", color=(0.48, 0.22, 0.18), roughness=0.76)
`,
};

// ============================================================================
// PART B: HEROIC-PROPORTIONED SCULTA CHARACTERS, CLOCKWORK BOSS & DRAGON (6)
// (Directly matching Reference Sheet #3: Emerald Knight, Brass Automaton, Crimson Dragon!)
// ============================================================================
const SCULTA_CHARACTER_MESHES = {
  // 1) EMERALD KNIGHT — Sleek Athletic Medieval Knight Proportions (Reference Image 3!)
  //    Tapered armored emerald greaves + knee guards, gold-trimmed tabard & belt, sculpted V-chest,
  //    layered pauldrons, fluted armet helm + flowing golden crest plume, pointed kite shield & longsword!
  hero_knight_mesh: `
smooth(40)
# Sculpted Waist Pelvis + Pointed Heraldic Front Tabard & Hip Faulds
pelvis = loft([
  (0.78, [(-0.21, -0.14), (0.21, -0.14), (0.24, 0.02), (0.21, 0.15), (-0.21, 0.15), (-0.24, 0.02)]),
  (0.96, [(-0.22, -0.15), (0.22, -0.15), (0.24, 0.0), (0.22, 0.16), (-0.22, 0.16), (-0.24, 0.0)])
], segs=20)
  | add(extrude2d([(-0.14, 0.12), (0.14, 0.12), (0.16, -0.22), (0, -0.34), (-0.16, -0.22)], -0.04, 0.04) | rot(90, 0, 0) | move(0, 0.17, 0.78))
  | add(box(0.09, 0.24, 0.28, at=[(-0.26, 0, 0.74), (0.26, 0, 0.74)]) | bevel(all, 0.025, segs=1))
  | mat("armor_primary_pelvis", color=(0.16, 0.62, 0.42), metallic=0.34, roughness=0.38)

# Athletic Tapered Medieval Breastplate + Raised Gorget Collar
torso = loft([
  (0.94, [(-0.21, -0.14), (0.21, -0.14), (0.23, 0.0), (0.21, 0.16), (-0.21, 0.16), (-0.23, 0.0)]),
  (1.22, [(-0.30, -0.18), (0.30, -0.18), (0.34, 0.04), (0.28, 0.22), (0.0, 0.26), (-0.28, 0.22), (-0.34, 0.04)]),
  (1.48, [(-0.36, -0.19), (0.36, -0.19), (0.38, 0.02), (0.30, 0.22), (0.0, 0.24), (-0.30, 0.22), (-0.38, 0.02)]),
  (1.58, [(-0.21, -0.14), (0.21, -0.14), (0.21, 0.16), (-0.21, 0.16)])
], segs=26)
  | add(revolve([(0.22, 0), (0.24, 0.07), (0.18, 0.11), (0.01, 0.06)], segs=14) | move(0, 0, 1.54))
  | mat("armor_primary", color=(0.18, 0.66, 0.44), metallic=0.36, roughness=0.36)

# Leather Belt, Gilded Buckle, Golden Chest Diamond Crest & Pauldron Clasps
chest_trim = box(0.50, 0.36, 0.10, at=(0, 0.01, 0.94))
  | bevel(all, 0.025, segs=1)
  | add(box(0.16, 0.10, 0.14, at=(0, 0.19, 0.94)) | bevel(all, 0.02, segs=1))
  | add(extrude2d([(0, 0.14), (0.12, 0.0), (0, -0.16), (-0.12, 0.0)], -0.04, 0.04) | rot(90, 0, 0) | move(0, 0.25, 1.28))
  | add(icosphere(0.075, subdiv=1, at=[(-0.24, -0.16, 1.50), (0.24, -0.16, 1.50)]))
  | mat("armor_trim", color=(0.94, 0.74, 0.24), metallic=0.72, roughness=0.24)

# Sleek Fluted Medieval Armet Helm + Flowing Swept Golden Crest Plume (Reference Image 3!)
_plume_prof = [(0.055 * cos(k * pi / 4), 0.055 * sin(k * pi / 4)) for k in range(8)]
_plume = sweep(_plume_prof, bezier([(0, 0.02, 2.12), (0, -0.12, 2.24), (0, -0.28, 2.12), (0, -0.34, 1.94)], segs=12), scale_end=0.20)
_helm_shell = loft([
  (1.60, [(-0.18, -0.18), (0.18, -0.18), (0.20, 0.04), (0.14, 0.22), (0, 0.26), (-0.14, 0.22), (-0.20, 0.04)]),
  (1.86, [(-0.21, -0.21), (0.21, -0.21), (0.23, 0.04), (0.16, 0.25), (0, 0.30), (-0.16, 0.25), (-0.23, 0.04)]),
  (2.06, [(-0.17, -0.17), (0.17, -0.17), (0.18, 0.02), (0.11, 0.18), (0, 0.21), (-0.11, 0.18), (-0.18, 0.02)]),
  (2.14, [(-0.06, -0.06), (0.06, -0.06), (0.06, 0.06), (-0.06, 0.06)])
], segs=18)
_visor_cut = box(0.32, 0.18, 0.08, at=(0, 0.24, 1.88))
  | add(box(0.06, 0.18, 0.18, at=(0, 0.24, 1.76)))
head = _helm_shell
  | cut(_visor_cut)
  | add(box(0.07, 0.36, 0.10, at=(0, 0.0, 2.10)) | bevel(all, 0.02, segs=1))
  | mat("armor_helm", color=(0.18, 0.68, 0.46), metallic=0.40, roughness=0.34)

visor = box(0.24, 0.06, 0.055, at=(0, 0.22, 1.88))
  | add(_plume)
  | mat("visor_glow", color=(0.98, 0.82, 0.34), emissive=(0.94, 0.72, 0.18), emissive_strength=0.65)

# LEFT ARM: Layered Curved Pauldron + Armored Bicep -> Vambrace Gauntlet + Pointed Heraldic Kite Shield
upper_arm_L = revolve([(0.23, 0), (0.25, 0.10), (0.19, 0.22), (0.06, 0.28), (0.01, 0.29)], segs=12)
  | rot(0, -24, 0) | move(-0.48, 0, 1.34)
  | add(revolve([(0.13, 0), (0.12, 0.18), (0.10, 0.36), (0.01, 0.38)], segs=10) | move(-0.46, 0, 1.06))
  | mat("armor_arm_L", color=(0.18, 0.66, 0.44), metallic=0.38, roughness=0.36)

forearm_L = revolve([(0.11, 0), (0.12, 0.18), (0.095, 0.34), (0.01, 0.36)], segs=10)
  | rot(64, 0, 10) | move(-0.46, 0.04, 1.06)
  | add(icosphere(0.095, subdiv=1, at=(-0.50, 0.32, 0.96)))
  | mat("armor_arm_faL", color=(0.20, 0.64, 0.44), metallic=0.42, roughness=0.34)

_sh_body = extrude2d([(-0.28, 0.42), (0.28, 0.42), (0.31, -0.04), (0, -0.52), (-0.31, -0.04)], -0.04, 0.04)
shield_L = _sh_body
  | add(extrude2d([(0, 0.22), (0.14, 0), (0, -0.24), (-0.14, 0)], -0.065, 0.065))
  | rot(90, 0, 74) | move(-0.66, 0.30, 0.98)
  | mat("shield_trim", color=(0.94, 0.74, 0.24), metallic=0.66, roughness=0.26)

# RIGHT ARM: Layered Curved Pauldron + Armored Bicep -> Vambrace Gauntlet + Long Silver Broadsword!
upper_arm_R = revolve([(0.23, 0), (0.25, 0.10), (0.19, 0.22), (0.06, 0.28), (0.01, 0.29)], segs=12)
  | rot(0, 24, 0) | move(0.48, 0, 1.34)
  | add(revolve([(0.13, 0), (0.12, 0.18), (0.10, 0.36), (0.01, 0.38)], segs=10) | move(0.46, 0, 1.06))
  | mat("armor_arm_R", color=(0.18, 0.66, 0.44), metallic=0.38, roughness=0.36)

forearm_R = revolve([(0.11, 0), (0.12, 0.18), (0.095, 0.34), (0.01, 0.36)], segs=10)
  | rot(62, 0, -8) | move(0.46, 0.04, 1.06)
  | add(icosphere(0.095, subdiv=1, at=(0.50, 0.32, 0.96)))
  | mat("armor_arm_faR", color=(0.20, 0.64, 0.44), metallic=0.42, roughness=0.34)

_sw_blade = loft([
  (0.0,  [(-0.068, 0), (0, -0.028), (0.068, 0), (0, 0.028)]),
  (0.84, [(-0.056, 0), (0, -0.022), (0.056, 0), (0, 0.022)]),
  (1.08, [(-0.008, 0), (0, -0.006), (0.008, 0), (0, 0.006)])
], segs=8)
_sw_hilt = cyl(0.038, 0.24, segs=8, z0=-0.24)
  | add(icosphere(0.072, subdiv=1, at=(0, 0, -0.28)))
  | add(box(0.36, 0.08, 0.075, at=(0, 0, 0.01)) | bevel(all, 0.02, segs=1))
weapon_R = _sw_blade | add(_sw_hilt) | rot(-40, 0, -10) | move(0.52, 0.34, 1.00)
  | mat("weapon_steel", color=(0.90, 0.95, 1.0), metallic=0.86, roughness=0.16)

# SLEEK ARMORED LEGS: Emerald Thigh Plates + Pointed Knee Poleyns -> Tapered Emerald Greaves + Leather-Soled Sabatons!
thigh_L = revolve([(0.125, 0), (0.145, 0.20), (0.140, 0.38), (0.01, 0.40)], segs=10)
  | move(-0.16, 0, 0.46)
  | add(extrude2d([(0, 0.12), (0.09, 0), (0, -0.10), (-0.09, 0)], -0.04, 0.04) | rot(90, 0, 0) | move(-0.16, 0.13, 0.48))
  | mat("armor_primary_thL", color=(0.18, 0.62, 0.42), metallic=0.38, roughness=0.38)

shin_L = revolve([(0.095, 0), (0.125, 0.22), (0.120, 0.42), (0.01, 0.44)], segs=10)
  | move(-0.16, 0, 0.06)
  | add(box(0.19, 0.34, 0.14, at=(-0.16, 0.07, 0.07)) | bevel(all, 0.04, segs=1))
  | mat("armor_primary_shL", color=(0.16, 0.58, 0.39), metallic=0.40, roughness=0.38)

thigh_R = revolve([(0.125, 0), (0.145, 0.20), (0.140, 0.38), (0.01, 0.40)], segs=10)
  | move(0.16, 0, 0.46)
  | add(extrude2d([(0, 0.12), (0.09, 0), (0, -0.10), (-0.09, 0)], -0.04, 0.04) | rot(90, 0, 0) | move(0.16, 0.13, 0.48))
  | mat("armor_primary_thR", color=(0.18, 0.62, 0.42), metallic=0.38, roughness=0.38)

shin_R = revolve([(0.095, 0), (0.125, 0.22), (0.120, 0.42), (0.01, 0.44)], segs=10)
  | move(0.16, 0, 0.06)
  | add(box(0.19, 0.34, 0.14, at=(0.16, 0.07, 0.07)) | bevel(all, 0.04, segs=1))
  | mat("armor_primary_shR", color=(0.16, 0.58, 0.39), metallic=0.40, roughness=0.38)

# Long Flowing Heraldic Knight Cape (Reaches ankle-length like Reference Image 3!)
cape = sheet([
  [(-0.26, -0.20, 1.50), (-0.09, -0.22, 1.51), (0.09, -0.22, 1.51), (0.26, -0.20, 1.50)],
  [(-0.34, -0.29, 0.94), (-0.11, -0.34, 0.94), (0.11, -0.34, 0.94), (0.34, -0.29, 0.94)],
  [(-0.44, -0.40, 0.28), (-0.14, -0.45, 0.24), (0.14, -0.45, 0.24), (0.44, -0.40, 0.28)]
], t=0.05)
  | mat("cape_fabric", color=(0.16, 0.54, 0.34), roughness=0.78)
`,

  // 2) GOBLIN SCOUT RAIDER
  enemy_goblin_mesh: `
smooth(36)
torso = loft([
  (0.50, [(-0.22, -0.15), (0.22, -0.15), (0.22, 0.16), (-0.22, 0.16)]),
  (0.84, [(-0.28, -0.19), (0.28, -0.19), (0.28, 0.21), (-0.28, 0.21)]),
  (1.06, [(-0.22, -0.15), (0.22, -0.15), (0.22, 0.16), (-0.22, 0.16)])
], segs=18)
  | add(box(0.52, 0.40, 0.10, at=(0, 0, 0.56)) | bevel(all, 0.025, segs=1))
  | mat("gob_tunic", color=(0.54, 0.34, 0.18), roughness=0.80)

head = icosphere(0.32, subdiv=2, at=(0, 0.06, 1.32))
  | scale(1.05, 0.96, 0.92)
  | add(cone(0.11, 0.02, 0.52, segs=6) | rot(0, -76, 0) | move(-0.44, 0.04, 1.36))
  | add(cone(0.11, 0.02, 0.52, segs=6) | rot(0, 76, 0) | move(0.44, 0.04, 1.36))
  | add(cone(0.09, 0.02, 0.28, segs=6) | rot(-82, 0, 0) | move(0, 0.36, 1.29))
  | mat("gob_skin", color=(0.44, 0.76, 0.20), roughness=0.56)

eyes = icosphere(0.07, subdiv=1, at=[(-0.12, 0.32, 1.38), (0.12, 0.32, 1.38)])
  | mat("gob_eyes_glow", color=(1.0, 0.90, 0.20), emissive=(1.0, 0.80, 0.12), emissive_strength=1.6)

helm_cap = cone(0.30, 0.08, 0.24, segs=8, z0=1.48) | move(0, 0.04, 0)
  | mat("gob_iron", color=(0.42, 0.46, 0.52), metallic=0.64, roughness=0.38)

arm_L = revolve([(0.11, 0), (0.10, 0.38), (0.01, 0.40)], segs=8) | move(-0.36, 0, 0.64)
  | add(cyl(0.28, 0.07, segs=10, axis=x, at=(-0.48, 0.16, 0.74)))
  | mat("gob_shield", color=(0.60, 0.40, 0.20), roughness=0.76)

arm_R = revolve([(0.11, 0), (0.10, 0.38), (0.01, 0.40)], segs=8) | move(0.36, 0, 0.64)
  | add(extrude2d([(-0.04, 0), (0.06, 0.02), (0.14, 0.58), (0.02, 0.84), (-0.06, 0.44)], -0.03, 0.03) | rot(-36, 0, -10) | move(0.42, 0.24, 0.72))
  | mat("gob_blade", color=(0.86, 0.90, 0.94), metallic=0.78, roughness=0.22)

leg_L = revolve([(0.10, 0), (0.11, 0.46), (0.01, 0.48)], segs=8) | move(-0.15, 0, 0.04)
  | add(box(0.16, 0.26, 0.12, at=(-0.15, 0.05, 0.06)) | bevel(all, 0.03, segs=1))
  | mat("gob_leg_L", color=(0.38, 0.66, 0.18), roughness=0.66)

leg_R = revolve([(0.10, 0), (0.11, 0.46), (0.01, 0.48)], segs=8) | move(0.15, 0, 0.04)
  | add(box(0.16, 0.26, 0.12, at=(0.15, 0.05, 0.06)) | bevel(all, 0.03, segs=1))
  | mat("gob_leg_R", color=(0.38, 0.66, 0.18), roughness=0.66)
`,

  // 3) ORC WARBRUTE
  enemy_orc_mesh: `
smooth(38)
torso = loft([
  (0.72, [(-0.34, -0.22), (0.34, -0.22), (0.36, 0.24), (-0.36, 0.24)]),
  (1.18, [(-0.56, -0.32), (0.56, -0.32), (0.58, 0.36), (-0.58, 0.36)]),
  (1.56, [(-0.48, -0.28), (0.48, -0.28), (0.46, 0.30), (-0.46, 0.30)])
], segs=24)
  | add(box(0.84, 0.56, 0.16, at=(0, 0, 0.78)) | bevel(all, 0.04, segs=1))
  | mat("orc_body", color=(0.34, 0.58, 0.18), roughness=0.62)

head = box(0.48, 0.48, 0.48, at=(0, 0.10, 1.80))
  | bevel(all, 0.11, segs=2)
  | add(box(0.46, 0.20, 0.12, at=(0, 0.28, 1.92)) | bevel(all, 0.03, segs=1))
  | add(cone(0.065, 0.01, 0.26, segs=6, at=[(-0.15, 0.36, 1.66), (0.15, 0.36, 1.66)]))
  | mat("orc_head", color=(0.38, 0.64, 0.20), roughness=0.58)

orc_eyes = box(0.11, 0.06, 0.06, at=[(-0.12, 0.34, 1.86), (0.12, 0.34, 1.86)])
  | mat("orc_eyes_glow", color=(1.0, 0.28, 0.14), emissive=(1.0, 0.22, 0.08), emissive_strength=1.6)

upper_arm_L = revolve([(0.34, 0), (0.36, 0.16), (0.28, 0.32), (0.01, 0.38)], segs=12)
  | rot(0, -24, 0) | move(-0.68, 0, 1.24)
  | add(cone(0.09, 0.02, 0.36, segs=6, at=(-0.82, 0, 1.66)))
  | add(revolve([(0.19, 0), (0.18, 0.42), (0.01, 0.44)], segs=10) | move(-0.68, 0, 0.88))
  | mat("orc_armor_L", color=(0.66, 0.22, 0.18), metallic=0.38, roughness=0.48)

forearm_L = revolve([(0.17, 0), (0.18, 0.36), (0.01, 0.38)], segs=10)
  | rot(62, 0, 12) | move(-0.68, 0.04, 0.88)
  | mat("orc_bracer_L", color=(0.44, 0.32, 0.20), roughness=0.72)

upper_arm_R = revolve([(0.34, 0), (0.36, 0.16), (0.28, 0.32), (0.01, 0.38)], segs=12)
  | rot(0, 24, 0) | move(0.68, 0, 1.24)
  | add(cone(0.09, 0.02, 0.36, segs=6, at=(0.82, 0, 1.66)))
  | add(revolve([(0.19, 0), (0.18, 0.42), (0.01, 0.44)], segs=10) | move(0.68, 0, 0.88))
  | mat("orc_armor_R", color=(0.66, 0.22, 0.18), metallic=0.38, roughness=0.48)

forearm_R = revolve([(0.17, 0), (0.18, 0.36), (0.01, 0.38)], segs=10)
  | rot(62, 0, -10) | move(0.68, 0.04, 0.88)
  | mat("orc_bracer_R", color=(0.44, 0.32, 0.20), roughness=0.72)

weapon_R = cyl(0.055, 1.42, segs=8, z0=-0.25)
  | add(extrude2d([(-0.08, -0.26), (0.34, -0.36), (0.40, 0), (0.34, 0.36), (-0.08, 0.26)], -0.04, 0.04) | rot(90, 0, 90) | move(0, 0, 0.92))
  | add(extrude2d([(0.08, -0.26), (-0.34, -0.36), (-0.40, 0), (-0.34, 0.36), (0.08, 0.26)], -0.04, 0.04) | rot(90, 0, 90) | move(0, 0, 0.92))
  | rot(-38, 0, -6) | move(0.72, 0.36, 0.86)
  | mat("orc_axe", color=(0.82, 0.86, 0.92), metallic=0.80, roughness=0.26)

leg_L = revolve([(0.20, 0), (0.22, 0.36), (0.20, 0.72), (0.01, 0.74)], segs=10) | move(-0.25, 0, 0.04)
  | add(box(0.30, 0.42, 0.20, at=(-0.25, 0.08, 0.10)) | bevel(all, 0.05, segs=1))
  | mat("orc_leg_L", color=(0.42, 0.30, 0.20), roughness=0.78)

leg_R = revolve([(0.20, 0), (0.22, 0.36), (0.20, 0.72), (0.01, 0.74)], segs=10) | move(0.25, 0, 0.04)
  | add(box(0.30, 0.42, 0.20, at=(0.25, 0.08, 0.10)) | bevel(all, 0.05, segs=1))
  | mat("orc_leg_R", color=(0.42, 0.30, 0.20), roughness=0.78)
`,

  // 4) DREAD IRON KNIGHT
  enemy_knight_mesh: `
smooth(38)
_hprof = [(0.075 * cos(k * pi / 4), 0.075 * sin(k * pi / 4)) for k in range(8)]
torso = loft([
  (0.76, [(-0.28, -0.18), (0.28, -0.18), (0.28, 0.20), (-0.28, 0.20)]),
  (1.16, [(-0.38, -0.22), (0.38, -0.22), (0.40, 0.26), (-0.40, 0.26)]),
  (1.44, [(-0.44, -0.24), (0.44, -0.24), (0.42, 0.26), (-0.42, 0.26)])
], segs=22)
  | add(box(0.58, 0.44, 0.12, at=(0, 0, 0.80)) | bevel(all, 0.03, segs=1))
  | mat("dk_plate", color=(0.34, 0.40, 0.50), metallic=0.68, roughness=0.30)

_horn_R = sweep(_hprof, bezier([(0.22, 0, 1.84), (0.50, -0.02, 1.92), (0.48, 0.04, 2.24), (0.28, 0.12, 2.40)], segs=12), scale_end=0.10)
_horn_L = _horn_R | mirror(x)
head = revolve([(0.01, 0), (0.23, 0.05), (0.26, 0.22), (0.24, 0.44), (0.14, 0.54), (0.01, 0.56)], segs=14)
  | move(0, 0, 1.48)
  | add(_horn_R)
  | add(_horn_L)
  | mat("dk_helm", color=(0.28, 0.34, 0.44), metallic=0.74, roughness=0.26)

dk_eyes = box(0.28, 0.08, 0.07, at=(0, 0.24, 1.76))
  | mat("dk_eyes_glow", color=(1.0, 0.26, 0.18), emissive=(1.0, 0.18, 0.10), emissive_strength=1.9)

arm_L = revolve([(0.26, 0), (0.28, 0.14), (0.18, 0.28), (0.01, 0.32)], segs=10) | rot(0, -24, 0) | move(-0.54, 0, 1.24)
  | add(revolve([(0.14, 0), (0.13, 0.52), (0.01, 0.54)], segs=10) | move(-0.54, 0, 0.78))
  | mat("dk_arm_L", color=(0.34, 0.40, 0.50), metallic=0.68, roughness=0.30)

shield_L = extrude2d([(-0.30, 0.46), (0.30, 0.46), (0.30, -0.34), (0, -0.56), (-0.30, -0.34)], -0.05, 0.05)
  | add(icosphere(0.11, subdiv=1, at=(0, 0.05, 0.05)))
  | rot(90, 0, 82) | move(-0.74, 0.18, 0.96)
  | mat("dk_shield", color=(0.94, 0.72, 0.22), metallic=0.72, roughness=0.26)

arm_R = revolve([(0.26, 0), (0.28, 0.14), (0.18, 0.28), (0.01, 0.32)], segs=10) | rot(0, 24, 0) | move(0.54, 0, 1.24)
  | add(revolve([(0.14, 0), (0.13, 0.52), (0.01, 0.54)], segs=10) | move(0.54, 0, 0.78))
  | mat("dk_arm_R", color=(0.34, 0.40, 0.50), metallic=0.68, roughness=0.30)

weapon_R = cyl(0.048, 1.62, segs=8, z0=-0.30)
  | add(extrude2d([(0.04, -0.20), (0.42, -0.28), (0.46, 0.05), (0.34, 0.30), (0.04, 0.20)], -0.03, 0.03) | rot(90, 0, 90) | move(0, 0, 1.02))
  | rot(-32, 0, -6) | move(0.58, 0.22, 0.88)
  | mat("dk_halberd", color=(0.88, 0.92, 0.96), metallic=0.86, roughness=0.20)

leg_L = revolve([(0.15, 0), (0.17, 0.38), (0.16, 0.74), (0.01, 0.76)], segs=10) | move(-0.19, 0, 0.04)
  | add(box(0.24, 0.36, 0.16, at=(-0.19, 0.07, 0.08)) | bevel(all, 0.04, segs=1))
  | mat("dk_leg_L", color=(0.30, 0.36, 0.46), metallic=0.66, roughness=0.32)

leg_R = revolve([(0.15, 0), (0.17, 0.38), (0.16, 0.74), (0.01, 0.76)], segs=10) | move(0.19, 0, 0.04)
  | add(box(0.24, 0.36, 0.16, at=(0.19, 0.07, 0.08)) | bevel(all, 0.04, segs=1))
  | mat("dk_leg_R", color=(0.30, 0.36, 0.46), metallic=0.66, roughness=0.32)
`,

  // 5) CRIMSON DRAGON BOSS — Sleek Quadrupedal/Winged Dragon with S-Curved Neck, Roaring Fanged Jaw,
  //    Golden Belly Scales, 4 Clawed Legs, Swept Horns, Ribbed Bat Wings & Spiked Whipping Tail (Reference Image 3!)
  enemy_dragon_mesh: `
smooth(40)
torso = loft([
  (0.92, [(-0.34, -0.82), (0.34, -0.82), (0.50, 0.08), (0.42, 0.90), (-0.42, 0.90), (-0.50, 0.08)]),
  (1.32, [(-0.54, -0.96), (0.54, -0.96), (0.74, 0.12), (0.64, 1.06), (-0.64, 1.06), (-0.74, 0.12)]),
  (1.68, [(-0.46, -0.86), (0.46, -0.86), (0.62, 0.10), (0.52, 0.96), (-0.52, 0.96), (-0.62, 0.10)]),
  (1.94, [(-0.26, -0.64), (0.26, -0.64), (0.34, 0.08), (0.28, 0.76), (-0.28, 0.76), (-0.34, 0.08)])
], segs=26)
  | add(cone(0.14, 0.02, 0.48, segs=5, at=[(0, -0.68, 2.02), (0, -0.22, 2.12), (0, 0.24, 2.10), (0, 0.68, 2.02)]))
  # 4 Clawed Dragon Legs (Front + Rear!)
  | add(revolve([(0.18, 0), (0.22, 0.42), (0.16, 0.76), (0.01, 0.78)], segs=8) | move(-0.54, 0.56, 0.34))
  | add(revolve([(0.18, 0), (0.22, 0.42), (0.16, 0.76), (0.01, 0.78)], segs=8) | move(0.54, 0.56, 0.34))
  | add(revolve([(0.20, 0), (0.24, 0.46), (0.18, 0.80), (0.01, 0.82)], segs=8) | move(-0.56, -0.52, 0.32))
  | add(revolve([(0.20, 0), (0.24, 0.46), (0.18, 0.80), (0.01, 0.82)], segs=8) | move(0.56, -0.52, 0.32))
  | mat("drag_scales", color=(0.82, 0.22, 0.18), metallic=0.18, roughness=0.44)

belly = loft([
  (0.86, [(-0.30, -0.72), (0.30, -0.72), (0.36, 0.82), (-0.36, 0.82)]),
  (1.08, [(-0.42, -0.80), (0.42, -0.80), (0.48, 0.92), (-0.48, 0.92)])
], segs=16)
  | add(cone(0.08, 0.01, 0.26, segs=5) | rot(-72, 0, 0) | move(-0.54, 0.76, 0.28))
  | add(cone(0.08, 0.01, 0.26, segs=5) | rot(-72, 0, 0) | move(0.54, 0.76, 0.28))
  | mat("drag_belly", color=(0.95, 0.78, 0.42), metallic=0.16, roughness=0.52)

neck = loft([
  (1.42, [(-0.34, 0.76), (0.34, 0.76), (0.34, 1.24), (-0.34, 1.24)]),
  (1.88, [(-0.28, 1.06), (0.28, 1.06), (0.28, 1.56), (-0.28, 1.56)]),
  (2.30, [(-0.26, 1.28), (0.26, 1.28), (0.26, 1.76), (-0.26, 1.76)])
], segs=22)
  | add(cone(0.12, 0.02, 0.36, segs=5, at=[(0, 1.02, 2.10), (0, 1.22, 2.42)]))
  | mat("drag_neck", color=(0.86, 0.24, 0.19), metallic=0.18, roughness=0.44)

_dhprof = [(0.10 * cos(k * pi / 4), 0.10 * sin(k * pi / 4)) for k in range(8)]
_dhorn_R = sweep(_dhprof, bezier([(0.22, 1.50, 2.52), (0.48, 1.18, 2.72), (0.46, 0.84, 3.04), (0.32, 0.58, 3.24)], segs=12), scale_end=0.10)
_dhorn_L = _dhorn_R | mirror(x)
head = loft([
  (2.18, [(-0.32, 1.40), (0.32, 1.40), (0.28, 2.34), (-0.28, 2.34)]),
  (2.48, [(-0.36, 1.36), (0.36, 1.36), (0.24, 2.54), (-0.24, 2.54)]),
  (2.64, [(-0.24, 1.44), (0.24, 1.44), (0.16, 2.42), (-0.16, 2.42)])
], segs=20)
  | add(_dhorn_R)
  | add(_dhorn_L)
  | mat("drag_head", color=(0.90, 0.26, 0.20), metallic=0.20, roughness=0.40)

drag_eyes = icosphere(0.095, subdiv=1, at=[(-0.31, 1.98, 2.48), (0.31, 1.98, 2.48)])
  | mat("drag_eyes_glow", color=(1.0, 0.90, 0.26), emissive=(1.0, 0.78, 0.12), emissive_strength=2.2)

jaw = box(0.42, 0.88, 0.18, at=(0, 2.02, 2.06))
  | bevel(all, 0.05, segs=1)
  | add(cone(0.05, 0.01, 0.14, segs=4, at=[(-0.14, 2.36, 2.20), (0.14, 2.36, 2.20)]))
  | mat("drag_jaw", color=(0.82, 0.22, 0.18), roughness=0.46)

_w_in = extrude2d([(0.0, 0.46), (1.42, 0.72), (1.42, -0.54), (0.76, -0.84), (0.0, -0.54)], -0.045, 0.045)
  | add(box(1.44, 0.16, 0.16, at=(0.72, 0.52, 0.02)) | bevel(all, 0.04, segs=1))
  | add(cone(0.11, 0.02, 0.36, segs=5) | rot(-52, 0, 0) | move(1.38, 0.76, 0.08))
_w_out = extrude2d([(0.0, 0.72), (1.52, 0.16), (1.22, -0.98), (0.62, -0.58), (0.0, -0.54)], -0.04, 0.04)
  | add(box(1.50, 0.12, 0.12, at=(0.74, 0.42, 0.02)) | rot(0, 0, -18))

wing_R_in = _w_in | move(0.56, 0.16, 1.74) | mat("drag_wing_Rin", color=(0.94, 0.44, 0.24), roughness=0.48)
wing_R_out = _w_out | move(1.96, 0.16, 1.74) | mat("drag_wing_Rout", color=(0.96, 0.52, 0.28), roughness=0.46)
wing_L_in = _w_in | mirror(x) | move(-0.56, 0.16, 1.74) | mat("drag_wing_Lin", color=(0.94, 0.44, 0.24), roughness=0.48)
wing_L_out = _w_out | mirror(x) | move(-1.96, 0.16, 1.74) | mat("drag_wing_Lout", color=(0.96, 0.52, 0.28), roughness=0.46)

tail_base = cone(0.42, 0.20, 1.28, segs=10) | rot(86, 0, 0) | move(0, -1.42, 1.44)
  | mat("drag_tail_1", color=(0.78, 0.20, 0.17), roughness=0.46)
tail_tip = cone(0.20, 0.05, 1.18, segs=8) | rot(88, 0, 0) | move(0, -2.58, 1.38)
  | add(extrude2d([(-0.36, 0), (0, -0.64), (0.36, 0), (0, 0.20)], -0.05, 0.05) | move(0, -3.18, 1.34))
  | mat("drag_tail_2", color=(0.95, 0.78, 0.36), metallic=0.35, roughness=0.38)
`,

  // 6) BRASS AUTOMATON — Clockwork Giant Subject Boss! (Matches Reference Image 3!)
  //    Massive riveted bronze/brass chassis, REAL Sculta involute spur gears on shoulders, forearms & backpack,
  //    glowing cyan arc-reactor chest core + cyan energy tubes, domed robotic knight helm with glowing cyan eyes!
  boss_colossus_mesh: `
smooth(36)
# Heavy Armored Mech Pelvis & Articulated Piston Waist
pelvis = loft([
  (1.20, [(-0.54, -0.36), (0.54, -0.36), (0.58, 0.38), (-0.58, 0.38)]),
  (1.52, [(-0.58, -0.38), (0.58, -0.38), (0.62, 0.40), (-0.62, 0.40)])
], segs=20)
  | add(box(0.48, 0.22, 0.54, at=(0, 0.38, 1.24)) | bevel(all, 0.06, segs=1))
  | mat("armor_primary_pelvis", color=(0.76, 0.52, 0.24), metallic=0.66, roughness=0.34)

# Broad Riveted Clockwork Chest Chassis + Back Steam-Engine Boiler
torso = loft([
  (1.48, [(-0.54, -0.38), (0.54, -0.38), (0.58, 0.40), (-0.58, 0.40)]),
  (1.98, [(-0.84, -0.50), (0.84, -0.50), (0.94, 0.08), (0.78, 0.58), (0, 0.66), (-0.78, 0.58), (-0.94, 0.08)]),
  (2.58, [(-0.98, -0.52), (0.98, -0.52), (1.06, 0.06), (0.88, 0.60), (0, 0.68), (-0.88, 0.60), (-1.06, 0.06)]),
  (2.84, [(-0.66, -0.40), (0.66, -0.40), (0.66, 0.42), (-0.66, 0.42)])
], segs=26)
  | add(box(1.12, 0.56, 1.08, at=(0, -0.68, 2.24)) | bevel(all, 0.09, segs=1))
  | add(cyl(0.22, 0.54, segs=10, at=[(-0.38, -0.78, 2.94), (0.38, -0.78, 2.94)]))
  | mat("armor_primary", color=(0.82, 0.56, 0.26), metallic=0.72, roughness=0.30)

# REAL Involute Sculta Gears on Chest Bezel & Back Reactor + Rivet Trim!
chest_bezel = gear(12, module=0.075, h=0.14, bore=0.28)
  | rot(90, 0, 0) | move(0, 0.64, 2.18)
  | add(gear(14, module=0.072, h=0.16, bore=0.22) | rot(90, 0, 0) | move(0, -1.00, 2.28))
  | add(gear(10, module=0.055, h=0.14, bore=0.14) | rot(90, 0, 0) | move(0.48, -0.98, 1.88))
  | add(box(1.22, 0.88, 0.20, at=(0, 0, 1.52)) | bevel(all, 0.05, segs=1))
  | mat("armor_trim_gears", color=(0.95, 0.76, 0.32), metallic=0.84, roughness=0.24)

# Glowing Cyan Arc-Reactor Chest Core + Cyan Energy Conduit Pipes!
chest_core = icosphere(0.32, subdiv=2, at=(0, 0.66, 2.18))
  | add(icosphere(0.22, subdiv=1, at=(0, -1.04, 2.28)))
  | add(arc_tube(center=(-0.56, -0.78, 1.96), rx=0.28, rz=0.36, start=120, end=270, r=0.075))
  | add(arc_tube(center=(0.56, -0.78, 1.96), rx=0.28, rz=0.36, start=-90, end=60, r=0.075))
  | mat("boss_core_glow", color=(0.38, 0.94, 1.0), emissive=(0.18, 0.84, 1.0), emissive_strength=2.3, roughness=0.12)

# Domed Clockwork Robotic Knight Helm (Reference Image 3 — Clean Brass Dome, Cheek Plates & Glowing Cyan Visor Eyes!)
_bhelm = revolve([(0.01, 0), (0.36, 0.06), (0.44, 0.24), (0.46, 0.56), (0.40, 0.78), (0.24, 0.90), (0.01, 0.94)], segs=16)
  | move(0, 0.04, 2.82)
_bvisor_cut = box(0.56, 0.30, 0.14, at=(0, 0.44, 3.28))
head = _bhelm
  | add(box(0.14, 0.62, 0.18, at=(0, 0.04, 3.74)) | bevel(all, 0.03, segs=1))
  | add(box(0.58, 0.36, 0.26, at=(0, 0.18, 2.98)) | bevel(all, 0.05, segs=1))
  | add(cyl(0.14, 0.98, segs=10, axis=x, at=(0, 0.04, 3.26)))
  | cut(_bvisor_cut)
  | mat("armor_trim", color=(0.86, 0.62, 0.28), metallic=0.76, roughness=0.26)

boss_eyes = box(0.20, 0.10, 0.10, at=[(-0.16, 0.38, 3.28), (0.16, 0.38, 3.28)])
  | mat("visor_glow", color=(0.42, 0.96, 1.0), emissive=(0.20, 0.88, 1.0), emissive_strength=2.4)

# LEFT MASSIVE CLOCKWORK ARM: Domed Riveted Pauldron with Shoulder Spur Gear + Piston Forearm & Heavy Mech Fist!
upper_arm_L = revolve([(0.62, 0), (0.66, 0.24), (0.54, 0.52), (0.24, 0.68), (0.01, 0.72)], segs=14)
  | rot(0, -24, 0) | move(-1.26, 0, 2.26)
  | add(gear(10, module=0.068, h=0.14, bore=0.14) | rot(0, 90, 0) | move(-1.74, 0.08, 2.48))
  | add(revolve([(0.32, 0), (0.30, 0.66), (0.01, 0.68)], segs=12) | move(-1.24, 0, 1.66))
  | mat("armor_primary_L", color=(0.80, 0.54, 0.24), metallic=0.72, roughness=0.30)

forearm_L = revolve([(0.34, 0), (0.38, 0.36), (0.30, 0.72), (0.01, 0.74)], segs=12)
  | rot(48, 0, 12) | move(-1.24, 0.08, 1.68)
  | add(gear(10, module=0.055, h=0.12, bore=0.10) | rot(0, 90, 0) | move(-1.60, 0.34, 1.48))
  | add(box(0.56, 0.60, 0.50, at=(-1.32, 0.56, 1.32)) | bevel(all, 0.09, segs=1))
  | mat("armor_trim_faL", color=(0.74, 0.50, 0.24), metallic=0.74, roughness=0.32)

# RIGHT MASSIVE CLOCKWORK ARM: Domed Riveted Pauldron with Shoulder Spur Gear + Piston Forearm + Mech Gauntlet!
upper_arm_R = revolve([(0.62, 0), (0.66, 0.24), (0.54, 0.52), (0.24, 0.68), (0.01, 0.72)], segs=14)
  | rot(0, 24, 0) | move(1.26, 0, 2.26)
  | add(gear(10, module=0.068, h=0.14, bore=0.14) | rot(0, 90, 0) | move(1.74, 0.08, 2.48))
  | add(revolve([(0.32, 0), (0.30, 0.66), (0.01, 0.68)], segs=12) | move(1.24, 0, 1.66))
  | mat("armor_primary_R", color=(0.80, 0.54, 0.24), metallic=0.72, roughness=0.30)

forearm_R = revolve([(0.34, 0), (0.38, 0.36), (0.30, 0.72), (0.01, 0.74)], segs=12)
  | rot(48, 0, -10) | move(1.24, 0.08, 1.68)
  | add(gear(10, module=0.055, h=0.12, bore=0.10) | rot(0, 90, 0) | move(1.60, 0.34, 1.48))
  | add(box(0.56, 0.60, 0.50, at=(1.32, 0.56, 1.32)) | bevel(all, 0.09, segs=1))
  | mat("armor_trim_faR", color=(0.74, 0.50, 0.24), metallic=0.74, roughness=0.32)

# Clockwork Steam-Powered Energy Knuckle on Right Mech Fist (Rotate BEFORE Moving!)
weapon_R = box(0.36, 0.36, 0.36, at=(1.34, 0.68, 1.32))
  | bevel(all, 0.06, segs=1)
  | add(torus(0.24, 0.055, segs=14, rings=6) | rot(90, 0, 0) | move(1.34, 0.88, 1.32))
  | mat("weapon_steel", color=(0.42, 0.92, 1.0), emissive=(0.18, 0.80, 1.0), emissive_strength=1.5, metallic=0.72, roughness=0.22)

# HEAVY ARTICULATED MECH LEGS (Burnished Bronze Thighs + Cylindrical Knee Pistons + Heavy Stomping Greaves!)
thigh_L = revolve([(0.34, 0), (0.36, 0.34), (0.35, 0.68), (0.01, 0.70)], segs=12) | move(-0.46, 0, 0.74)
  | add(cyl(0.24, 0.52, segs=10, axis=x, at=(-0.46, 0.14, 0.76)))
  | mat("armor_primary_thL", color=(0.76, 0.52, 0.24), metallic=0.70, roughness=0.32)

shin_L = revolve([(0.28, 0), (0.34, 0.38), (0.32, 0.72), (0.01, 0.74)], segs=12) | move(-0.46, 0, 0.08)
  | add(box(0.56, 0.82, 0.34, at=(-0.46, 0.16, 0.17)) | bevel(all, 0.08, segs=1))
  | mat("armor_trim_shL", color=(0.68, 0.46, 0.22), metallic=0.74, roughness=0.32)

thigh_R = revolve([(0.34, 0), (0.36, 0.34), (0.35, 0.68), (0.01, 0.70)], segs=12) | move(0.46, 0, 0.74)
  | add(cyl(0.24, 0.52, segs=10, axis=x, at=(0.46, 0.14, 0.76)))
  | mat("armor_primary_thR", color=(0.76, 0.52, 0.24), metallic=0.70, roughness=0.32)

shin_R = revolve([(0.28, 0), (0.34, 0.38), (0.32, 0.72), (0.01, 0.74)], segs=12) | move(0.46, 0, 0.08)
  | add(box(0.56, 0.82, 0.34, at=(0.46, 0.16, 0.17)) | bevel(all, 0.08, segs=1))
  | mat("armor_trim_shR", color=(0.68, 0.46, 0.22), metallic=0.74, roughness=0.32)

# Sleek Clockwork Back Vent Fin (Keeps cape joint active for subtle steam/exhaust recoil!)
cape = box(0.68, 0.18, 0.62, at=(0, -0.92, 2.26))
  | bevel(all, 0.04, segs=1)
  | mat("armor_trim_vent", color=(0.64, 0.44, 0.20), metallic=0.76, roughness=0.34)
`,
};

// ============================================================================
// PART C: MULTI-JOINT ARTICULATED BONEDRY RIGS & EXPRESSIVE CLIPS!
// ============================================================================
const BONEDRY_RIG_SCRIPTS = {
  hero_knight: {
    inMesh: 'hero_knight_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="pelvis", name="studyfort_hero", density=900)
  | joint("j_spine",   parent="pelvis",      child="torso",       type="hinge", anchor=(0.0, 0.0, 0.96), axis=(1, 0, 0))
  | joint("j_trim",    parent="torso",       child="chest_trim",  type="fixed")
  | joint("j_head",    parent="torso",       child="head",        type="hinge", anchor=(0.0, 0.0, 1.60), axis=(1, 0, 0))
  | joint("j_visor",   parent="head",        child="visor",       type="fixed")
  | joint("j_shldr_L", parent="torso",       child="upper_arm_L", type="hinge", anchor=(-0.46, 0.0, 1.44), axis=(1, 0, 0))
  | joint("j_elbow_L", parent="upper_arm_L", child="forearm_L",   type="hinge", anchor=(-0.46, 0.02, 1.06), axis=(1, 0, 0))
  | joint("j_shield",  parent="forearm_L",   child="shield_L",    type="fixed")
  | joint("j_shldr_R", parent="torso",       child="upper_arm_R", type="hinge", anchor=(0.46, 0.0, 1.44), axis=(1, 0, 0))
  | joint("j_elbow_R", parent="upper_arm_R", child="forearm_R",   type="hinge", anchor=(0.46, 0.02, 1.06), axis=(1, 0, 0))
  | joint("j_weapon",  parent="forearm_R",   child="weapon_R",    type="fixed")
  | joint("j_hip_L",   parent="pelvis",      child="thigh_L",     type="hinge", anchor=(-0.16, 0.0, 0.84), axis=(1, 0, 0))
  | joint("j_knee_L",  parent="thigh_L",     child="shin_L",      type="hinge", anchor=(-0.16, 0.0, 0.48), axis=(1, 0, 0))
  | joint("j_hip_R",   parent="pelvis",      child="thigh_R",     type="hinge", anchor=(0.16, 0.0, 0.84), axis=(1, 0, 0))
  | joint("j_knee_R",  parent="thigh_R",     child="shin_R",      type="hinge", anchor=(0.16, 0.0, 0.48), axis=(1, 0, 0))
  | joint("j_cape",    parent="torso",       child="cape",        type="hinge", anchor=(0.0, -0.21, 1.50), axis=(1, 0, 0))

idle = rig
  | animate(name="idle", duration=1.6, fps=24, loop=true)
  | actuate("j_spine",   from=-2,  to=3,  ease="smoothstep", cyclic=true)
  | actuate("j_head",    from=-4,  to=5,  ease="smoothstep", cyclic=true)
  | actuate("j_shldr_L", from=-8,  to=4,  ease="smoothstep", cyclic=true)
  | actuate("j_elbow_L", from=-10, to=-2, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_R", from=4,   to=-8, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_R", from=-12, to=-2, ease="smoothstep", cyclic=true)
  | actuate("j_cape",    from=3,   to=13, ease="smoothstep", cyclic=true)

run = rig
  | animate(name="run", duration=0.52, fps=24, loop=true)
  | actuate("j_spine",   from=8,   to=15, ease="smoothstep", cyclic=true)
  | actuate("j_head",    from=-6,  to=-12, ease="smoothstep", cyclic=true)
  | actuate("j_hip_L",   from=-42, to=46, ease="smoothstep", cyclic=true)
  | actuate("j_knee_L",  from=54,  to=6,  ease="smoothstep", cyclic=true)
  | actuate("j_hip_R",   from=46,  to=-42, ease="smoothstep", cyclic=true)
  | actuate("j_knee_R",  from=6,   to=54, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_L", from=32,  to=-32, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_L", from=-18, to=-42, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_R", from=-34, to=30, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_R", from=-40, to=-14, ease="smoothstep", cyclic=true)
  | actuate("j_cape",    from=22,  to=40, ease="smoothstep", cyclic=true)

jump = rig
  | animate(name="jump", duration=0.58, fps=24, loop=false)
  | actuate("j_spine",   from=0,  to=14,  ease="cubic", cyclic=true)
  | actuate("j_shldr_L", from=0,  to=-66, ease="cubic", cyclic=true)
  | actuate("j_elbow_L", from=0,  to=-36, ease="cubic", cyclic=true)
  | actuate("j_shldr_R", from=0,  to=-74, ease="cubic", cyclic=true)
  | actuate("j_elbow_R", from=0,  to=-32, ease="cubic", cyclic=true)
  | actuate("j_hip_L",   from=0,  to=-46, ease="cubic", cyclic=true)
  | actuate("j_knee_L",  from=0,  to=68,  ease="cubic", cyclic=true)
  | actuate("j_hip_R",   from=0,  to=28,  ease="cubic", cyclic=true)
  | actuate("j_knee_R",  from=0,  to=46,  ease="cubic", cyclic=true)
  | actuate("j_cape",    from=12, to=52,  ease="cubic", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.46, fps=24, loop=false)
  | actuate("j_spine",   from=-12, to=20,  ease="cubic", cyclic=false)
  | actuate("j_shldr_R", from=-115, to=48, ease="cubic", cyclic=false)
  | actuate("j_elbow_R", from=-52, to=12,  ease="cubic", cyclic=false)
  | actuate("j_shldr_L", from=-18, to=24,  ease="smoothstep", cyclic=true)
  | actuate("j_elbow_L", from=-34, to=-12, ease="smoothstep", cyclic=true)
  | actuate("j_cape",    from=6,   to=38,  ease="cubic", cyclic=false)

hit = rig
  | animate(name="hit", duration=0.42, fps=24, loop=false)
  | actuate("j_spine",   from=0, to=-18, ease="cubic", cyclic=true)
  | actuate("j_head",    from=0, to=-24, ease="cubic", cyclic=true)
  | actuate("j_shldr_L", from=0, to=-38, ease="cubic", cyclic=true)
  | actuate("j_shldr_R", from=0, to=-38, ease="cubic", cyclic=true)
  | actuate("j_cape",    from=8, to=-12, ease="cubic", cyclic=true)

fall = rig
  | animate(name="fall", duration=0.72, fps=24, loop=false)
  | actuate("j_spine",   from=0,  to=-18,  ease="cubic", cyclic=false)
  | actuate("j_shldr_L", from=0,  to=-132, ease="cubic", cyclic=false)
  | actuate("j_shldr_R", from=0,  to=-126, ease="cubic", cyclic=false)
  | actuate("j_hip_L",   from=0,  to=-40,  ease="cubic", cyclic=false)
  | actuate("j_knee_L",  from=0,  to=62,   ease="cubic", cyclic=false)
  | actuate("j_hip_R",   from=0,  to=32,   ease="cubic", cyclic=false)
  | actuate("j_knee_R",  from=0,  to=45,   ease="cubic", cyclic=false)
  | actuate("j_cape",    from=12, to=74,   ease="cubic", cyclic=false)

pack = pack_clips([idle, run, jump, attack, hit, fall])
  | lint(swept_collision=false)
`,
  },

  enemy_goblin: {
    inMesh: 'enemy_goblin_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="goblin_raider", density=700)
  | joint("j_head",  parent="torso", child="head",     type="hinge", anchor=(0, 0, 1.06), axis=(1, 0, 0))
  | joint("j_eyes",  parent="head",  child="eyes",     type="fixed")
  | joint("j_cap",   parent="head",  child="helm_cap", type="fixed")
  | joint("j_arm_L", parent="torso", child="arm_L",    type="hinge", anchor=(-0.36, 0, 0.98), axis=(1, 0, 0))
  | joint("j_arm_R", parent="torso", child="arm_R",    type="hinge", anchor=(0.36, 0, 0.98), axis=(1, 0, 0))
  | joint("j_leg_L", parent="torso", child="leg_L",    type="hinge", anchor=(-0.15, 0, 0.50), axis=(1, 0, 0))
  | joint("j_leg_R", parent="torso", child="leg_R",    type="hinge", anchor=(0.15, 0, 0.50), axis=(1, 0, 0))

run = rig
  | animate(name="run", duration=0.42, fps=24, loop=true)
  | actuate("j_leg_L", from=-52, to=52, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=52,  to=-52, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=38,  to=-38, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-44, to=34, ease="smoothstep", cyclic=true)
  | actuate("j_head",  from=-10, to=12, ease="smoothstep", cyclic=true)

walk = rig
  | animate(name="walk", duration=0.68, fps=24, loop=true)
  | actuate("j_leg_L", from=-32, to=32, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=32,  to=-32, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-26, to=24, ease="smoothstep", cyclic=true)

hit = rig
  | animate(name="hit", duration=0.36, fps=24, loop=false)
  | actuate("j_head",  from=0, to=-26, ease="cubic", cyclic=true)

pack = pack_clips([run, walk, hit])
  | lint(swept_collision=false)
`,
  },

  enemy_orc: {
    inMesh: 'enemy_orc_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="orc_warbrute", density=1100)
  | joint("j_head",    parent="torso",       child="head",        type="hinge", anchor=(0, 0.04, 1.56), axis=(1, 0, 0))
  | joint("j_eyes",    parent="head",        child="orc_eyes",    type="fixed")
  | joint("j_shldr_L", parent="torso",       child="upper_arm_L", type="hinge", anchor=(-0.64, 0, 1.38), axis=(1, 0, 0))
  | joint("j_elbow_L", parent="upper_arm_L", child="forearm_L",   type="hinge", anchor=(-0.68, 0.02, 0.90), axis=(1, 0, 0))
  | joint("j_shldr_R", parent="torso",       child="upper_arm_R", type="hinge", anchor=(0.64, 0, 1.38), axis=(1, 0, 0))
  | joint("j_elbow_R", parent="upper_arm_R", child="forearm_R",   type="hinge", anchor=(0.68, 0.02, 0.90), axis=(1, 0, 0))
  | joint("j_weapon",  parent="forearm_R",   child="weapon_R",    type="fixed")
  | joint("j_leg_L",   parent="torso",       child="leg_L",       type="hinge", anchor=(-0.25, 0, 0.74), axis=(1, 0, 0))
  | joint("j_leg_R",   parent="torso",       child="leg_R",       type="hinge", anchor=(0.25, 0, 0.74), axis=(1, 0, 0))

walk = rig
  | animate(name="walk", duration=0.80, fps=24, loop=true)
  | actuate("j_leg_L",   from=-36, to=36, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R",   from=36,  to=-36, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_L", from=28,  to=-28, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_L", from=-10, to=-28, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_R", from=-28, to=24, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_R", from=-30, to=-10, ease="smoothstep", cyclic=true)
  | actuate("j_head",    from=-6,  to=8,  ease="smoothstep", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.62, fps=24, loop=false)
  | actuate("j_shldr_R", from=-110, to=48, ease="cubic", cyclic=false)
  | actuate("j_elbow_R", from=-44,  to=14, ease="cubic", cyclic=false)
  | actuate("j_shldr_L", from=0,    to=-30, ease="smoothstep", cyclic=true)

hit = rig
  | animate(name="hit", duration=0.40, fps=24, loop=false)
  | actuate("j_head", from=0, to=-24, ease="cubic", cyclic=true)

pack = pack_clips([walk, attack, hit])
  | lint(swept_collision=false)
`,
  },

  enemy_knight: {
    inMesh: 'enemy_knight_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="dread_knight", density=1200)
  | joint("j_head",   parent="torso", child="head",     type="hinge", anchor=(0, 0, 1.48), axis=(1, 0, 0))
  | joint("j_eyes",   parent="head",  child="dk_eyes",  type="fixed")
  | joint("j_arm_L",  parent="torso", child="arm_L",    type="hinge", anchor=(-0.52, 0, 1.32), axis=(1, 0, 0))
  | joint("j_shield", parent="arm_L", child="shield_L", type="fixed")
  | joint("j_arm_R",  parent="torso", child="arm_R",    type="hinge", anchor=(0.52, 0, 1.32), axis=(1, 0, 0))
  | joint("j_weapon", parent="arm_R", child="weapon_R", type="fixed")
  | joint("j_leg_L",  parent="torso", child="leg_L",    type="hinge", anchor=(-0.19, 0, 0.76), axis=(1, 0, 0))
  | joint("j_leg_R",  parent="torso", child="leg_R",    type="hinge", anchor=(0.19, 0, 0.76), axis=(1, 0, 0))

walk = rig
  | animate(name="walk", duration=0.76, fps=24, loop=true)
  | actuate("j_leg_L", from=-34, to=34, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=34,  to=-34, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=16,  to=-14, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-26, to=22, ease="smoothstep", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.56, fps=24, loop=false)
  | actuate("j_arm_R", from=-94, to=44, ease="cubic", cyclic=false)

hit = rig
  | animate(name="hit", duration=0.38, fps=24, loop=false)
  | actuate("j_head", from=0, to=-20, ease="cubic", cyclic=true)

pack = pack_clips([walk, attack, hit])
  | lint(swept_collision=false)
`,
  },

  enemy_dragon: {
    inMesh: 'enemy_dragon_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="dragon_warlord", density=650)
  | joint("j_belly",     parent="torso",     child="belly",      type="fixed")
  | joint("j_neck",      parent="torso",     child="neck",       type="hinge", anchor=(0.0, 0.94, 1.62), axis=(1, 0, 0))
  | joint("j_head",      parent="neck",      child="head",       type="hinge", anchor=(0.0, 1.44, 2.28), axis=(1, 0, 0))
  | joint("j_eyes",      parent="head",      child="drag_eyes",  type="fixed")
  | joint("j_jaw",       parent="head",      child="jaw",        type="hinge", anchor=(0.0, 1.68, 2.14), axis=(1, 0, 0))
  | joint("j_wing_Lin",  parent="torso",     child="wing_L_in",  type="hinge", anchor=(-0.56, 0.16, 1.74), axis=(0, 1, 0))
  | joint("j_wing_Lout", parent="wing_L_in", child="wing_L_out", type="hinge", anchor=(-1.96, 0.16, 1.74), axis=(0, 1, 0))
  | joint("j_wing_Rin",  parent="torso",     child="wing_R_in",  type="hinge", anchor=(0.56, 0.16, 1.74), axis=(0, 1, 0))
  | joint("j_wing_Rout", parent="wing_R_in", child="wing_R_out", type="hinge", anchor=(1.96, 0.16, 1.74), axis=(0, 1, 0))
  | joint("j_tail_1",    parent="torso",     child="tail_base",  type="hinge", anchor=(0.0, -0.86, 1.44), axis=(0, 0, 1))
  | joint("j_tail_2",    parent="tail_base", child="tail_tip",   type="hinge", anchor=(0.0, -2.02, 1.40), axis=(0, 0, 1))

fly = rig
  | animate(name="fly", duration=0.80, fps=24, loop=true)
  | actuate("j_wing_Lin",  from=-38, to=38, ease="smoothstep", cyclic=true)
  | actuate("j_wing_Lout", from=-44, to=26, ease="smoothstep", cyclic=true)
  | actuate("j_wing_Rin",  from=38,  to=-38, ease="smoothstep", cyclic=true)
  | actuate("j_wing_Rout", from=44,  to=-26, ease="smoothstep", cyclic=true)
  | actuate("j_neck",      from=-8,  to=10,  ease="smoothstep", cyclic=true)
  | actuate("j_head",      from=6,   to=-8,  ease="smoothstep", cyclic=true)
  | actuate("j_jaw",       from=0,   to=26,  ease="smoothstep", cyclic=true)
  | actuate("j_tail_1",    from=-16, to=16,  ease="smoothstep", cyclic=true)
  | actuate("j_tail_2",    from=-24, to=24,  ease="smoothstep", cyclic=true)
  | lint(swept_collision=false)
`,
  },

  boss_colossus: {
    inMesh: 'boss_colossus_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="pelvis", name="brass_automaton", density=1600)
  | joint("j_spine",   parent="pelvis",      child="torso",       type="hinge", anchor=(0.0, 0.0, 1.50), axis=(1, 0, 0))
  | joint("j_bezel",   parent="torso",       child="chest_bezel", type="fixed")
  | joint("j_core",    parent="torso",       child="chest_core",  type="fixed")
  | joint("j_head",    parent="torso",       child="head",        type="hinge", anchor=(0.0, 0.0, 2.82), axis=(1, 0, 0))
  | joint("j_eyes",    parent="head",        child="boss_eyes",   type="fixed")
  | joint("j_shldr_L", parent="torso",       child="upper_arm_L", type="hinge", anchor=(-1.20, 0.0, 2.40), axis=(1, 0, 0))
  | joint("j_elbow_L", parent="upper_arm_L", child="forearm_L",   type="hinge", anchor=(-1.24, 0.04, 1.68), axis=(1, 0, 0))
  | joint("j_shldr_R", parent="torso",       child="upper_arm_R", type="hinge", anchor=(1.20, 0.0, 2.40), axis=(1, 0, 0))
  | joint("j_elbow_R", parent="upper_arm_R", child="forearm_R",   type="hinge", anchor=(1.24, 0.04, 1.68), axis=(1, 0, 0))
  | joint("j_weapon",  parent="forearm_R",   child="weapon_R",    type="fixed")
  | joint("j_hip_L",   parent="pelvis",      child="thigh_L",     type="hinge", anchor=(-0.46, 0.0, 1.36), axis=(1, 0, 0))
  | joint("j_knee_L",  parent="thigh_L",     child="shin_L",      type="hinge", anchor=(-0.46, 0.0, 0.76), axis=(1, 0, 0))
  | joint("j_hip_R",   parent="pelvis",      child="thigh_R",     type="hinge", anchor=(0.46, 0.0, 1.36), axis=(1, 0, 0))
  | joint("j_knee_R",  parent="thigh_R",     child="shin_R",      type="hinge", anchor=(0.46, 0.0, 0.76), axis=(1, 0, 0))
  | joint("j_cape",    parent="torso",       child="cape",        type="hinge", anchor=(0.0, -0.82, 2.26), axis=(1, 0, 0))

idle = rig
  | animate(name="idle", duration=1.8, fps=24, loop=true)
  | actuate("j_spine",   from=-3,  to=4,  ease="smoothstep", cyclic=true)
  | actuate("j_head",    from=-5,  to=6,  ease="smoothstep", cyclic=true)
  | actuate("j_shldr_L", from=-8,  to=6,  ease="smoothstep", cyclic=true)
  | actuate("j_elbow_L", from=-10, to=-2, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_R", from=6,   to=-10, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_R", from=-14, to=-4, ease="smoothstep", cyclic=true)
  | actuate("j_cape",    from=0,   to=6,  ease="smoothstep", cyclic=true)

walk = rig
  | animate(name="walk", duration=1.02, fps=24, loop=true)
  | actuate("j_spine",   from=4,   to=10, ease="smoothstep", cyclic=true)
  | actuate("j_hip_L",   from=-30, to=34, ease="smoothstep", cyclic=true)
  | actuate("j_knee_L",  from=42,  to=4,  ease="smoothstep", cyclic=true)
  | actuate("j_hip_R",   from=34,  to=-30, ease="smoothstep", cyclic=true)
  | actuate("j_knee_R",  from=4,   to=42, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_L", from=24,  to=-24, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_L", from=-14, to=-30, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_R", from=-24, to=20, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_R", from=-28, to=-10, ease="smoothstep", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.72, fps=24, loop=false)
  | actuate("j_spine",   from=-14, to=24, ease="cubic", cyclic=false)
  | actuate("j_shldr_R", from=-120, to=52, ease="cubic", cyclic=false)
  | actuate("j_elbow_R", from=-44, to=16, ease="cubic", cyclic=false)
  | actuate("j_shldr_L", from=-14, to=-38, ease="smoothstep", cyclic=true)

hit = rig
  | animate(name="hit", duration=0.52, fps=24, loop=false)
  | actuate("j_spine",   from=0, to=-20, ease="cubic", cyclic=true)
  | actuate("j_head",    from=0, to=-26, ease="cubic", cyclic=true)
  | actuate("j_shldr_L", from=0, to=-38, ease="cubic", cyclic=true)
  | actuate("j_shldr_R", from=0, to=-38, ease="cubic", cyclic=true)

fall = rig
  | animate(name="fall", duration=0.92, fps=24, loop=false)
  | actuate("j_spine",   from=0,  to=-24,  ease="cubic", cyclic=false)
  | actuate("j_shldr_L", from=0,  to=-115, ease="cubic", cyclic=false)
  | actuate("j_shldr_R", from=0,  to=-115, ease="cubic", cyclic=false)
  | actuate("j_hip_L",   from=0,  to=-46,  ease="cubic", cyclic=false)
  | actuate("j_knee_L",  from=0,  to=78,   ease="cubic", cyclic=false)
  | actuate("j_hip_R",   from=0,  to=34,   ease="cubic", cyclic=false)
  | actuate("j_knee_R",  from=0,  to=64,   ease="cubic", cyclic=false)

pack = pack_clips([idle, walk, attack, hit, fall])
  | lint(swept_collision=false)
`,
  },
};

function runTool(cli, args, label) {
  try {
    execFileSync(process.execPath, [cli, ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    console.log(`[OK] ${label}`);
    return true;
  } catch (err) {
    console.error(`[FAIL] ${label}:`, err.stderr || err.stdout || err.message);
    return false;
  }
}

console.log('=== PHASE 1: Sculpting 18 High-Craft Sculta Worlds, Towers & Props ===');
let staticOk = 0;
for (const [name, code] of Object.entries(SCULTA_STATIC_MODELS)) {
  const scriptPath = path.join(SCULTA_DIR, `${name}.sculta`);
  const glbPath = path.join(OUT_MODELS, `${name}.glb`);
  const pngPath = path.join(OUT_PREVIEWS, `${name}.png`);
  fs.writeFileSync(scriptPath, code.trim() + '\n', 'utf8');
  if (
    runTool(
      SCULTA_CLI,
      ['eval', '--strict', '--scene', '--out', glbPath, '--render', pngPath, '--view', 'iso', '--size', '448', scriptPath],
      `sculta/${name}.glb`
    )
  ) {
    staticOk++;
  }
}

console.log('\n=== PHASE 2: Sculpting 6 Studio-Grade Multi-Part Characters & Bosses in Sculta ===');
let charMeshOk = 0;
for (const [name, code] of Object.entries(SCULTA_CHARACTER_MESHES)) {
  const scriptPath = path.join(SCULTA_DIR, `${name}.sculta`);
  const rawGlbPath = path.join(RAW_MESH_DIR, `${name}.glb`);
  const pngPath = path.join(OUT_PREVIEWS, `${name}.png`);
  fs.writeFileSync(scriptPath, code.trim() + '\n', 'utf8');
  if (
    runTool(
      SCULTA_CLI,
      ['eval', '--strict', '--scene', '--out', rawGlbPath, '--render', pngPath, '--view', 'iso', '--size', '448', scriptPath],
      `sculta-char/${name}.glb`
    )
  ) {
    charMeshOk++;
  }
}

console.log('\n=== PHASE 3: Rigging & Animating All 6 Characters in BoneDry (Multi-Joint Sculta -> BoneDry) ===');
let rigOk = 0;
for (const [name, spec] of Object.entries(BONEDRY_RIG_SCRIPTS)) {
  const bdPath = path.join(BONEDRY_DIR, `${name}.bd`);
  const inGlb = path.join(RAW_MESH_DIR, spec.inMesh);
  const outGlb = path.join(OUT_MODELS, `${name}.glb`);
  const outPng = path.join(OUT_PREVIEWS, `${name}_rig.png`);
  fs.writeFileSync(bdPath, spec.code.trim() + '\n', 'utf8');
  if (!fs.existsSync(inGlb)) {
    console.error(`[SKIP] Missing input mesh ${inGlb}`);
    continue;
  }
  if (
    runTool(
      BONEDRY_CLI,
      ['eval', '--in', inGlb, bdPath, '--out', outGlb, '--out', outPng],
      `bonedry/${name}.glb (multi-joint from sculta)`
    )
  ) {
    rigOk++;
  }
}

const finalFiles = fs.readdirSync(OUT_MODELS).filter((f) => f.endsWith('.glb'));
let totalKb = 0;
console.log(
  `\nSummary: Static Sculta ${staticOk}/${Object.keys(SCULTA_STATIC_MODELS).length}, Sculta Characters ${charMeshOk}/${Object.keys(SCULTA_CHARACTER_MESHES).length}, BoneDry Rigs ${rigOk}/${Object.keys(BONEDRY_RIG_SCRIPTS).length}`
);
for (const f of finalFiles) {
  const kb = Math.round(fs.statSync(path.join(OUT_MODELS, f)).size / 1024);
  totalKb += kb;
  console.log(`  - ${f} (${kb} KB)`);
}
console.log(`Total .glb payload: ${totalKb} KB across ${finalFiles.length} studio-grade models.`);
