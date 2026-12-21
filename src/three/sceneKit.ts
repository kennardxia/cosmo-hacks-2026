import * as THREE from 'three';
import type { HeroSkinId } from '../types';
import { HERO_SKIN_MAP } from '../config/skins';

export function flatMat(
  color: number,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: true,
    ...extra,
  });
}

export function createSkyGradientTexture(
  topHex: string,
  midHex: string,
  bottomHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.58, midHex);
    grad.addColorStop(1, bottomHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStylizedRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export function setupSunlitLighting(
  scene: THREE.Scene,
  opts?: {
    skyTop?: string;
    skyMid?: string;
    skyBottom?: string;
    fogColor?: number;
    fogDensity?: number;
    sunPos?: [number, number, number];
    shadowBounds?: number;
  }
): THREE.DirectionalLight {
  const skyTop = opts?.skyTop ?? '#2579C2';
  const skyMid = opts?.skyMid ?? '#6EC5F2';
  const skyBottom = opts?.skyBottom ?? '#FFE6B3';
  scene.background = createSkyGradientTexture(skyTop, skyMid, skyBottom);
  if (opts?.fogColor !== undefined) {
    scene.fog = new THREE.FogExp2(opts.fogColor, opts.fogDensity ?? 0.011);
  }

  const hemi = new THREE.HemisphereLight(0xdff4ff, 0x5c7c43, 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff6e0, 1.55);
  const [sx, sy, sz] = opts?.sunPos ?? [18, 30, 16];
  sun.position.set(sx, sy, sz);
  sun.castShadow = true;
  const b = opts?.shadowBounds ?? 24;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -b;
  sun.shadow.camera.right = b;
  sun.shadow.camera.top = b;
  sun.shadow.camera.bottom = -b;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x8be4ff, 0.38);
  rim.position.set(-16, 12, -14);
  scene.add(rim);

  return sun;
}

export function disposeScene(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        m.dispose();
      }
    }
  });
  if (scene.background instanceof THREE.Texture) {
    scene.background.dispose();
  }
  renderer.dispose();
}

export interface HeroRig {
  group: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  cape: THREE.Mesh;
  leftWing?: THREE.Mesh;
  rightWing?: THREE.Mesh;
}

/**
 * Builds an expressive stylized low-poly 3D Hero with articulated arms, legs,
 * custom headgear, weapon, cape, and optional wings.
 */
