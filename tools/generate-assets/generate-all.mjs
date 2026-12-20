#!/usr/bin/env node
/**
 * StudyFort 3D — High-Craft Sculta + BoneDry 3D Asset Pipeline
 *
 * 1) SCULTA (pure-Rust headless CAD/polyhedral engine):
 *    Crafts ALL stylized 3D worlds, architecture, towers, props, AND articulated
 *    multi-part character/monster/dragon/boss meshes with bevels, lofts, revolves,
 *    boolean cuts, smooth normals, and multi-material PBR finishes.
 *
 * 2) BONEDRY (pure-Rust headless rigging & kinematics engine):
 *    Imports our sculpted multi-part Sculta character/boss .glb meshes via `load()`,
 *    builds hierarchical articulated joint rigs (`rig_from_parts` + `joint`), and
 *    exports multi-clip animated .glb files (`pack_clips`) preserving 100% of Sculta's
 *    sculpted armor, weapons, and PBR materials!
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
// PART A: HIGH-CRAFT SCULTA ENVIRONMENT, TOWER, ARCHITECTURE & PROP MODELS
// ============================================================================
const SCULTA_STATIC_MODELS = {
  build_pedestal: `
smooth(35)
# Sculpted Octagonal Runic Stone Socket with Stepped Bevels & Golden Compass Ring
plinth_low = cyl(1.18, 0.16, segs=8, z0=0)
  | bevel(top_rim, 0.04, segs=1)
  | mat("ped_stone_dark", color=(0.56, 0.53, 0.47), roughness=0.88)

plinth_top = cyl(1.02, 0.14, segs=8, z0=0.14)
  | bevel(top_rim, 0.04, segs=1)
  | mat("ped_stone_light", color=(0.78, 0.74, 0.66), roughness=0.82)

gold_ring = pipe(0.84, 0.68, 0.07, segs=8, z0=0.25)
  | mat("ped_gold", color=(0.96, 0.73, 0.22), metallic=0.68, roughness=0.28)

studs = cyl(0.08, 0.09, segs=6, at=[(0.94, 0, 0.28), (-0.94, 0, 0.28), (0, 0.94, 0.28), (0, -0.94, 0.28)])
  | mat("ped_studs", color=(0.94, 0.70, 0.18), metallic=0.72, roughness=0.26)

inner_slate = cyl(0.66, 0.05, segs=8, z0=0.25)
  | mat("ped_slate", color=(0.24, 0.32, 0.40), roughness=0.65)
`,

  tower_archer: `
smooth(38)
# High-Craft Fantasy Archer Watchtower: Buttressed Octagonal Masonry, Arched Door,
# Timber Balcony Brackets, Crenellated Parapet, Steep Emerald Roof & Mounted Ballista
plinth = cyl(0.96, 0.28, segs=8, z0=0)
  | bevel(top_rim, 0.05, segs=1)
  | mat("arch_plinth", color=(0.58, 0.55, 0.49), roughness=0.88)

_door_cut = box(0.46, 0.55, 0.68, at=(0, -0.78, 0.60))
  | add(cyl(0.23, 0.55, segs=12, axis=y, at=(0, -0.78, 0.94)))

tower_shaft = cone(0.86, 0.72, 1.38, segs=8, z0=0.24)
  | cut(_door_cut)
  | mat("arch_stone", color=(0.82, 0.78, 0.70), roughness=0.82)

door_wood = box(0.42, 0.12, 0.82, at=(0, -0.72, 0.66))
  | mat("arch_door", color=(0.40, 0.23, 0.12), roughness=0.86)

buttresses = box(0.22, 0.28, 1.12, at=[(0.72, 0, 0.80), (-0.72, 0, 0.80), (0, 0.72, 0.80)])
  | bevel(top_rim, 0.06, segs=1)
  | mat("arch_buttress", color=(0.68, 0.64, 0.57), roughness=0.86)

balcony_deck = box(1.56, 1.56, 0.22, z0=1.58)
  | bevel(all, 0.04, segs=1)
  | mat("arch_wood", color=(0.58, 0.36, 0.18), roughness=0.8)

brackets = box(0.16, 0.34, 0.34, at=[(-0.56, -0.68, 1.44), (0.56, -0.68, 1.44), (-0.56, 0.68, 1.44), (0.56, 0.68, 1.44)])
  | mat("arch_wood_dark", color=(0.42, 0.25, 0.12), roughness=0.85)

posts = box(0.14, 0.14, 1.02, at=[(-0.62, -0.62, 2.28), (0.62, -0.62, 2.28), (-0.62, 0.62, 2.28), (0.62, 0.62, 2.28)])
  | mat("arch_posts", color=(0.46, 0.28, 0.14), roughness=0.82)

rails = box(1.38, 0.10, 0.22, at=[(0, -0.66, 1.94), (0, 0.66, 1.94)])
  | add(box(0.10, 1.38, 0.22, at=[(-0.66, 0, 1.94), (0.66, 0, 1.94)]))
  | mat("arch_rails", color=(0.64, 0.42, 0.22), roughness=0.8)

roof_base = cone(1.22, 0.62, 0.54, segs=4, z0=2.72)
  | rot(0, 0, 45)
  | mat("arch_emerald_low", color=(0.11, 0.62, 0.32), roughness=0.52)

roof_top = cone(0.68, 0.05, 0.72, segs=4, z0=3.20)
  | rot(0, 0, 45)
  | mat("arch_emerald_hi", color=(0.18, 0.78, 0.42), roughness=0.46)

finial = revolve([(0.01, 0), (0.14, 0.08), (0.07, 0.24), (0.12, 0.36), (0.01, 0.52)], segs=12)
  | move(0, 0, 3.88)
  | mat("arch_gold", color=(0.98, 0.75, 0.22), metallic=0.72, roughness=0.25)

ballista = box(1.12, 0.12, 0.10, at=(0, 0.42, 2.08))
  | add(box(0.16, 0.92, 0.12, at=(0, 0.18, 2.04)))
  | mat("arch_ballista", color=(0.90, 0.68, 0.24), metallic=0.52, roughness=0.32)
`,

  tower_ice: `
smooth(30)
# High-Craft Frost Obelisk: Hexagonal Glacier Sanctuary, Carved Pillars,
# Hovering Multi-Faceted Spire Crystal & Twin Tilted Orbiting Frost Rings
base = revolve([(0.96, 0), (0.94, 0.22), (0.82, 0.34), (0.70, 1.18), (0.78, 1.32), (0.58, 1.36), (0.01, 1.36)], segs=6)
  | mat("ice_slate", color=(0.28, 0.38, 0.50), roughness=0.68)

frost_cap = pipe(0.80, 0.52, 0.14, segs=6, z0=1.24)
  | mat("ice_snow", color=(0.88, 0.96, 1.0), roughness=0.35)

pillars = cyl(0.11, 1.08, segs=6, at=[(0.74, 0, 0.78), (-0.74, 0, 0.78), (0.37, 0.64, 0.78), (-0.37, 0.64, 0.78), (0.37, -0.64, 0.78), (-0.37, -0.64, 0.78)])
  | mat("ice_pillar", color=(0.56, 0.74, 0.88), metallic=0.2, roughness=0.4)

crystal = revolve([(0.02, 0), (0.48, 0.65), (0.34, 1.35), (0.02, 2.02)], segs=6)
  | move(0, 0, 1.54)
  | mat("ice_crystal", color=(0.24, 0.82, 1.0), metallic=0.12, roughness=0.14, emissive=(0.16, 0.68, 0.98), emissive_strength=1.55)

ring_a = torus(0.76, 0.065, segs=18, rings=8)
  | rot(22, 0, 0)
  | move(0, 0, 2.38)
  | mat("ice_ring_a", color=(0.86, 0.97, 1.0), metallic=0.35, roughness=0.2)

ring_b = torus(0.58, 0.055, segs=18, rings=8)
  | rot(-28, 18, 0)
  | move(0, 0, 2.74)
  | mat("ice_ring_b", color=(0.58, 0.88, 1.0), metallic=0.35, roughness=0.22)
`,

  tower_cannon: `
smooth(40)
# High-Craft Cannon Bastion: Fortified Masonry Drum, Crenellated Merlons,
# Riveted Iron Collar, Heavy Timber Carriage & Flared Bronze-Rimmed Mortar Barrel
drum = revolve([(0.96, 0), (0.94, 0.24), (0.86, 0.34), (0.84, 1.18), (0.94, 1.30), (0.94, 1.44), (0.01, 1.44)], segs=12)
  | mat("can_stone", color=(0.74, 0.70, 0.62), roughness=0.84)

iron_collar = pipe(0.90, 0.82, 0.16, segs=12, z0=0.66)
  | mat("can_iron", color=(0.22, 0.26, 0.32), metallic=0.80, roughness=0.34)

merlons = box(0.28, 0.20, 0.30, at=[(0, 0.82, 1.56), (0, -0.82, 1.56), (0.82, 0, 1.56), (-0.82, 0, 1.56), (0.58, 0.58, 1.56), (-0.58, 0.58, 1.56), (0.58, -0.58, 1.56), (-0.58, -0.58, 1.56)])
  | bevel(top_rim, 0.03, segs=1)
  | mat("can_merlon", color=(0.66, 0.62, 0.54), roughness=0.86)

carriage = box(0.76, 0.96, 0.34, z0=1.42)
  | bevel(all, 0.04, segs=1)
  | mat("can_wood", color=(0.50, 0.30, 0.15), roughness=0.8)

wheels = cyl(0.28, 0.12, segs=12, axis=x, at=[(-0.44, 0.12, 1.60), (0.44, 0.12, 1.60)])
  | mat("can_wheels", color=(0.34, 0.22, 0.12), roughness=0.82)

barrel = revolve([(0.01, 0), (0.36, 0.08), (0.38, 0.34), (0.30, 0.92), (0.33, 1.24), (0.36, 1.38), (0.24, 1.38), (0.22, 1.08), (0.01, 1.08)], segs=16)
  | rot(-70, 0, 0)
  | move(0, -0.10, 1.80)
  | mat("can_barrel", color=(0.18, 0.22, 0.28), metallic=0.86, roughness=0.28)

bronze_muzzle = torus(0.32, 0.065, segs=16, rings=8)
  | rot(-70, 0, 0)
  | move(0, 1.12, 2.24)
  | mat("can_crimson", color=(0.94, 0.36, 0.22), metallic=0.58, roughness=0.30)

cannonballs = icosphere(0.15, subdiv=1, at=[(-0.42, -0.45, 1.56), (-0.18, -0.52, 1.56), (-0.30, -0.48, 1.78)])
  | mat("can_balls", color=(0.14, 0.16, 0.20), metallic=0.75, roughness=0.32)
`,

  tower_lightning: `
smooth(38)
# High-Craft Storm Spire: Stepped Obsidian Citadel, Curved Brass Arc Pylons,
# Triple Copper Induction Coils & Radiant Plasma Core
base = revolve([(0.96, 0), (0.90, 0.28), (0.76, 0.42), (0.64, 1.28), (0.50, 1.44), (0.01, 1.44)], segs=8)
  | mat("storm_obsidian", color=(0.22, 0.27, 0.34), roughness=0.62)

brass_ribs = [
  arc_tube(center=(0.48, 0, 1.05), rx=0.34, rz=0.68, start=-75, end=75, r=0.075),
  arc_tube(center=(-0.48, 0, 1.05), rx=0.34, rz=0.68, start=105, end=255, r=0.075)
]
  | mat("storm_ribs", color=(0.86, 0.65, 0.22), metallic=0.82, roughness=0.28)

spire_core = revolve([(0.34, 0), (0.26, 0.85), (0.18, 1.75), (0.28, 1.92), (0.01, 1.92)], segs=12)
  | move(0, 0, 1.38)
  | mat("storm_copper", color=(0.78, 0.48, 0.20), metallic=0.78, roughness=0.3)

coils = torus(0.68, 0.085, segs=18, rings=8, at=(0, 0, 1.78))
  | add(torus(0.54, 0.075, segs=18, rings=8, at=(0, 0, 2.26)))
  | add(torus(0.40, 0.065, segs=18, rings=8, at=(0, 0, 2.70)))
  | mat("storm_gold", color=(0.98, 0.76, 0.20), metallic=0.85, roughness=0.24)

orb = icosphere(0.40, subdiv=2, at=(0, 0, 3.42))
  | mat("storm_orb", color=(1.0, 0.92, 0.42), emissive=(0.98, 0.80, 0.20), emissive_strength=2.1, roughness=0.14)
`,

  castle_keep: `
smooth(36)
# Grand StudyFort Citadel Stronghold: Crenellated Curtain Walls, Recessed Arched Gatehouse,
# 4 Flanking Corner Towers with Conical Terracotta Roofs, Central Keep Spire & Curved Royal Banner
plinth = box(3.5, 2.9, 0.34, z0=0)
  | bevel(top_rim, 0.06, segs=1)
  | mat("keep_plinth", color=(0.56, 0.53, 0.48), roughness=0.9)

_arch_cut = box(1.06, 0.9, 1.05, at=(0, -1.25, 0.86))
  | add(cyl(0.53, 0.9, segs=14, axis=y, at=(0, -1.25, 1.38)))

curtain = box(3.0, 2.4, 2.25, z0=0.30)
  | cut(_arch_cut)
  | mat("keep_stone", color=(0.86, 0.82, 0.75), roughness=0.82)

merlons = box(0.32, 0.24, 0.34, at=[(-1.05, -1.12, 2.70), (-0.35, -1.12, 2.70), (0.35, -1.12, 2.70), (1.05, -1.12, 2.70), (-1.05, 1.12, 2.70), (-0.35, 1.12, 2.70), (0.35, 1.12, 2.70), (1.05, 1.12, 2.70)])
  | mat("keep_merlon", color=(0.80, 0.76, 0.69), roughness=0.84)

gate_wood = box(0.98, 0.18, 1.48, at=(0, -1.06, 1.04))
  | mat("keep_gate", color=(0.42, 0.24, 0.13), roughness=0.88)

gate_trim = box(1.24, 0.26, 0.24, at=(0, -1.20, 1.92))
  | add(box(0.20, 0.24, 1.62, at=[(-0.56, -1.20, 1.11), (0.56, -1.20, 1.11)]))
  | mat("keep_trim", color=(0.64, 0.60, 0.53), roughness=0.85)

turrets = cyl(0.56, 3.25, segs=10, at=[(-1.46, -1.12, 1.92), (1.46, -1.12, 1.92), (-1.46, 1.12, 1.92), (1.46, 1.12, 1.92)])
  | mat("keep_turret", color=(0.74, 0.70, 0.63), roughness=0.84)

turret_collars = cyl(0.64, 0.20, segs=10, at=[(-1.46, -1.12, 3.52), (1.46, -1.12, 3.52), (-1.46, 1.12, 3.52), (1.46, 1.12, 3.52)])
  | mat("keep_collar", color=(0.60, 0.56, 0.50), roughness=0.86)

turret_roofs = cone(0.78, 0.04, 1.45, segs=10, at=[(-1.46, -1.12, 4.30), (1.46, -1.12, 4.30), (-1.46, 1.12, 4.30), (1.46, 1.12, 4.30)])
  | mat("keep_roof", color=(0.84, 0.28, 0.20), roughness=0.55)

central_spire = cyl(0.78, 2.25, segs=12, z0=2.48)
  | mat("keep_spire", color=(0.90, 0.86, 0.79), roughness=0.8)

spire_roof = cone(1.08, 0.05, 1.95, segs=12, z0=4.68)
  | mat("keep_spire_roof", color=(0.86, 0.30, 0.20), roughness=0.52)

flagpole = cyl(0.055, 1.25, segs=8, z0=6.50)
  | mat("keep_gold", color=(0.98, 0.76, 0.22), metallic=0.72, roughness=0.25)

banner = sheet([
  [(0.04, 0.00, 7.12), (0.38, 0.08, 7.10), (0.76, -0.06, 7.14), (1.05, 0.04, 7.18)],
  [(0.04, 0.00, 7.64), (0.38, 0.09, 7.62), (0.76, -0.05, 7.65), (1.05, 0.05, 7.62)]
], t=0.05)
  | mat("keep_banner", color=(0.98, 0.74, 0.18), metallic=0.35, roughness=0.45)
`,

  spawn_portal: `
smooth(35)
# Ancient Dark-Stone Siege Rift Portal with Stepped Plinth, Horned Keystone & Magma Gate
base = box(1.35, 3.65, 0.30, z0=0)
  | bevel(top_rim, 0.06, segs=1)
  | mat("port_base", color=(0.24, 0.28, 0.34), roughness=0.85)

pillars = box(0.76, 0.76, 2.95, at=[(0, -1.22, 1.72), (0, 1.22, 1.72)])
  | bevel(vertical, 0.10, segs=1)
  | mat("port_stone", color=(0.30, 0.35, 0.42), roughness=0.78)

lintel = box(0.98, 3.55, 0.72, at=(0, 0, 3.36))
  | bevel(all, 0.08, segs=1)
  | mat("port_crimson", color=(0.70, 0.16, 0.14), roughness=0.58)

horns = cone(0.24, 0.03, 0.88, segs=6, at=[(0, -1.35, 4.08), (0, 1.35, 4.08)])
  | mat("port_gold", color=(0.96, 0.72, 0.20), metallic=0.68, roughness=0.3)

rift = box(0.18, 1.82, 2.68, at=(0, 0, 1.66))
  | mat("port_rift", color=(0.99, 0.48, 0.12), emissive=(0.99, 0.42, 0.08), emissive_strength=2.0, alpha=0.82)
`,

  crystal_shrine: `
smooth(36)
# Ornate Relic Mana Altar with 3 Curved Golden Claws & Levitating Faceted Cyan Crystal
plinth = revolve([(0.88, 0), (0.84, 0.20), (0.64, 0.62), (0.72, 0.74), (0.01, 0.74)], segs=6)
  | mat("shr_stone", color=(0.78, 0.74, 0.66), roughness=0.8)

gold_rim = torus(0.68, 0.075, segs=14, rings=6, at=(0, 0, 0.74))
  | mat("shr_gold", color=(0.98, 0.76, 0.22), metallic=0.72, roughness=0.25)

claws = [
  arc_tube(center=(0.45, 0, 1.02), rx=0.22, rz=0.45, start=-60, end=80, r=0.06),
  arc_tube(center=(-0.45, 0, 1.02), rx=0.22, rz=0.45, start=100, end=240, r=0.06)
]
  | mat("shr_claws", color=(0.96, 0.74, 0.20), metallic=0.75, roughness=0.25)

crystal = revolve([(0.02, 0), (0.44, 0.62), (0.02, 1.48)], segs=6)
  | move(0, 0, 0.98)
  | mat("shr_crystal", color=(0.24, 0.84, 1.0), emissive=(0.14, 0.74, 0.99), emissive_strength=1.9, roughness=0.14)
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
  | mat("br_rail", color=(0.64, 0.42, 0.20), roughness=0.8)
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
  | mat("tile_glow", color=(0.24, 0.82, 1.0), emissive=(0.14, 0.72, 0.98), emissive_strength=1.6)
`,

  island_hub: `
smooth(36)
# Sculpted Floating Kingdom Island with Layered Rocky Cliff Underside, Terraced Meadow,
# Octagonal Stone Courtyard & Grand Approach Steps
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
  | mat("isl_gold", color=(0.94, 0.72, 0.24), metallic=0.5, roughness=0.38)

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
  | mat("pine_trunk", color=(0.44, 0.27, 0.14), roughness=0.9)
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
  | mat("cactus_bloom", color=(0.98, 0.44, 0.22), roughness=0.5)
`,

  prop_rock: `
smooth(24)
rock_a = icosphere(0.74, subdiv=1) | scale(1.25, 0.95, 0.72) | align_z0(0)
  | mat("rock_a", color=(0.54, 0.52, 0.48), roughness=0.92)
rock_b = icosphere(0.48, subdiv=1) | scale(1.15, 0.88, 0.68) | move(0.66, 0.28, 0.26)
  | mat("rock_b", color=(0.46, 0.44, 0.41), roughness=0.94)
rock_c = icosphere(0.32, subdiv=1) | move(-0.56, 0.32, 0.20)
  | mat("rock_c", color=(0.62, 0.60, 0.56), roughness=0.9)
`,
};

// ============================================================================
// PART B: HIGH-CRAFT ARTICULATED SCULTA CHARACTERS -> RIGGED & ANIMATED IN BONEDRY!
// (Every single character has chunky heroic proportions, beveled plate armor,
//  weapons, shields, horns/helmets & clean named materials — ZERO stick figures!)
// ============================================================================
const SCULTA_CHARACTER_MESHES = {
  // 1) HEROIC ARMORED KNIGHT (Multi-part Sculta Armor + Shield + Broadsword + Visor!)
  hero_knight_mesh: `
smooth(38)
_cuirass = loft([
  (0.76, [(-0.24, -0.15), (0.24, -0.15), (0.24, 0.16), (-0.24, 0.16)]),
  (1.08, [(-0.35, -0.19), (0.35, -0.19), (0.35, 0.23), (-0.35, 0.23)]),
  (1.38, [(-0.40, -0.20), (0.40, -0.20), (0.40, 0.25), (-0.40, 0.25)]),
  (1.46, [(-0.28, -0.16), (0.28, -0.16), (0.28, 0.18), (-0.28, 0.18)])
], segs=24)
torso = _cuirass
  | mat("armor_primary", color=(0.14, 0.64, 0.42), metallic=0.34, roughness=0.40)

chest_trim = box(0.58, 0.46, 0.14, at=(0, 0, 0.80))
  | bevel(all, 0.03, segs=1)
  | add(icosphere(0.14, subdiv=1, at=(0, 0.25, 1.18)) | scale(1.0, 0.45, 1.25))
  | mat("armor_trim", color=(0.96, 0.74, 0.20), metallic=0.72, roughness=0.26)

head = box(0.46, 0.46, 0.48, at=(0, 0, 1.74))
  | bevel(all, 0.10, segs=2)
  | cut(box(0.36, 0.16, 0.12, at=(0, 0.24, 1.76)))
  | mat("armor_helm", color=(0.18, 0.68, 0.46), metallic=0.38, roughness=0.36)

visor = box(0.32, 0.06, 0.09, at=(0, 0.21, 1.76))
  | mat("visor_glow", color=(0.98, 0.92, 0.55), emissive=(0.98, 0.86, 0.35), emissive_strength=1.4)

arm_L = icosphere(0.23, subdiv=1, at=(-0.49, 0, 1.32))
  | add(box(0.22, 0.22, 0.56, at=(-0.49, 0, 1.00)) | bevel(all, 0.04, segs=1))
  | mat("armor_arm_L", color=(0.16, 0.66, 0.44), metallic=0.34, roughness=0.40)

shield_L = extrude2d([(-0.30, 0.34), (0.30, 0.34), (0.32, -0.06), (0, -0.46), (-0.32, -0.06)], -0.05, 0.05)
  | rot(90, 0, 90)
  | move(-0.67, 0.10, 0.94)
  | mat("shield_trim", color=(0.96, 0.74, 0.20), metallic=0.66, roughness=0.28)

arm_R = icosphere(0.23, subdiv=1, at=(0.49, 0, 1.32))
  | add(box(0.22, 0.22, 0.56, at=(0.49, 0, 1.00)) | bevel(all, 0.04, segs=1))
  | mat("armor_arm_R", color=(0.16, 0.66, 0.44), metallic=0.34, roughness=0.40)

weapon_R = box(0.36, 0.10, 0.10, at=(0.49, 0.24, 0.74))
  | add(box(0.09, 1.02, 0.13, at=(0.49, 0.76, 0.74)) | bevel(all, 0.02, segs=1))
  | mat("weapon_steel", color=(0.90, 0.94, 0.98), metallic=0.84, roughness=0.20)

leg_L = box(0.24, 0.26, 0.66, at=(-0.18, 0, 0.42))
  | bevel(all, 0.04, segs=1)
  | add(box(0.26, 0.38, 0.20, at=(-0.18, 0.06, 0.10)) | bevel(all, 0.04, segs=1))
  | mat("armor_boots_L", color=(0.22, 0.26, 0.32), metallic=0.40, roughness=0.52)

leg_R = box(0.24, 0.26, 0.66, at=(0.18, 0, 0.42))
  | bevel(all, 0.04, segs=1)
  | add(box(0.26, 0.38, 0.20, at=(0.18, 0.06, 0.10)) | bevel(all, 0.04, segs=1))
  | mat("armor_boots_R", color=(0.22, 0.26, 0.32), metallic=0.40, roughness=0.52)

cape = loft([
  (1.38, [(-0.30, -0.22), (0.30, -0.22), (0.30, -0.28), (-0.30, -0.28)]),
  (0.84, [(-0.40, -0.34), (0.40, -0.34), (0.40, -0.40), (-0.40, -0.40)]),
  (0.34, [(-0.48, -0.46), (0.48, -0.46), (0.48, -0.52), (-0.48, -0.52)])
], segs=16)
  | mat("cape_fabric", color=(0.84, 0.24, 0.20), roughness=0.84)
`,

  // 2) SCULPTED GOBLIN SCOUT RAIDER
  enemy_goblin_mesh: `
smooth(36)
torso = box(0.56, 0.44, 0.58, at=(0, 0, 0.78))
  | bevel(all, 0.10, segs=1)
  | mat("gob_tunic", color=(0.46, 0.28, 0.14), roughness=0.84)

head = icosphere(0.34, subdiv=1, at=(0, 0.06, 1.32))
  | add(cone(0.11, 0.02, 0.48, segs=5) | rot(0, -76, 0) | move(-0.42, 0.02, 1.36))
  | add(cone(0.11, 0.02, 0.48, segs=5) | rot(0, 76, 0) | move(0.42, 0.02, 1.36))
  | add(cone(0.10, 0.02, 0.26, segs=5) | rot(-82, 0, 0) | move(0, 0.36, 1.30))
  | mat("gob_skin", color=(0.42, 0.70, 0.16), roughness=0.65)

arm_L = box(0.18, 0.18, 0.46, at=(-0.40, 0, 0.84))
  | bevel(all, 0.04, segs=1)
  | add(cyl(0.28, 0.08, segs=8, axis=x, at=(-0.54, 0.12, 0.76)))
  | mat("gob_shield", color=(0.56, 0.36, 0.18), roughness=0.8)

arm_R = box(0.18, 0.18, 0.46, at=(0.40, 0, 0.84))
  | bevel(all, 0.04, segs=1)
  | add(box(0.08, 0.76, 0.14, at=(0.44, 0.46, 0.66)))
  | mat("gob_blade", color=(0.76, 0.80, 0.84), metallic=0.72, roughness=0.3)

leg_L = box(0.20, 0.24, 0.48, at=(-0.16, 0, 0.26))
  | bevel(all, 0.04, segs=1)
  | mat("gob_leg_L", color=(0.36, 0.60, 0.14), roughness=0.72)

leg_R = box(0.20, 0.24, 0.48, at=(0.16, 0, 0.26))
  | bevel(all, 0.04, segs=1)
  | mat("gob_leg_R", color=(0.36, 0.60, 0.14), roughness=0.72)
`,

  // 3) SCULPTED ORC WARBRUTE (Hulking Spiked Shoulders + Heavy War Axe)
  enemy_orc_mesh: `
smooth(36)
torso = loft([
  (0.72, [(-0.36, -0.24), (0.36, -0.24), (0.36, 0.24), (-0.36, 0.24)]),
  (1.24, [(-0.56, -0.32), (0.56, -0.32), (0.56, 0.34), (-0.56, 0.34)]),
  (1.54, [(-0.48, -0.28), (0.48, -0.28), (0.48, 0.30), (-0.48, 0.30)])
], segs=20)
  | mat("orc_body", color=(0.28, 0.48, 0.14), roughness=0.72)

head = box(0.48, 0.48, 0.46, at=(0, 0.08, 1.78))
  | bevel(all, 0.08, segs=1)
  | add(cone(0.06, 0.01, 0.22, segs=5, at=[(-0.14, 0.32, 1.66), (0.14, 0.32, 1.66)]))
  | mat("orc_head", color=(0.32, 0.54, 0.16), roughness=0.68)

arm_L = icosphere(0.32, subdiv=1, at=(-0.68, 0, 1.38))
  | add(cone(0.09, 0.02, 0.34, segs=5, at=(-0.78, 0, 1.74)))
  | add(box(0.28, 0.28, 0.68, at=(-0.68, 0, 0.96)) | bevel(all, 0.05, segs=1))
  | mat("orc_armor_L", color=(0.56, 0.16, 0.14), metallic=0.35, roughness=0.58)

arm_R = icosphere(0.32, subdiv=1, at=(0.68, 0, 1.38))
  | add(cone(0.09, 0.02, 0.34, segs=5, at=(0.78, 0, 1.74)))
  | add(box(0.28, 0.28, 0.68, at=(0.68, 0, 0.96)) | bevel(all, 0.05, segs=1))
  | add(cyl(0.06, 1.35, segs=8, axis=y, at=(0.72, 0.56, 0.68)))
  | add(box(0.14, 0.44, 0.54, at=(0.72, 1.06, 0.68)) | bevel(all, 0.04, segs=1))
  | mat("orc_axe", color=(0.34, 0.38, 0.44), metallic=0.72, roughness=0.36)

leg_L = box(0.32, 0.34, 0.72, at=(-0.24, 0, 0.36))
  | bevel(all, 0.05, segs=1)
  | mat("orc_leg_L", color=(0.32, 0.24, 0.16), roughness=0.84)

leg_R = box(0.32, 0.34, 0.72, at=(0.24, 0, 0.36))
  | bevel(all, 0.05, segs=1)
  | mat("orc_leg_R", color=(0.32, 0.24, 0.16), roughness=0.84)
`,

  // 4) SCULPTED DREAD IRON KNIGHT (Horned Greathelm + Heavy Tower Shield + Halberd)
  enemy_knight_mesh: `
smooth(38)
torso = loft([
  (0.76, [(-0.28, -0.18), (0.28, -0.18), (0.28, 0.20), (-0.28, 0.20)]),
  (1.38, [(-0.42, -0.24), (0.42, -0.24), (0.42, 0.26), (-0.42, 0.26)])
], segs=20)
  | mat("dk_plate", color=(0.24, 0.29, 0.36), metallic=0.68, roughness=0.34)

head = box(0.46, 0.46, 0.52, at=(0, 0, 1.72))
  | bevel(all, 0.08, segs=1)
  | add(cone(0.09, 0.02, 0.46, segs=6) | rot(0, -32, 0) | move(-0.30, 0, 2.04))
  | add(cone(0.09, 0.02, 0.46, segs=6) | rot(0, 32, 0) | move(0.30, 0, 2.04))
  | mat("dk_helm", color=(0.18, 0.22, 0.28), metallic=0.76, roughness=0.3)

arm_L = box(0.24, 0.24, 0.60, at=(-0.54, 0, 1.04))
  | bevel(all, 0.04, segs=1)
  | add(box(0.12, 0.58, 0.98, at=(-0.72, 0.14, 0.94)) | bevel(all, 0.04, segs=1))
  | mat("dk_shield", color=(0.86, 0.62, 0.18), metallic=0.65, roughness=0.32)

arm_R = box(0.24, 0.24, 0.60, at=(0.54, 0, 1.04))
  | bevel(all, 0.04, segs=1)
  | add(cyl(0.05, 1.55, segs=8, axis=y, at=(0.56, 0.66, 0.78)))
  | add(box(0.10, 0.46, 0.36, at=(0.56, 1.24, 0.86)))
  | mat("dk_halberd", color=(0.76, 0.80, 0.86), metallic=0.80, roughness=0.25)

leg_L = box(0.26, 0.28, 0.76, at=(-0.18, 0, 0.38))
  | bevel(all, 0.04, segs=1)
  | mat("dk_leg_L", color=(0.20, 0.24, 0.30), metallic=0.65, roughness=0.38)

leg_R = box(0.26, 0.28, 0.76, at=(0.18, 0, 0.38))
  | bevel(all, 0.04, segs=1)
  | mat("dk_leg_R", color=(0.20, 0.24, 0.30), metallic=0.65, roughness=0.38)
`,

  // 5) MAJESTIC SCULPTED WINGED DRAGON WARLORD!
  enemy_dragon_mesh: `
smooth(42)
# Lofted Muscular Dragon Chest & Belly + Dorsal Ridge Spikes (facing +Y)
torso = loft([
  (1.05, [(-0.42, -0.82), (0.42, -0.82), (0.58, 0.12), (0.48, 0.86), (-0.48, 0.86), (-0.58, 0.12)]),
  (1.48, [(-0.56, -0.92), (0.56, -0.92), (0.76, 0.14), (0.62, 0.98), (-0.62, 0.98), (-0.76, 0.14)]),
  (1.92, [(-0.36, -0.70), (0.36, -0.70), (0.48, 0.10), (0.40, 0.82), (-0.40, 0.82), (-0.48, 0.10)])
], segs=24)
  | add(cone(0.14, 0.02, 0.42, segs=5, at=[(0, -0.48, 2.08), (0, 0.04, 2.12), (0, 0.52, 2.06)]))
  | mat("drag_scales", color=(0.76, 0.14, 0.12), metallic=0.18, roughness=0.46)

# Arched Neck + Sculpted Horned Dragon Head & Snout
head = loft([
  (1.62, [(-0.32, 0.76), (0.32, 0.76), (0.32, 1.24), (-0.32, 1.24)]),
  (2.14, [(-0.38, 1.12), (0.38, 1.12), (0.38, 1.76), (-0.38, 1.76)]),
  (2.42, [(-0.30, 1.22), (0.30, 1.22), (0.26, 2.18), (-0.26, 2.18)])
], segs=20)
  | add(box(0.44, 0.76, 0.24, at=(0, 1.88, 2.06)) | bevel(all, 0.05, segs=1))
  | add(cone(0.12, 0.02, 0.78, segs=6) | rot(36, -22, 0) | move(-0.28, 1.18, 2.66))
  | add(cone(0.12, 0.02, 0.78, segs=6) | rot(36, 22, 0) | move(0.28, 1.18, 2.66))
  | mat("drag_head", color=(0.86, 0.18, 0.14), metallic=0.22, roughness=0.42)

# Sweeping Sculpted Dragon Bat-Wings (Extruded Wing Profile + Leading Bone Strut!)
_w_poly = [(0.0, 0.45), (1.35, 0.72), (2.45, 0.18), (2.10, -0.82), (1.42, -0.45), (0.85, -0.92), (0.0, -0.55)]
wing_R = extrude2d(_w_poly, -0.05, 0.05)
  | add(box(2.45, 0.16, 0.14, at=(1.22, 0.48, 0.02)))
  | move(0.54, 0.15, 1.76)
  | mat("drag_wing_R", color=(0.95, 0.42, 0.14), roughness=0.52)

wing_L = extrude2d(_w_poly, -0.05, 0.05)
  | add(box(2.45, 0.16, 0.14, at=(1.22, 0.48, 0.02)))
  | mirror(x)
  | move(-0.54, 0.15, 1.76)
  | mat("drag_wing_L", color=(0.95, 0.42, 0.14), roughness=0.52)

# Tapered Sweeping Barbed Tail
tail = cone(0.40, 0.06, 2.15, segs=8)
  | rot(86, 0, 0)
  | move(0, -1.85, 1.44)
  | add(extrude2d([(-0.34, 0), (0, -0.58), (0.34, 0), (0, 0.18)], -0.05, 0.05) | move(0, -2.92, 1.38))
  | mat("drag_tail", color=(0.72, 0.12, 0.10), roughness=0.48)
`,

  // 6) TOWERING ANCIENT RELIC COLOSSUS BOSS (Boss Raid 3D — 1v1 Giant Subject Guardian!)
  boss_colossus_mesh: `
smooth(40)
# Massive Armored Boss Torso with Sculpted Chest Plates & Glowing Furnace Core!
torso = loft([
  (1.22, [(-0.52, -0.34), (0.52, -0.34), (0.52, 0.36), (-0.52, 0.36)]),
  (1.92, [(-0.78, -0.44), (0.78, -0.44), (0.78, 0.48), (-0.78, 0.48)]),
  (2.48, [(-0.88, -0.46), (0.88, -0.46), (0.88, 0.50), (-0.88, 0.50)]),
  (2.68, [(-0.62, -0.36), (0.62, -0.36), (0.62, 0.38), (-0.62, 0.38)])
], segs=24)
  | mat("armor_primary", color=(0.82, 0.30, 0.20), metallic=0.42, roughness=0.38)

chest_core = icosphere(0.34, subdiv=1, at=(0, 0.46, 2.02))
  | mat("boss_core_glow", color=(1.0, 0.88, 0.36), emissive=(1.0, 0.70, 0.16), emissive_strength=2.2)

# Crowned War-Helm + Sweeping Royal Horns
head = box(0.76, 0.78, 0.82, at=(0, 0.04, 3.16))
  | bevel(all, 0.12, segs=2)
  | cut(box(0.56, 0.24, 0.18, at=(0, 0.42, 3.20)))
  | add(cyl(0.48, 0.24, segs=6, at=(0, 0.04, 3.66)))
  | add(cone(0.14, 0.02, 0.68, segs=6) | rot(0, -28, 0) | move(-0.48, 0.04, 3.74))
  | add(cone(0.14, 0.02, 0.68, segs=6) | rot(0, 28, 0) | move(0.48, 0.04, 3.74))
  | mat("armor_trim", color=(0.96, 0.74, 0.20), metallic=0.72, roughness=0.26)

boss_eyes = box(0.48, 0.10, 0.12, at=(0, 0.36, 3.20))
  | mat("visor_glow", color=(1.0, 0.92, 0.40), emissive=(1.0, 0.78, 0.18), emissive_strength=2.2)

# Left Titan Arm + Massive Layered Pauldron + Relic Gauntlet
arm_L = icosphere(0.46, subdiv=1, at=(-1.12, 0, 2.34))
  | add(box(0.42, 0.42, 1.15, at=(-1.12, 0, 1.66)) | bevel(all, 0.08, segs=1))
  | add(box(0.52, 0.52, 0.46, at=(-1.12, 0.06, 1.06)) | bevel(all, 0.08, segs=1))
  | mat("armor_primary_L", color=(0.76, 0.26, 0.18), metallic=0.45, roughness=0.38)

# Right Titan Arm + Separate Colossal Runed Relic Greatsword!
arm_R = icosphere(0.46, subdiv=1, at=(1.12, 0, 2.34))
  | add(box(0.42, 0.42, 1.15, at=(1.12, 0, 1.66)) | bevel(all, 0.08, segs=1))
  | mat("armor_primary_R", color=(0.76, 0.26, 0.18), metallic=0.45, roughness=0.38)

weapon_R = box(0.78, 0.18, 0.20, at=(1.14, 0.36, 1.14))
  | bevel(all, 0.04, segs=1)
  | add(box(0.22, 2.25, 0.28, at=(1.14, 1.52, 1.14)) | bevel(all, 0.05, segs=1))
  | mat("weapon_steel", color=(0.98, 0.80, 0.26), metallic=0.84, roughness=0.20)

# Heavy Armored Titan Legs
leg_L = box(0.48, 0.52, 1.24, at=(-0.38, 0, 0.64))
  | bevel(all, 0.08, segs=1)
  | add(box(0.54, 0.72, 0.34, at=(-0.38, 0.10, 0.18)) | bevel(all, 0.06, segs=1))
  | mat("armor_boots_L", color=(0.24, 0.28, 0.34), metallic=0.55, roughness=0.42)

leg_R = box(0.48, 0.52, 1.24, at=(0.38, 0, 0.64))
  | bevel(all, 0.08, segs=1)
  | add(box(0.54, 0.72, 0.34, at=(0.38, 0.10, 0.18)) | bevel(all, 0.06, segs=1))
  | mat("armor_boots_R", color=(0.24, 0.28, 0.34), metallic=0.55, roughness=0.42)

# Sweeping Imperial Boss Mantle Cape
cape = loft([
  (2.50, [(-0.62, -0.46), (0.62, -0.46), (0.62, -0.56), (-0.62, -0.56)]),
  (1.52, [(-0.84, -0.68), (0.84, -0.68), (0.84, -0.78), (-0.84, -0.78)]),
  (0.54, [(-1.05, -0.92), (1.05, -0.92), (1.05, -1.02), (-1.05, -1.02)])
], segs=16)
  | mat("cape_fabric", color=(0.56, 0.12, 0.10), roughness=0.82)
`,
};

// ============================================================================
// PART C: BONEDRY RIGGING & MULTI-CLIP ANIMATIONS ON TOP OF SCULTA MESHES!
// ============================================================================
const BONEDRY_RIG_SCRIPTS = {
  hero_knight: {
    inMesh: 'hero_knight_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="studyfort_hero", density=900)
  | joint("j_trim",   parent="torso", child="chest_trim", type="fixed")
  | joint("j_head",   parent="torso", child="head",       type="hinge", anchor=(0.0, 0.0, 1.48), axis=(1, 0, 0))
  | joint("j_visor",  parent="head",  child="visor",      type="fixed")
  | joint("j_arm_L",  parent="torso", child="arm_L",      type="hinge", anchor=(-0.48, 0.0, 1.32), axis=(1, 0, 0))
  | joint("j_shield", parent="arm_L", child="shield_L",   type="fixed")
  | joint("j_arm_R",  parent="torso", child="arm_R",      type="hinge", anchor=(0.48, 0.0, 1.32), axis=(1, 0, 0))
  | joint("j_weapon", parent="arm_R", child="weapon_R",   type="fixed")
  | joint("j_leg_L",  parent="torso", child="leg_L",      type="hinge", anchor=(-0.18, 0.0, 0.76), axis=(1, 0, 0))
  | joint("j_leg_R",  parent="torso", child="leg_R",      type="hinge", anchor=(0.18, 0.0, 0.76), axis=(1, 0, 0))
  | joint("j_cape",   parent="torso", child="cape",       type="hinge", anchor=(0.0, -0.25, 1.38), axis=(1, 0, 0))

idle = rig
  | animate(name="idle", duration=1.5, fps=24, loop=true)
  | actuate("j_head",  from=-4, to=5, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=-6, to=6, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=6, to=-8, ease="smoothstep", cyclic=true)
  | actuate("j_cape",  from=2, to=12, ease="smoothstep", cyclic=true)

run = rig
  | animate(name="run", duration=0.56, fps=24, loop=true)
  | actuate("j_leg_L", from=-44, to=44, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=44, to=-44, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=32, to=-28, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-34, to=28, ease="smoothstep", cyclic=true)
  | actuate("j_cape",  from=18, to=34, ease="smoothstep", cyclic=true)

jump = rig
  | animate(name="jump", duration=0.60, fps=24, loop=false)
  | actuate("j_arm_L", from=0, to=-68, ease="cubic", cyclic=true)
  | actuate("j_arm_R", from=0, to=-75, ease="cubic", cyclic=true)
  | actuate("j_leg_L", from=0, to=34, ease="cubic", cyclic=true)
  | actuate("j_leg_R", from=0, to=-28, ease="cubic", cyclic=true)
  | actuate("j_cape",  from=10, to=42, ease="cubic", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.48, fps=24, loop=false)
  | actuate("j_arm_R", from=-105, to=42, ease="cubic", cyclic=false)
  | actuate("j_arm_L", from=0, to=-28, ease="smoothstep", cyclic=true)
  | actuate("j_cape",  from=8, to=28, ease="smoothstep", cyclic=true)

hit = rig
  | animate(name="hit", duration=0.42, fps=24, loop=false)
  | actuate("j_head",  from=0, to=-22, ease="cubic", cyclic=true)
  | actuate("j_arm_L", from=0, to=-35, ease="cubic", cyclic=true)
  | actuate("j_arm_R", from=0, to=-35, ease="cubic", cyclic=true)

fall = rig
  | animate(name="fall", duration=0.72, fps=24, loop=false)
  | actuate("j_arm_L", from=0, to=-125, ease="cubic", cyclic=false)
  | actuate("j_arm_R", from=0, to=-125, ease="cubic", cyclic=false)
  | actuate("j_leg_L", from=0, to=42, ease="cubic", cyclic=false)
  | actuate("j_leg_R", from=0, to=-35, ease="cubic", cyclic=false)
  | actuate("j_cape",  from=10, to=65, ease="cubic", cyclic=false)

pack = pack_clips([idle, run, jump, attack, hit, fall])
  | lint(swept_collision=false)
`,
  },

  enemy_goblin: {
    inMesh: 'enemy_goblin_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="goblin_raider", density=700)
  | joint("j_head",  parent="torso", child="head",  type="hinge", anchor=(0, 0, 1.08), axis=(1, 0, 0))
  | joint("j_arm_L", parent="torso", child="arm_L", type="hinge", anchor=(-0.38, 0, 1.02), axis=(1, 0, 0))
  | joint("j_arm_R", parent="torso", child="arm_R", type="hinge", anchor=(0.38, 0, 1.02), axis=(1, 0, 0))
  | joint("j_leg_L", parent="torso", child="leg_L", type="hinge", anchor=(-0.16, 0, 0.50), axis=(1, 0, 0))
  | joint("j_leg_R", parent="torso", child="leg_R", type="hinge", anchor=(0.16, 0, 0.50), axis=(1, 0, 0))

run = rig
  | animate(name="run", duration=0.46, fps=24, loop=true)
  | actuate("j_leg_L", from=-48, to=48, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=48, to=-48, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=36, to=-36, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-42, to=30, ease="smoothstep", cyclic=true)
  | actuate("j_head",  from=-8, to=10, ease="smoothstep", cyclic=true)

walk = rig
  | animate(name="walk", duration=0.72, fps=24, loop=true)
  | actuate("j_leg_L", from=-30, to=30, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=30, to=-30, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-24, to=24, ease="smoothstep", cyclic=true)

hit = rig
  | animate(name="hit", duration=0.36, fps=24, loop=false)
  | actuate("j_head",  from=0, to=-24, ease="cubic", cyclic=true)

pack = pack_clips([run, walk, hit])
  | lint(swept_collision=false)
`,
  },

  enemy_orc: {
    inMesh: 'enemy_orc_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="orc_warbrute", density=1100)
  | joint("j_head",  parent="torso", child="head",  type="hinge", anchor=(0, 0, 1.54), axis=(1, 0, 0))
  | joint("j_arm_L", parent="torso", child="arm_L", type="hinge", anchor=(-0.64, 0, 1.36), axis=(1, 0, 0))
  | joint("j_arm_R", parent="torso", child="arm_R", type="hinge", anchor=(0.64, 0, 1.36), axis=(1, 0, 0))
  | joint("j_leg_L", parent="torso", child="leg_L", type="hinge", anchor=(-0.24, 0, 0.72), axis=(1, 0, 0))
  | joint("j_leg_R", parent="torso", child="leg_R", type="hinge", anchor=(0.24, 0, 0.72), axis=(1, 0, 0))

walk = rig
  | animate(name="walk", duration=0.84, fps=24, loop=true)
  | actuate("j_leg_L", from=-34, to=34, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=34, to=-34, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=26, to=-26, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-28, to=22, ease="smoothstep", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.64, fps=24, loop=false)
  | actuate("j_arm_R", from=-95, to=46, ease="cubic", cyclic=false)

hit = rig
  | animate(name="hit", duration=0.40, fps=24, loop=false)
  | actuate("j_head",  from=0, to=-20, ease="cubic", cyclic=true)

pack = pack_clips([walk, attack, hit])
  | lint(swept_collision=false)
`,
  },

  enemy_knight: {
    inMesh: 'enemy_knight_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="dread_knight", density=1200)
  | joint("j_head",  parent="torso", child="head",  type="hinge", anchor=(0, 0, 1.44), axis=(1, 0, 0))
  | joint("j_arm_L", parent="torso", child="arm_L", type="hinge", anchor=(-0.50, 0, 1.32), axis=(1, 0, 0))
  | joint("j_arm_R", parent="torso", child="arm_R", type="hinge", anchor=(0.50, 0, 1.32), axis=(1, 0, 0))
  | joint("j_leg_L", parent="torso", child="leg_L", type="hinge", anchor=(-0.18, 0, 0.76), axis=(1, 0, 0))
  | joint("j_leg_R", parent="torso", child="leg_R", type="hinge", anchor=(0.18, 0, 0.76), axis=(1, 0, 0))

walk = rig
  | animate(name="walk", duration=0.78, fps=24, loop=true)
  | actuate("j_leg_L", from=-32, to=32, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=32, to=-32, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=16, to=-14, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-26, to=22, ease="smoothstep", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.58, fps=24, loop=false)
  | actuate("j_arm_R", from=-88, to=40, ease="cubic", cyclic=false)

hit = rig
  | animate(name="hit", duration=0.38, fps=24, loop=false)
  | actuate("j_head",  from=0, to=-18, ease="cubic", cyclic=true)

pack = pack_clips([walk, attack, hit])
  | lint(swept_collision=false)
`,
  },

  enemy_dragon: {
    inMesh: 'enemy_dragon_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="dragon_warlord", density=650)
  | joint("j_head",   parent="torso", child="head",   type="hinge", anchor=(0.0, 0.90, 1.80), axis=(1, 0, 0))
  | joint("j_wing_L", parent="torso", child="wing_L", type="hinge", anchor=(-0.54, 0.15, 1.76), axis=(0, 1, 0))
  | joint("j_wing_R", parent="torso", child="wing_R", type="hinge", anchor=(0.54, 0.15, 1.76), axis=(0, 1, 0))
  | joint("j_tail",   parent="torso", child="tail",   type="hinge", anchor=(0.0, -0.82, 1.44), axis=(0, 0, 1))

fly = rig
  | animate(name="fly", duration=0.84, fps=24, loop=true)
  | actuate("j_wing_L", from=-34, to=34, ease="smoothstep", cyclic=true)
  | actuate("j_wing_R", from=34, to=-34, ease="smoothstep", cyclic=true)
  | actuate("j_head",   from=-10, to=12, ease="smoothstep", cyclic=true)
  | actuate("j_tail",   from=-18, to=18, ease="smoothstep", cyclic=true)
  | lint(swept_collision=false)
`,
  },

  boss_colossus: {
    inMesh: 'boss_colossus_mesh.glb',
    code: `
rig = load()
  | rig_from_parts(root="torso", name="relic_colossus", density=1600)
  | joint("j_core",   parent="torso", child="chest_core", type="fixed")
  | joint("j_head",   parent="torso", child="head",       type="hinge", anchor=(0.0, 0.0, 2.70), axis=(1, 0, 0))
  | joint("j_eyes",   parent="head",  child="boss_eyes",  type="fixed")
  | joint("j_arm_L",  parent="torso", child="arm_L",      type="hinge", anchor=(-1.06, 0.0, 2.34), axis=(1, 0, 0))
  | joint("j_arm_R",  parent="torso", child="arm_R",      type="hinge", anchor=(1.06, 0.0, 2.34), axis=(1, 0, 0))
  | joint("j_weapon", parent="arm_R", child="weapon_R",   type="fixed")
  | joint("j_leg_L",  parent="torso", child="leg_L",      type="hinge", anchor=(-0.38, 0.0, 1.24), axis=(1, 0, 0))
  | joint("j_leg_R",  parent="torso", child="leg_R",      type="hinge", anchor=(0.38, 0.0, 1.24), axis=(1, 0, 0))
  | joint("j_cape",   parent="torso", child="cape",       type="hinge", anchor=(0.0, -0.50, 2.50), axis=(1, 0, 0))

idle = rig
  | animate(name="idle", duration=1.8, fps=24, loop=true)
  | actuate("j_head",  from=-5, to=6, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=-8, to=8, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=8, to=-10, ease="smoothstep", cyclic=true)
  | actuate("j_cape",  from=3, to=14, ease="smoothstep", cyclic=true)

walk = rig
  | animate(name="walk", duration=1.05, fps=24, loop=true)
  | actuate("j_leg_L", from=-30, to=30, ease="smoothstep", cyclic=true)
  | actuate("j_leg_R", from=30, to=-30, ease="smoothstep", cyclic=true)
  | actuate("j_arm_L", from=22, to=-22, ease="smoothstep", cyclic=true)
  | actuate("j_arm_R", from=-24, to=20, ease="smoothstep", cyclic=true)
  | actuate("j_cape",  from=10, to=26, ease="smoothstep", cyclic=true)

attack = rig
  | animate(name="attack", duration=0.72, fps=24, loop=false)
  | actuate("j_arm_R", from=-115, to=52, ease="cubic", cyclic=false)
  | actuate("j_arm_L", from=0, to=-32, ease="smoothstep", cyclic=true)
  | actuate("j_cape",  from=10, to=36, ease="smoothstep", cyclic=true)

hit = rig
  | animate(name="hit", duration=0.50, fps=24, loop=false)
  | actuate("j_head",  from=0, to=-24, ease="cubic", cyclic=true)
  | actuate("j_arm_L", from=0, to=-36, ease="cubic", cyclic=true)
  | actuate("j_arm_R", from=0, to=-36, ease="cubic", cyclic=true)

fall = rig
  | animate(name="fall", duration=0.92, fps=24, loop=false)
  | actuate("j_arm_L", from=0, to=-110, ease="cubic", cyclic=false)
  | actuate("j_arm_R", from=0, to=-110, ease="cubic", cyclic=false)
  | actuate("j_leg_L", from=0, to=45, ease="cubic", cyclic=false)
  | actuate("j_leg_R", from=0, to=-35, ease="cubic", cyclic=false)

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

console.log('=== PHASE 1: Sculpting 14 High-Craft Sculta Worlds, Towers & Props ===');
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

console.log('\n=== PHASE 2: Sculpting 6 Articulated Characters & Bosses in Sculta ===');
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

console.log('\n=== PHASE 3: Rigging & Animating All 6 Characters in BoneDry (Sculta -> BoneDry) ===');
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
      `bonedry/${name}.glb (from sculta)`
    )
  ) {
    rigOk++;
  }
}

const finalFiles = fs.readdirSync(OUT_MODELS).filter((f) => f.endsWith('.glb'));
let totalKb = 0;
console.log(`\nSummary: Static Sculta ${staticOk}/${Object.keys(SCULTA_STATIC_MODELS).length}, Sculta Characters ${charMeshOk}/${Object.keys(SCULTA_CHARACTER_MESHES).length}, BoneDry Rigs ${rigOk}/${Object.keys(BONEDRY_RIG_SCRIPTS).length}`);
for (const f of finalFiles) {
  const kb = Math.round(fs.statSync(path.join(OUT_MODELS, f)).size / 1024);
  totalKb += kb;
  console.log(`  - ${f} (${kb} KB)`);
}
console.log(`Total .glb payload: ${totalKb} KB across ${finalFiles.length} crafted models.`);
