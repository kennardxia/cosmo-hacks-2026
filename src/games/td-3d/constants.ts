export type TowerKind = 'archer' | 'ice' | 'cannon' | 'lightning';
export type EnemyKind = 'goblin' | 'skeleton' | 'orc' | 'knight' | 'dragon';
export type TargetMode = 'first' | 'strong' | 'close';
export type BiomeId = 'valley' | 'gorge' | 'frostpeak';

export const STARTING_GOLD = 185;
export const STARTING_LIVES = 15;
export const TOTAL_WAVES = 10;

export interface Vec2 {
  x: number;
  z: number;
}

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  fogColor: number;
  groundHex: number;
  cliffHex: number;
  roadHex: number;
  roadEdgeHex: number;
  waterHex: number;
  treeStyle: 'pine' | 'oak' | 'snowpine' | 'cactus';
  path: Vec2[];
  buildPads: Vec2[];
  trees: [number, number, number][]; // x, z, scale
  riverX?: number;
  bridgeZs?: number[];
}

export const TD_BIOMES: BiomeConfig[] = [
  {
    id: 'valley',
    name: 'Emerald Valley',
    subtitle: 'Floating cliff island, waterfall & arched timber bridges',
    skyTop: '#2E8BE0',
    skyMid: '#8AD0FA',
    skyBottom: '#F4FBFF',
    fogColor: 0xbde4fc,
    groundHex: 0x62b846,
    cliffHex: 0x866143,
    roadHex: 0xdcc8a0,
    roadEdgeHex: 0x9c8867,
    waterHex: 0x38bdf8,
    treeStyle: 'pine',
    // Organic curving S-route across BOTH arched timber bridges from Portal (-14.5) to Castle (+13.2)!
    path: [
      { x: -14.2, z: 0.4 },
      { x: -8.6, z: 0.4 },
      { x: -6.8, z: -4.2 },
      { x: 5.4, z: -4.2 },
      { x: 6.4, z: 0.2 },
      { x: -4.8, z: 0.2 },
      { x: -5.4, z: 4.8 },
      { x: 7.4, z: 4.8 },
      { x: 9.2, z: 0.0 },
      { x: 13.0, z: 0.0 },
    ],
    buildPads: [
      { x: -10.8, z: -3.2 },
      { x: -10.4, z: 3.6 },
      { x: -6.8, z: -7.4 },
      { x: -3.2, z: -7.2 },
      { x: -3.4, z: -1.9 },
      { x: -2.8, z: 2.5 },
      { x: -7.4, z: 7.4 },
      { x: -3.0, z: 7.8 },
      { x: 3.2, z: -7.4 },
      { x: 3.4, z: -1.9 },
      { x: 3.4, z: 2.5 },
      { x: 9.8, z: -4.4 },
    ],
    trees: [
      [-14.2, -4.8, 1.05],
      [-12.2, -7.2, 1.15],
      [-13.8, 4.6, 1.0],
      [-11.2, 7.6, 1.15],
      [-8.5, -9.2, 1.1],
      [6.2, -8.8, 1.15],
      [11.6, -7.2, 1.1],
      [13.4, 5.2, 1.05],
      [9.4, 7.6, 1.15],
      [4.2, 8.4, 1.0],
    ],
    riverX: 0,
    bridgeZs: [-4.2, 0.2, 4.8],
  },
  {
    id: 'gorge',
    name: 'Sunstone Gorge',
    subtitle: 'Red canyon floating mesa & sweeping hairpin siege',
    skyTop: '#C96832',
    skyMid: '#F1A65E',
    skyBottom: '#FFF0C9',
    fogColor: 0xf4c794,
    groundHex: 0xd99b52,
    cliffHex: 0x9c4b27,
    roadHex: 0xecd3a2,
    roadEdgeHex: 0xb06b35,
    waterHex: 0x0ea5e9,
    treeStyle: 'cactus',
    path: [
      { x: -14.2, z: 0 },
      { x: -8.6, z: 0 },
      { x: -8.6, z: -5.8 },
      { x: 4.2, z: -5.8 },
      { x: 4.2, z: 0.8 },
      { x: -4.2, z: 0.8 },
      { x: -4.2, z: 6.2 },
      { x: 10.0, z: 6.2 },
      { x: 12.8, z: 2.2 },
    ],
    buildPads: [
      { x: -11.6, z: -3.6 },
      { x: -11.4, z: 3.8 },
      { x: -5.2, z: -2.8 },
      { x: -1.0, z: -2.8 },
      { x: 7.4, z: -3.6 },
      { x: 7.6, z: 1.2 },
      { x: 0, z: 3.5 },
      { x: 4.0, z: 3.6 },
      { x: 8.0, z: 3.6 },
      { x: -7.6, z: 4.0 },
      { x: 0, z: -8.8 },
      { x: 4.8, z: -8.6 },
    ],
    trees: [
      [-13.0, -5.8, 1.15],
      [-12.2, 6.8, 1.1],
      [9.4, -7.2, 1.2],
      [12.8, -4.6, 1.05],
      [13.4, -1.0, 1.0],
      [-1.0, 9.2, 1.05],
      [5.8, 9.0, 1.1],
    ],
  },
  {
    id: 'frostpeak',
    name: 'Frostpeak Citadel',
    subtitle: 'Alpine floating fortress switchbacks & winter gusts',
    skyTop: '#245E91',
    skyMid: '#86C2E8',
    skyBottom: '#EDF7FF',
    fogColor: 0xd4eaf9,
    groundHex: 0xdbeafe,
    cliffHex: 0x64748b,
    roadHex: 0x94a3b8,
    roadEdgeHex: 0x475569,
    waterHex: 0x38bdf8,
    treeStyle: 'snowpine',
    path: [
      { x: -13.6, z: -4.8 },
      { x: 7.8, z: -4.8 },
      { x: 7.8, z: 0.4 },
      { x: -8.2, z: 0.4 },
      { x: -8.2, z: 5.6 },
      { x: 10.6, z: 5.6 },
      { x: 13.0, z: 1.6 },
    ],
    buildPads: [
      { x: -10.2, z: -2.2 },
      { x: -5.4, z: -2.2 },
      { x: -0.6, z: -2.2 },
      { x: 4.2, z: -2.2 },
      { x: 10.8, z: -2.6 },
      { x: -4.6, z: 3.0 },
      { x: 0.2, z: 3.0 },
      { x: 4.8, z: 3.0 },
      { x: 9.2, z: 3.0 },
      { x: -11.4, z: 3.2 },
      { x: -2.0, z: -8.0 },
      { x: 4.2, z: -8.0 },
    ],
    trees: [
      [-13.8, 0.2, 1.1],
      [-12.4, 7.0, 1.15],
      [11.8, -6.8, 1.2],
      [13.8, -1.6, 1.05],
      [-6.8, -8.4, 1.05],
      [9.4, -7.8, 1.0],
      [-2.0, 8.8, 1.1],
    ],
  },
];