export function createHeroMesh(skinId: HeroSkinId, scale = 1): HeroRig {
  const spec = HERO_SKIN_MAP[skinId] ?? HERO_SKIN_MAP.knight;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const armorMat = flatMat(spec.armorHex, { metalness: 0.22, roughness: 0.52 });
  const trimMat = flatMat(spec.trimHex, { metalness: 0.45, roughness: 0.35 });
  const capeMat = flatMat(spec.capeHex, { side: THREE.DoubleSide, roughness: 0.85 });
  const skinMat = flatMat(spec.skinHex, { roughness: 0.8 });
  const visorMat = flatMat(spec.visorHex, {
    emissive: spec.headgear === 'visor' || spec.headgear === 'horns' ? spec.visorHex : 0x000000,
    emissiveIntensity: 0.55,
  });
  const bootMat = flatMat(0x2d2a26, { roughness: 0.8 });
  const weaponMat = flatMat(spec.weaponHex, {
    metalness: 0.6,
    roughness: 0.25,
    emissive: spec.headgear === 'wizard' || spec.headgear === 'visor' ? spec.weaponHex : 0x000000,
    emissiveIntensity: 0.35,
  });

  // Legs
  const legGeo = new THREE.BoxGeometry(0.24, 0.54, 0.24);
  legGeo.translate(0, -0.27, 0);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.18, 0.56, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.18, 0.56, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  // Torso armor
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.72, 0.44), armorMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Chest crest & belt
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.48), trimMat);
  belt.position.y = 0.62;
  body.add(belt);

  const chestBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), trimMat);
  chestBadge.position.set(0, 0.98, 0.24);
  chestBadge.scale.set(1, 1.2, 0.45);
  body.add(chestBadge);

  // Shoulder pauldrons
  const pauldronGeo = new THREE.DodecahedronGeometry(0.2, 0);
  const leftPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  leftPauldron.position.set(-0.46, 1.18, 0);
  leftPauldron.castShadow = true;
  body.add(leftPauldron);

  const rightPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  rightPauldron.position.set(0.46, 1.18, 0);
  rightPauldron.castShadow = true;
  body.add(rightPauldron);

  // Head + Helmet
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.5, 0.5), armorMat);
  head.position.y = 1.54;
  head.castShadow = true;
  body.add(head);

  // Faceplate / Visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), visorMat);
  visor.position.set(0, 1.54, 0.25);
  body.add(visor);

  // Expressive glowing eyes
  const eyeGeo = new THREE.BoxGeometry(0.08, 0.06, 0.04);
  const eyeMat = new THREE.MeshBasicMaterial({
    color: spec.headgear === 'visor' ? 0x7dd3fc : 0xfff8dc,
  });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.1, 1.55, 0.29);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.1, 1.55, 0.29);
  body.add(eyeL, eyeR);

  // Chin strip
  if (spec.headgear === 'hood' || spec.headgear === 'wizard') {
    const chin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.06), skinMat);
    chin.position.set(0, 1.38, 0.24);
    body.add(chin);
  }

  // Custom Headgear per Skin
  if (spec.headgear === 'plume') {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.44), capeMat);
    crest.position.set(0, 1.9, -0.04);
    crest.castShadow = true;
    body.add(crest);
  } else if (spec.headgear === 'hood') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.42, 5), capeMat);
    hood.position.set(0, 1.88, -0.08);
    hood.rotation.x = -0.35;
    hood.castShadow = true;
    body.add(hood);
  } else if (spec.headgear === 'wizard') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.07, 8), armorMat);
    brim.position.set(0, 1.8, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 7), armorMat);
    cone.position.set(0, 2.16, -0.05);
    cone.rotation.x = -0.18;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.1, 8), trimMat);
    band.position.set(0, 1.86, 0);
    body.add(brim, cone, band);
  } else if (spec.headgear === 'visor') {
    const antennaL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.05), trimMat);
    antennaL.position.set(-0.28, 1.82, -0.06);
    const antennaR = antennaL.clone();
    antennaR.position.x = 0.28;
    body.add(antennaL, antennaR);
  } else if (spec.headgear === 'crown') {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 6), trimMat);
    ring.position.set(0, 1.84, 0);
    body.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), trimMat);
      spike.position.set(Math.cos(a) * 0.22, 1.98, Math.sin(a) * 0.22);
      body.add(spike);
    }
  } else if (spec.headgear === 'horns') {
    const hornGeo = new THREE.ConeGeometry(0.11, 0.48, 5);
    const hL = new THREE.Mesh(hornGeo, trimMat);
    hL.position.set(-0.32, 1.9, -0.04);
    hL.rotation.z = 0.45;
    hL.rotation.x = -0.2;
    const hR = new THREE.Mesh(hornGeo, trimMat);
    hR.position.set(0.32, 1.9, -0.04);
    hR.rotation.z = -0.45;
    hR.rotation.x = -0.2;
    body.add(hL, hR);
  }

  // Cape
  const capeGeo = new THREE.BoxGeometry(0.58, 0.78, 0.06);
  capeGeo.translate(0, -0.39, 0);
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 1.24, -0.25);
  cape.rotation.x = 0.22;
  cape.castShadow = true;
  body.add(cape);

  // Optional Dragon Wings
  let leftWing: THREE.Mesh | undefined;
  let rightWing: THREE.Mesh | undefined;
  if (spec.hasWings) {
    const wingGeo = new THREE.BoxGeometry(0.85, 0.52, 0.06);
    wingGeo.translate(0.42, 0.1, 0);
    const wingMat = flatMat(0xf97316, { emissive: 0x9a3412, emissiveIntensity: 0.3 });
    rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.24, 1.1, -0.26);
    rightWing.rotation.y = -0.35;
    body.add(rightWing);

    const wingGeoL = new THREE.BoxGeometry(0.85, 0.52, 0.06);
    wingGeoL.translate(-0.42, 0.1, 0);
    leftWing = new THREE.Mesh(wingGeoL, wingMat);
    leftWing.position.set(-0.24, 1.1, -0.26);
    leftWing.rotation.y = 0.35;
    body.add(leftWing);
  }

  // Left Arm + Kite Shield
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.48, 1.12, 0);
  const armGeo = new THREE.BoxGeometry(0.2, 0.5, 0.2);
  armGeo.translate(0, -0.22, 0);
  const lArmMesh = new THREE.Mesh(armGeo, armorMat);
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);

  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.42), armorMat);
  shield.position.set(-0.1, -0.28, 0.12);
  const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.16), trimMat);
  shieldRim.position.set(-0.11, -0.26, 0.12);
  leftArm.add(shield, shieldRim);
  body.add(leftArm);

  // Right Arm + Sword / Sceptre
  const rightArm = new THREE.Group();
  rightArm.position.set(0.48, 1.12, 0);
  const rArmMesh = new THREE.Mesh(armGeo, armorMat);
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);

  const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.08), trimMat);
  hilt.position.set(0, -0.42, 0.2);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.88), weaponMat);
  blade.position.set(0, -0.42, 0.62);
  blade.castShadow = true;
  rightArm.add(hilt, blade);
  body.add(rightArm);

  group.scale.setScalar(scale);

  return { group, body, leftArm, rightArm, leftLeg, rightLeg, cape, leftWing, rightWing };
}

