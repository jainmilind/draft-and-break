export type GamePhase =
  | 'title'
  | 'prep'
  | 'combat'
  | 'wave_clear'
  | 'draft'
  | 'boss_choice'
  | 'gameover'
  | 'paused';

export type HeatPhaseId = 'cold_boot' | 'overload' | 'critical_mass' | 'fracture';

export type CardRarity = 'common' | 'rare' | 'mythic' | 'cursed';

export type CardCategory = 'weapon' | 'survival' | 'cursed';

export type CardId =
  | 'rapid_cycling'
  | 'heavy_caliber'
  | 'leech_rounds'
  | 'vault_roulette'
  | 'low_g_thrusters'
  | 'kinetic_shield'
  | 'overdrive_sprint'
  | 'phase_salvage'
  | 'glass_cannon'
  | 'double_trouble'
  | 'zero_brake'
  | 'titan_bounty'
  | 'chain_arc'
  | 'volatile_kills'
  | 'ricochet'
  | 'orbital_drone'
  | 'split_shot'
  | 'dash_nova'
  | 'singularity'
  | 'blood_pact';

export type SynergyId = 'emp_detonation' | 'pinball_protocol' | 'storm_blades';

export interface SynergyDef {
  id: SynergyId;
  title: string;
  desc: string;
  requires: [CardId, CardId];
  colorHex: string;
}

export const SYNERGIES: SynergyDef[] = [
  {
    id: 'emp_detonation',
    title: 'EMP DETONATION',
    desc: 'EXPLOSIONS ARC LIGHTNING',
    requires: ['chain_arc', 'volatile_kills'],
    colorHex: '#00E5FF',
  },
  {
    id: 'pinball_protocol',
    title: 'PINBALL PROTOCOL',
    desc: 'BOUNCES SPLIT BOLTS',
    requires: ['ricochet', 'split_shot'],
    colorHex: '#FFB020',
  },
  {
    id: 'storm_blades',
    title: 'STORM BLADES',
    desc: 'DASH SUPERCHARGES SAWS',
    requires: ['orbital_drone', 'dash_nova'],
    colorHex: '#B54CFF',
  },
];

export interface StatTag {
  label: string;
  tone: 'pos' | 'neg' | 'special';
}

export interface CardDef {
  id: CardId;
  title: string;
  rarity: CardRarity;
  category: CardCategory;
  tags: StatTag[];
  icon: CardId;
  weight: number;
  maxStacks?: number;
}

export interface WeaponDef {
  tier: number;
  name: string;
  colorHex: string;
  colorNum: number;
  damage: number;
  fireRate: number; // shots per second
  projectileSpeed: number;
  pellets: number;
  spreadRad: number;
  bulletRadius: number;
  pierce: number;
  bounces?: number;
  splashRadius?: number;
  knockback: number;
  muzzleKick: number;
  soundPitch: number;
}

export interface HeatPhaseConfig {
  id: HeatPhaseId;
  label: string;
  subtitle: string;
  accentHex: string;
  accentNum: number;
  washHex: string;
  washNum: number;
  washAlpha: number;
  ambientLightHex: string;
  ambientLightNum: number;
  veinColorNum: number;
  veinAlpha: number;
  chevronColorNum: number;
  chevronPulseSpeed: number;
  ventActive: boolean;
  fogEdgeAlpha: number;
  spotlightAlpha: number;
}

export type UpgradeKey =
  | 'aegisPlating'
  | 'rerollCapacitor'
  | 'armorySeed'
  | 'mythicTuning'
  | 'shardSiphon';

export type AimPriority = 'closest' | 'lowest_hp' | 'strongest';

export interface AimSettings {
  priority: AimPriority;
  range: number; // 260..900 px
  smoothing: number; // 0.2 (smooth) .. 1.0 (instant snap)
  leadTargets: boolean;
  showReticle: boolean;
}

export const DEFAULT_AIM_SETTINGS: AimSettings = {
  priority: 'closest',
  range: 720,
  smoothing: 0.78,
  leadTargets: true,
  showReticle: true,
};

export interface PlayerProfile {
  version: number;
  coreShards: number;
  highestWave: number;
  maxUnlockedWave: number; // 1..11
  fastestWave10Sec: number | null;
  totalRuns: number;
  totalKills: number;
  wave10Clears: number;
  upgrades: Record<UpgradeKey, number>;
  bestAuraTier: number; // 0 none, 1 cyan (W10), 2 amber (W13), 3 violet (W16)
  muted: boolean;
  autoFire: boolean;
  aimSettings: AimSettings;
}

export interface UpgradeDef {
  key: UpgradeKey;
  title: string;
  tag: string;
  maxLevel: number;
  costs: number[];
  accentHex: string;
}

export interface RunSummary {
  waveReached: number;
  kills: number;
  shardsEarned: number;
  shardsBanked: number;
  durationSec: number;
  newHighWave: boolean;
  newBestTime: boolean;
  auraUnlocked: number;
  canRevive: boolean;
  isVictoryAscend: boolean;
  activeCards: Array<{ card: CardDef; stacks: number }>;
}

