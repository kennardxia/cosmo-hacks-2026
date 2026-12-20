export type TowerKind = 'archer' | 'ice' | 'cannon' | 'lightning';
export type EnemyKind = 'goblin' | 'skeleton' | 'orc' | 'knight' | 'boss';
export type TargetMode = 'first' | 'strong' | 'close';
export type MapId = 'meadow' | 'canyon' | 'frost';

export const WORLD_WIDTH = 840;
export const WORLD_HEIGHT = 480;

export const STARTING_GOLD = 180;
export const STARTING_LIVES = 15;
export const TOTAL_WAVES = 10;

export interface Point {
  x: number;
  y: number;
}

export interface PropItem {
  kind: 'tree' | 'pine' | 'rock' | 'bush' | 'flower' | 'cactus';
  x: number;
  y: number;
  scale: number;
  tint?: string;
}

export interface RiverSegment {
  points: Point[];
  width: number;
  bridgePos: Point;
  bridgeAngle: number;
}

export interface TdMapConfig {
  id: MapId;
  name: string;
  subtitle: string;
  difficultyLabel: string;
  grassBase: string;
  grassPatch: string;
  roadOuter: string;
  roadInner: string;
  roadPebble: string;
  waterColor: string;
  waterHighlight: string;
  path: Point[];
  buildPads: Point[];
  props: PropItem[];
  river?: RiverSegment;
}

