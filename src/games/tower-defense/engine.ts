import { sfx } from '../../utils/audio';
import {
  ENEMY_BASE_STATS,
  STARTING_GOLD,
  STARTING_LIVES,
  TD_MAP_BY_ID,
  TOWER_SPECS,
  TOTAL_WAVES,
  WAVE_DEFS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type EnemyKind,
  type MapId,
  type Point,
  type PropItem,
  type TargetMode,
  type TdMapConfig,
  type TowerKind,
} from './constants';

interface TowerEntity {
  id: number;
  padIndex: number;
  kind: TowerKind;
  x: number;
  y: number;
  level: 1 | 2 | 3;
  targetMode: TargetMode;
  cooldown: number;
  angle: number;
  recoil: number;
  totalSpent: number;
  kills: number;
}

interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  reward: number;
  radius: number;
  lifeCost: number;
  segmentIndex: number;
  distanceTraveled: number;
  walkPhase: number;
  facingLeft: boolean;
  slowFactor: number;
  slowTimer: number;
  hitFlash: number;
}

interface ArrowProj {
  x: number;
  y: number;
  targetId: number;
  speed: number;
  damage: number;
  sourceTowerId: number;
  angle: number;
}

interface CannonBall {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  damage: number;
  splashRadius: number;
  sourceTowerId: number;
}

interface LightningFx {
  points: Point[];
  color: string;
  life: number;
  maxLife: number;
}

interface RingFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface SpawnQueueItem {
  kind: EnemyKind;
  delay: number;
  hpScale: number;
}

export interface TdSnapshot {
  mapId: MapId;
  mapName: string;
  gold: number;
  totalGoldEarned: number;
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
  selectedTower: {
    id: number;
    kind: TowerKind;
    level: 1 | 2 | 3;
    targetMode: TargetMode;
    kills: number;
    upgradeCost: number;
    sellValue: number;
    damage: number;
    range: number;
    nextDamage: number | null;
    nextRange: number | null;
  } | null;
}