export interface RunMetrics {
  damagePerPellet: number;
  pellets: number;
  fireRate: number;
  dps: number;
  moveSpeed: number;
  dashCooldown: number;
  shardMult: number;
  pierce: number;
  kills: number;
  damageMult: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  wave: number;
  waveTarget: number;
  isEndless: boolean;
  heatPhase: HeatPhaseConfig;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  dashCharge: number; // 0..1
  ultCharge: number; // 0..1
  ultActive: boolean;
  ultTimer: number;
  grazeCount: number;
  zoneProgress: number; // 0..1 when overcharge zone active, 0 otherwise
  zoneActive: boolean;
  activeSynergies: SynergyDef[];
  bloodDealAvailable: boolean;
  draftSkipShards: number;
  enemiesRemaining: number;
  enemiesTotal: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossIsFinal: boolean;
  hellstormActive: boolean;
  hellstormSec: number;
  shardsRun: number;
  shardsBanked: number;
  combo: number;
  comboTimer: number; // 0..1
  weapon: WeaponDef;
  metrics: RunMetrics;
  rerolls: number;
  draftChoices: CardDef[];
  activeCards: Array<{ card: CardDef; stacks: number }>;
  runTimeSec: number;
  autoFire: boolean;
  muted: boolean;
  isTouchDevice: boolean;
  rewardedAvailable: boolean;
  draftAdRerollUsed: boolean;
  profile: PlayerProfile;
  toastText: string | null;
  toastColor: string;
  summary: RunSummary | null;
  kioskOpen: boolean;
  levelsOpen: boolean;
  aimSettingsOpen: boolean;
}

export const PALETTE = {
  baseDeep: 0x12161f,
  baseFloor: 0x181c26,
  baseMid: 0x1f2532,
  baseLight: 0x252c38,
  structDark: 0x303848,
  structMid: 0x384152,
  structLight: 0x4b5568,
  cyan: 0x00e5ff,
  amber: 0xffb020,
  crimson: 0xff2a55,
  violet: 0xb54cff,
  white: 0xf1f5ff,
} as const;

export const RARITY_COLORS: Record<CardRarity, { hex: string; num: number; label: string }> = {
  common: { hex: '#00E5FF', num: 0x00e5ff, label: 'COMMON' },
  rare: { hex: '#FFB020', num: 0xffb020, label: 'RARE' },
  mythic: { hex: '#B54CFF', num: 0xb54cff, label: 'MYTHIC' },
  cursed: { hex: '#FF2A55', num: 0xff2a55, label: 'CURSED' },
};

export const HEAT_PHASES: Record<HeatPhaseId, HeatPhaseConfig> = {
  cold_boot: {
    id: 'cold_boot',
    label: 'COLD BOOT',
    subtitle: 'SYSTEM NOMINAL',
    accentHex: '#00E5FF',
    accentNum: 0x00e5ff,
    washHex: '#0b192c',
    washNum: 0x0b192c,
    washAlpha: 0.16,
    ambientLightHex: '#00E5FF',
    ambientLightNum: 0x00e5ff,
    veinColorNum: 0x00e5ff,
    veinAlpha: 0.55,
    chevronColorNum: 0x00e5ff,
    chevronPulseSpeed: 1.6,
    ventActive: false,
    fogEdgeAlpha: 0.34,
    spotlightAlpha: 0.24,
  },
  overload: {
    id: 'overload',
    label: 'OVERLOAD',
    subtitle: 'THERMAL SPIKE DETECTED',
    accentHex: '#FFB020',
    accentNum: 0xffb020,
    washHex: '#2b1908',
    washNum: 0x2b1908,
    washAlpha: 0.2,
    ambientLightHex: '#FFB020',
    ambientLightNum: 0xffb020,
    veinColorNum: 0xffb020,
    veinAlpha: 0.72,
    chevronColorNum: 0xffb020,
    chevronPulseSpeed: 3.1,
    ventActive: true,
    fogEdgeAlpha: 0.4,
    spotlightAlpha: 0.26,
  },
  critical_mass: {
    id: 'critical_mass',
    label: 'CRITICAL MASS',
    subtitle: 'CONTAINMENT UNSTABLE',
    accentHex: '#B54CFF',
    accentNum: 0xb54cff,
    washHex: '#240c36',
    washNum: 0x240c36,
    washAlpha: 0.24,
    ambientLightHex: '#B54CFF',
    ambientLightNum: 0xb54cff,
    veinColorNum: 0xb54cff,
    veinAlpha: 0.9,
    chevronColorNum: 0xb54cff,
    chevronPulseSpeed: 4.5,
    ventActive: true,
    fogEdgeAlpha: 0.46,
    spotlightAlpha: 0.3,
  },
  fracture: {
    id: 'fracture',
    label: 'FRACTURE',
    subtitle: 'MIRROR PROTOCOL ENGAGED',
    accentHex: '#FF2A55',
    accentNum: 0xff2a55,
    washHex: '#2a0610',
    washNum: 0x2a0610,
    washAlpha: 0.3,
    ambientLightHex: '#FF2A55',
    ambientLightNum: 0xff2a55,
    veinColorNum: 0xff2a55,
    veinAlpha: 1.0,
    chevronColorNum: 0xff2a55,
    chevronPulseSpeed: 6.2,
    ventActive: true,
    fogEdgeAlpha: 0.56,
    spotlightAlpha: 0.42,
  },
};

