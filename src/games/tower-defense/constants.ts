export type TowerKind = 'arcane' | 'frost' | 'mortar';
export type EnemyKind = 'grunt' | 'runner' | 'tank' | 'boss';

export const GRID_COLS = 12;
export const GRID_ROWS = 7;
export const TILE_SIZE = 64;
export const WORLD_WIDTH = GRID_COLS * TILE_SIZE; // 768
export const WORLD_HEIGHT = GRID_ROWS * TILE_SIZE; // 448

export const STARTING_GOLD = 160;
export const STARTING_LIVES = 15;
export const TOTAL_WAVES = 10;

// Ordered waypoints in grid coordinates (col, row)
export const PATH_WAYPOINTS: Array<[number, number]> = [
  [0, 1],
  [3, 1],
  [3, 5],
  [6, 5],
  [6, 1],
  [9, 1],
  [9, 5],
  [11, 5],
];

export function buildPathTileSet(): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < PATH_WAYPOINTS.length - 1; i++) {
    const [x1, y1] = PATH_WAYPOINTS[i];
    const [x2, y2] = PATH_WAYPOINTS[i + 1];
    const dx = Math.sign(x2 - x1);
    const dy = Math.sign(y2 - y1);
    let cx = x1;
    let cy = y1;
    while (true) {
      set.add(`${cx},${cy}`);
      if (cx === x2 && cy === y2) break;
      cx += dx;
      cy += dy;
    }
  }
  return set;
}

export const PATH_TILE_SET = buildPathTileSet();

export const WORLD_PATH = PATH_WAYPOINTS.map(([c, r]) => ({
  x: c * TILE_SIZE + TILE_SIZE / 2,
  y: r * TILE_SIZE + TILE_SIZE / 2,
}));

export interface TowerLevelStats {
  range: number;
  damage: number;
  fireRate: number; // shots per second
  splashRadius: number;
  slowFactor: number; // 0 = no slow, 0.45 = 45% speed reduction
  slowDuration: number;
  multiTargets: number;
  upgradeCost: number; // cost to upgrade FROM this level to next (0 for max)
}

export interface TowerSpec {
  kind: TowerKind;
  name: string;
  role: string;
  cost: number;
  color: string;
  glow: string;
  shortcut: '1' | '2' | '3';
  levels: [TowerLevelStats, TowerLevelStats, TowerLevelStats];
}

export const TOWER_SPECS: Record<TowerKind, TowerSpec> = {
  arcane: {
    kind: 'arcane',
    name: 'Arcane Pulse',
    role: 'Long-range sniper',
    cost: 60,
    color: '#a78bfa',
    glow: 'rgba(167, 139, 250, 0.4)',
    shortcut: '1',
    levels: [
      { range: 175, damage: 24, fireRate: 1.05, splashRadius: 0, slowFactor: 0, slowDuration: 0, multiTargets: 1, upgradeCost: 55 },
      { range: 205, damage: 42, fireRate: 1.25, splashRadius: 0, slowFactor: 0, slowDuration: 0, multiTargets: 1, upgradeCost: 90 },
      { range: 235, damage: 68, fireRate: 1.5, splashRadius: 0, slowFactor: 0, slowDuration: 0, multiTargets: 1, upgradeCost: 0 },
    ],
  },
  frost: {
    kind: 'frost',
    name: 'Frost Spire',
    role: 'Multi-slow control',
    cost: 75,
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.4)',
    shortcut: '2',
    levels: [
      { range: 138, damage: 11, fireRate: 1.0, splashRadius: 0, slowFactor: 0.42, slowDuration: 2.2, multiTargets: 2, upgradeCost: 65 },
      { range: 158, damage: 19, fireRate: 1.15, splashRadius: 0, slowFactor: 0.52, slowDuration: 2.6, multiTargets: 3, upgradeCost: 100 },
      { range: 178, damage: 30, fireRate: 1.35, splashRadius: 0, slowFactor: 0.62, slowDuration: 3.0, multiTargets: 4, upgradeCost: 0 },
    ],
  },
  mortar: {
    kind: 'mortar',
    name: 'Mortar Forge',
    role: 'Area splash blasts',
    cost: 95,
    color: '#f5b041',
    glow: 'rgba(245, 176, 65, 0.4)',
    shortcut: '3',
    levels: [
      { range: 162, damage: 30, fireRate: 0.65, splashRadius: 58, slowFactor: 0, slowDuration: 0, multiTargets: 1, upgradeCost: 80 },
      { range: 185, damage: 52, fireRate: 0.78, splashRadius: 72, slowFactor: 0, slowDuration: 0, multiTargets: 1, upgradeCost: 120 },
      { range: 210, damage: 82, fireRate: 0.92, splashRadius: 88, slowFactor: 0, slowDuration: 0, multiTargets: 1, upgradeCost: 0 },
    ],
  },
};

