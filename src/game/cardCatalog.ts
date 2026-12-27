import { CardDef, CardId, CardRarity } from './types';

export const CARD_CATALOG: CardDef[] = [
  // Weapon Overclocks (4)
  {
    id: 'rapid_cycling',
    title: 'RAPID CYCLING',
    rarity: 'common',
    category: 'weapon',
    icon: 'rapid_cycling',
    weight: 1.25,
    tags: [
      { label: '+25% FIRE RATE', tone: 'pos' },
      { label: 'KILL HASTE', tone: 'special' },
    ],
  },
  {
    id: 'heavy_caliber',
    title: 'HEAVY CALIBER',
    rarity: 'rare',
    category: 'weapon',
    icon: 'heavy_caliber',
    weight: 1.0,
    tags: [
      { label: '+50% DMG', tone: 'pos' },
      { label: '-10% SPEED', tone: 'neg' },
    ],
  },
  {
    id: 'leech_rounds',
    title: 'LEECH ROUNDS',
    rarity: 'rare',
    category: 'weapon',
    icon: 'leech_rounds',
    weight: 1.0,
    tags: [
      { label: '+8 SHIELD / KILL', tone: 'pos' },
      { label: '+8% DMG', tone: 'pos' },
    ],
  },
  {
    id: 'vault_roulette',
    title: 'VAULT ROULETTE',
    rarity: 'mythic',
    category: 'weapon',
    icon: 'vault_roulette',
    weight: 0.65,
    tags: [
      { label: 'NEW GUN / WAVE', tone: 'special' },
      { label: '+20% DMG', tone: 'pos' },
    ],
  },

  // Movement & Survival (4)
  {
    id: 'low_g_thrusters',
    title: 'LOW-G THRUST',
    rarity: 'common',
    category: 'survival',
    icon: 'low_g_thrusters',
    weight: 1.25,
    tags: [
      { label: '+35% DASH DIST', tone: 'pos' },
      { label: '-22% DASH CD', tone: 'pos' },
    ],
  },
  {
    id: 'kinetic_shield',
    title: 'KINETIC SHIELD',
    rarity: 'rare',
    category: 'survival',
    icon: 'kinetic_shield',
    weight: 1.0,
    tags: [
      { label: '+28 SHIELD / DASH', tone: 'pos' },
      { label: '+15 MAX SHIELD', tone: 'pos' },
    ],
  },
  {
    id: 'overdrive_sprint',
    title: 'OVERDRIVE RUN',
    rarity: 'common',
    category: 'survival',
    icon: 'overdrive_sprint',
    weight: 1.25,
    tags: [
      { label: '+22% SPEED', tone: 'pos' },
      { label: '+12% FIRE RATE', tone: 'pos' },
    ],
  },
  {
    id: 'phase_salvage',
    title: 'PHASE SALVAGE',
    rarity: 'rare',
    category: 'survival',
    icon: 'phase_salvage',
    weight: 1.0,
    tags: [
      { label: '2× MAGNET RANGE', tone: 'special' },
      { label: '+35 WAVE SHIELD', tone: 'pos' },
    ],
  },

  // Cursed / Trade-Offs (4)
  {
    id: 'glass_cannon',
    title: 'GLASS CANNON',
    rarity: 'cursed',
    category: 'cursed',
    icon: 'glass_cannon',
    weight: 0.72,
    maxStacks: 2,
    tags: [
      { label: '+80% DMG', tone: 'pos' },
      { label: '-45% MAX HP', tone: 'neg' },
    ],
  },
  {
    id: 'double_trouble',
    title: 'DOUBLE TROUBLE',
    rarity: 'cursed',
    category: 'cursed',
    icon: 'double_trouble',
    weight: 0.7,
    maxStacks: 2,
    tags: [
      { label: '2× SHARD DROPS', tone: 'special' },
      { label: '+65% ENEMIES', tone: 'neg' },
    ],
  },
  {
    id: 'zero_brake',
    title: 'ZERO BRAKE',
    rarity: 'cursed',
    category: 'cursed',
    icon: 'zero_brake',
    weight: 0.68,
    maxStacks: 2,
    tags: [
      { label: 'MYTHIC WEAPON', tone: 'special' },
      { label: 'DRIFT PHYSICS', tone: 'neg' },
    ],
  },
  {
    id: 'titan_bounty',
    title: 'TITAN BOUNTY',
    rarity: 'cursed',
    category: 'cursed',
    icon: 'titan_bounty',
    weight: 0.7,
    maxStacks: 2,
    tags: [
      { label: 'GUARANTEED MYTHIC', tone: 'special' },
      { label: '+45% BOSS HP', tone: 'neg' },
    ],
  },

  // Game-Breaker Mechanics (8)
  {
    id: 'chain_arc',
    title: 'CHAIN ARC',
    rarity: 'rare',
    category: 'weapon',
    icon: 'chain_arc',
    weight: 1.35,
    maxStacks: 4,
    tags: [
      { label: 'ZAP 2 FOES / HIT', tone: 'special' },
      { label: 'LIGHTNING CHAIN', tone: 'pos' },
    ],
  },
  {
    id: 'volatile_kills',
    title: 'VOLATILE KILLS',
    rarity: 'rare',
    category: 'weapon',
    icon: 'volatile_kills',
    weight: 1.35,
    maxStacks: 4,
    tags: [
      { label: 'CORPSES EXPLODE', tone: 'special' },
      { label: 'CHAIN BLASTS', tone: 'pos' },
    ],
  },
  {
    id: 'ricochet',
    title: 'RICOCHET',
    rarity: 'common',
    category: 'weapon',
    icon: 'ricochet',
    weight: 1.3,
    maxStacks: 3,
    tags: [
      { label: '+2 WALL BOUNCES', tone: 'special' },
      { label: '+18% DMG / BOUNCE', tone: 'pos' },
    ],
  },
  {
    id: 'orbital_drone',
    title: 'ORBITAL SAW',
    rarity: 'mythic',
    category: 'survival',
    icon: 'orbital_drone',
    weight: 0.95,
    maxStacks: 3,
    tags: [
      { label: '+2 ORBITING BLADES', tone: 'special' },
      { label: 'BLOCKS BULLETS', tone: 'pos' },
    ],
  },
  {
    id: 'split_shot',
    title: 'SPLIT SHOT',
    rarity: 'rare',
    category: 'weapon',
    icon: 'split_shot',
    weight: 1.25,
    maxStacks: 3,
    tags: [
      { label: 'SPLIT ON HIT', tone: 'special' },
      { label: '+2 MINI BOLTS', tone: 'pos' },
    ],
  },
  {
    id: 'dash_nova',
    title: 'DASH NOVA',
    rarity: 'common',
    category: 'survival',
    icon: 'dash_nova',
    weight: 1.25,
    maxStacks: 3,
    tags: [
      { label: 'DROP PULSE MINE', tone: 'special' },
      { label: 'STUNS ENEMIES', tone: 'pos' },
    ],
  },
  {
    id: 'singularity',
    title: 'SINGULARITY',
    rarity: 'mythic',
    category: 'weapon',
    icon: 'singularity',
    weight: 0.85,
    maxStacks: 3,
    tags: [
      { label: 'GRAVITY WELL / 6TH', tone: 'special' },
      { label: 'PULLS & CRUSHES', tone: 'pos' },
    ],
  },
  {
    id: 'blood_pact',
    title: 'BLOOD PACT',
    rarity: 'cursed',
    category: 'cursed',
    icon: 'blood_pact',
    weight: 0.8,
    maxStacks: 2,
    tags: [
      { label: '2.2× ULT · +40% ROF', tone: 'special' },
      { label: '-30 MAX HP', tone: 'neg' },
    ],
  },
];