export function animateHeroRig(rig: HeroRig, t: number, moveSpeed = 1, airHeight = 0): void {
  const amp = Math.min(1, moveSpeed);
  const swing = Math.sin(t * 12) * 0.72 * amp;
  rig.leftLeg.rotation.x = swing;
  rig.rightLeg.rotation.x = -swing;
  rig.leftArm.rotation.x = -swing * 0.65;
  rig.rightArm.rotation.x = swing * 0.55 - 0.25;
  rig.body.position.y = airHeight > 0.05 ? 0 : Math.abs(Math.sin(t * 12)) * 0.1 * amp;
  rig.cape.rotation.x = 0.22 + amp * 0.35 + Math.sin(t * 10) * 0.09;
  if (rig.leftWing && rig.rightWing) {
    const flap = Math.sin(t * 7.5) * 0.35;
    rig.leftWing.rotation.y = 0.4 + flap;
    rig.rightWing.rotation.y = -0.4 - flap;
  }
}

export function createLowPolyTree(
  style: 'oak' | 'pine' | 'snowpine' | 'cactus' = 'pine',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  if (style === 'cactus') {
    const mat = flatMat(0x4d9a3e);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.8, 6), mat);
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.22), mat);
    arm1.position.set(0.35, 1.05, 0);
    const arm1Up = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.22), mat);
    arm1Up.position.set(0.58, 1.35, 0);
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.22), mat);
    arm2.position.set(-0.3, 0.78, 0);
    const arm2Up = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.22), mat);
    arm2Up.position.set(-0.48, 1.02, 0);
    g.add(trunk, arm1, arm1Up, arm2, arm2Up);
  } else if (style === 'oak') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.1, 6), flatMat(0x7c4d2b));
    trunk.position.y = 0.55;
    trunk.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), flatMat(0x419e3c));
    canopy.position.y = 1.6;
    canopy.castShadow = true;
    const cap2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 0), flatMat(0x55b848));
    cap2.position.set(0.36, 1.88, 0.22);
    g.add(trunk, canopy, cap2);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.9, 6), flatMat(0x6d4225));
    trunk.position.y = 0.45;
    trunk.castShadow = true;
    const leafCol = style === 'snowpine' ? 0x3b7d63 : 0x2e8540;
    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.3, 6), flatMat(leafCol));
    tier1.position.y = 1.32;
    tier1.castShadow = true;
    const tier2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 1.1, 6),
      flatMat(style === 'snowpine' ? 0xdbeafe : 0x3da14c)
    );
    tier2.position.y = 2.02;
    tier2.castShadow = true;
    const tier3 = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.8, 6),
      flatMat(style === 'snowpine' ? 0xf8fafc : 0x52bd59)
    );
    tier3.position.y = 2.6;
    g.add(trunk, tier1, tier2, tier3);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createCloudMesh(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe8f3fc,
    emissiveIntensity: 0.46,
    roughness: 0.92,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1.15],
    [-1.05, -0.15, 0.1, 0.82],
    [1.05, -0.1, -0.1, 0.88],
    [0.4, 0.4, 0.2, 0.72],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
    m.position.set(x, y, z);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createCastleKeep(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stone = flatMat(0xd6cfc2, { roughness: 0.85 });
  const darkStone = flatMat(0x948b7c, { roughness: 0.9 });
  const roof = flatMat(0xc84b31, { roughness: 0.65 });
  const gold = flatMat(0xf5b731, { metalness: 0.4, roughness: 0.35 });
  const wood = flatMat(0x6e4324, { roughness: 0.85 });

  // Main keep block
  const keep = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.5, 2.2), stone);
  keep.position.y = 1.25;
  keep.castShadow = true;
  keep.receiveShadow = true;
  g.add(keep);

  // Corner turrets
  const turretPos: [number, number][] = [
    [-1.35, -1.0],
    [1.35, -1.0],
    [-1.35, 1.0],
    [1.35, 1.0],
  ];
  for (const [tx, tz] of turretPos) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.6, 3.2, 7), darkStone);
    cyl.position.set(tx, 1.6, tz);
    cyl.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.25, 7), roof);
    cap.position.set(tx, 3.8, tz);
    cap.castShadow = true;
    g.add(cyl, cap);
  }

  // Central spire + flag
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 1.8, 8), stone);
  spire.position.y = 3.2;
  const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.6, 8), roof);
  spireRoof.position.y = 4.85;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 5), gold);
  pole.position.y = 5.9;
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.06), gold);
  flag.position.set(0.38, 6.22, 0);
  g.add(spire, spireRoof, pole, flag);

  // Wooden Gate
  const gate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.35, 0.16), wood);
  gate.position.set(0, 0.68, 1.12);
  g.add(gate);

  g.scale.setScalar(scale);
  return g;
}