export const TD_MAPS: TdMapConfig[] = [
  {
    id: 'meadow',
    name: 'Emerald Meadow',
    subtitle: 'Sunlit hills, wooden river bridge & classic bends',
    difficultyLabel: 'Standard',
    grassBase: '#78B143',
    grassPatch: '#699F38',
    roadOuter: '#9E7D4B',
    roadInner: '#DFC58B',
    roadPebble: '#C3A46B',
    waterColor: '#3B97D3',
    waterHighlight: '#7EC8F2',
    path: [
      { x: 46, y: 112 },
      { x: 215, y: 112 },
      { x: 215, y: 366 },
      { x: 420, y: 366 },
      { x: 420, y: 112 },
      { x: 625, y: 112 },
      { x: 625, y: 366 },
      { x: 786, y: 366 },
    ],
    buildPads: [
      { x: 136, y: 186 },
      { x: 136, y: 292 },
      { x: 298, y: 186 },
      { x: 298, y: 292 },
      { x: 344, y: 116 },
      { x: 498, y: 186 },
      { x: 498, y: 292 },
      { x: 544, y: 366 },
      { x: 702, y: 186 },
      { x: 702, y: 288 },
      { x: 298, y: 428 },
      { x: 520, y: 52 },
    ],
    river: {
      points: [
        { x: 356, y: -10 },
        { x: 368, y: 155 },
        { x: 350, y: 315 },
        { x: 362, y: 490 },
      ],
      width: 44,
      bridgePos: { x: 355, y: 366 },
      bridgeAngle: 0,
    },
    props: [
      { kind: 'tree', x: 58, y: 245, scale: 1.05 },
      { kind: 'tree', x: 72, y: 418, scale: 1.1 },
      { kind: 'pine', x: 152, y: 432, scale: 0.95 },
      { kind: 'tree', x: 266, y: 46, scale: 0.9 },
      { kind: 'pine', x: 454, y: 46, scale: 0.9 },
      { kind: 'tree', x: 766, y: 86, scale: 1.1 },
      { kind: 'pine', x: 794, y: 184, scale: 0.95 },
      { kind: 'tree', x: 696, y: 442, scale: 0.95 },
      { kind: 'rock', x: 86, y: 332, scale: 1 },
      { kind: 'rock', x: 562, y: 244, scale: 0.85 },
      { kind: 'rock', x: 760, y: 274, scale: 0.9 },
      { kind: 'bush', x: 192, y: 52, scale: 1 },
      { kind: 'bush', x: 458, y: 432, scale: 1 },
      { kind: 'flower', x: 112, y: 236, scale: 1, tint: '#FDE047' },
      { kind: 'flower', x: 262, y: 242, scale: 1, tint: '#FB7185' },
      { kind: 'flower', x: 558, y: 162, scale: 1, tint: '#FDE047' },
      { kind: 'flower', x: 670, y: 116, scale: 1, tint: '#FFFFFF' },
    ],
  },
  {
    id: 'canyon',
    name: 'Sunstone Canyon',
    subtitle: 'Red-rock desert switchbacks & high-ground ledges',
    difficultyLabel: 'Tactical',
    grassBase: '#D99B52',
    grassPatch: '#CA8B42',
    roadOuter: '#7E4A2E',
    roadInner: '#B9784E',
    roadPebble: '#9B5F3C',
    waterColor: '#2B939D',
    waterHighlight: '#79D1D7',
    path: [
      { x: 46, y: 240 },
      { x: 185, y: 240 },
      { x: 185, y: 92 },
      { x: 440, y: 92 },
      { x: 440, y: 386 },
      { x: 275, y: 386 },
      { x: 275, y: 240 },
      { x: 610, y: 240 },
      { x: 610, y: 112 },
      { x: 786, y: 112 },
    ],
    buildPads: [
      { x: 112, y: 164 },
      { x: 112, y: 318 },
      { x: 262, y: 164 },
      { x: 356, y: 164 },
      { x: 356, y: 314 },
      { x: 524, y: 164 },
      { x: 524, y: 314 },
      { x: 688, y: 186 },
      { x: 688, y: 304 },
      { x: 196, y: 386 },
      { x: 524, y: 416 },
      { x: 530, y: 54 },
    ],
    props: [
      { kind: 'rock', x: 74, y: 74, scale: 1.2 },
      { kind: 'rock', x: 762, y: 244, scale: 1.25 },
      { kind: 'rock', x: 726, y: 414, scale: 1.15 },
      { kind: 'rock', x: 96, y: 424, scale: 1.05 },
      { kind: 'cactus', x: 158, y: 432, scale: 1 },
      { kind: 'cactus', x: 358, y: 444, scale: 0.95 },
      { kind: 'cactus', x: 612, y: 368, scale: 1.05 },
      { kind: 'cactus', x: 780, y: 344, scale: 0.95 },
      { kind: 'cactus', x: 676, y: 54, scale: 0.9 },
      { kind: 'bush', x: 280, y: 44, scale: 0.95 },
      { kind: 'bush', x: 438, y: 444, scale: 0.95 },
    ],
  },
  {
    id: 'frost',
    name: 'Frostbridge Keep',
    subtitle: 'Alpine snowfields & rapid twin-lane approach',
    difficultyLabel: 'Challenge',
    grassBase: '#DCEAF0',
    grassPatch: '#CADCE6',
    roadOuter: '#6D7F91',
    roadInner: '#9FB1C2',
    roadPebble: '#8396A8',
    waterColor: '#5BA4CF',
    waterHighlight: '#B4E1FA',
    path: [
      { x: 46, y: 384 },
      { x: 210, y: 384 },
      { x: 210, y: 108 },
      { x: 410, y: 108 },
      { x: 410, y: 266 },
      { x: 590, y: 266 },
      { x: 590, y: 108 },
      { x: 786, y: 108 },
    ],
    buildPads: [
      { x: 126, y: 306 },
      { x: 126, y: 186 },
      { x: 294, y: 186 },
      { x: 294, y: 306 },
      { x: 344, y: 386 },
      { x: 496, y: 186 },
      { x: 496, y: 346 },
      { x: 676, y: 186 },
      { x: 676, y: 294 },
      { x: 500, y: 56 },
      { x: 294, y: 56 },
      { x: 676, y: 396 },
    ],
    river: {
      points: [
        { x: 495, y: 490 },
        { x: 500, y: 360 },
        { x: 505, y: 215 },
        { x: 492, y: -10 },
      ],
      width: 42,
      bridgePos: { x: 503, y: 266 },
      bridgeAngle: 0,
    },
    props: [
      { kind: 'pine', x: 74, y: 92, scale: 1.1 },
      { kind: 'pine', x: 128, y: 66, scale: 0.95 },
      { kind: 'pine', x: 66, y: 236, scale: 1.0 },
      { kind: 'pine', x: 214, y: 444, scale: 0.9 },
      { kind: 'pine', x: 412, y: 440, scale: 0.95 },
      { kind: 'pine', x: 766, y: 236, scale: 1.05 },
      { kind: 'pine', x: 778, y: 374, scale: 1.15 },
      { kind: 'rock', x: 356, y: 260, scale: 0.95 },
      { kind: 'rock', x: 598, y: 404, scale: 1.0 },
    ],
  },
];

