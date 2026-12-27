import { AimPriority, AimSettings, DEFAULT_AIM_SETTINGS, PlayerProfile, UPGRADE_DEFS, UpgradeKey } from './types';
import { crazyGames } from './crazygames';

const STORAGE_KEY = 'draft_and_break_profile_v1';

export function createDefaultProfile(): PlayerProfile {
  return {
    version: 1,
    coreShards: 0,
    highestWave: 0,
    maxUnlockedWave: 1,
    fastestWave10Sec: null,
    totalRuns: 0,
    totalKills: 0,
    wave10Clears: 0,
    upgrades: {
      aegisPlating: 0,
      rerollCapacitor: 0,
      armorySeed: 0,
      mythicTuning: 0,
      shardSiphon: 0,
    },
    bestAuraTier: 0,
    muted: false,
    autoFire: true,
    aimSettings: { ...DEFAULT_AIM_SETTINGS },
  };
}

function sanitizeAimSettings(raw: unknown): AimSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AIM_SETTINGS };
  const obj = raw as Partial<AimSettings>;
  const priority: AimPriority =
    obj.priority === 'lowest_hp' || obj.priority === 'strongest' || obj.priority === 'closest'
      ? obj.priority
      : 'closest';
  return {
    priority,
    range:
      typeof obj.range === 'number' && Number.isFinite(obj.range)
        ? Math.max(260, Math.min(900, Math.round(obj.range)))
        : DEFAULT_AIM_SETTINGS.range,
    smoothing:
      typeof obj.smoothing === 'number' && Number.isFinite(obj.smoothing)
        ? Math.max(0.2, Math.min(1.0, obj.smoothing))
        : DEFAULT_AIM_SETTINGS.smoothing,
    leadTargets: obj.leadTargets === undefined ? DEFAULT_AIM_SETTINGS.leadTargets : Boolean(obj.leadTargets),
    showReticle: obj.showReticle === undefined ? DEFAULT_AIM_SETTINGS.showReticle : Boolean(obj.showReticle),
  };
}

function sanitizeProfile(raw: unknown): PlayerProfile {
  const base = createDefaultProfile();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<PlayerProfile>;
  const highestWave = typeof obj.highestWave === 'number' ? Math.max(0, Math.floor(obj.highestWave)) : 0;
  const rawUnlocked =
    typeof obj.maxUnlockedWave === 'number' && Number.isFinite(obj.maxUnlockedWave)
      ? Math.floor(obj.maxUnlockedWave)
      : Math.max(1, highestWave);
  return {
    version: 1,
    coreShards: typeof obj.coreShards === 'number' && Number.isFinite(obj.coreShards) ? Math.max(0, Math.floor(obj.coreShards)) : 0,
    highestWave,
    maxUnlockedWave: Math.max(1, Math.min(11, rawUnlocked)),
    fastestWave10Sec: typeof obj.fastestWave10Sec === 'number' && obj.fastestWave10Sec > 0 ? obj.fastestWave10Sec : null,
    totalRuns: typeof obj.totalRuns === 'number' ? Math.max(0, Math.floor(obj.totalRuns)) : 0,
    totalKills: typeof obj.totalKills === 'number' ? Math.max(0, Math.floor(obj.totalKills)) : 0,
    wave10Clears: typeof obj.wave10Clears === 'number' ? Math.max(0, Math.floor(obj.wave10Clears)) : 0,
    upgrades: {
      aegisPlating: clampUpgrade('aegisPlating', obj.upgrades?.aegisPlating),
      rerollCapacitor: clampUpgrade('rerollCapacitor', obj.upgrades?.rerollCapacitor),
      armorySeed: clampUpgrade('armorySeed', obj.upgrades?.armorySeed),
      mythicTuning: clampUpgrade('mythicTuning', obj.upgrades?.mythicTuning),
      shardSiphon: clampUpgrade('shardSiphon', obj.upgrades?.shardSiphon),
    },
    bestAuraTier: typeof obj.bestAuraTier === 'number' ? Math.max(0, Math.min(3, Math.floor(obj.bestAuraTier))) : 0,
    muted: Boolean(obj.muted),
    autoFire: obj.autoFire === undefined ? true : Boolean(obj.autoFire),
    aimSettings: sanitizeAimSettings(obj.aimSettings),
  };
}

function clampUpgrade(key: UpgradeKey, value: unknown): number {
  const def = UPGRADE_DEFS.find((u) => u.key === key);
  const max = def ? def.maxLevel : 5;
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.floor(value)));
}

export class PersistenceManager {
  private profile: PlayerProfile;

  constructor() {
    this.profile = this.load();
  }

