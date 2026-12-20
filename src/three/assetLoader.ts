import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { HeroSkinId } from '../types';
import { HERO_SKIN_MAP } from '../config/skins';
import { createHeroMesh, createMonsterMesh, flatMat, type HeroRig, type MonsterVisualKind } from './sceneKit';

export type ModelName =
  | 'build_pedestal'
  | 'tower_archer'
  | 'tower_ice'
  | 'tower_cannon'
  | 'tower_lightning'
  | 'castle_keep'
  | 'spawn_portal'
  | 'crystal_shrine'
  | 'prop_tree_pine'
  | 'prop_cactus'
  | 'prop_rock'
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

/**
 * Preloads a list of .glb models in parallel (safe to call on mount).
 */
export function preloadModels(names: ModelName[]): Promise<void> {
  return Promise.all(names.map((n) => loadGlbTemplate(n))).then(() => undefined);
}

/**
 * Clones a static Sculta .glb model, centers X/Z, rests bottom cleanly on y = 0,
 * and normalizes height if targetHeight is provided.
 */
export async function instantiateStaticModel(
  name: ModelName,
  targetHeight?: number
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

  // Measure bounds & normalize to ground y = 0
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = targetHeight && size.y > 0.001 ? targetHeight / size.y : 1;
  clone.scale.setScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  wrapper.add(clone);
  return wrapper;
}

export interface AnimatedActor {
  group: THREE.Group;
  isGlb: boolean;
  mixer: THREE.AnimationMixer | null;
  clips: Record<string, THREE.AnimationAction>;
  currentClip: string;
  fallbackHeroRig?: HeroRig;
  wingAttachments?: { left: THREE.Object3D; right: THREE.Object3D };
  play: (name: string, fadeSec?: number) => void;
  update: (dt: number, elapsed?: number, moveSpeed?: number, airY?: number) => void;
  flashHit: (duration?: number) => void;
  dispose: () => void;
}

function attachHeroSkinExtras(root: THREE.Object3D, skinId: HeroSkinId): {
  left: THREE.Object3D;
  right: THREE.Object3D;
} | undefined {
  const spec = HERO_SKIN_MAP[skinId] ?? HERO_SKIN_MAP.knight;
  const trimMat = flatMat(spec.trimHex, { metalness: 0.45, roughness: 0.32 });
  const armorMat = flatMat(spec.armorHex, { metalness: 0.25, roughness: 0.5 });
  const capeMat = flatMat(spec.capeHex, { roughness: 0.8 });

  let headBone: THREE.Object3D | null = null;
  let chestBone: THREE.Object3D | null = null;
  root.traverse((obj) => {
    const n = obj.name.toLowerCase();
    if (!headBone && n.includes('head')) headBone = obj;
    if (!chestBone && (n.includes('chest') || n.includes('spine'))) chestBone = obj;
  });

  const headHost: THREE.Object3D = headBone ?? root;
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, headBone ? 0.14 : 1.78, 0);

  if (spec.headgear === 'plume') {
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.32), capeMat);
    plume.position.set(0, 0.12, -0.02);
    hatGroup.add(plume);
  } else if (spec.headgear === 'hood') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 5), capeMat);
    hood.position.set(0, 0.12, -0.04);
    hatGroup.add(hood);
  } else if (spec.headgear === 'wizard') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.05, 8), armorMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.48, 7), armorMat);
    cone.position.set(0, 0.24, -0.03);
    cone.rotation.x = -0.15;
    hatGroup.add(brim, cone);
  } else if (spec.headgear === 'visor') {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.08, 0.26),
      flatMat(spec.trimHex, { emissive: spec.trimHex, emissiveIntensity: 0.7 })
    );
    band.position.set(0, 0.02, 0.06);
    hatGroup.add(band);
  } else if (spec.headgear === 'crown') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 6), trimMat);
    crown.position.set(0, 0.12, 0);
    hatGroup.add(crown);
  } else if (spec.headgear === 'horns') {
    const hGeo = new THREE.ConeGeometry(0.06, 0.32, 5);
    const hL = new THREE.Mesh(hGeo, trimMat);
    hL.position.set(-0.18, 0.14, 0);
    hL.rotation.z = 0.48;
    const hR = hL.clone();
    hR.position.x = 0.18;
    hR.rotation.z = -0.48;
    hatGroup.add(hL, hR);
  }
  headHost.add(hatGroup);

  if (spec.hasWings) {
    const wingMat = flatMat(0xf97316, { emissive: 0x9a3412, emissiveIntensity: 0.35 });
    const wGeoR = new THREE.BoxGeometry(0.68, 0.42, 0.05);
    wGeoR.translate(0.34, 0.08, 0);
    const wR = new THREE.Mesh(wGeoR, wingMat);
    wR.position.set(0.16, chestBone ? 0.05 : 1.18, -0.18);
    wR.rotation.y = -0.35;

    const wGeoL = new THREE.BoxGeometry(0.68, 0.42, 0.05);
    wGeoL.translate(-0.34, 0.08, 0);
    const wL = new THREE.Mesh(wGeoL, wingMat);
    wL.position.set(-0.16, chestBone ? 0.05 : 1.18, -0.18);
    wL.rotation.y = 0.35;

    const host: THREE.Object3D = chestBone ?? root;
    host.add(wL, wR);
    return { left: wL, right: wR };
  }
  return undefined;
}