export const TD_MAP_BY_ID: Record<MapId, TdMapConfig> = {
  meadow: TD_MAPS[0],
  canyon: TD_MAPS[1],
  frost: TD_MAPS[2],
};

export interface TowerLevelStats {
  range: number;
  damage: number;
  fireRate: number;
  splashRadius: number;
  slowFactor: number;
  slowDuration: number;
  chainCount: number;
  upgradeCost: number;
}

export interface TowerSpec {
  kind: TowerKind;
  name: string;
  role: string;
  cost: number;
  color: string;
  darkColor: string;
  shortcut: '1' | '2' | '3' | '4';
  levels: [TowerLevelStats, TowerLevelStats, TowerLevelStats];
}

export const TOWER_SPECS: Record<TowerKind, TowerSpec> = {
  archer: {
    kind: 'archer',
    name: 'Archer Tower',
    role: 'Fast arrows · High DPS',
    cost: 60,
    color: '#2E8B57',
    darkColor: '#1B5E38',
    shortcut: '1',
    levels: [
      { range: 175, damage: 22, fireRate: 1.45, splashRadius: 0, slowFactor: 0, slowDuration: 0, chainCount: 1, upgradeCost: 55 },
      { range: 200, damage: 38, fireRate: 1.75, splashRadius: 0, slowFactor: 0, slowDuration: 0, chainCount: 1, upgradeCost: 85 },
      { range: 228, damage: 62, fireRate: 2.05, splashRadius: 0, slowFactor: 0, slowDuration: 0, chainCount: 1, upgradeCost: 0 },
    ],
  },
  ice: {
    kind: 'ice',
    name: 'Ice Obelisk',
    role: 'Chills & slows waves',
    cost: 75,
    color: '#0284C7',
    darkColor: '#075985',
    shortcut: '2',
    levels: [
      { range: 145, damage: 11, fireRate: 1.05, splashRadius: 0, slowFactor: 0.42, slowDuration: 2.3, chainCount: 2, upgradeCost: 65 },
      { range: 165, damage: 19, fireRate: 1.2, splashRadius: 0, slowFactor: 0.52, slowDuration: 2.7, chainCount: 3, upgradeCost: 95 },
      { range: 185, damage: 30, fireRate: 1.4, splashRadius: 0, slowFactor: 0.62, slowDuration: 3.1, chainCount: 4, upgradeCost: 0 },
    ],
  },
  cannon: {
    kind: 'cannon',
    name: 'Cannon Keep',
    role: 'Explosive area blast',
    cost: 95,
    color: '#C84B31',
    darkColor: '#8E2F1C',
    shortcut: '3',
    levels: [
      { range: 165, damage: 34, fireRate: 0.68, splashRadius: 60, slowFactor: 0, slowDuration: 0, chainCount: 1, upgradeCost: 80 },
      { range: 188, damage: 58, fireRate: 0.8, splashRadius: 74, slowFactor: 0, slowDuration: 0, chainCount: 1, upgradeCost: 115 },
      { range: 212, damage: 90, fireRate: 0.94, splashRadius: 88, slowFactor: 0, slowDuration: 0, chainCount: 1, upgradeCost: 0 },
    ],
  },
  lightning: {
    kind: 'lightning',
    name: 'Storm Spire',
    role: 'Chain lightning arcs',
    cost: 115,
    color: '#D98A1C',
    darkColor: '#9A5F0C',
    shortcut: '4',
    levels: [
      { range: 160, damage: 24, fireRate: 0.95, splashRadius: 0, slowFactor: 0, slowDuration: 0, chainCount: 3, upgradeCost: 95 },
      { range: 182, damage: 40, fireRate: 1.12, splashRadius: 0, slowFactor: 0, slowDuration: 0, chainCount: 4, upgradeCost: 135 },
      { range: 206, damage: 64, fireRate: 1.32, splashRadius: 0, slowFactor: 0, slowDuration: 0, chainCount: 5, upgradeCost: 0 },
    ],
  },
};