export type MonsterVisualKind = 'slime' | 'goblin' | 'skeleton' | 'orc' | 'knight' | 'dragon' | 'boss';

export function createMonsterMesh(
  kind: MonsterVisualKind,
  primaryOverride?: number,
  secondaryOverride?: number
): THREE.Group {
  const g = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  if (kind === 'slime') {
    const body = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      flatMat(primaryOverride ?? 0x84cc16, { roughness: 0.35 })
    );
    body.scale.set(1.15, 0.82, 1.15);
    body.position.y = 0.44;
    body.castShadow = true;
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), flatMat(0x111827));
    eL.position.set(-0.18, 0.52, 0.48);
    const eR = eL.clone();
    eR.position.x = 0.18;
    g.add(body, eL, eR);
    return g;
  }

  if (kind === 'dragon') {
    const red = flatMat(primaryOverride ?? 0xb91c1c, { metalness: 0.18, roughness: 0.5 });
    const gold = flatMat(secondaryOverride ?? 0xf5b731, { metalness: 0.45 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.8), red);
    torso.position.y = 1.45;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 1.05), red);
    head.position.set(0, 2.0, 1.15);
    head.castShadow = true;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 5), gold);
    hornL.position.set(-0.32, 2.48, 0.85);
    hornL.rotation.x = -0.5;
    const hornR = hornL.clone();
    hornR.position.x = 0.32;
    const wGeo = new THREE.BoxGeometry(1.75, 0.12, 1.1);
    const wingL = new THREE.Mesh(wGeo, flatMat(0xdc2626));
    wingL.position.set(-1.35, 1.85, 0);
    wingL.rotation.z = 0.25;
    wingL.name = 'wingL';
    const wingR = new THREE.Mesh(wGeo, flatMat(0xdc2626));
    wingR.position.set(1.35, 1.85, 0);
    wingR.rotation.z = -0.25;
    wingR.name = 'wingR';
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), eyeMat);
    eL.position.set(-0.24, 2.1, 1.68);
    const eR = eL.clone();
    eR.position.x = 0.24;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.3, 5), red);
    tail.position.set(0, 1.3, -1.45);
    tail.rotation.x = -Math.PI / 2;
    g.add(torso, head, hornL, hornR, wingL, wingR, eL, eR, tail);
    return g;
  }

  const palette: Record<string, { body: number; accent: number; scale: number }> = {
    goblin: { body: 0x65a30d, accent: 0x713f12, scale: 0.78 },
    skeleton: { body: 0xe2e8f0, accent: 0x334155, scale: 0.88 },
    orc: { body: 0x3f6212, accent: 0x991b1b, scale: 1.15 },
    knight: { body: 0x475569, accent: 0xd97706, scale: 1.05 },
    boss: {
      body: primaryOverride ?? 0xc84b31,
      accent: secondaryOverride ?? 0xf5b731,
      scale: 1.75,
    },
  };
  const p = palette[kind] ?? palette.goblin;
  const bodyMat = flatMat(primaryOverride ?? p.body);
  const accMat = flatMat(secondaryOverride ?? p.accent, { metalness: 0.35 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.8, 0.56), bodyMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.54, 0.54), bodyMat);
  head.position.y = 1.4;
  head.castShadow = true;
  const eL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.05), eyeMat);
  eL.position.set(-0.14, 1.42, 0.28);
  const eR = eL.clone();
  eR.position.x = 0.14;

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), accMat);
  armL.position.set(-0.52, 0.78, 0.08);
  const armR = armL.clone();
  armR.position.x = 0.52;

  const club = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.18), accMat);
  club.position.set(0.56, 0.7, 0.42);
  club.rotation.x = 0.6;

  g.add(torso, head, eL, eR, armL, armR, club);

  if (kind === 'boss' || kind === 'orc') {
    const hL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 5), accMat);
    hL.position.set(-0.32, 1.78, 0);
    hL.rotation.z = 0.42;
    const hR = hL.clone();
    hR.position.x = 0.32;
    hR.rotation.z = -0.42;
    g.add(hL, hR);
  }
  if (kind === 'boss') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 6), flatMat(0xf5b731));
    crown.position.y = 1.78;
    g.add(crown);
  }

  g.scale.setScalar(p.scale);
  return g;
}