function applyTintToRig(
  root: THREE.Object3D,
  primaryHex: number,
  accentHex: number,
  capeHex?: number
): THREE.MeshStandardMaterial[] {
  const mats: THREE.MeshStandardMaterial[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const n = mesh.name.toLowerCase();
    const isCape = n.includes('cape') || n.includes('cloth');
    const isWeapon =
      n.includes('sword') ||
      n.includes('blade') ||
      n.includes('shield') ||
      n.includes('axe') ||
      n.includes('weapon') ||
      n.includes('horn');

    const mat = flatMat(
      isCape && capeHex !== undefined ? capeHex : isWeapon ? accentHex : primaryHex,
      {
        metalness: isWeapon ? 0.55 : isCape ? 0.05 : 0.24,
        roughness: isWeapon ? 0.3 : isCape ? 0.85 : 0.55,
        side: isCape ? THREE.DoubleSide : THREE.FrontSide,
      }
    );
    mesh.material = mat;
    mats.push(mat);
  });
  return mats;
}

/**
 * Instantiates a rigged BoneDry .glb Hero (with 6 skin palettes, headgear, wings, and AnimationMixer)
 * or falls back seamlessly to procedural Three.js HeroRig if loading fails.
 */
export async function instantiateHeroActor(
  skinId: HeroSkinId,
  targetHeight = 1.9
): Promise<AnimatedActor> {
  const spec = HERO_SKIN_MAP[skinId] ?? HERO_SKIN_MAP.knight;
  const gltf = await loadGlbTemplate('hero_knight');

  if (gltf) {
    const group = new THREE.Group();
    const cloned = SkeletonUtils.clone(gltf.scene);

    const clonedMats = applyTintToRig(cloned, spec.armorHex, spec.trimHex, spec.capeHex);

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

    const play = (name: string, fadeSec = 0.14) => {
      const targetKey =
        clips[name.toLowerCase()]
          ? name.toLowerCase()
          : clips.idle
            ? 'idle'
            : Object.keys(clips)[0];
      if (!targetKey || targetKey === currentClip) return;
      const next = clips[targetKey];
      const prev = currentClip ? clips[currentClip] : null;
      next.reset();
      next.play();
      if (prev && prev !== next) {
        prev.crossFadeTo(next, fadeSec, false);
      }
      currentClip = targetKey;
    };

    play('idle', 0.01);

    return {
      group,
      isGlb: true,
      mixer,
      clips,
      currentClip,
      wingAttachments: wings,
      play,
      update: (dt, elapsed = 0) => {
        mixer.update(dt);
        if (wings) {
          const flap = Math.sin(elapsed * 7.5) * 0.34;
          wings.left.rotation.y = 0.35 + flap;
          wings.right.rotation.y = -0.35 - flap;
        }
        if (hitFlashTimer > 0) {
          hitFlashTimer = Math.max(0, hitFlashTimer - dt);
          const flash = hitFlashTimer > 0;
          for (const m of clonedMats) {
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

  // Procedural fallback (never stalls!)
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
    update: (_dt, elapsed = 0, moveSpeed = 0.25, airY = 0) => {
      const spd = fallbackState === 'run' ? Math.max(1, moveSpeed) : 0.2;
      const amp = Math.min(1.2, spd);
      const swing = Math.sin(elapsed * 12) * 0.7 * amp;
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      rig.leftArm.rotation.x = -swing * 0.6;
      rig.rightArm.rotation.x = fallbackState === 'attack' ? -1.4 : swing * 0.5 - 0.2;
      rig.body.position.y = airY > 0.05 ? 0 : Math.abs(Math.sin(elapsed * 12)) * 0.08 * amp;
      if (fallbackState === 'fall') {
        rig.body.rotation.x = 1.25;
      } else {
        rig.body.rotation.x = 0;
      }
    },
    flashHit: () => undefined,
    dispose: () => undefined,
  };
}

/**
 * Instantiates a rigged BoneDry enemy or Boss .glb (or procedural fallback).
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
    if (opts.keepOriginalMaterials) {
      cloned.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh) return;
        m.castShadow = true;
        m.receiveShadow = true;
        if (m.material && !Array.isArray(m.material)) {
          m.material = m.material.clone();
          if (m.material instanceof THREE.MeshStandardMaterial) {
            mats.push(m.material);
          }
        }
      });
    } else if (opts.primaryHex !== undefined) {
      mats = applyTintToRig(
        cloned,
        opts.primaryHex,
        opts.accentHex ?? 0xf5b731,
        opts.capeHex ?? opts.primaryHex
      );
    }

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0.01 ? opts.targetHeight / size.y : 1;
    cloned.scale.setScalar(s);
    cloned.position.y = modelName === 'enemy_dragon' ? 0.65 : -box.min.y * s;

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

    const play = (name: string, fadeSec = 0.14) => {
      const key =
        clips[name.toLowerCase()]
          ? name.toLowerCase()
          : Object.keys(clips)[0];
      if (!key || key === currentClip) return;
      const next = clips[key];
      const prev = currentClip ? clips[currentClip] : null;
      next.reset();
      next.play();
      if (prev && prev !== next) prev.crossFadeTo(next, fadeSec, false);
      currentClip = key;
    };

    play(opts.defaultClip ?? Object.keys(clips)[0] ?? 'idle', 0.01);

    return {
      group,
      isGlb: true,
      mixer,
      clips,
      currentClip,
      play,
      update: (dt) => {
        mixer.update(dt);
        if (hitFlashTimer > 0) {
          hitFlashTimer = Math.max(0, hitFlashTimer - dt);
          const flash = hitFlashTimer > 0;
          for (const m of mats) {
            m.emissive.setHex(flash ? 0xffedd5 : 0x000000);
            m.emissiveIntensity = flash ? 0.75 : 0;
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

  // Procedural fallback
  const mesh = createMonsterMesh(fallbackKind, opts.primaryHex, opts.accentHex);
  return {
    group: mesh,
    isGlb: false,
    mixer: null,
    clips: {},
    currentClip: 'idle',
    play: () => undefined,
    update: (_dt, elapsed = 0) => {
      const wl = mesh.getObjectByName('wingL');
      const wr = mesh.getObjectByName('wingR');
      if (wl && wr) {
        const flap = Math.sin(elapsed * 8) * 0.45;
        wl.rotation.z = 0.25 + flap;
        wr.rotation.z = -0.25 - flap;
      }
    },
    flashHit: () => undefined,
    dispose: () => undefined,
  };
}
