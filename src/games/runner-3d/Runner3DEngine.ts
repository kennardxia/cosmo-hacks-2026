import * as THREE from 'three';
import type { HeroSkinId } from '../../types';
import type { ShuffledQuestion } from '../../utils/quizPicker';
import {
  Particle3DSystem,
  animateHeroRig,
  createCloudMesh,
  createGateSignTexture,
  createHeroMesh,
  createLowPolyTree,
  createStylizedRenderer,
  disposeScene,
  flatMat,
  setupSunlitLighting,
  type HeroRig,
} from '../../three/sceneKit';
import { sfx } from '../../utils/audio';

export const LANE_X = [-4.5, -1.5, 1.5, 4.5] as const;
export const LANE_HEX = ['#EF5B3B', '#F5B731', '#22C55E', '#38BDF8'] as const;
export const LANE_NUM = [0xef5b3b, 0xf5b731, 0x22c55e, 0x38bdf8] as const;
export const LANE_KEYS = ['A', 'B', 'C', 'D'] as const;

export const TOTAL_GATES = 10;
export const MAX_HEARTS = 4;

export interface RunnerHudSnap {
  lane: number;
  hearts: number;
  maxHearts: number;
  score: number;
  coinsPicked: number;
  streak: number;
  gateIndex: number; // 1..TOTAL_GATES
  totalGates: number;
  distance: number;
  turboActive: boolean;
  gateDistancePct: number; // 0..100 approaching progress
  currentQuestion: ShuffledQuestion;
  paused: boolean;
  banner: {
    correct: boolean;
    headline: string;
    detail: string;
  } | null;
}

interface CoinObj {
  mesh: THREE.Mesh;
  lane: number;
  collected: boolean;
}

interface HurdleObj {
  mesh: THREE.Group;
  lane: number;
  hit: boolean;
}

interface GateRow {
  group: THREE.Group;
  z: number;
  question: ShuffledQuestion;
  resolved: boolean;
  textures: THREE.CanvasTexture[];
}

export class Runner3DEngine {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private particles: Particle3DSystem;
  private heroRig: HeroRig;

  private getNextQuestion: () => ShuffledQuestion;
  private onGateResolved: (question: ShuffledQuestion, isCorrect: boolean, streak: number) => void;
  private onSnap: (snap: RunnerHudSnap) => void;
  private onFinish: (summary: {
    victory: boolean;
    score: number;
    gatesCleared: number;
    distance: number;
    coinsPicked: number;
  }) => void;

  // Player Physics
  private lane = 1; // 0..3
  private heroX = LANE_X[1];
  private heroY = 0;
  private velY = 0;
  private grounded = true;
  private invulnTimer = 0;

  // Run State
  private hearts = MAX_HEARTS;
  private score = 0;
  private coinsPicked = 0;
  private streak = 0;
  private gateNum = 1;
  private gatesCleared = 0;
  private distance = 0;
  private baseSpeed = 16.5;
  private turboTimer = 0;
  private paused = false;
  private finished = false;
  private shake = 0;

  private banner: RunnerHudSnap['banner'] = null;
  private bannerTimer = 0;

  // World Objects
  private trackStrips: THREE.Mesh[] = [];
  private scenery: THREE.Group[] = [];
  private clouds: THREE.Group[] = [];
  private coins: CoinObj[] = [];
  private hurdles: HurdleObj[] = [];
  private activeGate: GateRow | null = null;
  private spawnZStart = -92;

  private raf = 0;
  private lastTime = 0;
  private elapsed = 0;
  private snapAcc = 0;
  private ro: ResizeObserver;