export class TowerDefenseEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private map: TdMapConfig;
  private onSnapshot: (snap: TdSnapshot) => void;
  private onGameEnd: (victory: boolean, finalSnap: TdSnapshot) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private snapshotTimer = 0;

  private gold = STARTING_GOLD;
  private totalGoldEarned = STARTING_GOLD;
  private lives = STARTING_LIVES;
  private wave = 0;
  private score = 0;
  private paused = false;
  private quizPaused = false;
  private speed: 1 | 2 = 1;
  private meteorCharges = 0;
  private meteorAiming = false;
  private gameOver = false;
  private victory = false;
  private endedNotified = false;

  private nextEntityId = 1;
  private towers: TowerEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private arrows: ArrowProj[] = [];
  private cannonBalls: CannonBall[] = [];
  private lightnings: LightningFx[] = [];
  private rings: RingFx[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private spawnQueue: SpawnQueueItem[] = [];
  private spawnTimer = 0;

  private hoverPos: Point | null = null;
  private hoverPadIdx: number | null = null;
  private buildKind: TowerKind | null = 'archer';
  private selectedTowerId: number | null = null;
  private screenShake = 0;

  constructor(
    canvas: HTMLCanvasElement,
    mapId: MapId,
    onSnapshot: (snap: TdSnapshot) => void,
    onGameEnd: (victory: boolean, finalSnap: TdSnapshot) => void
  ) {
    this.canvas = canvas;
    this.map = TD_MAP_BY_ID[mapId];
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context.');
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;
    this.onGameEnd = onGameEnd;
    this.resizeCanvas();
  }

  resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = WORLD_WIDTH * dpr;
    this.canvas.height = WORLD_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    this.lastTime = performance.now();
    this.emitSnapshot();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (!this.paused && !this.quizPaused && !this.gameOver) {
        this.update(dt * this.speed);
      } else {
        this.elapsed += dt * 0.35;
      }

      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  reset(nextMapId?: MapId) {
    if (nextMapId) this.map = TD_MAP_BY_ID[nextMapId];
    this.gold = STARTING_GOLD;
    this.totalGoldEarned = STARTING_GOLD;
    this.lives = STARTING_LIVES;
    this.wave = 0;
    this.score = 0;
    this.paused = false;
    this.quizPaused = false;
    this.speed = 1;
    this.meteorCharges = 0;
    this.meteorAiming = false;
    this.gameOver = false;
    this.victory = false;
    this.endedNotified = false;
    this.towers = [];
    this.enemies = [];
    this.arrows = [];
    this.cannonBalls = [];
    this.lightnings = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.selectedTowerId = null;
    this.buildKind = 'archer';
    this.screenShake = 0;
    this.emitSnapshot();
  }

  setBuildKind(kind: TowerKind | null) {
    this.buildKind = kind;
    this.meteorAiming = false;
    if (kind !== null) this.selectedTowerId = null;
    this.emitSnapshot();
  }

  toggleMeteorAim() {
    if (this.meteorCharges <= 0 || this.gameOver) return;
    this.meteorAiming = !this.meteorAiming;
    if (this.meteorAiming) {
      this.selectedTowerId = null;
      this.buildKind = null;
    }
    this.emitSnapshot();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.emitSnapshot();
  }

  togglePause() {
    this.setPaused(!this.paused);
  }

  setQuizPaused(active: boolean) {
    this.quizPaused = active;
  }

  toggleSpeed() {
    this.speed = this.speed === 1 ? 2 : 1;
    this.emitSnapshot();
  }

  addQuizReward(goldAmount: number, scoreAmount: number, label: string, addMeteorCharge = false) {
    this.gold += goldAmount;
    this.totalGoldEarned += goldAmount;
    this.score += scoreAmount;
    if (addMeteorCharge && this.meteorCharges < 3) {
      this.meteorCharges += 1;
    }
    this.floatingTexts.push({
      x: WORLD_WIDTH / 2,
      y: 78,
      text: addMeteorCharge ? `${label} · METEOR READY!` : label,
      color: '#FDE047',
      life: 1.4,
      maxLife: 1.4,
    });
    this.emitSnapshot();
  }

  sendNextWave() {
    if (this.gameOver || this.isWaveActive() || this.wave >= TOTAL_WAVES) return;
    this.wave += 1;
    const def = WAVE_DEFS[this.wave - 1];
    const queue: SpawnQueueItem[] = [];
    for (const group of def.spawns) {
      for (let i = 0; i < group.count; i++) {
        queue.push({ kind: group.kind, delay: group.interval, hpScale: group.hpScale });
      }
    }
    this.spawnQueue = queue;
    this.spawnTimer = 0.2;
    sfx.waveStart();
    const start = this.map.path[0];
    this.floatingTexts.push({
      x: Math.min(WORLD_WIDTH - 120, Math.max(120, start.x + 80)),
      y: Math.max(48, start.y - 26),
      text: def.isBossWave ? `BOSS WAVE ${this.wave}!` : `WAVE ${this.wave}: ${def.label}`,
      color: def.isBossWave ? '#FDE047' : '#FFFFFF',
      life: 1.5,
      maxLife: 1.5,
    });
    this.emitSnapshot();
  }

  isWaveActive(): boolean {
    return this.spawnQueue.length > 0 || this.enemies.length > 0;
  }

  cycleSelectedTargetMode() {
    const tower = this.towers.find((t) => t.id === this.selectedTowerId);
    if (!tower) return;
    const order: TargetMode[] = ['first', 'strong', 'close'];
    tower.targetMode = order[(order.indexOf(tower.targetMode) + 1) % order.length];
    sfx.click();
    this.emitSnapshot();
  }

  upgradeSelectedTower(): boolean {
    const tower = this.towers.find((t) => t.id === this.selectedTowerId);
    if (!tower || tower.level >= 3) return false;
    const spec = TOWER_SPECS[tower.kind];
    const cost = spec.levels[tower.level - 1].upgradeCost;
    if (this.gold < cost) return false;
    this.gold -= cost;
    tower.totalSpent += cost;
    tower.level = (tower.level + 1) as 2 | 3;
    sfx.upgrade();
    this.spawnBurst(tower.x, tower.y, '#F7C948', 16);
    this.rings.push({
      x: tower.x,
      y: tower.y,
      radius: 12,
      maxRadius: 48,
      color: '#F7C948',
      life: 0.4,
      maxLife: 0.4,
    });
    this.floatingTexts.push({
      x: tower.x,
      y: tower.y - 30,
      text: `RANK ${tower.level}!`,
      color: '#FDE047',
      life: 0.95,
      maxLife: 0.95,
    });
    this.emitSnapshot();
    return true;
  }

  sellSelectedTower(): boolean {
    const idx = this.towers.findIndex((t) => t.id === this.selectedTowerId);
    if (idx < 0) return false;
    const tower = this.towers[idx];
    const refund = Math.round(tower.totalSpent * 0.7);
    this.gold += refund;
    this.towers.splice(idx, 1);
    this.selectedTowerId = null;
    this.spawnBurst(tower.x, tower.y, '#D7C9AE', 10);
    this.floatingTexts.push({
      x: tower.x,
      y: tower.y - 18,
      text: `+${refund}g`,
      color: '#FDE047',
      life: 0.85,
      maxLife: 0.85,
    });
    sfx.click();
    this.emitSnapshot();
    return true;
  }

  private getWorldPoint(clientX: number, clientY: number): Point | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = ((clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * WORLD_HEIGHT;
    if (x < 0 || x > WORLD_WIDTH || y < 0 || y > WORLD_HEIGHT) return null;
    return { x, y };
  }

  private findNearestPad(pt: Point): number | null {
    let bestIdx: number | null = null;
    let bestDist = 34;
    this.map.buildPads.forEach((pad, idx) => {
      const d = Math.hypot(pt.x - pad.x, pt.y - pad.y);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  handlePointerMove(clientX: number, clientY: number) {
    const pt = this.getWorldPoint(clientX, clientY);
    this.hoverPos = pt;
    this.hoverPadIdx = pt ? this.findNearestPad(pt) : null;
  }

  handlePointerLeave() {
    this.hoverPos = null;
    this.hoverPadIdx = null;
  }

  handlePointerClick(clientX: number, clientY: number) {
    if (this.gameOver) return;
    const pt = this.getWorldPoint(clientX, clientY);
    if (!pt) return;

    // 1. Cast Meteor Strike if aiming!
    if (this.meteorAiming && this.meteorCharges > 0) {
      this.castMeteorStrike(pt.x, pt.y);
      return;
    }

    // 2. Check clicking an existing tower or build pad
    const padIdx = this.findNearestPad(pt);
    if (padIdx === null) {
      this.selectedTowerId = null;
      this.emitSnapshot();
      return;
    }

    const existing = this.towers.find((t) => t.padIndex === padIdx);
    if (existing) {
      this.selectedTowerId = existing.id;
      this.buildKind = null;
      sfx.click();
      this.emitSnapshot();
      return;
    }

    if (!this.buildKind) return;

    const spec = TOWER_SPECS[this.buildKind];
    const pad = this.map.buildPads[padIdx];
    if (this.gold < spec.cost) {
      this.floatingTexts.push({
        x: pad.x,
        y: pad.y - 20,
        text: `Need ${spec.cost}g`,
        color: '#FFEDD5',
        life: 0.8,
        maxLife: 0.8,
      });
      return;
    }

    this.gold -= spec.cost;
    const tower: TowerEntity = {
      id: this.nextEntityId++,
      padIndex: padIdx,
      kind: this.buildKind,
      x: pad.x,
      y: pad.y,
      level: 1,
      targetMode: 'first',
      cooldown: 0.08,
      angle: 0,
      recoil: 0,
      totalSpent: spec.cost,
      kills: 0,
    };
    this.towers.push(tower);
    this.selectedTowerId = tower.id;
    sfx.build();
    this.spawnBurst(pad.x, pad.y, '#FDE047', 12);
    this.rings.push({
      x: pad.x,
      y: pad.y,
      radius: 10,
      maxRadius: 38,
      color: spec.color,
      life: 0.3,
      maxLife: 0.3,
    });
    this.emitSnapshot();
  }

  private castMeteorStrike(x: number, y: number) {
    this.meteorCharges = Math.max(0, this.meteorCharges - 1);
    this.meteorAiming = false;
    this.screenShake = 10;
    sfx.meteor();

    const radius = 115;
    const dmg = 220 + this.wave * 24;
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius: radius,
      color: '#EA580C',
      life: 0.5,
      maxLife: 0.5,
    });
    this.rings.push({
      x,
      y,
      radius: 4,
      maxRadius: radius * 0.65,
      color: '#FDE047',
      life: 0.35,
      maxLife: 0.35,
    });
    this.spawnBurst(x, y, '#F97316', 28);
    this.spawnBurst(x, y, '#FDE047', 16);

    let hits = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, dmg);
        hits++;
      }
    }
    this.floatingTexts.push({
      x,
      y: y - 24,
      text: hits > 0 ? `METEOR! (${hits} hit)` : 'METEOR BLAST!',
      color: '#FDE047',
      life: 1.2,
      maxLife: 1.2,
    });
    this.emitSnapshot();
  }

  private spawnEnemy(kind: EnemyKind, hpScale: number) {
    const base = ENEMY_BASE_STATS[kind];
    const hp = Math.round(base.hp * hpScale);
    const start = this.map.path[0];
    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      x: start.x,
      y: start.y,
      hp,
      maxHp: hp,
      baseSpeed: base.speed,
      reward: base.reward,
      radius: base.radius,
      lifeCost: base.lifeCost,
      segmentIndex: 0,
      distanceTraveled: 0,
      walkPhase: Math.random() * Math.PI * 2,
      facingLeft: false,
      slowFactor: 0,
      slowTimer: 0,
      hitFlash: 0,
    });
  }

  private pickTarget(tower: TowerEntity, inRange: EnemyEntity[]): EnemyEntity {
    if (tower.targetMode === 'strong') {
      return [...inRange].sort((a, b) => b.hp - a.hp || b.distanceTraveled - a.distanceTraveled)[0];
    }
    if (tower.targetMode === 'close') {
      return [...inRange].sort(
        (a, b) => Math.hypot(a.x - tower.x, a.y - tower.y) - Math.hypot(b.x - tower.x, b.y - tower.y)
      )[0];
    }
    return [...inRange].sort((a, b) => b.distanceTraveled - a.distanceTraveled)[0];
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.screenShake = Math.max(0, this.screenShake - dt * 20);

    // 1. Spawner
    const wasActive = this.spawnQueue.length > 0 || this.enemies.length > 0;
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift()!;
        this.spawnEnemy(next.kind, next.hpScale);
        this.spawnTimer = next.delay;
      }
    }

    // 2. Move enemies
    const path = this.map.path;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }
      const moveSpeed = e.baseSpeed * (1 - e.slowFactor);
      e.walkPhase += dt * (moveSpeed / 9);
      let rem = moveSpeed * dt;

      while (rem > 0 && e.segmentIndex < path.length - 1) {
        const target = path[e.segmentIndex + 1];
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > 0.1) e.facingLeft = dx < 0;
        if (dist <= rem) {
          e.x = target.x;
          e.y = target.y;
          e.distanceTraveled += dist;
          rem -= dist;
          e.segmentIndex += 1;
        } else {
          e.x += (dx / dist) * rem;
          e.y += (dy / dist) * rem;
          e.distanceTraveled += rem;
          rem = 0;
        }
      }

      if (e.segmentIndex >= path.length - 1) {
        this.lives = Math.max(0, this.lives - e.lifeCost);
        this.screenShake = e.kind === 'boss' ? 9 : 4;
        sfx.enemyLeak();
        this.spawnBurst(e.x, e.y, '#DC2626', 14);
        this.floatingTexts.push({
          x: e.x - 18,
          y: e.y - 26,
          text: `-${e.lifeCost} HP`,
          color: '#FCA5A5',
          life: 0.9,
          maxLife: 0.9,
        });
        this.enemies.splice(i, 1);

        if (this.lives <= 0) {
          this.gameOver = true;
          this.victory = false;
          this.finishGame();
          return;
        }
      }
    }

    // 3. Towers fire
    for (const t of this.towers) {
      const spec = TOWER_SPECS[t.kind];
      const stats = spec.levels[t.level - 1];
      t.cooldown = Math.max(0, t.cooldown - dt);
      t.recoil = Math.max(0, t.recoil - dt * 6);
      if (t.cooldown > 0 || this.enemies.length === 0) continue;

      const inRange = this.enemies.filter((e) => Math.hypot(e.x - t.x, e.y - t.y) <= stats.range);
      if (inRange.length === 0) continue;

      t.cooldown = 1 / stats.fireRate;
      t.recoil = 1;
      const primary = this.pickTarget(t, inRange);
      t.angle = Math.atan2(primary.y - t.y, primary.x - t.x);

      if (t.kind === 'archer') {
        this.arrows.push({
          x: t.x,
          y: t.y - 18,
          targetId: primary.id,
          speed: 440,
          damage: stats.damage,
          sourceTowerId: t.id,
          angle: t.angle,
        });
        sfx.shoot('archer');
      } else if (t.kind === 'ice') {
        const targets = [...inRange]
          .sort((a, b) => b.distanceTraveled - a.distanceTraveled)
          .slice(0, stats.chainCount);
        this.rings.push({
          x: t.x,
          y: t.y - 6,
          radius: 12,
          maxRadius: stats.range * 0.7,
          color: 'rgba(14, 165, 233, 0.7)',
          life: 0.28,
          maxLife: 0.28,
        });
        for (const target of targets) {
          this.lightnings.push({
            points: [
              { x: t.x, y: t.y - 20 },
              { x: target.x, y: target.y - 6 },
            ],
            color: '#BAE6FD',
            life: 0.2,
            maxLife: 0.2,
          });
          if (stats.slowFactor >= target.slowFactor || target.slowTimer < 0.6) {
            target.slowFactor = stats.slowFactor;
            target.slowTimer = stats.slowDuration;
          }
          this.damageEnemy(target, stats.damage, t);
        }
        sfx.shoot('ice');
      } else if (t.kind === 'cannon') {
        this.cannonBalls.push({
          startX: t.x,
          startY: t.y - 14,
          targetX: primary.x,
          targetY: primary.y,
          progress: 0,
          duration: 0.44,
          damage: stats.damage,
          splashRadius: stats.splashRadius,
          sourceTowerId: t.id,
        });
        this.spawnBurst(t.x + Math.cos(t.angle) * 14, t.y - 14 + Math.sin(t.angle) * 10, '#E2E8F0', 5);
        sfx.shoot('cannon');
      } else {
        // Storm Spire: chain lightning jumping across enemies!
        const chain: EnemyEntity[] = [primary];
        const visited = new Set<number>([primary.id]);
        let cur = primary;
        while (chain.length < stats.chainCount) {
          let bestNext: EnemyEntity | null = null;
          let bestD = 125;
          for (const cand of this.enemies) {
            if (visited.has(cand.id)) continue;
            const d = Math.hypot(cand.x - cur.x, cand.y - cur.y);
            if (d < bestD) {
              bestD = d;
              bestNext = cand;
            }
          }
          if (!bestNext) break;
          visited.add(bestNext.id);
          chain.push(bestNext);
          cur = bestNext;
        }

        const pts: Point[] = [{ x: t.x, y: t.y - 24 }, ...chain.map((e) => ({ x: e.x, y: e.y - 6 }))];
        this.lightnings.push({
          points: pts,
          color: '#FDE047',
          life: 0.22,
          maxLife: 0.22,
        });
        chain.forEach((enemy, idx) => {
          const falloff = Math.pow(0.82, idx);
          this.damageEnemy(enemy, Math.round(stats.damage * falloff), t);
        });
        sfx.shoot('lightning');
      }
    }

    // 4. Update Arrows
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      const target = this.enemies.find((e) => e.id === a.targetId);
      if (!target) {
        this.arrows.splice(i, 1);
        continue;
      }
      const dx = target.x - a.x;
      const dy = target.y - 6 - a.y;
      const dist = Math.hypot(dx, dy);
      a.angle = Math.atan2(dy, dx);
      const step = a.speed * dt;
      if (dist <= step + target.radius * 0.6) {
        const src = this.towers.find((t) => t.id === a.sourceTowerId);
        this.damageEnemy(target, a.damage, src);
        this.spawnBurst(target.x, target.y - 6, '#FEF08A', 4);
        this.arrows.splice(i, 1);
      } else {
        a.x += (dx / dist) * step;
        a.y += (dy / dist) * step;
      }
    }

    // 5. Update Cannonballs
    for (let i = this.cannonBalls.length - 1; i >= 0; i--) {
      const s = this.cannonBalls[i];
      s.progress += dt / s.duration;
      if (s.progress >= 1) {
        this.rings.push({
          x: s.targetX,
          y: s.targetY,
          radius: 8,
          maxRadius: s.splashRadius,
          color: '#EA580C',
          life: 0.34,
          maxLife: 0.34,
        });
        this.spawnBurst(s.targetX, s.targetY, '#F97316', 12);
        this.spawnBurst(s.targetX, s.targetY, '#FDE047', 6);
        const srcTower = this.towers.find((t) => t.id === s.sourceTowerId);
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (Math.hypot(e.x - s.targetX, e.y - s.targetY) <= s.splashRadius + e.radius * 0.6) {
            this.damageEnemy(e, s.damage, srcTower);
          }
        }
        this.cannonBalls.splice(i, 1);
      }
    }

    // 6. Update FX
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) this.lightnings.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      r.radius = r.maxRadius * (1 - Math.max(0, r.life / r.maxLife));
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 24 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // 7. Wave completion
    const isNowActive = this.spawnQueue.length > 0 || this.enemies.length > 0;
    if (wasActive && !isNowActive && !this.gameOver) {
      const def = WAVE_DEFS[this.wave - 1];
      if (def) {
        this.gold += def.clearBonus;
        this.totalGoldEarned += def.clearBonus;
        this.score += def.isBossWave ? 300 : 140;
        this.floatingTexts.push({
          x: WORLD_WIDTH / 2,
          y: WORLD_HEIGHT / 2 - 20,
          text: `Wave ${this.wave} Cleared! +${def.clearBonus}g`,
          color: '#FEF08A',
          life: 1.45,
          maxLife: 1.45,
        });
      }
      if (this.wave >= TOTAL_WAVES) {
        this.gameOver = true;
        this.victory = true;
        this.score += this.lives * 50;
        this.finishGame();
        return;
      }
      this.emitSnapshot();
      return;
    }

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.14) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }
  }

  private damageEnemy(enemy: EnemyEntity, amount: number, source?: TowerEntity) {
    if (enemy.hp <= 0) return;
    enemy.hp -= amount;
    enemy.hitFlash = 1;
    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.gold += enemy.reward;
      this.totalGoldEarned += enemy.reward;
      this.score += enemy.kind === 'boss' ? 220 : enemy.reward * 2;
      if (source) source.kills += 1;
      if (enemy.kind === 'boss') {
        this.screenShake = 7;
        this.rings.push({
          x: enemy.x,
          y: enemy.y,
          radius: 12,
          maxRadius: 80,
          color: '#FDE047',
          life: 0.45,
          maxLife: 0.45,
        });
      }
      this.spawnBurst(enemy.x, enemy.y, enemy.kind === 'boss' ? '#FDE047' : '#FCA5A5', enemy.kind === 'boss' ? 24 : 9);
      this.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - 16,
        text: `+${enemy.reward}g`,
        color: '#FEF08A',
        life: 0.8,
        maxLife: 0.8,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = 45 + Math.random() * 115;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 2.2 + Math.random() * 2.8,
        color,
        life: 0.28 + Math.random() * 0.28,
        maxLife: 0.56,
      });
    }
  }

  private finishGame() {
    if (this.endedNotified) return;
    this.endedNotified = true;
    const snap = this.createSnapshot();
    this.onSnapshot(snap);
    if (this.victory) sfx.victory();
    else sfx.defeat();
    this.onGameEnd(this.victory, snap);
  }

  private createSnapshot(): TdSnapshot {
    const def = this.wave > 0 ? WAVE_DEFS[Math.min(this.wave - 1, WAVE_DEFS.length - 1)] : WAVE_DEFS[0];
    const sel = this.towers.find((t) => t.id === this.selectedTowerId);
    const selData = sel
      ? (() => {
          const spec = TOWER_SPECS[sel.kind];
          const stats = spec.levels[sel.level - 1];
          const nextStats = sel.level === 1 ? spec.levels[1] : sel.level === 2 ? spec.levels[2] : null;
          return {
            id: sel.id,
            kind: sel.kind,
            level: sel.level,
            targetMode: sel.targetMode,
            kills: sel.kills,
            upgradeCost: stats.upgradeCost,
            sellValue: Math.round(sel.totalSpent * 0.7),
            damage: stats.damage,
            range: stats.range,
            nextDamage: nextStats ? nextStats.damage : null,
            nextRange: nextStats ? nextStats.range : null,
          };
        })()
      : null;

    const boss = this.enemies.find((e) => e.kind === 'boss');

    return {
      mapId: this.map.id,
      mapName: this.map.name,
      gold: this.gold,
      totalGoldEarned: this.totalGoldEarned,
      lives: this.lives,
      wave: this.wave,
      totalWaves: TOTAL_WAVES,
      waveActive: this.isWaveActive(),
      waveLabel: this.wave === 0 ? 'Prepare Defences' : def.label,
      isBossWave: this.wave > 0 ? def.isBossWave : false,
      enemiesRemaining: this.enemies.length + this.spawnQueue.length,
      activeBoss: boss ? { name: 'Dragon Warlord', hp: Math.max(0, Math.round(boss.hp)), maxHp: boss.maxHp } : null,
      score: this.score,
      paused: this.paused,
      speed: this.speed,
      meteorCharges: this.meteorCharges,
      meteorAiming: this.meteorAiming,
      gameOver: this.gameOver,
      victory: this.victory,
      selectedTower: selData,
    };
  }

  private emitSnapshot() {
    this.onSnapshot(this.createSnapshot());
  }

  // ==================== HANDCRAFTED 2D FANTASY RENDERER ====================
  private render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.screenShake > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * this.screenShake * 2,
        (Math.random() - 0.5) * this.screenShake * 2
      );
    }

    // 1. Lush biome terrain + organic soft grass/terrain patches
    ctx.fillStyle = this.map.grassBase;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    ctx.fillStyle = this.map.grassPatch;
    for (let i = 0; i < 16; i++) {
      const px = ((i * 173 + 40) % WORLD_WIDTH);
      const py = ((i * 119 + 30) % WORLD_HEIGHT);
      ctx.beginPath();
      ctx.ellipse(px, py, 56 + (i % 3) * 18, 30 + (i % 2) * 14, (i % 5) * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle grass blades texture
    ctx.strokeStyle = 'rgba(28, 36, 30, 0.08)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 42; i++) {
      const gx = (i * 97 + 25) % (WORLD_WIDTH - 20);
      const gy = (i * 61 + 18) % (WORLD_HEIGHT - 20);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 6);
      ctx.moveTo(gx + 3, gy);
      ctx.lineTo(gx + 6, gy - 5);
      ctx.stroke();
    }

    // 2. River (if map has one)
    if (this.map.river) {
      const rv = this.map.river;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = rv.width + 8;
      ctx.beginPath();
      rv.points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = this.map.waterColor;
      ctx.lineWidth = rv.width;
      ctx.stroke();

      ctx.strokeStyle = this.map.waterHighlight;
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 22]);
      ctx.lineDashOffset = -this.elapsed * 22;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 3. Winding Dirt / Cobblestone Road
    const path = this.map.path;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = this.map.roadOuter;
    ctx.lineWidth = 54;
    ctx.beginPath();
    path.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = this.map.roadInner;
    ctx.lineWidth = 44;
    ctx.stroke();

    // Scattered cobblestones along road
    ctx.strokeStyle = this.map.roadPebble;
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 20]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Wooden bridge over river!
    if (this.map.river) {
      const bp = this.map.river.bridgePos;
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.fillStyle = '#7C4D25';
      ctx.strokeStyle = '#3E2712';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-34, -27, 68, 54, 4);
      ctx.fill();
      ctx.stroke();
      // Planks
      ctx.strokeStyle = '#573417';
      ctx.lineWidth = 2;
      for (let x = -24; x <= 24; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, -26);
        ctx.lineTo(x, 26);
        ctx.stroke();
      }
      // Side rails
      ctx.fillStyle = '#9C6333';
      ctx.fillRect(-35, -30, 70, 6);
      ctx.fillRect(-35, 24, 70, 6);
      ctx.restore();
    }

    // 4. Scenery Props (drawn behind build pads/characters)
    for (const prop of this.map.props) {
      this.drawProp(prop);
    }

    // 5. Stone Build Pads (Kingdom Rush style!)
    this.map.buildPads.forEach((pad, idx) => {
      const occupied = this.towers.some((t) => t.padIndex === idx);
      if (occupied) return;
      const hovered = this.hoverPadIdx === idx && this.buildKind !== null && !this.meteorAiming;
      this.drawBuildPad(pad.x, pad.y, hovered);
    });

    // 6. Cave Entrance (start) & Royal Castle Gatehouse (end)
    this.drawMonsterCave(path[0].x, path[0].y);
    this.drawCastleGatehouse(path[path.length - 1].x, path[path.length - 1].y);

    // 7. Range Preview (hovered build pad or selected tower)
    if (this.hoverPadIdx !== null && this.buildKind && !this.meteorAiming) {
      const pad = this.map.buildPads[this.hoverPadIdx];
      const occupied = this.towers.some((t) => t.padIndex === this.hoverPadIdx);
      if (!occupied) {
        const spec = TOWER_SPECS[this.buildKind];
        ctx.save();
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, spec.levels[0].range, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 253, 248, 0.16)';
        ctx.fill();
        ctx.strokeStyle = this.gold >= spec.cost ? spec.color : '#DC2626';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.restore();
      }
    }

    const selected = this.towers.find((t) => t.id === this.selectedTowerId);
    if (selected) {
      const spec = TOWER_SPECS[selected.kind];
      const stats = spec.levels[selected.level - 1];
      ctx.save();
      ctx.beginPath();
      ctx.arc(selected.x, selected.y, stats.range, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 253, 248, 0.15)';
      ctx.fill();
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.restore();
    }

    // Meteor target reticle
    if (this.meteorAiming && this.hoverPos) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.hoverPos.x, this.hoverPos.y, 115, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(234, 88, 12, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Y-sorted Towers & Enemies for crisp 2.5D depth!
    type DrawItem = { y: number; draw: () => void };
    const drawList: DrawItem[] = [];
    for (const t of this.towers) {
      drawList.push({ y: t.y, draw: () => this.drawTower(t, t.id === this.selectedTowerId) });
    }
    for (const e of this.enemies) {
      drawList.push({ y: e.y, draw: () => this.drawEnemy(e) });
    }
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach((item) => item.draw());

    // 9. Arrows
    for (const a of this.arrows) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle);
      ctx.strokeStyle = '#5C3A21';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      // Arrowhead
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(5, -3.5);
      ctx.lineTo(5, 3.5);
      ctx.closePath();
      ctx.fill();
      // White fletching
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(-10, -3);
      ctx.moveTo(-7, 0);
      ctx.lineTo(-10, 3);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Cannonballs
    for (const s of this.cannonBalls) {
      const t = s.progress;
      const x = s.startX + (s.targetX - s.startX) * t;
      const y = s.startY + (s.targetY - s.startY) * t;
      const arc = Math.sin(t * Math.PI) * 58;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - arc, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 11. Jagged Chain Lightning / Frost Beams
    for (const l of this.lightnings) {
      const alpha = Math.max(0, l.life / l.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < l.points.length - 1; i++) {
        const p1 = l.points[i];
        const p2 = l.points[i + 1];
        if (i === 0) ctx.moveTo(p1.x, p1.y);
        const mx = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * 14;
        const my = (p1.y + p2.y) / 2 + (Math.random() - 0.5) * 14;
        ctx.lineTo(mx, my);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 12. Expanding Rings & Particles & Floating Text
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife + 0.2));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 14px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#1C241E';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Friendly onboarding ribbon on Wave 0 before placing any tower
    if (this.wave === 0 && this.towers.length === 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(28, 36, 30, 0.86)';
      ctx.strokeStyle = '#F2B632';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(WORLD_WIDTH / 2 - 205, WORLD_HEIGHT - 48, 410, 34, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.font = '700 12.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Click any stone pad (+) to build a tower · Press Q for Quiz Gold!',
        WORLD_WIDTH / 2,
        WORLD_HEIGHT - 27
      );
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBuildPad(x: number, y: number, hovered: boolean) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hovered ? '#FEF3C7' : '#D6CDB8';
    ctx.strokeStyle = hovered ? '#D98A1C' : '#7B6F5B';
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle hammer / plus sign
    ctx.strokeStyle = hovered ? '#B45309' : '#6A5F4D';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.stroke();
    ctx.restore();
  }

  private drawProp(prop: PropItem) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(prop.x, prop.y);
    ctx.scale(prop.scale, prop.scale);

    if (prop.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(3, 12, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6D4C2F';
      ctx.fillRect(-5, -4, 10, 16);
      ctx.fillStyle = '#2E6F34';
      ctx.beginPath();
      ctx.arc(0, -14, 18, 0, Math.PI * 2);
      ctx.arc(-11, -7, 12, 0, Math.PI * 2);
      ctx.arc(11, -7, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4B9447';
      ctx.beginPath();
      ctx.arc(-3, -17, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'pine') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(2, 12, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5C3D22';
      ctx.fillRect(-4, 0, 8, 12);
      const col1 = this.map.id === 'frost' ? '#2A5C6B' : '#1E5631';
      const col2 = this.map.id === 'frost' ? '#E2F1F8' : '#2E7D44';
      for (let tier = 0; tier < 3; tier++) {
        const yOff = -4 - tier * 10;
        const w = 18 - tier * 3.5;
        ctx.fillStyle = col1;
        ctx.beginPath();
        ctx.moveTo(0, yOff - 14);
        ctx.lineTo(-w, yOff + 4);
        ctx.lineTo(w, yOff + 4);
        ctx.closePath();
        ctx.fill();
        if (this.map.id === 'frost') {
          ctx.fillStyle = col2;
          ctx.beginPath();
          ctx.moveTo(0, yOff - 14);
          ctx.lineTo(-w * 0.45, yOff - 5);
          ctx.lineTo(w * 0.45, yOff - 5);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (prop.kind === 'rock') {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(2, 7, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = this.map.id === 'canyon' ? '#9A5B3B' : '#7C878E';
      ctx.strokeStyle = '#3B3F42';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, 5);
      ctx.lineTo(-10, -8);
      ctx.lineTo(3, -11);
      ctx.lineTo(14, -2);
      ctx.lineTo(12, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'cactus') {
      ctx.fillStyle = '#2E7D32';
      ctx.strokeStyle = '#1B4D20';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-5, -18, 10, 26, 5);
      ctx.roundRect(-13, -10, 8, 5, 3);
      ctx.roundRect(-13, -15, 5, 8, 2);
      ctx.roundRect(5, -6, 8, 5, 3);
      ctx.roundRect(8, -12, 5, 9, 2);
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'bush') {
      ctx.fillStyle = '#4B8B3B';
      ctx.beginPath();
      ctx.arc(-6, 0, 9, 0, Math.PI * 2);
      ctx.arc(6, 0, 8, 0, Math.PI * 2);
      ctx.arc(0, -5, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'flower') {
      ctx.fillStyle = prop.tint ?? '#FDE047';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.arc(6, 4, 2.8, 0, Math.PI * 2);
      ctx.arc(-5, 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMonsterCave(x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x - 10, y);
    ctx.fillStyle = '#4A4E54';
    ctx.strokeStyle = '#1F2429';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, Math.PI, 0);
    ctx.lineTo(26, 18);
    ctx.lineTo(-26, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#15181C';
    ctx.beginPath();
    ctx.arc(0, 4, 15, Math.PI, 0);
    ctx.lineTo(15, 18);
    ctx.lineTo(-15, 18);
    ctx.closePath();
    ctx.fill();

    // Glowing eyes inside cave
    const blink = 0.65 + Math.sin(this.elapsed * 5) * 0.35;
    ctx.fillStyle = `rgba(248, 113, 113, ${blink})`;
    ctx.beginPath();
    ctx.arc(-5, 3, 2.5, 0, Math.PI * 2);
    ctx.arc(5, 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawCastleGatehouse(x: number, y: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x + 8, y);

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main stone fortress wall
    ctx.fillStyle = '#E6DEC8';
    ctx.strokeStyle = '#3B3226';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-28, -28, 56, 48, 5);
    ctx.fill();
    ctx.stroke();

    // Battlements
    for (let bx = -26; bx <= 18; bx += 14) {
      ctx.fillStyle = '#F2EBDA';
      ctx.fillRect(bx, -36, 10, 10);
      ctx.strokeRect(bx, -36, 10, 10);
    }

    // Arched oak portcullis gate
    ctx.fillStyle = '#7C4D25';
    ctx.beginPath();
    ctx.arc(0, 2, 13, Math.PI, 0);
    ctx.lineTo(13, 20);
    ctx.lineTo(-13, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Waving royal crimson banner
    const wave = Math.sin(this.elapsed * 5.5) * 4;
    ctx.strokeStyle = '#3B3226';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(0, -60);
    ctx.stroke();

    ctx.fillStyle = '#C84B31';
    ctx.beginPath();
    ctx.moveTo(1, -59);
    ctx.lineTo(24, -52 + wave);
    ctx.lineTo(1, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawTower(t: TowerEntity, isSelected: boolean) {
    const ctx = this.ctx;
    const spec = TOWER_SPECS[t.kind];
    ctx.save();
    ctx.translate(t.x, t.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 25, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Selection highlight ring
    if (isSelected) {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 4, 27, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const tierH = (t.level - 1) * 4;

    // Stone tower foundation
    ctx.fillStyle = '#D6CEBC';
    ctx.strokeStyle = '#2B241B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-20, -16 - tierH, 40, 26 + tierH, 6);
    ctx.fill();
    ctx.stroke();

    if (t.kind === 'archer') {
      // Wooden watchtower deck + archer character!
      ctx.fillStyle = '#8C5A2B';
      ctx.beginPath();
      ctx.roundRect(-22, -22 - tierH, 44, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Hooded green archer character on top
      const kick = t.recoil * 3;
      ctx.fillStyle = '#1F7A4C';
      ctx.beginPath();
      ctx.arc(-Math.cos(t.angle) * kick, -27 - tierH, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE6C4';
      ctx.beginPath();
      ctx.arc(Math.cos(t.angle) * 2, -27 - tierH, 4, 0, Math.PI * 2);
      ctx.fill();
      // Bow
      ctx.save();
      ctx.translate(0, -26 - tierH);
      ctx.rotate(t.angle);
      ctx.strokeStyle = '#F2B632';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(8, 0, 8, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.restore();
    } else if (t.kind === 'ice') {
      // Floating glowing ice crystal obelisk
      const bob = Math.sin(this.elapsed * 4 + t.id) * 3;
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#075985';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -40 - tierH + bob);
      ctx.lineTo(12, -24 - tierH + bob);
      ctx.lineTo(0, -12 - tierH + bob);
      ctx.lineTo(-12, -24 - tierH + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(0, -35 - tierH + bob);
      ctx.lineTo(5, -24 - tierH + bob);
      ctx.lineTo(0, -18 - tierH + bob);
      ctx.lineTo(-5, -24 - tierH + bob);
      ctx.closePath();
      ctx.fill();
    } else if (t.kind === 'cannon') {
      // Iron bastion + rotating cannon barrel
      ctx.fillStyle = '#C84B31';
      ctx.beginPath();
      ctx.roundRect(-21, -20 - tierH, 42, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.translate(0, -21 - tierH);
      ctx.rotate(t.angle);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-9 - t.recoil * 4, -7, 25, 14, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F2B632';
      ctx.fillRect(-3 - t.recoil * 4, -7, 4, 14);
      ctx.restore();
    } else {
      // Storm Spire brass Tesla coil
      ctx.fillStyle = '#9A5F0C';
      ctx.fillRect(-5, -34 - tierH, 10, 18);
      ctx.strokeRect(-5, -34 - tierH, 10, 18);
      ctx.fillStyle = '#F2B632';
      ctx.beginPath();
      ctx.roundRect(-14, -27 - tierH, 28, 5, 2);
      ctx.roundRect(-11, -33 - tierH, 22, 5, 2);
      ctx.fill();
      ctx.stroke();
      const glow = 8 + Math.sin(this.elapsed * 8) * 1.5;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, -39 - tierH, glow, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Gold star level badges on base
    for (let i = 0; i < t.level; i++) {
      const sx = (i - (t.level - 1) / 2) * 11;
      ctx.fillStyle = '#F7C948';
      ctx.strokeStyle = '#3B2809';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, 2, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Subtle colored banner accent
    ctx.fillStyle = spec.color;
    ctx.fillRect(-16, -12, 32, 4);

    ctx.restore();
  }

  private drawEnemy(e: EnemyEntity) {
    const ctx = this.ctx;
    const bob = Math.abs(Math.sin(e.walkPhase)) * 3.5;
    const stepX = Math.sin(e.walkPhase) * 3;
    ctx.save();
    ctx.translate(e.x, e.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 6, e.radius * 0.9, e.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Slow frost aura
    if (e.slowTimer > 0) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, e.radius + 4, e.radius * 0.55 + 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(0, -bob);
    if (e.facingLeft) ctx.scale(-1, 1);

    const flash = e.hitFlash > 0.25;
    ctx.strokeStyle = '#1C241E';
    ctx.lineWidth = 2;

    if (e.kind === 'goblin') {
      // Feet
      ctx.fillStyle = '#4E342E';
      ctx.fillRect(-5 + stepX, 1, 4, 5);
      ctx.fillRect(1 - stepX, 1, 4, 5);
      // Brown tunic
      ctx.fillStyle = flash ? '#FFFFFF' : '#8D5B36';
      ctx.beginPath();
      ctx.roundRect(-8, -9, 16, 12, 4);
      ctx.fill();
      ctx.stroke();
      // Green goblin head + pointy ears
      ctx.fillStyle = flash ? '#FFFFFF' : e.slowTimer > 0 ? '#7DD3FC' : '#58A543';
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(-6, -16);
      ctx.lineTo(-6, -11);
      ctx.closePath();
      ctx.moveTo(12, -14);
      ctx.lineTo(6, -16);
      ctx.lineTo(6, -11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -14, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Dagger
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(7, -4);
      ctx.lineTo(14, -10);
      ctx.stroke();
    } else if (e.kind === 'skeleton') {
      // Legs
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-3, -2);
      ctx.lineTo(-3 + stepX, 5);
      ctx.moveTo(3, -2);
      ctx.lineTo(3 - stepX, 5);
      ctx.stroke();
      // Ribcage
      ctx.fillStyle = flash ? '#FFFFFF' : '#E2E8F0';
      ctx.strokeStyle = '#1C241E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-6, -10, 12, 9, 3);
      ctx.fill();
      ctx.stroke();
      // Skull
      ctx.beginPath();
      ctx.arc(0, -15, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1C241E';
      ctx.fillRect(-3.5, -16.5, 2.5, 2.5);
      ctx.fillRect(1.5, -16.5, 2.5, 2.5);
    } else if (e.kind === 'orc') {
      ctx.fillStyle = '#3E2723';
      ctx.fillRect(-7 + stepX, 1, 6, 6);
      ctx.fillRect(1 - stepX, 1, 6, 6);
      // Hulking torso
      ctx.fillStyle = flash ? '#FFFFFF' : e.slowTimer > 0 ? '#60A5FA' : '#3C7A33';
      ctx.beginPath();
      ctx.roundRect(-12, -15, 24, 18, 6);
      ctx.fill();
      ctx.stroke();
      // Leather shoulder strap
      ctx.fillStyle = '#7C4D25';
      ctx.fillRect(-10, -10, 20, 5);
      // Head + tusks
      ctx.fillStyle = flash ? '#FFFFFF' : '#4D9441';
      ctx.beginPath();
      ctx.arc(0, -19, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(-4, -14, 2, 3.5);
      ctx.fillRect(2, -14, 2, 3.5);
      // Heavy club
      ctx.fillStyle = '#6D4C2F';
      ctx.beginPath();
      ctx.roundRect(10, -18, 6, 16, 3);
      ctx.fill();
      ctx.stroke();
    } else if (e.kind === 'knight') {
      // Heavy steel armour
      ctx.fillStyle = flash ? '#FFFFFF' : '#94A3B8';
      ctx.beginPath();
      ctx.roundRect(-11, -15, 22, 18, 5);
      ctx.fill();
      ctx.stroke();
      // Helmet + red plume
      ctx.fillStyle = '#C84B31';
      ctx.beginPath();
      ctx.arc(-2, -26, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#FFFFFF' : '#CBD5E1';
      ctx.beginPath();
      ctx.roundRect(-8, -26, 16, 12, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-4, -21, 10, 3);
      // Heater shield
      ctx.fillStyle = '#1F7A4C';
      ctx.beginPath();
      ctx.roundRect(5, -13, 10, 14, 3);
      ctx.fill();
      ctx.stroke();
    } else {
      // DRAGON WARLORD BOSS!
      const flap = Math.sin(this.elapsed * 9) * 8;
      // Crimson wings
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.moveTo(-6, -16);
      ctx.lineTo(-28, -28 + flap);
      ctx.lineTo(-20, -4);
      ctx.closePath();
      ctx.moveTo(6, -16);
      ctx.lineTo(28, -28 + flap);
      ctx.lineTo(20, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Armoured body
      ctx.fillStyle = flash ? '#FFFFFF' : '#B91C1C';
      ctx.beginPath();
      ctx.roundRect(-16, -20, 32, 24, 8);
      ctx.fill();
      ctx.stroke();
      // Gold chestplate emblem
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.arc(0, -9, 6, 0, Math.PI * 2);
      ctx.fill();
      // Horned head
      ctx.fillStyle = flash ? '#FFFFFF' : '#DC2626';
      ctx.beginPath();
      ctx.arc(0, -26, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Horns
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.moveTo(-8, -33);
      ctx.lineTo(-15, -43);
      ctx.lineTo(-3, -36);
      ctx.moveTo(8, -33);
      ctx.lineTo(15, -43);
      ctx.lineTo(3, -36);
      ctx.fill();
      // Glowing gold eyes
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-5, -28, 3.5, 3);
      ctx.fillRect(2, -28, 3.5, 3);
    }

    ctx.restore();

    // Crisp HP bar above head
    const bw = e.kind === 'boss' ? 54 : 30;
    const bh = e.kind === 'boss' ? 7 : 5;
    const barY = e.kind === 'boss' ? -52 : -32;
    const ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = '#1C241E';
    ctx.fillRect(-bw / 2 - 1, barY - 1, bw + 2, bh + 2);
    ctx.fillStyle = ratio > 0.5 ? '#22C55E' : ratio > 0.25 ? '#F59E0B' : '#EF4444';
    ctx.fillRect(-bw / 2, barY, bw * ratio, bh);

    ctx.restore();
  }
}
