import * as THREE from 'three';
import type { HeroSkinId, SubjectId } from '../../types';
import { SUBJECT_MAP } from '../../config/subjects';
import {
  Particle3DSystem,
  animateHeroRig,
  createCloudMesh,
  createHeroMesh,
  createMonsterMesh,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
  type HeroRig,
  type MonsterVisualKind,
} from '../../three/sceneKit';
import { sfx } from '../../utils/audio';

export type ArenaUpgradeId = 'multishot' | 'blades' | 'storm' | 'speed' | 'power' | 'heal';

export interface ArenaUpgradeOption {
  id: ArenaUpgradeId;
  title: string;
  desc: string;
  badge: string;
}

export const ARENA_UPGRADE_POOL: ArenaUpgradeOption[] = [
  { id: 'multishot', title: 'Multi-Bolt Volley', desc: 'Fire +1 extra energy bolt every shot', badge: 'OFFENSE' },
  { id: 'blades', title: 'Orbiting Fire Blades', desc: 'Add a spinning 3D fire sword orbiting you', badge: '3D ORBIT' },
  { id: 'storm', title: 'Storm Pulse Aura', desc: 'Periodically zaps nearby monsters with lightning', badge: 'LIGHTNING' },
  { id: 'power', title: 'Overcharge Core', desc: '+35% bolt damage & +18% faster fire rate', badge: 'POWER' },
  { id: 'speed', title: 'Winged Boots', desc: '+20% sprint speed & faster Space Dash', badge: 'MOBILITY' },
  { id: 'heal', title: 'Royal Elixir', desc: 'Heal +45 HP & increase Max HP by +20', badge: 'SURVIVAL' },
];

export const ARENA_TOTAL_WAVES = 5;
const ARENA_RADIUS = 14.2;

export interface ArenaHudSnap {
  hp: number;
  maxHp: number;
  xp: number;
  xpNeeded: number;
  level: number;
  wave: number;
  totalWaves: number;
  score: number;
  kills: number;
  dashReadyPct: number;
  shrineActive: boolean;
  boss: { name: string; hp: number; maxHp: number } | null;
  upgrades: { multishot: number; blades: number; storm: number };
  paused: boolean;
}

interface ArenaMonster {
  id: number;
  kind: MonsterVisualKind;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  xpValue: number;
  isBoss: boolean;
  shootTimer: number;
  group: THREE.Group;
  hpBarFg: THREE.Mesh;
}

interface BoltProj {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  damage: number;
  life: number;
  enemyShot: boolean;
}

interface GemDrop {
  mesh: THREE.Mesh;
  xp: number;
  isHeal: boolean;
}

interface LightningFx {
  line: THREE.Line;
  life: number;
}