  constructor(
    canvas: HTMLCanvasElement,
    skinId: HeroSkinId,
    getNextQuestion: () => ShuffledQuestion,
    onGateResolved: (question: ShuffledQuestion, isCorrect: boolean, streak: number) => void,
    onSnap: (snap: RunnerHudSnap) => void,
    onFinish: (summary: {
      victory: boolean;
      score: number;
      gatesCleared: number;
      distance: number;
      coinsPicked: number;
    }) => void
  ) {
    this.canvas = canvas;
    this.getNextQuestion = getNextQuestion;
    this.onGateResolved = onGateResolved;
    this.onSnap = onSnap;
    this.onFinish = onFinish;

    this.renderer = createStylizedRenderer(canvas);
    this.scene = new THREE.Scene();
    setupSunlitLighting(this.scene, {
      skyTop: '#165EAB',
      skyMid: '#5BBBF0',
      skyBottom: '#FFE4A8',
      fogColor: 0x90d2f5,
      fogDensity: 0.0085,
      sunPos: [16, 28, 12],
      shadowBounds: 26,
    });

    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.2, 180);
    this.camera.position.set(0, 5.2, 9.6);
    this.camera.lookAt(0, 1.8, -14);

    this.particles = new Particle3DSystem(this.scene);

    this.buildHighway();

    // Hero facing forward (-Z)
    this.heroRig = createHeroMesh(skinId, 1.0);
    this.heroRig.group.rotation.y = Math.PI;
    this.heroRig.group.position.set(this.heroX, 0, 0);
    this.scene.add(this.heroRig.group);

