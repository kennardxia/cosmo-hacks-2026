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
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../../three/sceneKit';
import {
  instantiateMonsterActor,
  instantiateStaticModel,
  lerpAngle,
  preloadModels,
  type AnimatedActor,
  type ModelName,
} from '../../three/assetLoader';
import { sfx } from '../../utils/audio';

export interface FloatingTextEvent {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  color: string;
}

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
  meteorProgress: number; // 0..2 crystals toward next meteor!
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
  actor: AnimatedActor;
  hpBarGroup: THREE.Group;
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

const TOWER_MODEL_MAP: Record<TowerKind, ModelName> = {
  archer: 'tower_archer',
  ice: 'tower_ice',
  cannon: 'tower_cannon',
  lightning: 'tower_lightning',
};

export class Td3DEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particles: Particle3DSystem;
  private biome: BiomeConfig;

  private onSnap: (snap: Td3DSnapshot) => void;
  private onEnd: (snap: Td3DSnapshot) => void;
  private onFloatText: (ev: FloatingTextEvent) => void;

  // Orbit Camera (3/4 Hero Isometric framing showcasing sculpted floating cliff underside & waterfall!)
  private camYaw = 0.08;
  private camPitch = 0.56;
  private camDist = 32.0;
  private rightDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private shake = 0;

  // Raycasting & Interactive Visuals
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private padHitTargets: THREE.Object3D[] = [];
  private groundPlane: THREE.Mesh;
  private hoverRing: THREE.Mesh;
  private rangeCircle: THREE.Mesh;
  private rangeFill: THREE.Mesh;
  private meteorReticle: THREE.Mesh;

  // Animated environment accents
  private riverFoamStreaks: THREE.Mesh[] = [];
  private miniIslands: { group: THREE.Group; baseY: number; phase: number }[] = [];
  private clouds: THREE.Group[] = [];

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
  private meteorProgress = 0;
  private meteorAiming = false;
  private gameOver = false;
  private victory = false;

  private towers: TowerInst[] = [];
  private enemies: EnemyInst[] = [];
  private projectiles: ProjectileInst[] = [];
  private arcs: LightningArc[] = [];
  private meteors: MeteorDrop[] = [];
  private spawnQueue: { kind: EnemyKind; delay: number }[] = [];
  private spawnTimer = 0;
  private nextEnemyId = 1;
  private floatTextId = 1;
  private disposed = false;

  private raf = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapAcc = 0;
  private ro: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement,
    biomeId: BiomeId,
    onSnap: (snap: Td3DSnapshot) => void,
    onEnd: (snap: Td3DSnapshot) => void,
    onFloatText: (ev: FloatingTextEvent) => void
  ) {
    this.canvas = canvas;
    this.biome = TD_BIOME_MAP[biomeId];
    this.onSnap = onSnap;
    this.onEnd = onEnd;
    this.onFloatText = onFloatText;

    this.renderer = createStylizedRenderer(canvas);
    this.scene = new THREE.Scene();
    setupSunlitLighting(this.scene, {
      skyTop: this.biome.skyTop,
      skyMid: this.biome.skyMid,
      skyBottom: this.biome.skyBottom,
      fogColor: this.biome.fogColor,
      fogDensity: 0.0088,
      sunPos: [20, 34, 18],
      shadowBounds: 26,
    });

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 180);
    this.particles = new Particle3DSystem(this.scene);

    // Preload all TD Sculta + BoneDry GLB assets asynchronously
    void preloadModels([
      'td_island',
      'ruin_island',
      'build_pedestal',
      'tower_archer',
      'tower_ice',
      'tower_cannon',
      'tower_lightning',
      'castle_keep',
      'spawn_portal',
      'bridge_timber',
      'prop_tree_pine',
      'prop_tree_oak',
      'prop_cactus',
      'prop_rock',
      'enemy_goblin',
      'enemy_orc',
      'enemy_knight',
      'enemy_dragon',
    ]);

    this.groundPlane = this.buildFloatingIslandWorld();

    // Pulsing pedestal hover ring
    const ringGeo = new THREE.RingGeometry(0.98, 1.32, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.hoverRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    this.hoverRing.position.y = 0.28;
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);

    // 3D Tower Range Indicator (outline + soft inner tint)
    const rangeGeo = new THREE.RingGeometry(0.95, 1.0, 48);
    rangeGeo.rotateX(-Math.PI / 2);
    this.rangeCircle = new THREE.Mesh(
      rangeGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    );
    this.rangeCircle.position.y = 0.2;
    this.rangeCircle.visible = false;
    this.scene.add(this.rangeCircle);

    const fillGeo = new THREE.CircleGeometry(0.95, 48);
    fillGeo.rotateX(-Math.PI / 2);
    this.rangeFill = new THREE.Mesh(
      fillGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.13,
      })
    );
    this.rangeFill.position.y = 0.19;
    this.rangeFill.visible = false;
    this.scene.add(this.rangeFill);

    // 3D Orbital Meteor Reticle
    const metGeo = new THREE.RingGeometry(4.5, 5.0, 36);
    metGeo.rotateX(-Math.PI / 2);
    this.meteorReticle = new THREE.Mesh(
      metGeo,
      new THREE.MeshBasicMaterial({
        color: 0xef5b3b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
    );
    this.meteorReticle.position.y = 0.28;
    this.meteorReticle.visible = false;
    this.scene.add(this.meteorReticle);

    this.bindEvents();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) this.ro.observe(canvas.parentElement);

    this.emitSnap();
  }

  private emitFloatingText(worldPos: THREE.Vector3, text: string, color: string): void {
    const projected = worldPos.clone().project(this.camera);
    if (projected.z > 1) return;
    const xPct = (projected.x * 0.5 + 0.5) * 100;
    const yPct = (-projected.y * 0.5 + 0.5) * 100;
    if (xPct < 2 || xPct > 98 || yPct < 4 || yPct > 96) return;
    this.onFloatText({
      id: this.floatTextId++,
      xPct,
      yPct,
      text,
      color,
    });
  }

  private buildFloatingIslandWorld(): THREE.Mesh {
    const b = this.biome;

    // Invisible oval hit surface for smooth Meteor Targeting raycasts
    const hitPlane = new THREE.Mesh(
      new THREE.CylinderGeometry(18.5, 18.5, 0.1, 24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitPlane.scale.set(1, 1, 0.70);
    hitPlane.position.y = -0.05;
    this.scene.add(hitPlane);

    // 1. SCULPTED FLOATING CLIFF-EDGE ISLAND (.glb from Sculta!)
    //    Organic oval grass deck, scalloped cliff rim, jagged rocky underside, hanging roots & floating boulders!
    const fallbackIsland = new THREE.Group();
    const fbTop = new THREE.Mesh(
      new THREE.CylinderGeometry(18.4, 17.6, 1.2, 16),
      flatMat(b.groundHex, { roughness: 0.84 })
    );
    fbTop.scale.set(1, 1, 0.68);
    fbTop.position.y = -0.6;
    fbTop.receiveShadow = true;
    const fbBot = new THREE.Mesh(
      new THREE.ConeGeometry(16.8, 10.4, 14),
      flatMat(b.cliffHex, { roughness: 0.94 })
    );
    fbBot.rotation.x = Math.PI;
    fbBot.scale.set(1, 1, 0.68);
    fbBot.position.y = -6.2;
    fallbackIsland.add(fbTop, fbBot);
    this.scene.add(fallbackIsland);

    void instantiateStaticModel('td_island', undefined, {
      centerXZ: true,
      restOnYZero: false,
    }).then((islModel) => {
      if (this.disposed || !islModel) return;
      this.scene.remove(fallbackIsland);
      islModel.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh) return;
        m.receiveShadow = true;
        m.castShadow = true;
        if (m.material instanceof THREE.MeshStandardMaterial) {
          const cloned = m.material.clone();
          const n = (cloned.name || m.name || '').toLowerCase();
          if (n.includes('grass')) cloned.color.setHex(b.groundHex);
          else if (n.includes('cliff') || n.includes('crag') || n.includes('float_rock')) {
            cloned.color.setHex(b.cliffHex);
          }
          m.material = cloned;
        }
      });
      this.scene.add(islModel);
    });

    // 2. Animated North-to-South Flowing River & Dramatic Front Cliff Waterfall (Matches Reference Image 2!)
    if (b.riverX !== undefined) {
      const rx = b.riverX;
      // Recessed dark riverbed border + gleaming blue surface running North (-12) -> South (+12.4)
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(3.35, 0.08, 24.4),
        flatMat(0x6b563c, { roughness: 0.92 })
      );
      bed.position.set(rx, 0.02, 0.1);
      this.scene.add(bed);

      const river = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.14, 24.6),
        flatMat(b.waterHex, {
          roughness: 0.14,
          metalness: 0.14,
          emissive: 0x0284c7,
          emissiveIntensity: 0.28,
        })
      );
      river.position.set(rx, 0.05, 0.15);
      this.scene.add(river);

      // Dramatic cascading cliff waterfall spilling over the FRONT edge (+Z) into the clouds!
      const fallMain = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, 13.5, 0.42),
        flatMat(b.waterHex, {
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.30,
          transparent: true,
          opacity: 0.88,
        })
      );
      fallMain.position.set(rx, -6.6, 12.45);
      this.scene.add(fallMain);

      const fallFoam = new THREE.Mesh(
        new THREE.BoxGeometry(2.85, 0.42, 0.65),
        new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.88 })
      );
      fallFoam.position.set(rx, 0.08, 12.35);
      this.scene.add(fallFoam);

      // Animated white foam streaks flowing southward toward the waterfall!
      const foamMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.78,
      });
      for (let i = 0; i < 16; i++) {
        const streak = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 1.3 + (i % 3) * 0.55), foamMat);
        streak.position.set(rx + ((i % 3) - 1) * 0.68, 0.14, -11.5 + i * 1.55);
        this.scene.add(streak);
        this.riverFoamStreaks.push(streak);
      }

      // Riverbank stones using InstancedMesh along both banks
      const shoreGeo = new THREE.DodecahedronGeometry(0.32, 0);
      const shoreMat = flatMat(0x94a3b8, { roughness: 0.9 });
      const shoreInst = new THREE.InstancedMesh(shoreGeo, shoreMat, 44);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 44; i++) {
        const side = i % 2 === 0 ? -1.68 : 1.68;
        const zz = -11.2 + (i / 44) * 22.8;
        dummy.position.set(rx + side + Math.sin(i * 3.1) * 0.16, 0.10, zz);
        dummy.scale.set(0.75 + (i % 3) * 0.3, 0.45, 0.75 + (i % 2) * 0.3);
        dummy.rotation.y = i * 1.1;
        dummy.updateMatrix();
        shoreInst.setMatrixAt(i, dummy.matrix);
      }
      this.scene.add(shoreInst);

      // Scenic medieval wooden fences framing cliffside edges (Reference Image 2!)
      const fencePostMat = flatMat(0x6b4423, { roughness: 0.88 });
      const fenceRailMat = flatMat(0x8c5b30, { roughness: 0.84 });
      const fenceSegments: [number, number, number, number][] = [
        [-11.8, 8.8, -5.2, 10.6],
        [4.8, 10.4, 11.4, 8.4],
        [-11.4, -9.2, -5.2, -10.8],
        [5.0, -10.6, 11.4, -8.8],
      ];
      for (const [x1, z1, x2, z2] of fenceSegments) {
        const len = Math.hypot(x2 - x1, z2 - z1);
        const ang = Math.atan2(x2 - x1, z2 - z1);
        const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, len), fenceRailMat);
        railTop.position.set((x1 + x2) / 2, 0.58, (z1 + z2) / 2);
        railTop.rotation.y = ang;
        const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, len), fenceRailMat);
        railBot.position.set((x1 + x2) / 2, 0.30, (z1 + z2) / 2);
        railBot.rotation.y = ang;
        this.scene.add(railTop, railBot);
        const posts = 5;
        for (let p = 0; p <= posts; p++) {
          const t = p / posts;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.78, 0.15), fencePostMat);
          post.position.set(x1 + (x2 - x1) * t, 0.38, z1 + (z2 - z1) * t);
          post.castShadow = true;
          this.scene.add(post);
        }
      }
    }

    // 3. Winding 3D Road Segments + InstancedMesh Cobblestones & Grass Tufts!
    const roadMat = flatMat(b.roadHex, { roughness: 0.9 });
    const edgeMat = flatMat(b.roadEdgeHex, { roughness: 0.92 });
    const cobblePositions: THREE.Vector3[] = [];
    for (let i = 0; i < b.path.length - 1; i++) {
      const a = b.path[i];
      const c = b.path[i + 1];
      const dx = c.x - a.x;
      const dz = c.z - a.z;
      const len = Math.hypot(dx, dz) + 1.85;
      const angle = Math.atan2(dx, dz);

      const edge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, len + 0.32), edgeMat);
      edge.position.set((a.x + c.x) / 2, 0.04, (a.z + c.z) / 2);
      edge.rotation.y = angle;
      edge.receiveShadow = true;
      this.scene.add(edge);

      const road = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, len), roadMat);
      road.position.set((a.x + c.x) / 2, 0.06, (a.z + c.z) / 2);
      road.rotation.y = angle;
      road.receiveShadow = true;
      this.scene.add(road);

      const steps = Math.max(2, Math.floor(len / 1.4));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        cobblePositions.push(
          new THREE.Vector3(
            a.x + dx * t + Math.sin(s * 4.7 + i) * 0.55,
            0.13,
            a.z + dz * t + Math.cos(s * 3.9 + i) * 0.55
          )
        );
      }
    }

    // InstancedMesh Cobblestones along the road
    if (cobblePositions.length > 0) {
      const cobGeo = new THREE.BoxGeometry(0.42, 0.05, 0.34);
      const cobMat = flatMat(b.roadEdgeHex, { roughness: 0.92 });
      const cobInst = new THREE.InstancedMesh(cobGeo, cobMat, cobblePositions.length);
      const dummy = new THREE.Object3D();
      cobblePositions.forEach((p, idx) => {
        dummy.position.copy(p);
        dummy.rotation.y = idx * 0.9;
        dummy.scale.set(0.8 + (idx % 3) * 0.25, 1, 0.8 + (idx % 2) * 0.3);
        dummy.updateMatrix();
        cobInst.setMatrixAt(idx, dummy.matrix);
      });
      this.scene.add(cobInst);
    }

    // InstancedMesh Grass Tufts / Desert Pebbles / Snow Crystals across the island
    const tuftCount = 110;
    const tuftGeo =
      b.id === 'gorge'
        ? new THREE.DodecahedronGeometry(0.22, 0)
        : new THREE.ConeGeometry(0.18, 0.44, 4);
    const tuftColor =
      b.id === 'valley' ? 0x3b8c2e : b.id === 'gorge' ? 0xb45309 : 0x93c5fd;
    const tuftInst = new THREE.InstancedMesh(tuftGeo, flatMat(tuftColor), tuftCount);
    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let i = 0; i < tuftCount * 3 && placed < tuftCount; i++) {
      const gx = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 30 - 15;
      const gz = ((Math.cos(i * 78.233) * 19341.231) % 1) * 20 - 10;
      const x = Math.max(-15.0, Math.min(15.0, gx));
      const z = Math.max(-9.6, Math.min(9.6, gz));
      if ((x / 16.2) ** 2 + (z / 10.6) ** 2 > 0.92) continue;
      if (b.riverX !== undefined && Math.abs(x - b.riverX) < 2.2) continue;
      if (b.buildPads.some((p) => Math.hypot(p.x - x, p.z - z) < 1.8)) continue;
      dummy.position.set(x, 0.18, z);
      dummy.rotation.y = i * 1.7;
      dummy.scale.setScalar(0.65 + (i % 4) * 0.22);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(placed++, dummy.matrix);
    }
    tuftInst.count = placed;
    this.scene.add(tuftInst);

    // 4. Decorative Floating Mini-Islands around the main island
    const miniCoords: [number, number, number, number][] = [
      [-23, -2, -13, 2.4],
      [23, 0.5, -12, 2.8],
      [-22, -1.5, 11, 2.2],
      [22.5, -1, 10.5, 2.5],
    ];
    miniCoords.forEach(([mx, my, mz, r], idx) => {
      const mg = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r * 0.85, 0.7, 7),
        flatMat(b.groundHex)
      );
      const bot = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.85, r * 1.4, 7),
        flatMat(b.cliffHex)
      );
      bot.rotation.x = Math.PI;
      bot.position.y = -0.35 - r * 0.7;
      const tr = createLowPolyTree(b.treeStyle, 0.85);
      tr.position.y = 0.32;
      mg.add(top, bot, tr);
      mg.position.set(mx, my, mz);
      this.scene.add(mg);
      this.miniIslands.push({ group: mg, baseY: my, phase: idx * 1.6 });
    });

    // 5. Floating Clouds
    for (let i = 0; i < 8; i++) {
      const cl = createCloudMesh(1.25 + (i % 3) * 0.45);
      cl.position.set(-28 + i * 9, 10.5 + (i % 3) * 2.2, -18 - (i % 3) * 4);
      this.scene.add(cl);
      this.clouds.push(cl);
    }

    // 6. 12 Clickable 3D Build Pedestal Hit Anchors (async swap to Sculta build_pedestal.glb!)
    const fallbackPadGeo = new THREE.CylinderGeometry(1.04, 1.18, 0.26, 8);
    const fallbackPadMat = flatMat(0xc4bba8, { roughness: 0.82 });
    const padHolders: THREE.Group[] = [];
    b.buildPads.forEach((pad, idx) => {
      const holder = new THREE.Group();
      holder.position.set(pad.x, 0, pad.z);
      holder.userData = { padIndex: idx };

      const hit = new THREE.Mesh(fallbackPadGeo, fallbackPadMat);
      hit.position.y = 0.13;
      hit.receiveShadow = true;
      hit.castShadow = true;
      hit.userData = { padIndex: idx };
      holder.add(hit);

      // Glowing cyan socket disc inside every build pedestal (Matches Reference Image 1!)
      const glowSocket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.62, 0.05, 10),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.72 })
      );
      glowSocket.position.y = 0.29;
      glowSocket.userData = { padIndex: idx };
      holder.add(glowSocket);

      this.scene.add(holder);
      this.padHitTargets.push(holder);
      padHolders.push(holder);
    });

    // 7. Async Load Sculta Architecture & Biome Props (.glb!)
    void (async () => {
      const startPt = b.path[0];
      const endPt = b.path[b.path.length - 1];
      const treeModel: ModelName = b.treeStyle === 'cactus' ? 'prop_cactus' : 'prop_tree_pine';

      const [castleGlb, portalGlb, pedGlb, bridgeGlb, treeGlb, oakGlb, rockGlb] = await Promise.all([
        instantiateStaticModel('castle_keep', 5.6),
        instantiateStaticModel('spawn_portal', 3.6),
        instantiateStaticModel('build_pedestal', 0.44),
        b.riverX !== undefined ? instantiateStaticModel('bridge_timber', 1.45) : Promise.resolve(null),
        instantiateStaticModel(treeModel, 2.7),
        b.id === 'valley' ? instantiateStaticModel('prop_tree_oak', 2.8) : Promise.resolve(null),
        instantiateStaticModel('prop_rock', 0.95),
      ]);
      if (this.disposed) return;

      // Sculta Arched Wooden Bridges spanning the North-South river!
      if (b.riverX !== undefined && b.bridgeZs) {
        for (const bz of b.bridgeZs) {
          if (bridgeGlb) {
            const br = bridgeGlb.clone(true);
            br.position.set(b.riverX, 0.02, bz);
            br.rotation.y = Math.PI / 2;
            this.scene.add(br);
          } else {
            const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.2), flatMat(0x8c562b));
            deck.position.set(b.riverX, 0.18, bz);
            this.scene.add(deck);
          }
        }
      }

      // Castle Keep at exit
      const castle = castleGlb ?? createCastleKeep(0.84);
      castle.position.set(endPt.x + 1.15, 0, endPt.z);
      castle.rotation.y = -Math.PI / 2;
      this.scene.add(castle);

      // Spawn Portal at start
      if (portalGlb) {
        portalGlb.position.set(startPt.x - 0.6, 0, startPt.z);
        this.scene.add(portalGlb);
      }

      // Swap pedestals to Sculta octagonal rune pedestals
      if (pedGlb) {
        padHolders.forEach((holder, idx) => {
          holder.clear();
          const p = pedGlb.clone(true);
          p.traverse((o) => {
            o.userData = { padIndex: idx };
          });
          holder.add(p);
        });
      }

      // Biome Trees (Alternating Pine + Broadleaf Oak in Emerald Valley!) & Rocks
      b.trees.forEach(([tx, tz, sc], idx) => {
        const useOak = oakGlb && idx % 2 === 1;
        const tree = useOak
          ? oakGlb.clone(true)
          : treeGlb
            ? treeGlb.clone(true)
            : createLowPolyTree(b.treeStyle, sc);
        if (!useOak && treeGlb && b.treeStyle === 'snowpine') {
          tree.traverse((obj) => {
            const m = obj as THREE.Mesh;
            if (m.isMesh && m.material instanceof THREE.MeshStandardMaterial) {
              if (m.name.includes('leaf_3') || m.name.includes('tier_3')) {
                const clonedMat = m.material.clone();
                clonedMat.color.setHex(0xe0f2fe);
                m.material = clonedMat;
              }
            }
          });
        }
        tree.scale.setScalar(sc);
        tree.position.set(tx, 0, tz);
        tree.rotation.y = tx * 0.85;
        this.scene.add(tree);
      });

      if (rockGlb) {
        for (const [rx, rz, sc] of [
          [-13.0, -7.8, 1.05],
          [12.2, -7.2, 1.0],
          [-12.6, 7.6, 0.95],
          [11.2, 7.8, 1.05],
        ] as [number, number, number][]) {
          const rk = rockGlb.clone(true);
          rk.scale.setScalar(sc);
          rk.position.set(rx, 0, rz);
          rk.rotation.y = rx;
          this.scene.add(rk);
        }
      }
    })();

    return hitPlane;
  }

  private buildTowerGroup(kind: TowerKind, level: 1 | 2 | 3): { group: THREE.Group; turret: THREE.Object3D } {
    const group = new THREE.Group();
    const turret = new THREE.Group();
    turret.position.y = 0.28;
    group.add(turret);

    // Golden tier base ring scaling with level 1 -> 2 -> 3
    if (level >= 2) {
      const goldBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.08, 6, 16),
        flatMat(0xf5b731, { metalness: 0.65, roughness: 0.25, emissive: 0xb45309, emissiveIntensity: 0.25 })
      );
      goldBand.rotation.x = Math.PI / 2;
      goldBand.position.y = 0.34;
      group.add(goldBand);
    }
    if (level === 3) {
      const crownRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.07, 6, 16),
        flatMat(TOWER_SPECS[kind].accentNum, {
          emissive: TOWER_SPECS[kind].accentNum,
          emissiveIntensity: 0.75,
        })
      );
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.y = 2.95;
      turret.add(crownRing);
    }

    // Immediate crisp procedural placeholder swapped instantaneously to Sculta .glb!
    const spec = TOWER_SPECS[kind];
    const placeholder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.85, 2.2, 8),
      flatMat(spec.accentNum)
    );
    placeholder.position.y = 1.1;
    turret.add(placeholder);

    const targetH = 2.75 + (level - 1) * 0.42;
    void instantiateStaticModel(TOWER_MODEL_MAP[kind], targetH).then((glb) => {
      if (this.disposed || !glb) return;
      turret.remove(placeholder);
      placeholder.geometry.dispose();
      (placeholder.material as THREE.Material).dispose();
      turret.add(glb);
    });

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
      if (hits.length > 0) this.launchMeteorAt(hits[0].point);
      return;
    }

    const padHits = this.raycaster.intersectObjects(this.padHitTargets, true);
    if (padHits.length > 0) {
      let obj: THREE.Object3D | null = padHits[0].object;
      while (obj && obj.userData.padIndex === undefined) obj = obj.parent;
      if (obj && typeof obj.userData.padIndex === 'number') {
        this.handlePadClick(obj.userData.padIndex);
        return;
      }
    }

    this.selectedPadIndex = null;
    this.setRangeVisual(null);
    this.emitSnap();
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.rightDragging) {
      this.camYaw -= (e.clientX - this.lastPointerX) * 0.008;
      this.camPitch = Math.max(0.42, Math.min(1.22, this.camPitch + (e.clientY - this.lastPointerY) * 0.006));
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }

    this.updateRay(e.clientX, e.clientY);

    if (this.meteorAiming && this.meteorCharges > 0) {
      const hits = this.raycaster.intersectObject(this.groundPlane);
      if (hits.length > 0) {
        this.meteorReticle.visible = true;
        this.meteorReticle.position.set(hits[0].point.x, 0.28, hits[0].point.z);
      }
      this.hoverRing.visible = false;
      this.canvas.style.cursor = 'crosshair';
      return;
    }

    this.meteorReticle.visible = false;
    const padHits = this.raycaster.intersectObjects(this.padHitTargets, true);
    if (padHits.length > 0) {
      let obj: THREE.Object3D | null = padHits[0].object;
      while (obj && obj.userData.padIndex === undefined) obj = obj.parent;
      if (obj && typeof obj.userData.padIndex === 'number') {
        const pad = this.biome.buildPads[obj.userData.padIndex];
        this.hoverRing.position.set(pad.x, 0.3, pad.z);
        this.hoverRing.visible = true;
        // Preview range when hovering empty pedestal
        if (this.selectedPadIndex === null) {
          const existing = this.towers.find((t) => t.padIndex === obj!.userData.padIndex);
          const rng = existing
            ? TOWER_SPECS[existing.kind].levels[existing.level - 1].range
            : TOWER_SPECS[this.buildKind].levels[0].range;
          const col = existing
            ? TOWER_SPECS[existing.kind].accentNum
            : TOWER_SPECS[this.buildKind].accentNum;
          this.setRangeVisual({ x: pad.x, z: pad.z, range: rng, color: col });
        }
        this.canvas.style.cursor = 'pointer';
        return;
      }
    }
    this.hoverRing.visible = false;
    if (this.selectedPadIndex === null) this.setRangeVisual(null);
    this.canvas.style.cursor = 'default';
  };

  private onPointerUp = () => {
    this.rightDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.camDist = Math.max(15.5, Math.min(37, this.camDist + e.deltaY * 0.015));
  };

  private setRangeVisual(cfg: { x: number; z: number; range: number; color: number } | null): void {
    if (!cfg) {
      this.rangeCircle.visible = false;
      this.rangeFill.visible = false;
      return;
    }
    this.rangeCircle.position.set(cfg.x, 0.22, cfg.z);
    this.rangeCircle.scale.setScalar(cfg.range);
    (this.rangeCircle.material as THREE.MeshBasicMaterial).color.setHex(cfg.color);
    this.rangeCircle.visible = true;

    this.rangeFill.position.set(cfg.x, 0.21, cfg.z);
    this.rangeFill.scale.setScalar(cfg.range);
    (this.rangeFill.material as THREE.MeshBasicMaterial).color.setHex(cfg.color);
    this.rangeFill.visible = true;
  }

  private handlePadClick(padIndex: number): void {
    const existing = this.towers.find((t) => t.padIndex === padIndex);
    if (existing) {
      this.selectedPadIndex = padIndex;
      const stat = TOWER_SPECS[existing.kind].levels[existing.level - 1];
      this.setRangeVisual({
        x: existing.x,
        z: existing.z,
        range: stat.range,
        color: TOWER_SPECS[existing.kind].accentNum,
      });
      sfx.click();
      this.emitSnap();
      return;
    }

    const spec = TOWER_SPECS[this.buildKind];
    if (this.gold < spec.cost) {
      sfx.wrong();
      const pad = this.biome.buildPads[padIndex];
      this.emitFloatingText(new THREE.Vector3(pad.x, 1.5, pad.z), `Need ${spec.cost}g!`, '#EF5B3B');
      return;
    }

    const pad = this.biome.buildPads[padIndex];
    const { group, turret } = this.buildTowerGroup(this.buildKind, 1);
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
    this.setRangeVisual({ x: pad.x, z: pad.z, range: spec.levels[0].range, color: spec.accentNum });
    this.particles.burst(new THREE.Vector3(pad.x, 1.0, pad.z), spec.accentNum, 16, 5.5, 0.85);
    this.emitFloatingText(new THREE.Vector3(pad.x, 2.2, pad.z), `-${spec.cost}g`, '#FFD97D');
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
    this.selectedPadIndex = null;
    this.setRangeVisual(null);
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
      new THREE.DodecahedronGeometry(1.25, 0),
      flatMat(0xf97316, { emissive: 0xdc2626, emissiveIntensity: 0.85 })
    );
    rock.position.set(point.x - 5.5, 20, point.z - 4.5);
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
    const rebuilt = this.buildTowerGroup(t.kind, t.level);
    rebuilt.group.position.set(t.x, 0, t.z);
    this.scene.add(rebuilt.group);
    t.group = rebuilt.group;
    t.turret = rebuilt.turret;

    const newStat = TOWER_SPECS[t.kind].levels[t.level - 1];
    this.setRangeVisual({
      x: t.x,
      z: t.z,
      range: newStat.range,
      color: TOWER_SPECS[t.kind].accentNum,
    });
    this.particles.burst(new THREE.Vector3(t.x, 2.0, t.z), 0xfde047, 20, 6.8, 0.95);
    this.emitFloatingText(new THREE.Vector3(t.x, 3.0, t.z), `LV.${t.level}!`, '#FDE047');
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
    this.setRangeVisual(null);
    this.particles.burst(new THREE.Vector3(t.x, 0.9, t.z), 0xf5b731, 14, 5, 0.8);
    this.emitFloatingText(new THREE.Vector3(t.x, 1.8, t.z), `+${refund}g`, '#FFD97D');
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

  addQuizReward(gold: number, pts: number, isCorrect: boolean): { meteorEarned: boolean } {
    this.gold += gold;
    this.score += pts;
    let meteorEarned = false;
    if (isCorrect) {
      this.meteorProgress += 1;
      if (this.meteorProgress >= 3) {
        this.meteorProgress = 0;
        this.meteorCharges += 1;
        meteorEarned = true;
      }
    } else {
      this.meteorProgress = 0;
    }
    this.emitSnap();
    return { meteorEarned };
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
    const p0 = this.biome.path[0];

    const modelChoice: 'enemy_goblin' | 'enemy_orc' | 'enemy_knight' | 'enemy_dragon' =
      kind === 'dragon'
        ? 'enemy_dragon'
        : kind === 'orc'
          ? 'enemy_orc'
          : kind === 'knight'
            ? 'enemy_knight'
            : 'enemy_goblin';

    const heightMap: Record<EnemyKind, number> = {
      goblin: 1.35,
      skeleton: 1.5,
      orc: 2.05,
      knight: 1.9,
      dragon: 2.4,
    };

    const colorMap: Record<EnemyKind, { p: number; a: number }> = {
      goblin: { p: 0x65a30d, a: 0x854d0e },
      skeleton: { p: 0xe2e8f0, a: 0x334155 },
      orc: { p: 0x3f6212, a: 0x991b1b },
      knight: { p: 0x475569, a: 0xf5b731 },
      dragon: { p: 0xb91c1c, a: 0xf59e0b },
    };

    void instantiateMonsterActor(modelChoice, kind, {
      targetHeight: heightMap[kind],
      primaryHex: colorMap[kind].p,
      accentHex: colorMap[kind].a,
      defaultClip: kind === 'dragon' ? 'fly' : kind === 'goblin' || kind === 'skeleton' ? 'run' : 'walk',
      keepOriginalMaterials: kind === 'dragon',
    }).then((actor) => {
      if (this.disposed || this.gameOver) {
        actor.dispose();
        return;
      }

      actor.group.position.set(p0.x, 0.12, p0.z);

      // Billboarded Floating 3D HP Bar
      const hpBarGroup = new THREE.Group();
      const barY = kind === 'dragon' ? 3.5 : heightMap[kind] + 0.55;
      const barW = kind === 'dragon' ? 2.3 : 1.15;
      hpBarGroup.position.set(0, barY, 0);

      const bg = new THREE.Mesh(
        new THREE.PlaneGeometry(barW, 0.19),
        new THREE.MeshBasicMaterial({ color: 0x0b141a, side: THREE.DoubleSide })
      );
      const fg = new THREE.Mesh(
        new THREE.PlaneGeometry(barW - 0.06, 0.13),
        new THREE.MeshBasicMaterial({
          color: kind === 'dragon' ? 0xf59e0b : 0x22c55e,
          side: THREE.DoubleSide,
        })
      );
      fg.position.z = 0.02;
      hpBarGroup.add(bg, fg);
      actor.group.add(hpBarGroup);
      this.scene.add(actor.group);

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
        actor,
        hpBarGroup,
        hpBarFg: fg,
      });
    });
  }

  private damageEnemy(enemy: EnemyInst, dmg: number, killerTower?: TowerInst, isMeteor = false): void {
    if (enemy.hp <= 0) return;
    enemy.hp -= dmg;
    enemy.actor.flashHit(0.14);
    const ratio = Math.max(0.001, enemy.hp / enemy.maxHp);
    enemy.hpBarFg.scale.x = ratio;
    if (ratio < 0.35) {
      (enemy.hpBarFg.material as THREE.MeshBasicMaterial).color.setHex(0xef5b3b);
    }

    if (isMeteor || dmg >= 38) {
      if (enemy.kind !== 'dragon') {
        enemy.actor.playOneShot('hit', 0.28, 0.06);
      }
      this.emitFloatingText(
        new THREE.Vector3(enemy.x, 2.2, enemy.z),
        isMeteor ? `METEOR -${dmg}` : `-${dmg}`,
        isMeteor ? '#FF8A70' : '#FDE047'
      );
    }

    if (enemy.hp <= 0) {
      if (killerTower) killerTower.kills += 1;
      this.gold += enemy.reward;
      this.score += enemy.kind === 'dragon' ? 350 : 40;
      this.emitFloatingText(
        new THREE.Vector3(enemy.x, 1.8, enemy.z),
        `+${enemy.reward}g`,
        '#FFD97D'
      );
      this.particles.burst(
        new THREE.Vector3(enemy.x, 1.1, enemy.z),
        enemy.kind === 'dragon' ? 0xf59e0b : 0xef5b3b,
        enemy.kind === 'dragon' ? 30 : 12,
        enemy.kind === 'dragon' ? 9.5 : 6,
        enemy.kind === 'dragon' ? 1.35 : 0.85
      );
      if (enemy.kind === 'dragon') {
        this.particles.shockwave(new THREE.Vector3(enemy.x, 0.25, enemy.z), 0xf5b731, 4.8);
        this.shake = 0.45;
      }
      enemy.actor.dispose();
      this.scene.remove(enemy.actor.group);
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
        p.x += (Math.random() - 0.5) * 0.68;
        p.y += (Math.random() - 0.5) * 0.52;
        p.z += (Math.random() - 0.5) * 0.68;
      }
      pts.push(p);
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xfde047 })
    );
    this.scene.add(line);
    this.arcs.push({ line, life: 0.18 });
  }

  private updateSim(dt: number): void {
    if (this.paused || this.quizPaused || this.gameOver) return;

    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift()!;
        this.spawnEnemy(next.kind);
        this.spawnTimer = next.delay;
      }
    }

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
        e.actor.dispose();
        this.scene.remove(e.actor.group);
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

      e.actor.group.position.set(e.x, 0.12, e.z);
      const targetYaw = Math.atan2(dx, dz);
      const prevYaw = e.actor.group.rotation.y;
      e.actor.group.rotation.y = lerpAngle(prevYaw, targetYaw, dt * 10);
      if (e.kind === 'dragon') {
        // Bank gracefully into path turns like a winged boss!
        let yawDelta = ((targetYaw - prevYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
        e.actor.group.rotation.z = THREE.MathUtils.lerp(
          e.actor.group.rotation.z,
          THREE.MathUtils.clamp(-yawDelta * 0.55, -0.38, 0.38),
          Math.min(1, dt * 6)
        );
      }
      e.actor.update(dt * e.slowFactor, this.elapsed);
      e.hpBarGroup.lookAt(this.camera.position);
    }

    // Towers aim & fire
    for (const tower of this.towers) {
      const stat = TOWER_SPECS[tower.kind].levels[tower.level - 1];
      if (tower.kind === 'ice' || tower.kind === 'lightning') {
        tower.turret.rotation.y += dt * 1.1;
      }
      tower.cooldown -= dt;
      if (tower.cooldown > 0) continue;

      const target = this.selectTarget(tower, stat.range);
      if (!target) continue;

      tower.cooldown = 1 / stat.fireRate;
      if (tower.kind === 'archer' || tower.kind === 'cannon') {
        tower.turret.rotation.y = lerpAngle(
          tower.turret.rotation.y,
          Math.atan2(target.x - tower.x, target.z - tower.z),
          0.55
        );
      }

      const muzzle = new THREE.Vector3(tower.x, 2.3 + tower.level * 0.32, tower.z);

      if (tower.kind === 'lightning') {
        sfx.shoot('lightning');
        const hitSet = new Set<EnemyInst>([target]);
        let curr = target;
        let prevPos = muzzle;
        const maxChain = stat.chainCount ?? 2;
        for (let c = 0; c < maxChain; c++) {
          const curPos = new THREE.Vector3(curr.x, 1.2, curr.z);
          this.spawnLightningBolt(prevPos, curPos);
          this.damageEnemy(curr, Math.round(stat.damage * (c === 0 ? 1 : 0.72)), tower);
          prevPos = curPos;
          const nextChain = this.enemies.find(
            (other) =>
              other.hp > 0 &&
              !hitSet.has(other) &&
              Math.hypot(other.x - curr.x, other.z - curr.z) <= 4.3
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
            ? new THREE.DodecahedronGeometry(0.3, 0)
            : new THREE.BoxGeometry(0.16, 0.16, 0.58),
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
          speed: tower.kind === 'cannon' ? 11.5 : 21,
          damage: stat.damage,
          splashRadius: stat.splashRadius ?? 0,
          slowFactor: stat.slowFactor ?? 1,
          arcHeight: tower.kind === 'cannon' ? 3.4 : 0.42,
          t: 0,
        });
      }
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const goal = new THREE.Vector3(p.target.x, 0.95, p.target.z);
      const totalDist = Math.max(0.5, p.start.distanceTo(goal));
      p.t += (p.speed * dt) / totalDist;

      if (p.t >= 1) {
        if (p.splashRadius > 0) {
          this.particles.burst(goal, 0xf97316, 18, 8, 1.05);
          this.particles.shockwave(goal, 0xf5b731, p.splashRadius);
          this.shake = Math.max(this.shake, 0.18);
          for (const e of this.enemies) {
            if (e.hp > 0 && Math.hypot(e.x - goal.x, e.z - goal.z) <= p.splashRadius) {
              this.damageEnemy(e, p.damage);
            }
          }
        } else {
          this.damageEnemy(p.target, p.damage);
          if (p.slowFactor < 1 && p.target.hp > 0) {
            p.target.slowFactor = Math.min(p.target.slowFactor, p.slowFactor);
            p.target.slowTimer = 2.5;
            this.particles.shockwave(goal, 0x38bdf8, 1.35, 0.28);
          }
          this.particles.burst(goal, TOWER_SPECS[p.kind].accentNum, 6, 4.2, 0.55);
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

    // Update Orbital Meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.progress += dt * 1.95;
      if (m.progress >= 1) {
        this.particles.burst(m.target, 0xf97316, 40, 12, 1.5);
        this.particles.shockwave(m.target, 0xef5b3b, 5.5, 0.58);
        this.shake = 0.72;
        for (const e of this.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - m.target.x, e.z - m.target.z) <= 5.2) {
            this.damageEnemy(e, 260, undefined, true);
          }
        }
        this.scene.remove(m.mesh);
        m.mesh.geometry.dispose();
        (m.mesh.material as THREE.Material).dispose();
        this.meteors.splice(i, 1);
      } else {
        const origin = new THREE.Vector3(m.target.x - 5.5, 20, m.target.z - 4.5);
        m.mesh.position.lerpVectors(origin, m.target, m.progress);
        m.mesh.rotation.x += dt * 9;
        m.mesh.rotation.y += dt * 7;
      }
    }

    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) {
        this.scene.remove(this.arcs[i].line);
        this.arcs[i].line.geometry.dispose();
        (this.arcs[i].line.material as THREE.Material).dispose();
        this.arcs.splice(i, 1);
      }
    }

    // Wave completion check
    const alive = this.enemies.filter((e) => e.hp > 0).length;
    if (this.waveActive && this.spawnQueue.length === 0 && alive === 0) {
      this.waveActive = false;
      const bonus = 35 + this.wave * 8;
      this.gold += bonus;
      this.score += 150 + this.wave * 30;
      if (this.wave >= TOTAL_WAVES) {
        this.gameOver = true;
        this.victory = true;
        sfx.victory();
        this.emitSnap();
        this.onEnd(this.buildSnapshot());
      } else {
        this.emitFloatingText(new THREE.Vector3(0, 3, 0), `WAVE CLEAR! +${bonus}g`, '#86EFAC');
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
      activeBoss: boss
        ? { name: boss.name, hp: Math.max(0, Math.round(boss.hp)), maxHp: boss.maxHp }
        : null,
      score: this.score,
      paused: this.paused,
      speed: this.speed,
      meteorCharges: this.meteorCharges,
      meteorProgress: this.meteorProgress,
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

      // Animate flowing river foam southward toward the front cliff waterfall!
      for (const f of this.riverFoamStreaks) {
        f.position.z += rawDt * 3.6;
        if (f.position.z > 11.8) f.position.z = -11.5;
      }
      if (this.hoverRing.visible) {
        const pulse = 1 + Math.sin(this.elapsed * 7) * 0.07;
        this.hoverRing.scale.setScalar(pulse);
      }
      for (const mi of this.miniIslands) {
        mi.group.position.y = mi.baseY + Math.sin(this.elapsed * 1.1 + mi.phase) * 0.45;
      }
      for (const c of this.clouds) {
        c.position.x += rawDt * 0.55;
        if (c.position.x > 32) c.position.x = -32;
      }

      // Camera orbit + smooth impact shake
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
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    for (const e of this.enemies) e.actor.dispose();
    this.particles.dispose();
    disposeScene(this.scene, this.renderer);
  }
}