export const CARD_BY_ID: Record<CardId, CardDef> = CARD_CATALOG.reduce(
  (acc, card) => {
    acc[card.id] = card;
    return acc;
  },
  {} as Record<CardId, CardDef>,
);

function pickWeighted(pool: CardDef[], mythicBoost: number, wave: number): CardDef {
  const weights = pool.map((card) => {
    let w = card.weight;
    if (card.rarity === 'mythic') {
      w *= 1 + mythicBoost * 0.45 + (wave >= 6 ? 0.35 : 0);
    } else if (card.rarity === 'cursed') {
      w *= 1 + mythicBoost * 0.2 + (wave >= 4 ? 0.25 : 0);
    } else if (card.rarity === 'rare') {
      w *= 1 + mythicBoost * 0.18;
    }
    return w;
  });

  const total = weights.reduce((s, n) => s + n, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollDraftChoices(options: {
  wave: number;
  mythicTuningLevel: number;
  guaranteeMythic: boolean;
  existingStacks: Partial<Record<CardId, number>>;
  count?: number;
}): CardDef[] {
  const count = options.count ?? 3;
  const eligible = CARD_CATALOG.filter((card) => {
    if (!card.maxStacks) return true;
    const current = options.existingStacks[card.id] ?? 0;
    return current < card.maxStacks;
  });

  const pool = eligible.length >= count ? [...eligible] : [...CARD_CATALOG];
  const picks: CardDef[] = [];

  const removeFromPool = (picked: CardDef) => {
    const idx = pool.findIndex((c) => c.id === picked.id);
    if (idx !== -1) pool.splice(idx, 1);
  };

  // Guarantee mythic slot if Titan Bounty active
  if (options.guaranteeMythic) {
    const mythicPool = pool.filter((c) => c.rarity === 'mythic' || c.rarity === 'cursed');
    if (mythicPool.length > 0) {
      const picked = pickWeighted(mythicPool, options.mythicTuningLevel + 2, options.wave);
      picks.push(picked);
      removeFromPool(picked);
    }
  } else if (options.wave % 3 === 0) {
    // Guaranteed Rare / Mythic / Cursed slot every 3rd wave
    const highPool = pool.filter((c) => c.rarity !== 'common');
    if (highPool.length > 0) {
      const picked = pickWeighted(highPool, options.mythicTuningLevel + 1, options.wave);
      picks.push(picked);
      removeFromPool(picked);
    }
  }

  while (picks.length < count && pool.length > 0) {
    const picked = pickWeighted(pool, options.mythicTuningLevel, options.wave);
    picks.push(picked);
    removeFromPool(picked);
  }

  // Sort slightly by rarity drama: common/rare flanking high-rarity centerpiece
  if (picks.length === 3) {
    const rank: Record<CardRarity, number> = { common: 0, rare: 1, cursed: 2, mythic: 3 };
    picks.sort((a, b) => rank[a.rarity] - rank[b.rarity]);
    // Put highest rarity in the middle slot for thumbnail symmetry!
    const highest = picks[2];
    picks[2] = picks[1];
    picks[1] = highest;
  }

  return picks;
}
