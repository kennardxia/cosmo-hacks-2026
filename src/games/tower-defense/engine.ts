import { sfx } from '../../utils/audio';
import {
  ENEMY_BASE_STATS,
  GRID_COLS,
  GRID_ROWS,
  PATH_TILE_SET,
  STARTING_GOLD,
  STARTING_LIVES,
  TILE_SIZE,
  TOWER_SPECS,
  TOTAL_WAVES,
  WAVE_DEFS,
  WORLD_HEIGHT,
  WORLD_PATH,
  WORLD_WIDTH,
  type EnemyKind,
  type TowerKind,
} from './constants';

export interface TowerEntity {
  id: number;
  kind: TowerKind;
  col: number;
  row: number;
  x: number;
  y: number;
  level: 1 | 2 | 3;
  cooldown: number;
  angle: number;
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
  color: string;
  stroke: string;
  segmentIndex: number;
  distanceTraveled: number;
  slowFactor: number;
  slowTimer: number;
  hitFlash: number;
}

interface BeamFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

interface MortarShell {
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
  gold: number;
  totalGoldEarned: number;
  lives: number;
  wave: number;
  totalWaves: number;
  waveActive: boolean;
  waveLabel: string;
  isBossWave: boolean;
  enemiesRemaining: number;
  score: number;
  paused: boolean;
  speed: 1 | 2;
  gameOver: boolean;
  victory: boolean;
  selectedTower: {
    id: number;
    kind: TowerKind;
    level: 1 | 2 | 3;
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
  private gameOver = false;
  private victory = false;
  private endedNotified = false;

  private nextEntityId = 1;
  private towers: TowerEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private beams: BeamFx[] = [];
  private shells: MortarShell[] = [];
  private rings: RingFx[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private spawnQueue: SpawnQueueItem[] = [];
  private spawnTimer = 0;

  private hoverTile: { col: number; row: number } | null = null;
  private buildKind: TowerKind | null = 'arcane';
  private selectedTowerId: number | null = null;
  private screenShake = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: (snap: TdSnapshot) => void,
    onGameEnd: (victory: boolean, finalSnap: TdSnapshot) => void
  ) {
    this.canvas = canvas;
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
        // Still fade visual pulse gently while paused? Only advance ambient clock slightly
        this.elapsed += dt * 0.25;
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

  reset() {
    this.gold = STARTING_GOLD;
    this.totalGoldEarned = STARTING_GOLD;
    this.lives = STARTING_LIVES;
    this.wave = 0;
    this.score = 0;
    this.paused = false;
    this.quizPaused = false;
    this.speed = 1;
    this.gameOver = false;
    this.victory = false;
    this.endedNotified = false;
    this.towers = [];
    this.enemies = [];
    this.beams = [];
    this.shells = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.selectedTowerId = null;
    this.buildKind = 'arcane';
    this.screenShake = 0;
    this.emitSnapshot();
  }

  setBuildKind(kind: TowerKind | null) {
    this.buildKind = kind;
    if (kind !== null) this.selectedTowerId = null;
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

  addQuizReward(goldAmount: number, scoreAmount: number, label: string) {
    this.gold += goldAmount;
    this.totalGoldEarned += goldAmount;
    this.score += scoreAmount;
    this.floatingTexts.push({
      x: WORLD_WIDTH / 2,
      y: 78,
      text: label,
      color: '#fcd34d',
      life: 1.25,
      maxLife: 1.25,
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
    this.floatingTexts.push({
      x: WORLD_PATH[0].x + 92,
      y: WORLD_PATH[0].y - 26,
      text: def.isBossWave ? `BOSS WAVE ${this.wave}!` : `WAVE ${this.wave}`,
      color: def.isBossWave ? '#fbbf24' : '#7dd3fc',
      life: 1.5,
      maxLife: 1.5,
    });
    this.emitSnapshot();
  }

  isWaveActive(): boolean {
    return this.spawnQueue.length > 0 || this.enemies.length > 0;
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
    this.spawnBurst(tower.x, tower.y, spec.color, 14);
    this.rings.push({
      x: tower.x,
      y: tower.y,
      radius: 12,
      maxRadius: 48,
      color: spec.color,
      life: 0.4,
      maxLife: 0.4,
    });
    this.floatingTexts.push({
      x: tower.x,
      y: tower.y - 26,
      text: `LV ${tower.level}!`,
      color: '#fcd34d',
      life: 0.9,
      maxLife: 0.9,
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
    this.spawnBurst(tower.x, tower.y, '#94a3b8', 10);
    this.floatingTexts.push({
      x: tower.x,
      y: tower.y - 18,
      text: `+${refund}g`,
      color: '#fcd34d',
      life: 0.8,
      maxLife: 0.8,
    });
    sfx.click();
    this.emitSnapshot();
    return true;
  }

  private getTileFromClientPoint(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = ((clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * WORLD_HEIGHT;
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
    return { col, row };
  }

  handlePointerMove(clientX: number, clientY: number) {
    this.hoverTile = this.getTileFromClientPoint(clientX, clientY);
  }

  handlePointerLeave() {
    this.hoverTile = null;
  }

  handlePointerClick(clientX: number, clientY: number) {
    if (this.gameOver) return;
    const tile = this.getTileFromClientPoint(clientX, clientY);
    if (!tile) return;

    const existing = this.towers.find((t) => t.col === tile.col && t.row === tile.row);
    if (existing) {
      this.selectedTowerId = existing.id;
      this.buildKind = null;
      sfx.click();
      this.emitSnapshot();
      return;
    }

    if (!this.buildKind) {
      this.selectedTowerId = null;
      this.emitSnapshot();
      return;
    }

    if (PATH_TILE_SET.has(`${tile.col},${tile.row}`)) {
      return;
    }

    const spec = TOWER_SPECS[this.buildKind];
    if (this.gold < spec.cost) {
      this.floatingTexts.push({
        x: tile.col * TILE_SIZE + TILE_SIZE / 2,
        y: tile.row * TILE_SIZE + TILE_SIZE / 2 - 12,
        text: `Need ${spec.cost}g`,
        color: '#fb7185',
        life: 0.75,
        maxLife: 0.75,
      });
      return;
    }

    this.gold -= spec.cost;
    const tower: TowerEntity = {
      id: this.nextEntityId++,
      kind: this.buildKind,
      col: tile.col,
      row: tile.row,
      x: tile.col * TILE_SIZE + TILE_SIZE / 2,
      y: tile.row * TILE_SIZE + TILE_SIZE / 2,
      level: 1,
      cooldown: 0.05,
      angle: 0,
      totalSpent: spec.cost,
      kills: 0,
    };
    this.towers.push(tower);
    this.selectedTowerId = tower.id;
    sfx.build();
    this.spawnBurst(tower.x, tower.y, spec.color, 12);
    this.rings.push({
      x: tower.x,
      y: tower.y,
      radius: 8,
      maxRadius: 36,
      color: spec.color,
      life: 0.3,
      maxLife: 0.3,
    });
    this.emitSnapshot();
  }

  private spawnEnemy(kind: EnemyKind, hpScale: number) {
    const base = ENEMY_BASE_STATS[kind];
    const hp = Math.round(base.hp * hpScale);
    const start = WORLD_PATH[0];
    this.enemies.push({
      id: this.nextEntityId++,
      kind,
      x: start.x - 16,
      y: start.y,
      hp,
      maxHp: hp,
      baseSpeed: base.speed,
      reward: base.reward,
      radius: base.radius,
      lifeCost: base.lifeCost,
      color: base.color,
      stroke: base.stroke,
      segmentIndex: 0,
      distanceTraveled: 0,
      slowFactor: 0,
      slowTimer: 0,
      hitFlash: 0,
    });
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.screenShake = Math.max(0, this.screenShake - dt * 18);

    // 1. Wave Spawner
    const wasActive = this.spawnQueue.length > 0 || this.enemies.length > 0;
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift()!;
        this.spawnEnemy(next.kind, next.hpScale);
        this.spawnTimer = next.delay;
      }
    }

    // 2. Move enemies along path
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }
      const moveSpeed = e.baseSpeed * (1 - e.slowFactor);
      let remainingMove = moveSpeed * dt;

      while (remainingMove > 0 && e.segmentIndex < WORLD_PATH.length - 1) {
        const target = WORLD_PATH[e.segmentIndex + 1];
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= remainingMove) {
          e.x = target.x;
          e.y = target.y;
          e.distanceTraveled += dist;
          remainingMove -= dist;
          e.segmentIndex += 1;
        } else {
          e.x += (dx / dist) * remainingMove;
          e.y += (dy / dist) * remainingMove;
          e.distanceTraveled += remainingMove;
          remainingMove = 0;
        }
      }

      if (e.segmentIndex >= WORLD_PATH.length - 1) {
        // Reached the Bastion Core
        this.lives = Math.max(0, this.lives - e.lifeCost);
        this.screenShake = e.kind === 'boss' ? 8 : 4;
        sfx.enemyLeak();
        this.spawnBurst(e.x, e.y, '#fb7185', 14);
        this.floatingTexts.push({
          x: e.x - 16,
          y: e.y - 24,
          text: `-${e.lifeCost} HP`,
          color: '#fb7185',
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

    // 3. Tower targeting & firing
    for (const t of this.towers) {
      const spec = TOWER_SPECS[t.kind];
      const stats = spec.levels[t.level - 1];
      t.cooldown = Math.max(0, t.cooldown - dt);
      if (t.cooldown > 0 || this.enemies.length === 0) continue;

      const inRange = this.enemies
        .filter((e) => Math.hypot(e.x - t.x, e.y - t.y) <= stats.range)
        .sort((a, b) => b.distanceTraveled - a.distanceTraveled);

      if (inRange.length === 0) continue;

      t.cooldown = 1 / stats.fireRate;
      const primary = inRange[0];
      t.angle = Math.atan2(primary.y - t.y, primary.x - t.x);

      if (t.kind === 'arcane') {
        this.beams.push({
          x1: t.x,
          y1: t.y - 6,
          x2: primary.x,
          y2: primary.y,
          color: '#c4b5fd',
          width: 2 + t.level * 1.1,
          life: 0.14,
          maxLife: 0.14,
        });
        this.damageEnemy(primary, stats.damage, t);
        sfx.shoot('arcane');
      } else if (t.kind === 'frost') {
        const targets = inRange.slice(0, stats.multiTargets);
        this.rings.push({
          x: t.x,
          y: t.y,
          radius: 14,
          maxRadius: stats.range * 0.65,
          color: 'rgba(56, 189, 248, 0.55)',
          life: 0.25,
          maxLife: 0.25,
        });
        for (const target of targets) {
          this.beams.push({
            x1: t.x,
            y1: t.y - 6,
            x2: target.x,
            y2: target.y,
            color: '#7dd3fc',
            width: 2.2,
            life: 0.18,
            maxLife: 0.18,
          });
          if (stats.slowFactor >= target.slowFactor || target.slowTimer < 0.6) {
            target.slowFactor = stats.slowFactor;
            target.slowTimer = stats.slowDuration;
          }
          this.damageEnemy(target, stats.damage, t);
        }
        sfx.shoot('frost');
      } else {
        // Mortar lobbing shell
        this.shells.push({
          startX: t.x,
          startY: t.y - 8,
          targetX: primary.x,
          targetY: primary.y,
          progress: 0,
          duration: 0.42,
          damage: stats.damage,
          splashRadius: stats.splashRadius,
          sourceTowerId: t.id,
        });
        sfx.shoot('mortar');
      }
    }

    // 4. Update Mortar shells
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.progress += dt / s.duration;
      if (s.progress >= 1) {
        this.rings.push({
          x: s.targetX,
          y: s.targetY,
          radius: 8,
          maxRadius: s.splashRadius,
          color: '#f5b041',
          life: 0.3,
          maxLife: 0.3,
        });
        this.spawnBurst(s.targetX, s.targetY, '#fbbf24', 10);
        const srcTower = this.towers.find((t) => t.id === s.sourceTowerId);
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (Math.hypot(e.x - s.targetX, e.y - s.targetY) <= s.splashRadius + e.radius * 0.6) {
            this.damageEnemy(e, s.damage, srcTower);
          }
        }
        this.shells.splice(i, 1);
      }
    }

    // 5. Update VFX
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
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
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 24 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // 6. Check wave completion
    const isNowActive = this.spawnQueue.length > 0 || this.enemies.length > 0;
    if (wasActive && !isNowActive && !this.gameOver) {
      const def = WAVE_DEFS[this.wave - 1];
      if (def) {
        this.gold += def.clearBonus;
        this.totalGoldEarned += def.clearBonus;
        this.score += def.isBossWave ? 260 : 120;
        this.floatingTexts.push({
          x: WORLD_WIDTH / 2,
          y: WORLD_HEIGHT / 2 - 20,
          text: `Wave ${this.wave} Cleared! +${def.clearBonus}g`,
          color: '#34d399',
          life: 1.4,
          maxLife: 1.4,
        });
      }
      if (this.wave >= TOTAL_WAVES) {
        this.gameOver = true;
        this.victory = true;
        this.score += this.lives * 40;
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
      if (idx >= 0) {
        this.enemies.splice(idx, 1);
      }
      this.gold += enemy.reward;
      this.totalGoldEarned += enemy.reward;
      this.score += enemy.kind === 'boss' ? 180 : enemy.reward * 2;
      if (source) source.kills += 1;
      if (enemy.kind === 'boss') {
        this.screenShake = 6;
        this.rings.push({
          x: enemy.x,
          y: enemy.y,
          radius: 12,
          maxRadius: 72,
          color: '#fcd34d',
          life: 0.45,
          maxLife: 0.45,
        });
      }
      this.spawnBurst(enemy.x, enemy.y, enemy.color, enemy.kind === 'boss' ? 22 : 9);
      this.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - 14,
        text: `+${enemy.reward}g`,
        color: '#fcd34d',
        life: 0.75,
        maxLife: 0.75,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 2 + Math.random() * 2.8,
        color,
        life: 0.28 + Math.random() * 0.26,
        maxLife: 0.54,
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

    return {
      gold: this.gold,
      totalGoldEarned: this.totalGoldEarned,
      lives: this.lives,
      wave: this.wave,
      totalWaves: TOTAL_WAVES,
      waveActive: this.isWaveActive(),
      waveLabel: this.wave === 0 ? 'Ready to Deploy' : def.label,
      isBossWave: this.wave > 0 ? def.isBossWave : false,
      enemiesRemaining: this.enemies.length + this.spawnQueue.length,
      score: this.score,
      paused: this.paused,
      speed: this.speed,
      gameOver: this.gameOver,
      victory: this.victory,
      selectedTower: selData,
    };
  }

  private emitSnapshot() {
    this.onSnapshot(this.createSnapshot());
  }

  private render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * this.screenShake * 2;
      const sy = (Math.random() - 0.5) * this.screenShake * 2;
      ctx.translate(sx, sy);
    }

    // 1. Background terrain grid
    ctx.fillStyle = '#0c1326';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        const isPath = PATH_TILE_SET.has(`${c},${r}`);
        if (isPath) {
          ctx.fillStyle = '#182238';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#0f172a' : '#121b31';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        }
      }
    }

    // 2. Stylized paved road along waypoints
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 46;
    ctx.beginPath();
    WORLD_PATH.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 48;
    ctx.setLineDash([2, 16]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated directional chevron flow line
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 22]);
    ctx.lineDashOffset = -this.elapsed * 42;
    ctx.beginPath();
    WORLD_PATH.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Spawn Portal & Bastion Core
    const spawn = WORLD_PATH[0];
    const goal = WORLD_PATH[WORLD_PATH.length - 1];
    this.drawPortal(spawn.x, spawn.y);
    this.drawBastionCore(goal.x, goal.y);

    // 4. Hover build preview
    if (this.hoverTile && this.buildKind && !this.gameOver) {
      const { col, row } = this.hoverTile;
      const cx = col * TILE_SIZE + TILE_SIZE / 2;
      const cy = row * TILE_SIZE + TILE_SIZE / 2;
      const blocked =
        PATH_TILE_SET.has(`${col},${row}`) ||
        this.towers.some((t) => t.col === col && t.row === row);
      const spec = TOWER_SPECS[this.buildKind];
      const canAfford = this.gold >= spec.cost;

      ctx.save();
      ctx.fillStyle = blocked
        ? 'rgba(251, 113, 133, 0.2)'
        : canAfford
          ? 'rgba(52, 211, 153, 0.18)'
          : 'rgba(245, 176, 65, 0.18)';
      ctx.strokeStyle = blocked
        ? 'rgba(251, 113, 133, 0.7)'
        : canAfford
          ? spec.color
          : 'rgba(245, 176, 65, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(col * TILE_SIZE + 6, row * TILE_SIZE + 6, TILE_SIZE - 12, TILE_SIZE - 12, 12);
      ctx.fill();
      ctx.stroke();

      if (!blocked) {
        ctx.beginPath();
        ctx.arc(cx, cy, spec.levels[0].range, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.fill();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = spec.glow;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // 5. Selected tower range ring
    const selected = this.towers.find((t) => t.id === this.selectedTowerId);
    if (selected) {
      const spec = TOWER_SPECS[selected.kind];
      const stats = spec.levels[selected.level - 1];
      ctx.save();
      ctx.beginPath();
      ctx.arc(selected.x, selected.y, stats.range, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.fill();
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Towers
    for (const t of this.towers) {
      this.drawTower(t, t.id === this.selectedTowerId);
    }

    // 7. Enemies
    for (const e of this.enemies) {
      this.drawEnemy(e);
    }

    // 8. Beams, Shells, Rings, Particles, Floating Text
    for (const b of this.beams) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.lineCap = 'round';
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.shells) {
      const t = s.progress;
      const x = s.startX + (s.targetX - s.startX) * t;
      const y = s.startY + (s.targetY - s.startY) * t;
      const arc = Math.sin(t * Math.PI) * 52;
      ctx.save();
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bomb body
      ctx.fillStyle = '#fcd34d';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y - arc, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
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
      ctx.font = '700 13px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(11,16,32,0.85)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Subtle hint overlay on Wave 0 when no towers placed yet
    if (this.wave === 0 && this.towers.length === 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = 'rgba(245, 176, 65, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(WORLD_WIDTH / 2 - 165, WORLD_HEIGHT - 54, 330, 34, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click any dark tile to place a tower · Earn gold via Quiz!', WORLD_WIDTH / 2, WORLD_HEIGHT - 33);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPortal(x: number, y: number) {
    const ctx = this.ctx;
    const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.1;
    ctx.save();
    ctx.translate(x, y);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 26 * pulse);
    grad.addColorStop(0, '#fb7185');
    grad.addColorStop(0.55, 'rgba(244, 63, 94, 0.45)');
    grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff1f2';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('IN', 0, 3.5);
    ctx.restore();
  }

  private drawBastionCore(x: number, y: number) {
    const ctx = this.ctx;
    const pulse = 1 + Math.sin(this.elapsed * 3.5) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 30 * pulse);
    grad.addColorStop(0, 'rgba(252, 211, 77, 0.65)');
    grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.28)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Shield fortress silhouette
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-20, -20, 40, 40, 10);
    ctx.fill();
    ctx.stroke();

    // Inner core diamond
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawTower(t: TowerEntity, isSelected: boolean) {
    const ctx = this.ctx;
    const spec = TOWER_SPECS[t.kind];
    ctx.save();
    ctx.translate(t.x, t.y);

    // Base pad
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(148,163,184,0.35)';
    ctx.lineWidth = isSelected ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(-22, -22, 44, 44, 10);
    ctx.fill();
    ctx.stroke();

    // Turret shape by kind
    ctx.save();
    ctx.rotate(t.angle);
    ctx.fillStyle = spec.color;
    ctx.shadowColor = spec.color;
    ctx.shadowBlur = 10;

    if (t.kind === 'arcane') {
      // Crystal spire + barrel
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-8, -10);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 10);
      ctx.closePath();
      ctx.fill();
    } else if (t.kind === 'frost') {
      // Hex snowflake crystal
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const r = 13;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Heavy mortar barrel
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spec.color;
      ctx.beginPath();
      ctx.roundRect(-6, -7, 22, 14, 5);
      ctx.fill();
    }
    ctx.restore();

    // Level pips
    for (let i = 0; i < t.level; i++) {
      const px = (i - (t.level - 1) / 2) * 10;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(px, 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawEnemy(e: EnemyEntity) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(e.x, e.y);

    // Chilled frost ring
    if (e.slowTimer > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.65, e.radius * 0.9, e.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = e.hitFlash > 0.2 ? '#ffffff' : e.slowTimer > 0 ? '#60a5fa' : e.color;
    ctx.strokeStyle = e.stroke;
    ctx.lineWidth = e.kind === 'boss' ? 3 : 1.8;

    if (e.kind === 'boss') {
      // Crowned octagon boss
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i + this.elapsed * 0.8;
        const r = e.radius;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0b1020';
      ctx.font = '800 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('BOSS', 0, 3.5);
    } else if (e.kind === 'tank') {
      ctx.beginPath();
      ctx.roundRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2, 5);
      ctx.fill();
      ctx.stroke();
    } else if (e.kind === 'runner') {
      ctx.beginPath();
      ctx.moveTo(e.radius, 0);
      ctx.lineTo(-e.radius * 0.9, -e.radius * 0.8);
      ctx.lineTo(-e.radius * 0.5, 0);
      ctx.lineTo(-e.radius * 0.9, e.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // HP bar
    const bw = e.kind === 'boss' ? 46 : 28;
    const bh = e.kind === 'boss' ? 6 : 4;
    const ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(11,16,32,0.85)';
    ctx.fillRect(-bw / 2, -e.radius - 11, bw, bh);
    ctx.fillStyle = ratio > 0.5 ? '#34d399' : ratio > 0.25 ? '#f5b041' : '#fb7185';
    ctx.fillRect(-bw / 2, -e.radius - 11, bw * ratio, bh);

    ctx.restore();
  }
}
