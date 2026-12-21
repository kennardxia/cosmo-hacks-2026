import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { HeroSkinId } from '../types';
import { HERO_SKIN_MAP } from '../config/skins';
import {
  createHeroMesh,
  createMonsterMesh,
  flatMat,
  type HeroRig,
  type MonsterVisualKind,
} from './sceneKit';

export type ModelName =
  | 'build_pedestal'
  | 'tower_archer'
  | 'tower_ice'
  | 'tower_cannon'
  | 'tower_lightning'
  | 'castle_keep'
  | 'spawn_portal'
  | 'crystal_shrine'
  | 'bridge_timber'
  | 'skytile_pad'
  | 'island_hub'
  | 'td_island'
  | 'ruin_island'
  | 'colosseum_arena'
  | 'prop_tree_pine'
  | 'prop_tree_oak'
  | 'prop_cactus'
  | 'prop_rock'
  | 'vault_briefcase'
  | 'golf_table'
  | 'golf_cannon'
  | 'alchemy_desk'
  | 'hero_knight'
  | 'enemy_goblin'
  | 'enemy_orc'
  | 'enemy_knight'
  | 'enemy_dragon'
  | 'boss_colossus';

const loader = new GLTFLoader();
const cache = new Map<ModelName, Promise<GLTF | null>>();

export function loadGlbTemplate(name: ModelName): Promise<GLTF | null> {
  const existing = cache.get(name);
  if (existing) return existing;

  const url = `./assets/models/${name}.glb`;
  const promise = new Promise<GLTF | null>((resolve) => {
    loader.load(
      url,
      (gltf) => resolve(gltf),
      undefined,
      () => resolve(null)
    );
  });
  cache.set(name, promise);
  return promise;
}

export function preloadModels(names: ModelName[]): Promise<void> {
  return Promise.all(names.map((n) => loadGlbTemplate(n))).then(() => undefined);
}

/**
 * Clones a static Sculta .glb model, centers X/Z, rests bottom cleanly on y = 0,
 * and preserves all Sculta PBR materials (metallic, roughness, emissive).
 */
export async function instantiateStaticModel(
  name: ModelName,
  targetHeight?: number,
  options?: { centerXZ?: boolean; restOnYZero?: boolean }
): Promise<THREE.Group | null> {
  const gltf = await loadGlbTemplate(name);
  if (!gltf) return null;

  const wrapper = new THREE.Group();
  const clone = gltf.scene.clone(true);

  clone.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => m.clone());
      } else {
        mesh.material = mesh.material.clone();
      }
    }
  });

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = targetHeight && size.y > 0.001 ? targetHeight / size.y : 1;
  clone.scale.setScalar(scale);

  const centerXZ = options?.centerXZ ?? true;
  const restOnYZero = options?.restOnYZero ?? true;
  clone.position.set(
    centerXZ ? -center.x * scale : 0,
    restOnYZero ? -box.min.y * scale : 0,
    centerXZ ? -center.z * scale : 0
  );

  wrapper.add(clone);
  return wrapper;
}

export function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, Math.max(0, alpha));
}

export interface AnimatedActor {
  group: THREE.Group;
  isGlb: boolean;
  mixer: THREE.AnimationMixer | null;
  clips: Record<string, THREE.AnimationAction>;
  currentClip: string;
  fallbackHeroRig?: HeroRig;
  play: (name: string, fadeSec?: number) => void;
  playOneShot: (name: string, lockSec?: number, fadeSec?: number) => void;
  update: (dt: number, elapsed?: number, moveSpeed?: number, airY?: number) => void;
  flashHit: (duration?: number) => void;
  dispose: () => void;
}

/**
 * Selectively recolors Sculta's named armor/cape/trim material slots on our BoneDry-rigged
 * hero & boss models while PRESERVING steel weapons, dark boots, metallic roughness, and emissive eyes!
 */
