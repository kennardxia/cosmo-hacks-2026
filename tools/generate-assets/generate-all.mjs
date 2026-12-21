#!/usr/bin/env node
/**
 * StudyFort 3D — High-Craft Sculta + BoneDry 3D Asset Pipeline (v2 Studio Overhaul)
 *
 * 1) SCULTA (pure-Rust headless CAD/polyhedral engine):
 *    Sculpts ALL 15 architectural/world/tower .glb models AND 6 multi-part articulated
 *    characters/monsters/dragon/bosses with anatomical lofts, layered flanged pauldrons,
 *    visored crested helmets, angled diamond blades, embossed heraldic shields, fluted
 *    greaves/sabatons, curved swept horns, ribbed dragon wings, and rich PBR materials.
 *
 * 2) BONEDRY (pure-Rust headless rigging & kinematics engine):
 *    Imports our multi-part sculpted Sculta .glb meshes via `load()`, builds true
 *    multi-joint articulated hierarchies (pelvis -> torso -> neck/head/jaw, shoulders ->
 *    elbows -> weapons/shields, hips -> knees -> boots, dual-segment dragon wings & tails),
 *    and exports expressive multi-clip animated .glb files (`pack_clips`) + 8-frame contact sheets!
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
// PART A: HIGH-CRAFT SCULTA ENVIRONMENT, TOWER, ARCHITECTURE & PROP MODELS (15)
// ============================================================================
const SCULTA_STATIC_MODELS = {
  build_pedestal: `
smooth(36)
# Runic Octagonal Pedestal with Stepped Masonry, Engraved Gold Rim & 8 Corner Studs
plinth_low = cyl(1.20, 0.16, segs=8, z0=0)
  | bevel(top_rim, 0.04, segs=1)
  | mat("ped_stone_dark", color=(0.52, 0.49, 0.43), roughness=0.88)

plinth_top = cyl(1.04, 0.15, segs=8, z0=0.14)
  | bevel(top_rim, 0.04, segs=1)
  | mat("ped_stone_light", color=(0.80, 0.76, 0.68), roughness=0.80)

gold_ring = pipe(0.86, 0.68, 0.08, segs=8, z0=0.25)
  | bevel(top_rim, 0.02, segs=1)
  | mat("ped_gold", color=(0.98, 0.75, 0.22), metallic=0.74, roughness=0.24)

studs = [cyl(0.065, 0.10, segs=6, at=(0.94 * cos(i * pi / 4), 0.94 * sin(i * pi / 4), 0.28)) for i in range(8)]
  | mat("ped_studs", color=(0.96, 0.72, 0.18), metallic=0.78, roughness=0.24)

inner_slate = cyl(0.67, 0.06, segs=8, z0=0.25)
  | mat("ped_slate", color=(0.20, 0.29, 0.38), roughness=0.58)

rune_center = cyl(0.24, 0.03, segs=4, z0=0.30)
  | mat("ped_rune", color=(0.98, 0.80, 0.30), emissive=(0.92, 0.66, 0.14), emissive_strength=0.65, roughness=0.32)
`,

  tower_archer: `
smooth(38)
# High-Craft Fantasy Archer Watchtower: Buttressed Octagonal Masonry, Arched Timber Door,
# Warm Wall Lantern, Timber Balcony Brackets, Battlements, Dual-Tier Emerald Roof & Ballista
plinth = cyl(0.98, 0.28, segs=8, z0=0)
  | bevel(top_rim, 0.05, segs=1)
  | mat("arch_plinth", color=(0.56, 0.52, 0.46), roughness=0.88)

_door_cut = box(0.46, 0.56, 0.68, at=(0, -0.78, 0.60))
  | add(cyl(0.23, 0.56, segs=12, axis=y, at=(0, -0.78, 0.94)))

tower_shaft = cone(0.88, 0.74, 1.40, segs=8, z0=0.24)
  | cut(_door_cut)
  | mat("arch_stone", color=(0.84, 0.80, 0.72), roughness=0.80)

stone_belt = pipe(0.84, 0.76, 0.12, segs=8, z0=1.08)
  | mat("arch_belt", color=(0.68, 0.64, 0.56), roughness=0.84)

door_wood = box(0.42, 0.12, 0.84, at=(0, -0.72, 0.66))
  | add(box(0.46, 0.08, 0.08, at=[(0, -0.75, 0.46), (0, -0.75, 0.86)]))
  | mat("arch_door", color=(0.40, 0.23, 0.12), roughness=0.86)

lantern_glow = icosphere(0.11, subdiv=1, at=(0, -0.84, 1.32))
  | mat("arch_lantern", color=(1.0, 0.86, 0.40), emissive=(1.0, 0.72, 0.18), emissive_strength=1.8)

buttresses = box(0.22, 0.28, 1.16, at=[(0.74, 0, 0.82), (-0.74, 0, 0.82), (0, 0.74, 0.82)])
  | bevel(top_rim, 0.06, segs=1)
  | mat("arch_buttress", color=(0.66, 0.62, 0.54), roughness=0.86)

balcony_deck = box(1.62, 1.62, 0.22, z0=1.58)
  | bevel(all, 0.04, segs=1)
  | mat("arch_wood", color=(0.58, 0.36, 0.18), roughness=0.80)

brackets = box(0.16, 0.36, 0.36, at=[(-0.56, -0.68, 1.44), (0.56, -0.68, 1.44), (-0.56, 0.68, 1.44), (0.56, 0.68, 1.44)])
  | mat("arch_wood_dark", color=(0.42, 0.25, 0.12), roughness=0.85)

posts = box(0.14, 0.14, 1.04, at=[(-0.64, -0.64, 2.28), (0.64, -0.64, 2.28), (-0.64, 0.64, 2.28), (0.64, 0.64, 2.28)])
  | mat("arch_posts", color=(0.46, 0.28, 0.14), roughness=0.82)

rails = box(1.42, 0.10, 0.24, at=[(0, -0.68, 1.94), (0, 0.68, 1.94)])
  | add(box(0.10, 1.42, 0.24, at=[(-0.68, 0, 1.94), (0.68, 0, 1.94)]))
  | mat("arch_rails", color=(0.64, 0.42, 0.22), roughness=0.80)

shields = [cyl(0.20, 0.06, segs=6, axis=y, at=(0, -0.76, 1.94)), cyl(0.20, 0.06, segs=6, axis=y, at=(0, 0.76, 1.94))]
  | mat("arch_emblem", color=(0.96, 0.74, 0.20), metallic=0.68, roughness=0.28)

roof_base = cone(1.26, 0.64, 0.56, segs=4, z0=2.72)
  | rot(0, 0, 45)
  | mat("arch_emerald_low", color=(0.10, 0.58, 0.30), roughness=0.48)

roof_top = cone(0.70, 0.05, 0.76, segs=4, z0=3.22)
  | rot(0, 0, 45)
  | mat("arch_emerald_hi", color=(0.18, 0.78, 0.42), roughness=0.42)

finial = revolve([(0.01, 0), (0.15, 0.08), (0.07, 0.24), (0.13, 0.38), (0.01, 0.56)], segs=12)
  | move(0, 0, 3.92)
  | mat("arch_gold", color=(0.98, 0.76, 0.22), metallic=0.76, roughness=0.22)

ballista = box(1.18, 0.12, 0.10, at=(0, 0.44, 2.08))
  | bevel(all, 0.025, segs=1)
  | add(box(0.16, 0.96, 0.12, at=(0, 0.20, 2.04)) | bevel(all, 0.025, segs=1))
  | add(cone(0.06, 0.01, 0.24, segs=6) | rot(-90, 0, 0) | move(0, 0.72, 2.08))
  | mat("arch_ballista", color=(0.92, 0.70, 0.24), metallic=0.56, roughness=0.30)
`,

  tower_ice: `
smooth(32)
# High-Craft Frost Obelisk: Hexagonal Glacier Sanctuary, Carved Crystal Pillars,
# Floating Multi-Faceted Cryo-Spire, Orbiting Runic Ice Rings & Icicle Shards
base = revolve([(0.98, 0), (0.95, 0.22), (0.84, 0.36), (0.72, 1.18), (0.80, 1.32), (0.58, 1.38), (0.01, 1.38)], segs=6)
  | mat("ice_slate", color=(0.24, 0.35, 0.48), roughness=0.62)

frost_cap = pipe(0.84, 0.50, 0.15, segs=6, z0=1.24)
  | bevel(top_rim, 0.03, segs=1)
  | mat("ice_snow", color=(0.90, 0.97, 1.0), roughness=0.30)

pillars = [cyl(0.11, 1.12, segs=6, at=(0.76 * cos(i * pi / 3), 0.76 * sin(i * pi / 3), 0.78)) for i in range(6)]
  | mat("ice_pillar", color=(0.56, 0.78, 0.92), metallic=0.25, roughness=0.36)

mini_shards = [cone(0.13, 0.02, 0.56, segs=5, at=(0.62 * cos(i * pi / 3), 0.62 * sin(i * pi / 3), 1.62)) for i in range(6)]
  | mat("ice_subcrystal", color=(0.45, 0.88, 1.0), emissive=(0.18, 0.62, 0.95), emissive_strength=0.85, roughness=0.18)

crystal = revolve([(0.02, 0), (0.50, 0.68), (0.36, 1.42), (0.02, 2.12)], segs=6)
  | move(0, 0, 1.56)
  | mat("ice_crystal", color=(0.24, 0.84, 1.0), metallic=0.14, roughness=0.12, emissive=(0.16, 0.70, 1.0), emissive_strength=1.65)

ring_a = torus(0.78, 0.068, segs=20, rings=8)
  | rot(24, 0, 0)
  | move(0, 0, 2.42)
  | mat("ice_ring_a", color=(0.88, 0.98, 1.0), metallic=0.40, roughness=0.18)

ring_b = torus(0.60, 0.058, segs=20, rings=8)
  | rot(-28, 22, 0)
  | move(0, 0, 2.82)
  | mat("ice_ring_b", color=(0.56, 0.90, 1.0), metallic=0.40, roughness=0.20)
`,

  tower_cannon: `
smooth(40)
# High-Craft Cannon Bastion: Fortified Masonry Drum, Riveted Steel Collar, Crenellations,
# Heavy Wheeled Timber Carriage, Flared Bronze-Rimmed Siege Mortar & Stacked Cannonballs
drum = revolve([(0.98, 0), (0.95, 0.24), (0.86, 0.36), (0.84, 1.18), (0.96, 1.30), (0.96, 1.46), (0.01, 1.46)], segs=12)
  | mat("can_stone", color=(0.74, 0.70, 0.62), roughness=0.82)

iron_collar = pipe(0.92, 0.82, 0.18, segs=12, z0=0.66)
  | mat("can_iron", color=(0.20, 0.24, 0.30), metallic=0.82, roughness=0.32)

rivets = [icosphere(0.055, subdiv=1, at=(0.93 * cos(i * pi / 6), 0.93 * sin(i * pi / 6), 0.75)) for i in range(12)]
  | mat("can_rivets", color=(0.92, 0.70, 0.24), metallic=0.80, roughness=0.26)

merlons = [box(0.28, 0.20, 0.32) | bevel(top_rim, 0.03, segs=1) | rot(0, 0, i * 45) | move(0.84 * cos(i * pi / 4), 0.84 * sin(i * pi / 4), 1.58) for i in range(8)]
  | mat("can_merlon", color=(0.66, 0.62, 0.54), roughness=0.86)

carriage = box(0.78, 0.98, 0.34, z0=1.44)
  | bevel(all, 0.04, segs=1)
  | mat("can_wood", color=(0.50, 0.30, 0.14), roughness=0.78)

wheels = cyl(0.30, 0.12, segs=14, axis=x, at=[(-0.46, 0.12, 1.62), (0.46, 0.12, 1.62)])
  | mat("can_wheels", color=(0.34, 0.22, 0.12), roughness=0.82)

barrel = revolve([(0.01, 0), (0.38, 0.08), (0.40, 0.36), (0.31, 0.96), (0.34, 1.28), (0.38, 1.44), (0.24, 1.44), (0.22, 1.12), (0.01, 1.12)], segs=18)
  | rot(-68, 0, 0)
  | move(0, -0.10, 1.84)
  | mat("can_barrel", color=(0.16, 0.20, 0.26), metallic=0.88, roughness=0.26)

bronze_muzzle = torus(0.34, 0.068, segs=18, rings=8)
  | rot(-68, 0, 0)
  | move(0, 1.16, 2.30)
  | mat("can_crimson", color=(0.94, 0.34, 0.20), metallic=0.62, roughness=0.28)

cannonballs = icosphere(0.15, subdiv=1, at=[(-0.42, -0.46, 1.58), (-0.18, -0.52, 1.58), (-0.30, -0.48, 1.80)])
  | mat("can_balls", color=(0.14, 0.16, 0.20), metallic=0.78, roughness=0.30)
`,

  tower_lightning: `
smooth(38)
# High-Craft Storm Spire: Stepped Obsidian Citadel, 4 Curved Brass Arc Pylons,
# Triple Copper Induction Coils & Levitating Radiant Plasma Core
base = revolve([(0.98, 0), (0.92, 0.28), (0.78, 0.42), (0.66, 1.30), (0.52, 1.46), (0.01, 1.46)], segs=8)
  | mat("storm_obsidian", color=(0.20, 0.25, 0.33), roughness=0.58)

brass_ribs = [
  arc_tube(center=(0.48, 0, 1.08), rx=0.36, rz=0.70, start=-75, end=75, r=0.075),
  arc_tube(center=(-0.48, 0, 1.08), rx=0.36, rz=0.70, start=105, end=255, r=0.075),
  arc_tube(center=(0.48, 0, 1.08), rx=0.36, rz=0.70, start=-75, end=75, r=0.075) | rot(0, 0, 90),
  arc_tube(center=(-0.48, 0, 1.08), rx=0.36, rz=0.70, start=105, end=255, r=0.075) | rot(0, 0, 90)
]
  | mat("storm_ribs", color=(0.90, 0.68, 0.22), metallic=0.84, roughness=0.26)

spire_core = revolve([(0.34, 0), (0.26, 0.85), (0.18, 1.78), (0.28, 1.94), (0.01, 1.94)], segs=12)
  | move(0, 0, 1.40)
  | mat("storm_copper", color=(0.80, 0.48, 0.18), metallic=0.80, roughness=0.28)

coils = torus(0.70, 0.088, segs=20, rings=8, at=(0, 0, 1.80))
  | add(torus(0.55, 0.078, segs=20, rings=8, at=(0, 0, 2.28)))
  | add(torus(0.42, 0.068, segs=20, rings=8, at=(0, 0, 2.74)))
  | mat("storm_gold", color=(0.98, 0.78, 0.20), metallic=0.86, roughness=0.22)

orb = icosphere(0.42, subdiv=2, at=(0, 0, 3.46))
  | mat("storm_orb", color=(1.0, 0.94, 0.44), emissive=(0.98, 0.82, 0.20), emissive_strength=2.2, roughness=0.12)
`,

  castle_keep: `
smooth(36)
# Grand StudyFort Citadel Stronghold: Stepped Plinth, Boolean-Cut Arched Gatehouse & Gothic Windows,
# Iron Portcullis Ribs, Crenellated Curtain Walls, 4 Flanking Turrets, Central Keep & Curved Royal Banner
plinth = box(3.65, 3.05, 0.36, z0=0)
  | bevel(top_rim, 0.08, segs=1)
  | mat("keep_plinth", color=(0.56, 0.53, 0.48), roughness=0.88)

_arch_cut = box(1.08, 0.96, 1.05, at=(0, -1.25, 0.86))
  | add(cyl(0.54, 0.96, segs=14, axis=y, at=(0, -1.25, 1.38)))
_win_cuts = [
  box(0.26, 0.65, 0.52, at=(-0.92, -1.24, 1.88)),
  box(0.26, 0.65, 0.52, at=(0.92, -1.24, 1.88)),
  box(0.26, 0.65, 0.52, at=(-0.92, 1.24, 1.88)),
  box(0.26, 0.65, 0.52, at=(0.92, 1.24, 1.88))
]

curtain = box(3.04, 2.44, 2.34, z0=0.30)
  | cut(_arch_cut)
  | cut(_win_cuts)
  | mat("keep_stone", color=(0.87, 0.84, 0.77), roughness=0.80)

win_glow = box(0.20, 0.10, 0.44, at=[(-0.92, -1.16, 1.88), (0.92, -1.16, 1.88), (-0.92, 1.16, 1.88), (0.92, 1.16, 1.88)])
  | mat("keep_win_glow", color=(1.0, 0.86, 0.46), emissive=(1.0, 0.70, 0.22), emissive_strength=1.4)

stone_cornice = box(3.22, 2.62, 0.16, z0=2.50)
  | bevel(all, 0.03, segs=1)
  | mat("keep_cornice", color=(0.76, 0.72, 0.65), roughness=0.84)

merlons = box(0.32, 0.24, 0.36, at=[(-1.05, -1.14, 2.82), (-0.35, -1.14, 2.82), (0.35, -1.14, 2.82), (1.05, -1.14, 2.82), (-1.05, 1.14, 2.82), (-0.35, 1.14, 2.82), (0.35, 1.14, 2.82), (1.05, 1.14, 2.82)])
  | bevel(top_rim, 0.03, segs=1)
  | mat("keep_merlon", color=(0.82, 0.78, 0.71), roughness=0.84)

gate_wood = box(0.98, 0.18, 1.48, at=(0, -1.04, 1.04))
  | mat("keep_gate", color=(0.44, 0.26, 0.14), roughness=0.86)

portcullis = box(0.06, 0.10, 1.44, at=[(-0.30, -1.14, 1.04), (0, -1.14, 1.04), (0.30, -1.14, 1.04)])
  | add(box(0.94, 0.10, 0.06, at=[(0, -1.14, 0.72), (0, -1.14, 1.16)]))
  | mat("keep_iron", color=(0.24, 0.28, 0.34), metallic=0.78, roughness=0.35)

gate_trim = box(1.28, 0.28, 0.24, at=(0, -1.20, 1.94))
  | add(box(0.20, 0.26, 1.66, at=[(-0.56, -1.20, 1.12), (0.56, -1.20, 1.12)]))
  | mat("keep_trim", color=(0.66, 0.62, 0.55), roughness=0.85)

lanterns = icosphere(0.14, subdiv=1, at=[(-0.78, -1.30, 1.66), (0.78, -1.30, 1.66)])
  | mat("keep_lanterns", color=(1.0, 0.88, 0.42), emissive=(1.0, 0.72, 0.18), emissive_strength=2.0)

turrets = cyl(0.56, 3.36, segs=12, at=[(-1.48, -1.14, 1.96), (1.48, -1.14, 1.96), (-1.48, 1.14, 1.96), (1.48, 1.14, 1.96)])
  | mat("keep_turret", color=(0.76, 0.72, 0.65), roughness=0.82)

turret_collars = cyl(0.66, 0.22, segs=12, at=[(-1.48, -1.14, 3.58), (1.48, -1.14, 3.58), (-1.48, 1.14, 3.58), (1.48, 1.14, 3.58)])
  | mat("keep_collar", color=(0.62, 0.58, 0.52), roughness=0.86)

turret_roofs = cone(0.82, 0.04, 1.52, segs=12, at=[(-1.48, -1.14, 4.38), (1.48, -1.14, 4.38), (-1.48, 1.14, 4.38), (1.48, 1.14, 4.38)])
  | mat("keep_roof", color=(0.86, 0.26, 0.19), roughness=0.50)

central_spire = cyl(0.82, 2.34, segs=14, z0=2.54)
  | mat("keep_spire", color=(0.91, 0.88, 0.81), roughness=0.78)

spire_roof = cone(1.12, 0.05, 2.02, segs=14, z0=4.78)
  | mat("keep_spire_roof", color=(0.88, 0.28, 0.19), roughness=0.48)

flagpole = cyl(0.055, 1.28, segs=8, z0=6.62)
  | mat("keep_gold", color=(0.98, 0.76, 0.22), metallic=0.76, roughness=0.22)

banner = sheet([
  [(0.04, 0.00, 7.24), (0.38, 0.08, 7.22), (0.76, -0.06, 7.26), (1.06, 0.04, 7.30)],
  [(0.04, 0.00, 7.76), (0.38, 0.09, 7.74), (0.76, -0.05, 7.77), (1.06, 0.05, 7.74)]
], t=0.05)
  | mat("keep_banner", color=(0.98, 0.74, 0.18), metallic=0.35, roughness=0.45)
`,

  spawn_portal: `
smooth(36)
# Ancient Dark-Stone Siege Rift Portal with Stepped Plinth, Glowing Runes, Horned Keystone & Magma Gate
base = box(1.38, 3.70, 0.30, z0=0)
  | bevel(top_rim, 0.06, segs=1)
  | mat("port_base", color=(0.24, 0.28, 0.34), roughness=0.85)

pillars = box(0.76, 0.76, 2.98, at=[(0, -1.24, 1.74), (0, 1.24, 1.74)])
  | bevel(vertical, 0.10, segs=1)
  | mat("port_stone", color=(0.28, 0.33, 0.40), roughness=0.76)

lintel = box(1.00, 3.60, 0.74, at=(0, 0, 3.38))
  | bevel(all, 0.08, segs=1)
  | mat("port_crimson", color=(0.72, 0.16, 0.14), roughness=0.56)

horns = cone(0.24, 0.03, 0.92, segs=6, at=[(0, -1.38, 4.10), (0, 1.38, 4.10)])
  | mat("port_gold", color=(0.98, 0.74, 0.20), metallic=0.72, roughness=0.28)

rift = box(0.18, 1.84, 2.70, at=(0, 0, 1.66))
  | mat("port_rift", color=(0.99, 0.48, 0.12), emissive=(0.99, 0.42, 0.08), emissive_strength=2.1, alpha=0.84)
`,

  crystal_shrine: `
smooth(36)
# Ornate Relic Mana Altar with 3 Curved Golden Claws & Levitating Faceted Cyan Crystal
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

  bridge_timber: `
smooth(34)
# Arched Medieval Timber Bridge with Stone Abutments, Plank Deck & Handrail Posts
abutments = box(2.45, 0.56, 0.56, at=[(0, -1.48, 0.16), (0, 1.48, 0.16)])
  | bevel(top_rim, 0.05, segs=1)
  | mat("br_stone", color=(0.66, 0.62, 0.56), roughness=0.88)

deck = box(2.22, 3.25, 0.24, z0=0.22)
  | bevel(all, 0.03, segs=1)
  | mat("br_plank", color=(0.56, 0.35, 0.17), roughness=0.84)

posts = box(0.16, 0.16, 0.78, at=[(-1.02, -1.25, 0.72), (1.02, -1.25, 0.72), (-1.02, 0, 0.72), (1.02, 0, 0.72), (-1.02, 1.25, 0.72), (1.02, 1.25, 0.72)])
  | mat("br_post", color=(0.42, 0.25, 0.12), roughness=0.86)

rails = box(0.12, 2.85, 0.12, at=[(-1.02, 0, 0.96), (1.02, 0, 0.96)])
  | mat("br_rail", color=(0.64, 0.42, 0.20), roughness=0.80)
`,

  skytile_pad: `
smooth(34)
# Engineered Floating SkyTile Arena Platform with Beveled Armor Frame & Underside Sky-Crystal Core
frame = box(7.4, 7.4, 0.58, z0=-0.58)
  | bevel(all, 0.14, segs=2)
  | mat("tile_frame", color=(0.86, 0.88, 0.92), metallic=0.35, roughness=0.45)

under_cone = revolve([(0.05, 0), (1.45, 0.85), (2.95, 1.48), (3.15, 1.56), (0.05, 1.56)], segs=8)
  | move(0, 0, -2.14)
  | mat("tile_stone", color=(0.30, 0.36, 0.44), roughness=0.84)

thruster = cone(0.75, 0.12, 0.85, segs=6, z0=-2.65)
  | mat("tile_glow", color=(0.24, 0.82, 1.0), emissive=(0.14, 0.72, 0.98), emissive_strength=1.65)
`,

  island_hub: `
smooth(36)
# Sculpted Floating Kingdom Island with Layered Rocky Cliff Underside, Terraced Meadow & Courtyard
meadow = revolve([(0.05, 0), (4.6, 1.8), (6.8, 3.6), (7.6, 4.9), (7.9, 5.65), (7.6, 5.85), (0.05, 5.85)], segs=14)
  | move(0, 0, -5.85)
  | mat("isl_rock", color=(0.48, 0.38, 0.29), roughness=0.94)

grass_cap = cyl(7.85, 0.55, segs=14, z0=-0.42)
  | bevel(top_rim, 0.12, segs=1)
  | mat("isl_grass", color=(0.32, 0.69, 0.28), roughness=0.82)

courtyard = cyl(3.95, 0.18, segs=10, at=(0, 1.35, 0.14))
  | bevel(top_rim, 0.04, segs=1)
  | mat("isl_plaza", color=(0.85, 0.80, 0.72), roughness=0.84)

courtyard_ring = pipe(3.98, 3.72, 0.20, segs=10, at=(0, 1.35, 0.15))
  | mat("isl_gold", color=(0.94, 0.72, 0.24), metallic=0.55, roughness=0.36)

steps = box(2.4, 0.55, 0.16, at=(0, -0.55, 0.16))
  | add(box(2.1, 0.55, 0.28, at=(0, -1.02, 0.22)))
  | mat("isl_steps", color=(0.76, 0.72, 0.64), roughness=0.85)
`,

  colosseum_arena: `
smooth(38)
# Sculpted Floating Sunstone Colosseum: Layered Underside Crag, Raised Curb Ring,
# 12 Fluted Classical Columns with Capitals & 4 Bronze Flame Braziers
rock_cone = revolve([(0.10, 0), (7.5, 4.2), (12.8, 7.6), (13.9, 8.6), (0.10, 8.6)], segs=16)
  | move(0, 0, -9.2)
  | mat("col_cliff", color=(0.45, 0.36, 0.28), roughness=0.95)

arena_floor = cyl(13.8, 0.95, segs=28, z0=-0.95)
  | bevel(top_rim, 0.12, segs=1)
  | mat("col_sandstone", color=(0.86, 0.80, 0.68), roughness=0.84)

curb = pipe(13.95, 13.15, 0.55, segs=28, z0=-0.05)
  | bevel(top_rim, 0.08, segs=1)
  | mat("col_curb", color=(0.74, 0.68, 0.58), roughness=0.86)

_col = revolve([(0.72, 0), (0.72, 0.35), (0.56, 0.55), (0.50, 3.85), (0.68, 4.15), (0.74, 4.45), (0.01, 4.45)], segs=10)
columns = [_col | move(13.45 * cos(2 * pi * i / 12), 13.45 * sin(2 * pi * i / 12), 0.35) for i in range(12)]
  | mat("col_pillar", color=(0.82, 0.77, 0.68), roughness=0.82)

_braz = revolve([(0.48, 0), (0.36, 0.55), (0.68, 1.05), (0.55, 1.15), (0.01, 1.15)], segs=10)
braziers = [_braz | move(11.6 * cos(pi / 4 + i * pi / 2), 11.6 * sin(pi / 4 + i * pi / 2), 0) for i in range(4)]
  | mat("col_bronze", color=(0.72, 0.48, 0.18), metallic=0.72, roughness=0.35)

flames = [icosphere(0.38, subdiv=1, at=(11.6 * cos(pi / 4 + i * pi / 2), 11.6 * sin(pi / 4 + i * pi / 2), 1.42)) for i in range(4)]
  | mat("col_flame", color=(1.0, 0.56, 0.14), emissive=(1.0, 0.46, 0.08), emissive_strength=2.2)
`,

  prop_tree_pine: `
smooth(34)
trunk = revolve([(0.30, 0), (0.22, 0.55), (0.16, 1.15), (0.01, 1.15)], segs=8)
  | mat("pine_trunk", color=(0.44, 0.27, 0.14), roughness=0.90)
tier1 = cone(1.06, 0.18, 1.25, segs=7, z0=0.82)
  | mat("pine_leaf_1", color=(0.16, 0.50, 0.24), roughness=0.78)
tier2 = cone(0.84, 0.12, 1.15, segs=7, z0=1.52)
  | rot(0, 0, 26)
  | mat("pine_leaf_2", color=(0.22, 0.64, 0.29), roughness=0.76)
tier3 = cone(0.56, 0.03, 0.95, segs=7, z0=2.22)
  | rot(0, 0, 52)
  | mat("pine_leaf_3", color=(0.30, 0.76, 0.35), roughness=0.74)
`,

  prop_cactus: `
smooth(42)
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
  | mat("rock_a", color=(0.54, 0.52, 0.48), roughness=0.92)
rock_b = icosphere(0.48, subdiv=1) | scale(1.15, 0.88, 0.68) | move(0.66, 0.28, 0.26)
  | mat("rock_b", color=(0.46, 0.44, 0.41), roughness=0.94)
rock_c = icosphere(0.32, subdiv=1) | move(-0.56, 0.32, 0.20)
  | mat("rock_c", color=(0.62, 0.60, 0.56), roughness=0.90)
`,
};

// ============================================================================
// PART B: STUDIO-GRADE MULTI-SEGMENT SCULTA CHARACTERS, MONSTERS, DRAGON & BOSS!
// (True anatomical contours: pelvis/tassets, ribbed cuirass, contoured armet helm,
//  layered pauldrons, elbow-split forearms, angled diamond blades, embossed kite
//  shields, knee poleyns, fluted greaves, articulated bat-wings & roaring jaw!)
// ============================================================================
const SCULTA_CHARACTER_MESHES = {
  // 1) HEROIC ARMORED KNIGHT (13 articulated segments for rich multi-joint BoneDry animation!)
  hero_knight_mesh: `
smooth(40)
# Sculpted Pelvis & Layered Armored Battle-Skirt (Tassets) + Gold Belt Buckle
pelvis = loft([
  (0.70, [(-0.24, -0.15), (0.24, -0.15), (0.28, 0.02), (0.24, 0.16), (-0.24, 0.16), (-0.28, 0.02)]),
  (0.88, [(-0.25, -0.16), (0.25, -0.16), (0.27, 0.0), (0.25, 0.17), (-0.25, 0.17), (-0.27, 0.0)])
], segs=20)
  | add(box(0.24, 0.08, 0.26, at=(0, 0.18, 0.68)) | bevel(all, 0.025, segs=1))
  | add(box(0.26, 0.08, 0.26, at=(0, -0.18, 0.68)) | bevel(all, 0.025, segs=1))
  | add(box(0.10, 0.28, 0.26, at=[(-0.29, 0, 0.68), (0.29, 0, 0.68)]) | bevel(all, 0.025, segs=1))
  | mat("armor_boots_pelvis", color=(0.22, 0.27, 0.34), metallic=0.48, roughness=0.44)

# Contoured Sculpted Ribbed Cuirass + Raised Gorget Collar
torso = loft([
  (0.86, [(-0.24, -0.16), (0.24, -0.16), (0.26, 0.0), (0.24, 0.18), (-0.24, 0.18), (-0.26, 0.0)]),
  (1.12, [(-0.33, -0.20), (0.33, -0.20), (0.38, 0.04), (0.30, 0.25), (0.0, 0.29), (-0.30, 0.25), (-0.38, 0.04)]),
  (1.38, [(-0.38, -0.20), (0.38, -0.20), (0.42, 0.02), (0.34, 0.24), (0.0, 0.27), (-0.34, 0.24), (-0.42, 0.02)]),
  (1.48, [(-0.24, -0.16), (0.24, -0.16), (0.24, 0.18), (-0.24, 0.18)])
], segs=28)
  | add(revolve([(0.24, 0), (0.26, 0.08), (0.20, 0.12), (0.14, 0.12), (0.01, 0.06)], segs=14) | move(0, 0, 1.44))
  | mat("armor_primary", color=(0.14, 0.64, 0.42), metallic=0.38, roughness=0.36)

# Gilded Belt, Embossed Winged Chest Crest & Mantle Clasps
chest_trim = box(0.56, 0.42, 0.11, at=(0, 0.01, 0.86))
  | bevel(all, 0.03, segs=1)
  | add(box(0.18, 0.10, 0.16, at=(0, 0.22, 0.86)) | bevel(all, 0.025, segs=1))
  | add(extrude2d([(0, 0.14), (0.15, 0.04), (0.10, -0.14), (0, -0.20), (-0.10, -0.14), (-0.15, 0.04)], -0.04, 0.04) | rot(90, 0, 0) | move(0, 0.27, 1.22))
  | add(icosphere(0.085, subdiv=1, at=[(-0.26, -0.18, 1.42), (0.26, -0.18, 1.42)]))
  | mat("armor_trim", color=(0.98, 0.75, 0.20), metallic=0.78, roughness=0.22)

# Sculpted Medieval Armet Knight Helm: Domed Crown, Cheek Guards, Brow Ridge & Recessed Visor Slit
_helm_dome = revolve([(0.01, 0), (0.22, 0.04), (0.26, 0.16), (0.26, 0.34), (0.23, 0.45), (0.14, 0.51), (0.01, 0.53)], segs=16)
  | move(0, 0, 1.50)
_visor_cut = box(0.36, 0.20, 0.095, at=(0, 0.24, 1.78))
  | add(box(0.08, 0.20, 0.18, at=(0, 0.24, 1.68)))
head = _helm_dome
  | add(box(0.42, 0.20, 0.10, at=(0, 0.18, 1.85)) | bevel(all, 0.03, segs=1))
  | add(box(0.38, 0.22, 0.16, at=(0, 0.12, 1.62)) | bevel(all, 0.04, segs=1))
  | add(cyl(0.05, 0.54, segs=8, axis=x, at=(0, 0.02, 1.76)))
  | cut(_visor_cut)
  | mat("armor_helm", color=(0.16, 0.68, 0.46), metallic=0.44, roughness=0.32)

# Glowing Recessed Visor Eyes + Gold Noseguard Bridge
visor = box(0.28, 0.06, 0.065, at=(0, 0.22, 1.78))
  | mat("visor_glow", color=(1.0, 0.94, 0.56), emissive=(0.98, 0.88, 0.34), emissive_strength=1.55)

# LEFT ARM: Layered Flanged Shoulder Pauldron + Bicep (upper_arm_L) & Gauntlet Forearm (forearm_L)
upper_arm_L = revolve([(0.24, 0), (0.26, 0.10), (0.21, 0.22), (0.08, 0.28), (0.01, 0.29)], segs=12)
  | rot(0, -24, 0)
  | move(-0.52, 0, 1.24)
  | add(revolve([(0.16, 0), (0.14, 0.18), (0.12, 0.34), (0.01, 0.36)], segs=10) | move(-0.52, 0, 1.00))
  | mat("armor_arm_L", color=(0.16, 0.66, 0.44), metallic=0.42, roughness=0.34)

forearm_L = revolve([(0.13, 0), (0.14, 0.16), (0.11, 0.32), (0.01, 0.34)], segs=10)
  | rot(72, 0, 10)
  | move(-0.52, 0.04, 1.00)
  | add(icosphere(0.11, subdiv=1, at=(-0.56, 0.32, 0.90)))
  | mat("armor_boots_faL", color=(0.24, 0.29, 0.36), metallic=0.55, roughness=0.38)

# Ornate Multi-Layered Heraldic Kite Shield (Held cleanly on Left Forearm Guard!)
_sh_body = extrude2d([(-0.30, 0.38), (0.30, 0.38), (0.33, -0.04), (0, -0.46), (-0.33, -0.04)], -0.045, 0.045)
_sh_face = extrude2d([(-0.22, 0.30), (0.22, 0.30), (0.24, -0.02), (0, -0.35), (-0.24, -0.02)], -0.06, 0.06)
shield_L = _sh_body
  | add(box(0.10, 0.46, 0.13, at=(0, 0.02, 0.0)))
  | add(box(0.36, 0.10, 0.13, at=(0, 0.12, 0.0)))
  | add(icosphere(0.10, subdiv=1, at=(0, 0.12, 0.05)))
  | rot(90, 0, 74)
  | move(-0.72, 0.32, 0.94)
  | mat("shield_trim", color=(0.98, 0.75, 0.20), metallic=0.72, roughness=0.24)

# RIGHT ARM: Layered Flanged Shoulder Pauldron + Bicep (upper_arm_R) & Forearm Gauntlet (forearm_R)
upper_arm_R = revolve([(0.24, 0), (0.26, 0.10), (0.21, 0.22), (0.08, 0.28), (0.01, 0.29)], segs=12)
  | rot(0, 24, 0)
  | move(0.52, 0, 1.24)
  | add(revolve([(0.16, 0), (0.14, 0.18), (0.12, 0.34), (0.01, 0.36)], segs=10) | move(0.52, 0, 1.00))
  | mat("armor_arm_R", color=(0.16, 0.66, 0.44), metallic=0.42, roughness=0.34)

forearm_R = revolve([(0.13, 0), (0.14, 0.16), (0.11, 0.32), (0.01, 0.34)], segs=10)
  | rot(70, 0, -8)
  | move(0.52, 0.04, 1.00)
  | add(icosphere(0.11, subdiv=1, at=(0.56, 0.32, 0.90)))
  | mat("armor_boots_faR", color=(0.24, 0.29, 0.36), metallic=0.55, roughness=0.38)

# Heroic Angled Diamond-Blade Broadsword (Pommel + Grip + Swept Wing Crossguard + Tapered Blade!)
_sw_blade = loft([
  (0.0,  [(-0.075, 0), (0, -0.032), (0.075, 0), (0, 0.032)]),
  (0.76, [(-0.062, 0), (0, -0.026), (0.062, 0), (0, 0.026)]),
  (0.98, [(-0.008, 0), (0, -0.006), (0.008, 0), (0, 0.006)])
], segs=8)
_sw_hilt = cyl(0.042, 0.26, segs=8, z0=-0.26)
  | add(icosphere(0.078, subdiv=1, at=(0, 0, -0.30)))
  | add(box(0.36, 0.09, 0.08, at=(0, 0, 0.01)) | bevel(all, 0.025, segs=1))
weapon_R = _sw_blade
  | add(_sw_hilt)
  | rot(-38, 0, -8)
  | move(0.58, 0.36, 0.96)
  | mat("weapon_steel", color=(0.92, 0.96, 1.0), metallic=0.88, roughness=0.16)

# LEFT & RIGHT ARTICULATED LEGS: Thigh + Sculpted Knee Poleyn -> Fluted Greave + Flared Sabaton Boot!
thigh_L = revolve([(0.145, 0), (0.16, 0.16), (0.155, 0.34), (0.01, 0.36)], segs=10)
  | move(-0.18, 0, 0.42)
  | add(icosphere(0.125, subdiv=1, at=(-0.18, 0.11, 0.44)) | scale(1.0, 0.72, 1.15))
  | mat("armor_boots_thL", color=(0.24, 0.29, 0.36), metallic=0.52, roughness=0.42)

shin_L = revolve([(0.115, 0), (0.135, 0.18), (0.13, 0.38), (0.01, 0.40)], segs=10)
  | move(-0.18, 0, 0.06)
  | add(box(0.22, 0.36, 0.16, at=(-0.18, 0.07, 0.08)) | bevel(all, 0.04, segs=1))
  | mat("armor_boots_shL", color=(0.18, 0.22, 0.28), metallic=0.58, roughness=0.38)

thigh_R = revolve([(0.145, 0), (0.16, 0.16), (0.155, 0.34), (0.01, 0.36)], segs=10)
  | move(0.18, 0, 0.42)
  | add(icosphere(0.125, subdiv=1, at=(0.18, 0.11, 0.44)) | scale(1.0, 0.72, 1.15))
  | mat("armor_boots_thR", color=(0.24, 0.29, 0.36), metallic=0.52, roughness=0.42)

shin_R = revolve([(0.115, 0), (0.135, 0.18), (0.13, 0.38), (0.01, 0.40)], segs=10)
  | move(0.18, 0, 0.06)
  | add(box(0.22, 0.36, 0.16, at=(0.18, 0.07, 0.08)) | bevel(all, 0.04, segs=1))
  | mat("armor_boots_shR", color=(0.18, 0.22, 0.28), metallic=0.58, roughness=0.38)

# Flowing Rippled Heroic Mantle Cape
cape = sheet([
  [(-0.28, -0.22, 1.40), (-0.10, -0.24, 1.41), (0.10, -0.24, 1.41), (0.28, -0.22, 1.40)],
  [(-0.36, -0.32, 0.90), (-0.12, -0.37, 0.90), (0.12, -0.37, 0.90), (0.36, -0.32, 0.90)],
  [(-0.46, -0.44, 0.38), (-0.14, -0.49, 0.34), (0.14, -0.49, 0.34), (0.46, -0.44, 0.38)]
], t=0.055)
  | mat("cape_fabric", color=(0.86, 0.22, 0.18), roughness=0.80)
`,

  // 2) SCULPTED GOBLIN SCOUT RAIDER (Articulated limbs + fierce ears/eyes + angled scimitar!)
  enemy_goblin_mesh: `
smooth(36)
torso = loft([
  (0.50, [(-0.22, -0.15), (0.22, -0.15), (0.22, 0.16), (-0.22, 0.16)]),
  (0.84, [(-0.28, -0.19), (0.28, -0.19), (0.28, 0.21), (-0.28, 0.21)]),
  (1.06, [(-0.22, -0.15), (0.22, -0.15), (0.22, 0.16), (-0.22, 0.16)])
], segs=18)
  | add(box(0.52, 0.40, 0.10, at=(0, 0, 0.56)) | bevel(all, 0.025, segs=1))
  | mat("gob_tunic", color=(0.48, 0.28, 0.14), roughness=0.82)

head = icosphere(0.32, subdiv=2, at=(0, 0.06, 1.32))
  | scale(1.05, 0.96, 0.92)
  | add(cone(0.11, 0.02, 0.52, segs=6) | rot(0, -76, 0) | move(-0.44, 0.04, 1.36))
  | add(cone(0.11, 0.02, 0.52, segs=6) | rot(0, 76, 0) | move(0.44, 0.04, 1.36))
  | add(cone(0.09, 0.02, 0.28, segs=6) | rot(-82, 0, 0) | move(0, 0.36, 1.29))
  | mat("gob_skin", color=(0.40, 0.72, 0.16), roughness=0.58)

eyes = icosphere(0.07, subdiv=1, at=[(-0.12, 0.32, 1.38), (0.12, 0.32, 1.38)])
  | mat("gob_eyes_glow", color=(1.0, 0.90, 0.20), emissive=(1.0, 0.80, 0.12), emissive_strength=1.5)

helm_cap = cone(0.30, 0.08, 0.24, segs=8, z0=1.48) | move(0, 0.04, 0)
  | mat("gob_iron", color=(0.30, 0.34, 0.40), metallic=0.68, roughness=0.40)

arm_L = revolve([(0.11, 0), (0.10, 0.38), (0.01, 0.40)], segs=8) | move(-0.36, 0, 0.64)
  | add(cyl(0.28, 0.07, segs=10, axis=x, at=(-0.48, 0.16, 0.74)))
  | mat("gob_shield", color=(0.56, 0.36, 0.18), roughness=0.78)

arm_R = revolve([(0.11, 0), (0.10, 0.38), (0.01, 0.40)], segs=8) | move(0.36, 0, 0.64)
  | add(extrude2d([(-0.04, 0), (0.06, 0.02), (0.14, 0.58), (0.02, 0.84), (-0.06, 0.44)], -0.03, 0.03) | rot(-36, 0, -10) | move(0.42, 0.24, 0.72))
  | mat("gob_blade", color=(0.82, 0.86, 0.90), metallic=0.78, roughness=0.24)

leg_L = revolve([(0.10, 0), (0.11, 0.46), (0.01, 0.48)], segs=8) | move(-0.15, 0, 0.04)
  | add(box(0.16, 0.26, 0.12, at=(-0.15, 0.05, 0.06)) | bevel(all, 0.03, segs=1))
  | mat("gob_leg_L", color=(0.34, 0.60, 0.14), roughness=0.68)

leg_R = revolve([(0.10, 0), (0.11, 0.46), (0.01, 0.48)], segs=8) | move(0.15, 0, 0.04)
  | add(box(0.16, 0.26, 0.12, at=(0.15, 0.05, 0.06)) | bevel(all, 0.03, segs=1))
  | mat("gob_leg_R", color=(0.34, 0.60, 0.14), roughness=0.68)
`,

  // 3) SCULPTED ORC WARBRUTE (Hulking Muscular Torso + Tusks + Spiked Pauldrons + Double Crescent Axe!)
  enemy_orc_mesh: `
smooth(38)
torso = loft([
  (0.72, [(-0.34, -0.22), (0.34, -0.22), (0.36, 0.24), (-0.36, 0.24)]),
  (1.18, [(-0.56, -0.32), (0.56, -0.32), (0.58, 0.36), (-0.58, 0.36)]),
  (1.56, [(-0.48, -0.28), (0.48, -0.28), (0.46, 0.30), (-0.46, 0.30)])
], segs=24)
  | add(box(0.84, 0.56, 0.16, at=(0, 0, 0.78)) | bevel(all, 0.04, segs=1))
  | mat("orc_body", color=(0.28, 0.50, 0.15), roughness=0.66)

head = box(0.48, 0.48, 0.48, at=(0, 0.10, 1.80))
  | bevel(all, 0.11, segs=2)
  | add(box(0.46, 0.20, 0.12, at=(0, 0.28, 1.92)) | bevel(all, 0.03, segs=1))
  | add(cone(0.065, 0.01, 0.26, segs=6, at=[(-0.15, 0.36, 1.66), (0.15, 0.36, 1.66)]))
  | mat("orc_head", color=(0.32, 0.56, 0.16), roughness=0.62)

orc_eyes = box(0.11, 0.06, 0.06, at=[(-0.12, 0.34, 1.86), (0.12, 0.34, 1.86)])
  | mat("orc_eyes_glow", color=(1.0, 0.28, 0.14), emissive=(1.0, 0.22, 0.08), emissive_strength=1.6)

upper_arm_L = revolve([(0.34, 0), (0.36, 0.16), (0.28, 0.32), (0.01, 0.38)], segs=12)
  | rot(0, -24, 0) | move(-0.68, 0, 1.24)
  | add(cone(0.09, 0.02, 0.36, segs=6, at=(-0.82, 0, 1.66)))
  | add(revolve([(0.19, 0), (0.18, 0.42), (0.01, 0.44)], segs=10) | move(-0.68, 0, 0.88))
  | mat("orc_armor_L", color=(0.58, 0.16, 0.14), metallic=0.40, roughness=0.52)

forearm_L = revolve([(0.17, 0), (0.18, 0.36), (0.01, 0.38)], segs=10)
  | rot(62, 0, 12) | move(-0.68, 0.04, 0.88)
  | mat("orc_bracer_L", color=(0.30, 0.22, 0.14), roughness=0.76)

upper_arm_R = revolve([(0.34, 0), (0.36, 0.16), (0.28, 0.32), (0.01, 0.38)], segs=12)
  | rot(0, 24, 0) | move(0.68, 0, 1.24)
  | add(cone(0.09, 0.02, 0.36, segs=6, at=(0.82, 0, 1.66)))
  | add(revolve([(0.19, 0), (0.18, 0.42), (0.01, 0.44)], segs=10) | move(0.68, 0, 0.88))
  | mat("orc_armor_R", color=(0.58, 0.16, 0.14), metallic=0.40, roughness=0.52)

forearm_R = revolve([(0.17, 0), (0.18, 0.36), (0.01, 0.38)], segs=10)
  | rot(62, 0, -10) | move(0.68, 0.04, 0.88)
  | mat("orc_bracer_R", color=(0.30, 0.22, 0.14), roughness=0.76)

weapon_R = cyl(0.055, 1.42, segs=8, z0=-0.25)
  | add(extrude2d([(-0.08, -0.26), (0.34, -0.36), (0.40, 0), (0.34, 0.36), (-0.08, 0.26)], -0.04, 0.04) | rot(90, 0, 90) | move(0, 0, 0.92))
  | add(extrude2d([(0.08, -0.26), (-0.34, -0.36), (-0.40, 0), (-0.34, 0.36), (0.08, 0.26)], -0.04, 0.04) | rot(90, 0, 90) | move(0, 0, 0.92))
  | rot(-38, 0, -6) | move(0.72, 0.36, 0.86)
  | mat("orc_axe", color=(0.76, 0.80, 0.86), metallic=0.80, roughness=0.28)

leg_L = revolve([(0.20, 0), (0.22, 0.36), (0.20, 0.72), (0.01, 0.74)], segs=10) | move(-0.25, 0, 0.04)
  | add(box(0.30, 0.42, 0.20, at=(-0.25, 0.08, 0.10)) | bevel(all, 0.05, segs=1))
  | mat("orc_leg_L", color=(0.32, 0.22, 0.14), roughness=0.82)

leg_R = revolve([(0.20, 0), (0.22, 0.36), (0.20, 0.72), (0.01, 0.74)], segs=10) | move(0.25, 0, 0.04)
  | add(box(0.30, 0.42, 0.20, at=(0.25, 0.08, 0.10)) | bevel(all, 0.05, segs=1))
  | mat("orc_leg_R", color=(0.32, 0.22, 0.14), roughness=0.82)
`,

  // 4) SCULPTED DREAD IRON KNIGHT (Gothic Plate + Swept Tapered Horns + Glowing Eyes + Separate Shield & Halberd!)
  enemy_knight_mesh: `
smooth(38)
_hprof = [(0.075 * cos(k * pi / 4), 0.075 * sin(k * pi / 4)) for k in range(8)]
torso = loft([
  (0.76, [(-0.28, -0.18), (0.28, -0.18), (0.28, 0.20), (-0.28, 0.20)]),
  (1.16, [(-0.38, -0.22), (0.38, -0.22), (0.40, 0.26), (-0.40, 0.26)]),
  (1.44, [(-0.44, -0.24), (0.44, -0.24), (0.42, 0.26), (-0.42, 0.26)])
], segs=22)
  | add(box(0.58, 0.44, 0.12, at=(0, 0, 0.80)) | bevel(all, 0.03, segs=1))
  | mat("dk_plate", color=(0.22, 0.27, 0.35), metallic=0.72, roughness=0.30)

_horn_R = sweep(_hprof, bezier([(0.22, 0, 1.84), (0.50, -0.02, 1.92), (0.48, 0.04, 2.24), (0.28, 0.12, 2.40)], segs=12), scale_end=0.10)
_horn_L = _horn_R | mirror(x)
head = revolve([(0.01, 0), (0.23, 0.05), (0.26, 0.22), (0.24, 0.44), (0.14, 0.54), (0.01, 0.56)], segs=14)
  | move(0, 0, 1.48)
  | add(_horn_R)
  | add(_horn_L)
  | mat("dk_helm", color=(0.16, 0.20, 0.27), metallic=0.80, roughness=0.26)

dk_eyes = box(0.28, 0.08, 0.07, at=(0, 0.24, 1.76))
  | mat("dk_eyes_glow", color=(1.0, 0.22, 0.16), emissive=(1.0, 0.16, 0.10), emissive_strength=1.8)

arm_L = revolve([(0.26, 0), (0.28, 0.14), (0.18, 0.28), (0.01, 0.32)], segs=10) | rot(0, -24, 0) | move(-0.54, 0, 1.24)
  | add(revolve([(0.14, 0), (0.13, 0.52), (0.01, 0.54)], segs=10) | move(-0.54, 0, 0.78))
  | mat("dk_arm_L", color=(0.20, 0.25, 0.33), metallic=0.74, roughness=0.30)

shield_L = extrude2d([(-0.30, 0.46), (0.30, 0.46), (0.30, -0.34), (0, -0.56), (-0.30, -0.34)], -0.05, 0.05)
  | add(icosphere(0.11, subdiv=1, at=(0, 0.05, 0.05)))
  | rot(90, 0, 82) | move(-0.74, 0.18, 0.96)
  | mat("dk_shield", color=(0.92, 0.68, 0.18), metallic=0.72, roughness=0.26)

arm_R = revolve([(0.26, 0), (0.28, 0.14), (0.18, 0.28), (0.01, 0.32)], segs=10) | rot(0, 24, 0) | move(0.54, 0, 1.24)
  | add(revolve([(0.14, 0), (0.13, 0.52), (0.01, 0.54)], segs=10) | move(0.54, 0, 0.78))
  | mat("dk_arm_R", color=(0.20, 0.25, 0.33), metallic=0.74, roughness=0.30)

weapon_R = cyl(0.048, 1.62, segs=8, z0=-0.30)
  | add(extrude2d([(0.04, -0.20), (0.42, -0.28), (0.46, 0.05), (0.34, 0.30), (0.04, 0.20)], -0.03, 0.03) | rot(90, 0, 90) | move(0, 0, 1.02))
  | rot(-32, 0, -6) | move(0.58, 0.22, 0.88)
  | mat("dk_halberd", color=(0.86, 0.90, 0.96), metallic=0.86, roughness=0.20)

leg_L = revolve([(0.15, 0), (0.17, 0.38), (0.16, 0.74), (0.01, 0.76)], segs=10) | move(-0.19, 0, 0.04)
  | add(box(0.24, 0.36, 0.16, at=(-0.19, 0.07, 0.08)) | bevel(all, 0.04, segs=1))
  | mat("dk_leg_L", color=(0.18, 0.22, 0.30), metallic=0.70, roughness=0.34)

leg_R = revolve([(0.15, 0), (0.17, 0.38), (0.16, 0.74), (0.01, 0.76)], segs=10) | move(0.19, 0, 0.04)
  | add(box(0.24, 0.36, 0.16, at=(0.19, 0.07, 0.08)) | bevel(all, 0.04, segs=1))
  | mat("dk_leg_R", color=(0.18, 0.22, 0.30), metallic=0.70, roughness=0.34)
`,

  // 5) MAJESTIC SCULPTED WINGED DRAGON WARLORD (Two-segment articulated wings, roaring jaw, golden belly plates & dual-segment barbed tail!)
  enemy_dragon_mesh: `
smooth(44)
# Muscular Lofted Dragon Torso + Golden Armored Belly Plates + Curved Dorsal Spine Ridge + Tucked Talons
torso = loft([
  (0.96, [(-0.36, -0.78), (0.36, -0.78), (0.54, 0.08), (0.44, 0.86), (-0.44, 0.86), (-0.54, 0.08)]),
  (1.36, [(-0.56, -0.94), (0.56, -0.94), (0.78, 0.12), (0.66, 1.02), (-0.66, 1.02), (-0.78, 0.12)]),
  (1.74, [(-0.48, -0.84), (0.48, -0.84), (0.64, 0.10), (0.54, 0.94), (-0.54, 0.94), (-0.64, 0.10)]),
  (1.98, [(-0.28, -0.62), (0.28, -0.62), (0.36, 0.08), (0.30, 0.74), (-0.30, 0.74), (-0.36, 0.08)])
], segs=28)
  | add(cone(0.14, 0.02, 0.46, segs=6, at=[(0, -0.64, 2.04), (0, -0.18, 2.14), (0, 0.28, 2.12), (0, 0.70, 2.04)]))
  | add(box(0.24, 0.42, 0.56, at=[(-0.52, -0.28, 0.92), (0.52, -0.28, 0.92)]) | bevel(all, 0.07, segs=1))
  | mat("drag_scales", color=(0.78, 0.14, 0.12), metallic=0.22, roughness=0.42)

belly = loft([
  (0.90, [(-0.30, -0.68), (0.30, -0.68), (0.36, 0.74), (-0.36, 0.74)]),
  (1.12, [(-0.42, -0.76), (0.42, -0.76), (0.48, 0.86), (-0.48, 0.86)])
], segs=16)
  | mat("drag_belly", color=(0.94, 0.72, 0.28), metallic=0.26, roughness=0.48)

# Arched S-Curved Dragon Neck + Dorsal Spines
neck = loft([
  (1.42, [(-0.34, 0.76), (0.34, 0.76), (0.34, 1.24), (-0.34, 1.24)]),
  (1.86, [(-0.30, 1.04), (0.30, 1.04), (0.30, 1.54), (-0.30, 1.54)]),
  (2.26, [(-0.28, 1.26), (0.28, 1.26), (0.28, 1.72), (-0.28, 1.72)])
], segs=22)
  | add(cone(0.11, 0.02, 0.34, segs=5, at=[(0, 1.04, 2.08), (0, 1.24, 2.38)]))
  | mat("drag_neck", color=(0.82, 0.16, 0.13), metallic=0.22, roughness=0.42)

# Fierce Sculpted Dragon Head, Brow Ridge, Snout & Razor-Tapered Swept Horns!
_dhprof = [(0.105 * cos(k * pi / 4), 0.105 * sin(k * pi / 4)) for k in range(8)]
_dhorn_R = sweep(_dhprof, bezier([(0.24, 1.48, 2.48), (0.50, 1.18, 2.66), (0.48, 0.86, 2.98), (0.34, 0.62, 3.16)], segs=12), scale_end=0.10)
_dhorn_L = _dhorn_R | mirror(x)
head = loft([
  (2.14, [(-0.34, 1.38), (0.34, 1.38), (0.30, 2.28), (-0.30, 2.28)]),
  (2.44, [(-0.38, 1.34), (0.38, 1.34), (0.26, 2.48), (-0.26, 2.48)]),
  (2.60, [(-0.26, 1.42), (0.26, 1.42), (0.18, 2.38), (-0.18, 2.38)])
], segs=20)
  | add(_dhorn_R)
  | add(_dhorn_L)
  | mat("drag_head", color=(0.88, 0.18, 0.14), metallic=0.24, roughness=0.38)

drag_eyes = icosphere(0.095, subdiv=1, at=[(-0.32, 1.94, 2.44), (0.32, 1.94, 2.44)])
  | mat("drag_eyes_glow", color=(1.0, 0.90, 0.26), emissive=(1.0, 0.78, 0.12), emissive_strength=2.2)

# Articulated Roaring Lower Jaw!
jaw = box(0.46, 0.86, 0.20, at=(0, 1.98, 2.04))
  | bevel(all, 0.05, segs=1)
  | mat("drag_jaw", color=(0.76, 0.15, 0.12), roughness=0.44)

# TWO-SEGMENT ARTICULATED BAT-WINGS (Inner Arm + Outer Fingered Membrane for authentic wing camber!)
_w_in = extrude2d([(0.0, 0.44), (1.35, 0.66), (1.35, -0.52), (0.72, -0.82), (0.0, -0.52)], -0.045, 0.045)
  | add(box(1.38, 0.16, 0.16, at=(0.68, 0.50, 0.02)) | bevel(all, 0.04, segs=1))
  | add(cone(0.11, 0.02, 0.34, segs=5) | rot(-52, 0, 0) | move(1.32, 0.70, 0.08))

_w_out = extrude2d([(0.0, 0.66), (1.42, 0.14), (1.16, -0.96), (0.58, -0.56), (0.0, -0.52)], -0.04, 0.04)
  | add(box(1.42, 0.12, 0.12, at=(0.70, 0.38, 0.02)) | rot(0, 0, -18))

wing_R_in = _w_in | move(0.56, 0.16, 1.76)
  | mat("drag_wing_Rin", color=(0.95, 0.42, 0.14), roughness=0.48)
wing_R_out = _w_out | move(1.90, 0.16, 1.76)
  | mat("drag_wing_Rout", color=(0.98, 0.52, 0.18), roughness=0.46)

wing_L_in = _w_in | mirror(x) | move(-0.56, 0.16, 1.76)
  | mat("drag_wing_Lin", color=(0.95, 0.42, 0.14), roughness=0.48)
wing_L_out = _w_out | mirror(x) | move(-1.90, 0.16, 1.76)
  | mat("drag_wing_Lout", color=(0.98, 0.52, 0.18), roughness=0.46)

# TWO-SEGMENT WHIPPING BARBED TAIL!
tail_base = cone(0.42, 0.20, 1.25, segs=10) | rot(86, 0, 0) | move(0, -1.40, 1.44)
  | mat("drag_tail_1", color=(0.74, 0.13, 0.11), roughness=0.46)
tail_tip = cone(0.20, 0.05, 1.15, segs=8) | rot(88, 0, 0) | move(0, -2.54, 1.38)
  | add(extrude2d([(-0.36, 0), (0, -0.64), (0.36, 0), (0, 0.20)], -0.05, 0.05) | move(0, -3.14, 1.34))
  | mat("drag_tail_2", color=(0.94, 0.72, 0.24), metallic=0.45, roughness=0.35)
`,

  // 6) TOWERING ANCIENT RELIC COLOSSUS BOSS (14 articulated sculpted TITAN segments!)
  boss_colossus_mesh: `
smooth(42)
# Sculpted Titan Pelvis + Hanging Armored Tassets + Central Loin-Plate
pelvis = loft([
  (1.16, [(-0.52, -0.34), (0.52, -0.34), (0.56, 0.36), (-0.56, 0.36)]),
  (1.48, [(-0.56, -0.36), (0.56, -0.36), (0.60, 0.38), (-0.60, 0.38)])
], segs=22)
  | add(box(0.52, 0.16, 0.62, at=(0, 0.40, 1.12)) | bevel(all, 0.05, segs=1))
  | add(box(0.56, 0.16, 0.56, at=(0, -0.40, 1.12)) | bevel(all, 0.05, segs=1))
  | add(box(0.20, 0.58, 0.58, at=[(-0.62, 0, 1.14), (0.62, 0, 1.14)]) | bevel(all, 0.05, segs=1))
  | mat("armor_boots_pelvis", color=(0.24, 0.28, 0.35), metallic=0.58, roughness=0.38)

# Massive Fluted V-Tapered Titan Breastplate + Gorget Ridge
torso = loft([
  (1.44, [(-0.52, -0.36), (0.52, -0.36), (0.56, 0.38), (-0.56, 0.38)]),
  (1.94, [(-0.78, -0.46), (0.78, -0.46), (0.86, 0.08), (0.72, 0.54), (0, 0.62), (-0.72, 0.54), (-0.86, 0.08)]),
  (2.50, [(-0.92, -0.48), (0.92, -0.48), (0.98, 0.06), (0.82, 0.56), (0, 0.64), (-0.82, 0.56), (-0.98, 0.06)]),
  (2.74, [(-0.62, -0.38), (0.62, -0.38), (0.62, 0.40), (-0.62, 0.40)])
], segs=28)
  | add(revolve([(0.54, 0), (0.58, 0.16), (0.44, 0.24), (0.01, 0.18)], segs=14) | move(0, 0, 2.66))
  | mat("armor_primary", color=(0.82, 0.30, 0.20), metallic=0.48, roughness=0.34)

# Ornate Toothed Brass Furnace Bezel + Radiant Solar Relic Core!
chest_bezel = gear(12, module=0.072, h=0.14, bore=0.28)
  | rot(90, 0, 0) | move(0, 0.58, 2.14)
  | add(box(1.16, 0.86, 0.20, at=(0, 0, 1.46)) | bevel(all, 0.05, segs=1))
  | mat("armor_trim_chest", color=(0.98, 0.76, 0.22), metallic=0.80, roughness=0.22)

chest_core = icosphere(0.32, subdiv=2, at=(0, 0.60, 2.14))
  | mat("boss_core_glow", color=(1.0, 0.90, 0.38), emissive=(1.0, 0.74, 0.16), emissive_strength=2.3)

# Crowned Horned Imperial War-Helm (Domed Crown, Jaw Grille, 6 Crown Spikes & Razor-Tapered Swept Horns!)
_bhprof = [(0.14 * cos(k * pi / 4), 0.14 * sin(k * pi / 4)) for k in range(8)]
_bhorn_R = sweep(_bhprof, bezier([(0.40, 0.04, 3.32), (0.90, -0.02, 3.44), (0.94, 0.08, 4.02), (0.62, 0.24, 4.34)], segs=12), scale_end=0.10)
_bhorn_L = _bhorn_R | mirror(x)
_bhelm = revolve([(0.01, 0), (0.38, 0.08), (0.46, 0.28), (0.46, 0.64), (0.38, 0.82), (0.20, 0.92), (0.01, 0.96)], segs=16)
  | move(0, 0.04, 2.74)
_bvisor_cut = box(0.62, 0.32, 0.18, at=(0, 0.46, 3.24))
head = _bhelm
  | add(box(0.72, 0.34, 0.20, at=(0, 0.28, 3.40)) | bevel(all, 0.05, segs=1))
  | add(box(0.62, 0.38, 0.28, at=(0, 0.20, 2.94)) | bevel(all, 0.06, segs=1))
  | add([cone(0.11, 0.02, 0.38, segs=5, at=(0.36 * cos(i * pi / 3), 0.04 + 0.36 * sin(i * pi / 3), 3.74)) for i in range(6)])
  | add(_bhorn_R)
  | add(_bhorn_L)
  | cut(_bvisor_cut)
  | mat("armor_trim", color=(0.98, 0.76, 0.20), metallic=0.76, roughness=0.24)

boss_eyes = box(0.52, 0.12, 0.12, at=(0, 0.38, 3.24))
  | mat("visor_glow", color=(1.0, 0.94, 0.44), emissive=(1.0, 0.80, 0.18), emissive_strength=2.3)

# LEFT TITAN ARM: Layered Spiked Pauldron + Bicep -> Heavy Armored Gauntlet & Arm-Buckler!
upper_arm_L = revolve([(0.54, 0), (0.58, 0.22), (0.46, 0.46), (0.18, 0.62), (0.01, 0.66)], segs=14)
  | rot(0, -24, 0) | move(-1.18, 0, 2.22)
  | add(cone(0.14, 0.02, 0.54, segs=6, at=(-1.42, 0, 2.86)))
  | add(revolve([(0.30, 0), (0.28, 0.66), (0.01, 0.68)], segs=12) | move(-1.16, 0, 1.66))
  | mat("armor_primary_L", color=(0.76, 0.26, 0.18), metallic=0.50, roughness=0.34)

forearm_L = revolve([(0.26, 0), (0.30, 0.32), (0.24, 0.66), (0.01, 0.68)], segs=12)
  | rot(56, 0, 12) | move(-1.16, 0.08, 1.68)
  | add(box(0.46, 0.52, 0.42, at=(-1.24, 0.56, 1.38)) | bevel(all, 0.08, segs=1))
  | mat("armor_boots_faL", color=(0.24, 0.29, 0.36), metallic=0.60, roughness=0.34)

# RIGHT TITAN ARM: Layered Spiked Pauldron + Bicep -> Gauntlet + Colossal Angled Runed Relic Greatsword!
upper_arm_R = revolve([(0.54, 0), (0.58, 0.22), (0.46, 0.46), (0.18, 0.62), (0.01, 0.66)], segs=14)
  | rot(0, 24, 0) | move(1.18, 0, 2.22)
  | add(cone(0.14, 0.02, 0.54, segs=6, at=(1.42, 0, 2.86)))
  | add(revolve([(0.30, 0), (0.28, 0.66), (0.01, 0.68)], segs=12) | move(1.16, 0, 1.66))
  | mat("armor_primary_R", color=(0.76, 0.26, 0.18), metallic=0.50, roughness=0.34)

forearm_R = revolve([(0.26, 0), (0.30, 0.32), (0.24, 0.66), (0.01, 0.68)], segs=12)
  | rot(56, 0, -10) | move(1.16, 0.08, 1.68)
  | add(box(0.46, 0.52, 0.42, at=(1.24, 0.56, 1.38)) | bevel(all, 0.08, segs=1))
  | mat("armor_boots_faR", color=(0.24, 0.29, 0.36), metallic=0.60, roughness=0.34)

# Colossal Diamond-Tapered Runed Relic Greatsword (Held heroically angled up-forward!)
_gs_blade = loft([
  (0.0,  [(-0.22, 0), (0, -0.09), (0.22, 0), (0, 0.09)]),
  (1.75, [(-0.18, 0), (0, -0.07), (0.18, 0), (0, 0.07)]),
  (2.35, [(-0.02, 0), (0, -0.015), (0.02, 0), (0, 0.015)])
], segs=8)
_gs_hilt = cyl(0.11, 0.56, segs=10, z0=-0.56)
  | add(icosphere(0.18, subdiv=1, at=(0, 0, -0.62)))
  | add(box(0.96, 0.22, 0.22, at=(0, 0, 0.04)) | bevel(all, 0.06, segs=1))
weapon_R = _gs_blade
  | add(_gs_hilt)
  | rot(-36, 0, -8)
  | move(1.28, 0.64, 1.48)
  | mat("weapon_steel", color=(0.98, 0.80, 0.26), metallic=0.86, roughness=0.18)

# ARTICULATED TITAN LEGS: Fluted Cuisses + Spiked Knee Poleyns -> Heavy Greaves & War Sabatons!
thigh_L = revolve([(0.30, 0), (0.33, 0.32), (0.32, 0.64), (0.01, 0.66)], segs=12) | move(-0.40, 0, 0.72)
  | add(cone(0.22, 0.04, 0.32, segs=6) | rot(-82, 0, 0) | move(-0.40, 0.34, 0.78))
  | mat("armor_boots_thL", color=(0.24, 0.29, 0.36), metallic=0.60, roughness=0.38)

shin_L = revolve([(0.24, 0), (0.29, 0.36), (0.27, 0.68), (0.01, 0.72)], segs=12) | move(-0.40, 0, 0.08)
  | add(box(0.46, 0.72, 0.32, at=(-0.40, 0.14, 0.16)) | bevel(all, 0.08, segs=1))
  | mat("armor_boots_shL", color=(0.18, 0.22, 0.28), metallic=0.64, roughness=0.34)

thigh_R = revolve([(0.30, 0), (0.33, 0.32), (0.32, 0.64), (0.01, 0.66)], segs=12) | move(0.40, 0, 0.72)
  | add(cone(0.22, 0.04, 0.32, segs=6) | rot(-82, 0, 0) | move(0.40, 0.34, 0.78))
  | mat("armor_boots_thR", color=(0.24, 0.29, 0.36), metallic=0.60, roughness=0.38)

shin_R = revolve([(0.24, 0), (0.29, 0.36), (0.27, 0.68), (0.01, 0.72)], segs=12) | move(0.40, 0, 0.08)
  | add(box(0.46, 0.72, 0.32, at=(0.40, 0.14, 0.16)) | bevel(all, 0.08, segs=1))
  | mat("armor_boots_shR", color=(0.18, 0.22, 0.28), metallic=0.64, roughness=0.34)

# Grand Sweeping Rippled Imperial Boss Mantle Cape
cape = sheet([
  [(-0.62, -0.46, 2.54), (-0.20, -0.50, 2.56), (0.20, -0.50, 2.56), (0.62, -0.46, 2.54)],
  [(-0.84, -0.68, 1.56), (-0.28, -0.78, 1.56), (0.28, -0.78, 1.56), (0.84, -0.68, 1.56)],
  [(-1.08, -0.94, 0.56), (-0.34, -1.04, 0.48), (0.34, -1.04, 0.48), (1.08, -0.94, 0.56)]
], t=0.09)
  | mat("cape_fabric", color=(0.58, 0.12, 0.10), roughness=0.80)
`,
};

// ============================================================================
// PART C: MULTI-JOINT ARTICULATED BONEDRY RIGS & EXPRESSIVE CLIPS!
// (Full spine, elbows, knees, roaring jaw, 2-segment dragon wing camber & tail wave!)
// ============================================================================
const BONEDRY_RIG_SCRIPTS = {
  hero_knight: {
    inMesh: 'hero_knight_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="pelvis", name="studyfort_hero", density=900)
  | joint("j_spine",   parent="pelvis",      child="torso",       type="hinge", anchor=(0.0, 0.0, 0.88), axis=(1, 0, 0))
  | joint("j_trim",    parent="torso",       child="chest_trim",  type="fixed")
  | joint("j_head",    parent="torso",       child="head",        type="hinge", anchor=(0.0, 0.0, 1.52), axis=(1, 0, 0))
  | joint("j_visor",   parent="head",        child="visor",       type="fixed")
  | joint("j_shldr_L", parent="torso",       child="upper_arm_L", type="hinge", anchor=(-0.50, 0.0, 1.34), axis=(1, 0, 0))
  | joint("j_elbow_L", parent="upper_arm_L", child="forearm_L",   type="hinge", anchor=(-0.52, 0.02, 1.00), axis=(1, 0, 0))
  | joint("j_shield",  parent="forearm_L",   child="shield_L",    type="fixed")
  | joint("j_shldr_R", parent="torso",       child="upper_arm_R", type="hinge", anchor=(0.50, 0.0, 1.34), axis=(1, 0, 0))
  | joint("j_elbow_R", parent="upper_arm_R", child="forearm_R",   type="hinge", anchor=(0.52, 0.02, 1.00), axis=(1, 0, 0))
  | joint("j_weapon",  parent="forearm_R",   child="weapon_R",    type="fixed")
  | joint("j_hip_L",   parent="pelvis",      child="thigh_L",     type="hinge", anchor=(-0.18, 0.0, 0.76), axis=(1, 0, 0))
  | joint("j_knee_L",  parent="thigh_L",     child="shin_L",      type="hinge", anchor=(-0.18, 0.0, 0.44), axis=(1, 0, 0))
  | joint("j_hip_R",   parent="pelvis",      child="thigh_R",     type="hinge", anchor=(0.18, 0.0, 0.76), axis=(1, 0, 0))
  | joint("j_knee_R",  parent="thigh_R",     child="shin_R",      type="hinge", anchor=(0.18, 0.0, 0.44), axis=(1, 0, 0))
  | joint("j_cape",    parent="torso",       child="cape",        type="hinge", anchor=(0.0, -0.23, 1.40), axis=(1, 0, 0))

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
  | joint("j_head",      parent="neck",      child="head",       type="hinge", anchor=(0.0, 1.44, 2.26), axis=(1, 0, 0))
  | joint("j_eyes",      parent="head",      child="drag_eyes",  type="fixed")
  | joint("j_jaw",       parent="head",      child="jaw",        type="hinge", anchor=(0.0, 1.66, 2.12), axis=(1, 0, 0))
  | joint("j_wing_Lin",  parent="torso",     child="wing_L_in",  type="hinge", anchor=(-0.56, 0.16, 1.76), axis=(0, 1, 0))
  | joint("j_wing_Lout", parent="wing_L_in", child="wing_L_out", type="hinge", anchor=(-1.90, 0.16, 1.76), axis=(0, 1, 0))
  | joint("j_wing_Rin",  parent="torso",     child="wing_R_in",  type="hinge", anchor=(0.56, 0.16, 1.76), axis=(0, 1, 0))
  | joint("j_wing_Rout", parent="wing_R_in", child="wing_R_out", type="hinge", anchor=(1.90, 0.16, 1.76), axis=(0, 1, 0))
  | joint("j_tail_1",    parent="torso",     child="tail_base",  type="hinge", anchor=(0.0, -0.86, 1.44), axis=(0, 0, 1))
  | joint("j_tail_2",    parent="tail_base", child="tail_tip",   type="hinge", anchor=(0.0, -2.00, 1.40), axis=(0, 0, 1))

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
  | rig_from_parts(root="pelvis", name="relic_colossus", density=1600)
  | joint("j_spine",   parent="pelvis",      child="torso",       type="hinge", anchor=(0.0, 0.0, 1.46), axis=(1, 0, 0))
  | joint("j_bezel",   parent="torso",       child="chest_bezel", type="fixed")
  | joint("j_core",    parent="torso",       child="chest_core",  type="fixed")
  | joint("j_head",    parent="torso",       child="head",        type="hinge", anchor=(0.0, 0.0, 2.74), axis=(1, 0, 0))
  | joint("j_eyes",    parent="head",        child="boss_eyes",   type="fixed")
  | joint("j_shldr_L", parent="torso",       child="upper_arm_L", type="hinge", anchor=(-1.12, 0.0, 2.34), axis=(1, 0, 0))
  | joint("j_elbow_L", parent="upper_arm_L", child="forearm_L",   type="hinge", anchor=(-1.16, 0.04, 1.68), axis=(1, 0, 0))
  | joint("j_shldr_R", parent="torso",       child="upper_arm_R", type="hinge", anchor=(1.12, 0.0, 2.34), axis=(1, 0, 0))
  | joint("j_elbow_R", parent="upper_arm_R", child="forearm_R",   type="hinge", anchor=(1.16, 0.04, 1.68), axis=(1, 0, 0))
  | joint("j_weapon",  parent="forearm_R",   child="weapon_R",    type="fixed")
  | joint("j_hip_L",   parent="pelvis",      child="thigh_L",     type="hinge", anchor=(-0.40, 0.0, 1.32), axis=(1, 0, 0))
  | joint("j_knee_L",  parent="thigh_L",     child="shin_L",      type="hinge", anchor=(-0.40, 0.0, 0.74), axis=(1, 0, 0))
  | joint("j_hip_R",   parent="pelvis",      child="thigh_R",     type="hinge", anchor=(0.40, 0.0, 1.32), axis=(1, 0, 0))
  | joint("j_knee_R",  parent="thigh_R",     child="shin_R",      type="hinge", anchor=(0.40, 0.0, 0.74), axis=(1, 0, 0))
  | joint("j_cape",    parent="torso",       child="cape",        type="hinge", anchor=(0.0, -0.48, 2.54), axis=(1, 0, 0))

idle = rig
  | animate(name="idle", duration=1.8, fps=24, loop=true)
  | actuate("j_spine",   from=-3,  to=4,  ease="smoothstep", cyclic=true)
  | actuate("j_head",    from=-5,  to=6,  ease="smoothstep", cyclic=true)
  | actuate("j_shldr_L", from=-8,  to=6,  ease="smoothstep", cyclic=true)
  | actuate("j_elbow_L", from=-10, to=-2, ease="smoothstep", cyclic=true)
  | actuate("j_shldr_R", from=6,   to=-10, ease="smoothstep", cyclic=true)
  | actuate("j_elbow_R", from=-14, to=-4, ease="smoothstep", cyclic=true)
  | actuate("j_cape",    from=4,   to=16, ease="smoothstep", cyclic=true)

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
  | actuate("j_cape",    from=12,  to=28, ease="smoothstep", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.72, fps=24, loop=false)
  | actuate("j_spine",   from=-14, to=24, ease="cubic", cyclic=false)
  | actuate("j_shldr_R", from=-124, to=56, ease="cubic", cyclic=false)
  | actuate("j_elbow_R", from=-48, to=16, ease="cubic", cyclic=false)
  | actuate("j_shldr_L", from=-14, to=-38, ease="smoothstep", cyclic=true)
  | actuate("j_cape",    from=10,  to=44, ease="cubic", cyclic=false)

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

console.log('=== PHASE 1: Sculpting 15 High-Craft Sculta Worlds, Towers & Props ===');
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
