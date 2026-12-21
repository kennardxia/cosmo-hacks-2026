import * as THREE from 'three';
import type { HeroSkinId } from '../../types';
import type { ShuffledQuestion } from '../../utils/quizPicker';
import {
  Particle3DSystem,
  createCloudMesh,
  createLowPolyTree,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../../three/sceneKit';
import {
  instantiateHeroActor,
  instantiateStaticModel,
  lerpAngle,
  preloadModels,
  type AnimatedActor,
} from '../../three/assetLoader';
import { sfx } from '../../utils/audio';

export const SKYTILES_TOTAL_ROUNDS = 8;
export const TILE_KEYS = ['A', 'B', 'C', 'D'] as const;
// Matches Reference Image 2 palette: A Emerald Green, B Sky Blue, C Warm Gold, D Coral Red
export const TILE_HEX = ['#22C55E', '#38BDF8', '#F5B731', '#EF5B3B'] as const;
export const TILE_NUM = [0x22c55e, 0x38bdf8, 0xf5b731, 0xef5b3b] as const;

// 4×4 (16 individual beveled gold-trimmed sky tiles!) arranged in 4 colorful strips/zones A, B, C, D
const TILE_SIZE = 7.4;
const TILE_HALF = TILE_SIZE / 2;
const TILE_CENTERS: [number, number][] = [
  [-4.1, -4.1], // A: Emerald Zone
  [4.1, -4.1],  // B: Sky Blue Zone
  [-4.1, 4.1],  // C: Warm Gold Zone
  [4.1, 4.1],   // D: Coral Red Zone
];

const RIVAL_SKINS: HeroSkinId[] = [
  'ranger',
  'frostmage',
  'cyber',
  'paladin',
  'dragonrider',
  'knight',
  'ranger',
];

const RIVAL_NAMES = ['Nova', 'Atlas', 'Kiro', 'Lyra', 'Rex', 'Mira', 'Zane'];

export interface SkyTilesHudSnap {
  round: number;
  totalRounds: number;
  phase: 'choose' | 'drop' | 'ended';
  timeLeft: number;
  maxTime: number;
  aliveCount: number;
  totalContestants: number;
  currentTile: number | null; // 0..3 or null if mid-air/gap
  score: number;
  streak: number;
  coinsWon: number;
  hintAvailable: boolean;
  eliminatedHintIdx: number | null;
  cloudShield: boolean;
  speedBoosted: boolean;
  paused: boolean;
  question: ShuffledQuestion;
  banner: {
    correct: boolean;
    headline: string;
    detail: string;
    addedWeakSpot?: boolean;
  } | null;
}

interface TileVisual {
  idx: number;
  group: THREE.Group;
  topMesh: THREE.Mesh;
  baseY: number;
  dropped: boolean;
  velY: number;
  dimmed: boolean;
  texture: THREE.CanvasTexture;
}

interface Contestant {
  id: string;
  isPlayer: boolean;
  name: string;
  actor: AnimatedActor;
  pos: THREE.Vector3;
  velY: number;
  grounded: boolean;
  facing: number;
  alive: boolean;
  falling: boolean;
  // AI target behavior
  aiTargetTile: number;
  aiTargetOffset: THREE.Vector2;
  aiThinkTimer: number;
  aiSkill: number;
}

function makeTileTopTexture(letter: string, hex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Rich beveled ceramic/stone sky-tile face with gilded inner border (Matches Reference Image 2!)
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);

  // Specular top bevel sheen
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, 'rgba(255,255,255,0.28)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  g.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Embossed double inner rim
  ctx.strokeStyle = 'rgba(255, 244, 196, 0.72)';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 204, 204);

  // Embossed shadow letter
  ctx.font = '800 132px "Fredoka", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.fillText(letter, 132, 142);

  // Bright gold-white carved letter
  ctx.fillStyle = '#FFFDF5';
  ctx.fillText(letter, 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class SkyTiles3DEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particles: Particle3DSystem;

  private getNextQuestion: () => ShuffledQuestion;
  private onRoundResolved: (q: ShuffledQuestion, isCorrect: boolean, streak: number) => void;
  private onSnap: (snap: SkyTilesHudSnap) => void;
  private onFinish: (summary: {
    victory: boolean;
    score: number;
    roundsSurvived: number;
    placement: number;
    coinsWon: number;
  }) => void;

  private keys = new Set<string>();
  private tiles: TileVisual[] = [];
  private bridges: THREE.Mesh[] = [];
  private contestants: Contestant[] = [];
  private player: Contestant | null = null;
  private playerMarker: THREE.Mesh;
  private clouds: THREE.Group[] = [];

  // Game Loop State
  private round = 1;
  private phase: 'choose' | 'drop' | 'ended' = 'choose';
  private baseRoundTime = 11;
  private maxTime = 11;
  private timeLeft = 11;
  private dropTimer = 0;
  private score = 0;
  private streak = 0;
  private coinsWon = 0;
  private roundsSurvived = 0;
  private hintUsedThisRun = false;
  private eliminatedHintIdx: number | null = null;
  private cloudShield = false;
  private paused = false;
  private finished = false;
  private disposed = false;
  private shake = 0;

  private currentQuestion: ShuffledQuestion;
  private banner: SkyTilesHudSnap['banner'] = null;

  private raf = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapAcc = 0;
  private ro: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement,
    playerSkin: HeroSkinId,
    getNextQuestion: () => ShuffledQuestion,
    onRoundResolved: (q: ShuffledQuestion, isCorrect: boolean, streak: number) => void,
    onSnap: (snap: SkyTilesHudSnap) => void,
    onFinish: (summary: {
      victory: boolean;
      score: number;
      roundsSurvived: number;
      placement: number;
      coinsWon: number;
    }) => void,
    baseRoundSeconds = 11
  ) {
    this.canvas = canvas;
    this.baseRoundTime = Math.max(5.5, baseRoundSeconds);
    this.maxTime = this.baseRoundTime;
    this.timeLeft = this.baseRoundTime;
    this.getNextQuestion = getNextQuestion;
    this.onRoundResolved = onRoundResolved;
    this.onSnap = onSnap;
    this.onFinish = onFinish;

    this.renderer = createStylizedRenderer(canvas);
    this.scene = new THREE.Scene();
    setupSunlitLighting(this.scene, {
      skyTop: '#3BA3EC',
      skyMid: '#9FD9FA',
      skyBottom: '#F5FBFF',
      fogColor: 0xd4eefc,
      fogDensity: 0.0065,
      sunPos: [16, 30, 14],
      shadowBounds: 20,
    });

    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.2, 160);
    this.camera.position.set(-5.2, 14.5, 16.8);
    this.camera.lookAt(0, 0.4, 0.4);

    this.particles = new Particle3DSystem(this.scene);

    // Floating golden crown arrow above player so you NEVER lose track of yourself among 8 players!
    this.playerMarker = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.65, 4),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    this.playerMarker.rotation.x = Math.PI;
    this.scene.add(this.playerMarker);

    this.buildSkyArena();
    this.currentQuestion = this.getNextQuestion();

    void preloadModels(['hero_knight', 'skytile_pad', 'ruin_island', 'prop_tree_pine']).then(() =>
      this.spawnAllContestants(playerSkin)
    );

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) this.ro.observe(canvas.parentElement);

    this.emitSnap();
  }

  private buildSkyArena(): void {
    // 4×4 Grid of 16 Beveled Gold-Trimmed Suspended Sky Tiles (4 tiles per A/B/C/D sector!)
    const goldRimMat = flatMat(0xd6a442, { metalness: 0.45, roughness: 0.38 });
    const subOffsets: [number, number][] = [
      [-1.85, -1.85],
      [1.85, -1.85],
      [-1.85, 1.85],
      [1.85, 1.85],
    ];

    for (let i = 0; i < 4; i++) {
      const [cx, cz] = TILE_CENTERS[i];
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);

      const tex = makeTileTopTexture(TILE_KEYS[i], TILE_HEX[i]);
      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.42,
        metalness: 0.12,
      });
      const sideMat = flatMat(TILE_NUM[i], { roughness: 0.58 });
      const topMesh = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.44, 3.52), [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);

      // Build 4 gleaming individual gold-trimmed sub-tiles per sector -> 16-tile Sky Grid!
      for (const [ox, oz] of subOffsets) {
        const sub = topMesh.clone();
        sub.position.set(ox, -0.22, oz);
        sub.receiveShadow = true;
        sub.castShadow = true;

        const goldBase = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.36, 3.64), goldRimMat);
        goldBase.position.set(ox, -0.58, oz);
        goldBase.receiveShadow = true;
        goldBase.castShadow = true;
        g.add(sub, goldBase);
      }

      // Sculpted Sculta underside sky-thruster pad loaded asynchronously
      const underHolder = new THREE.Group();
      g.add(underHolder);
      void instantiateStaticModel('skytile_pad', 2.25, { restOnYZero: false }).then((padModel) => {
        if (this.disposed) return;
        if (padModel) {
          padModel.position.y = -0.36;
          underHolder.add(padModel);
        }
      });
      this.scene.add(g);
      this.tiles.push({
        idx: i,
        group: g,
        topMesh,
        baseY: 0,
        dropped: false,
        velY: 0,
        dimmed: false,
        texture: tex,
      });
    }

    // Narrow stepping bridges connecting adjacent tiles (disappear during Drop phase!)
    const bridgeMat = flatMat(0xd6ccb6, { roughness: 0.85 });
    const bridgeSpecs: [number, number, number, number][] = [
      [0, -4.1, 1.15, 2.2],
      [0, 4.1, 1.15, 2.2],
      [-4.1, 0, 2.2, 1.15],
      [4.1, 0, 2.2, 1.15],
    ];
    for (const [bx, bz, bw, bd] of bridgeSpecs) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.36, bd), bridgeMat);
      br.position.set(bx, -0.18, bz);
      br.receiveShadow = true;
      this.scene.add(br);
      this.bridges.push(br);
    }

    // Sculpted Floating Ancient Stone Ruin Islands with Boolean-Cut Archways & Trees (Reference Image 5!)
    void instantiateStaticModel('ruin_island', undefined, {
      centerXZ: true,
      restOnYZero: false,
    }).then((ruin) => {
      if (this.disposed) return;
      if (ruin) {
        const leftRuin = ruin.clone(true);
        leftRuin.scale.setScalar(1.38);
        leftRuin.position.set(-15.4, -0.6, -7.8);
        leftRuin.rotation.y = 0.55;
        const rightRuin = ruin.clone(true);
        rightRuin.scale.setScalar(1.42);
        rightRuin.position.set(15.8, -0.4, -7.2);
        rightRuin.rotation.y = -0.65;
        const backLeft = ruin.clone(true);
        backLeft.scale.setScalar(0.85);
        backLeft.position.set(-17.8, -3.6, 8.8);
        backLeft.rotation.y = 1.4;
        const backRight = ruin.clone(true);
        backRight.scale.setScalar(0.9);
        backRight.position.set(18.0, -3.2, 9.2);
        backRight.rotation.y = -1.2;
        this.scene.add(leftRuin, rightRuin, backLeft, backRight);
      } else {
        const ig = new THREE.Group();
        const top = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.7, 0.8, 7), flatMat(0x52ad45));
        const bot = new THREE.Mesh(new THREE.ConeGeometry(2.7, 5.2, 7), flatMat(0x7c6450));
        bot.rotation.x = Math.PI;
        bot.position.y = -3.0;
        const tr = createLowPolyTree('pine', 0.95);
        tr.position.y = 0.35;
        ig.add(top, bot, tr);
        ig.position.set(-15.5, -1.8, -8.5);
        this.scene.add(ig);
      }
    });

    for (let i = 0; i < 12; i++) {
      const cl = createCloudMesh(1.4 + (i % 3) * 0.5);
      cl.position.set(-28 + (i % 6) * 11, -7.5 - (i % 3) * 2.5, -18 + Math.floor(i / 6) * 24);
      this.scene.add(cl);
      this.clouds.push(cl);
    }
  }

  private async spawnAllContestants(playerSkin: HeroSkinId): Promise<void> {
    // 1. Player
    const playerActor = await instantiateHeroActor(playerSkin, 1.85);
    if (this.disposed) {
      playerActor.dispose();
      return;
    }
    const pStart = new THREE.Vector3(-4.1, 0, 4.1);
    playerActor.group.position.copy(pStart);
    this.scene.add(playerActor.group);

    this.player = {
      id: 'player',
      isPlayer: true,
      name: 'You',
      actor: playerActor,
      pos: pStart,
      velY: 0,
      grounded: true,
      facing: Math.PI,
      alive: true,
      falling: false,
      aiTargetTile: 0,
      aiTargetOffset: new THREE.Vector2(),
      aiThinkTimer: 0,
      aiSkill: 1,
    };
    this.contestants.push(this.player);

    // 2. 7 Animated AI Rivals!
    const rivalActors = await Promise.all(
      RIVAL_SKINS.map((sk) => instantiateHeroActor(sk, 1.8))
    );
    if (this.disposed) {
      rivalActors.forEach((a) => a.dispose());
      return;
    }

    rivalActors.forEach((actor, idx) => {
      const tile = idx % 4;
      const [cx, cz] = TILE_CENTERS[tile];
      const angle = (idx / 7) * Math.PI * 2;
      const pos = new THREE.Vector3(cx + Math.cos(angle) * 1.8, 0, cz + Math.sin(angle) * 1.8);
      actor.group.position.copy(pos);
      this.scene.add(actor.group);

      this.contestants.push({
        id: `rival-${idx}`,
        isPlayer: false,
        name: RIVAL_NAMES[idx],
        actor,
        pos,
        velY: 0,
        grounded: true,
        facing: 0,
        alive: true,
        falling: false,
        aiTargetTile: tile,
        aiTargetOffset: new THREE.Vector2((Math.random() - 0.5) * 4.2, (Math.random() - 0.5) * 4.2),
        aiThinkTimer: 0.4 + Math.random() * 1.1,
        aiSkill: 0.58 + (idx % 4) * 0.09,
      });
    });

    this.assignAiTargetsForRound();
    this.emitSnap();
  }

  private assignAiTargetsForRound(): void {
    const correctIdx = this.currentQuestion.correctIndex;
    for (const c of this.contestants) {
      if (c.isPlayer || !c.alive) continue;
      // AI picks correct tile based on skill, with slight late-round chaos
      const pickRight = Math.random() < c.aiSkill;
      if (pickRight) {
        c.aiTargetTile = correctIdx;
      } else {
        const wrongs = [0, 1, 2, 3].filter((i) => i !== correctIdx && i !== this.eliminatedHintIdx);
        c.aiTargetTile = wrongs[Math.floor(Math.random() * wrongs.length)];
      }
      c.aiTargetOffset.set((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.5);
      c.aiThinkTimer = 0.5 + Math.random() * 1.6;
    }
  }

  private getTileIndexAt(x: number, z: number): number | null {
    for (let i = 0; i < 4; i++) {
      const [cx, cz] = TILE_CENTERS[i];
      if (Math.abs(x - cx) <= TILE_HALF && Math.abs(z - cz) <= TILE_HALF) {
        return i;
      }
    }
    return null;
  }

  private isOnAnySupport(x: number, z: number): boolean {
    const tIdx = this.getTileIndexAt(x, z);
    if (tIdx !== null && !this.tiles[tIdx].dropped) return true;
    if (this.phase === 'choose') {
      // Stepping bridges active during choose phase
      if (Math.abs(x) <= 0.72 && Math.abs(Math.abs(z) - 4.1) <= 1.25) return true;
      if (Math.abs(z) <= 0.72 && Math.abs(Math.abs(x) - 4.1) <= 1.25) return true;
    }
    return false;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    this.keys.add(k);
    if (k === ' ' && this.player?.alive && this.player.grounded && !this.paused) {
      this.player.velY = 9.4;
      this.player.grounded = false;
      this.player.actor.group.scale.set(0.88, 1.16, 0.88);
      this.player.actor.playOneShot('jump', 0.45, 0.06);
      this.particles.burst(this.player.pos.clone().setY(0.1), 0xe2e8f0, 7, 4, 0.55);
      sfx.jump();
    } else if (k === 'q') {
      this.triggerDash();
    } else if (k === 'f' || k === 'r') {
      this.useHintPerk();
    } else if (k === 'p' || k === 'escape') {
      this.togglePause();
    }
  };

  triggerDash(): void {
    if (!this.player || !this.player.alive || this.paused) return;
    const p = this.player;
    const dirX = Math.sin(p.facing);
    const dirZ = Math.cos(p.facing);
    p.pos.x = Math.max(-7.5, Math.min(7.5, p.pos.x + dirX * 3.1));
    p.pos.z = Math.max(-7.5, Math.min(7.5, p.pos.z + dirZ * 3.1));
    if (p.grounded) {
      p.velY = 5.0;
      p.grounded = false;
    }
    p.actor.playOneShot('jump', 0.35, 0.05);
    this.particles.burst(p.pos.clone().setY(0.4), 0x38bdf8, 14, 6, 0.7);
    sfx.jump();
    this.emitSnap();
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  // Click-to-sprint convenience on bottom A/B/C/D answer cards!
  nudgeToTile(tileIdx: number): void {
    if (!this.player || !this.player.alive || this.phase !== 'choose' || this.paused) return;
    const [tx, tz] = TILE_CENTERS[tileIdx];
    this.player.pos.x = tx;
    this.player.pos.z = tz;
    this.player.velY = 5.6;
    this.player.grounded = false;
    this.player.actor.group.scale.set(0.88, 1.15, 0.88);
    this.player.actor.playOneShot('jump', 0.44, 0.06);
    this.particles.burst(new THREE.Vector3(tx, 0.2, tz), TILE_NUM[tileIdx], 12, 5, 0.7);
    sfx.jump();
    this.emitSnap();
  }

  useHintPerk(): void {
    if (this.hintUsedThisRun || this.phase !== 'choose' || this.paused || this.streak < 2) return;
    const wrongs = [0, 1, 2, 3].filter((i) => i !== this.currentQuestion.correctIndex);
    const chosen = wrongs[Math.floor(Math.random() * wrongs.length)];
    this.hintUsedThisRun = true;
    this.eliminatedHintIdx = chosen;
    this.timeLeft = Math.min(this.maxTime, this.timeLeft + 2.5);
    this.tiles[chosen].dimmed = true;
    this.tiles[chosen].group.position.y = -0.32;
    this.particles.burst(
      new THREE.Vector3(TILE_CENTERS[chosen][0], 0.3, TILE_CENTERS[chosen][1]),
      0x38bdf8,
      18,
      5.5,
      0.85
    );
    sfx.upgrade();
    this.emitSnap();
  }

  togglePause(): void {
    if (this.finished) return;
    this.paused = !this.paused;
    this.emitSnap();
  }

  private triggerDropPhase(): void {
    this.phase = 'drop';
    this.dropTimer = 2.65;
    const correctIdx = this.currentQuestion.correctIndex;

    // Hide bridges & drop the 3 wrong tiles with 3D shatter bursts!
    this.bridges.forEach((b) => (b.visible = false));
    for (const tile of this.tiles) {
      if (tile.idx !== correctIdx) {
        tile.dropped = true;
        tile.velY = -1.5;
        const [cx, cz] = TILE_CENTERS[tile.idx];
        this.particles.burst(new THREE.Vector3(cx, 0, cz), TILE_NUM[tile.idx], 24, 9.5, 1.15);
      } else {
        const [cx, cz] = TILE_CENTERS[tile.idx];
        this.particles.shockwave(new THREE.Vector3(cx, 0.15, cz), 0x22c55e, 4.6, 0.5);
      }
    }

    this.shake = 0.42;

    // Check every contestant!
    let playerSurvived = false;
    let usedShield = false;

    for (const c of this.contestants) {
      if (!c.alive) continue;
      const tIdx = this.getTileIndexAt(c.pos.x, c.pos.z);
      const safe = tIdx === correctIdx;
      if (safe) {
        if (c.isPlayer) playerSurvived = true;
        c.velY = 5.4;
        c.grounded = false;
        c.actor.playOneShot('jump', 0.45, 0.06);
      } else if (c.isPlayer && this.cloudShield) {
        // Cloud Rescue Shield saves you once!
        this.cloudShield = false;
        usedShield = true;
        playerSurvived = true;
        const [sx, sz] = TILE_CENTERS[correctIdx];
        c.pos.set(sx, 3.8, sz);
        c.velY = 2.0;
        c.grounded = false;
        this.particles.shockwave(new THREE.Vector3(sx, 0.25, sz), 0x38bdf8, 4.2);
      } else {
        c.alive = false;
        c.falling = true;
        c.velY = -1.2;
        c.actor.playOneShot('fall', 2.4, 0.06);
      }
    }

    if (playerSurvived && !usedShield) {
      this.streak += 1;
      this.roundsSurvived += 1;
      const pts = 200 + Math.min(this.streak - 1, 5) * 45;
      const coins = 14 + Math.min(this.streak, 5) * 3;
      this.score += pts;
      this.coinsWon += coins;
      if (this.streak === 4) this.cloudShield = true;

      sfx.gateSmash(this.streak);
      this.banner = {
        correct: true,
        headline: `SAFE ON TILE ${TILE_KEYS[correctIdx]}! +${pts} pts · +${coins} Coins (${this.streak}× Streak)`,
        detail: this.currentQuestion.source.explanation,
      };
      this.onRoundResolved(this.currentQuestion, true, this.streak);
    } else if (usedShield) {
      this.streak = 0;
      this.roundsSurvived += 1;
      sfx.upgrade();
      this.banner = {
        correct: false,
        headline: `CLOUD SHIELD SAVED YOU! Correct was ${TILE_KEYS[correctIdx]}`,
        detail: this.currentQuestion.source.explanation,
        addedWeakSpot: !this.currentQuestion.source.isProcedural,
      };
      this.onRoundResolved(this.currentQuestion, false, 0);
    } else {
      this.streak = 0;
      sfx.wrong();
      this.banner = {
        correct: false,
        headline: `DROPPED! Correct Tile was ${TILE_KEYS[correctIdx]}: "${this.currentQuestion.options[correctIdx]}"`,
        detail: this.currentQuestion.source.explanation,
        addedWeakSpot: !this.currentQuestion.source.isProcedural,
      };
      this.onRoundResolved(this.currentQuestion, false, 0);
    }

    this.emitSnap();
  }

  private advanceNextRound(): void {
    const aliveList = this.contestants.filter((c) => c.alive);
    const playerAlive = Boolean(this.player?.alive);

    if (!playerAlive) {
      const placement = Math.min(8, aliveList.length + 1);
      this.endMatch(false, placement);
      return;
    }

    // Victory if you outlast all 7 rivals OR clear all 8 rounds!
    if (aliveList.length === 1 || this.round >= SKYTILES_TOTAL_ROUNDS) {
      this.score += 450;
      this.coinsWon += 65;
      this.endMatch(true, 1);
      return;
    }

    this.round += 1;
    this.phase = 'choose';
    this.maxTime = Math.max(4.8, this.baseRoundTime - (this.round - 1) * 0.42);
    this.timeLeft = this.maxTime;
    this.eliminatedHintIdx = null;
    this.banner = null;

    // Restore all 4 tiles & bridges cleanly!
    this.bridges.forEach((b) => (b.visible = true));
    for (const tile of this.tiles) {
      tile.dropped = false;
      tile.dimmed = false;
      tile.velY = 0;
      tile.group.position.y = 0;
      tile.group.rotation.set(0, 0, 0);
    }

    this.currentQuestion = this.getNextQuestion();
    this.assignAiTargetsForRound();
    this.emitSnap();
  }

  private endMatch(victory: boolean, placement: number): void {
    if (this.finished) return;
    this.finished = true;
    this.phase = 'ended';
    if (victory) sfx.victory();
    else sfx.defeat();
    this.onFinish({
      victory,
      score: this.score,
      roundsSurvived: this.roundsSurvived,
      placement,
      coinsWon: this.coinsWon,
    });
  }

  private update(dt: number): void {
    if (this.paused || this.finished) return;

    // 1. Phase timers
    if (this.phase === 'choose') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.triggerDropPhase();
      }
    } else if (this.phase === 'drop') {
      this.dropTimer -= dt;
      // Animate falling shattered tiles!
      for (const tile of this.tiles) {
        if (tile.dropped) {
          tile.velY -= 26 * dt;
          tile.group.position.y += tile.velY * dt;
          tile.group.rotation.x += dt * 0.7;
          tile.group.rotation.z += dt * 0.45;
        }
      }
      if (this.dropTimer <= 0) {
        this.advanceNextRound();
      }
    }

    // 2. Update Player Controls (WASD / Arrows + Jump)
    if (this.player) {
      const p = this.player;
      if (p.alive) {
        let ix = 0;
        let iz = 0;
        if (this.keys.has('w') || this.keys.has('arrowup')) iz -= 1;
        if (this.keys.has('s') || this.keys.has('arrowdown')) iz += 1;
        if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
        if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;

        const moving = ix !== 0 || iz !== 0;
        const baseSpeed = this.streak >= 2 ? 9.4 : 7.8;
        const speed = this.keys.has('shift') ? baseSpeed * 1.25 : baseSpeed;
        if (moving) {
          const len = Math.hypot(ix, iz);
          ix /= len;
          iz /= len;
          p.pos.x = Math.max(-7.5, Math.min(7.5, p.pos.x + ix * speed * dt));
          p.pos.z = Math.max(-7.5, Math.min(7.5, p.pos.z + iz * speed * dt));
          p.facing = lerpAngle(p.facing, Math.atan2(ix, iz), dt * 16);
          if (p.grounded) {
            p.actor.play('run', 0.1);
            if (Math.random() < 0.20) {
              this.particles.burst(p.pos.clone().setY(0.12), 0xffffff, 1, 1.3, 0.35);
            }
          }
        } else if (p.grounded) {
          p.actor.play('idle', 0.14);
        }

        // Gravity, platform landing & tactile squash-stretch!
        const supported = this.isOnAnySupport(p.pos.x, p.pos.z);
        if (!p.grounded || !supported) {
          p.velY -= 25 * dt;
          p.pos.y += p.velY * dt;
          if (supported && p.pos.y <= 0 && p.velY <= 0) {
            p.pos.y = 0;
            p.velY = 0;
            p.grounded = true;
            p.actor.group.scale.set(1.16, 0.84, 1.16);
            this.particles.burst(p.pos.clone().setY(0.1), 0xf8fafc, 5, 2.8, 0.45);
          } else if (p.pos.y < -10) {
            // Fell off outer gap
            p.alive = false;
            p.falling = true;
            p.actor.playOneShot('fall', 2.4, 0.06);
          }
        }
      } else if (p.falling) {
        p.velY -= 24 * dt;
        p.pos.y += p.velY * dt;
      }

      p.actor.group.position.copy(p.pos);
      p.actor.group.rotation.y = p.facing;
      p.actor.group.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 12));
      p.actor.update(dt, this.elapsed, 1, p.pos.y);

      // Update floating golden player marker arrow
      this.playerMarker.visible = p.alive;
      this.playerMarker.position.set(p.pos.x, p.pos.y + 2.55 + Math.sin(this.elapsed * 6) * 0.16, p.pos.z);
      this.playerMarker.rotation.y = this.elapsed * 2.5;
    }

    // 3. Update 7 Animated AI Rivals
    for (const c of this.contestants) {
      if (c.isPlayer) continue;
      if (c.alive) {
        if (this.phase === 'choose') {
          c.aiThinkTimer -= dt;
          if (c.aiThinkTimer <= 0) {
            const [tx, tz] = TILE_CENTERS[c.aiTargetTile];
            const gx = tx + c.aiTargetOffset.x;
            const gz = tz + c.aiTargetOffset.y;
            const dx = gx - c.pos.x;
            const dz = gz - c.pos.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.45) {
              const spd = 6.2;
              c.pos.x += (dx / dist) * spd * dt;
              c.pos.z += (dz / dist) * spd * dt;
              c.facing = lerpAngle(c.facing, Math.atan2(dx, dz), dt * 11);
              if (c.grounded) c.actor.play('run', 0.1);
              // Jump dramatically when crossing the center gap!
              if (c.grounded && (Math.abs(c.pos.x) < 0.7 || Math.abs(c.pos.z) < 0.7)) {
                c.velY = 8.4;
                c.grounded = false;
                c.actor.playOneShot('jump', 0.44, 0.06);
              }
            } else if (c.grounded) {
              c.actor.play('idle', 0.15);
            }
          }
        }
        if (!c.grounded) {
          c.velY -= 24 * dt;
          c.pos.y += c.velY * dt;
          if (c.pos.y <= 0 && c.velY <= 0) {
            c.pos.y = 0;
            c.velY = 0;
            c.grounded = true;
            c.actor.group.scale.set(1.14, 0.86, 1.14);
          }
        }
      } else if (c.falling) {
        c.velY -= 24 * dt;
        c.pos.y += c.velY * dt;
      }

      c.actor.group.position.copy(c.pos);
      c.actor.group.rotation.y = c.facing;
      c.actor.group.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 12));
      c.actor.update(dt, this.elapsed, 1, c.pos.y);
    }

    // 4. Camera gently tracks player + shakes on tile shatter
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const px = this.player ? this.player.pos.x * 0.22 : 0;
    const pz = this.player ? this.player.pos.z * 0.16 : 0;
    this.camera.position.set(px - 3.4 + sx, 13.8 + sy, 17.4 + pz);
    this.camera.lookAt(px * 0.45, -0.35, pz * 0.35 - 0.6);

    for (const cl of this.clouds) {
      cl.position.x += dt * 0.7;
      if (cl.position.x > 34) cl.position.x = -34;
    }
  }

  private emitSnap(): void {
    const aliveCount = this.contestants.filter((c) => c.alive).length || 8;
    const tileIdx = this.player ? this.getTileIndexAt(this.player.pos.x, this.player.pos.z) : null;
    this.onSnap({
      round: this.round,
      totalRounds: SKYTILES_TOTAL_ROUNDS,
      phase: this.phase,
      timeLeft: Number(this.timeLeft.toFixed(1)),
      maxTime: this.maxTime,
      aliveCount,
      totalContestants: 8,
      currentTile: tileIdx,
      score: this.score,
      streak: this.streak,
      coinsWon: this.coinsWon,
      hintAvailable: !this.hintUsedThisRun && this.streak >= 2 && this.phase === 'choose',
      eliminatedHintIdx: this.eliminatedHintIdx,
      cloudShield: this.cloudShield,
      speedBoosted: this.streak >= 2,
      paused: this.paused,
      question: this.currentQuestion,
      banner: this.banner,
    });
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
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.elapsed += dt;

      this.update(dt);
      this.particles.update(dt);
      this.renderer.render(this.scene, this.camera);

      this.snapAcc += dt;
      if (this.snapAcc >= 0.08) {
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
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    for (const c of this.contestants) c.actor.dispose();
    for (const t of this.tiles) t.texture.dispose();
    this.particles.dispose();
    disposeScene(this.scene, this.renderer);
  }
}