export const TD_BIOME_MAP: Record<BiomeId, BiomeConfig> = {
  valley: TD_BIOMES[0],
  gorge: TD_BIOMES[1],
  frostpeak: TD_BIOMES[2],
};

export interface TowerLevelStat {
  damage: number;
  range: number;
  fireRate: number;
  upgradeCost: number;
  splashRadius?: number;
  slowFactor?: number;
  chainCount?: number;
}

export interface TowerSpec {
  kind: TowerKind;
  name: string;
  hotkey: string;
  cost: number;
  accentHex: string;
  accentNum: number;
  role: string;
  levels: [TowerLevelStat, TowerLevelStat, TowerLevelStat];
}

export const TOWER_SPECS: Record<TowerKind, TowerSpec> = {
  archer: {
    kind: 'archer',
    name: 'Archer Keep',
    hotkey: '1',
    cost: 55,
    accentHex: '#22C55E',
    accentNum: 0x22c55e,
    role: 'Fast arrows · High range',
    levels: [
      { damage: 22, range: 6.2, fireRate: 1.5, upgradeCost: 60 },
      { damage: 36, range: 7.2, fireRate: 1.85, upgradeCost: 95 },
      { damage: 56, range: 8.2, fireRate: 2.25, upgradeCost: 0 },
    ],
  },
  ice: {
    kind: 'ice',
    name: 'Frost Obelisk',
    hotkey: '2',
    cost: 75,
    accentHex: '#38BDF8',
    accentNum: 0x38bdf8,
    role: 'Chills & slows packs',
    levels: [
      { damage: 15, range: 5.5, fireRate: 1.15, slowFactor: 0.56, upgradeCost: 70 },
      { damage: 25, range: 6.3, fireRate: 1.35, slowFactor: 0.45, upgradeCost: 110 },
      { damage: 40, range: 7.2, fireRate: 1.6, slowFactor: 0.36, upgradeCost: 0 },
    ],
  },
  cannon: {
    kind: 'cannon',
    name: 'Cannon Bastion',
    hotkey: '3',
    cost: 100,
    accentHex: '#EF5B3B',
    accentNum: 0xef5b3b,
    role: 'Arcing AoE splash bombs',
    levels: [
      { damage: 42, range: 5.4, fireRate: 0.72, splashRadius: 2.3, upgradeCost: 85 },
      { damage: 68, range: 6.1, fireRate: 0.85, splashRadius: 2.8, upgradeCost: 130 },
      { damage: 108, range: 6.8, fireRate: 1.0, splashRadius: 3.3, upgradeCost: 0 },
    ],
  },
  lightning: {
    kind: 'lightning',
    name: 'Storm Spire',
    hotkey: '4',
    cost: 125,
    accentHex: '#F5B731',
    accentNum: 0xf5b731,
    role: 'Chain lightning ×3 foes',
    levels: [
      { damage: 34, range: 5.8, fireRate: 0.95, chainCount: 2, upgradeCost: 105 },
      { damage: 54, range: 6.5, fireRate: 1.15, chainCount: 3, upgradeCost: 155 },
      { damage: 85, range: 7.4, fireRate: 1.38, chainCount: 4, upgradeCost: 0 },
    ],
  },
};