export const TOWER_LIST: TowerSpec[] = [
  TOWER_SPECS.archer,
  TOWER_SPECS.ice,
  TOWER_SPECS.cannon,
  TOWER_SPECS.lightning,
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
    label: 'Goblin Scouts',
    isBossWave: false,
    spawns: [{ kind: 'goblin', count: 7, interval: 0.95, hpScale: 1.0 }],
    clearBonus: 35,
  },
  {
    wave: 2,
    label: 'Bone Raiders',
    isBossWave: false,
    spawns: [
      { kind: 'goblin', count: 5, interval: 0.85, hpScale: 1.12 },
      { kind: 'skeleton', count: 5, interval: 0.62, hpScale: 1.0 },
    ],
    clearBonus: 40,
  },
  {
    wave: 3,
    label: 'Warlord Vanguard',
    isBossWave: true,
    spawns: [
      { kind: 'goblin', count: 5, interval: 0.8, hpScale: 1.2 },
      { kind: 'boss', count: 1, interval: 1.2, hpScale: 1.0 },
    ],
    clearBonus: 60,
  },
  {
    wave: 4,
    label: 'Orc Warband',
    isBossWave: false,
    spawns: [
      { kind: 'orc', count: 4, interval: 1.25, hpScale: 1.0 },
      { kind: 'skeleton', count: 6, interval: 0.55, hpScale: 1.15 },
    ],
    clearBonus: 50,
  },
  {
    wave: 5,
    label: 'Iron Phalanx',
    isBossWave: false,
    spawns: [
      { kind: 'knight', count: 3, interval: 1.35, hpScale: 1.0 },
      { kind: 'goblin', count: 8, interval: 0.58, hpScale: 1.35 },
    ],
    clearBonus: 55,
  },
  {
    wave: 6,
    label: 'Drake General',
    isBossWave: true,
    spawns: [
      { kind: 'orc', count: 4, interval: 1.1, hpScale: 1.2 },
      { kind: 'boss', count: 1, interval: 1.4, hpScale: 1.55 },
      { kind: 'skeleton', count: 6, interval: 0.5, hpScale: 1.35 },
    ],
    clearBonus: 75,
  },
  {
    wave: 7,
    label: 'Armoured March',
    isBossWave: false,
    spawns: [
      { kind: 'knight', count: 6, interval: 1.05, hpScale: 1.25 },
      { kind: 'orc', count: 5, interval: 0.95, hpScale: 1.35 },
    ],
    clearBonus: 70,
  },
  {
    wave: 8,
    label: 'Relentless Stampede',
    isBossWave: false,
    spawns: [
      { kind: 'skeleton', count: 14, interval: 0.38, hpScale: 1.55 },
      { kind: 'knight', count: 4, interval: 0.95, hpScale: 1.4 },
    ],
    clearBonus: 80,
  },
  {
    wave: 9,
    label: 'Twin Dragonlords',
    isBossWave: true,
    spawns: [
      { kind: 'boss', count: 1, interval: 1.3, hpScale: 1.95 },
      { kind: 'orc', count: 6, interval: 0.8, hpScale: 1.5 },
      { kind: 'boss', count: 1, interval: 1.4, hpScale: 2.1 },
    ],
    clearBonus: 95,
  },
  {
    wave: 10,
    label: 'Final Royal Siege',
    isBossWave: true,
    spawns: [
      { kind: 'knight', count: 6, interval: 0.85, hpScale: 1.65 },
      { kind: 'boss', count: 1, interval: 1.4, hpScale: 2.7 },
      { kind: 'skeleton', count: 10, interval: 0.38, hpScale: 1.85 },
      { kind: 'boss', count: 1, interval: 1.3, hpScale: 2.95 },
    ],
    clearBonus: 140,
  },
];

export const ENEMY_BASE_STATS: Record<
  EnemyKind,
  { hp: number; speed: number; reward: number; radius: number; lifeCost: number; name: string }
> = {
  goblin: { hp: 55, speed: 68, reward: 10, radius: 13, lifeCost: 1, name: 'Goblin' },
  skeleton: { hp: 40, speed: 105, reward: 11, radius: 11, lifeCost: 1, name: 'Skeleton' },
  orc: { hp: 145, speed: 50, reward: 16, radius: 16, lifeCost: 2, name: 'Orc Brute' },
  knight: { hp: 215, speed: 40, reward: 22, radius: 17, lifeCost: 2, name: 'Iron Knight' },
  boss: { hp: 520, speed: 34, reward: 75, radius: 24, lifeCost: 4, name: 'Dragon Warlord' },
};