/**
 * Generates a high-contrast CanvasTexture for 3D Answer Gate billboards & signage.
 */
export function createGateSignTexture(
  letter: string,
  text: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  // Card background
  ctx.fillStyle = '#0F1B22';
  ctx.fillRect(0, 0, c.width, c.height);

  // Outer glow border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);

  // Top header badge with big letter A/B/C/D
  ctx.fillStyle = accentHex;
  ctx.fillRect(21, 21, c.width - 42, 108);

  ctx.fillStyle = '#0B1318';
  ctx.font = '800 78px "Fredoka", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, c.width / 2, 76);

  // Wrap answer text cleanly inside lower box
  ctx.fillStyle = '#F8FAFC';
  const maxWidth = c.width - 68;
  const words = text.split(/\s+/);
  const fontSize = text.length > 48 ? 26 : text.length > 26 ? 32 : 40;
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;

  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const visible = lines.slice(0, 5);
  const lineH = fontSize * 1.24;
  const startY = 148 + (c.height - 175 - visible.length * lineH) / 2 + fontSize * 0.55;
  for (let i = 0; i < visible.length; i++) {
    ctx.fillText(visible[i], c.width / 2, startY + i * lineH);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  rotSpeed: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

/**
 * Lightweight 3D voxel-spark burst & shockwave ring system shared across all 3D games.
 */
export class Particle3DSystem {
  private scene: THREE.Scene;
  private boxGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private ringGeo = new THREE.RingGeometry(0.75, 1.0, 24);
  private particles: BurstParticle[] = [];
  private rings: ShockRing[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.ringGeo.rotateX(-Math.PI / 2);
  }

  burst(
    pos: THREE.Vector3,
    colorHex: number,
    count = 14,
    speed = 7,
    scale = 1
  ): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.boxGeo, mat);
      m.position.copy(pos);
      m.scale.setScalar(scale * (0.65 + Math.random() * 0.75));
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.85);
      const vel = new THREE.Vector3(
        Math.cos(a) * spd,
        speed * (0.5 + Math.random() * 0.85),
        Math.sin(a) * spd
      );
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        rotSpeed: (Math.random() - 0.5) * 12,
      });
    }
  }

  shockwave(pos: THREE.Vector3, colorHex: number, maxRadius = 4, duration = 0.42): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const m = new THREE.Mesh(this.ringGeo, mat);
    m.position.set(pos.x, Math.max(0.08, pos.y), pos.z);
    m.scale.setScalar(0.2);
    this.scene.add(m);
    this.rings.push({ mesh: m, life: duration, maxLife: duration, maxRadius });
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotSpeed * dt;
      p.mesh.rotation.y += p.rotSpeed * dt;
      const t = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(t);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      const rad = 0.25 + prog * r.maxRadius;
      r.mesh.scale.setScalar(rad);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.85;
    }
  }

  dispose(): void {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    for (const r of this.rings) {
      this.scene.remove(r.mesh);
      (r.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];
    this.rings = [];
    this.boxGeo.dispose();
    this.ringGeo.dispose();
  }
}