export function getHeatPhaseForWave(wave: number): HeatPhaseConfig {
  if (wave <= 3) return HEAT_PHASES.cold_boot;
  if (wave <= 6) return HEAT_PHASES.overload;
  if (wave <= 9) return HEAT_PHASES.critical_mass;
  return HEAT_PHASES.fracture;
}

export const WEAPONS: WeaponDef[] = [
  {
    tier: 0,
    name: 'PULSE CARBINE',
    colorHex: '#00E5FF',
    colorNum: 0x00e5ff,
    damage: 18,
    fireRate: 5.2,
    projectileSpeed: 760,
    pellets: 1,
    spreadRad: 0.04,
    bulletRadius: 5,
    pierce: 0,
    knockback: 75,
    muzzleKick: 1.6,
    soundPitch: 1.0,
  },
  {
    tier: 1,
    name: 'TWIN VECTOR',
    colorHex: '#00E5FF',
    colorNum: 0x00e5ff,
    damage: 14,
    fireRate: 6.4,
    projectileSpeed: 820,
    pellets: 2,
    spreadRad: 0.09,
    bulletRadius: 4.5,
    pierce: 0,
    knockback: 65,
    muzzleKick: 2.0,
    soundPitch: 1.15,
  },
  {
    tier: 2,
    name: 'AMBER RAIL',
    colorHex: '#FFB020',
    colorNum: 0xffb020,
    damage: 34,
    fireRate: 3.9,
    projectileSpeed: 980,
    pellets: 1,
    spreadRad: 0.015,
    bulletRadius: 6,
    pierce: 2,
    knockback: 145,
    muzzleKick: 3.1,
    soundPitch: 0.78,
  },
  {
    tier: 3,
    name: 'DISC RIPPER',
    colorHex: '#FFB020',
    colorNum: 0xffb020,
    damage: 19,
    fireRate: 5.5,
    projectileSpeed: 840,
    pellets: 3,
    spreadRad: 0.16,
    bulletRadius: 5.5,
    pierce: 0,
    bounces: 2,
    knockback: 90,
    muzzleKick: 2.8,
    soundPitch: 0.96,
  },
  {
    tier: 4,
    name: 'VOID PLASMA',
    colorHex: '#B54CFF',
    colorNum: 0xb54cff,
    damage: 34,
    fireRate: 5.0,
    projectileSpeed: 880,
    pellets: 2,
    spreadRad: 0.08,
    bulletRadius: 7,
    pierce: 1,
    splashRadius: 68,
    knockback: 120,
    muzzleKick: 3.2,
    soundPitch: 0.68,
  },
  {
    tier: 5,
    name: 'NOVA OVERDRIVE',
    colorHex: '#B54CFF',
    colorNum: 0xb54cff,
    damage: 29,
    fireRate: 6.4,
    projectileSpeed: 980,
    pellets: 4,
    spreadRad: 0.22,
    bulletRadius: 6,
    pierce: 2,
    bounces: 1,
    splashRadius: 42,
    knockback: 135,
    muzzleKick: 3.6,
    soundPitch: 0.62,
  },
];

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'aegisPlating',
    title: 'AEGIS PLATING',
    tag: '+15 MAX SHIELD',
    maxLevel: 5,
    costs: [30, 65, 115, 185, 280],
    accentHex: '#00E5FF',
  },
  {
    key: 'rerollCapacitor',
    title: 'REROLL CELL',
    tag: '+1 DRAFT REROLL',
    maxLevel: 3,
    costs: [45, 110, 210],
    accentHex: '#00E5FF',
  },
  {
    key: 'armorySeed',
    title: 'ARMORY SEED',
    tag: '+1 START TIER',
    maxLevel: 3,
    costs: [60, 140, 260],
    accentHex: '#FFB020',
  },
  {
    key: 'mythicTuning',
    title: 'MYTHIC TUNING',
    tag: '+MYTHIC ODDS',
    maxLevel: 4,
    costs: [50, 105, 180, 280],
    accentHex: '#B54CFF',
  },
  {
    key: 'shardSiphon',
    title: 'SHARD SIPHON',
    tag: '+20% SHARDS',
    maxLevel: 5,
    costs: [35, 75, 130, 200, 300],
    accentHex: '#FFB020',
  },
];