    this.spawnNextGateRow();

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) this.ro.observe(canvas.parentElement);

    this.emitSnap();
  }

  private buildHighway(): void {
    // Long floating sky deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 1.2, 190),
      flatMat(0x2d3b46, { roughness: 0.8 })
    );
    deck.position.set(0, -0.6, -78);
    deck.receiveShadow = true;
    this.scene.add(deck);

    // Side golden/emerald guardrails
    const railMat = flatMat(0xf5b731, { metalness: 0.35 });
    for (const side of [-6.45, 6.45]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 190), railMat);
      rail.position.set(side, 0.28, -78);
      rail.castShadow = true;
      this.scene.add(rail);
    }

    // Moving lane divider stripes (gives high-speed motion feel!)
    const stripGeo = new THREE.BoxGeometry(0.14, 0.04, 3.8);
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65 });
    for (let z = 12; z > -140; z -= 10) {
      for (const divX of [-3, 0, 3]) {
        const s = new THREE.Mesh(stripGeo, stripMat);
        s.position.set(divX, 0.02, z);
        this.scene.add(s);
        this.trackStrips.push(s);
      }
    }

    // Passing floating mini-islands alongside the sky highway
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const g = new THREE.Group();
      const islTop = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.2, 0.8, 7),
        flatMat(0x4ead45)
      );
      const islBot = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.2, 7), flatMat(0x7c5f42));
      islBot.rotation.x = Math.PI;
      islBot.position.y = -2.0;
      const tree = createLowPolyTree(i % 3 === 0 ? 'oak' : 'pine', 0.9 + (i % 3) * 0.2);
      tree.position.set(0, 0.35, 0);
      g.add(islTop, islBot, tree);
      g.position.set(side * (11.5 + (i % 4) * 2.5), -1.5 + (i % 3) * 1.4, -i * 12);
      this.scene.add(g);
      this.scenery.push(g);
    }

    // Sunlit clouds overhead
    for (let i = 0; i < 8; i++) {
      const cl = createCloudMesh(1.3 + (i % 3) * 0.45);
      cl.position.set(-22 + (i % 5) * 11, 10 + (i % 3) * 2.5, -15 - i * 18);
      this.scene.add(cl);
      this.clouds.push(cl);
    }
  }

  private spawnNextGateRow(): void {
    const q = this.getNextQuestion();
    const rowGroup = new THREE.Group();
    const textures: THREE.CanvasTexture[] = [];

    for (let i = 0; i < 4; i++) {
      const lx = LANE_X[i];
      const gate = new THREE.Group();
      gate.position.set(lx, 0, 0);

      const frameMat = flatMat(LANE_NUM[i], {
        emissive: LANE_NUM[i],
        emissiveIntensity: 0.32,
      });

      // Left & Right pillars
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 0.32), frameMat);
      pL.position.set(-1.32, 1.7, 0);
      pL.castShadow = true;
      const pR = pL.clone();
      pR.position.x = 1.32;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.3, 0.36), frameMat);
      topBar.position.set(0, 3.45, 0);

      // Glowing energy portal curtain inside the arch
      const curtain = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 3.2),
        new THREE.MeshBasicMaterial({
          color: LANE_NUM[i],
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
        })
      );
      curtain.position.set(0, 1.65, 0);

      // High-res Answer Signboard mounted cleanly above/across gate
      const tex = createGateSignTexture(LANE_KEYS[i], q.options[i], LANE_HEX[i]);
      textures.push(tex);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.58, 1.94),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      sign.position.set(0, 2.35, 0.19);

      gate.add(pL, pR, topBar, curtain, sign);
      rowGroup.add(gate);
    }

    const startZ = this.spawnZStart;
    rowGroup.position.set(0, 0, startZ);
    this.scene.add(rowGroup);
    this.activeGate = { group: rowGroup, z: startZ, question: q, resolved: false, textures };

    // Populate fun 3D Coins & Jumpable Hurdles along the runway leading up to this gate!
    this.spawnRunwayProps(startZ);
  }

  private spawnRunwayProps(gateZ: number): void {
    // 1. Line of 5 spinning 3D gold coins in a random lane between z = -22 and -46
    const coinLane = Math.floor(Math.random() * 4);
    const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 12);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = flatMat(0xf5b731, { metalness: 0.55, roughness: 0.25, emissive: 0xb45309, emissiveIntensity: 0.28 });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.position.set(LANE_X[coinLane], 1.15, -24 - i * 4.2);
      m.castShadow = true;
      this.scene.add(m);
      this.coins.push({ mesh: m, lane: coinLane, collected: false });
    }

    // 2. Jumpable low barriers (1 on early zones, 2 on zone 4+) safely ahead of the gate
    const hurdleCount = this.gateNum >= 4 ? 2 : 1;
    const usedLanes = new Set<number>();
    const hurdleZ = gateZ + 38; // plenty of time to jump or switch before reaching the Answer Gate!
    for (let h = 0; h < hurdleCount; h++) {
      let lane = Math.floor(Math.random() * 4);
      while (usedLanes.has(lane)) lane = (lane + 1) % 4;
      usedLanes.add(lane);

      const g = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.85, 0.52),
        flatMat(0xef5b3b, { roughness: 0.5 })
      );
      base.position.y = 0.45;
      base.castShadow = true;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.2, 0.56),
        flatMat(0xfde047)
      );
      stripe.position.y = 0.72;
      g.add(base, stripe);
      g.position.set(LANE_X[lane], 0, hurdleZ - h * 14);
      this.scene.add(g);
      this.hurdles.push({ mesh: g, lane, hit: false });
    }
  }

  private clearActiveGate(): void {
    if (!this.activeGate) return;
    this.scene.remove(this.activeGate.group);
    this.activeGate.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => mat.dispose());
      }
    });
    this.activeGate.textures.forEach((t) => t.dispose());
    this.activeGate = null;
  }

  // Player Input API
  moveLane(delta: -1 | 1): void {
    if (this.paused || this.finished) return;
    const next = Math.max(0, Math.min(3, this.lane + delta));
    if (next !== this.lane) {
      this.lane = next;
      sfx.click();
      this.emitSnap();
    }
  }

  setLane(targetLane: number): void {
    if (this.paused || this.finished) return;
    const clamped = Math.max(0, Math.min(3, targetLane));
    if (clamped !== this.lane) {
      this.lane = clamped;
      sfx.click();
      this.emitSnap();
    }
  }

  jump(): void {
    if (this.paused || this.finished || !this.grounded) return;
    this.velY = 12.2;
    this.grounded = false;
    this.particles.burst(new THREE.Vector3(this.heroX, 0.2, 0), 0xe2e8f0, 8, 4.5, 0.65);
    sfx.jump();
  }

  togglePause(): void {
    if (this.finished) return;
    this.paused = !this.paused;
    this.emitSnap();
  }

  private triggerGameEnd(victory: boolean): void {
    if (this.finished) return;
    this.finished = true;
    if (victory) sfx.victory();
    else sfx.defeat();
    this.onFinish({
      victory,
      score: this.score,
      gatesCleared: this.gatesCleared,
      distance: Math.round(this.distance),
      coinsPicked: this.coinsPicked,
    });
  }

  private update(dt: number): void {
    if (this.paused || this.finished) return;

    const turboMult = this.turboTimer > 0 ? 1.48 : 1.0;
    const speed = (this.baseSpeed + (this.gateNum - 1) * 1.05) * turboMult;
    this.distance += speed * dt * 0.7;

    if (this.turboTimer > 0) this.turboTimer = Math.max(0, this.turboTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }

    // Smooth lateral lane interpolation + banking tilt
    const targetX = LANE_X[this.lane];
    const diffX = targetX - this.heroX;
    this.heroX += diffX * Math.min(1, dt * 15);
    this.heroRig.group.rotation.z = THREE.MathUtils.clamp(-diffX * 0.14, -0.35, 0.35);

    // Jump physics
    if (!this.grounded) {
      this.velY -= 31 * dt;
      this.heroY += this.velY * dt;
      if (this.heroY <= 0) {
        this.heroY = 0;
        this.velY = 0;
        this.grounded = true;
      }
    }
    this.heroRig.group.position.set(this.heroX, this.heroY, 0);
    this.heroRig.group.visible = this.invulnTimer <= 0 || Math.floor(this.elapsed * 18) % 2 === 0;
    animateHeroRig(this.heroRig, this.elapsed, turboMult, this.heroY);

    // Move track stripes & scenery
    for (const s of this.trackStrips) {
      s.position.z += speed * dt;
      if (s.position.z > 14) s.position.z -= 150;
    }
    for (const sc of this.scenery) {
      sc.position.z += speed * dt * 0.85;
      if (sc.position.z > 16) sc.position.z -= 168;
    }
    for (const cl of this.clouds) {
      cl.position.z += speed * dt * 0.3;
      if (cl.position.z > 20) cl.position.z -= 150;
    }

    // Update & collect 3D Coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.mesh.position.z += speed * dt;
      c.mesh.rotation.y += dt * 3.8;
      if (
        !c.collected &&
        Math.abs(c.mesh.position.z) < 1.1 &&
        Math.abs(c.mesh.position.x - this.heroX) < 1.15 &&
        this.heroY < 2.2
      ) {
        c.collected = true;
        this.coinsPicked += 1;
        this.score += 25;
        this.particles.burst(c.mesh.position.clone(), 0xfde047, 10, 6, 0.7);
        sfx.coin();
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
        continue;
      }
      if (c.mesh.position.z > 12) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }

    // Update & collide 3D Hurdles
    for (let i = this.hurdles.length - 1; i >= 0; i--) {
      const h = this.hurdles[i];
      h.mesh.position.z += speed * dt;
      if (
        !h.hit &&
        this.invulnTimer <= 0 &&
        Math.abs(h.mesh.position.z) < 0.72 &&
        Math.abs(h.mesh.position.x - this.heroX) < 1.05 &&
        this.heroY < 0.92
      ) {
        h.hit = true;
        this.hearts = Math.max(0, this.hearts - 1);
        this.invulnTimer = 1.4;
        this.shake = 0.5;
        this.particles.burst(new THREE.Vector3(this.heroX, 0.8, 0), 0xef5b3b, 18, 8, 0.9);
        sfx.wrong();
        this.banner = {
          correct: false,
          headline: 'Barrier Hit! (-1 Heart)',
          detail: 'Press SPACE / W / ↑ to jump over red barriers or switch lanes with A/D!',
        };
        this.bannerTimer = 2.6;
        if (this.hearts <= 0) {
          this.triggerGameEnd(false);
          return;
        }
      }
      if (h.mesh.position.z > 12) {
        this.scene.remove(h.mesh);
        this.hurdles.splice(i, 1);
      }
    }

    // Update Active 3D Answer Gate Row!
    if (this.activeGate) {
      this.activeGate.z += speed * dt;
      this.activeGate.group.position.z = this.activeGate.z;

      if (!this.activeGate.resolved && this.activeGate.z >= -0.4) {
        this.activeGate.resolved = true;
        const q = this.activeGate.question;
        const isCorrect = this.lane === q.correctIndex;

        if (isCorrect) {
          this.streak += 1;
          this.gatesCleared += 1;
          const pts = 180 + Math.min(this.streak - 1, 5) * 40;
          this.score += pts;
          this.turboTimer = 1.65;
          this.shake = 0.25;
          this.particles.burst(new THREE.Vector3(this.heroX, 1.8, 0), 0xfde047, 34, 11, 1.25);
          this.particles.shockwave(new THREE.Vector3(this.heroX, 0.2, 0), 0x22c55e, 5.2);
          sfx.gateSmash(this.streak);
          this.banner = {
            correct: true,
            headline: `TURBO SMASH! +${pts} pts (${this.streak}× Streak)`,
            detail: q.source.explanation,
          };
          this.bannerTimer = 3.2;
          this.onGateResolved(q, true, this.streak);
        } else {
          this.streak = 0;
          this.hearts = Math.max(0, this.hearts - 1);
          this.shake = 0.55;
          this.particles.burst(new THREE.Vector3(this.heroX, 1.5, 0), 0xef5b3b, 26, 9, 1.0);
          sfx.wrong();
          this.banner = {
            correct: false,
            headline: `Wrong Gate! Correct was ${LANE_KEYS[q.correctIndex]}: "${q.options[q.correctIndex]}"`,
            detail: q.source.explanation,
          };
          this.bannerTimer = 4.2;
          this.onGateResolved(q, false, 0);
        }

        this.clearActiveGate();
        this.emitSnap();

        if (this.hearts <= 0) {
          this.triggerGameEnd(false);
          return;
        }
        if (this.gateNum >= TOTAL_GATES) {
          this.score += this.hearts * 120;
          this.triggerGameEnd(true);
          return;
        }

        this.gateNum += 1;
        this.spawnNextGateRow();
      }
    }

    // Dynamic chase camera with Turbo FOV boost & shake
    const targetFov = this.turboTimer > 0 ? 70 : 58;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
    this.camera.updateProjectionMatrix();

    this.shake = Math.max(0, this.shake - dt * 2.4);
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    this.camera.position.set(
      this.heroX * 0.42 + sx,
      5.2 + this.heroY * 0.28 + sy,
      9.6
    );
    this.camera.lookAt(this.heroX * 0.35, 1.85, -16);
  }

  private emitSnap(): void {
    if (!this.activeGate) return;
    const distPct = Math.max(
      0,
      Math.min(100, Math.round(((this.activeGate.z - this.spawnZStart) / -this.spawnZStart) * 100))
    );
    this.onSnap({
      lane: this.lane,
      hearts: this.hearts,
      maxHearts: MAX_HEARTS,
      score: this.score,
      coinsPicked: this.coinsPicked,
      streak: this.streak,
      gateIndex: this.gateNum,
      totalGates: TOTAL_GATES,
      distance: Math.round(this.distance),
      turboActive: this.turboTimer > 0,
      gateDistancePct: distPct,
      currentQuestion: this.activeGate.question,
      paused: this.paused,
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
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.clearActiveGate();
    this.particles.dispose();
    disposeScene(this.scene, this.renderer);
  }
}