function tintScultaCharacterMaterials(
  root: THREE.Object3D,
  palette: {
    armorHex?: number;
    trimHex?: number;
    capeHex?: number;
    visorHex?: number;
    weaponHex?: number;
  }
): THREE.MeshStandardMaterial[] {
  const mats: THREE.MeshStandardMaterial[] = [];

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const clonedMats = srcMats.map((raw) => {
      const m = raw.clone();
      if (!(m instanceof THREE.MeshStandardMaterial)) return m;

      const matName = (m.name || '').toLowerCase();
      const nodeName = (mesh.name || '').toLowerCase();
      const tag = `${matName} ${nodeName}`;

      if (tag.includes('cape') && palette.capeHex !== undefined) {
        m.color.setHex(palette.capeHex);
        m.side = THREE.DoubleSide;
      } else if ((tag.includes('visor') || tag.includes('core_glow')) && palette.visorHex !== undefined) {
        m.color.setHex(palette.visorHex);
        m.emissive.setHex(palette.visorHex);
        m.emissiveIntensity = 1.2;
      } else if ((tag.includes('trim') || tag.includes('shield')) && palette.trimHex !== undefined) {
        m.color.setHex(palette.trimHex);
      } else if (tag.includes('weapon') && palette.weaponHex !== undefined) {
        m.color.setHex(palette.weaponHex);
      } else if (
        (tag.includes('armor_primary') ||
          tag.includes('armor_helm') ||
          tag.includes('armor_arm') ||
          tag.includes('torso') ||
          tag.includes('head') ||
          tag.includes('arm_')) &&
        !tag.includes('boot') &&
        !tag.includes('weapon') &&
        !tag.includes('shield') &&
        !tag.includes('visor') &&
        !tag.includes('trim') &&
        palette.armorHex !== undefined
      ) {
        m.color.setHex(palette.armorHex);
      }

      mats.push(m);
      return m;
    });

    mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
  });

  return mats;
}

function attachHeroSkinExtras(
  root: THREE.Object3D,
  skinId: HeroSkinId
): { left: THREE.Object3D; right: THREE.Object3D } | undefined {
  const spec = HERO_SKIN_MAP[skinId] ?? HERO_SKIN_MAP.knight;
  const trimMat = flatMat(spec.trimHex, { metalness: 0.65, roughness: 0.28 });
  const armorMat = flatMat(spec.armorHex, { metalness: 0.35, roughness: 0.42 });
  const capeMat = flatMat(spec.capeHex, { roughness: 0.78 });

  let headNode: THREE.Object3D | null = null;
  let torsoNode: THREE.Object3D | null = null;
  root.traverse((obj) => {
    const n = obj.name.toLowerCase();
    if (!headNode && n === 'head') headNode = obj;
    if (!torsoNode && n === 'torso') torsoNode = obj;
  });

  const headHost: THREE.Object3D = headNode ?? root;
  const hatGroup = new THREE.Group();
  // Head mesh center in Sculta Z-up -> glTF Y-up sits around local y ~ 0.35 above head joint
  hatGroup.position.set(0, headNode ? 0.50 : 2.02, 0);

  if (spec.headgear === 'plume') {
    // Sculpted curved golden plume is already crafted directly into hero_knight.glb!
  } else if (spec.headgear === 'hood') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.36, 6), capeMat);
    hood.position.set(0, 0.14, -0.06);
    hood.rotation.x = -0.25;
    hatGroup.add(hood);
  } else if (spec.headgear === 'wizard') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.06, 10), armorMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 8), armorMat);
    cone.position.set(0, 0.34, -0.04);
    cone.rotation.x = -0.18;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.30, 0.09, 10), trimMat);
    band.position.set(0, 0.08, 0);
    hatGroup.add(brim, cone, band);
  } else if (spec.headgear === 'visor') {
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.10), trimMat);
    finL.position.set(-0.26, 0.08, -0.04);
    const finR = finL.clone();
    finR.position.x = 0.26;
    hatGroup.add(finL, finR);
  } else if (spec.headgear === 'crown') {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 6), trimMat);
    ring.position.set(0, 0.08, 0);
    hatGroup.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.20, 4), trimMat);
      sp.position.set(Math.cos(a) * 0.20, 0.22, Math.sin(a) * 0.20);
      hatGroup.add(sp);
    }
  } else if (spec.headgear === 'horns') {
    const hGeo = new THREE.ConeGeometry(0.09, 0.48, 6);
    const hL = new THREE.Mesh(hGeo, trimMat);
    hL.position.set(-0.28, 0.14, -0.02);
    hL.rotation.z = 0.46;
    const hR = hL.clone();
    hR.position.x = 0.28;
    hR.rotation.z = -0.46;
    hatGroup.add(hL, hR);
  }
  headHost.add(hatGroup);

  if (spec.hasWings) {
    const wingMat = flatMat(0xf97316, { emissive: 0x9a3412, emissiveIntensity: 0.42 });
    const wGeoR = new THREE.BoxGeometry(0.82, 0.48, 0.06);
    wGeoR.translate(0.41, 0.08, 0);
    const wR = new THREE.Mesh(wGeoR, wingMat);
    wR.position.set(0.22, torsoNode ? 0.42 : 1.28, -0.26);
    wR.rotation.y = -0.35;

    const wGeoL = new THREE.BoxGeometry(0.82, 0.48, 0.06);
    wGeoL.translate(-0.41, 0.08, 0);
    const wL = new THREE.Mesh(wGeoL, wingMat);
    wL.position.set(-0.22, torsoNode ? 0.42 : 1.28, -0.26);
    wL.rotation.y = 0.35;

    (torsoNode ?? root).add(wL, wR);
    return { left: wL, right: wR };
  }
  return undefined;
}

