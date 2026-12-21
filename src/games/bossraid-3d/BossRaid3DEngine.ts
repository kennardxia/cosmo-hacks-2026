import * as THREE from 'three';
import type { HeroSkinId, SubjectId } from '../../types';
import { SUBJECT_MAP } from '../../config/subjects';
import {
  Particle3DSystem,
  createCloudMesh,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
} from '../../three/sceneKit';
import {
  instantiateHeroActor,
  instantiateMonsterActor,
  instantiateStaticModel,
  lerpAngle,
  preloadModels,
  type AnimatedActor,
} from '../../three/assetLoader';
import { sfx } from '../../utils/audio';

const ARENA_RADIUS = 13.0;
export const MANA_SHARDS_REQUIRED = 3;
export const BOSS_MAX_HP = 1200;
export const HERO_MAX_HP = 100;

export interface RaidFloatText {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  color: string;
}

export interface BossRaidHudSnap {
  heroHp: number;
  heroMaxHp: number;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2 | 3;
  bossStaggered: boolean;
  manaShards: number;
  manaRequired: number;
  spellReady: boolean;
  dashReadyPct: number;
  score: number;
  critsLanded: number;
  paused: boolean;
  warningText: string | null;
}

interface FloorTelegraph {
  kind: 'circle' | 'beam';
  mesh: THREE.Mesh;
  fillMesh: THREE.Mesh;
  pos: THREE.Vector3;
  angle: number;
  radius: number;
  length: number;
  width: number;
  elapsed: number;
  duration: number;
}

interface ManaShardObj {
  mesh: THREE.Object3D;
  pos: THREE.Vector3;
}

interface ExpandingWave {
  mesh: THREE.Mesh;
  radius: number;
  maxRadius: number;
  speed: number;
  hitPlayer: boolean;
}

