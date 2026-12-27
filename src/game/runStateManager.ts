import { CARD_BY_ID } from './cardCatalog';
import { CardDef, CardId, PlayerProfile, SYNERGIES, SynergyDef, SynergyId, WEAPONS, WeaponDef } from './types';

export interface DerivedStats {
  maxHp: number;
  maxShield: number;
  moveSpeed: number;
  damageMult: number;
  fireRateMult: number;
  dashDistance: number;
  dashCooldown: number;
  dashShieldGain: number;
  shieldOnKill: number;
  waveClearShield: number;
  magnetRange: number;
  shardMult: number;
  enemyCountMult: number;
  bossHpMult: number;
  slipperyDrag: number;
  bulletScale: number;
  killHasteStrength: number;
  guaranteeMythicNext: boolean;
  rouletteActive: boolean;
  chainArcCount: number;
  volatileLevel: number;
  bonusBounces: number;
  orbitalCount: number;
  splitCount: number;
  dashNovaLevel: number;
  singularityLevel: number;
  ultChargeMult: number;
}

export class RunStateManager {
  stacks: Partial<Record<CardId, number>> = {};
  weaponTier = 0;
  rerolls = 1;
  wave = 1;
  isEndless = false;
  shardsRun = 0;
  kills = 0;
  reviveUsed = false;
  wave10Cleared = false;
  wave10TimeSec: number | null = null;
  runTimeSec = 0;
  draftAdRerollUsed = false;
  titanBountyPendingMythic = false;
  bloodDealUsedThisDraft = false;
  unlockedSynergies = new Set<SynergyId>();

  reset(profile: PlayerProfile): void {
    this.stacks = {};
    this.weaponTier = Math.min(WEAPONS.length - 1, profile.upgrades.armorySeed);
    this.rerolls = 1 + profile.upgrades.rerollCapacitor;
    this.wave = 1;
    this.isEndless = false;
    this.shardsRun = 0;
    this.kills = 0;
    this.reviveUsed = false;
    this.wave10Cleared = false;
    this.wave10TimeSec = null;
    this.runTimeSec = 0;
    this.draftAdRerollUsed = false;
    this.titanBountyPendingMythic = false;
    this.bloodDealUsedThisDraft = false;
    this.unlockedSynergies.clear();
  }

  getStack(id: CardId): number {
    return this.stacks[id] ?? 0;
  }

  applyCard(id: CardId): {
    weaponChanged: boolean;
    newWeapon: WeaponDef;
    maxHpDelta: number;
    maxShieldDelta: number;
    newSynergy: SynergyDef | null;
  } {
    const prevWeapon = this.weaponTier;
    const prevStats = this.computeStats(this._lastProfile);

    this.stacks[id] = (this.stacks[id] ?? 0) + 1;

    if (id === 'zero_brake') {
      // Jump directly to a mythic-tier weapon (4 or 5)
      this.weaponTier = Math.max(this.weaponTier, Math.random() < 0.5 ? 4 : 5);
    } else if (id === 'vault_roulette') {
      // Immediate weapon bump on pick
      this.rollRouletteWeapon();
    } else if (id === 'titan_bounty') {
      this.titanBountyPendingMythic = true;
    }

    let newSynergy: SynergyDef | null = null;
    for (const syn of SYNERGIES) {
      if (this.unlockedSynergies.has(syn.id)) continue;
      if (this.getStack(syn.requires[0]) > 0 && this.getStack(syn.requires[1]) > 0) {
        this.unlockedSynergies.add(syn.id);
        newSynergy = syn;
        break;
      }
    }

    const nextStats = this.computeStats(this._lastProfile);
    return {
      weaponChanged: this.weaponTier !== prevWeapon,
      newWeapon: this.getWeapon(),
      maxHpDelta: nextStats.maxHp - prevStats.maxHp,
      maxShieldDelta: nextStats.maxShield - prevStats.maxShield,
      newSynergy,
    };
  }

  hasSynergy(id: SynergyId): boolean {
    return this.unlockedSynergies.has(id);
  }

  getActiveSynergies(): SynergyDef[] {
    return SYNERGIES.filter((s) => this.unlockedSynergies.has(s.id));
  }

  private _lastProfile: PlayerProfile | null = null;

  rollRouletteWeapon(): WeaponDef {
    const minTier = Math.min(WEAPONS.length - 1, Math.max(1, Math.floor(this.wave / 2)));
    const pool: number[] = [];
    for (let t = minTier; t < WEAPONS.length; t++) {
      if (t !== this.weaponTier || WEAPONS.length === 1) pool.push(t);
    }
    this.weaponTier = pool[Math.floor(Math.random() * pool.length)] ?? WEAPONS.length - 1;
    return this.getWeapon();
  }