/**
 * Instantiates our Sculta-sculpted & BoneDry-rigged Armored Hero (.glb) with
 * full 6-skin customization and 6 packed animations (idle, run, jump, attack, hit, fall).
 */
export async function instantiateHeroActor(
  skinId: HeroSkinId,
  targetHeight = 1.95
): Promise<AnimatedActor> {
  const spec = HERO_SKIN_MAP[skinId] ?? HERO_SKIN_MAP.knight;
  const gltf = await loadGlbTemplate('hero_knight');

  if (gltf) {
    const group = new THREE.Group();
    const cloned = SkeletonUtils.clone(gltf.scene);

    const tintedMats = tintScultaCharacterMaterials(cloned, {
      armorHex: spec.armorHex,
      trimHex: spec.trimHex,
      capeHex: spec.capeHex,
      visorHex: spec.headgear === 'visor' || spec.headgear === 'wizard' ? spec.trimHex : 0xfef08a,
      weaponHex: spec.weaponHex,
    });

    // Sculta character is built facing +Y (Z-up) -> glTF -Z; rotate 180 deg so forward is +Z!
    cloned.rotation.y = Math.PI;
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0.01 ? targetHeight / size.y : 1;
    cloned.scale.setScalar(s);
    cloned.position.y = -box.min.y * s;

    const wings = attachHeroSkinExtras(cloned, skinId);
    group.add(cloned);

    const mixer = new THREE.AnimationMixer(cloned);
    const clips: Record<string, THREE.AnimationAction> = {};
    for (const clip of gltf.animations) {
      const key = clip.name.toLowerCase();
      const action = mixer.clipAction(clip);
      if (key === 'jump' || key === 'attack' || key === 'hit' || key === 'fall') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = key === 'fall';
      }
      clips[key] = action;
    }

    let currentClip = '';
    let hitFlashTimer = 0;
    let oneShotLock = 0;
    const baseY = cloned.position.y;

    const switchClip = (name: string, fadeSec = 0.14, restartSame = false) => {
      const targetKey = clips[name.toLowerCase()]
        ? name.toLowerCase()
        : clips.idle
          ? 'idle'
          : Object.keys(clips)[0];
      if (!targetKey) return;
      if (targetKey === currentClip && !restartSame) return;
      const next = clips[targetKey];
      const prev = currentClip ? clips[currentClip] : null;
      next.reset();
      next.play();
      if (prev && prev !== next) {
        prev.crossFadeTo(next, fadeSec, false);
      }
      currentClip = targetKey;
    };

    const play = (name: string, fadeSec = 0.14) => {
      const k = name.toLowerCase();
      if (oneShotLock > 0 && k !== 'fall' && k !== 'hit' && k !== 'attack') return;
      switchClip(k, fadeSec, false);
    };

    const playOneShot = (name: string, lockSec = 0.46, fadeSec = 0.08) => {
      oneShotLock = Math.max(oneShotLock, lockSec);
      switchClip(name, fadeSec, true);
    };

    switchClip('idle', 0.01, true);

    return {
      group,
      isGlb: true,
      mixer,
      clips,
      currentClip,
      play,
      playOneShot,
      update: (dt, elapsed = 0, moveSpeed = 0, airY = 0) => {
        if (oneShotLock > 0) oneShotLock = Math.max(0, oneShotLock - dt);
        mixer.update(dt);
        // Subtle athletic stride bounce & forward momentum tilt while sprinting
        if (currentClip === 'run' && airY <= 0.05) {
          const bounce = Math.abs(Math.sin(elapsed * 12.2)) * 0.075;
          cloned.position.y = baseY + bounce;
          cloned.rotation.x = THREE.MathUtils.lerp(cloned.rotation.x, 0.07 + Math.min(0.06, moveSpeed * 0.008), Math.min(1, dt * 12));
        } else {
          cloned.position.y = THREE.MathUtils.lerp(cloned.position.y, baseY, Math.min(1, dt * 14));
          cloned.rotation.x = THREE.MathUtils.lerp(cloned.rotation.x, 0, Math.min(1, dt * 12));
        }
        if (wings) {
          const flap = Math.sin(elapsed * 7.5) * 0.34;
          wings.left.rotation.y = 0.35 + flap;
          wings.right.rotation.y = -0.35 - flap;
        }
        if (hitFlashTimer > 0) {
          hitFlashTimer = Math.max(0, hitFlashTimer - dt);
          const flash = hitFlashTimer > 0;
          for (const m of tintedMats) {
            if ((m.name || '').toLowerCase().includes('visor')) continue;
            m.emissive.setHex(flash ? 0xef5b3b : 0x000000);
            m.emissiveIntensity = flash ? 0.65 : 0;
          }
        }
      },
      flashHit: (duration = 0.16) => {
        hitFlashTimer = duration;
      },
      dispose: () => {
        mixer.stopAllAction();
      },
    };
  }

  // Procedural fallback
  const rig = createHeroMesh(skinId, targetHeight / 2.0);
  let fallbackState = 'idle';
  return {
    group: rig.group,
    isGlb: false,
    mixer: null,
    clips: {},
    currentClip: 'idle',
    fallbackHeroRig: rig,
    play: (name) => {
      fallbackState = name;
    },
    playOneShot: (name) => {
      fallbackState = name;
    },
    update: (_dt, elapsed = 0, moveSpeed = 0.25, airY = 0) => {
      const spd = fallbackState === 'run' ? Math.max(1, moveSpeed) : 0.2;
      const swing = Math.sin(elapsed * 12) * 0.7 * Math.min(1.2, spd);
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      rig.body.position.y = airY > 0.05 ? 0 : Math.abs(Math.sin(elapsed * 12)) * 0.08;
    },
    flashHit: () => undefined,
    dispose: () => undefined,
  };
}