export interface EnemyBaseStat {
  kind: EnemyKind;
  name: string;
  hp: number;
  speed: number;
  reward: number;
  livesCost: number;
}

export const ENEMY_STATS: Record<EnemyKind, EnemyBaseStat> = {
  goblin: { kind: 'goblin', name: 'Goblin Scout', hp: 58, speed: 3.3, reward: 12, livesCost: 1 },
  skeleton: { kind: 'skeleton', name: 'Skeleton Runner', hp: 46, speed: 4.4, reward: 14, livesCost: 1 },
  orc: { kind: 'orc', name: 'Orc Brute', hp: 145, speed: 2.3, reward: 22, livesCost: 1 },
  knight: { kind: 'knight', name: 'Iron Knight', hp: 225, speed: 2.5, reward: 28, livesCost: 2 },
  dragon: { kind: 'dragon', name: 'Dragon Warlord', hp: 620, speed: 1.85, reward: 85, livesCost: 4 },
};

export interface WaveDef {
  wave: number;
  label: string;
  isBossWave: boolean;
  spawns: { kind: EnemyKind; count: number; interval: number }[];
}

export const WAVE_DEFS: WaveDef[] = [
  { wave: 1, label: 'Goblin Outriders', isBossWave: false, spawns: [{ kind: 'goblin', count: 7, interval: 0.9 }] },
  { wave: 2, label: 'Bone Dashers', isBossWave: false, spawns: [{ kind: 'goblin', count: 5, interval: 0.8 }, { kind: 'skeleton', count: 5, interval: 0.7 }] },
  { wave: 3, label: 'First Dragon Siege', isBossWave: true, spawns: [{ kind: 'goblin', count: 6, interval: 0.75 }, { kind: 'dragon', count: 1, interval: 1.2 }] },
  { wave: 4, label: 'Orc Vanguard', isBossWave: false, spawns: [{ kind: 'orc', count: 5, interval: 1.15 }, { kind: 'skeleton', count: 6, interval: 0.65 }] },
  { wave: 5, label: 'Iron Phalanx', isBossWave: false, spawns: [{ kind: 'knight', count: 4, interval: 1.2 }, { kind: 'goblin', count: 8, interval: 0.6 }] },
  { wave: 6, label: 'Crimson Drake Assault', isBossWave: true, spawns: [{ kind: 'orc', count: 5, interval: 0.95 }, { kind: 'dragon', count: 1, interval: 1.2 }, { kind: 'skeleton', count: 6, interval: 0.55 }] },
  { wave: 7, label: 'Armoured Stampede', isBossWave: false, spawns: [{ kind: 'knight', count: 6, interval: 1.0 }, { kind: 'orc', count: 5, interval: 0.85 }] },
  { wave: 8, label: 'Relentless Swarm', isBossWave: false, spawns: [{ kind: 'skeleton', count: 14, interval: 0.45 }, { kind: 'knight', count: 5, interval: 0.9 }] },
  { wave: 9, label: 'Twin Dragon Raid', isBossWave: true, spawns: [{ kind: 'knight', count: 6, interval: 0.85 }, { kind: 'dragon', count: 2, interval: 2.2 }] },
  { wave: 10, label: 'Grand Dragon Armada', isBossWave: true, spawns: [{ kind: 'orc', count: 6, interval: 0.7 }, { kind: 'knight', count: 6, interval: 0.8 }, { kind: 'dragon', count: 3, interval: 2.0 }] },
];