  consumeTitanBountyMythic(): boolean {
    if (!this.titanBountyPendingMythic) return false;
    this.titanBountyPendingMythic = false;
    return true;
  }

  getWeapon(): WeaponDef {
    return WEAPONS[Math.max(0, Math.min(WEAPONS.length - 1, this.weaponTier))];
  }

  computeStats(profile: PlayerProfile | null): DerivedStats {
    this._lastProfile = profile;
    const rapid = this.getStack('rapid_cycling');
    const heavy = this.getStack('heavy_caliber');
    const leech = this.getStack('leech_rounds');
    const roulette = this.getStack('vault_roulette');
    const lowG = this.getStack('low_g_thrusters');
    const kinetic = this.getStack('kinetic_shield');
    const overdrive = this.getStack('overdrive_sprint');
    const salvage = this.getStack('phase_salvage');
    const glass = this.getStack('glass_cannon');
    const doubleT = this.getStack('double_trouble');
    const zeroB = this.getStack('zero_brake');
    const titan = this.getStack('titan_bounty');
    const chain = this.getStack('chain_arc');
    const volatile = this.getStack('volatile_kills');
    const ricochet = this.getStack('ricochet');
    const orbital = this.getStack('orbital_drone');
    const split = this.getStack('split_shot');
    const dashNova = this.getStack('dash_nova');
    const singularity = this.getStack('singularity');
    const bloodPact = this.getStack('blood_pact');

    const aegisBonus = (profile?.upgrades.aegisPlating ?? 0) * 15;
    const shardUpgradeMult = 1 + (profile?.upgrades.shardSiphon ?? 0) * 0.2;

    const maxHp = Math.max(25, Math.round(100 * Math.pow(0.55, glass) - bloodPact * 30));
    const maxShield = 50 + aegisBonus + kinetic * 15;
    const moveSpeed = Math.round(
      275 *
        Math.pow(1.22, overdrive) *
        Math.pow(1.16, zeroB) *
        Math.pow(0.9, heavy),
    );
    const damageMult =
      Math.pow(1.5, heavy) *
      Math.pow(1.08, leech) *
      Math.pow(1.2, roulette) *
      Math.pow(1.8, glass);
    const fireRateMult = Math.pow(1.25, rapid) * Math.pow(1.12, overdrive) * Math.pow(1.4, bloodPact);
    const dashDistance = Math.round(170 * Math.pow(1.35, lowG));
    const dashCooldown = Math.max(0.42, 1.35 * Math.pow(0.78, lowG) * Math.pow(0.9, overdrive));

    return {
      maxHp,
      maxShield,
      moveSpeed,
      damageMult,
      fireRateMult,
      dashDistance,
      dashCooldown,
      dashShieldGain: kinetic * 28,
      shieldOnKill: leech * 8,
      waveClearShield: 20 + salvage * 35,
      magnetRange: 118 * Math.pow(2, salvage),
      shardMult: shardUpgradeMult * Math.pow(2, doubleT) * Math.pow(1.25, titan),
      enemyCountMult: Math.pow(1.65, doubleT),
      bossHpMult: Math.pow(1.45, titan),
      slipperyDrag: zeroB > 0 ? Math.max(240, 680 - zeroB * 210) : 2200,
      bulletScale: 1 + heavy * 0.22 + glass * 0.14,
      killHasteStrength: rapid > 0 ? 0.12 + rapid * 0.06 : 0,
      guaranteeMythicNext: this.titanBountyPendingMythic,
      rouletteActive: roulette > 0,
      chainArcCount: chain * 2,
      volatileLevel: volatile,
      bonusBounces: ricochet * 2,
      orbitalCount: orbital * 2,
      splitCount: split > 0 ? 1 + split : 0,
      dashNovaLevel: dashNova,
      singularityLevel: singularity,
      ultChargeMult: Math.pow(2.2, bloodPact),
    };
  }

  getActiveCardsList(): Array<{ card: CardDef; stacks: number }> {
    const out: Array<{ card: CardDef; stacks: number }> = [];
    for (const key of Object.keys(this.stacks) as CardId[]) {
      const count = this.stacks[key] ?? 0;
      if (count > 0) {
        out.push({ card: CARD_BY_ID[key], stacks: count });
      }
    }
    return out;
  }
}