/**
 * Instantiates a Sculta-sculpted & BoneDry-rigged enemy, Winged Dragon, or Giant Subject Boss.
 */
export async function instantiateMonsterActor(
  modelName: 'enemy_goblin' | 'enemy_orc' | 'enemy_knight' | 'enemy_dragon' | 'boss_colossus',
  fallbackKind: MonsterVisualKind,
  opts: {
    targetHeight: number;
    primaryHex?: number;
    accentHex?: number;
    capeHex?: number;
    defaultClip?: string;
    keepOriginalMaterials?: boolean;
  }
): Promise<AnimatedActor> {
  const gltf = await loadGlbTemplate(modelName);

  if (gltf) {
    const group = new THREE.Group();
    const cloned = SkeletonUtils.clone(gltf.scene);

    let mats: THREE.MeshStandardMaterial[] = [];
    if (opts.keepOriginalMaterials || modelName !== 'boss_colossus') {
      cloned.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh) return;
        m.castShadow = true;
        m.receiveShadow = true;
        if (m.material && !Array.isArray(m.material)) {
          m.material = m.material.clone();
          if (m.material instanceof THREE.MeshStandardMaterial) {
            // Optional skeleton recolor for goblin rig variant
            if (fallbackKind === 'skeleton' && modelName === 'enemy_goblin') {
              if ((m.material.name || '').includes('skin') || (m.material.name || '').includes('leg')) {
                m.material.color.setHex(0xe2e8f0);
              }
            }
            mats.push(m.material);
          }
        }
      });
    } else {
      mats = tintScultaCharacterMaterials(cloned, {
        armorHex: opts.primaryHex,
        trimHex: opts.accentHex,
        capeHex: opts.capeHex ?? opts.primaryHex,
        visorHex: 0x38e8ff,
      });
    }

    // Rotate 180 deg around Y so Sculta +Y front faces +Z in Three.js
    cloned.rotation.y = Math.PI;
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0.01 ? opts.targetHeight / size.y : 1;
    cloned.scale.setScalar(s);
    cloned.position.y = modelName === 'enemy_dragon' ? 0.6 : -box.min.y * s;

    group.add(cloned);

    const mixer = new THREE.AnimationMixer(cloned);
    const clips: Record<string, THREE.AnimationAction> = {};
    for (const clip of gltf.animations) {
      const key = clip.name.toLowerCase();
      const action = mixer.clipAction(clip);
      if (key === 'attack' || key === 'hit' || key === 'fall') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = key === 'fall';
      }
      clips[key] = action;
    }

    let currentClip = '';
    let hitFlashTimer = 0;
    let oneShotLock = 0;
    const baseY = cloned.position.y;

    const switchClip = (name: string, fadeSec = 0.14, restartSame = false) => {
      const key = clips[name.toLowerCase()] ? name.toLowerCase() : Object.keys(clips)[0];
      if (!key) return;
      if (key === currentClip && !restartSame) return;
      const next = clips[key];
      const prev = currentClip ? clips[currentClip] : null;
      next.reset();
      next.play();
      if (prev && prev !== next) prev.crossFadeTo(next, fadeSec, false);
      currentClip = key;
    };

    const play = (name: string, fadeSec = 0.14) => {
      const k = name.toLowerCase();
      if (oneShotLock > 0 && k !== 'fall' && k !== 'hit' && k !== 'attack') return;
      switchClip(k, fadeSec, false);
    };

    const playOneShot = (name: string, lockSec = 0.52, fadeSec = 0.08) => {
      oneShotLock = Math.max(oneShotLock, lockSec);
      switchClip(name, fadeSec, true);
    };

    switchClip(opts.defaultClip ?? Object.keys(clips)[0] ?? 'idle', 0.01, true);

    return {
      group,
      isGlb: true,
      mixer,
      clips,
      currentClip,
      play,
      playOneShot,
      update: (dt, elapsed = 0) => {
        if (oneShotLock > 0) oneShotLock = Math.max(0, oneShotLock - dt);
        mixer.update(dt);
        if (modelName === 'enemy_dragon') {
          // Wingbeat aerodynamic vertical bob!
          cloned.position.y = baseY + Math.sin(elapsed * 7.8) * 0.22;
        } else if (currentClip === 'run' || currentClip === 'walk') {
          const freq = currentClip === 'run' ? 13.5 : 7.8;
          cloned.position.y = baseY + Math.abs(Math.sin(elapsed * freq)) * 0.06;
        } else {
          cloned.position.y = THREE.MathUtils.lerp(cloned.position.y, baseY, Math.min(1, dt * 10));
        }
        if (hitFlashTimer > 0) {
          hitFlashTimer = Math.max(0, hitFlashTimer - dt);
          const flash = hitFlashTimer > 0;
          for (const m of mats) {
            const mn = (m.name || '').toLowerCase();
            if (mn.includes('glow') || mn.includes('visor')) continue;
            m.emissive.setHex(flash ? 0xffedd5 : 0x000000);
            m.emissiveIntensity = flash ? 0.72 : 0;
          }
        }
      },
      flashHit: (duration = 0.14) => {
        hitFlashTimer = duration;
      },
      dispose: () => {
        mixer.stopAllAction();
      },
    };
  }

  const mesh = createMonsterMesh(fallbackKind, opts.primaryHex, opts.accentHex);
  return {
    group: mesh,
    isGlb: false,
    mixer: null,
    clips: {},
    currentClip: 'idle',
    play: () => undefined,
    playOneShot: () => undefined,
    update: () => undefined,
    flashHit: () => undefined,
    dispose: () => undefined,
  };
}