  private load(): PlayerProfile {
    try {
      const fromCloud = crazyGames.getData(STORAGE_KEY);
      if (fromCloud) {
        return sanitizeProfile(JSON.parse(fromCloud));
      }
    } catch {
      // fall through to localStorage
    }
    try {
      const local = window.localStorage.getItem(STORAGE_KEY);
      if (local) {
        return sanitizeProfile(JSON.parse(local));
      }
    } catch {
      // ignore storage errors in restricted iframes
    }
    return createDefaultProfile();
  }

  save(): void {
    const serialized = JSON.stringify(this.profile);
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // ignore quota errors
    }
    crazyGames.setData(STORAGE_KEY, serialized);
  }

  reloadFromCloud(): PlayerProfile {
    const loaded = this.load();
    // Merge higher stats if cloud had more progress
    if (loaded.coreShards > this.profile.coreShards || loaded.highestWave > this.profile.highestWave) {
      this.profile = loaded;
    }
    return this.getProfile();
  }

  getProfile(): PlayerProfile {
    return {
      ...this.profile,
      upgrades: { ...this.profile.upgrades },
      aimSettings: { ...this.profile.aimSettings },
    };
  }

  getUpgradeCost(key: UpgradeKey): number | null {
    const def = UPGRADE_DEFS.find((u) => u.key === key);
    if (!def) return null;
    const level = this.profile.upgrades[key];
    if (level >= def.maxLevel) return null;
    return def.costs[level] ?? null;
  }

  buyUpgrade(key: UpgradeKey): boolean {
    const cost = this.getUpgradeCost(key);
    if (cost === null || this.profile.coreShards < cost) return false;
    this.profile = {
      ...this.profile,
      coreShards: this.profile.coreShards - cost,
      upgrades: {
        ...this.profile.upgrades,
        [key]: this.profile.upgrades[key] + 1,
      },
    };
    this.save();
    return true;
  }

  recordRunEnd(params: {
    waveReached: number;
    kills: number;
    shardsEarned: number;
    clearedWave10: boolean;
    wave10TimeSec: number | null;
  }): { newHighWave: boolean; newBestTime: boolean; auraUnlocked: number } {
    const prevBest = this.profile.highestWave;
    const newHighWave = params.waveReached > prevBest;
    let newBestTime = false;
    let fastest = this.profile.fastestWave10Sec;
    if (params.clearedWave10 && params.wave10TimeSec !== null) {
      if (fastest === null || params.wave10TimeSec < fastest) {
        fastest = params.wave10TimeSec;
        newBestTime = true;
      }
    }

    let auraTier = this.profile.bestAuraTier;
    if (params.waveReached >= 16) auraTier = Math.max(auraTier, 3);
    else if (params.waveReached >= 13) auraTier = Math.max(auraTier, 2);
    else if (params.clearedWave10 || params.waveReached >= 10) auraTier = Math.max(auraTier, 1);
    const auraUnlocked = auraTier > this.profile.bestAuraTier ? auraTier : 0;

    this.profile = {
      ...this.profile,
      coreShards: this.profile.coreShards + Math.max(0, Math.floor(params.shardsEarned)),
      highestWave: Math.max(this.profile.highestWave, params.waveReached),
      fastestWave10Sec: fastest,
      totalRuns: this.profile.totalRuns + 1,
      totalKills: this.profile.totalKills + Math.max(0, Math.floor(params.kills)),
      wave10Clears: this.profile.wave10Clears + (params.clearedWave10 ? 1 : 0),
      bestAuraTier: auraTier,
    };
    this.save();
    return { newHighWave, newBestTime, auraUnlocked };
  }

  bankMidRunShards(amount: number): void {
    if (amount <= 0) return;
    this.profile = {
      ...this.profile,
      coreShards: this.profile.coreShards + Math.floor(amount),
    };
    this.save();
  }

  setMuted(muted: boolean): void {
    this.profile = { ...this.profile, muted };
    this.save();
  }

  setAutoFire(autoFire: boolean): void {
    this.profile = { ...this.profile, autoFire };
    this.save();
  }

  unlockNextWave(clearedWave: number): boolean {
    const target = Math.max(1, Math.min(11, clearedWave + 1));
    if (target <= this.profile.maxUnlockedWave) return false;
    this.profile = {
      ...this.profile,
      maxUnlockedWave: target,
    };
    this.save();
    return true;
  }

  updateAimSettings(partial: Partial<AimSettings>): void {
    this.profile = {
      ...this.profile,
      aimSettings: sanitizeAimSettings({
        ...this.profile.aimSettings,
        ...partial,
      }),
    };
    this.save();
  }
}
