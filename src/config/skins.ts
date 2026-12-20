import type { HeroSkinId } from '../types';

export interface HeroSkinSpec {
  id: HeroSkinId;
  name: string;
  rarity: 'Starter' | 'Rare' | 'Epic' | 'Legendary';
  price: number;
  description: string;
  armorHex: number;
  trimHex: number;
  capeHex: number;
  visorHex: number;
  weaponHex: number;
  skinHex: number;
  headgear: 'plume' | 'hood' | 'wizard' | 'visor' | 'crown' | 'horns';
  hasWings?: boolean;
  rarityBadge: string;
}

export const HERO_SKINS: HeroSkinSpec[] = [
  {
    id: 'knight',
    name: 'Emerald Knight',
    rarity: 'Starter',
    price: 0,
    description: 'Stalwart defender of StudyFort with emerald heraldry and a scarlet plume.',
    armorHex: 0x22a06b,
    trimHex: 0xf5b731,
    capeHex: 0xd9483b,
    visorHex: 0x101820,
    weaponHex: 0xe2e8f0,
    skinHex: 0xf4c89c,
    headgear: 'plume',
    rarityBadge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  {
    id: 'ranger',
    name: 'Sunstone Ranger',
    rarity: 'Rare',
    price: 120,
    description: 'Swift desert pathfinder wearing a sandstone cloak and amber blade.',
    armorHex: 0xd9822b,
    trimHex: 0xffe082,
    capeHex: 0x9c4221,
    visorHex: 0x23170d,
    weaponHex: 0xf59e0b,
    skinHex: 0xe7b483,
    headgear: 'hood',
    rarityBadge: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  },
  {
    id: 'frostmage',
    name: 'Glacier Archmage',
    rarity: 'Rare',
    price: 180,
    description: 'Master of crystalline frost spells wielding a glowing ice sceptre.',
    armorHex: 0x0ea5e9,
    trimHex: 0xe0f2fe,
    capeHex: 0x0369a1,
    visorHex: 0x7dd3fc,
    weaponHex: 0xbae6fd,
    skinHex: 0xf5d0b5,
    headgear: 'wizard',
    rarityBadge: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  },
  {
    id: 'cyber',
    name: 'Cobalt Vanguard',
    rarity: 'Epic',
    price: 260,
    description: 'Tactical exo-suit powered by cyan energy cells and plasma sabre.',
    armorHex: 0x1e293b,
    trimHex: 0x22d3ee,
    capeHex: 0x0f766e,
    visorHex: 0x38bdf8,
    weaponHex: 0x22d3ee,
    skinHex: 0xd8b494,
    headgear: 'visor',
    rarityBadge: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  {
    id: 'paladin',
    name: 'Solar Paladin',
    rarity: 'Epic',
    price: 360,
    description: 'Crowned champion clad in gilded royal plate and sun-forged steel.',
    armorHex: 0xf5b731,
    trimHex: 0xfff8dc,
    capeHex: 0xb91c1c,
    visorHex: 0x1e293b,
    weaponHex: 0xfde047,
    skinHex: 0xf4c89c,
    headgear: 'crown',
    rarityBadge: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  {
    id: 'dragonrider',
    name: 'Crimson Dragonlord',
    rarity: 'Legendary',
    price: 520,
    description: 'Winged apex guardian of the Cambridge skies with draconic horns & ember wings.',
    armorHex: 0xb91c1c,
    trimHex: 0xf59e0b,
    capeHex: 0x450a0a,
    visorHex: 0xfef08a,
    weaponHex: 0xf97316,
    skinHex: 0xe6b58a,
    headgear: 'horns',
    hasWings: true,
    rarityBadge: 'bg-orange-500/25 text-orange-200 border-orange-400/50',
  },
];

export const HERO_SKIN_MAP: Record<HeroSkinId, HeroSkinSpec> = {
  knight: HERO_SKINS[0],
  ranger: HERO_SKINS[1],
  frostmage: HERO_SKINS[2],
  cyber: HERO_SKINS[3],
  paladin: HERO_SKINS[4],
  dragonrider: HERO_SKINS[5],
};
