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
  preloadModels,
  type AnimatedActor,
} from '../../three/assetLoader';
import { sfx } from '../../utils/audio';

export const HERO_MAX_HP = 160;
export const BOSS_MAX_HP = 720;

export type BattleMoveId = 'strike' | 'spell' | 'guard' | 'heal';
export type BattlePhaseState = 'player_pick' | 'animating' | 'ended';

export interface BossBattleHudSnap {
  turn: number;
  phaseState: BattlePhaseState;
  heroHp: number;
  heroMaxHp: number;
  heroShield: number;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2 | 3;
  bossStaggered: boolean;
  spellCooldown: number;
  score: number;
  critsLanded: number;
  statusBanner: string | null;
}

export interface RaidFloatText {
  id: number;
  xPct: number;
  yPct: number;
  text: string;
  color: string;
}

interface EnergyBeam {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

/**
 * Smooth, Cinematic Turn-Based 3D RPG Boss Battle Engine!
 * Zero clunky real-time hitbox bugs — features dynamic camera zoom,
 * animated BoneDry attack/hit/stagger clips, 3D spell beams, aegis shields,
 * healing sparkles, and 3 escalating Subject Boss phases!
 */
export class BossRaid3DEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particles: Particle3DSystem;

  private subjectId: SubjectId;
  private onSnap: (snap: BossBattleHudSnap) => void;
  private onFloatText: (ev: RaidFloatText) => void;
  private onFinish: (summary: {
    victory: boolean;
    score: number;
    bossPhaseReached: number;
    critsLanded: number;
  }) => void;

  private heroActor: AnimatedActor | null = null;
  private bossActor: AnimatedActor | null = null;
  private shieldDome: THREE.Mesh;
  private clouds: THREE.Group[] = [];
  private beams: EnergyBeam[] = [];

  private heroHome = new THREE.Vector3(-4.2, 0, 4.3);
  private bossHome = new THREE.Vector3(2.4, 0, -3.0);

  // Camera cinematic target
  private camPosTarget = new THREE.Vector3(-6.8, 5.5, 12.2);
  private camLookTarget = new THREE.Vector3(0.2, 1.85, -1.0);
  private camLookCurrent = new THREE.Vector3(0.2, 1.85, -1.0);

  // Turn-based RPG State
  private turn = 1;
  private phaseState: BattlePhaseState = 'player_pick';
  private heroHp = HERO_MAX_HP;
  private heroShield = 25;
  private bossHp = BOSS_MAX_HP;
  private bossPhase: 1 | 2 | 3 = 1;
  private bossStaggered = false;
  private spellCooldown = 0;
  private score = 0;
  private critsLanded = 0;
  private statusBanner: string | null = 'Choose a move and answer a Cambridge question to cast!';

  private floatId = 1;
  private shake = 0;
  private timers: number[] = [];
  private raf = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private ro: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement,
    skinId: HeroSkinId,
    subjectId: SubjectId,
    onSnap: (snap: BossBattleHudSnap) => void,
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
    this.onFloatText = onFloatText;
    this.onFinish = onFinish;

    this.renderer = createStylizedRenderer(canvas);
    this.scene = new THREE.Scene();
    setupSunlitLighting(this.scene, {
      skyTop: '#4A9EE2',
      skyMid: '#9FD3F7',
      skyBottom: '#FFF2D6',
      fogColor: 0xcbe4f7,
      fogDensity: 0.0065,
      sunPos: [16, 28, 18],
      shadowBounds: 22,
    });