export class BossRaid3DEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particles: Particle3DSystem;
  private subjectId: SubjectId;

  private onSnap: (snap: BossRaidHudSnap) => void;
  private onOpenSpellcast: () => void;
  private onFloatText: (ev: RaidFloatText) => void;
  private onFinish: (summary: {
    victory: boolean;
    score: number;
    bossPhaseReached: number;
    critsLanded: number;
  }) => void;

  private keys = new Set<string>();
  private heroActor: AnimatedActor | null = null;
  private bossActor: AnimatedActor | null = null;

  // Hero Physics & State
  private heroPos = new THREE.Vector3(0, 0, 7.5);
  private heroFacing = Math.PI;
  private heroHp = HERO_MAX_HP;
  private invulnTimer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashMaxCd = 1.9;
  private dashDir = new THREE.Vector3(0, 0, -1);

  // Boss State (3 Escalating Phases!)
  private bossPos = new THREE.Vector3(0, 0, -4.5);
  private bossFacing = 0;
  private bossHp = BOSS_MAX_HP;
  private bossPhase: 1 | 2 | 3 = 1;
  private bossStaggerTimer = 0;
  private bossAttackCd = 2.0;
  private attackCounter = 0;

  // Shards, Telegraphs & Beams
  private manaShards = 0;
  private shards: ManaShardObj[] = [];
  private shardSpawnTimer = 0.5;
  private shardTemplate: THREE.Group | null = null;
  private telegraphs: FloorTelegraph[] = [];
  private waves: ExpandingWave[] = [];
  private spellBeams: { mesh: THREE.Mesh; life: number }[] = [];
  private clouds: THREE.Group[] = [];

  private score = 0;
  private critsLanded = 0;
  private warningText: string | null = null;
  private warningTimer = 0;
  private paused = false;
  private modalPaused = false;
  private finished = false;
  private disposed = false;
  private shake = 0;
  private floatId = 1;

  private raf = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapAcc = 0;
  private ro: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement,
    skinId: HeroSkinId,
    subjectId: SubjectId,
    onSnap: (snap: BossRaidHudSnap) => void,
    onOpenSpellcast: () => void,
    onFloatText: (ev: RaidFloatText) => void,
    onFinish: (summary: {
      victory: boolean;
      score: number;
      bossPhaseReached: number;
      critsLanded: number;
    }) => void
  ) {
    this.canvas = canvas;
    this.subjectId = subjectId;
    this.onSnap = onSnap;
    this.onOpenSpellcast = onOpenSpellcast;
    this.onFloatText = onFloatText;
    this.onFinish = onFinish;

    this.renderer = createStylizedRenderer(canvas);
    this.scene = new THREE.Scene();
    setupSunlitLighting(this.scene, {
      skyTop: '#244A78',
      skyMid: '#70B0DC',
      skyBottom: '#FFDAA3',
      fogColor: 0xb7d4e8,
      fogDensity: 0.009,
      sunPos: [16, 28, 16],
      shadowBounds: 22,
    });

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.2, 160);
    this.particles = new Particle3DSystem(this.scene);

    this.buildColosseum();

    void preloadModels(['hero_knight', 'boss_colossus', 'crystal_shrine', 'colosseum_arena']).then(() =>
      this.spawnActors(skinId)
    );

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) this.ro.observe(canvas.parentElement);

    this.emitSnap();
  }

  private emitFloat(worldPos: THREE.Vector3, text: string, color: string): void {
    const p = worldPos.clone().project(this.camera);
    if (p.z > 1) return;
    this.onFloatText({
      id: this.floatId++,
      xPct: (p.x * 0.5 + 0.5) * 100,
      yPct: (-p.y * 0.5 + 0.5) * 100,
      text,
      color,
    });
  }

  private buildColosseum(): void {
    const subj = SUBJECT_MAP[this.subjectId];

    // Load our High-Craft Sculta Colosseum Arena (fluted columns, stone curb, bronze braziers, underside cliff)!
    void instantiateStaticModel('colosseum_arena', undefined, {
      centerXZ: true,
      restOnYZero: false,
    }).then((colModel) => {
      if (this.disposed) return;
      if (colModel) {
        colModel.position.y = 0.0;
        this.scene.add(colModel);
      } else {
        const floor = new THREE.Mesh(
          new THREE.CylinderGeometry(ARENA_RADIUS + 1.0, ARENA_RADIUS + 1.4, 1.6, 28),
          flatMat(0xd9ccb0, { roughness: 0.84 })
        );
        floor.position.y = -0.8;
        floor.receiveShadow = true;
        this.scene.add(floor);
      }
    });

    // Ornate golden & subject-colored colosseum floor rune rings
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS - 0.8, ARENA_RADIUS - 0.35, 40),
      new THREE.MeshBasicMaterial({ color: 0xf5b731, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.04;
    this.scene.add(outerRing);

    const innerSeal = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 4.85, 32),
      new THREE.MeshBasicMaterial({
        color: subj.accentNum,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      })
    );
    innerSeal.rotation.x = -Math.PI / 2;
    innerSeal.position.y = 0.04;
    this.scene.add(innerSeal);

    // Classical Arched Sandstone Colosseum Back Gallery & Hanging Royal Gold Banners (Matches Reference Image 3!)
    const wallMat = flatMat(0xd4c3a3, { roughness: 0.86 });
    const trimStoneMat = flatMat(0xbda987, { roughness: 0.88 });
    const bannerMat = flatMat(0xd49b2a, { roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide });
    const archCount = 7;
    for (let i = 0; i < archCount; i++) {
      const a = Math.PI + ((i + 0.5) / archCount) * Math.PI; // Back semicircle behind boss
      const rx = Math.cos(a) * 14.3;
      const rz = Math.sin(a) * 14.3;
      const wallSeg = new THREE.Group();
      wallSeg.position.set(rx, 0, rz);
      wallSeg.lookAt(0, 0, 0);

      // Left & right stone piers + overhead arch lintel
      const pierL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.4, 1.0), wallMat);
      pierL.position.set(-2.3, 2.7, 0);
      const pierR = pierL.clone();
      pierR.position.x = 2.3;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.75, 1.25), trimStoneMat);
      cornice.position.set(0, 5.65, 0);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.75), wallMat);
      parapet.position.set(0, 0.58, 0);

      // Hanging Golden Royal Banner on alternating piers
      if (i % 2 === 0) {
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 2.65), bannerMat);
        banner.position.set(-2.3, 3.35, 0.56);
        wallSeg.add(banner);
      }

      wallSeg.add(pierL, pierR, cornice, parapet);
      this.scene.add(wallSeg);
    }

    // Distant floating sunlit waterfall island visible beyond the Colosseum arches!
    const distIsl = new THREE.Group();
    const distTop = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 4.6, 1.4, 8), flatMat(0x52ad45));
    const distBot = new THREE.Mesh(new THREE.ConeGeometry(4.6, 8.5, 8), flatMat(0x7c6450));
    distBot.rotation.x = Math.PI;
    distBot.position.y = -4.95;
    const distFall = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 12, 0.4),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
    );
    distFall.position.set(0, -5.5, 4.4);
    distIsl.add(distTop, distBot, distFall);
    distIsl.position.set(22, 3.2, -32);
    this.scene.add(distIsl);

    // Floating sunlit clouds
    for (let i = 0; i < 7; i++) {
      const cl = createCloudMesh(1.35 + (i % 3) * 0.4);
      cl.position.set(-28 + i * 9.5, 9 + (i % 3) * 2.5, -20 - (i % 3) * 5);
      this.scene.add(cl);
      this.clouds.push(cl);
    }
  }

  private async spawnActors(skinId: HeroSkinId): Promise<void> {
    const subj = SUBJECT_MAP[this.subjectId];
    const [hero, boss, shardModel] = await Promise.all([
      instantiateHeroActor(skinId, 1.95),
      instantiateMonsterActor('boss_colossus', 'boss', {
        targetHeight: 4.3,
        primaryHex: subj.bossPrimaryNum,
        accentHex: subj.bossSecondaryNum,
        capeHex: subj.accentNum,
        defaultClip: 'idle',
      }),
      instantiateStaticModel('crystal_shrine', 1.45),
    ]);
    if (this.disposed) {
      hero.dispose();
      boss.dispose();
      return;
    }

    this.heroActor = hero;
    this.heroActor.group.position.copy(this.heroPos);
    this.scene.add(this.heroActor.group);

    this.bossActor = boss;
    this.bossActor.group.position.copy(this.bossPos);
    // Add floating subject-accent boss aura ring at boss feet
    const bossAura = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.1, 28),
      new THREE.MeshBasicMaterial({ color: subj.accentNum, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    bossAura.rotation.x = -Math.PI / 2;
    bossAura.position.y = 0.08;
    this.bossActor.group.add(bossAura);
    this.scene.add(this.bossActor.group);

    this.shardTemplate = shardModel;
    this.spawnManaShard();
    this.spawnManaShard();
    this.emitSnap();
  }

  private spawnManaShard(): void {
    if (this.shards.length >= 4) return;
    const angle = Math.random() * Math.PI * 2;
    const r = 4.2 + Math.random() * (ARENA_RADIUS - 5.8);
    const pos = new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    // Keep slightly clear of hero instant pickup
    if (pos.distanceTo(this.heroPos) < 3.0) {
      pos.x = -pos.x;
      pos.z = -pos.z;
    }

    let mesh: THREE.Object3D;
    if (this.shardTemplate) {
      mesh = this.shardTemplate.clone(true);
    } else {
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        flatMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.8 })
      );
      mesh.position.y = 0.9;
    }
    mesh.position.set(pos.x, 0.1, pos.z);
    this.scene.add(mesh);
    this.particles.shockwave(pos.clone().setY(0.15), 0x38bdf8, 2.2, 0.35);
    this.shards.push({ mesh, pos });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      if (!this.modalPaused) e.preventDefault();
    }
    this.keys.add(k);
    if (this.modalPaused || this.paused || this.finished) return;

    if (k === ' ' || k === 'shift') {
      this.triggerDash();
    } else if (k === 'e' || k === 'q') {
      this.tryOpenSpellcast();
    } else if (k === 'p') {
      this.togglePause();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  triggerDash(): void {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return;
    this.dashTimer = 0.24;
    this.dashCooldown = this.dashMaxCd;
    this.invulnTimer = Math.max(this.invulnTimer, 0.38);
    this.particles.burst(this.heroPos.clone().setY(0.9), 0x38bdf8, 16, 7.5, 0.85);
    sfx.dash();
  }

  tryOpenSpellcast(): void {
    if (this.manaShards < MANA_SHARDS_REQUIRED || this.modalPaused || this.finished) return;
    this.modalPaused = true;
    this.keys.clear();
    sfx.click();
    this.onOpenSpellcast();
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

  /**
   * Called after player finishes the Spellcast Quiz Burst!
   * Fast right answers (< 6s) trigger a devastating CRITICAL HIT + 2.4s Boss Stagger!
   */
  resolveSpellcast(isCorrect: boolean, isCrit: boolean): void {
    this.manaShards = 0;

    if (isCorrect) {
      const dmg = isCrit ? 265 : 165;
      this.bossHp = Math.max(0, this.bossHp - dmg);
      this.score += isCrit ? 340 : 210;
      if (isCrit) {
        this.critsLanded += 1;
        this.bossStaggerTimer = 2.5;
        this.warningText = 'CRITICAL RELIC STAGGER! Boss stunned for 2.5s!';
        this.warningTimer = 2.4;
      } else {
        this.heroHp = Math.min(HERO_MAX_HP, this.heroHp + 10);
      }

      // Direct Hero-to-Boss 3D Relic Energy Beam + Impact Sky Flash (Matches Reference Image 3!)
      const beamCol = isCrit ? 0xfde047 : 0x38bdf8;
      const startPt = this.heroPos.clone().setY(1.35);
      const endPt = this.bossPos.clone().setY(2.35);
      const beamLen = Math.max(0.5, startPt.distanceTo(endPt));
      const directBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(isCrit ? 0.34 : 0.22, isCrit ? 0.16 : 0.12, beamLen, 10),
        new THREE.MeshBasicMaterial({ color: beamCol, transparent: true, opacity: 0.92 })
      );
      directBeam.position.copy(startPt).lerp(endPt, 0.5);
      directBeam.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        endPt.clone().sub(startPt).normalize()
      );
      this.scene.add(directBeam);
      this.spellBeams.push({ mesh: directBeam, life: 0.48 });

      const skyBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(isCrit ? 1.55 : 0.95, isCrit ? 2.1 : 1.3, 20, 12),
        new THREE.MeshBasicMaterial({ color: beamCol, transparent: true, opacity: 0.55 })
      );
      skyBeam.position.set(this.bossPos.x, 10, this.bossPos.z);
      this.scene.add(skyBeam);
      this.spellBeams.push({ mesh: skyBeam, life: 0.38 });

      this.particles.burst(
        this.bossPos.clone().setY(2.0),
        beamCol,
        isCrit ? 40 : 24,
        isCrit ? 12 : 8.5,
        isCrit ? 1.45 : 1.05
      );
      this.particles.shockwave(this.bossPos.clone().setY(0.25), beamCol, isCrit ? 7.5 : 5.0, 0.55);
      this.shake = isCrit ? 0.72 : 0.4;

      this.heroActor?.playOneShot('attack', 0.52, 0.06);
      this.bossActor?.flashHit(0.30);
      this.bossActor?.playOneShot(this.bossHp <= 0 ? 'fall' : 'hit', this.bossHp <= 0 ? 2.5 : 0.65, 0.06);

      this.emitFloat(
        this.bossPos.clone().setY(4.2),
        isCrit ? `CRIT -${dmg}! STAGGER!` : `-${dmg}`,
        isCrit ? '#FDE047' : '#7DD3FC'
      );

      // Update boss phase based on remaining HP
      const hpRatio = this.bossHp / BOSS_MAX_HP;
      const nextPhase: 1 | 2 | 3 = hpRatio <= 0.34 ? 3 : hpRatio <= 0.67 ? 2 : 1;
      if (nextPhase > this.bossPhase && this.bossHp > 0) {
        this.bossPhase = nextPhase;
        this.warningText =
          nextPhase === 2
            ? 'PHASE 2 UNLEASHED — Boss adds Crimson Cleave Beams!'
            : 'PHASE 3 ENRAGED — Watch out for Rapid Relic Barrages!';
        this.warningTimer = 3.0;
        this.particles.shockwave(this.bossPos.clone().setY(0.3), 0xef5b3b, 9.5, 0.65);
        sfx.meteor();
      } else {
        sfx.hitEnemy(isCrit);
      }

      if (this.bossHp <= 0) {
        this.score += 650 + this.heroHp * 5;
        this.bossActor?.play('fall', 0.08);
        // Let the boss fall animation play briefly before finishing!
        this.finished = true;
        sfx.victory();
        window.setTimeout(() => {
          this.onFinish({
            victory: true,
            score: this.score,
            bossPhaseReached: this.bossPhase,
            critsLanded: this.critsLanded,
          });
        }, 1250);
      }
    } else {
      // Backfire counter damage
      this.damageHero(10);
      this.bossActor?.play('attack', 0.08);
      this.emitFloat(this.heroPos.clone().setY(2.2), 'SPELL MISFIRE -10', '#EF5B3B');
    }

    this.emitSnap();
  }

  private damageHero(amount: number): void {
    if (this.invulnTimer > 0 || this.finished) return;
    this.heroHp = Math.max(0, this.heroHp - amount);
    this.invulnTimer = 0.85;
    this.shake = 0.48;
    this.heroActor?.flashHit(0.2);
    this.heroActor?.play('hit', 0.08);
    this.particles.burst(this.heroPos.clone().setY(1.0), 0xef5b3b, 16, 7, 0.85);
    this.emitFloat(this.heroPos.clone().setY(2.2), `-${amount} HP`, '#FF8A70');
    sfx.wrong();
    if (this.heroHp <= 0) {
      this.finished = true;
      this.heroActor?.play('fall', 0.08);
      sfx.defeat();
      window.setTimeout(() => {
        this.onFinish({
          victory: false,
          score: this.score,
          bossPhaseReached: this.bossPhase,
          critsLanded: this.critsLanded,
        });
      }, 950);
    }
  }

  private spawnCircleTelegraph(targetPos: THREE.Vector3, radius: number, duration: number): void {
    const outerGeo = new THREE.RingGeometry(radius - 0.22, radius, 36);
    outerGeo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      outerGeo,
      new THREE.MeshBasicMaterial({ color: 0xef5b3b, side: THREE.DoubleSide })
    );
    mesh.position.set(targetPos.x, 0.08, targetPos.z);

    const fillGeo = new THREE.CircleGeometry(radius, 36);
    fillGeo.rotateX(-Math.PI / 2);
    const fillMesh = new THREE.Mesh(
      fillGeo,
      new THREE.MeshBasicMaterial({
        color: 0xef5b3b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.32,
      })
    );
    fillMesh.position.set(targetPos.x, 0.07, targetPos.z);
    fillMesh.scale.setScalar(0.05);

    this.scene.add(mesh, fillMesh);
    this.telegraphs.push({
      kind: 'circle',
      mesh,
      fillMesh,
      pos: targetPos.clone(),
      angle: 0,
      radius,
      length: 0,
      width: 0,
      elapsed: 0,
      duration,
    });
  }

  private spawnBeamTelegraph(duration: number): void {
    const dir = this.heroPos.clone().sub(this.bossPos).setY(0).normalize();
    const angle = Math.atan2(dir.x, dir.z);
    const length = 18;
    const width = 2.8;

    const geo = new THREE.PlaneGeometry(width, length);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, length / 2);

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: 0xef5b3b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.22,
      })
    );
    mesh.position.set(this.bossPos.x, 0.08, this.bossPos.z);
    mesh.rotation.y = angle;

    const fillMesh = new THREE.Mesh(
      geo.clone(),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    fillMesh.position.set(this.bossPos.x, 0.09, this.bossPos.z);
    fillMesh.rotation.y = angle;
    fillMesh.scale.set(0.1, 1, 1);

    this.scene.add(mesh, fillMesh);
    this.telegraphs.push({
      kind: 'beam',
      mesh,
      fillMesh,
      pos: this.bossPos.clone(),
      angle,
      radius: 0,
      length,
      width,
      elapsed: 0,
      duration,
    });
  }

  private spawnShockwaveAttack(): void {
    const geo = new THREE.RingGeometry(0.82, 1.0, 40);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
    );
    mesh.position.set(this.bossPos.x, 0.25, this.bossPos.z);
    mesh.scale.setScalar(1.2);
    this.scene.add(mesh);
    this.waves.push({
      mesh,
      radius: 1.2,
      maxRadius: ARENA_RADIUS + 1.5,
      speed: this.bossPhase === 3 ? 10.5 : 8.2,
      hitPlayer: false,
    });
    sfx.meteor();
  }

  private launchNextBossPattern(): void {
    this.attackCounter += 1;
    this.bossActor?.playOneShot('attack', 0.76, 0.08);
    const dur = this.bossPhase === 3 ? 0.95 : this.bossPhase === 2 ? 1.15 : 1.35;

    if (this.attackCounter % 3 === 0) {
      this.spawnShockwaveAttack();
      this.warningText = 'RELIC SHOCKWAVE! Press SPACE to Dash through the orange ring!';
      this.warningTimer = 1.8;
    } else if (this.bossPhase >= 2 && this.attackCounter % 2 === 0) {
      this.spawnBeamTelegraph(dur);
      this.warningText = 'CRIMSON CLEAVE! Evade the glowing floor corridor!';
      this.warningTimer = 1.5;
    } else {
      // Meteor Slam Circles (1 in Phase 1, 2 in Phase 2, 3 in Phase 3!)
      this.spawnCircleTelegraph(this.heroPos.clone(), 3.2, dur);
      if (this.bossPhase >= 2) {
        const off = new THREE.Vector3((Math.random() - 0.5) * 9, 0, (Math.random() - 0.5) * 9);
        this.spawnCircleTelegraph(off, 3.0, dur + 0.15);
      }
      if (this.bossPhase === 3) {
        const off2 = new THREE.Vector3((Math.random() - 0.5) * 10, 0, (Math.random() - 0.5) * 10);
        this.spawnCircleTelegraph(off2, 3.0, dur + 0.28);
      }
    }
  }

  private update(dt: number): void {
    if (this.paused || this.modalPaused) return;

    // Keep animating actors even during victory/defeat finish delay!
    this.heroActor?.update(dt, this.elapsed, 1, 0);
    this.bossActor?.update(dt, this.elapsed);

    if (this.finished) return;

    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) this.warningText = null;
    }

    // 1. Hero 360° WASD Movement + Invulnerable Space Dash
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
      const targetAngle = Math.atan2(ix, iz);
      this.heroFacing = lerpAngle(this.heroFacing, targetAngle, dt * 16);
    }

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    const baseSpeed = 8.4;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.heroPos.addScaledVector(this.dashDir, baseSpeed * 2.85 * dt);
      this.heroActor?.play('run', 0.06);
      if (Math.random() < 0.65) {
        this.particles.burst(this.heroPos.clone().setY(0.45), 0x38bdf8, 2, 2.2, 0.55);
      }
    } else if (moving) {
      this.heroPos.x += ix * baseSpeed * dt;
      this.heroPos.z += iz * baseSpeed * dt;
      this.heroActor?.play('run', 0.1);
      if (Math.random() < 0.22) {
        this.particles.burst(this.heroPos.clone().setY(0.18), 0xe2d6be, 1, 1.4, 0.35);
      }
    } else {
      this.heroActor?.play('idle', 0.14);
    }

    // Keep hero inside colosseum & outside boss body radius
    const distCenter = Math.hypot(this.heroPos.x, this.heroPos.z);
    if (distCenter > ARENA_RADIUS - 0.85) {
      const s = (ARENA_RADIUS - 0.85) / distCenter;
      this.heroPos.x *= s;
      this.heroPos.z *= s;
    }
    const toHero = this.heroPos.clone().sub(this.bossPos).setY(0);
    if (toHero.length() < 2.2 && toHero.length() > 0.01) {
      toHero.normalize().multiplyScalar(2.2);
      this.heroPos.x = this.bossPos.x + toHero.x;
      this.heroPos.z = this.bossPos.z + toHero.z;
    }

    if (this.heroActor) {
      this.heroActor.group.position.copy(this.heroPos);
      this.heroActor.group.rotation.y = this.heroFacing;
      // Dynamic dash stretch & sprint momentum lean
      const targetScaleY = this.dashTimer > 0 ? 0.90 : 1.0;
      const targetScaleZ = this.dashTimer > 0 ? 1.16 : 1.0;
      this.heroActor.group.scale.lerp(new THREE.Vector3(1, targetScaleY, targetScaleZ), Math.min(1, dt * 16));
      this.heroActor.group.visible = this.invulnTimer <= 0 || Math.floor(this.elapsed * 20) % 2 === 0;
    }

    // 2. Boss AI, Smooth Turn Facing & Phase Attacks
    if (this.bossStaggerTimer > 0) {
      this.bossStaggerTimer = Math.max(0, this.bossStaggerTimer - dt);
    } else {
      const lookDir = this.heroPos.clone().sub(this.bossPos).setY(0);
      const dist = lookDir.length();
      this.bossFacing = lerpAngle(this.bossFacing, Math.atan2(lookDir.x, lookDir.z), dt * 6.5);
      if (dist > 6.5) {
        lookDir.divideScalar(dist);
        const bossSpd = this.bossPhase === 3 ? 2.6 : 1.75;
        this.bossPos.addScaledVector(lookDir, bossSpd * dt);
        this.bossActor?.play('walk', 0.16);
      } else {
        this.bossActor?.play('idle', 0.18);
      }

      this.bossAttackCd -= dt;
      if (this.bossAttackCd <= 0) {
        this.launchNextBossPattern();
        this.bossAttackCd = this.bossPhase === 3 ? 2.1 : this.bossPhase === 2 ? 2.7 : 3.2;
      }
    }

    if (this.bossActor) {
      this.bossActor.group.position.copy(this.bossPos);
      this.bossActor.group.rotation.y = this.bossFacing;
    }

    // 3. Collect Mana Shards!
    this.shardSpawnTimer -= dt;
    if (this.shardSpawnTimer <= 0) {
      this.spawnManaShard();
      this.shardSpawnTimer = 2.6;
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.mesh.rotation.y += dt * 2.4;
      sh.mesh.position.y = 0.15 + Math.sin(this.elapsed * 3.5 + i) * 0.2;
      if (this.heroPos.distanceTo(sh.pos) < 1.55) {
        this.scene.remove(sh.mesh);
        this.shards.splice(i, 1);
        this.manaShards = Math.min(MANA_SHARDS_REQUIRED, this.manaShards + 1);
        this.score += 35;
        this.particles.burst(sh.pos.clone().setY(1.0), 0x38bdf8, 12, 6, 0.8);
        sfx.coin();
        if (this.manaShards >= MANA_SHARDS_REQUIRED) {
          this.emitFloat(this.heroPos.clone().setY(2.4), 'SPELL READY! [E]', '#7DD3FC');
          sfx.upgrade();
        } else {
          this.emitFloat(
            this.heroPos.clone().setY(2.2),
            `Shard ${this.manaShards}/${MANA_SHARDS_REQUIRED}`,
            '#7DD3FC'
          );
        }
        this.emitSnap();
      }
    }

    // 4. Resolve Glowing Floor Telegraphs
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      const pct = Math.min(1, tg.elapsed / tg.duration);

      if (tg.kind === 'circle') {
        tg.fillMesh.scale.setScalar(Math.max(0.05, pct));
      } else {
        tg.fillMesh.scale.set(Math.max(0.05, pct), 1, 1);
      }

      if (tg.elapsed >= tg.duration) {
        if (tg.kind === 'circle') {
          this.particles.burst(tg.pos.clone().setY(0.8), 0xf97316, 22, 9, 1.1);
          this.particles.shockwave(tg.pos.clone().setY(0.15), 0xef5b3b, tg.radius, 0.42);
          this.shake = Math.max(this.shake, 0.3);
          if (Math.hypot(this.heroPos.x - tg.pos.x, this.heroPos.z - tg.pos.z) <= tg.radius) {
            this.damageHero(18);
          }
        } else {
          // Check hero inside rotated beam corridor
          const relX = this.heroPos.x - tg.pos.x;
          const relZ = this.heroPos.z - tg.pos.z;
          const cos = Math.cos(-tg.angle);
          const sin = Math.sin(-tg.angle);
          const localX = relX * cos - relZ * sin;
          const localZ = relX * sin + relZ * cos;
          this.particles.burst(
            tg.pos.clone().add(new THREE.Vector3(Math.sin(tg.angle) * 7, 1, Math.cos(tg.angle) * 7)),
            0xef5b3b,
            26,
            10,
            1.1
          );
          this.shake = Math.max(this.shake, 0.35);
          if (Math.abs(localX) <= tg.width / 2 + 0.4 && localZ >= 0 && localZ <= tg.length) {
            this.damageHero(22);
          }
        }

        this.scene.remove(tg.mesh, tg.fillMesh);
        tg.mesh.geometry.dispose();
        tg.fillMesh.geometry.dispose();
        (tg.mesh.material as THREE.Material).dispose();
        (tg.fillMesh.material as THREE.Material).dispose();
        this.telegraphs.splice(i, 1);
      }
    }

    // 5. Update Expanding Boss Shockwaves (Dash through!)
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.radius += w.speed * dt;
      w.mesh.scale.setScalar(w.radius);
      const heroD = Math.hypot(
        this.heroPos.x - w.mesh.position.x,
        this.heroPos.z - w.mesh.position.z
      );
      if (!w.hitPlayer && Math.abs(heroD - w.radius) < 0.72) {
        w.hitPlayer = true;
        this.damageHero(16);
      }
      if (w.radius >= w.maxRadius) {
        this.scene.remove(w.mesh);
        w.mesh.geometry.dispose();
        (w.mesh.material as THREE.Material).dispose();
        this.waves.splice(i, 1);
      }
    }

    // 6. Decay Hero Relic Spell Beams
    for (let i = this.spellBeams.length - 1; i >= 0; i--) {
      const sb = this.spellBeams[i];
      sb.life -= dt;
      (sb.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, sb.life / 0.45);
      sb.mesh.scale.x = 1 + (0.45 - sb.life) * 1.4;
      sb.mesh.scale.z = sb.mesh.scale.x;
      if (sb.life <= 0) {
        this.scene.remove(sb.mesh);
        sb.mesh.geometry.dispose();
        (sb.mesh.material as THREE.Material).dispose();
        this.spellBeams.splice(i, 1);
      }
    }

    // Cinematic Colosseum Follow Camera framing BOTH Hero & Giant Boss!
    this.shake = Math.max(0, this.shake - dt * 2.4);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const midX = (this.heroPos.x + this.bossPos.x) * 0.35;
    const midZ = (this.heroPos.z + this.bossPos.z) * 0.28;
    this.camera.position.set(midX + sx, 8.4 + sy, midZ + 15.8);
    this.camera.lookAt(midX * 0.85, 2.0, midZ - 2.6);
  }

  private emitSnap(): void {
    const subj = SUBJECT_MAP[this.subjectId];
    this.onSnap({
      heroHp: Math.round(this.heroHp),
      heroMaxHp: HERO_MAX_HP,
      bossName: subj.bossName,
      bossTitle: subj.bossTitle,
      bossHp: Math.round(this.bossHp),
      bossMaxHp: BOSS_MAX_HP,
      bossPhase: this.bossPhase,
      bossStaggered: this.bossStaggerTimer > 0,
      manaShards: this.manaShards,
      manaRequired: MANA_SHARDS_REQUIRED,
      spellReady: this.manaShards >= MANA_SHARDS_REQUIRED,
      dashReadyPct: Math.round(((this.dashMaxCd - this.dashCooldown) / this.dashMaxCd) * 100),
      score: this.score,
      critsLanded: this.critsLanded,
      paused: this.paused,
      warningText: this.warningText,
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
        cl.position.x += dt * 0.55;
        if (cl.position.x > 32) cl.position.x = -32;
      }

      this.renderer.render(this.scene, this.camera);

      this.snapAcc += dt;
      if (this.snapAcc >= 0.09) {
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
    this.heroActor?.dispose();
    this.bossActor?.dispose();
    this.particles.dispose();
    disposeScene(this.scene, this.renderer);
  }
}