export class Arena3DEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particles: Particle3DSystem;
  private heroRig: HeroRig;
  private subjectId: SubjectId;

  private onSnap: (snap: ArenaHudSnap) => void;
  private onTriggerForge: (reason: 'level' | 'shrine') => void;
  private onFinish: (summary: {
    victory: boolean;
    score: number;
    kills: number;
    wave: number;
    bossDefeated: boolean;
  }) => void;

  // Input keys
  private keys = new Set<string>();

  // Hero State
  private heroPos = new THREE.Vector3(0, 0, 0);
  private heroFacing = 0;
  private hp = 100;
  private maxHp = 100;
  private invulnTimer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashMaxCd = 2.4;
  private dashDir = new THREE.Vector3(0, 0, -1);

  // Progression & Upgrades
  private xp = 0;
  private xpNeeded = 55;
  private level = 1;
  private moveSpeed = 7.4;
  private boltDamage = 26;
  private fireRate = 2.3;
  private fireCooldown = 0;
  private multishot = 1;
  private bladeCount = 0;
  private stormLevel = 0;
  private stormCooldown = 0;
  private orbitGroup = new THREE.Group();
  private orbitAngle = 0;

  // Wave & World
  private wave = 1;
  private waveKills = 0;
  private waveGoal = 10;
  private totalKills = 0;
  private score = 0;
  private bossSpawned = false;
  private bossDefeated = false;
  private spawnTimer = 0.6;
  private paused = false;
  private modalPaused = false;
  private finished = false;
  private shake = 0;

  private monsters: ArenaMonster[] = [];
  private bolts: BoltProj[] = [];
  private gems: GemDrop[] = [];
  private arcs: LightningFx[] = [];
  private clouds: THREE.Group[] = [];
  private pillars: { x: number; z: number; r: number }[] = [];
  private shrineGroup: THREE.Group | null = null;
  private shrinePos = new THREE.Vector3();
  private shrineRespawn = 7;

  private nextId = 1;
  private raf = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapAcc = 0;
  private ro: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement,
    skinId: HeroSkinId,
    subjectId: SubjectId,
    onSnap: (snap: ArenaHudSnap) => void,
    onTriggerForge: (reason: 'level' | 'shrine') => void,
    onFinish: (summary: {
      victory: boolean;
      score: number;
      kills: number;
      wave: number;
      bossDefeated: boolean;
    }) => void
  ) {
    this.canvas = canvas;
    this.subjectId = subjectId;
    this.onSnap = onSnap;
    this.onTriggerForge = onTriggerForge;
    this.onFinish = onFinish;

    this.renderer = createStylizedRenderer(canvas);
    this.scene = new THREE.Scene();
    setupSunlitLighting(this.scene, {
      skyTop: '#1E5B94',
      skyMid: '#68BDE8',
      skyBottom: '#FDE4A8',
      fogColor: 0x99d2ef,
      fogDensity: 0.01,
      sunPos: [16, 30, 14],
      shadowBounds: 22,
    });

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.2, 160);
    this.particles = new Particle3DSystem(this.scene);

    this.buildColosseumArena();

    this.heroRig = createHeroMesh(skinId, 1.0);
    this.scene.add(this.heroRig.group);
    this.scene.add(this.orbitGroup);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) this.ro.observe(canvas.parentElement);

    this.emitSnap();
  }

  private buildColosseumArena(): void {
    // Circular sunlit colosseum floor
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_RADIUS + 1.1, ARENA_RADIUS + 1.8, 1.8, 24),
      flatMat(0xd6c7a6, { roughness: 0.85 })
    );
    floor.position.y = -0.9;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Inner decorative emerald & gold inlay ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(5.5, 6.1, 32),
      new THREE.MeshBasicMaterial({ color: 0xf5b731, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    this.scene.add(ring);

    const centerTile = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 0.06, 8),
      flatMat(0x4ead45, { roughness: 0.85 })
    );
    centerTile.position.y = 0.02;
    centerTile.receiveShadow = true;
    this.scene.add(centerTile);

    // Colosseum outer wall blocks
    const wallMat = flatMat(0x948b7c);
    const capMat = flatMat(0xc84b31);
    const segs = 16;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wx = Math.cos(a) * (ARENA_RADIUS + 0.8);
      const wz = Math.sin(a) * (ARENA_RADIUS + 0.8);
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.9), wallMat);
      block.position.set(wx, 0.9, wz);
      block.rotation.y = -a + Math.PI / 2;
      block.castShadow = true;
      block.receiveShadow = true;
      this.scene.add(block);

      if (i % 2 === 0) {
        const banner = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 0.45), capMat);
        banner.position.set(wx * 1.01, 2.2, wz * 1.01);
        this.scene.add(banner);
      }
    }

    // 4 Tactical Stone Pillars inside arena (players can kite around!)
    const pillarGeo = new THREE.CylinderGeometry(0.78, 0.92, 3.2, 7);
    const pMat = flatMat(0xbdb4a0);
    const pCoords: [number, number][] = [
      [-6.8, -6.8],
      [6.8, -6.8],
      [-6.8, 6.8],
      [6.8, 6.8],
    ];
    for (const [px, pz] of pCoords) {
      const p = new THREE.Mesh(pillarGeo, pMat);
      p.position.set(px, 1.6, pz);
      p.castShadow = true;
      p.receiveShadow = true;
      this.scene.add(p);
      this.pillars.push({ x: px, z: pz, r: 1.0 });
    }

    // Floating clouds around island
    for (let i = 0; i < 6; i++) {
      const cl = createCloudMesh(1.3);
      cl.position.set(-24 + i * 9.5, 8.5 + (i % 2) * 2.5, -20 - (i % 3) * 4);
      this.scene.add(cl);
      this.clouds.push(cl);
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      if (!this.modalPaused) e.preventDefault();
    }
    this.keys.add(k);
    if ((k === ' ' || k === 'shift') && !this.paused && !this.modalPaused && !this.finished) {
      this.triggerDash();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  triggerDash(): void {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return;
    this.dashTimer = 0.22;
    this.dashCooldown = this.dashMaxCd;
    this.invulnTimer = Math.max(this.invulnTimer, 0.34);
    this.particles.burst(this.heroPos.clone().setY(0.8), 0x38bdf8, 14, 7, 0.85);
    sfx.dash();
  }

  setModalPaused(v: boolean): void {
    this.modalPaused = v;
    if (v) this.keys.clear();
  }

  togglePause(): void {
    if (this.finished) return;
    this.paused = !this.paused;
    this.emitSnap();
  }

  applyUpgrade(id: ArenaUpgradeId): void {
    if (id === 'multishot') {
      this.multishot = Math.min(5, this.multishot + 1);
    } else if (id === 'blades') {
      this.bladeCount = Math.min(5, this.bladeCount + 1);
      this.rebuildOrbitBlades();
    } else if (id === 'storm') {
      this.stormLevel = Math.min(4, this.stormLevel + 1);
    } else if (id === 'power') {
      this.boltDamage = Math.round(this.boltDamage * 1.35);
      this.fireRate = Number((this.fireRate * 1.18).toFixed(2));
    } else if (id === 'speed') {
      this.moveSpeed = Math.min(12, this.moveSpeed * 1.18);
      this.dashMaxCd = Math.max(1.0, this.dashMaxCd * 0.84);
    } else if (id === 'heal') {
      this.maxHp += 20;
      this.hp = Math.min(this.maxHp, this.hp + 45);
    }

    // Unleashes a glorious 3D Nova knocking back & damaging close foes!
    this.triggerKnockbackNova(5.5, 45);
    sfx.levelUp();
    this.emitSnap();
  }

  triggerKnockbackNova(radius = 4.5, dmg = 18): void {
    this.particles.shockwave(this.heroPos.clone().setY(0.2), 0xf5b731, radius, 0.45);
    this.particles.burst(this.heroPos.clone().setY(1.0), 0xfde047, 20, 8.5, 0.9);
    for (const m of this.monsters) {
      const dist = m.group.position.distanceTo(this.heroPos);
      if (dist <= radius) {
        const push = m.group.position.clone().sub(this.heroPos).setY(0).normalize();
        m.group.position.addScaledVector(push, 3.2);
        this.damageMonster(m, dmg);
      }
    }
  }

  private rebuildOrbitBlades(): void {
    while (this.orbitGroup.children.length > 0) {
      this.orbitGroup.remove(this.orbitGroup.children[0]);
    }
    const bladeMat = flatMat(0xf97316, { emissive: 0xdc2626, emissiveIntensity: 0.65 });
    const hiltMat = flatMat(0xf5b731);
    for (let i = 0; i < this.bladeCount; i++) {
      const a = (i / this.bladeCount) * Math.PI * 2;
      const g = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 1.35), bladeMat);
      const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.14), hiltMat);
      hilt.position.z = -0.42;
      g.add(blade, hilt);
      g.position.set(Math.cos(a) * 2.55, 1.05, Math.sin(a) * 2.55);
      g.rotation.y = -a;
      this.orbitGroup.add(g);
    }
  }

  private spawnKnowledgeShrine(): void {
    if (this.shrineGroup) return;
    const angle = Math.random() * Math.PI * 2;
    const r = 4.5 + Math.random() * 6.5;
    this.shrinePos.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);

    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.1, 0.35, 6),
      flatMat(0xf5b731, { metalness: 0.4 })
    );
    base.position.y = 0.18;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      flatMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.75 })
    );
    crystal.position.y = 1.45;
    crystal.name = 'crystal';
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.38, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.08;
    g.add(base, crystal, halo);
    g.position.copy(this.shrinePos);
    this.scene.add(g);
    this.shrineGroup = g;
    this.particles.shockwave(this.shrinePos.clone().setY(0.2), 0x38bdf8, 3.0);
  }

  private removeShrine(): void {
    if (!this.shrineGroup) return;
    this.scene.remove(this.shrineGroup);
    this.shrineGroup = null;
    this.shrineRespawn = 12;
  }

  private spawnMonster(isBoss = false): void {
    const angle = Math.random() * Math.PI * 2;
    const sx = Math.cos(angle) * (ARENA_RADIUS - 1.2);
    const sz = Math.sin(angle) * (ARENA_RADIUS - 1.2);

    const subj = SUBJECT_MAP[this.subjectId];
    let kind: MonsterVisualKind = 'slime';
    let maxHp = 42;
    let speed = 3.2;
    let damage = 11;
    let radius = 0.8;
    let xpValue = 16;

    if (isBoss) {
      kind = 'boss';
      maxHp = 680;
      speed = 3.3;
      damage = 20;
      radius = 1.45;
      xpValue = 80;
    } else if (this.wave === 1) {
      kind = Math.random() < 0.6 ? 'slime' : 'goblin';
      maxHp = kind === 'slime' ? 38 : 48;
      speed = kind === 'slime' ? 2.9 : 3.7;
    } else if (this.wave === 2) {
      kind = Math.random() < 0.5 ? 'skeleton' : 'goblin';
      maxHp = 55;
      speed = 4.2;
      damage = 13;
      xpValue = 19;
    } else if (this.wave === 3) {
      kind = Math.random() < 0.45 ? 'orc' : 'skeleton';
      maxHp = kind === 'orc' ? 115 : 64;
      speed = kind === 'orc' ? 2.8 : 4.4;
      damage = 15;
      xpValue = 24;
    } else {
      kind = Math.random() < 0.5 ? 'knight' : 'orc';
      maxHp = kind === 'knight' ? 145 : 120;
      speed = 3.4;
      damage = 17;
      xpValue = 28;
    }

    const mesh = createMonsterMesh(
      kind,
      isBoss ? subj.bossPrimaryNum : undefined,
      isBoss ? subj.bossSecondaryNum : undefined
    );
    mesh.position.set(sx, 0, sz);

    const barW = isBoss ? 2.6 : 1.1;
    const barY = isBoss ? 3.8 : 2.1;
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    bg.position.set(0, barY, 0);
    const fg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW - 0.06, 0.11),
      new THREE.MeshBasicMaterial({ color: isBoss ? 0xf59e0b : 0xef5b3b, side: THREE.DoubleSide })
    );
    fg.position.set(0, barY, 0.02);
    mesh.add(bg, fg);
    this.scene.add(mesh);

    this.monsters.push({
      id: this.nextId++,
      kind,
      hp: maxHp,
      maxHp,
      speed,
      damage,
      radius,
      xpValue,
      isBoss,
      shootTimer: 2.2,
      group: mesh,
      hpBarFg: fg,
    });
  }

  private damageMonster(m: ArenaMonster, dmg: number): void {
    if (m.hp <= 0) return;
    m.hp -= dmg;
    m.hpBarFg.scale.x = Math.max(0.001, m.hp / m.maxHp);
    if (m.hp <= 0) {
      this.totalKills += 1;
      this.waveKills += 1;
      this.score += m.isBoss ? 800 : 45 + this.wave * 10;
      this.particles.burst(
        m.group.position.clone().setY(1.0),
        m.isBoss ? 0xf5b731 : 0xef5b3b,
        m.isBoss ? 40 : 12,
        m.isBoss ? 11 : 6,
        m.isBoss ? 1.4 : 0.85
      );
      if (m.isBoss) {
        this.bossDefeated = true;
        this.particles.shockwave(m.group.position.clone().setY(0.2), 0xf5b731, 7.0);
        this.shake = 0.7;
      }

      // Drop 3D XP Gem (or rare Heal Orb)
      const isHeal = !m.isBoss && Math.random() < 0.14;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(isHeal ? 0.36 : 0.28, 0),
        flatMat(isHeal ? 0x22c55e : 0x38bdf8, {
          emissive: isHeal ? 0x16a34a : 0x0284c7,
          emissiveIntensity: 0.65,
        })
      );
      gem.position.set(m.group.position.x, 0.55, m.group.position.z);
      this.scene.add(gem);
      this.gems.push({ mesh: gem, xp: m.xpValue, isHeal });

      this.scene.remove(m.group);

      if (m.isBoss) {
        this.finishRun(true);
      } else if (this.wave < ARENA_TOTAL_WAVES && this.waveKills >= this.waveGoal) {
        this.wave += 1;
        this.waveKills = 0;
        this.waveGoal = 10 + this.wave * 3;
        sfx.upgrade();
        if (this.wave === ARENA_TOTAL_WAVES && !this.bossSpawned) {
          this.bossSpawned = true;
          this.spawnMonster(true);
        }
      }
    }
  }

  private fireHeroBolts(): void {
    const alive = this.monsters.filter((m) => m.hp > 0);
    if (alive.length === 0) return;
    let nearest = alive[0];
    let bestD = nearest.group.position.distanceTo(this.heroPos);
    for (const m of alive) {
      const d = m.group.position.distanceTo(this.heroPos);
      if (d < bestD) {
        bestD = d;
        nearest = m;
      }
    }
    if (bestD > 16) return;

    const baseDir = nearest.group.position.clone().sub(this.heroPos).setY(0).normalize();
    const baseAngle = Math.atan2(baseDir.x, baseDir.z);
    const spread = 0.18;
    const count = this.multishot;
    const boltMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spread;
      const a = baseAngle + offset;
      const vel = new THREE.Vector3(Math.sin(a) * 18, 0, Math.cos(a) * 18);
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), boltMat);
      mesh.position.set(this.heroPos.x, 1.05, this.heroPos.z);
      this.scene.add(mesh);
      this.bolts.push({ mesh, vel, damage: this.boltDamage, life: 1.1, enemyShot: false });
    }
    sfx.shoot('bolt');
  }

  private finishRun(victory: boolean): void {
    if (this.finished) return;
    this.finished = true;
    if (victory) sfx.victory();
    else sfx.defeat();
    this.onFinish({
      victory,
      score: this.score + (victory ? 500 : 0),
      kills: this.totalKills,
      wave: this.wave,
      bossDefeated: this.bossDefeated,
    });
  }

  private update(dt: number): void {
    if (this.paused || this.modalPaused || this.finished) return;

    // 1. Movement input
    let ix = 0;
    let iz = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) iz -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) iz += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;

    const moving = ix !== 0 || iz !== 0;
    if (moving) {
      const len = Math.hypot(ix, iz);
      ix /= len;
      iz /= len;
      this.dashDir.set(ix, 0, iz);
      this.heroFacing = Math.atan2(ix, iz);
    }

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    let stepSpeed = this.moveSpeed;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      stepSpeed = this.moveSpeed * 3.1;
      this.heroPos.addScaledVector(this.dashDir, stepSpeed * dt);
    } else if (moving) {
      this.heroPos.x += ix * stepSpeed * dt;
      this.heroPos.z += iz * stepSpeed * dt;
    }

    // Clamp inside circular colosseum & collide smoothly with 4 pillars
    const distFromCenter = Math.hypot(this.heroPos.x, this.heroPos.z);
    if (distFromCenter > ARENA_RADIUS - 0.8) {
      const s = (ARENA_RADIUS - 0.8) / distFromCenter;
      this.heroPos.x *= s;
      this.heroPos.z *= s;
    }
    for (const pil of this.pillars) {
      const dx = this.heroPos.x - pil.x;
      const dz = this.heroPos.z - pil.z;
      const d = Math.hypot(dx, dz);
      const minD = pil.r + 0.55;
      if (d < minD && d > 0.001) {
        this.heroPos.x = pil.x + (dx / d) * minD;
        this.heroPos.z = pil.z + (dz / d) * minD;
      }
    }

    this.heroRig.group.position.copy(this.heroPos);
    this.heroRig.group.rotation.y = this.heroFacing;
    this.heroRig.group.visible = this.invulnTimer <= 0 || Math.floor(this.elapsed * 20) % 2 === 0;
    animateHeroRig(this.heroRig, this.elapsed, moving || this.dashTimer > 0 ? 1.1 : 0.15, 0);

    // 2. Orbiting 3D Fire Blades!
    this.orbitGroup.position.copy(this.heroPos);
    if (this.bladeCount > 0) {
      this.orbitAngle += dt * 4.2;
      this.orbitGroup.rotation.y = this.orbitAngle;
      for (const m of this.monsters) {
        if (m.hp <= 0) continue;
        const dist = Math.hypot(
          m.group.position.x - this.heroPos.x,
          m.group.position.z - this.heroPos.z
        );
        if (Math.abs(dist - 2.55) < 0.95 + m.radius * 0.4) {
          this.damageMonster(m, 34 * dt * (1 + this.bladeCount * 0.2));
        }
      }
    }

    // 3. Storm Pulse Aura!
    if (this.stormLevel > 0) {
      this.stormCooldown -= dt;
      if (this.stormCooldown <= 0) {
        const targets = this.monsters
          .filter((m) => m.hp > 0 && m.group.position.distanceTo(this.heroPos) <= 8.5)
          .slice(0, 1 + this.stormLevel);
        if (targets.length > 0) {
          this.stormCooldown = Math.max(1.2, 2.8 - this.stormLevel * 0.35);
          sfx.shoot('lightning');
          for (const t of targets) {
            const pts = [
              this.heroPos.clone().setY(1.2),
              this.heroPos
                .clone()
                .lerp(t.group.position, 0.5)
                .setY(1.9 + Math.random() * 0.6),
              t.group.position.clone().setY(1.1),
            ];
            const line = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(pts),
              new THREE.LineBasicMaterial({ color: 0x38bdf8 })
            );
            this.scene.add(line);
            this.arcs.push({ line, life: 0.22 });
            this.damageMonster(t, 28 + this.stormLevel * 14);
          }
        }
      }
    }

    // 4. Auto-fire Hero Bolts
    this.fireCooldown -= dt;
    if (this.fireCooldown <= 0) {
      this.fireHeroBolts();
      this.fireCooldown = 1 / this.fireRate;
    }

    // 5. Knowledge Shrine respawn & touch check
    if (!this.shrineGroup) {
      this.shrineRespawn -= dt;
      if (this.shrineRespawn <= 0) this.spawnKnowledgeShrine();
    } else {
      const cry = this.shrineGroup.getObjectByName('crystal');
      if (cry) {
        cry.rotation.y += dt * 2.2;
        cry.position.y = 1.45 + Math.sin(this.elapsed * 3) * 0.22;
      }
      if (this.heroPos.distanceTo(this.shrinePos) < 1.55) {
        this.removeShrine();
        sfx.levelUp();
        this.onTriggerForge('shrine');
        return;
      }
    }

    // 6. Spawn monsters up to cap
    const cap = this.wave === ARENA_TOTAL_WAVES ? 8 : 6 + this.wave * 2;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.monsters.length < cap) {
      this.spawnMonster(false);
      this.spawnTimer = Math.max(0.65, 1.85 - this.wave * 0.2);
    }

    // 7. Update 3D Monsters
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (m.hp <= 0) {
        this.monsters.splice(i, 1);
        continue;
      }

      const toHero = this.heroPos.clone().sub(m.group.position).setY(0);
      const dist = toHero.length();
      if (dist > 0.1) {
        toHero.divideScalar(dist);
        m.group.position.addScaledVector(toHero, m.speed * dt);
        m.group.rotation.y = Math.atan2(toHero.x, toHero.z);
        m.group.position.y = Math.abs(Math.sin(this.elapsed * 8 + m.id)) * 0.14;
      }

      // Boss fires 6-way radial 3D fireballs!
      if (m.isBoss) {
        m.shootTimer -= dt;
        if (m.shootTimer <= 0) {
          m.shootTimer = 2.6;
          const bMat = new THREE.MeshBasicMaterial({ color: 0xef5b3b });
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + this.elapsed;
            const bMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), bMat);
            bMesh.position.set(m.group.position.x, 1.1, m.group.position.z);
            this.scene.add(bMesh);
            this.bolts.push({
              mesh: bMesh,
              vel: new THREE.Vector3(Math.sin(a) * 8.5, 0, Math.cos(a) * 8.5),
              damage: 14,
              life: 2.2,
              enemyShot: true,
            });
          }
        }
      }

      // Touch hero damage
      if (dist < m.radius + 0.55 && this.invulnTimer <= 0) {
        this.hp = Math.max(0, this.hp - m.damage);
        this.invulnTimer = 0.9;
        this.shake = 0.45;
        this.particles.burst(this.heroPos.clone().setY(1.0), 0xef5b3b, 14, 7, 0.85);
        sfx.wrong();
        if (this.hp <= 0) {
          this.finishRun(false);
          return;
        }
      }
    }

    // 8. Update Bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      let remove = b.life <= 0;

      if (!remove && b.enemyShot) {
        if (
          this.invulnTimer <= 0 &&
          Math.hypot(b.mesh.position.x - this.heroPos.x, b.mesh.position.z - this.heroPos.z) < 0.75
        ) {
          this.hp = Math.max(0, this.hp - b.damage);
          this.invulnTimer = 0.7;
          this.shake = 0.35;
          sfx.wrong();
          remove = true;
          if (this.hp <= 0) {
            this.finishRun(false);
            return;
          }
        }
      } else if (!remove) {
        for (const m of this.monsters) {
          if (
            m.hp > 0 &&
            Math.hypot(
              b.mesh.position.x - m.group.position.x,
              b.mesh.position.z - m.group.position.z
            ) <
              m.radius + 0.35
          ) {
            this.damageMonster(m, b.damage);
            this.particles.burst(b.mesh.position.clone(), 0xfde047, 5, 4, 0.5);
            sfx.hitEnemy(false);
            remove = true;
            break;
          }
        }
      }

      if (remove) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        (b.mesh.material as THREE.Material).dispose();
        this.bolts.splice(i, 1);
      }
    }

    // 9. Magnet-collect 3D XP Gems & Heal Orbs
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      g.mesh.rotation.y += dt * 3;
      const dx = this.heroPos.x - g.mesh.position.x;
      const dz = this.heroPos.z - g.mesh.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 4.5 && d > 0.01) {
        g.mesh.position.x += (dx / d) * 11 * dt;
        g.mesh.position.z += (dz / d) * 11 * dt;
      }
      if (d < 0.95) {
        this.scene.remove(g.mesh);
        g.mesh.geometry.dispose();
        (g.mesh.material as THREE.Material).dispose();
        this.gems.splice(i, 1);
        if (g.isHeal) {
          this.hp = Math.min(this.maxHp, this.hp + 20);
          sfx.upgrade();
        } else {
          this.xp += g.xp;
          this.score += 10;
          sfx.coin();
          if (this.xp >= this.xpNeeded) {
            this.xp -= this.xpNeeded;
            this.level += 1;
            this.xpNeeded = Math.round(this.xpNeeded * 1.28);
            this.onTriggerForge('level');
            return;
          }
        }
      }
    }

    // 10. Decay lightning lines
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) {
        this.scene.remove(this.arcs[i].line);
        this.arcs[i].line.geometry.dispose();
        (this.arcs[i].line.material as THREE.Material).dispose();
        this.arcs.splice(i, 1);
      }
    }

    // Smooth top-angled 3D Follow Camera
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const targetCamX = this.heroPos.x * 0.65;
    const targetCamZ = this.heroPos.z * 0.65 + 14.5;
    this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(1, dt * 7) + sx;
    this.camera.position.y = 14.5 + sy;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(1, dt * 7);
    this.camera.lookAt(this.heroPos.x * 0.7, 0.5, this.heroPos.z * 0.7);
  }

  private emitSnap(): void {
    const bossInst = this.monsters.find((m) => m.isBoss && m.hp > 0);
    const subj = SUBJECT_MAP[this.subjectId];
    this.onSnap({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      xp: this.xp,
      xpNeeded: this.xpNeeded,
      level: this.level,
      wave: this.wave,
      totalWaves: ARENA_TOTAL_WAVES,
      score: this.score,
      kills: this.totalKills,
      dashReadyPct: Math.round(((this.dashMaxCd - this.dashCooldown) / this.dashMaxCd) * 100),
      shrineActive: Boolean(this.shrineGroup),
      boss: bossInst
        ? { name: subj.bossName, hp: Math.max(0, Math.round(bossInst.hp)), maxHp: bossInst.maxHp }
        : null,
      upgrades: {
        multishot: this.multishot,
        blades: this.bladeCount,
        storm: this.stormLevel,
      },
      paused: this.paused,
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
      for (const cl of this.clouds) {
        cl.position.x += dt * 0.5;
        if (cl.position.x > 26) cl.position.x = -26;
      }

      this.renderer.render(this.scene, this.camera);

      this.snapAcc += dt;
      if (this.snapAcc >= 0.1) {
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
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.particles.dispose();
    disposeScene(this.scene, this.renderer);
  }
}