    // Warm front fill light so both Hero and Boss armor gleam crisply in daylight!
    const frontFill = new THREE.DirectionalLight(0xfff5e4, 0.72);
    frontFill.position.set(-10, 12, 18);
    this.scene.add(frontFill);

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 160);
    this.camera.position.copy(this.camPosTarget);
    this.camera.lookAt(this.camLookCurrent);

    this.particles = new Particle3DSystem(this.scene);

    // Translucent 3D Hero Aegis Shield dome (visible when heroShield > 0)
    this.shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.55, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.26,
      })
    );
    this.shieldDome.position.set(this.heroHome.x, 1.15, this.heroHome.z);
    this.scene.add(this.shieldDome);

    this.buildColosseum();
    void preloadModels(['hero_knight', 'boss_colossus', 'colosseum_arena', 'crystal_shrine']).then(
      () => this.spawnActors(skinId)
    );

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) this.ro.observe(canvas.parentElement);

    this.emitSnap();
  }

  private schedule(ms: number, fn: () => void): void {
    const id = window.setTimeout(() => {
      if (!this.disposed) fn();
    }, ms);
    this.timers.push(id);
  }

  private emitFloat(worldPos: THREE.Vector3, text: string, color: string): void {
    const p = worldPos.clone().project(this.camera);
    if (p.z > 1) return;
    this.onFloatText({
      id: this.floatId++,
      xPct: Math.max(12, Math.min(88, (p.x * 0.5 + 0.5) * 100)),
      yPct: Math.max(16, Math.min(80, (-p.y * 0.5 + 0.5) * 100)),
      text,
      color,
    });
  }

  private buildColosseum(): void {
    const subj = SUBJECT_MAP[this.subjectId];

    void instantiateStaticModel('colosseum_arena', undefined, {
      centerXZ: true,
      restOnYZero: false,
    }).then((colModel) => {
      if (this.disposed) return;
      if (colModel) {
        this.scene.add(colModel);
      } else {
        const floor = new THREE.Mesh(
          new THREE.CylinderGeometry(14.5, 15, 1.4, 28),
          flatMat(0xd9ccb0, { roughness: 0.84 })
        );
        floor.position.y = -0.7;
        floor.receiveShadow = true;
        this.scene.add(floor);
      }
    });

    // Sunstone Colosseum Floor Rings
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(12.2, 12.6, 40),
      new THREE.MeshBasicMaterial({ color: 0xe5b858, side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.04;
    this.scene.add(outerRing);

    const innerSeal = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.65, 32),
      new THREE.MeshBasicMaterial({
        color: subj.accentNum,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      })
    );
    innerSeal.rotation.x = -Math.PI / 2;
    innerSeal.position.y = 0.04;
    this.scene.add(innerSeal);

    // Classical Arched Sandstone Colosseum Gallery + Royal Golden Banners
    const wallMat = flatMat(0xd9c9aa, { roughness: 0.85 });
    const trimMat = flatMat(0xc4b18e, { roughness: 0.88 });
    const bannerMat = flatMat(0xdca029, { roughness: 0.52, metalness: 0.25, side: THREE.DoubleSide });
    const archCount = 9;
    for (let i = 0; i < archCount; i++) {
      const a = Math.PI * 0.85 + ((i + 0.5) / archCount) * (Math.PI * 1.3);
      const wallSeg = new THREE.Group();
      wallSeg.position.set(Math.cos(a) * 14.3, 0, Math.sin(a) * 14.3);
      wallSeg.lookAt(0, 0, 0);

      const pierL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.6, 1.0), wallMat);
      pierL.position.set(-2.3, 2.8, 0);
      const pierR = pierL.clone();
      pierR.position.x = 2.3;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.78, 1.25), trimMat);
      cornice.position.set(0, 5.85, 0);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.75), wallMat);
      parapet.position.set(0, 0.58, 0);
      wallSeg.add(pierL, pierR, cornice, parapet);

      if (i % 2 === 0) {
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.7), bannerMat);
        banner.position.set(-2.3, 3.4, 0.56);
        wallSeg.add(banner);
      }
      this.scene.add(wallSeg);
    }

    // Distant sunlit floating island with waterfall framed through the stone arches
    const distIsl = new THREE.Group();
    const distTop = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.4, 1.3, 8), flatMat(0x52ad45));
    const distBot = new THREE.Mesh(new THREE.ConeGeometry(4.4, 8.2, 8), flatMat(0x7c6450));
    distBot.rotation.x = Math.PI;
    distBot.position.y = -4.75;
    const distFall = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 12, 0.35),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.86 })
    );
    distFall.position.set(0, -5.5, 4.2);
    distIsl.add(distTop, distBot, distFall);
    distIsl.position.set(16, 2.8, -32);
    this.scene.add(distIsl);

    for (let i = 0; i < 7; i++) {
      const cl = createCloudMesh(1.3 + (i % 3) * 0.4);
      cl.position.set(-28 + i * 9.5, 9.5 + (i % 3) * 2.2, -22 - (i % 3) * 4);
      this.scene.add(cl);
      this.clouds.push(cl);
    }
  }

  private async spawnActors(skinId: HeroSkinId): Promise<void> {
    const subj = SUBJECT_MAP[this.subjectId];
    const [hero, boss] = await Promise.all([
      instantiateHeroActor(skinId, 2.15),
      instantiateMonsterActor('boss_colossus', 'boss', {
        targetHeight: 4.35,
        primaryHex: subj.bossPrimaryNum,
        accentHex: subj.bossSecondaryNum,
        capeHex: subj.accentNum,
        defaultClip: 'idle',
      }),
    ]);
    if (this.disposed) {
      hero.dispose();
      boss.dispose();
      return;
    }

    this.heroActor = hero;
    this.heroActor.group.position.copy(this.heroHome);
    this.heroActor.group.lookAt(this.bossHome.x, 0, this.bossHome.z);
    this.scene.add(this.heroActor.group);

    this.bossActor = boss;
    this.bossActor.group.position.copy(this.bossHome);
    this.bossActor.group.lookAt(this.heroHome.x, 0, this.heroHome.z);
    this.scene.add(this.bossActor.group);

    this.emitSnap();
  }

  private spawnEnergyBeam(from: THREE.Vector3, to: THREE.Vector3, colorHex: number, radius = 0.24): void {
    const len = Math.max(0.5, from.distanceTo(to));
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.6, len, 10),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.94 })
    );
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      to.clone().sub(from).normalize()
    );
    this.scene.add(mesh);
    this.beams.push({ mesh, life: 0.52, maxLife: 0.52 });
  }

  private resetCameraHome(): void {
    this.camPosTarget.set(-6.8, 5.5, 12.2);
    this.camLookTarget.set(0.2, 1.85, -1.0);
  }

  /**
   * Resolves a full cinematic Turn-Based RPG round after the player answers a Cambridge question!
   */
  resolvePlayerTurn(move: BattleMoveId, isCorrect: boolean, isCrit: boolean): void {
    if (this.phaseState !== 'player_pick') return;
    this.phaseState = 'animating';
    if (this.spellCooldown > 0) this.spellCooldown = Math.max(0, this.spellCooldown - 1);

    if (isCorrect) {
      if (move === 'strike' || move === 'spell') {
        if (move === 'spell') this.spellCooldown = 2;
        const baseDmg = move === 'spell' ? 145 : 105;
        const dmg = isCrit ? Math.round(baseDmg * 1.55) : baseDmg;
        this.bossHp = Math.max(0, this.bossHp - dmg);
        this.score += isCrit ? 320 : 210;
        if (isCrit) {
          this.critsLanded += 1;
          this.bossStaggered = true;
        }

        // Dynamic Hero Attack Camera Zoom!
        this.camPosTarget.set(-2.5, 4.4, 8.2);
        this.camLookTarget.set(this.bossHome.x, 2.4, this.bossHome.z);
        this.heroActor?.playOneShot('attack', 0.65, 0.06);

        const beamColor = isCrit ? 0xfde047 : move === 'spell' ? 0x38bdf8 : 0x60a5fa;
        this.spawnEnergyBeam(
          this.heroHome.clone().setY(1.45),
          this.bossHome.clone().setY(2.3),
          beamColor,
          isCrit ? 0.34 : 0.22
        );
        this.particles.burst(
          this.bossHome.clone().setY(2.2),
          beamColor,
          isCrit ? 36 : 22,
          isCrit ? 11 : 8,
          isCrit ? 1.35 : 1.0
        );
        this.particles.shockwave(this.bossHome.clone().setY(0.2), beamColor, isCrit ? 6.5 : 4.2, 0.5);
        this.shake = isCrit ? 0.55 : 0.3;

        this.bossActor?.flashHit(0.28);
        this.bossActor?.playOneShot(this.bossHp <= 0 ? 'fall' : 'hit', this.bossHp <= 0 ? 2.5 : 0.7, 0.06);
        sfx.hitEnemy(isCrit);

        this.emitFloat(
          this.bossHome.clone().setY(4.3),
          isCrit ? `-${dmg} CRIT!` : `-${dmg}`,
          isCrit ? '#F59E0B' : '#2563EB'
        );

        // Check Boss Phase Transitions
        const prevPhase = this.bossPhase;
        const pct = this.bossHp / BOSS_MAX_HP;
        if (pct <= 0.34) this.bossPhase = 3;
        else if (pct <= 0.67) this.bossPhase = 2;
        if (this.bossPhase > prevPhase) {
          this.particles.shockwave(this.bossHome.clone().setY(0.25), 0xf97316, 8, 0.6);
        }

        this.statusBanner = isCrit
          ? `CRITICAL HIT (-${dmg})! Boss staggered and skips its turn!`
          : `${move === 'spell' ? 'Power Spell' : 'Quick Strike'} hit for ${dmg} DMG!`;
      } else if (move === 'guard') {
        const shieldGain = isCrit ? 65 : 45;
        const sparkDmg = isCrit ? 75 : 50;
        this.heroShield = Math.min(100, this.heroShield + shieldGain);
        this.bossHp = Math.max(0, this.bossHp - sparkDmg);
        this.score += isCrit ? 220 : 150;
        if (isCrit) this.critsLanded += 1;

        this.camPosTarget.set(-6.8, 4.2, 8.8);
        this.camLookTarget.set(this.heroHome.x, 1.5, this.heroHome.z);
        this.heroActor?.playOneShot('jump', 0.5, 0.06);
        this.particles.shockwave(this.heroHome.clone().setY(0.2), 0x38bdf8, 4.5, 0.45);
        this.spawnEnergyBeam(
          this.heroHome.clone().setY(1.3),
          this.bossHome.clone().setY(2.1),
          0x34d399,
          0.16
        );
        this.bossActor?.flashHit(0.2);
        sfx.shield();
        this.emitFloat(this.heroHome.clone().setY(2.8), `+${shieldGain} SHIELD`, '#0284C7');
        this.emitFloat(this.bossHome.clone().setY(4.0), `-${sparkDmg}`, '#10B981');
        this.statusBanner = `Aegis Guard raised (+${shieldGain} Shield) & countered for ${sparkDmg} DMG!`;
      } else {
        // Heal
        const healAmt = isCrit ? 68 : 48;
        this.heroHp = Math.min(HERO_MAX_HP, this.heroHp + healAmt);
        this.heroShield = Math.min(100, this.heroShield + 15);
        this.score += isCrit ? 200 : 140;
        if (isCrit) this.critsLanded += 1;

        this.camPosTarget.set(-6.8, 4.2, 8.8);
        this.camLookTarget.set(this.heroHome.x, 1.5, this.heroHome.z);
        this.particles.burst(this.heroHome.clone().setY(1.2), 0x34d399, 24, 6.5, 0.9);
        this.particles.shockwave(this.heroHome.clone().setY(0.2), 0x10b981, 4.2, 0.45);
        sfx.heal();
        this.emitFloat(this.heroHome.clone().setY(2.9), `+${healAmt} HP`, '#10B981');
        this.statusBanner = `Relic Mend restored +${healAmt} HP and +15 Shield!`;
      }
    } else {
      // Missed quiz question — spell fizzles
      this.heroActor?.playOneShot('hit', 0.45, 0.06);
      this.emitFloat(this.heroHome.clone().setY(2.6), 'SPELL FIZZLED!', '#EF4444');
      this.statusBanner = 'Incorrect answer — your spell fizzled! Brace for the Boss attack!';
    }

    this.emitSnap();

    // Check Boss Defeat!
    if (this.bossHp <= 0) {
      this.phaseState = 'ended';
      this.score += 550;
      this.statusBanner = `${SUBJECT_MAP[this.subjectId].bossName} defeated!`;
      this.emitSnap();
      sfx.victory();
      this.schedule(1350, () => {
        this.onFinish({
          victory: true,
          score: this.score,
          bossPhaseReached: this.bossPhase,
          critsLanded: this.critsLanded,
        });
      });
      return;
    }

    // Schedule Boss Counter-Turn after Hero animation settles
    this.schedule(950, () => this.resolveBossTurn());
  }

  private resolveBossTurn(): void {
    if (this.bossStaggered) {
      this.bossStaggered = false;
      this.resetCameraHome();
      this.turn += 1;
      this.phaseState = 'player_pick';
      this.statusBanner = 'Boss recovered from Stagger — Your turn! Pick your next move!';
      this.emitSnap();
      return;
    }

    // Cinematic Boss Windup & Strike!
    this.camPosTarget.set(-4.0, 5.4, 11.4);
    this.camLookTarget.set(this.heroHome.x * 0.5, 1.8, this.heroHome.z * 0.4);
    this.bossActor?.playOneShot('attack', 0.78, 0.06);

    const rawDmg = this.bossPhase === 3 ? 44 : this.bossPhase === 2 ? 34 : 26;
    const absorbed = Math.min(this.heroShield, rawDmg);
    this.heroShield -= absorbed;
    const hpLoss = rawDmg - absorbed;
    this.heroHp = Math.max(0, this.heroHp - hpLoss);

    this.schedule(260, () => {
      this.spawnEnergyBeam(
        this.bossHome.clone().setY(2.2),
        this.heroHome.clone().setY(1.3),
        0xf97316,
        0.26
      );
      this.particles.burst(this.heroHome.clone().setY(1.2), 0xf97316, 22, 8.5, 1.0);
      this.particles.shockwave(this.heroHome.clone().setY(0.2), 0xef4444, 4.8, 0.45);
      this.shake = 0.4;
      this.heroActor?.flashHit(0.24);
      this.heroActor?.playOneShot(this.heroHp <= 0 ? 'fall' : 'hit', 0.55, 0.06);
      sfx.meteor();

      this.emitFloat(
        this.heroHome.clone().setY(2.9),
        hpLoss === 0 ? `BLOCKED (${absorbed})!` : `-${hpLoss} HP`,
        hpLoss === 0 ? '#0284C7' : '#EF4444'
      );

      this.statusBanner =
        hpLoss === 0
          ? `Your Shield absorbed the entire ${rawDmg} DMG Boss strike!`
          : absorbed > 0
            ? `Shield blocked ${absorbed} DMG — Hero took ${hpLoss} DMG!`
            : `${SUBJECT_MAP[this.subjectId].bossName} struck for ${hpLoss} DMG!`;
      this.emitSnap();

      if (this.heroHp <= 0) {
        this.phaseState = 'ended';
        this.emitSnap();
        sfx.defeat();
        this.schedule(1200, () => {
          this.onFinish({
            victory: false,
            score: this.score,
            bossPhaseReached: this.bossPhase,
            critsLanded: this.critsLanded,
          });
        });
        return;
      }

      this.schedule(780, () => {
        this.resetCameraHome();
        this.turn += 1;
        this.phaseState = 'player_pick';
        this.statusBanner = `Turn ${this.turn} — Choose a move and answer to cast!`;
        this.emitSnap();
      });
    });
  }

  private emitSnap(): void {
    const subj = SUBJECT_MAP[this.subjectId];
    this.onSnap({
      turn: this.turn,
      phaseState: this.phaseState,
      heroHp: Math.round(this.heroHp),
      heroMaxHp: HERO_MAX_HP,
      heroShield: Math.round(this.heroShield),
      bossName: subj.bossName,
      bossTitle: subj.bossTitle,
      bossHp: Math.round(this.bossHp),
      bossMaxHp: BOSS_MAX_HP,
      bossPhase: this.bossPhase,
      bossStaggered: this.bossStaggered,
      spellCooldown: this.spellCooldown,
      score: this.score,
      critsLanded: this.critsLanded,
      statusBanner: this.statusBanner,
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

  private update(dt: number): void {
    this.heroActor?.update(dt, this.elapsed, 0.25, 0);
    this.bossActor?.update(dt, this.elapsed);
    this.particles.update(dt);

    // Subtle floating idle animation for Hero Aegis Shield dome
    this.shieldDome.visible = this.heroShield > 0 && this.heroHp > 0;
    this.shieldDome.rotation.y += dt * 0.7;
    this.shieldDome.rotation.x += dt * 0.35;

    // Decay energy spell beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        (b.mesh.material as THREE.Material).dispose();
        this.beams.splice(i, 1);
      }
    }

    // Drift background clouds
    for (const cl of this.clouds) {
      cl.position.x += dt * 0.5;
      if (cl.position.x > 34) cl.position.x = -34;
    }

    // Smooth cinematic camera lerp + impact shake
    this.shake = Math.max(0, this.shake - dt * 2.2);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    const swayX = Math.sin(this.elapsed * 0.55) * 0.35;

    this.camera.position.lerp(
      new THREE.Vector3(this.camPosTarget.x + swayX + sx, this.camPosTarget.y + sy, this.camPosTarget.z),
      Math.min(1, dt * 4.5)
    );
    this.camLookCurrent.lerp(this.camLookTarget, Math.min(1, dt * 5.2));
    this.camera.lookAt(this.camLookCurrent);
  }

  start(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.elapsed += dt;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  destroy(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.timers.forEach((id) => window.clearTimeout(id));
    this.ro.disconnect();
    this.heroActor?.dispose();
    this.bossActor?.dispose();
    this.particles.dispose();
    disposeScene(this.scene, this.renderer);
  }
}
