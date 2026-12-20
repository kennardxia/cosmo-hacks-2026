import * as THREE from 'three';
import {
  ENEMY_STATS,
  STARTING_GOLD,
  STARTING_LIVES,
  TD_BIOME_MAP,
  TOTAL_WAVES,
  TOWER_SPECS,
  WAVE_DEFS,
} from './constants';
import type { BiomeConfig, BiomeId, EnemyKind, TargetMode, TowerKind } from './constants';
import {
  Particle3DSystem,
  createCastleKeep,
  createCloudMesh,
  createLowPolyTree,
  createMonsterMesh,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../../three/sceneKit';
import { sfx } from '../../utils/audio';

export interface SelectedTowerInfo {
  padIndex: number;
  kind: TowerKind;
  level: 1 | 2 | 3;
  damage: number;
  range: number;
  fireRate: number;
  upgradeCost: number;
  nextDamage?: number;
  nextRange?: number;
  sellRefund: number;
  targetMode: TargetMode;
  kills: number;
}

export interface Td3DSnapshot {
  biomeId: BiomeId;
  biomeName: string;
  gold: number;
  lives: number;
  wave: number;
  totalWaves: number;
  waveActive: boolean;
  waveLabel: string;
  isBossWave: boolean;
  enemiesRemaining: number;
  activeBoss: { name: string; hp: number; maxHp: number } | null;
  score: number;
  paused: boolean;
  speed: 1 | 2;
  meteorCharges: number;
  meteorAiming: boolean;
  gameOver: boolean;
  victory: boolean;
  selectedTower: SelectedTowerInfo | null;
}

interface TowerInst {
  padIndex: number;
  kind: TowerKind;
  level: 1 | 2 | 3;
  x: number;
  z: number;
  cooldown: number;
  totalSpent: number;
  targetMode: TargetMode;
  kills: number;
  group: THREE.Group;
  turret: THREE.Object3D;
}

interface EnemyInst {
  id: number;
  kind: EnemyKind;
  name: string;
  hp: number;
  maxHp: number;
  speed: number;
  reward: number;
  livesCost: number;
  pathIdx: number;
  x: number;
  z: number;
  progress: number;
  slowTimer: number;
  slowFactor: number;
  hitFlash: number;
  group: THREE.Group;
  hpBarFg: THREE.Mesh;
}

interface ProjectileInst {
  kind: TowerKind;
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  pos: THREE.Vector3;
  target: EnemyInst;
  speed: number;
  damage: number;
  splashRadius: number;
  slowFactor: number;
  arcHeight: number;
  t: number;
}

interface LightningArc {
  line: THREE.Line;
  life: number;
}

interface MeteorDrop {
  mesh: THREE.Mesh;
  target: THREE.Vector3;
  progress: number;
}

export class Td3DEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particles: Particle3DSystem;
  private biome: BiomeConfig;

  private onSnap: (snap: Td3DSnapshot) => void;
  private onEnd: (snap: Td3DSnapshot) => void;

  // Orbit Camera
  private camYaw = 0.0;
  private camPitch = 0.78;
  private camDist = 26;
  private rightDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private shake = 0;

  // Raycasting & Interactive Visuals
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private padMeshes: THREE.Mesh[] = [];
  private groundPlane: THREE.Mesh;
  private hoverRing: THREE.Mesh;
  private rangeCircle: THREE.Mesh;
  private meteorReticle: THREE.Mesh;

  // Game State
  private gold = STARTING_GOLD;
  private lives = STARTING_LIVES;
  private wave = 0;
  private waveActive = false;
  private score = 0;
  private paused = false;
  private quizPaused = false;
  private speed: 1 | 2 = 1;
  private buildKind: TowerKind = 'archer';
  private selectedPadIndex: number | null = null;
  private meteorCharges = 0;
  private meteorAiming = false;
  private gameOver = false;
  private victory = false;

  private towers: TowerInst[] = [];
  private enemies: EnemyInst[] = [];
  private projectiles: ProjectileInst[] = [];
  private arcs: LightningArc[] = [];
  private meteors: MeteorDrop[] = [];
  private clouds: THREE.Group[] = [];
  private spawnQueue: { kind: EnemyKind; delay: number }[] = [];
  private spawnTimer = 0;
  private nextEnemyId = 1;

  private raf = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapAcc = 0;
  private ro: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement,
    biomeId: BiomeId,
    onSnap: (snap: Td3DSnapshot) => void,
    onEnd: (snap: Td3DSnapshot) => void
  ) {
    this.canvas = canvas;
    this.biome = TD_BIOME_MAP[biomeId];
    this.onSnap = onSnap;
    this.onEnd = onEnd;

    this.renderer = createStylizedRenderer(canvas);
    this.scene = new THREE.Scene();
    setupSunlitLighting(this.scene, {
      skyTop: this.biome.skyTop,
      skyMid: this.biome.skyMid,
      skyBottom: this.biome.skyBottom,
      fogColor: this.biome.fogColor,
      fogDensity: 0.011,
      sunPos: [18, 32, 16],
      shadowBounds: 26,
    });

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 160);
    this.particles = new Particle3DSystem(this.scene);

    this.groundPlane = this.buildWorldEnvironment();

    // Hover ring + Range indicator + Meteor reticle
    const ringGeo = new THREE.RingGeometry(0.95, 1.28, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.hoverRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    this.hoverRing.position.y = 0.22;
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);

    const rangeGeo = new THREE.RingGeometry(0.94, 1.0, 40);
    rangeGeo.rotateX(-Math.PI / 2);
    this.rangeCircle = new THREE.Mesh(
      rangeGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.5,
      })
    );
    this.rangeCircle.position.y = 0.16;
    this.rangeCircle.visible = false;
    this.scene.add(this.rangeCircle);

    const metGeo = new THREE.RingGeometry(2.7, 3.2, 32);
    metGeo.rotateX(-Math.PI / 2);
    this.meteorReticle = new THREE.Mesh(
      metGeo,
      new THREE.MeshBasicMaterial({
        color: 0xef5b3b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.meteorReticle.position.y = 0.25;
    this.meteorReticle.visible = false;
    this.scene.add(this.meteorReticle);

    this.bindEvents();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) this.ro.observe(canvas.parentElement);

    this.emitSnap();
  }

  private buildWorldEnvironment(): THREE.Mesh {
    const b = this.biome;

    // Main sunlit 3D terrain slab
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(34, 2.2, 23),
      flatMat(b.groundHex, { roughness: 0.85 })
    );
    slab.position.y = -1.1;
    slab.receiveShadow = true;
    this.scene.add(slab);

    // Underside cliff rock
    const cliff = new THREE.Mesh(
      new THREE.BoxGeometry(32.8, 3.4, 21.8),
      flatMat(b.cliffHex, { roughness: 0.95 })
    );
    cliff.position.y = -3.8;
    this.scene.add(cliff);

    // Optional sparkling river across valley
    if (b.riverZ !== undefined) {
      const river = new THREE.Mesh(
        new THREE.BoxGeometry(34.2, 0.12, 2.4),
        flatMat(b.waterHex, {
          roughness: 0.18,
          metalness: 0.15,
          emissive: 0x0284c7,
          emissiveIntensity: 0.22,
        })
      );
      river.position.set(0, 0.02, b.riverZ);
      this.scene.add(river);
    }

    // Winding 3D stone/dirt road segments
    const roadMat = flatMat(b.roadHex, { roughness: 0.9 });
    const edgeMat = flatMat(b.roadEdgeHex, { roughness: 0.92 });
    for (let i = 0; i < b.path.length - 1; i++) {
      const a = b.path[i];
      const c = b.path[i + 1];
      const dx = c.x - a.x;
      const dz = c.z - a.z;
      const len = Math.hypot(dx, dz) + 1.8;
      const angle = Math.atan2(dx, dz);

      const edge = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, len + 0.3), edgeMat);
      edge.position.set((a.x + c.x) / 2, 0.04, (a.z + c.z) / 2);
      edge.rotation.y = angle;
      edge.receiveShadow = true;
      this.scene.add(edge);

      const road = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, len), roadMat);
      road.position.set((a.x + c.x) / 2, 0.06, (a.z + c.z) / 2);
      road.rotation.y = angle;
      road.receiveShadow = true;
      this.scene.add(road);
    }

    // Wooden bridges where path crosses riverZ = 0
    if (b.riverZ !== undefined) {
      const bridgeMat = flatMat(0x8c562b, { roughness: 0.85 });
      for (const bx of [-7, 0, 7]) {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 3.0), bridgeMat);
        deck.position.set(bx, 0.16, 0);
        deck.castShadow = true;
        deck.receiveShadow = true;
        this.scene.add(deck);
      }
    }

    // Enemy Spawn Archway Gate at start of path
    const startPt = b.path[0];
    const portalGroup = new THREE.Group();
    const pillarMat = flatMat(0x334155);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 0.65), pillarMat);
    p1.position.set(0, 1.4, -1.1);
    const p2 = p1.clone();
    p2.position.z = 1.1;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 3.0), flatMat(0x991b1b));
    beam.position.set(0, 2.85, 0);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 2.2, 1.8),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.65 })
    );
    glow.position.set(0, 1.2, 0);
    portalGroup.add(p1, p2, beam, glow);
    portalGroup.position.set(startPt.x, 0, startPt.z);
    this.scene.add(portalGroup);

    // Friendly 3D Castle Keep at end of path
    const endPt = b.path[b.path.length - 1];
    const castle = createCastleKeep(0.82);
    castle.position.set(endPt.x + 1.0, 0, endPt.z);
    castle.rotation.y = -Math.PI / 2;
    this.scene.add(castle);

    // 12 Raised 3D Stone Build Pedestals
    const padGeo = new THREE.CylinderGeometry(1.02, 1.18, 0.26, 8);
    const padMat = flatMat(0xc4bba8, { roughness: 0.82 });
    const runeMat = flatMat(0x64748b, { roughness: 0.7 });
    b.buildPads.forEach((pad, idx) => {
      const m = new THREE.Mesh(padGeo, padMat.clone());
      m.position.set(pad.x, 0.13, pad.z);
      m.receiveShadow = true;
      m.castShadow = true;
      m.userData = { padIndex: idx };
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.05, 8), runeMat);
      inner.position.y = 0.14;
      m.add(inner);
      this.scene.add(m);
      this.padMeshes.push(m);
    });

    // Stylized 3D Trees / Cacti
    for (const [tx, tz, sc] of b.trees) {
      const tree = createLowPolyTree(b.treeStyle, sc);
      tree.position.set(tx, 0, tz);
      tree.rotation.y = tx * 0.7;
      this.scene.add(tree);
    }

    // Floating sunlit clouds
    for (let i = 0; i < 6; i++) {
      const cl = createCloudMesh(1.15 + (i % 3) * 0.35);
      cl.position.set(-22 + i * 9, 10.5 + (i % 2) * 2.2, -16 - (i % 3) * 4);
      this.scene.add(cl);
      this.clouds.push(cl);
    }

    return slab;
  }

  private buildTowerMesh(kind: TowerKind, level: 1 | 2 | 3): { group: THREE.Group; turret: THREE.Object3D } {
    const group = new THREE.Group();
    const stone = flatMat(0xd1c7b7);
    const dark = flatMat(0x475569, { metalness: 0.35 });
    const gold = flatMat(0xf5b731, { metalness: 0.45, roughness: 0.35 });
    const spec = TOWER_SPECS[kind];
    const acc = flatMat(spec.accentNum, {
      emissive: kind === 'ice' || kind === 'lightning' ? spec.accentNum : 0x000000,
      emissiveIntensity: 0.38,
    });

    // Base plinth scales slightly taller per level
    const h = 1.05 + level * 0.34;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, h, 7), stone);
    base.position.y = h / 2 + 0.24;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Level crown bands
    for (let lv = 1; lv < level; lv++) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.14, 7), gold);
      band.position.y = 0.55 + lv * 0.44;
      group.add(band);
    }

    const turret = new THREE.Group();
    turret.position.y = h + 0.38;
    group.add(turret);

    if (kind === 'archer') {
      const platform = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 1.15), flatMat(0x8c562b));
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.85, 4), acc);
      roof.position.y = 0.85;
      roof.rotation.y = Math.PI / 4;
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.18), gold);
      bow.position.set(0, 0.32, 0.38);
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.85), dark);
      bolt.position.set(0, 0.34, 0.28);
      turret.add(platform, roof, bow, bolt);
    } else if (kind === 'ice') {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 + level * 0.08, 0), acc);
      crystal.position.y = 0.55;
      crystal.scale.set(0.85, 1.45, 0.85);
      crystal.castShadow = true;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 6, 16), flatMat(0xe0f2fe));
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.2;
      turret.add(crystal, halo);
    } else if (kind === 'cannon') {
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.42, 8), dark);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.25, 8), dark);
      barrel.rotation.x = Math.PI / 2 - 0.18;
      barrel.position.set(0, 0.28, 0.45);
      barrel.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 6, 12), acc);
      rim.position.set(0, 0.4, 1.05);
      turret.add(mount, barrel, rim);
    } else {
      const coilBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.5, 8), dark);
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.08, 6, 14), gold);
      ring1.rotation.x = Math.PI / 2;
      ring1.position.y = 0.45;
      const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38 + level * 0.06, 0), acc);
      orb.position.y = 0.92;
      turret.add(coilBase, ring1, orb);
    }

    return { group, turret };
  }

  private bindEvents(): void {
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private updateRay(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.button === 2 || e.shiftKey) {
      this.rightDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }

    this.updateRay(e.clientX, e.clientY);

    if (this.meteorAiming && this.meteorCharges > 0) {
      const hits = this.raycaster.intersectObject(this.groundPlane);
      if (hits.length > 0) {
        this.launchMeteorAt(hits[0].point);
      }
      return;
    }

    const padHits = this.raycaster.intersectObjects(this.padMeshes, true);
    if (padHits.length > 0) {
      let obj: THREE.Object3D | null = padHits[0].object;
      while (obj && obj.userData.padIndex === undefined) obj = obj.parent;
      if (obj && typeof obj.userData.padIndex === 'number') {
        this.handlePadClick(obj.userData.padIndex);
      }
    } else {
      this.selectedPadIndex = null;
      this.rangeCircle.visible = false;
      this.emitSnap();
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.rightDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.008;
      this.camPitch = Math.max(0.45, Math.min(1.22, this.camPitch + dy * 0.006));
      return;
    }

    this.updateRay(e.clientX, e.clientY);

    if (this.meteorAiming && this.meteorCharges > 0) {
      const hits = this.raycaster.intersectObject(this.groundPlane);
      if (hits.length > 0) {
        this.meteorReticle.visible = true;
        this.meteorReticle.position.set(hits[0].point.x, 0.25, hits[0].point.z);
      }
      this.hoverRing.visible = false;
      return;
    }

    this.meteorReticle.visible = false;
    const padHits = this.raycaster.intersectObjects(this.padMeshes, true);
    if (padHits.length > 0) {
      let obj: THREE.Object3D | null = padHits[0].object;
      while (obj && obj.userData.padIndex === undefined) obj = obj.parent;
      if (obj && typeof obj.userData.padIndex === 'number') {
        const pad = this.biome.buildPads[obj.userData.padIndex];
        this.hoverRing.position.set(pad.x, 0.28, pad.z);
        this.hoverRing.visible = true;
        this.canvas.style.cursor = 'pointer';
        return;
      }
    }
    this.hoverRing.visible = false;
    this.canvas.style.cursor = this.meteorAiming ? 'crosshair' : 'default';
  };

  private onPointerUp = () => {
    this.rightDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.camDist = Math.max(16, Math.min(36, this.camDist + e.deltaY * 0.014));
  };

  private handlePadClick(padIndex: number): void {
    const existing = this.towers.find((t) => t.padIndex === padIndex);
    if (existing) {
      this.selectedPadIndex = padIndex;
      const stat = TOWER_SPECS[existing.kind].levels[existing.level - 1];
      this.rangeCircle.position.set(existing.x, 0.22, existing.z);
      this.rangeCircle.scale.setScalar(stat.range);
      this.rangeCircle.visible = true;
      sfx.click();
      this.emitSnap();
      return;
    }

    const spec = TOWER_SPECS[this.buildKind];
    if (this.gold < spec.cost) {
      sfx.wrong();
      return;
    }

    const pad = this.biome.buildPads[padIndex];
    const { group, turret } = this.buildTowerMesh(this.buildKind, 1);
    group.position.set(pad.x, 0, pad.z);
    this.scene.add(group);

    this.gold -= spec.cost;
    this.towers.push({
      padIndex,
      kind: this.buildKind,
      level: 1,
      x: pad.x,
      z: pad.z,
      cooldown: 0,
      totalSpent: spec.cost,
      targetMode: 'first',
      kills: 0,
      group,
      turret,
    });
    this.selectedPadIndex = padIndex;
    this.rangeCircle.position.set(pad.x, 0.22, pad.z);
    this.rangeCircle.scale.setScalar(spec.levels[0].range);
    this.rangeCircle.visible = true;
    this.particles.burst(new THREE.Vector3(pad.x, 0.8, pad.z), spec.accentNum, 14, 5, 0.8);
    sfx.build();
    this.emitSnap();
  }

  // Public Controls
  orbitBy(deltaYaw: number): void {
    this.camYaw += deltaYaw;
  }

  setBuildKind(kind: TowerKind): void {
    this.buildKind = kind;
    this.meteorAiming = false;
    this.meteorReticle.visible = false;
    this.emitSnap();
  }

  toggleMeteorAim(): void {
    if (this.meteorCharges <= 0) return;
    this.meteorAiming = !this.meteorAiming;
    if (!this.meteorAiming) this.meteorReticle.visible = false;
    sfx.click();
    this.emitSnap();
  }

  private launchMeteorAt(point: THREE.Vector3): void {
    this.meteorCharges -= 1;
    this.meteorAiming = false;
    this.meteorReticle.visible = false;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.15, 0),
      flatMat(0xf97316, { emissive: 0xdc2626, emissiveIntensity: 0.75 })
    );
    rock.position.set(point.x - 5, 19, point.z - 4);
    rock.castShadow = true;
    this.scene.add(rock);
    this.meteors.push({ mesh: rock, target: new THREE.Vector3(point.x, 0.3, point.z), progress: 0 });
    sfx.meteor();
    this.emitSnap();
  }

  upgradeSelected(): void {
    if (this.selectedPadIndex === null) return;
    const t = this.towers.find((tw) => tw.padIndex === this.selectedPadIndex);
    if (!t || t.level >= 3) return;
    const curStat = TOWER_SPECS[t.kind].levels[t.level - 1];
    if (this.gold < curStat.upgradeCost) {
      sfx.wrong();
      return;
    }

    this.gold -= curStat.upgradeCost;
    t.totalSpent += curStat.upgradeCost;
    t.level = (t.level + 1) as 2 | 3;

    this.scene.remove(t.group);
    const rebuilt = this.buildTowerMesh(t.kind, t.level);
    rebuilt.group.position.set(t.x, 0, t.z);
    this.scene.add(rebuilt.group);
    t.group = rebuilt.group;
    t.turret = rebuilt.turret;

    const newStat = TOWER_SPECS[t.kind].levels[t.level - 1];
    this.rangeCircle.scale.setScalar(newStat.range);
    this.particles.burst(new THREE.Vector3(t.x, 1.8, t.z), 0xfde047, 18, 6.5, 0.9);
    sfx.upgrade();
    this.emitSnap();
  }

  cycleSelectedTarget(): void {
    if (this.selectedPadIndex === null) return;
    const t = this.towers.find((tw) => tw.padIndex === this.selectedPadIndex);
    if (!t) return;
    const order: TargetMode[] = ['first', 'strong', 'close'];
    t.targetMode = order[(order.indexOf(t.targetMode) + 1) % order.length];
    sfx.click();
    this.emitSnap();
  }

  sellSelected(): void {
    if (this.selectedPadIndex === null) return;
    const idx = this.towers.findIndex((tw) => tw.padIndex === this.selectedPadIndex);
    if (idx === -1) return;
    const t = this.towers[idx];
    const refund = Math.round(t.totalSpent * 0.7);
    this.gold += refund;
    this.scene.remove(t.group);
    this.towers.splice(idx, 1);
    this.selectedPadIndex = null;
    this.rangeCircle.visible = false;
    this.particles.burst(new THREE.Vector3(t.x, 0.8, t.z), 0xf5b731, 12, 5, 0.75);
    sfx.coin();
    this.emitSnap();
  }

  startNextWave(): void {
    if (this.waveActive || this.gameOver || this.wave >= TOTAL_WAVES) return;
    this.wave += 1;
    const def = WAVE_DEFS[this.wave - 1];
    this.spawnQueue = [];
    for (const sp of def.spawns) {
      for (let i = 0; i < sp.count; i++) {
        this.spawnQueue.push({ kind: sp.kind, delay: sp.interval });
      }
    }
    this.spawnTimer = 0.2;
    this.waveActive = true;
    sfx.click();
    this.emitSnap();
  }

  addQuizReward(gold: number, pts: number, meteorEarned = false): void {
    this.gold += gold;
    this.score += pts;
    if (meteorEarned) this.meteorCharges += 1;
    this.emitSnap();
  }

  setQuizPaused(v: boolean): void {
    this.quizPaused = v;
  }

  togglePause(): void {
    this.paused = !this.paused;
    this.emitSnap();
  }

  toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    sfx.click();
    this.emitSnap();
  }

  private spawnEnemy(kind: EnemyKind): void {
    const base = ENEMY_STATS[kind];
    const waveScale = 1 + (this.wave - 1) * 0.16;
    const maxHp = Math.round(base.hp * waveScale);
    const mesh = createMonsterMesh(kind);
    const p0 = this.biome.path[0];
    mesh.position.set(p0.x, 0.12, p0.z);

    // Floating 3D HP bar above enemy
    const barY = kind === 'dragon' ? 3.2 : 2.25;
    const barW = kind === 'dragon' ? 2.1 : 1.15;
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    bg.position.set(0, barY, 0);
    const fg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW - 0.06, 0.12),
      new THREE.MeshBasicMaterial({ color: kind === 'dragon' ? 0xf59e0b : 0x22c55e, side: THREE.DoubleSide })
    );
    fg.position.set(0, barY, 0.02);
    mesh.add(bg, fg);
    this.scene.add(mesh);

    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      name: base.name,
      hp: maxHp,
      maxHp,
      speed: base.speed,
      reward: base.reward,
      livesCost: base.livesCost,
      pathIdx: 0,
      x: p0.x,
      z: p0.z,
      progress: 0,
      slowTimer: 0,
      slowFactor: 1,
      hitFlash: 0,
      group: mesh,
      hpBarFg: fg,
    });
  }

  private damageEnemy(enemy: EnemyInst, dmg: number, killerTower?: TowerInst): void {
    if (enemy.hp <= 0) return;
    enemy.hp -= dmg;
    enemy.hitFlash = 0.12;
    const ratio = Math.max(0.001, enemy.hp / enemy.maxHp);
    enemy.hpBarFg.scale.x = ratio;

    if (enemy.hp <= 0) {
      if (killerTower) killerTower.kills += 1;
      this.gold += enemy.reward;
      this.score += enemy.kind === 'dragon' ? 350 : 40;
      this.particles.burst(
        new THREE.Vector3(enemy.x, 1.0, enemy.z),
        enemy.kind === 'dragon' ? 0xf59e0b : 0xef5b3b,
        enemy.kind === 'dragon' ? 28 : 12,
        enemy.kind === 'dragon' ? 9 : 6,
        enemy.kind === 'dragon' ? 1.3 : 0.85
      );
      if (enemy.kind === 'dragon') {
        this.particles.shockwave(new THREE.Vector3(enemy.x, 0.2, enemy.z), 0xf5b731, 4.5);
        this.shake = 0.45;
      }
      this.scene.remove(enemy.group);
    }
  }

  private selectTarget(tower: TowerInst, range: number): EnemyInst | null {
    const inRange = this.enemies.filter(
      (e) => e.hp > 0 && Math.hypot(e.x - tower.x, e.z - tower.z) <= range
    );
    if (inRange.length === 0) return null;
    if (tower.targetMode === 'strong') {
      return inRange.reduce((best, cur) => (cur.hp > best.hp ? cur : best));
    }
    if (tower.targetMode === 'close') {
      return inRange.reduce((best, cur) =>
        Math.hypot(cur.x - tower.x, cur.z - tower.z) <
        Math.hypot(best.x - tower.x, best.z - tower.z)
          ? cur
          : best
      );
    }
    return inRange.reduce((best, cur) => (cur.progress > best.progress ? cur : best));
  }

  private spawnLightningBolt(a: THREE.Vector3, b: THREE.Vector3): void {
    const pts: THREE.Vector3[] = [];
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      if (i > 0 && i < steps) {
        p.x += (Math.random() - 0.5) * 0.65;
        p.y += (Math.random() - 0.5) * 0.55;
        p.z += (Math.random() - 0.5) * 0.65;
      }
      pts.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xfde047 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.arcs.push({ line, life: 0.18 });
  }

  private updateSim(dt: number): void {
    if (this.paused || this.quizPaused || this.gameOver) return;

    // 1. Spawn queue
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift()!;
        this.spawnEnemy(next.kind);
        this.spawnTimer = next.delay;
      }
    }

    // 2. Move 3D enemies
    const path = this.biome.path;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 1;
      }

      const nextPt = path[e.pathIdx + 1];
      if (!nextPt) {
        this.lives = Math.max(0, this.lives - e.livesCost);
        this.shake = 0.35;
        sfx.wrong();
        this.scene.remove(e.group);
        this.enemies.splice(i, 1);
        if (this.lives <= 0) {
          this.gameOver = true;
          this.victory = false;
          sfx.defeat();
          this.emitSnap();
          this.onEnd(this.buildSnapshot());
          return;
        }
        continue;
      }

      const dx = nextPt.x - e.x;
      const dz = nextPt.z - e.z;
      const dist = Math.hypot(dx, dz);
      const step = e.speed * e.slowFactor * dt;

      if (dist <= step) {
        e.x = nextPt.x;
        e.z = nextPt.z;
        e.pathIdx += 1;
      } else {
        e.x += (dx / dist) * step;
        e.z += (dz / dist) * step;
      }
      e.progress += step;

      // Animate 3D mesh bounce / dragon wing flap + billboard HP bar
      const bob = Math.abs(Math.sin(this.elapsed * 9 + e.id)) * 0.16;
      e.group.position.set(e.x, 0.12 + bob, e.z);
      e.group.rotation.y = Math.atan2(dx, dz);

      if (e.kind === 'dragon') {
        const wl = e.group.getObjectByName('wingL');
        const wr = e.group.getObjectByName('wingR');
        const flap = Math.sin(this.elapsed * 8 + e.id) * 0.45;
        if (wl) wl.rotation.z = 0.25 + flap;
        if (wr) wr.rotation.z = -0.25 - flap;
      }
    }

    // 3. Towers fire!
    for (const tower of this.towers) {
      const stat = TOWER_SPECS[tower.kind].levels[tower.level - 1];
      if (tower.kind === 'ice') {
        tower.turret.rotation.y += dt * 1.4;
      }
      tower.cooldown -= dt;
      if (tower.cooldown > 0) continue;

      const target = this.selectTarget(tower, stat.range);
      if (!target) continue;

      tower.cooldown = 1 / stat.fireRate;
      if (tower.kind !== 'ice') {
        tower.turret.rotation.y = Math.atan2(target.x - tower.x, target.z - tower.z);
      }

      const muzzle = new THREE.Vector3(tower.x, 2.2 + tower.level * 0.3, tower.z);

      if (tower.kind === 'lightning') {
        sfx.shoot('lightning');
        const hitSet = new Set<EnemyInst>([target]);
        let curr = target;
        let prevPos = muzzle;
        const maxChain = stat.chainCount ?? 2;
        for (let c = 0; c < maxChain; c++) {
          const curPos = new THREE.Vector3(curr.x, 1.1, curr.z);
          this.spawnLightningBolt(prevPos, curPos);
          this.damageEnemy(curr, Math.round(stat.damage * (c === 0 ? 1 : 0.72)), tower);
          prevPos = curPos;
          const nextChain = this.enemies.find(
            (other) =>
              other.hp > 0 &&
              !hitSet.has(other) &&
              Math.hypot(other.x - curr.x, other.z - curr.z) <= 4.2
          );
          if (!nextChain) break;
          hitSet.add(nextChain);
          curr = nextChain;
        }
      } else {
        sfx.shoot(tower.kind);
        const pColor = TOWER_SPECS[tower.kind].accentNum;
        const projMesh = new THREE.Mesh(
          tower.kind === 'cannon'
            ? new THREE.DodecahedronGeometry(0.28, 0)
            : new THREE.BoxGeometry(0.16, 0.16, 0.55),
          new THREE.MeshBasicMaterial({ color: tower.kind === 'cannon' ? 0x1e293b : pColor })
        );
        projMesh.position.copy(muzzle);
        this.scene.add(projMesh);
        this.projectiles.push({
          kind: tower.kind,
          mesh: projMesh,
          start: muzzle.clone(),
          pos: muzzle.clone(),
          target,
          speed: tower.kind === 'cannon' ? 11 : 20,
          damage: stat.damage,
          splashRadius: stat.splashRadius ?? 0,
          slowFactor: stat.slowFactor ?? 1,
          arcHeight: tower.kind === 'cannon' ? 3.2 : 0.4,
          t: 0,
        });
      }
    }

    // 4. Update 3D Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const goal = new THREE.Vector3(p.target.x, 0.9, p.target.z);
      const totalDist = Math.max(0.5, p.start.distanceTo(goal));
      p.t += (p.speed * dt) / totalDist;

      if (p.t >= 1) {
        if (p.splashRadius > 0) {
          this.particles.burst(goal, 0xf97316, 16, 7.5, 1.0);
          this.particles.shockwave(goal, 0xf5b731, p.splashRadius);
          for (const e of this.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - goal.x, e.z - goal.z) <= p.splashRadius) {
              this.damageEnemy(e, p.damage);
            }
          }
        } else {
          this.damageEnemy(p.target, p.damage);
          if (p.slowFactor < 1 && p.target.hp > 0) {
            p.target.slowFactor = Math.min(p.target.slowFactor, p.slowFactor);
            p.target.slowTimer = 2.4;
          }
          this.particles.burst(goal, TOWER_SPECS[p.kind].accentNum, 5, 4, 0.5);
        }
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      } else {
        p.pos.lerpVectors(p.start, goal, p.t);
        p.pos.y += Math.sin(p.t * Math.PI) * p.arcHeight;
        p.mesh.position.copy(p.pos);
        p.mesh.lookAt(goal);
      }
    }

    // 5. Update 3D Orbital Meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.progress += dt * 1.9;
      if (m.progress >= 1) {
        this.particles.burst(m.target, 0xf97316, 36, 11, 1.4);
        this.particles.shockwave(m.target, 0xef5b3b, 5.2, 0.55);
        this.shake = 0.7;
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - m.target.x, e.z - m.target.z) <= 5.0) {
            this.damageEnemy(e, 260);
          }
        }
        this.scene.remove(m.mesh);
        m.mesh.geometry.dispose();
        (m.mesh.material as THREE.Material).dispose();
        this.meteors.splice(i, 1);
      } else {
        const origin = new THREE.Vector3(m.target.x - 5, 19, m.target.z - 4);
        m.mesh.position.lerpVectors(origin, m.target, m.progress);
        m.mesh.rotation.x += dt * 8;
        m.mesh.rotation.y += dt * 6;
      }
    }

    // 6. Lightning arcs decay
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) {
        this.scene.remove(this.arcs[i].line);
        this.arcs[i].line.geometry.dispose();
        (this.arcs[i].line.material as THREE.Material).dispose();
        this.arcs.splice(i, 1);
      }
    }

    // 7. Wave completion check
    const alive = this.enemies.filter((e) => e.hp > 0).length;
    if (this.waveActive && this.spawnQueue.length === 0 && alive === 0) {
      this.waveActive = false;
      this.gold += 35 + this.wave * 8;
      this.score += 150 + this.wave * 30;
      if (this.wave >= TOTAL_WAVES) {
        this.gameOver = true;
        this.victory = true;
        sfx.victory();
        this.emitSnap();
        this.onEnd(this.buildSnapshot());
      } else {
        sfx.upgrade();
        this.emitSnap();
      }
    }
  }

  private buildSnapshot(): Td3DSnapshot {
    const alive = this.enemies.filter((e) => e.hp > 0);
    const boss = alive.find((e) => e.kind === 'dragon');
    const waveDef = this.wave > 0 ? WAVE_DEFS[this.wave - 1] : null;
    let selectedTower: SelectedTowerInfo | null = null;
    if (this.selectedPadIndex !== null) {
      const t = this.towers.find((tw) => tw.padIndex === this.selectedPadIndex);
      if (t) {
        const spec = TOWER_SPECS[t.kind];
        const cur = spec.levels[t.level - 1];
        const nxt = t.level === 1 ? spec.levels[1] : t.level === 2 ? spec.levels[2] : null;
        selectedTower = {
          padIndex: t.padIndex,
          kind: t.kind,
          level: t.level,
          damage: cur.damage,
          range: cur.range,
          fireRate: cur.fireRate,
          upgradeCost: cur.upgradeCost,
          nextDamage: nxt?.damage,
          nextRange: nxt?.range,
          sellRefund: Math.round(t.totalSpent * 0.7),
          targetMode: t.targetMode,
          kills: t.kills,
        };
      }
    }

    return {
      biomeId: this.biome.id,
      biomeName: this.biome.name,
      gold: this.gold,
      lives: this.lives,
      wave: this.wave,
      totalWaves: TOTAL_WAVES,
      waveActive: this.waveActive,
      waveLabel: waveDef ? waveDef.label : 'Build Defences & Launch Wave 1',
      isBossWave: Boolean(waveDef?.isBossWave),
      enemiesRemaining: alive.length + this.spawnQueue.length,
      activeBoss: boss ? { name: boss.name, hp: Math.max(0, Math.round(boss.hp)), maxHp: boss.maxHp } : null,
      score: this.score,
      paused: this.paused,
      speed: this.speed,
      meteorCharges: this.meteorCharges,
      meteorAiming: this.meteorAiming,
      gameOver: this.gameOver,
      victory: this.victory,
      selectedTower,
    };
  }

  private emitSnap(): void {
    this.onSnap(this.buildSnapshot());
  }

  private resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start(): void {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const rawDt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      const simDt = rawDt * this.speed;
      this.elapsed += rawDt;

      this.updateSim(simDt);
      this.particles.update(rawDt);

      // Drift clouds
      for (const c of this.clouds) {
        c.position.x += rawDt * 0.6;
        if (c.position.x > 28) c.position.x = -28;
      }

      // Camera orbit + impact shake
      this.shake = Math.max(0, this.shake - rawDt * 2.5);
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      this.camera.position.set(
        Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist + sx,
        Math.sin(this.camPitch) * this.camDist + sy,
        Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist
      );
      this.camera.lookAt(0, 0, 0);

      this.renderer.render(this.scene, this.camera);

      this.snapAcc += rawDt;
      if (this.snapAcc >= 0.14) {
        this.snapAcc = 0;
        this.emitSnap();
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.particles.dispose();
    disposeScene(this.scene, this.renderer);
  }
}