export const TOWER_LIST: TowerSpec[] = [
  TOWER_SPECS.arcane,
  TOWER_SPECS.frost,
  TOWER_SPECS.mortar,
];

export interface WaveDefinition {
  wave: number;
  label: string;
  isBossWave: boolean;
  spawns: Array<{ kind: EnemyKind; count: number; interval: number; hpScale: number }>;
  clearBonus: number;
}

export const WAVE_DEFS: WaveDefinition[] = [
  {
    wave: 1,
    label: 'Warmup Patrol',
    isBossWave: false,
    spawns: [{ kind: 'grunt', count: 6, interval: 1.05, hpScale: 1.0 }],
    clearBonus: 30,
  },
  {
    wave: 2,
    label: 'Swift Raiders',
    isBossWave: false,
    spawns: [
      { kind: 'grunt', count: 5, interval: 0.9, hpScale: 1.15 },
      { kind: 'runner', count: 4, interval: 0.65, hpScale: 1.0 },
    ],
    clearBonus: 35,
  },
  {
    wave: 3,
    label: 'Weak-Spot Warden',
    isBossWave: true,
    spawns: [
      { kind: 'grunt', count: 5, interval: 0.85, hpScale: 1.25 },
      { kind: 'boss', count: 1, interval: 1.2, hpScale: 1.0 },
    ],
    clearBonus: 50,
  },
  {
    wave: 4,
    label: 'Iron Phalanx',
    isBossWave: false,
    spawns: [
      { kind: 'tank', count: 3, interval: 1.35, hpScale: 1.0 },
      { kind: 'runner', count: 6, interval: 0.58, hpScale: 1.15 },
    ],
    clearBonus: 45,
  },
  {
    wave: 5,
    label: 'Blitz Swarm',
    isBossWave: false,
    spawns: [
      { kind: 'runner', count: 9, interval: 0.48, hpScale: 1.25 },
      { kind: 'grunt', count: 6, interval: 0.72, hpScale: 1.4 },
    ],
    clearBonus: 50,
  },
  {
    wave: 6,
    label: 'Mutated Sentinel',
    isBossWave: true,
    spawns: [
      { kind: 'tank', count: 3, interval: 1.2, hpScale: 1.25 },
      { kind: 'boss', count: 1, interval: 1.5, hpScale: 1.55 },
      { kind: 'runner', count: 5, interval: 0.52, hpScale: 1.35 },
    ],
    clearBonus: 65,
  },
  {
    wave: 7,
    label: 'Steel Vanguard',
    isBossWave: false,
    spawns: [
      { kind: 'tank', count: 6, interval: 1.1, hpScale: 1.4 },
      { kind: 'grunt', count: 8, interval: 0.6, hpScale: 1.7 },
    ],
    clearBonus: 60,
  },
  {
    wave: 8,
    label: 'Tempest Rush',
    isBossWave: false,
    spawns: [
      { kind: 'runner', count: 12, interval: 0.42, hpScale: 1.65 },
      { kind: 'tank', count: 4, interval: 1.0, hpScale: 1.55 },
    ],
    clearBonus: 70,
  },
  {
    wave: 9,
    label: 'Twin Dreadlords',
    isBossWave: true,
    spawns: [
      { kind: 'boss', count: 1, interval: 1.2, hpScale: 1.95 },
      { kind: 'runner', count: 8, interval: 0.46, hpScale: 1.75 },
      { kind: 'boss', count: 1, interval: 1.4, hpScale: 2.1 },
    ],
    clearBonus: 85,
  },
  {
    wave: 10,
    label: 'Final Exam Citadel',
    isBossWave: true,
    spawns: [
      { kind: 'tank', count: 5, interval: 0.9, hpScale: 1.85 },
      { kind: 'boss', count: 1, interval: 1.4, hpScale: 2.8 },
      { kind: 'runner', count: 8, interval: 0.42, hpScale: 1.9 },
      { kind: 'boss', count: 1, interval: 1.2, hpScale: 3.0 },
    ],
    clearBonus: 120,
  },
];

export const ENEMY_BASE_STATS: Record<
  EnemyKind,
  { hp: number; speed: number; reward: number; radius: number; lifeCost: number; color: string; stroke: string }
> = {
  grunt: { hp: 58, speed: 62, reward: 10, radius: 13, lifeCost: 1, color: '#fb7185', stroke: '#ffe4e6' },
  runner: { hp: 38, speed: 102, reward: 11, radius: 10, lifeCost: 1, color: '#f97316', stroke: '#ffedd5' },
  tank: { hp: 165, speed: 42, reward: 18, radius: 17, lifeCost: 2, color: '#94a3b8', stroke: '#e2e8f0' },
  boss: { hp: 460, speed: 34, reward: 65, radius: 22, lifeCost: 4, color: '#eab308', stroke: '#fef08a' },
};
