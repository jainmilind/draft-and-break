import Phaser from 'phaser';
import { ARENA_RADIUS, ArenaRenderer, COVER_LAYOUT, MONOLITH_RADIUS, SPAWN_GATES } from './arenaRenderer';
import { vaultAudio } from './audio';
import { rollDraftChoices } from './cardCatalog';
import { crazyGames } from './crazygames';
import { PersistenceManager } from './persistenceManager';
import { RunStateManager } from './runStateManager';
import { generateAllTextures } from './textureFactory';
import {
  AimSettings,
  CardDef,
  GamePhase,
  getHeatPhaseForWave,
  HeatPhaseId,
  HudSnapshot,
  PALETTE,
  RARITY_COLORS,
  RunSummary,
  UpgradeKey,
} from './types';

type EnemyKind =
  | 'striker'
  | 'rifleman'
  | 'bruiser'
  | 'splicer'
  | 'shieldbearer'
  | 'splitter'
  | 'kamikaze'
  | 'medic'
  | 'loot_drone'
  | 'miniboss'
  | 'boss'
  | 'mirror';

interface ArenaProp {
  kind: 'fuel' | 'emp';
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface PulseMine {
  arc: Phaser.GameObjects.Arc;
  core: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  timer: number;
  radius: number;
  damage: number;
}

interface GravityWell {
  outer: Phaser.GameObjects.Arc;
  inner: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
  dps: number;
  tickTimer: number;
}

interface LightningBolt {
  points: Array<{ x: number; y: number }>;
  color: number;
  life: number;
  maxLife: number;
}

interface OverchargeZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  progress: number; // 0..1
  neededSec: number;
  gfx: Phaser.GameObjects.Graphics;
}

interface MirrorBuild {
  weaponName: string;
  weaponColorNum: number;
  pellets: number;
  spreadRad: number;
  fireRate: number;
  bulletSpeed: number;
  bulletRadius: number;
  bulletScale: number;
  damage: number;
  moveSpeed: number;
  dashDistance: number;
  dashCooldown: number;
  dashShieldGain: number;
  hasGlassCannon: boolean;
}

interface EnemyEntity {
  sprite: Phaser.GameObjects.Image;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  telegraph?: Phaser.GameObjects.Graphics;
  kind: EnemyKind;
  name?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  shardValue: number;
  attackTimer: number;
  telegraphTimer: number;
  aimAngle: number;
  hitFlash: number;
  phase: number;
  spinAngle: number;
  stunTimer?: number;
  facingAngle?: number;
  isMini?: boolean;
  fuseTimer?: number;
  healTarget?: EnemyEntity | null;
  mirror?: MirrorBuild;
  dashTimer?: number;
  dashCdTimer?: number;
  dashDirX?: number;
  dashDirY?: number;
  strafeSign?: number;
  ghostTimer?: number;
}

interface BulletEntity {
  sprite: Phaser.GameObjects.Image;
  fromPlayer: boolean;
  isMini?: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierce: number;
  bounces: number;
  splashRadius: number;
  knockback: number;
  life: number;
  grazed?: boolean;
  hitSet: Set<EnemyEntity>;
}

interface ShardEntity {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
  magnetized: boolean;
}

interface ShockwaveRing {
  arc: Phaser.GameObjects.Arc;
  life: number;
  maxLife: number;
  startR: number;
  endR: number;
}

interface SpawnTicket {
  kind: EnemyKind;
  gateIndex: number;
  delay: number;
  name?: string;
}

export interface MobileInputState {
  moveX: number;
  moveY: number;
  aimX: number;
  aimY: number;
  aimActive: boolean;
  fireHeld: boolean;
}

export class VaultScene extends Phaser.Scene {
  private persistence: PersistenceManager;
  private runState = new RunStateManager();
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private arena!: ArenaRenderer;
  private playerSprite!: Phaser.GameObjects.Image;
  private playerAura!: Phaser.GameObjects.Arc;
  private playerGlow!: Phaser.GameObjects.Image;
  private vignette!: Phaser.GameObjects.Image;
  private sparkEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  private phase: GamePhase = 'title';
  private previousPhaseBeforePause: GamePhase = 'combat';
  private currentHeatId: HeatPhaseId = 'cold_boot';
  private kioskOpen = false;
  private levelsOpen = false;
  private aimSettingsOpen = false;
  private reticleGfx!: Phaser.GameObjects.Graphics;
  private lockedTarget: EnemyEntity | null = null;
  private reticleSpin = 0;

  // Player state
  private px = 0;
  private py = 155;
  private pvx = 0;
  private pvy = 0;
  private playerAngle = -Math.PI / 2;
  private hp = 100;
  private maxHp = 100;
  private shield = 50;
  private maxShield = 50;
  private invulnTimer = 0;
  private dashTimer = 0;
  private dashCooldownTimer = 0;
  private dashDirX = 0;
  private dashDirY = -1;
  private fireCooldown = 0;
  private killHasteTimer = 0;
  private ghostTimer = 0;
  private ultCharge = 0; // 0..1
  private ultTimer = 0;
  private grazeCount = 0;
  private shotCounter = 0;
  private stormBladeTimer = 0;

  // Dynamic game-breaker & alive-arena objects
  private fxGfx!: Phaser.GameObjects.Graphics;
  private beamGfx!: Phaser.GameObjects.Graphics;
  private props: ArenaProp[] = [];
  private mines: PulseMine[] = [];
  private wells: GravityWell[] = [];
  private bolts: LightningBolt[] = [];
  private orbitalSprites: Phaser.GameObjects.Image[] = [];
  private orbitalAngle = 0;
  private orbitalHitCd = new Map<EnemyEntity, number>();
  private overchargeZone: OverchargeZone | null = null;
  private hazardAngle = 0;
  private hazardPhaseTimer = 0;
  private hazardActive = false;
  private eventSpawnTimer = 0;
  private lootDroneSpawnedThisWave = false;
  private zoneSpawnedThisWave = false;

  // Combat & Wave state
  private enemies: EnemyEntity[] = [];
  private bullets: BulletEntity[] = [];
  private shards: ShardEntity[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private spawnQueue: SpawnTicket[] = [];
  private waveTotalEnemies = 0;
  private waveKilledEnemies = 0;
  private waveClearDelay = 0;
  private combo = 0;
  private comboTimer = 0;
  private hitStopTimer = 0;
  private slowMoTimer = 0;
  private toastText: string | null = null;
  private toastColor = '#00E5FF';
  private toastTimer = 0;
  private leftStartPadInPrep = false;
  // Wave 11+ "Impossible Protocol" bullet-hell finale state
  private hellstormActive = false;
  private hellstormElapsed = 0;
  private hellstormFireTimer = 0;
  private hellstormSpawnTimer = 0;
  private hellstormAngle = 0;
  private hellstormShardAccum = 0;

  // Draft & Summary
  private draftChoices: CardDef[] = [];
  private summary: RunSummary | null = null;

  // Input
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
  };
  private pointerDown = false;
  private pointerWorld = new Phaser.Math.Vector2(0, 0);
  private mobileInput: MobileInputState = {
    moveX: 0,
    moveY: 0,
    aimX: 0,
    aimY: 0,
    aimActive: false,
    fireHeld: false,
  };
  private isTouchDevice = false;

  // HUD push throttle
  private hudAccum = 0;

  constructor(persistence: PersistenceManager, onHudUpdate: (snapshot: HudSnapshot) => void) {
    super({ key: 'VaultScene' });
    this.persistence = persistence;
    this.onHudUpdate = onHudUpdate;
  }

  create(): void {
    generateAllTextures(this);
    this.isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;

    // Camera setup: crisp framing of the entire octagonal arena
    this.cameras.main.setBackgroundColor('#0f131c');
    this.cameras.main.centerOn(0, 0);
    this.updateCameraZoom();
    this.scale.on('resize', () => this.updateCameraZoom());

    const initHeat = getHeatPhaseForWave(1);
    this.arena = new ArenaRenderer(this, initHeat);

    // Reusable spark burst emitter (additive, zero smoke overdraw!)
    this.sparkEmitter = this.add.particles(0, 0, 'spark_dot', {
      speed: { min: 70, max: 280 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 180, max: 420 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    this.sparkEmitter.setDepth(16);

    // Player visual aura (flex tier unlocked at W10 / W13 / W16)
    this.playerAura = this.add
      .arc(this.px, this.py, 26, 0, 360, false, PALETTE.cyan, 0)
      .setStrokeStyle(2.5, PALETTE.cyan, 0)
      .setDepth(9);
    this.playerGlow = this.add
      .image(this.px, this.py, 'soft_glow')
      .setScale(1.05)
      .setTint(PALETTE.cyan)
      .setAlpha(0.32)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(8);
    this.playerSprite = this.add.image(this.px, this.py, 'player_unit').setDepth(10);
    this.fxGfx = this.add.graphics().setDepth(24);
    this.beamGfx = this.add.graphics().setDepth(3);
    this.reticleGfx = this.add.graphics().setDepth(28);
    this.refreshPlayerAura();

    // Subtle seamless camera backdrop vignette handled by CSS radial-gradient on #ui-root
    this.vignette = this.add
      .image(0, 0, 'vignette_tex')
      .setDisplaySize(1450, 1450)
      .setAlpha(0)
      .setDepth(35);

    this.setupInput();

    // Audio unlock & ad lifecycle wiring
    this.input.on('pointerdown', () => vaultAudio.unlock());
    this.input.keyboard?.on('keydown', () => vaultAudio.unlock());

    crazyGames.bindAdLifecycle(
      () => {
        vaultAudio.setAdMuted(true);
        if (this.phase === 'combat') {
          this.previousPhaseBeforePause = this.phase;
          this.phase = 'paused';
          crazyGames.gameplayStop();
          this.emitHud();
        }
      },
      () => {
        vaultAudio.setAdMuted(false);
        this.emitHud();
      },
    );

    vaultAudio.setMuted(this.persistence.getProfile().muted);
    crazyGames.loadingStop();
    this.emitHud();
  }

  private updateCameraZoom(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    // Frame the octagonal vault cleanly with top clearance for the wave/boss HUD pill
    const fitSpan = 1090;
    const zoom = Math.max(0.34, Math.min(w / fitSpan, h / fitSpan) * 0.99);
    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(0, -14);
  }

  private setupInput(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.keys = {
        w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
        e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
        p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
        esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
        enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      };

      kb.on('keydown-SPACE', () => {
        if (this.phase === 'title') {
          this.enterPrepOrStart(true);
        } else if (this.phase === 'prep' && !this.kioskOpen) {
          this.beginCombatWave(1);
        } else if (this.phase === 'combat') {
          this.tryDash();
        }
      });
      kb.on('keydown-SHIFT', () => {
        if (this.phase === 'combat') this.tryDash();
      });
      kb.on('keydown-ENTER', () => {
        if (this.phase === 'title') this.enterPrepOrStart(true);
        else if (this.phase === 'prep' && !this.kioskOpen) this.beginCombatWave(1);
      });
      kb.on('keydown-R', () => {
        if (this.phase === 'draft') this.rerollDraft();
      });
      kb.on('keydown-Q', () => {
        if (this.phase === 'combat') this.tryActivateOverclock();
      });
      kb.on('keydown-E', () => {
        if (this.phase === 'combat') this.tryActivateOverclock();
      });
      kb.on('keydown-P', () => this.togglePause());
      kb.on('keydown-ESC', () => {
        if (this.aimSettingsOpen) {
          this.aimSettingsOpen = false;
          this.emitHud();
        } else if (this.levelsOpen) {
          this.levelsOpen = false;
          this.emitHud();
        } else if (this.kioskOpen) {
          this.kioskOpen = false;
          this.emitHud();
        } else {
          this.togglePause();
        }
      });
      kb.on('keydown-ONE', () => {
        if (this.phase === 'draft') this.selectDraftCard(0);
      });
      kb.on('keydown-TWO', () => {
        if (this.phase === 'draft') this.selectDraftCard(1);
      });
      kb.on('keydown-THREE', () => {
        if (this.phase === 'draft') this.selectDraftCard(2);
      });
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isTouchDevice) return;
      if (pointer.rightButtonDown()) {
        if (this.phase === 'combat') this.tryDash();
        return;
      }
      this.pointerDown = true;
      this.pointerWorld.copy(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
    });
    this.input.on('pointerup', () => {
      this.pointerDown = false;
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isTouchDevice) return;
      this.pointerWorld.copy(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
    });
  }

  // --- Public UI API ---

  enterPrepOrStart(instantCombat = false): void {
    this.startAtWave(1, instantCombat);
  }

  startAtWave(waveNum: number, instantCombat = true): void {
    vaultAudio.unlock();
    vaultAudio.playUiClick();
    const profile = this.persistence.getProfile();
    const clampedWave = Math.max(1, Math.min(profile.maxUnlockedWave, Math.floor(waveNum)));
    this.resetArenaEntities();
    this.runState.reset(profile);
    if (clampedWave > 1) {
      // Scale starting weapon tier cleanly so jumping straight into higher unlocked waves feels balanced!
      this.runState.weaponTier = Math.min(5, Math.max(profile.upgrades.armorySeed, Math.floor((clampedWave - 1) / 2)));
      this.runState.rerolls = Math.max(this.runState.rerolls, 2);
      if (clampedWave >= 11) this.runState.isEndless = true;
    }
    const stats = this.runState.computeStats(profile);
    this.maxHp = stats.maxHp;
    this.hp = stats.maxHp;
    this.maxShield = stats.maxShield;
    this.shield = stats.maxShield;
    this.px = 0;
    this.py = 155;
    this.pvx = 0;
    this.pvy = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.dashCooldownTimer = 0;
    this.invulnTimer = 0;
    this.summary = null;
    this.draftChoices = [];
    this.kioskOpen = false;
    this.levelsOpen = false;
    this.aimSettingsOpen = false;
    this.lockedTarget = null;
    this.leftStartPadInPrep = false;
    this.hellstormActive = false;
    this.hellstormElapsed = 0;
    this.hellstormFireTimer = 0;
    this.hellstormSpawnTimer = 0;
    this.hellstormAngle = 0;
    this.hellstormShardAccum = 0;
    this.ultCharge = 0;
    this.ultTimer = 0;
    this.grazeCount = 0;
    this.shotCounter = 0;
    this.stormBladeTimer = 0;
    this.hazardPhaseTimer = 0;
    this.hazardActive = false;
    this.arena.hideDraftBeacons();
    this.refreshPlayerAura();
    this.applyHeatPhaseForWave(clampedWave);

    if (instantCombat) {
      this.beginCombatWave(clampedWave);
    } else {
      this.phase = 'prep';
      this.arena.setStartPadVisible(true);
      this.showToast('UPGRADE OR STEP TO START', '#00E5FF', 2.4);
      crazyGames.gameplayStop();
      this.emitHud();
    }
  }

  startRunFromPrep(): void {
    vaultAudio.unlock();
    vaultAudio.playUiClick();
    this.kioskOpen = false;
    if (this.phase === 'prep' || this.phase === 'title') {
      this.beginCombatWave(1);
    }
  }

  openHubFromGameOver(): void {
    vaultAudio.playUiClick();
    crazyGames.requestMidgameAd(() => {
      this.enterPrepOrStart(false);
    });
  }

  retryInstant(): void {
    vaultAudio.playUiClick();
    crazyGames.requestMidgameAd(() => {
      this.enterPrepOrStart(true);
    });
  }

  reviveWithAd(): void {
    if (this.runState.reviveUsed || this.phase !== 'gameover') return;
    crazyGames.requestRewardedAd(
      () => {
        this.runState.reviveUsed = true;
        this.hp = this.maxHp;
        this.shield = this.maxShield;
        this.invulnTimer = 2.6;
        this.clearEnemyBullets();
        this.spawnShockwave(this.px, this.py, PALETTE.cyan, 20, 260, 0.55);
        this.summary = null;
        this.phase = 'combat';
        crazyGames.gameplayStart();
        this.showToast('OVERCLOCK REVIVE ACTIVE', '#00E5FF', 2.2);
        this.emitHud();
      },
      () => {
        this.showToast('AD UNAVAILABLE', '#FFB020', 1.6);
        this.emitHud();
      },
    );
  }

  toggleKiosk(open?: boolean): void {
    vaultAudio.playUiClick();
    this.kioskOpen = open === undefined ? !this.kioskOpen : open;
    this.emitHud();
  }

  buyUpgrade(key: UpgradeKey): void {
    vaultAudio.unlock();
    if (this.persistence.buyUpgrade(key)) {
      vaultAudio.playCardPick('rare');
      const profile = this.persistence.getProfile();
      // Immediately reflect upgrade in prep room!
      const stats = this.runState.computeStats(profile);
      this.maxShield = stats.maxShield;
      this.shield = stats.maxShield;
      if (this.phase === 'prep') {
        this.runState.weaponTier = Math.min(5, profile.upgrades.armorySeed);
        this.runState.rerolls = 1 + profile.upgrades.rerollCapacitor;
      }
      this.spawnShockwave(this.px, this.py, PALETTE.amber, 16, 110, 0.38);
      this.emitHud();
    }
  }

  togglePause(): void {
    if (this.phase === 'combat' || this.phase === 'prep') {
      this.previousPhaseBeforePause = this.phase;
      this.phase = 'paused';
      crazyGames.gameplayStop();
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = this.previousPhaseBeforePause;
      if (this.phase === 'combat') crazyGames.gameplayStart();
      this.emitHud();
    }
  }

  toggleMute(): void {
    const next = !this.persistence.getProfile().muted;
    this.persistence.setMuted(next);
    vaultAudio.setMuted(next);
    this.emitHud();
  }

  toggleAutoFire(): void {
    const next = !this.persistence.getProfile().autoFire;
    this.persistence.setAutoFire(next);
    this.showToast(next ? 'AUTO-AIM ENABLED' : 'MANUAL AIM ENABLED', next ? '#00E5FF' : '#FFB020', 1.4);
    this.emitHud();
  }

  setAutoAimMode(enabled: boolean): void {
    if (this.persistence.getProfile().autoFire === enabled) return;
    this.persistence.setAutoFire(enabled);
    this.showToast(enabled ? 'AUTO-AIM ENABLED' : 'MANUAL AIM ENABLED', enabled ? '#00E5FF' : '#FFB020', 1.3);
    this.emitHud();
  }

  toggleLevels(open?: boolean): void {
    vaultAudio.playUiClick();
    this.levelsOpen = open === undefined ? !this.levelsOpen : open;
    if (this.levelsOpen) {
      this.kioskOpen = false;
      this.aimSettingsOpen = false;
    }
    this.emitHud();
  }

  toggleAimSettings(open?: boolean): void {
    vaultAudio.playUiClick();
    this.aimSettingsOpen = open === undefined ? !this.aimSettingsOpen : open;
    if (this.aimSettingsOpen) {
      this.levelsOpen = false;
      this.kioskOpen = false;
    }
    this.emitHud();
  }

  updateAimSettings(partial: Partial<AimSettings>): void {
    this.persistence.updateAimSettings(partial);
    this.emitHud();
  }

  triggerMobileDash(): void {
    if (this.phase === 'combat') {
      vaultAudio.unlock();
      this.tryDash();
    }
  }

  triggerMobileUlt(): void {
    if (this.phase === 'combat') {
      vaultAudio.unlock();
      this.tryActivateOverclock();
    }
  }

  tryActivateOverclock(): void {
    if (this.phase !== 'combat' || this.ultCharge < 1 || this.ultTimer > 0) return;
    this.ultCharge = 0;
    this.ultTimer = 4.6;
    this.dashCooldownTimer = 0;
    this.invulnTimer = Math.max(this.invulnTimer, 0.75);
    this.hitStopTimer = 0.065;
    this.clearEnemyBullets();
    vaultAudio.playOverclock();
    this.cameras.main.shake(260, 0.011);
    this.spawnShockwave(this.px, this.py, PALETTE.violet, 20, 420, 0.58);
    this.spawnShockwave(this.px, this.py, PALETTE.cyan, 14, 240, 0.36);
    this.spawnBurst(this.px, this.py, PALETTE.violet, 26, 260);
    // Push & stun nearby enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 290) {
        e.vx += (dx / d) * 340;
        e.vy += (dy / d) * 340;
        e.stunTimer = Math.max(e.stunTimer ?? 0, 1.1);
      }
    }
    this.showToast('OVERCLOCK ENGAGED!', '#B54CFF', 1.8);
    this.emitHud();
  }

  skipDraftForShards(): void {
    if (this.phase !== 'draft') return;
    vaultAudio.playShardPickup(6);
    const gain = 25 + this.runState.wave * 3;
    this.runState.shardsRun += gain;
    this.arena.hideDraftBeacons();
    this.draftChoices = [];
    this.showToast(`SKIPPED · +${gain} ◆`, '#FFB020', 1.6);
    this.beginCombatWave(this.runState.wave + 1);
  }

  takeBloodDeal(): void {
    if (this.phase !== 'draft' || this.runState.bloodDealUsedThisDraft || this.hp <= 36) return;
    this.runState.bloodDealUsedThisDraft = true;
    this.hp = Math.max(10, this.hp - 30);
    vaultAudio.playCardPick('cursed');
    this.cameras.main.shake(180, 0.009);
    this.spawnShockwave(this.px, this.py, PALETTE.crimson, 20, 260, 0.42);
    // Upgrade draft choices into guaranteed Mythic + Cursed chaos!
    const profile = this.persistence.getProfile();
    this.draftChoices = rollDraftChoices({
      wave: this.runState.wave + 3,
      mythicTuningLevel: profile.upgrades.mythicTuning + 4,
      guaranteeMythic: true,
      existingStacks: this.runState.stacks,
      count: 3,
    });
    this.arena.showDraftBeacons(this.draftChoices);
    this.showToast('BLOOD DEAL · -30 HP → MYTHIC ODDS', '#FF2A55', 2.0);
    this.emitHud();
  }

  setMobileInput(partial: Partial<MobileInputState>): void {
    Object.assign(this.mobileInput, partial);
  }

  selectDraftCard(index: number): void {
    if (this.phase !== 'draft') return;
    const card = this.draftChoices[index];
    if (!card) return;

    vaultAudio.playCardPick(card.rarity);
    const prevWeaponName = this.runState.getWeapon().name;
    const res = this.runState.applyCard(card.id);
    const stats = this.runState.computeStats(this.persistence.getProfile());
    this.maxHp = stats.maxHp;
    this.hp = Math.max(1, Math.min(this.maxHp, this.hp + (res.maxHpDelta > 0 ? res.maxHpDelta : 0)));
    this.maxShield = stats.maxShield;
    this.shield = Math.min(this.maxShield, this.shield + Math.max(0, res.maxShieldDelta));

    // Lock-in dopamine juice!
    const col = RARITY_COLORS[card.rarity].num;
    this.spawnShockwave(0, 0, col, 45, 340, 0.52);
    this.spawnBurst(this.px, this.py, col, 18, 220);
    this.cameras.main.shake(140, 0.006);
    this.arena.hideDraftBeacons();

    const toastMsg = res.newSynergy
      ? `⚡ SYNERGY: ${res.newSynergy.title}!`
      : res.weaponChanged
        ? `${card.title} • ${res.newWeapon.name}`
        : `${card.title} LOCKED`;
    if (res.newSynergy) {
      vaultAudio.playCardPick('mythic');
      this.spawnShockwave(this.px, this.py, PALETTE.violet, 20, 440, 0.65);
    } else if (res.weaponChanged && res.newWeapon.name !== prevWeaponName) {
      this.spawnBurst(this.px, this.py, res.newWeapon.colorNum, 16, 200);
    }
    this.showToast(toastMsg, res.newSynergy ? res.newSynergy.colorHex : RARITY_COLORS[card.rarity].hex, res.newSynergy ? 2.6 : 1.9);

    this.syncOrbitalSprites();
    this.draftChoices = [];
    this.beginCombatWave(this.runState.wave + 1);
  }

  rerollDraft(): void {
    if (this.phase !== 'draft' || this.runState.rerolls <= 0) return;
    vaultAudio.playUiClick();
    this.runState.rerolls -= 1;
    this.rollAndShowDraft();
  }

  rerollDraftWithAd(): void {
    if (this.phase !== 'draft' || this.runState.draftAdRerollUsed) return;
    crazyGames.requestRewardedAd(
      () => {
        this.runState.draftAdRerollUsed = true;
        this.rollAndShowDraft();
        this.showToast('BONUS REROLL!', '#00E5FF', 1.4);
      },
      () => {
        this.showToast('AD UNAVAILABLE', '#FFB020', 1.4);
        this.emitHud();
      },
    );
  }

  chooseAscend(): void {
    if (this.phase !== 'boss_choice') return;
    vaultAudio.playCardPick('mythic');
    this.finishRun(true);
  }

  chooseEndless(): void {
    if (this.phase !== 'boss_choice') return;
    vaultAudio.playUiClick();
    this.runState.isEndless = true;
    this.showToast('PICK 1 LAST CARD · THEN HELLSTORM', '#FF2A55', 2.4);
    this.openDraft();
  }

  // --- Wave & Combat Orchestration ---

  private applyHeatPhaseForWave(wave: number): void {
    const heat = getHeatPhaseForWave(wave);
    this.arena.setHeatPhase(heat);
    if (heat.id !== this.currentHeatId) {
      this.currentHeatId = heat.id;
      this.vignette.setAlpha(0);
      this.spawnShockwave(0, 0, heat.accentNum, 50, 520, 0.72);
      if (wave > 1) {
        this.showToast(`${heat.label} — ${heat.subtitle}`, heat.accentHex, 2.4);
      }
    }
  }

  private beginCombatWave(waveNum: number): void {
    this.runState.wave = waveNum;
    this.phase = 'combat';
    this.arena.setStartPadVisible(false);
    this.applyHeatPhaseForWave(waveNum);

    const profile = this.persistence.getProfile();
    const stats = this.runState.computeStats(profile);

    // Vault Roulette auto-swaps weapon every wave!
    if (stats.rouletteActive && waveNum > 1) {
      const w = this.runState.rollRouletteWeapon();
      this.showToast(`ROULETTE: ${w.name}`, w.colorHex, 1.8);
    }

    this.spawnQueue = this.buildWaveQueue(waveNum, stats.enemyCountMult);
    this.waveTotalEnemies = this.spawnQueue.length;
    this.waveKilledEnemies = 0;
    this.spawnWaveProps(waveNum);
    this.syncOrbitalSprites();
    this.eventSpawnTimer = waveNum >= 2 ? 4.5 + Math.random() * 2.5 : 999;
    this.lootDroneSpawnedThisWave = false;
    this.zoneSpawnedThisWave = false;
    this.hazardPhaseTimer = 2.6;
    this.hazardActive = false;

    if (waveNum === 10 || waveNum === 9 || waveNum >= 11 || waveNum % 3 === 0) {
      vaultAudio.playBossSpawn();
      this.cameras.main.shake(waveNum >= 11 ? 380 : 260, waveNum >= 11 ? 0.014 : 0.01);
    }

    if (waveNum >= 11) {
      this.hellstormActive = true;
      this.hellstormElapsed = 0;
      this.hellstormFireTimer = 0.25;
      this.hellstormSpawnTimer = 0.8;
      this.hellstormAngle = 0;
      this.hellstormShardAccum = 0;
      this.spawnShockwave(0, 0, PALETTE.crimson, 40, 620, 0.85);
      this.showToast('IMPOSSIBLE PROTOCOL — GOOD LUCK.', '#FF2A55', 3.0);
    } else {
      this.hellstormActive = false;
    }

    crazyGames.gameplayStart();
    this.emitHud();
  }

  private buildWaveQueue(wave: number, enemyCountMult: number): SpawnTicket[] {
    const queue: SpawnTicket[] = [];
    const lateSurge = wave >= 5 ? (wave - 4) * 1.25 : 0;
    const baseCount = Math.round((6 + wave * 2.9 + lateSurge) * enemyCountMult);
    const gatePick = (i: number) => (i + Math.floor(Math.random() * 2)) % 4;

    let t = 0.2;
    for (let i = 0; i < baseCount; i++) {
      let kind: EnemyKind = 'striker';
      const r = Math.random();
      if (wave >= 5 && r < 0.1) kind = 'medic';
      else if (wave >= 4 && r < 0.22) kind = 'shieldbearer';
      else if (wave >= 3 && r < 0.34) kind = 'kamikaze';
      else if (wave >= 2 && r < 0.45) kind = 'splitter';
      else if (wave >= 5 && r < 0.6) kind = 'splicer';
      else if (wave >= 3 && r < 0.74) kind = 'bruiser';
      else if (wave >= 2 && r < 0.89) kind = 'rifleman';
      else kind = 'striker';

      queue.push({ kind, gateIndex: gatePick(i), delay: t });
      t += Math.max(0.22, 0.88 - wave * 0.055);
    }

    // Wave 3 & 6: Mini-bosses; Wave 9: CORE WARDEN titan; Wave 10: MIRROR SELF (your exact build!)
    if (wave === 3 || wave === 6 || (wave > 10 && wave % 3 === 0 && wave % 5 !== 0)) {
      const names = ['GATE ENFORCER', 'VOLT RAVAGER', 'VOID ARBITER', 'OMEGA SENTINEL'];
      const name = names[Math.min(names.length - 1, Math.floor(wave / 3) - 1)];
      queue.unshift({
        kind: 'miniboss',
        gateIndex: Math.floor(Math.random() * 4),
        delay: 0.55,
        name,
      });
    } else if (wave === 9) {
      queue.unshift({
        kind: 'boss',
        gateIndex: 0,
        delay: 0.65,
        name: 'CORE WARDEN',
      });
    }

    // Wave 11+: IMPOSSIBLE PROTOCOL bullet storm starts with 4 flankers & never stops!
    if (wave >= 11) {
      queue.length = 0;
      for (let i = 0; i < 4; i++) {
        queue.push({ kind: i % 2 === 0 ? 'rifleman' : 'splicer', gateIndex: i, delay: 0.3 + i * 0.2 });
      }
      return queue;
    }

    // Wave 10: FIGHT YOURSELF — exact mirror clone of your build!
    if (wave === 10) {
      queue.length = 0;
      const wName = this.runState.getWeapon().name;
      queue.push({
        kind: 'mirror',
        gateIndex: 0,
        delay: 0.75,
        name: `MIRROR SELF · ${wName}`,
      });
    }

    // Sort by spawn delay
    queue.sort((a, b) => a.delay - b.delay);
    return queue;
  }

  private getEnemyDamageScale(wave: number): number {
    if (wave <= 2) return 1 + (wave - 1) * 0.14;
    return 1 + (wave - 1) * 0.22 + Math.pow(Math.max(0, wave - 4), 1.32) * 0.1;
  }

  private captureMirrorBuild(): MirrorBuild {
    const profile = this.persistence.getProfile();
    const stats = this.runState.computeStats(profile);
    const w = this.runState.getWeapon();
    const rawBulletDmg = w.damage * stats.damageMult;
    const hasGlass = this.runState.getStack('glass_cannon') > 0;
    // Balanced so your broken build hits scary hard without unfair instant one-shots
    const mirrorDmg = Math.max(10, Math.min(30, Math.round(rawBulletDmg * 0.24)));
    const mirrorFireRate = Math.max(1.2, Math.min(4.8, w.fireRate * stats.fireRateMult * 0.52));
    return {
      weaponName: w.name,
      weaponColorNum: w.colorNum,
      pellets: Math.max(1, Math.min(5, w.pellets)),
      spreadRad: Math.max(0.05, w.spreadRad),
      fireRate: mirrorFireRate,
      bulletSpeed: Math.max(300, Math.min(500, Math.round(w.projectileSpeed * 0.54))),
      bulletRadius: Math.max(6.5, Math.min(10.5, w.bulletRadius * stats.bulletScale)),
      bulletScale: Math.max(0.9, Math.min(1.5, stats.bulletScale)),
      damage: mirrorDmg,
      moveSpeed: Math.max(195, Math.min(380, Math.round(stats.moveSpeed * 0.92))),
      dashDistance: Math.max(145, Math.min(270, Math.round(stats.dashDistance * 0.92))),
      dashCooldown: Math.max(1.4, Math.min(3.2, stats.dashCooldown * 1.65)),
      dashShieldGain: Math.min(42, Math.round(stats.dashShieldGain * 0.65)),
      hasGlassCannon: hasGlass,
    };
  }

  private spawnEnemy(kind: EnemyKind, gateIndex: number, name?: string): void {
    const g = SPAWN_GATES[gateIndex];
    this.arena.triggerGateTelegraph(gateIndex);
    const sx = g.x + g.nx * 36 + (Math.random() - 0.5) * 26;
    const sy = g.y + g.ny * 36 + (Math.random() - 0.5) * 26;
    const wave = this.runState.wave;
    const stats = this.runState.computeStats(this.persistence.getProfile());
    const scaleHp = wave <= 2 ? 1 + (wave - 1) * 0.22 : Math.pow(1.25, wave - 1);
    const scaleDmg = this.getEnemyDamageScale(wave);

    let tex = 'enemy_striker';
    let radius = 16;
    let maxHp = Math.round(44 * scaleHp);
    let speed = 158 + Math.min(115, wave * 9);
    let damage = Math.round(12 * scaleDmg);
    let shardValue = 2;
    let barW = 32;
    let mirrorBuild: MirrorBuild | undefined;

    if (kind === 'rifleman') {
      tex = 'enemy_rifleman';
      radius = 18;
      maxHp = Math.round(54 * scaleHp);
      speed = 102 + Math.min(58, wave * 4.5);
      damage = Math.round(13 * scaleDmg);
      shardValue = 3;
    } else if (kind === 'bruiser') {
      tex = 'enemy_bruiser';
      radius = 25;
      maxHp = Math.round(124 * scaleHp);
      speed = 90 + Math.min(48, wave * 3.5);
      damage = Math.round(19 * scaleDmg);
      shardValue = 5;
      barW = 46;
    } else if (kind === 'splicer') {
      tex = 'enemy_splicer';
      radius = 17;
      maxHp = Math.round(66 * scaleHp);
      speed = 205 + Math.min(95, wave * 6.5);
      damage = Math.round(15 * scaleDmg);
      shardValue = 4;
    } else if (kind === 'shieldbearer') {
      tex = 'enemy_shieldbearer';
      radius = 23;
      maxHp = Math.round(135 * scaleHp);
      speed = 86 + Math.min(44, wave * 3);
      damage = Math.round(17 * scaleDmg);
      shardValue = 6;
      barW = 46;
    } else if (kind === 'splitter') {
      tex = 'enemy_splitter';
      radius = 19;
      maxHp = Math.round(78 * scaleHp);
      speed = 118 + Math.min(60, wave * 4);
      damage = Math.round(14 * scaleDmg);
      shardValue = 5;
      barW = 38;
    } else if (kind === 'kamikaze') {
      tex = 'enemy_kamikaze';
      radius = 16;
      maxHp = Math.round(42 * scaleHp);
      speed = 225 + Math.min(85, wave * 5);
      damage = Math.round(28 * scaleDmg);
      shardValue = 4;
    } else if (kind === 'medic') {
      tex = 'enemy_medic';
      radius = 18;
      maxHp = Math.round(72 * scaleHp);
      speed = 108 + Math.min(42, wave * 3);
      damage = Math.round(10 * scaleDmg);
      shardValue = 6;
      barW = 36;
    } else if (kind === 'loot_drone') {
      tex = 'loot_drone';
      radius = 20;
      maxHp = Math.round(95 * Math.pow(1.18, wave - 1));
      speed = 240;
      damage = 0;
      shardValue = 50;
      barW = 48;
      this.showToast('GOLD DRONE! SHOOT FOR +50◆ & REROLL', '#FFB020', 2.4);
    } else if (kind === 'miniboss') {
      tex = 'enemy_bruiser';
      radius = 34;
      maxHp = Math.round(460 * scaleHp * stats.bossHpMult);
      speed = 112 + Math.min(48, wave * 3.5);
      damage = Math.round(22 * scaleDmg);
      shardValue = 20;
      barW = 64;
    } else if (kind === 'boss') {
      tex = 'enemy_boss';
      radius = 48;
      const endlessBossMult = wave > 10 ? Math.pow(1.2, wave - 10) : 1;
      maxHp = Math.round(2400 * stats.bossHpMult * endlessBossMult);
      speed = 98;
      damage = Math.round(22 * Math.min(2.0, scaleDmg * 0.65));
      shardValue = 55;
      barW = 90;
    } else if (kind === 'mirror') {
      mirrorBuild = this.captureMirrorBuild();
      tex = 'clone_unit';
      radius = 31;
      const endlessMult = wave > 10 ? Math.pow(1.24, wave - 10) : 1;
      const glassMult = mirrorBuild.hasGlassCannon ? 0.8 : 1.0;
      maxHp = Math.round(
        Math.max(1900, (this.maxHp + this.maxShield) * 14.5) * stats.bossHpMult * endlessMult * glassMult,
      );
      speed = mirrorBuild.moveSpeed;
      damage = mirrorBuild.damage;
      shardValue = 80;
      barW = 70;
      this.showToast(`MIRROR PROTOCOL · ${mirrorBuild.weaponName}`, '#B54CFF', 2.6);
    }

    const sprite = this.add.image(sx, sy, tex).setDepth(kind === 'boss' || kind === 'mirror' ? 12 : 10);
    if (kind === 'miniboss') {
      sprite.setScale(1.42).setTint(PALETTE.violet);
    } else if (kind === 'mirror') {
      sprite.setScale(1.32);
    }

    const hpBarBg = this.add
      .rectangle(sx, sy - radius - 10, barW, 5, 0x0b0f17, 0.85)
      .setDepth(14)
      .setVisible(kind !== 'boss' && kind !== 'mirror');
    const hpBarFill = this.add
      .rectangle(sx, sy - radius - 10, barW, 5, kind === 'miniboss' ? PALETTE.violet : PALETTE.crimson, 0.95)
      .setDepth(15)
      .setVisible(kind !== 'boss' && kind !== 'mirror');

    const telegraph =
      kind === 'rifleman' ||
      kind === 'miniboss' ||
      kind === 'boss' ||
      kind === 'mirror' ||
      kind === 'medic' ||
      kind === 'kamikaze'
        ? this.add.graphics().setDepth(4)
        : undefined;

    this.spawnShockwave(
      sx,
      sy,
      kind === 'mirror' ? PALETTE.violet : PALETTE.crimson,
      10,
      radius * (kind === 'mirror' ? 3.5 : 2.2),
      0.38,
    );

    this.enemies.push({
      sprite,
      hpBarBg,
      hpBarFill,
      telegraph,
      kind,
      name,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius,
      hp: maxHp,
      maxHp,
      speed,
      damage,
      shardValue,
      attackTimer: kind === 'mirror' ? 0.9 : 1.0 + Math.random() * 0.8,
      telegraphTimer: 0,
      aimAngle: 0,
      hitFlash: 0,
      phase: 1,
      spinAngle: 0,
      stunTimer: 0,
      facingAngle: Math.atan2(this.py - sy, this.px - sx),
      fuseTimer: kind === 'kamikaze' ? 4.8 : undefined,
      healTarget: null,
      mirror: mirrorBuild,
      dashTimer: 0,
      dashCdTimer: mirrorBuild ? mirrorBuild.dashCooldown * 0.8 : 0,
      dashDirX: 0,
      dashDirY: 0,
      strafeSign: Math.random() < 0.5 ? 1 : -1,
      ghostTimer: 0,
    });
  }

  private openDraft(): void {
    this.runState.bloodDealUsedThisDraft = false;
    this.phase = 'draft';
    this.rollAndShowDraft();
  }

  private rollAndShowDraft(): void {
    const profile = this.persistence.getProfile();
    const guaranteeMythic = this.runState.consumeTitanBountyMythic();
    this.draftChoices = rollDraftChoices({
      wave: this.runState.wave,
      mythicTuningLevel: profile.upgrades.mythicTuning,
      guaranteeMythic,
      existingStacks: this.runState.stacks,
      count: 3,
    });
    this.arena.showDraftBeacons(this.draftChoices);
    this.emitHud();
  }

  private finishRun(isVictoryAscend: boolean): void {
    const bonusShards = isVictoryAscend ? 80 : 0;
    const totalRunShards = this.runState.shardsRun + bonusShards;
    const stats = this.persistence.recordRunEnd({
      waveReached: this.runState.wave,
      kills: this.runState.kills,
      shardsEarned: totalRunShards,
      clearedWave10: this.runState.wave10Cleared || isVictoryAscend,
      wave10TimeSec: this.runState.wave10TimeSec,
    });

    if (stats.newHighWave || isVictoryAscend) {
      crazyGames.happytime();
    }

    this.summary = {
      waveReached: this.runState.wave,
      kills: this.runState.kills,
      shardsEarned: totalRunShards,
      shardsBanked: this.persistence.getProfile().coreShards,
      durationSec: this.runState.runTimeSec,
      newHighWave: stats.newHighWave,
      newBestTime: stats.newBestTime,
      auraUnlocked: stats.auraUnlocked,
      canRevive: !isVictoryAscend && !this.runState.reviveUsed && crazyGames.canShowRewarded(),
      isVictoryAscend,
      activeCards: this.runState.getActiveCardsList(),
    };
    this.phase = 'gameover';
    crazyGames.gameplayStop();
    this.emitHud();
  }

  private refreshPlayerAura(): void {
    const tier = this.persistence.getProfile().bestAuraTier;
    if (tier <= 0) {
      this.playerAura.setVisible(false);
    } else {
      const color = tier === 1 ? PALETTE.cyan : tier === 2 ? PALETTE.amber : PALETTE.violet;
      this.playerAura.setVisible(true).setStrokeStyle(tier >= 3 ? 3 : 2, color, 0.72);
    }
  }

  // --- Main Update Loop ---

  update(_time: number, deltaMs: number): void {
    const rawDt = Math.min(0.05, deltaMs / 1000);
    if (this.phase === 'paused') return;

    // Brief hitstop freeze for juicy heavy kills!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      return;
    }

    const dt = this.slowMoTimer > 0 ? rawDt * 0.36 : rawDt;
    if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);

    if (this.toastTimer > 0) {
      this.toastTimer -= rawDt;
      if (this.toastTimer <= 0) this.toastText = null;
    }

    const isBossActive = this.enemies.some((e) => e.kind === 'boss' || e.kind === 'miniboss' || e.kind === 'mirror');
    this.arena.update(dt, isBossActive);
    this.updateShockwaves(dt);

    if (this.phase === 'title') {
      // Gentle living vault camera orbit feel on title screen
      this.playerSprite.setPosition(0, 155);
      this.playerSprite.setRotation(-Math.PI / 2 + Math.sin(_time * 0.0012) * 0.3);
      this.playerGlow.setPosition(0, 155);
      this.playerAura.setPosition(0, 155);
      return;
    }

    if (this.phase === 'prep') {
      this.updatePlayerMovement(dt, false);
      const distToPad = Math.hypot(this.px, this.py - 155);
      if (distToPad > 56) this.leftStartPadInPrep = true;
      if (!this.kioskOpen && this.leftStartPadInPrep && distToPad < 32) {
        this.beginCombatWave(1);
        return;
      }
      this.runState.runTimeSec += dt;
      this.syncHudThrottled(rawDt);
      return;
    }

    if (this.phase === 'combat') {
      this.runState.runTimeSec += dt;
      if (this.ultTimer > 0) this.ultTimer = Math.max(0, this.ultTimer - dt);
      if (this.stormBladeTimer > 0) this.stormBladeTimer = Math.max(0, this.stormBladeTimer - dt);
      this.updateSpawning(dt);
      if (this.hellstormActive) {
        this.updateHellstorm(dt);
      }
      this.updatePlayerMovement(dt, true);
      this.updatePlayerFiring(dt);
      this.updateOrbitals(dt);
      this.updateMines(dt);
      this.updateWells(dt);
      this.updateProps(dt);
      this.updateHazardBeams(dt);
      this.updateMidWaveEvents(dt);
      this.updateEnemies(dt);
      this.updateBullets(dt);
      this.updateShards(dt);
      this.updateLightningFx(dt);
      if (!this.hellstormActive) {
        this.checkWaveClear();
      }

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 0;
      }
    } else if (this.phase === 'wave_clear') {
      this.beamGfx.clear();
      this.fxGfx.clear();
      this.updatePlayerMovement(dt, false);
      this.updateOrbitals(dt);
      this.updateShards(rawDt * 1.4, true);
      this.waveClearDelay -= rawDt;
      if (this.waveClearDelay <= 0) {
        if (this.runState.wave === 10 && !this.runState.isEndless) {
          this.phase = 'boss_choice';
          crazyGames.gameplayStop();
          this.emitHud();
        } else {
          this.openDraft();
        }
      }
    }

    this.syncHudThrottled(rawDt);
  }

  private updateHellstorm(dt: number): void {
    this.hellstormElapsed += dt;
    this.hellstormAngle += dt * (1.7 + Math.min(3.0, this.hellstormElapsed * 0.14));

    // Award +3 Core Shards per second survived in the impossible finale!
    this.hellstormShardAccum += dt * 3;
    if (this.hellstormShardAccum >= 1) {
      const gain = Math.floor(this.hellstormShardAccum);
      this.hellstormShardAccum -= gain;
      this.runState.shardsRun += gain;
    }

    // Cap active enemy bullets so the screen looks completely flooded at smooth 60fps
    let enemyBulletCount = 0;
    for (const b of this.bullets) {
      if (!b.fromPlayer) enemyBulletCount += 1;
    }

    // Escalating spiral bullet storm from all 4 outer gates + central monolith!
    this.hellstormFireTimer -= dt;
    if (this.hellstormFireTimer <= 0) {
      const t = this.hellstormElapsed;
      // Tightens rapidly from 0.36s down to 0.12s!
      this.hellstormFireTimer = Math.max(0.12, 0.36 - t * 0.015);
      const dmg = Math.round(20 + t * 2.4);
      const spd = 250 + Math.min(240, t * 14);

      if (enemyBulletCount < 275) {
        // 1. Central monolith spinning bullet spiral (6 → 12 arms over time)
        const arms = t >= 10 ? 12 : t >= 5 ? 9 : 6;
        for (let k = 0; k < arms; k++) {
          const a = this.hellstormAngle + (k * Math.PI * 2) / arms;
          const col = k % 3 === 0 ? PALETTE.crimson : k % 3 === 1 ? PALETTE.violet : PALETTE.amber;
          this.fireEnemyBullet(Math.cos(a) * 58, Math.sin(a) * 58, a, spd, dmg, 7.2, col);
        }

        // 2. All 4 outer vault gates flash & fire sweeping crossfire volleys
        const gateIdx = Math.floor(this.hellstormElapsed * 4) % 4;
        for (let g = 0; g < 4; g++) {
          const gate = SPAWN_GATES[g];
          if (g === gateIdx || t >= 6) {
            this.arena.triggerGateTelegraph(g);
            const aim = Math.atan2(this.py - gate.y, this.px - gate.x);
            const fan = t >= 8 ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.24, 0, 0.24];
            for (const off of fan) {
              this.fireEnemyBullet(
                gate.x + gate.nx * 24,
                gate.y + gate.ny * 24,
                aim + off,
                spd + 75,
                dmg,
                7,
                PALETTE.crimson,
              );
            }
          }
        }
      }
    }

    // Never-ending reinforcements keep pouring from all 4 gates so it's truly impossible!
    this.hellstormSpawnTimer -= dt;
    if (this.hellstormSpawnTimer <= 0 && this.enemies.length < 22) {
      this.hellstormSpawnTimer = Math.max(0.45, 1.3 - this.hellstormElapsed * 0.04);
      const g = Math.floor(Math.random() * 4);
      const r = Math.random();
      const kind: EnemyKind = r < 0.45 ? 'rifleman' : r < 0.78 ? 'splicer' : 'bruiser';
      this.spawnEnemy(kind, g);
    }
  }

  private updateSpawning(dt: number): void {
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      this.spawnQueue[i].delay -= dt;
      if (this.spawnQueue[i].delay <= 0) {
        const ticket = this.spawnQueue.splice(i, 1)[0];
        this.spawnEnemy(ticket.kind, ticket.gateIndex, ticket.name);
      }
    }
  }

  private updatePlayerMovement(dt: number, allowDashEffects: boolean): void {
    const profile = this.persistence.getProfile();
    const stats = this.runState.computeStats(profile);

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dashCooldownTimer > 0) this.dashCooldownTimer -= dt;
    if (this.killHasteTimer > 0) this.killHasteTimer -= dt;

    // Input direction
    let ix = 0;
    let iy = 0;
    if (this.keys) {
      if (this.keys.a.isDown || this.keys.left.isDown) ix -= 1;
      if (this.keys.d.isDown || this.keys.right.isDown) ix += 1;
      if (this.keys.w.isDown || this.keys.up.isDown) iy -= 1;
      if (this.keys.s.isDown || this.keys.down.isDown) iy += 1;
    }
    if (Math.hypot(this.mobileInput.moveX, this.mobileInput.moveY) > 0.1) {
      ix = this.mobileInput.moveX;
      iy = this.mobileInput.moveY;
    }
    const ilen = Math.hypot(ix, iy);
    if (ilen > 1) {
      ix /= ilen;
      iy /= ilen;
    }

    const hasteMult = (this.killHasteTimer > 0 ? 1 + stats.killHasteStrength : 1) * (this.ultTimer > 0 ? 1.35 : 1);
    const speed = stats.moveSpeed * hasteMult;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = stats.dashDistance / 0.16;
      this.pvx = this.dashDirX * dashSpeed;
      this.pvy = this.dashDirY * dashSpeed;
      if (allowDashEffects) {
        this.ghostTimer -= dt;
        if (this.ghostTimer <= 0) {
          this.ghostTimer = 0.032;
          const g = this.add
            .image(this.px, this.py, 'player_unit')
            .setRotation(this.playerAngle)
            .setAlpha(0.45)
            .setTint(PALETTE.cyan)
            .setDepth(8);
          this.tweens.add({ targets: g, alpha: 0, duration: 190, onComplete: () => g.destroy() });
        }
      }
    } else if (ilen > 0.05) {
      const accel = stats.slipperyDrag > 1000 ? 18 : 6.2;
      this.pvx = Phaser.Math.Linear(this.pvx, ix * speed, Math.min(1, accel * dt));
      this.pvy = Phaser.Math.Linear(this.pvy, iy * speed, Math.min(1, accel * dt));
    } else {
      const drag = stats.slipperyDrag * dt;
      const vlen = Math.hypot(this.pvx, this.pvy);
      if (vlen <= drag) {
        this.pvx = 0;
        this.pvy = 0;
      } else {
        const s = (vlen - drag) / vlen;
        this.pvx *= s;
        this.pvy *= s;
      }
    }

    this.px += this.pvx * dt;
    this.py += this.pvy * dt;

    // Resolve collisions cleanly against octagonal arena, monolith & steel covers
    const res = this.resolveArenaCollision(this.px, this.py, 17);
    this.px = res.x;
    this.py = res.y;

    // Aiming (Auto-Aim with priority, range, LOS, lead prediction & smoothing vs Manual crosshair)
    const aim = profile.aimSettings;
    const useAutoAim = profile.autoFire && !this.pointerDown && !this.mobileInput.aimActive;
    this.lockedTarget = null;
    if (this.isTouchDevice && this.mobileInput.aimActive) {
      this.playerAngle = Math.atan2(this.mobileInput.aimY, this.mobileInput.aimX);
    } else if (useAutoAim && this.enemies.length > 0) {
      const target = this.findAutoAimTarget(this.px, this.py, aim.priority, aim.range);
      if (target) {
        this.lockedTarget = target;
        let tx = target.x;
        let ty = target.y;
        if (aim.leadTargets) {
          const w = this.runState.getWeapon();
          const tHit = Math.min(0.45, Math.hypot(tx - this.px, ty - this.py) / Math.max(200, w.projectileSpeed));
          tx += target.vx * tHit * 0.72;
          ty += target.vy * tHit * 0.72;
        }
        const desiredAngle = Math.atan2(ty - this.py, tx - this.px);
        if (aim.smoothing >= 0.96) {
          this.playerAngle = desiredAngle;
        } else {
          // Smooth angular turn scaled by user's sensitivity slider (0.2 = silky, 1.0 = instant snap)
          const turnSpeed = (4 + aim.smoothing * 22) * dt;
          this.playerAngle = Phaser.Math.Angle.RotateTo(this.playerAngle, desiredAngle, turnSpeed);
        }
      }
    } else {
      this.playerAngle = Math.atan2(this.pointerWorld.y - this.py, this.pointerWorld.x - this.px);
    }

    this.drawAimReticle(dt, useAutoAim, aim.showReticle, aim.range);

    this.playerSprite.setPosition(this.px, this.py).setRotation(this.playerAngle);
    this.playerSprite.setAlpha(this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0 ? 0.52 : 1);
    this.playerGlow.setPosition(this.px, this.py);
    this.playerAura.setPosition(this.px, this.py);
    const w = this.runState.getWeapon();
    this.playerGlow.setTint(w.colorNum);
  }

  private drawAimReticle(dt: number, isAuto: boolean, showReticle: boolean, range: number): void {
    this.reticleGfx.clear();
    if (!showReticle || (this.phase !== 'combat' && this.phase !== 'prep')) return;
    this.reticleSpin += dt * 2.4;

    if (isAuto) {
      if (this.aimSettingsOpen && this.phase === 'combat') {
        // Preview range ring while adjusting range slider!
        this.reticleGfx.lineStyle(1.5, PALETTE.cyan, 0.25);
        this.reticleGfx.strokeCircle(this.px, this.py, range);
      }
      const t = this.lockedTarget;
      if (!t) return;
      // Subtle cyan lock line & rotating corner brackets on locked enemy
      this.reticleGfx.lineStyle(1.2, PALETTE.cyan, 0.22);
      this.reticleGfx.beginPath();
      this.reticleGfx.moveTo(this.px + Math.cos(this.playerAngle) * 26, this.py + Math.sin(this.playerAngle) * 26);
      this.reticleGfx.lineTo(t.x, t.y);
      this.reticleGfx.strokePath();

      const rr = t.radius + 9 + Math.sin(this.reticleSpin * 2) * 2;
      this.reticleGfx.lineStyle(2.2, PALETTE.cyan, 0.9);
      for (let i = 0; i < 4; i++) {
        const a = this.reticleSpin * 0.6 + (i * Math.PI) / 2;
        this.reticleGfx.beginPath();
        this.reticleGfx.arc(t.x, t.y, rr, a - 0.34, a + 0.34);
        this.reticleGfx.strokePath();
      }
    } else if (!this.isTouchDevice) {
      // Crisp Amber precision manual crosshair at mouse position
      const mx = this.pointerWorld.x;
      const my = this.pointerWorld.y;
      this.reticleGfx.lineStyle(2, PALETTE.amber, 0.92);
      this.reticleGfx.strokeCircle(mx, my, 9);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        this.reticleGfx.beginPath();
        this.reticleGfx.moveTo(mx + Math.cos(a) * 12, my + Math.sin(a) * 12);
        this.reticleGfx.lineTo(mx + Math.cos(a) * 18, my + Math.sin(a) * 18);
        this.reticleGfx.strokePath();
      }
      this.reticleGfx.fillStyle(PALETTE.amber, 1);
      this.reticleGfx.fillCircle(mx, my, 2);
    }
  }

  private tryDash(): void {
    if (this.dashCooldownTimer > 0 || this.dashTimer > 0) return;
    const stats = this.runState.computeStats(this.persistence.getProfile());

    let dx = 0;
    let dy = 0;
    if (this.keys) {
      if (this.keys.a.isDown || this.keys.left.isDown) dx -= 1;
      if (this.keys.d.isDown || this.keys.right.isDown) dx += 1;
      if (this.keys.w.isDown || this.keys.up.isDown) dy -= 1;
      if (this.keys.s.isDown || this.keys.down.isDown) dy += 1;
    }
    if (Math.hypot(this.mobileInput.moveX, this.mobileInput.moveY) > 0.1) {
      dx = this.mobileInput.moveX;
      dy = this.mobileInput.moveY;
    }
    const len = Math.hypot(dx, dy);
    if (len > 0.05) {
      this.dashDirX = dx / len;
      this.dashDirY = dy / len;
    } else {
      this.dashDirX = Math.cos(this.playerAngle);
      this.dashDirY = Math.sin(this.playerAngle);
    }

    this.dashTimer = 0.16;
    this.dashCooldownTimer = stats.dashCooldown;
    this.invulnTimer = Math.max(this.invulnTimer, 0.24);
    vaultAudio.playDash();
    this.spawnShockwave(this.px, this.py, PALETTE.cyan, 10, 56, 0.24);

    if (stats.dashShieldGain > 0) {
      this.shield = Math.min(this.maxShield, this.shield + stats.dashShieldGain);
      this.spawnBurst(this.px, this.py, PALETTE.amber, 7, 130);
    }

    // DASH NOVA: drop a glowing pulse mine at dash start!
    if (stats.dashNovaLevel > 0) {
      this.spawnPulseMine(this.px, this.py, stats.dashNovaLevel);
    }
    // STORM BLADES synergy: dashing supercharges orbital saws!
    if (this.runState.hasSynergy('storm_blades')) {
      this.stormBladeTimer = 2.8;
      this.spawnShockwave(this.px, this.py, PALETTE.violet, 14, 96, 0.28);
    }
  }

  private updatePlayerFiring(dt: number): void {
    this.fireCooldown -= dt;
    const profile = this.persistence.getProfile();
    const shouldFire =
      this.pointerDown ||
      this.mobileInput.fireHeld ||
      (profile.autoFire && this.lockedTarget !== null);
    if (!shouldFire || this.fireCooldown > 0) return;

    const stats = this.runState.computeStats(profile);
    const w = this.runState.getWeapon();
    const ultRofMult = this.ultTimer > 0 ? 2.1 : 1;
    this.fireCooldown = 1 / (w.fireRate * stats.fireRateMult * ultRofMult);
    this.shotCounter += 1;

    // SINGULARITY: every 6th shot drops a gravity well at the locked target / aim direction!
    if (stats.singularityLevel > 0 && this.shotCounter % 6 === 0) {
      const dist = this.lockedTarget ? Math.min(340, Math.hypot(this.lockedTarget.x - this.px, this.lockedTarget.y - this.py)) : 220;
      const wx = this.px + Math.cos(this.playerAngle) * dist;
      const wy = this.py + Math.sin(this.playerAngle) * dist;
      const clamped = this.resolveArenaCollision(wx, wy, 20);
      this.spawnGravityWell(clamped.x, clamped.y, stats.singularityLevel, w.damage * stats.damageMult);
    }

    const cosA = Math.cos(this.playerAngle);
    const sinA = Math.sin(this.playerAngle);
    const muzzleX = this.px + cosA * 24;
    const muzzleY = this.py + sinA * 24;
    const perpX = -sinA;
    const perpY = cosA;
    const count = w.pellets;
    const totalBounces = (w.bounces ?? 0) + stats.bonusBounces;
    const splashR = w.splashRadius ?? 0;

    for (let i = 0; i < count; i++) {
      let sx = muzzleX;
      let sy = muzzleY;
      let offset = 0;
      if (count === 1) {
        offset = (Math.random() - 0.5) * w.spreadRad;
      } else if (count === 2) {
        // Dual guns fire crisp parallel twin barrels straight into the target!
        const side = i === 0 ? -1 : 1;
        sx += perpX * side * 6;
        sy += perpY * side * 6;
        offset = (Math.random() - 0.5) * 0.025;
      } else {
        offset = ((i / (count - 1)) - 0.5) * w.spreadRad * 1.45 + (Math.random() - 0.5) * 0.02;
      }
      const a = this.playerAngle + offset;
      const sprite = this.add
        .image(sx, sy, 'bullet_pill')
        .setRotation(a)
        .setScale(0.75 * stats.bulletScale, 0.62 * stats.bulletScale)
        .setTint(this.ultTimer > 0 ? PALETTE.violet : w.colorNum)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(11);

      this.bullets.push({
        sprite,
        fromPlayer: true,
        isMini: false,
        x: sx,
        y: sy,
        vx: Math.cos(a) * w.projectileSpeed,
        vy: Math.sin(a) * w.projectileSpeed,
        radius: w.bulletRadius * stats.bulletScale,
        damage: w.damage * stats.damageMult,
        pierce: w.pierce,
        bounces: totalBounces,
        splashRadius: splashR,
        knockback: w.knockback,
        life: totalBounces > 0 ? 2.2 : 1.25,
        hitSet: new Set(),
      });
    }

    // Crisp micro muzzle flash & subtle recoil kick
    this.sparkEmitter.setParticleTint(w.colorNum);
    this.sparkEmitter.emitParticleAt(muzzleX, muzzleY, 2);
    if (w.muzzleKick > 2.2) {
      this.cameras.main.shake(55, 0.0018);
    }
    vaultAudio.playShot(w.soundPitch);
  }

  private updateEnemies(dt: number): void {
    const wave = this.runState.wave;
    const bulletSpeedBonus = Math.min(185, (wave - 1) * 18);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;
      const angleToPlayer = Math.atan2(dy, dx);

      // Visual hit flash decay
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash <= 0) {
          e.sprite.clearTint();
          if (e.kind === 'miniboss') e.sprite.setTint(PALETTE.violet);
        }
      }

      e.telegraph?.clear();

      // EMP / Dash Nova / Overclock stun pauses enemy action cleanly
      if ((e.stunTimer ?? 0) > 0) {
        e.stunTimer = (e.stunTimer ?? 0) - dt;
        e.vx *= Math.max(0, 1 - dt * 8);
        e.vy *= Math.max(0, 1 - dt * 8);
        e.telegraph?.lineStyle(2, PALETTE.cyan, 0.85);
        e.telegraph?.strokeCircle(e.x, e.y, e.radius + 5);
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        const cs = this.resolveArenaCollision(e.x, e.y, e.radius);
        e.x = cs.x;
        e.y = cs.y;
        e.sprite.setPosition(e.x, e.y);
        continue;
      }

      if (e.kind === 'striker') {
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed, dt * 6);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed, dt * 6);
        e.sprite.setRotation(angleToPlayer);
      } else if (e.kind === 'shieldbearer') {
        // Slowly rotates toward player so you can flank behind its cyan energy arc!
        const curFace = e.facingAngle ?? angleToPlayer;
        e.facingAngle = Phaser.Math.Angle.RotateTo(curFace, angleToPlayer, dt * 1.45);
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed, dt * 3.5);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed, dt * 3.5);
        e.sprite.setRotation(e.facingAngle);
      } else if (e.kind === 'splitter') {
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed, dt * 5);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed, dt * 5);
        e.spinAngle += dt * 1.8;
        e.sprite.setRotation(e.spinAngle);
      } else if (e.kind === 'kamikaze') {
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed, dt * 6.5);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed, dt * 6.5);
        e.spinAngle += dt * 5.2;
        e.sprite.setRotation(e.spinAngle);
        e.fuseTimer = (e.fuseTimer ?? 4.8) - dt;
        const pulse = 0.5 + 0.5 * Math.sin(e.spinAngle * 3.5);
        e.telegraph?.lineStyle(2, PALETTE.amber, 0.35 + pulse * 0.45);
        e.telegraph?.strokeCircle(e.x, e.y, 44 + pulse * 14);
        if (dist < 42 || e.fuseTimer <= 0) {
          this.detonateExplosion(e.x, e.y, 108, Math.round(e.damage * 1.4), true, PALETTE.amber);
          this.killEnemy(e, i, true);
          continue;
        }
      } else if (e.kind === 'medic') {
        // Finds wounded non-medic ally and tethers a green heal beam!
        let target: EnemyEntity | null = null;
        let lowestRatio = 0.99;
        for (const ally of this.enemies) {
          if (ally === e || ally.kind === 'medic' || ally.kind === 'loot_drone' || ally.kind === 'kamikaze') continue;
          const ratio = ally.hp / ally.maxHp;
          if (ratio < lowestRatio) {
            lowestRatio = ratio;
            target = ally;
          }
        }
        if (target) {
          const adx = target.x - e.x;
          const ady = target.y - e.y;
          const adist = Math.hypot(adx, ady) || 1;
          const desired = 120;
          const move = adist > desired + 20 ? 1 : adist < desired - 25 ? -0.5 : 0;
          e.vx = Phaser.Math.Linear(e.vx, (adx / adist) * e.speed * move - dirX * 28, dt * 4);
          e.vy = Phaser.Math.Linear(e.vy, (ady / adist) * e.speed * move - dirY * 28, dt * 4);
          target.hp = Math.min(target.maxHp, target.hp + Math.round(target.maxHp * 0.045 * dt + 8 * dt));
          e.telegraph?.lineStyle(3.2, 0x38f2a6, 0.72);
          e.telegraph?.beginPath();
          e.telegraph?.moveTo(e.x, e.y);
          e.telegraph?.lineTo(target.x, target.y);
          e.telegraph?.strokePath();
        } else {
          e.vx = Phaser.Math.Linear(e.vx, -dirX * e.speed * 0.6, dt * 3);
          e.vy = Phaser.Math.Linear(e.vy, -dirY * e.speed * 0.6, dt * 3);
        }
        e.sprite.setRotation(angleToPlayer);
      } else if (e.kind === 'loot_drone') {
        // Races swiftly around the outer vault ring for 9 seconds before escaping!
        e.phase += dt;
        e.spinAngle += dt * 1.45;
        const orbitR = 310;
        const tx = Math.cos(e.spinAngle) * orbitR;
        const ty = Math.sin(e.spinAngle) * orbitR;
        e.vx = (tx - e.x) * 4.2;
        e.vy = (ty - e.y) * 4.2;
        e.sprite.setRotation(Math.atan2(e.vy, e.vx));
        if (Math.random() < 0.35) {
          this.sparkEmitter.setParticleTint(PALETTE.amber);
          this.sparkEmitter.emitParticleAt(e.x, e.y, 1);
        }
        if (e.phase > 9.5) {
          this.showToast('GOLD DRONE ESCAPED', '#9AA7C0', 1.4);
          e.sprite.destroy();
          e.hpBarBg.destroy();
          e.hpBarFill.destroy();
          e.telegraph?.destroy();
          this.enemies.splice(i, 1);
          continue;
        }
      } else if (e.kind === 'rifleman') {
        const desiredDist = 235;
        const moveScale = dist > desiredDist + 25 ? 1 : dist < desiredDist - 35 ? -0.6 : 0;
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed * moveScale, dt * 5);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed * moveScale, dt * 5);
        e.sprite.setRotation(angleToPlayer);

        e.attackTimer -= dt;
        if (e.attackTimer <= 0.45 && e.attackTimer > 0) {
          // Crimson aim telegraph laser!
          e.aimAngle = angleToPlayer;
          e.telegraph?.lineStyle(2, PALETTE.crimson, 0.48 + (0.45 - e.attackTimer));
          e.telegraph?.beginPath();
          e.telegraph?.moveTo(e.x, e.y);
          e.telegraph?.lineTo(e.x + Math.cos(e.aimAngle) * 360, e.y + Math.sin(e.aimAngle) * 360);
          e.telegraph?.strokePath();
        } else if (e.attackTimer <= 0) {
          // Escalate shots & fire rate aggressively on later waves!
          const shots = wave >= 9 ? 5 : wave >= 6 ? 3 : wave >= 3 ? 2 : 1;
          const baseCd = wave >= 9 ? 0.95 : wave >= 6 ? 1.15 : wave >= 3 ? 1.38 : 1.75;
          e.attackTimer = baseCd + Math.random() * 0.35;
          const spreadStep = shots >= 5 ? 0.14 : 0.16;
          const speed = 355 + bulletSpeedBonus;
          for (let s = 0; s < shots; s++) {
            const off = shots === 1 ? 0 : (s - (shots - 1) / 2) * spreadStep;
            this.fireEnemyBullet(e.x, e.y, angleToPlayer + off, speed, e.damage, 6.5, PALETTE.crimson);
          }
        }
      } else if (e.kind === 'bruiser') {
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed, dt * 4);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed, dt * 4);
        e.sprite.setRotation(angleToPlayer);

        // Bruisers start launching heavy amber fan volleys from Wave 4+!
        if (wave >= 4) {
          e.attackTimer -= dt;
          if (e.attackTimer <= 0) {
            e.attackTimer = Math.max(1.35, 2.5 - wave * 0.08) + Math.random() * 0.4;
            const shots = wave >= 7 ? 5 : 3;
            const speed = 275 + bulletSpeedBonus * 0.7;
            for (let s = 0; s < shots; s++) {
              const off = (s - (shots - 1) / 2) * 0.22;
              this.fireEnemyBullet(e.x, e.y, angleToPlayer + off, speed, Math.round(e.damage * 0.85), 8, PALETTE.amber);
            }
            this.spawnShockwave(e.x, e.y, PALETTE.amber, 16, 62, 0.26);
          }
        }
      } else if (e.kind === 'splicer') {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = Math.max(1.1, 1.95 - wave * 0.06) + Math.random() * 0.4;
          const burst = 400 + Math.min(90, wave * 6);
          e.vx = dirX * burst;
          e.vy = dirY * burst;
          this.spawnShockwave(e.x, e.y, PALETTE.violet, 8, 46, 0.25);

          // Splicers shed crisp violet bolts on dash in Waves 5+!
          if (wave >= 5) {
            const boltCount = wave >= 8 ? 4 : 2;
            const speed = 310 + bulletSpeedBonus * 0.75;
            for (let s = 0; s < boltCount; s++) {
              const a = angleToPlayer + (s % 2 === 0 ? 1 : -1) * (0.28 + Math.floor(s / 2) * 0.26);
              this.fireEnemyBullet(e.x, e.y, a, speed, Math.round(e.damage * 0.8), 6.5, PALETTE.violet);
            }
          }
        } else {
          e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed * 0.72, dt * 3.5);
          e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed * 0.72, dt * 3.5);
        }
        e.sprite.setRotation(Math.atan2(e.vy, e.vx));
      } else if (e.kind === 'miniboss') {
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed, dt * 3.5);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed, dt * 3.5);
        e.spinAngle += dt * (1.5 + wave * 0.08);
        e.sprite.setRotation(e.spinAngle);

        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = Math.max(1.15, 2.05 - wave * 0.08);
          const ringCount = wave >= 9 ? 16 : wave >= 6 ? 12 : 8;
          const ringSpeed = 285 + bulletSpeedBonus * 0.65;
          for (let k = 0; k < ringCount; k++) {
            const a = e.spinAngle + (k * Math.PI * 2) / ringCount;
            this.fireEnemyBullet(e.x, e.y, a, ringSpeed, Math.round(e.damage * 0.82), 7.5, PALETTE.violet);
          }
          // Plus aimed crimson burst from Wave 6+!
          if (wave >= 6) {
            for (const spread of [-0.18, 0, 0.18]) {
              this.fireEnemyBullet(e.x, e.y, angleToPlayer + spread, 360 + bulletSpeedBonus * 0.6, e.damage, 7.5, PALETTE.crimson);
            }
          }
          this.spawnShockwave(e.x, e.y, PALETTE.violet, 20, 105, 0.35);
        }
      } else if (e.kind === 'boss') {
        // CORE WARDEN — 2 intense phases!
        const hpRatio = e.hp / e.maxHp;
        if (hpRatio < 0.5 && e.phase === 1) {
          e.phase = 2;
          this.showToast('CORE WARDEN — PHASE 2', '#FF2A55', 2.2);
          this.spawnShockwave(e.x, e.y, PALETTE.crimson, 30, 320, 0.65);
          this.cameras.main.shake(300, 0.012);
          // Summon flank shooters + strikers
          this.spawnEnemy('rifleman', 1);
          this.spawnEnemy('rifleman', 3);
          this.spawnEnemy('splicer', 2);
        }

        const speedBoost = e.phase === 2 ? 1.32 : 1;
        e.vx = Phaser.Math.Linear(e.vx, dirX * e.speed * speedBoost, dt * 2.5);
        e.vy = Phaser.Math.Linear(e.vy, dirY * e.speed * speedBoost, dt * 2.5);
        e.spinAngle += dt * (e.phase === 2 ? 2.4 : 1.15);
        e.sprite.setRotation(e.spinAngle);

        e.attackTimer -= dt;
        if (e.attackTimer <= 0.44 && e.attackTimer > 0) {
          // Telegraph 4-way burst rays
          e.telegraph?.lineStyle(2.5, PALETTE.crimson, 0.55);
          for (let k = 0; k < 4; k++) {
            const a = angleToPlayer + (k * Math.PI) / 2;
            e.telegraph?.beginPath();
            e.telegraph?.moveTo(e.x, e.y);
            e.telegraph?.lineTo(e.x + Math.cos(a) * 320, e.y + Math.sin(a) * 320);
            e.telegraph?.strokePath();
          }
        } else if (e.attackTimer <= 0) {
          e.attackTimer = e.phase === 2 ? 1.12 : 1.62;
          const count = e.phase === 2 ? 18 : 12;
          for (let k = 0; k < count; k++) {
            const a = e.spinAngle + (k * Math.PI * 2) / count;
            this.fireEnemyBullet(e.x, e.y, a, e.phase === 2 ? 360 : 300, e.damage, 8.5, PALETTE.crimson);
          }
          // Targeted fan volley (3 shots P1, 5 shots P2)
          const spreads = e.phase === 2 ? [-0.32, -0.16, 0, 0.16, 0.32] : [-0.2, 0, 0.2];
          for (const spread of spreads) {
            this.fireEnemyBullet(e.x, e.y, angleToPlayer + spread, e.phase === 2 ? 430 : 395, Math.round(e.damage * 1.1), 8.2, PALETTE.amber);
          }
          this.spawnShockwave(e.x, e.y, PALETTE.crimson, 26, 165, 0.36);
        }
      } else if (e.kind === 'mirror' && e.mirror) {
        // MIRROR SELF — fights you with YOUR EXACT drafted weapon, speed, dash & build!
        const mb = e.mirror;
        const hpRatio = e.hp / e.maxHp;
        if (hpRatio < 0.5 && e.phase === 1) {
          e.phase = 2;
          this.showToast('MIRROR SELF — OVERCLOCKED', '#FF2A55', 2.4);
          this.spawnShockwave(e.x, e.y, PALETTE.violet, 26, 320, 0.6);
          this.cameras.main.shake(280, 0.011);
          // Overclock pulse ring!
          for (let k = 0; k < 14; k++) {
            const a = (k * Math.PI * 2) / 14;
            this.fireEnemyBullet(e.x, e.y, a, 320, mb.damage, 8, PALETTE.violet);
          }
          e.strafeSign = -(e.strafeSign ?? 1);
        }

        // Dash logic mirroring your Low-G Thrusters / Kinetic Shield!
        e.dashCdTimer = (e.dashCdTimer ?? 0) - dt;
        if ((e.dashTimer ?? 0) > 0) {
          e.dashTimer = (e.dashTimer ?? 0) - dt;
          const dashSpeed = mb.dashDistance / 0.17;
          e.vx = (e.dashDirX ?? 0) * dashSpeed;
          e.vy = (e.dashDirY ?? 0) * dashSpeed;
          e.ghostTimer = (e.ghostTimer ?? 0) - dt;
          if ((e.ghostTimer ?? 0) <= 0) {
            e.ghostTimer = 0.032;
            const g = this.add
              .image(e.x, e.y, 'clone_unit')
              .setScale(1.32)
              .setRotation(angleToPlayer)
              .setAlpha(0.5)
              .setTint(PALETTE.violet)
              .setDepth(10);
            this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
          }
        } else {
          // Smart tactical strafe keeping mid-range duel distance!
          const desired = 215;
          const radial = dist > desired + 45 ? 0.78 : dist < desired - 55 ? -0.75 : 0;
          const sSign = e.strafeSign ?? 1;
          const tx = -dirY * sSign;
          const ty = dirX * sSign;
          const spd = mb.moveSpeed * (e.phase === 2 ? 1.18 : 1);
          e.vx = Phaser.Math.Linear(e.vx, (dirX * radial + tx * 0.9) * spd, dt * 6);
          e.vy = Phaser.Math.Linear(e.vy, (dirY * radial + ty * 0.9) * spd, dt * 6);

          if ((e.dashCdTimer ?? 0) <= 0) {
            e.dashCdTimer = mb.dashCooldown * (e.phase === 2 ? 0.75 : 1);
            e.dashTimer = 0.17;
            // Dash perpendicular or away from player to flank
            e.strafeSign = -sSign;
            const dAngle = Math.atan2(ty, tx) + (dist < 160 ? Math.PI * 0.3 * sSign : 0);
            e.dashDirX = Math.cos(dAngle);
            e.dashDirY = Math.sin(dAngle);
            this.spawnShockwave(e.x, e.y, PALETTE.violet, 12, 68, 0.25);
            if (mb.dashShieldGain > 0) {
              // Mirrors Kinetic Shield card!
              e.hp = Math.min(e.maxHp, e.hp + mb.dashShieldGain * 2);
              this.spawnBurst(e.x, e.y, PALETTE.amber, 7, 130);
            }
          }
        }

        e.sprite.setRotation(angleToPlayer);

        // Telegraph aim line right before firing your mirrored weapon volley!
        e.attackTimer -= dt;
        const rof = mb.fireRate * (e.phase === 2 ? 1.28 : 1);
        if (e.attackTimer <= 0.22 && e.attackTimer > 0) {
          e.telegraph?.lineStyle(2, PALETTE.crimson, 0.52);
          e.telegraph?.beginPath();
          e.telegraph?.moveTo(e.x, e.y);
          e.telegraph?.lineTo(e.x + Math.cos(angleToPlayer) * 290, e.y + Math.sin(angleToPlayer) * 290);
          e.telegraph?.strokePath();
        } else if (e.attackTimer <= 0) {
          e.attackTimer = 1 / rof;
          const count = mb.pellets;
          const mx = e.x + Math.cos(angleToPlayer) * 28;
          const my = e.y + Math.sin(angleToPlayer) * 28;
          for (let s = 0; s < count; s++) {
            const offset =
              count === 1
                ? (Math.random() - 0.5) * mb.spreadRad * 0.8
                : ((s / (count - 1)) - 0.5) * mb.spreadRad * 2.1;
            const a = angleToPlayer + offset;
            // Crimson-violet mirror rounds so you can always distinguish enemy vs own cyan shots!
            this.fireEnemyBullet(
              mx,
              my,
              a,
              mb.bulletSpeed,
              mb.damage,
              mb.bulletRadius,
              e.phase === 2 ? PALETTE.violet : PALETTE.crimson,
            );
          }
          this.sparkEmitter.setParticleTint(PALETTE.crimson);
          this.sparkEmitter.emitParticleAt(mx, my, 2);
        }
      }

      // Soft separation between enemies so they read clearly
      for (let j = i - 1; j >= 0; j--) {
        const other = this.enemies[j];
        const sx = e.x - other.x;
        const sy = e.y - other.y;
        const sd = Math.hypot(sx, sy) || 1;
        const minD = e.radius + other.radius + 4;
        if (sd < minD) {
          const push = (minD - sd) * 3.2 * dt;
          e.x += (sx / sd) * push;
          e.y += (sy / sd) * push;
          other.x -= (sx / sd) * push;
          other.y -= (sy / sd) * push;
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const c = this.resolveArenaCollision(e.x, e.y, e.radius);
      e.x = c.x;
      e.y = c.y;

      e.sprite.setPosition(e.x, e.y);
      const barW = e.kind === 'miniboss' ? 64 : e.kind === 'bruiser' ? 46 : 32;
      e.hpBarBg.setPosition(e.x, e.y - e.radius - 10);
      e.hpBarFill.setPosition(e.x - (barW * (1 - Math.max(0, e.hp) / e.maxHp)) / 2, e.y - e.radius - 10);
      e.hpBarFill.width = Math.max(0.5, barW * (Math.max(0, e.hp) / e.maxHp));

      // Contact damage with player (Loot Drone is harmless!)
      if (e.kind !== 'loot_drone' && Math.hypot(this.px - e.x, this.py - e.y) < e.radius + 15) {
        this.damagePlayer(e.damage, e.x, e.y);
      }
    }
  }

  private fireEnemyBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    radius: number,
    color: number,
  ): void {
    const sprite = this.add
      .image(x, y, 'spark_dot')
      .setScale((radius * 2) / 12)
      .setTint(color)
      .setDepth(12);
    this.bullets.push({
      sprite,
      fromPlayer: false,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage,
      pierce: 0,
      bounces: 0,
      splashRadius: 0,
      knockback: 0,
      life: 3.1,
      grazed: false,
      hitSet: new Set(),
    });
  }

  private updateBullets(dt: number): void {
    const stats = this.runState.computeStats(this.persistence.getProfile());
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt;
      const prevX = b.x;
      const prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.sprite.setPosition(b.x, b.y);

      const blocked = this.isPointBlocked(b.x, b.y, b.radius * 0.4);
      if (b.life <= 0 || blocked) {
        if (blocked && b.fromPlayer && b.bounces > 0 && b.life > 0) {
          // RICOCHET: reflect cleanly off monolith, cover, or octagon walls!
          const hitX = this.isPointBlocked(b.x, prevY, b.radius * 0.4);
          const hitY = this.isPointBlocked(prevX, b.y, b.radius * 0.4);
          if (hitX && !hitY) {
            b.vx = -b.vx;
          } else if (hitY && !hitX) {
            b.vy = -b.vy;
          } else {
            const n = this.estimateSurfaceNormal(prevX, prevY, b.x, b.y);
            const dot = b.vx * n.x + b.vy * n.y;
            b.vx -= 2 * dot * n.x;
            b.vy -= 2 * dot * n.y;
          }
          b.x = prevX;
          b.y = prevY;
          b.bounces -= 1;
          b.damage *= 1.18;
          b.hitSet.clear();
          b.sprite.setRotation(Math.atan2(b.vy, b.vx)).setTint(PALETTE.amber);
          vaultAudio.playRicochet();
          this.sparkEmitter.setParticleTint(PALETTE.amber);
          this.sparkEmitter.emitParticleAt(b.x, b.y, 3);
          // PINBALL PROTOCOL synergy: bounced bullets split into bonus mini-bolts!
          if (this.runState.hasSynergy('pinball_protocol') && !b.isMini) {
            this.spawnSplitBolts(b.x, b.y, Math.atan2(b.vy, b.vx), 2, b.damage * 0.55);
          }
          continue;
        }
        this.sparkEmitter.setParticleTint(b.fromPlayer ? PALETTE.cyan : PALETTE.crimson);
        this.sparkEmitter.emitParticleAt(b.x, b.y, 2);
        b.sprite.destroy();
        this.bullets.splice(i, 1);
        continue;
      }

      if (b.fromPlayer) {
        // Check interactive arena props (Fuel Cells & EMP Pylons)!
        let hitProp = false;
        for (let pIdx = this.props.length - 1; pIdx >= 0; pIdx--) {
          const prop = this.props[pIdx];
          if (Math.hypot(b.x - prop.x, b.y - prop.y) <= b.radius + prop.radius) {
            prop.hp -= b.damage;
            prop.hitFlash = 0.08;
            prop.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            hitProp = true;
            if (prop.hp <= 0) {
              this.triggerArenaProp(prop, pIdx);
            } else {
              vaultAudio.playClink();
            }
            break;
          }
        }
        if (hitProp) {
          b.sprite.destroy();
          this.bullets.splice(i, 1);
          continue;
        }

        let destroyed = false;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (!e || b.hitSet.has(e)) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) <= b.radius + e.radius) {
            b.hitSet.add(e);

            // Shieldbearer frontal arc blocks direct shots (flank / ricochet / splash / zap bypass!)
            if (e.kind === 'shieldbearer' && e.facingAngle !== undefined) {
              const incoming = Math.atan2(b.y - e.y, b.x - e.x);
              const diff = Math.abs(Phaser.Math.Angle.Wrap(incoming - e.facingAngle));
              if (diff < Math.PI * 0.34) {
                vaultAudio.playClink();
                this.spawnBurst(b.x, b.y, PALETTE.cyan, 4, 150);
                this.spawnTextPop(b.x, b.y - 16, 'BLOCK', '#00E5FF', 11);
                if (b.bounces > 0) {
                  b.vx = -b.vx;
                  b.vy = -b.vy;
                  b.bounces -= 1;
                  b.sprite.setRotation(Math.atan2(b.vy, b.vx));
                  break;
                }
                destroyed = true;
                break;
              }
            }

            this.damageEnemy(e, j, b.damage, b.vx, b.vy, b.knockback);

            // Splash damage (Void Plasma / Nova Overdrive)
            if (b.splashRadius > 0) {
              this.applySplashDamage(b.x, b.y, b.splashRadius, b.damage * 0.45, e);
            }

            // CHAIN ARC lightning jumps!
            if (stats.chainArcCount > 0 && !b.isMini) {
              this.triggerChainArc(e, b.damage * 0.48, stats.chainArcCount);
            }

            // SPLIT SHOT mini-bolts on hit!
            if (stats.splitCount > 0 && !b.isMini) {
              this.spawnSplitBolts(b.x, b.y, Math.atan2(b.vy, b.vx), stats.splitCount, b.damage * 0.42);
            }

            if (b.pierce > 0) {
              b.pierce -= 1;
            } else {
              destroyed = true;
              break;
            }
          }
        }
        if (destroyed) {
          b.sprite.destroy();
          this.bullets.splice(i, 1);
        }
      } else {
        const dPlayer = Math.hypot(b.x - this.px, b.y - this.py);
        // PERFECT DASH: dashing cleanly through an enemy bullet cancels it + slow-mo + counter-burst!
        if (this.dashTimer > 0 && dPlayer <= b.radius + 22) {
          this.onPerfectDash(b.x, b.y);
          b.sprite.destroy();
          this.bullets.splice(i, 1);
          continue;
        }
        // Normal hit
        if (dPlayer <= b.radius + 14) {
          this.damagePlayer(b.damage, b.x, b.y);
          b.sprite.destroy();
          this.bullets.splice(i, 1);
          continue;
        }
        // GRAZE: close skim sparks cyan, charges Ult & shaves dash cooldown!
        if (!b.grazed && dPlayer <= b.radius + 38) {
          b.grazed = true;
          this.onBulletGraze(b.x, b.y);
        }
      }
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    index: number,
    dmg: number,
    bvx: number,
    bvy: number,
    knockback: number,
  ): void {
    e.hp -= dmg;
    e.hitFlash = 0.085;
    e.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

    const blen = Math.hypot(bvx, bvy) || 1;
    const kbResist = e.kind === 'boss' || e.kind === 'mirror' ? 0.06 : e.kind === 'miniboss' ? 0.15 : e.kind === 'bruiser' ? 0.38 : 1;
    e.vx += (bvx / blen) * knockback * kbResist;
    e.vy += (bvy / blen) * knockback * kbResist;

    if (e.hp <= 0) {
      this.killEnemy(e, index);
    } else {
      vaultAudio.playHit(false);
      this.sparkEmitter.setParticleTint(PALETTE.amber);
      this.sparkEmitter.emitParticleAt(e.x, e.y, 3);
      this.spawnDamageNumber(e.x, e.y - e.radius * 0.6, Math.round(dmg), dmg >= 45);
    }
  }

  private spawnDamageNumber(x: number, y: number, amount: number, isHeavy: boolean): void {
    const txt = this.add
      .text(x + (Math.random() - 0.5) * 16, y, `${amount}`, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: isHeavy ? '17px' : '13px',
        fontStyle: 'bold',
        color: isHeavy ? '#FFB020' : '#F2F6FF',
        stroke: '#0E121A',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(19);
    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      scale: isHeavy ? 1.18 : 1.0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private killEnemy(e: EnemyEntity, _index: number, silentSelfDestruct = false): void {
    const stats = this.runState.computeStats(this.persistence.getProfile());
    const realIndex = this.enemies.indexOf(e);
    if (realIndex === -1) return;
    const ex = e.x;
    const ey = e.y;
    const ekind = e.kind;
    const eradius = e.radius;
    const eshard = e.shardValue;
    const eisMini = e.isMini;

    // Destroy visuals & remove FIRST so chain explosions/splits never double-kill!
    e.sprite.destroy();
    e.hpBarBg.destroy();
    e.hpBarFill.destroy();
    e.telegraph?.destroy();
    this.enemies.splice(realIndex, 1);

    if (!silentSelfDestruct) {
      this.runState.kills += 1;
      this.waveKilledEnemies += 1;
      this.combo += 1;
      this.comboTimer = 3.2;

      const isBossLike = ekind === 'mirror' || ekind === 'boss' || ekind === 'miniboss';
      this.addUltCharge(isBossLike ? 0.25 : 0.085);

      if (stats.shieldOnKill > 0) {
        this.shield = Math.min(this.maxShield, this.shield + stats.shieldOnKill);
      }
      if (stats.killHasteStrength > 0) {
        this.killHasteTimer = 1.6;
      }
    }

    // Loot Drone bonus drop!
    if (ekind === 'loot_drone') {
      this.runState.rerolls += 1;
      this.runState.shardsRun += 50;
      vaultAudio.playCardPick('mythic');
      this.spawnShockwave(ex, ey, PALETTE.amber, 16, 175, 0.45);
      this.spawnTextPop(ex, ey - 18, '+50 ◆ · +1 REROLL', '#FFB020', 14);
      this.showToast('GOLD DRONE CRACKED! +50 ◆ & REROLL', '#FFB020', 2.2);
      return;
    }

    const isFinalBoss = ekind === 'mirror';
    const isBig = isFinalBoss || ekind === 'boss' || ekind === 'miniboss' || ekind === 'bruiser' || ekind === 'shieldbearer';
    vaultAudio.playHit(true);
    this.spawnBurst(
      ex,
      ey,
      isFinalBoss ? PALETTE.violet : ekind === 'boss' ? PALETTE.crimson : ekind === 'miniboss' ? PALETTE.violet : PALETTE.amber,
      isFinalBoss || ekind === 'boss' ? 40 : isBig ? 18 : 10,
      isFinalBoss || ekind === 'boss' ? 350 : 210,
    );
    this.spawnShockwave(
      ex,
      ey,
      isFinalBoss ? PALETTE.violet : ekind === 'boss' ? PALETTE.crimson : PALETTE.amber,
      10,
      eradius * (isFinalBoss || ekind === 'boss' ? 6.0 : 2.6),
      isFinalBoss || ekind === 'boss' ? 0.72 : 0.3,
    );

    if (isFinalBoss) {
      this.hitStopTimer = 0.095;
      this.slowMoTimer = 0.72;
      this.cameras.main.shake(460, 0.016);
      this.runState.wave10Cleared = true;
      this.runState.wave10TimeSec = this.runState.runTimeSec;
      crazyGames.happytime();
    } else if (ekind === 'boss') {
      this.hitStopTimer = 0.07;
      this.slowMoTimer = 0.45;
      this.cameras.main.shake(340, 0.013);
    } else if (ekind === 'miniboss') {
      this.hitStopTimer = 0.05;
      this.cameras.main.shake(200, 0.008);
    }

    // Spawn Core Shards
    const shardCount = isFinalBoss ? 18 : ekind === 'boss' ? 14 : ekind === 'miniboss' ? 7 : Math.max(1, Math.min(3, Math.floor(eshard / 2)));
    const totalVal = Math.max(1, Math.round(eshard * stats.shardMult));
    const per = Math.max(1, Math.round(totalVal / shardCount));
    for (let s = 0; s < shardCount; s++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 140;
      const sprite = this.add.image(ex, ey, 'shard_crystal').setScale(0.75).setDepth(9);
      this.shards.push({
        sprite,
        x: ex,
        y: ey,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        value: per,
        life: 16,
        magnetized: false,
      });
    }

    // KAMIKAZE detonates on death, damaging nearby enemies too!
    if (!silentSelfDestruct && ekind === 'kamikaze') {
      this.detonateExplosion(ex, ey, 112, Math.round(44 * (1 + this.runState.wave * 0.14)), true, PALETTE.amber);
    }

    // SPLITTER spawns 3 fast mini-strikers on death!
    if (ekind === 'splitter' && !eisMini) {
      for (let m = 0; m < 3; m++) {
        const a = (m * Math.PI * 2) / 3;
        this.spawnMiniDrone(ex + Math.cos(a) * 18, ey + Math.sin(a) * 18);
      }
      this.spawnTextPop(ex, ey - 16, 'SPLIT!', '#4EF2B8', 11);
    }

    // VOLATILE KILLS card: enemies explode & chain-detonate packs!
    if (!silentSelfDestruct && stats.volatileLevel > 0) {
      const blastR = 88 + stats.volatileLevel * 24;
      const blastDmg = Math.round(28 * stats.volatileLevel * stats.damageMult);
      this.detonateExplosion(ex, ey, blastR, blastDmg, false, PALETTE.amber);
      // EMP DETONATION synergy: explosions unleash chain lightning!
      if (this.runState.hasSynergy('emp_detonation')) {
        this.triggerChainArcFromPos(ex, ey, blastDmg * 0.7, 3);
      }
    }
  }

  private damagePlayer(amount: number, srcX: number, srcY: number): void {
    if (this.invulnTimer > 0 || this.phase !== 'combat') return;

    this.invulnTimer = 0.42;
    vaultAudio.playPlayerHurt();
    this.cameras.main.shake(170, 0.009);
    this.spawnBurst(this.px, this.py, PALETTE.crimson, 12, 180);

    const dx = this.px - srcX;
    const dy = this.py - srcY;
    const d = Math.hypot(dx, dy) || 1;
    this.pvx += (dx / d) * 260;
    this.pvy += (dy / d) * 260;

    if (this.shield >= amount) {
      this.shield -= amount;
    } else {
      const remainder = amount - this.shield;
      this.shield = 0;
      this.hp -= remainder;
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.spawnBurst(this.px, this.py, PALETTE.cyan, 28, 280);
      this.finishRun(false);
    }
  }

  private updateShards(dt: number, forceMagnet = false): void {
    const stats = this.runState.computeStats(this.persistence.getProfile());
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life -= dt;
      const dx = this.px - s.x;
      const dy = this.py - s.y;
      const d = Math.hypot(dx, dy) || 1;

      if (forceMagnet || d < stats.magnetRange) s.magnetized = true;
      if (s.magnetized) {
        const pull = 540 + (forceMagnet ? 280 : 0);
        s.vx = (dx / d) * pull;
        s.vy = (dy / d) * pull;
      } else {
        s.vx *= Math.max(0, 1 - dt * 4.5);
        s.vy *= Math.max(0, 1 - dt * 4.5);
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.sprite.setPosition(s.x, s.y);
      s.sprite.setRotation(s.sprite.rotation + dt * 3.5);

      if (d < 24) {
        this.runState.shardsRun += s.value;
        vaultAudio.playShardPickup(this.combo);
        s.sprite.destroy();
        this.shards.splice(i, 1);
      } else if (s.life <= 0) {
        s.sprite.destroy();
        this.shards.splice(i, 1);
      }
    }
  }

  private checkWaveClear(): void {
    if (this.spawnQueue.length > 0 || this.enemies.length > 0) return;

    this.phase = 'wave_clear';
    this.waveClearDelay = 0.92;
    this.slowMoTimer = 0.36;
    vaultAudio.playWaveClear();
    this.clearEnemyBullets();
    const unlockedNew = this.persistence.unlockNextWave(this.runState.wave);

    const stats = this.runState.computeStats(this.persistence.getProfile());
    this.shield = Math.min(this.maxShield, this.shield + stats.waveClearShield);
    this.hp = Math.min(this.maxHp, this.hp + 15);

    this.spawnShockwave(0, 0, PALETTE.cyan, 40, 560, 0.72);
    const nextWave = Math.min(11, this.runState.wave + 1);
    this.showToast(
      unlockedNew ? `WAVE ${this.runState.wave} CLEARED · W${nextWave} UNLOCKED` : `WAVE ${this.runState.wave} CLEARED`,
      unlockedNew ? '#FFB020' : '#00E5FF',
      1.7,
    );
    this.emitHud();
  }

  private clearEnemyBullets(): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (!this.bullets[i].fromPlayer) {
        this.bullets[i].sprite.destroy();
        this.bullets.splice(i, 1);
      }
    }
  }

  private resetArenaEntities(): void {
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.hpBarBg.destroy();
      e.hpBarFill.destroy();
      e.telegraph?.destroy();
    }
    this.enemies = [];
    for (const b of this.bullets) b.sprite.destroy();
    this.bullets = [];
    for (const s of this.shards) s.sprite.destroy();
    this.shards = [];
    for (const p of this.props) p.sprite.destroy();
    this.props = [];
    for (const m of this.mines) {
      m.arc.destroy();
      m.core.destroy();
    }
    this.mines = [];
    for (const w of this.wells) {
      w.outer.destroy();
      w.inner.destroy();
    }
    this.wells = [];
    this.bolts = [];
    for (const os of this.orbitalSprites) os.destroy();
    this.orbitalSprites = [];
    this.orbitalHitCd.clear();
    if (this.overchargeZone) {
      this.overchargeZone.gfx.destroy();
      this.overchargeZone = null;
    }
    this.fxGfx?.clear();
    this.beamGfx?.clear();
    this.spawnQueue = [];
  }

  // --- Collision Helpers (Smooth Circle-vs-Octagon / Monolith / Rotated OBB) ---

  private resolveArenaCollision(x: number, y: number, r: number): { x: number; y: number } {
    let rx = x;
    let ry = y;

    // 1. Octagonal outer wall (approximated smoothly by apothem clamp on 8 normals)
    const maxR = ARENA_RADIUS - r - 4;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      const proj = rx * nx + ry * ny;
      if (proj > maxR) {
        const diff = proj - maxR;
        rx -= nx * diff;
        ry -= ny * diff;
      }
    }

    // 2. Central Monolith pillar
    const md = Math.hypot(rx, ry) || 1;
    const minM = MONOLITH_RADIUS + r;
    if (md < minM) {
      rx = (rx / md) * minM;
      ry = (ry / md) * minM;
    }

    // 3. Four angled steel cover blocks
    for (const c of COVER_LAYOUT) {
      const dx = rx - c.x;
      const dy = ry - c.y;
      const cos = Math.cos(-c.angle);
      const sin = Math.sin(-c.angle);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      const hw = c.w / 2;
      const hh = c.h / 2;
      const cx = Math.max(-hw, Math.min(hw, lx));
      const cy = Math.max(-hh, Math.min(hh, ly));
      const ex = lx - cx;
      const ey = ly - cy;
      const dist = Math.hypot(ex, ey);
      if (dist < r) {
        const nx = dist > 0.001 ? ex / dist : 0;
        const ny = dist > 0.001 ? ey / dist : 1;
        const push = r - dist;
        const nlx = lx + nx * push;
        const nly = ly + ny * push;
        const cosW = Math.cos(c.angle);
        const sinW = Math.sin(c.angle);
        rx = c.x + nlx * cosW - nly * sinW;
        ry = c.y + nlx * sinW + nly * cosW;
      }
    }

    return { x: rx, y: ry };
  }

  private isPointBlocked(x: number, y: number, r: number): boolean {
    if (Math.hypot(x, y) < MONOLITH_RADIUS + r) return true;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      if (x * Math.cos(a) + y * Math.sin(a) > ARENA_RADIUS - r) return true;
    }
    for (const c of COVER_LAYOUT) {
      const dx = x - c.x;
      const dy = y - c.y;
      const cos = Math.cos(-c.angle);
      const sin = Math.sin(-c.angle);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      if (Math.abs(lx) <= c.w / 2 + r && Math.abs(ly) <= c.h / 2 + r) return true;
    }
    return false;
  }

  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(2, Math.floor(dist / 24));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isPointBlocked(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3)) return false;
    }
    return true;
  }

  private findAutoAimTarget(
    x: number,
    y: number,
    priority: 'closest' | 'lowest_hp' | 'strongest',
    maxRange: number,
  ): EnemyEntity | null {
    const score = (e: EnemyEntity, d: number): number => {
      if (priority === 'lowest_hp') return e.hp * 10 + d * 0.25;
      if (priority === 'strongest') {
        const bossBonus = e.kind === 'mirror' || e.kind === 'boss' ? -1_000_000 : e.kind === 'miniboss' ? -500_000 : 0;
        return bossBonus - e.maxHp * 10 + d * 0.1;
      }
      return d;
    };

    let bestVisible: EnemyEntity | null = null;
    let bestVisibleScore = Infinity;
    let bestAny: EnemyEntity | null = null;
    let bestAnyScore = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (d > maxRange) continue;
      const sc = score(e, d);
      if (sc < bestAnyScore) {
        bestAnyScore = sc;
        bestAny = e;
      }
      if (sc < bestVisibleScore && this.hasLineOfSight(x, y, e.x, e.y)) {
        bestVisibleScore = sc;
        bestVisible = e;
      }
    }
    return bestVisible ?? bestAny;
  }

  // --- VFX Helpers ---

  private spawnBurst(x: number, y: number, color: number, count: number, _speed: number): void {
    this.sparkEmitter.setParticleTint(color);
    this.sparkEmitter.emitParticleAt(x, y, count);
  }

  private spawnShockwave(
    x: number,
    y: number,
    color: number,
    startR: number,
    endR: number,
    duration: number,
  ): void {
    const arc = this.add
      .arc(x, y, startR, 0, 360, false, color, 0)
      .setStrokeStyle(4, color, 0.92)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(17);
    this.shockwaves.push({ arc, life: duration, maxLife: duration, startR, endR });
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        sw.arc.destroy();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = 1 - sw.life / sw.maxLife;
      const r = Phaser.Math.Linear(sw.startR, sw.endR, 1 - Math.pow(1 - p, 3));
      sw.arc.setRadius(r);
      sw.arc.setAlpha(1 - p);
    }
  }

  private showToast(text: string, color: string, duration = 2.0): void {
    this.toastText = text;
    this.toastColor = color;
    this.toastTimer = duration;
  }

  private syncHudThrottled(dt: number): void {
    this.hudAccum += dt;
    if (this.hudAccum >= 0.08) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  private emitHud(): void {
    const profile = this.persistence.getProfile();
    const stats = this.runState.computeStats(profile);
    const weapon = this.runState.getWeapon();
    const boss =
      this.enemies.find((e) => e.kind === 'mirror') ??
      this.enemies.find((e) => e.kind === 'boss') ??
      this.enemies.find((e) => e.kind === 'miniboss');
    const dashCharge =
      stats.dashCooldown > 0 ? Math.max(0, Math.min(1, 1 - this.dashCooldownTimer / stats.dashCooldown)) : 1;
    const damagePerPellet = Math.round(weapon.damage * stats.damageMult);
    const fireRate = weapon.fireRate * stats.fireRateMult;
    const dps = Math.round(weapon.damage * stats.damageMult * weapon.pellets * fireRate);
    const hasteMult = (this.killHasteTimer > 0 ? 1 + stats.killHasteStrength : 1) * (this.ultTimer > 0 ? 1.35 : 1);
    const bloodDealAvailable =
      this.phase === 'draft' &&
      !this.runState.bloodDealUsedThisDraft &&
      this.runState.wave >= 2 &&
      this.runState.wave % 2 === 1 &&
      this.hp > 40;

    this.onHudUpdate({
      phase: this.phase,
      wave: this.runState.wave,
      waveTarget: 10,
      isEndless: this.runState.isEndless,
      heatPhase: getHeatPhaseForWave(this.runState.wave),
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      shield: Math.ceil(this.shield),
      maxShield: this.maxShield,
      dashCharge,
      ultCharge: this.ultCharge,
      ultActive: this.ultTimer > 0,
      ultTimer: this.ultTimer,
      grazeCount: this.grazeCount,
      zoneProgress: this.overchargeZone?.progress ?? 0,
      zoneActive: this.overchargeZone !== null,
      activeSynergies: this.runState.getActiveSynergies(),
      bloodDealAvailable,
      draftSkipShards: 25 + this.runState.wave * 3,
      enemiesRemaining: this.spawnQueue.length + this.enemies.length,
      enemiesTotal: Math.max(1, this.waveTotalEnemies),
      bossName: boss?.name ?? null,
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossIsFinal: boss?.kind === 'mirror' || boss?.kind === 'boss',
      hellstormActive: this.hellstormActive,
      hellstormSec: this.hellstormElapsed,
      shardsRun: this.runState.shardsRun,
      shardsBanked: profile.coreShards,
      combo: this.combo,
      comboTimer: Math.max(0, Math.min(1, this.comboTimer / 3.2)),
      weapon,
      metrics: {
        damagePerPellet,
        pellets: weapon.pellets,
        fireRate,
        dps,
        moveSpeed: Math.round(stats.moveSpeed * hasteMult),
        dashCooldown: stats.dashCooldown,
        shardMult: stats.shardMult,
        pierce: weapon.pierce,
        kills: this.runState.kills,
        damageMult: stats.damageMult,
      },
      rerolls: this.runState.rerolls,
      draftChoices: this.draftChoices,
      activeCards: this.runState.getActiveCardsList(),
      runTimeSec: this.runState.runTimeSec,
      autoFire: profile.autoFire,
      muted: profile.muted,
      isTouchDevice: this.isTouchDevice,
      rewardedAvailable: crazyGames.canShowRewarded(),
      draftAdRerollUsed: this.runState.draftAdRerollUsed,
      profile,
      toastText: this.toastText,
      toastColor: this.toastColor,
      summary: this.summary,
      kioskOpen: this.kioskOpen,
      levelsOpen: this.levelsOpen,
      aimSettingsOpen: this.aimSettingsOpen,
    });
  }

  // --- Game-Breaker Mechanics, Arena Props, Hazards & Mid-Wave Events ---

  private addUltCharge(amount: number): void {
    if (this.ultTimer > 0) return;
    const stats = this.runState.computeStats(this.persistence.getProfile());
    const prev = this.ultCharge;
    this.ultCharge = Math.min(1, this.ultCharge + amount * stats.ultChargeMult);
    if (prev < 1 && this.ultCharge >= 1) {
      vaultAudio.playCardPick('rare');
      this.spawnShockwave(this.px, this.py, PALETTE.violet, 14, 120, 0.35);
      this.showToast('OVERCLOCK READY [Q]', '#B54CFF', 1.8);
    }
  }

  private onBulletGraze(bx: number, by: number): void {
    this.grazeCount += 1;
    this.combo += 1;
    this.comboTimer = 3.2;
    this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - 0.12);
    this.addUltCharge(0.06);
    vaultAudio.playGraze();
    this.spawnBurst((this.px + bx) * 0.5, (this.py + by) * 0.5, PALETTE.cyan, 4, 120);
  }

  private onPerfectDash(bx: number, by: number): void {
    this.slowMoTimer = Math.max(this.slowMoTimer, 0.18);
    this.addUltCharge(0.12);
    this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - 0.25);
    vaultAudio.playRicochet();
    this.spawnShockwave(bx, by, PALETTE.cyan, 8, 68, 0.26);
    this.spawnTextPop(this.px, this.py - 28, 'PERFECT!', '#00E5FF', 13);
    // Fire 3 cyan counter-shards toward nearest enemy or outward!
    const nearest = this.findAutoAimTarget(this.px, this.py, 'closest', 650);
    const baseAngle = nearest ? Math.atan2(nearest.y - this.py, nearest.x - this.px) : this.playerAngle;
    const stats = this.runState.computeStats(this.persistence.getProfile());
    this.spawnSplitBolts(this.px, this.py, baseAngle, 3, Math.round(24 * stats.damageMult));
  }

  private spawnWaveProps(wave: number): void {
    for (const p of this.props) p.sprite.destroy();
    this.props = [];
    const spots = [
      { x: 0, y: -255 },
      { x: 255, y: 0 },
      { x: -255, y: 0 },
      { x: 0, y: 265 },
      { x: 145, y: -115 },
      { x: -145, y: -115 },
      { x: 145, y: 115 },
      { x: -145, y: 115 },
    ];
    // Shuffle spots
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = spots[i];
      spots[i] = spots[j];
      spots[j] = tmp;
    }
    const fuelCount = wave >= 4 ? 3 : 2;
    for (let i = 0; i < fuelCount; i++) {
      const pt = spots[i];
      const sprite = this.add.image(pt.x, pt.y, 'fuel_cell').setDepth(6);
      this.props.push({ kind: 'fuel', sprite, x: pt.x, y: pt.y, radius: 18, hp: 28, maxHp: 28, hitFlash: 0 });
    }
    if (wave >= 2) {
      const pt = spots[fuelCount];
      const sprite = this.add.image(pt.x, pt.y, 'emp_pylon').setDepth(6);
      this.props.push({ kind: 'emp', sprite, x: pt.x, y: pt.y, radius: 18, hp: 36, maxHp: 36, hitFlash: 0 });
    }
  }

  private updateProps(dt: number): void {
    for (const p of this.props) {
      if (p.hitFlash > 0) {
        p.hitFlash -= dt;
        if (p.hitFlash <= 0) p.sprite.clearTint();
      }
      const pulse = 0.96 + 0.06 * Math.sin(this.runState.runTimeSec * 4.5 + p.x);
      p.sprite.setScale(pulse);
    }
  }

  private triggerArenaProp(prop: ArenaProp, index: number): void {
    const px = prop.x;
    const py = prop.y;
    const kind = prop.kind;
    prop.sprite.destroy();
    this.props.splice(index, 1);

    if (kind === 'fuel') {
      const dmg = Math.round(95 * (1 + this.runState.wave * 0.16));
      this.detonateExplosion(px, py, 165, dmg, false, PALETTE.amber);
      this.spawnTextPop(px, py - 18, 'BOOM!', '#FFB020', 16);
      // Chain-detonate nearby barrels!
      for (let i = this.props.length - 1; i >= 0; i--) {
        const other = this.props[i];
        if (other && Math.hypot(other.x - px, other.y - py) < 170) {
          this.triggerArenaProp(other, i);
        }
      }
    } else {
      // EMP Pylon: arena-wide stun + clears all enemy bullets!
      vaultAudio.playExplosion(true);
      this.clearEnemyBullets();
      this.spawnShockwave(px, py, PALETTE.cyan, 18, 620, 0.72);
      this.cameras.main.shake(220, 0.01);
      for (const e of this.enemies) {
        e.stunTimer = Math.max(e.stunTimer ?? 0, 2.3);
      }
      this.showToast('EMP BLAST · ALL ENEMIES STUNNED', '#00E5FF', 1.8);
    }
  }

  private syncOrbitalSprites(): void {
    const stats = this.runState.computeStats(this.persistence.getProfile());
    while (this.orbitalSprites.length < stats.orbitalCount) {
      const img = this.add.image(this.px, this.py, 'orbital_blade').setScale(0.95).setDepth(13);
      this.orbitalSprites.push(img);
    }
    while (this.orbitalSprites.length > stats.orbitalCount) {
      this.orbitalSprites.pop()?.destroy();
    }
  }

  private updateOrbitals(dt: number): void {
    const count = this.orbitalSprites.length;
    if (count === 0) return;
    const storm = this.stormBladeTimer > 0;
    this.orbitalAngle += dt * (storm ? 7.8 : 4.2);
    const orbitR = storm ? 94 : 68;
    const stats = this.runState.computeStats(this.persistence.getProfile());
    const dmg = Math.round(28 * stats.damageMult * (storm ? 1.55 : 1));

    // Decay per-enemy orbital hit cooldown
    for (const [enemy, cd] of this.orbitalHitCd.entries()) {
      if (cd - dt <= 0 || !this.enemies.includes(enemy)) this.orbitalHitCd.delete(enemy);
      else this.orbitalHitCd.set(enemy, cd - dt);
    }

    for (let i = 0; i < count; i++) {
      const a = this.orbitalAngle + (i * Math.PI * 2) / count;
      const bx = this.px + Math.cos(a) * orbitR;
      const by = this.py + Math.sin(a) * orbitR;
      const spr = this.orbitalSprites[i];
      spr.setPosition(bx, by).setRotation(this.orbitalAngle * 3.2).setScale(storm ? 1.25 : 0.95);

      // Delete enemy bullets on contact!
      for (let bIdx = this.bullets.length - 1; bIdx >= 0; bIdx--) {
        const b = this.bullets[bIdx];
        if (!b.fromPlayer && Math.hypot(b.x - bx, b.y - by) <= b.radius + (storm ? 24 : 18)) {
          this.sparkEmitter.setParticleTint(PALETTE.violet);
          this.sparkEmitter.emitParticleAt(b.x, b.y, 2);
          b.sprite.destroy();
          this.bullets.splice(bIdx, 1);
        }
      }

      // Shred enemies!
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (this.orbitalHitCd.has(e)) continue;
        if (Math.hypot(e.x - bx, e.y - by) <= e.radius + (storm ? 24 : 18)) {
          this.orbitalHitCd.set(e, 0.24);
          this.damageEnemy(e, j, dmg, Math.cos(a), Math.sin(a), 110);
        }
      }
    }
  }

  private spawnPulseMine(x: number, y: number, level: number): void {
    const outerR = 92 + level * 22;
    const arc = this.add
      .arc(x, y, 18, 0, 360, false, PALETTE.cyan, 0.14)
      .setStrokeStyle(2.5, PALETTE.cyan, 0.9)
      .setDepth(6);
    const core = this.add.arc(x, y, 7, 0, 360, false, PALETTE.amber, 0.95).setDepth(7);
    const stats = this.runState.computeStats(this.persistence.getProfile());
    this.mines.push({
      arc,
      core,
      x,
      y,
      timer: 0.72,
      radius: outerR,
      damage: Math.round(42 * level * stats.damageMult),
    });
  }

  private updateMines(dt: number): void {
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.timer -= dt;
      const p = Math.max(0, 1 - m.timer / 0.72);
      m.arc.setRadius(18 + p * (m.radius - 18));
      m.core.setScale(1 + p * 0.65);
      if (m.timer <= 0) {
        this.detonateExplosion(m.x, m.y, m.radius, m.damage, false, PALETTE.cyan);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - m.x, e.y - m.y) <= m.radius + e.radius) {
            e.stunTimer = Math.max(e.stunTimer ?? 0, 0.95);
          }
        }
        m.arc.destroy();
        m.core.destroy();
        this.mines.splice(i, 1);
      }
    }
  }

  private spawnGravityWell(x: number, y: number, level: number, bulletDmg: number): void {
    const r = 135 + level * 26;
    const outer = this.add
      .arc(x, y, r, 0, 360, false, PALETTE.violet, 0.1)
      .setStrokeStyle(2.5, PALETTE.violet, 0.78)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(4);
    const inner = this.add
      .arc(x, y, 16, 0, 360, false, 0x160524, 0.92)
      .setStrokeStyle(2, PALETTE.cyan, 0.85)
      .setDepth(5);
    this.wells.push({
      outer,
      inner,
      x,
      y,
      life: 2.6,
      maxLife: 2.6,
      radius: r,
      dps: Math.round((26 + bulletDmg * 0.8) * level),
      tickTimer: 0.25,
    });
  }

  private updateWells(dt: number): void {
    for (let i = this.wells.length - 1; i >= 0; i--) {
      const w = this.wells[i];
      w.life -= dt;
      w.tickTimer -= dt;
      const pulse = 0.9 + 0.14 * Math.sin(w.life * 10);
      w.outer.setScale(pulse).setAlpha(Math.min(1, w.life * 1.4));
      w.inner.setScale(1 + Math.sin(w.life * 14) * 0.2);

      // Pull enemies toward singularity center!
      for (const e of this.enemies) {
        if (e.kind === 'boss' || e.kind === 'mirror') continue;
        const dx = w.x - e.x;
        const dy = w.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < w.radius && d > 12) {
          const pull = (1 - d / w.radius) * 320 * dt;
          e.x += (dx / d) * pull;
          e.y += (dy / d) * pull;
        }
      }

      if (w.tickTimer <= 0) {
        w.tickTimer = 0.28;
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (Math.hypot(e.x - w.x, e.y - w.y) <= w.radius) {
            this.damageEnemy(e, j, Math.round(w.dps * 0.28), 0, 0, 0);
          }
        }
      }

      if (w.life <= 0) {
        this.spawnShockwave(w.x, w.y, PALETTE.violet, 14, w.radius * 0.8, 0.3);
        w.outer.destroy();
        w.inner.destroy();
        this.wells.splice(i, 1);
      }
    }
  }

  private updateHazardBeams(dt: number): void {
    this.beamGfx.clear();
    const wave = this.runState.wave;
    if (wave < 4 || this.hellstormActive) return;

    const beamCount = wave >= 7 ? 2 : 1;
    this.hazardAngle += dt * (wave >= 7 ? 0.56 : 0.44);
    this.hazardPhaseTimer -= dt;
    if (this.hazardPhaseTimer <= 0) {
      this.hazardActive = !this.hazardActive;
      this.hazardPhaseTimer = this.hazardActive ? 3.8 : 2.1;
      if (this.hazardActive) this.spawnShockwave(0, 0, PALETTE.crimson, 48, 120, 0.3);
    }

    const len = ARENA_RADIUS - 18;
    for (let i = 0; i < beamCount; i++) {
      const a = this.hazardAngle + (i * Math.PI * 2) / beamCount;
      const sx = Math.cos(a) * MONOLITH_RADIUS;
      const sy = Math.sin(a) * MONOLITH_RADIUS;
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;

      if (!this.hazardActive) {
        // Amber telegraph line
        this.beamGfx.lineStyle(3, PALETTE.amber, 0.32 + 0.16 * Math.sin(this.hazardPhaseTimer * 14));
        this.beamGfx.beginPath();
        this.beamGfx.moveTo(sx, sy);
        this.beamGfx.lineTo(ex, ey);
        this.beamGfx.strokePath();
      } else {
        // Active crimson laser beam (dash through safely!)
        this.beamGfx.lineStyle(12, PALETTE.crimson, 0.25);
        this.beamGfx.beginPath();
        this.beamGfx.moveTo(sx, sy);
        this.beamGfx.lineTo(ex, ey);
        this.beamGfx.strokePath();

        this.beamGfx.lineStyle(4, 0xffd1db, 0.92);
        this.beamGfx.beginPath();
        this.beamGfx.moveTo(sx, sy);
        this.beamGfx.lineTo(ex, ey);
        this.beamGfx.strokePath();

        // Player hit check via segment distance
        const dx = ex - sx;
        const dy = ey - sy;
        const t = Math.max(0, Math.min(1, ((this.px - sx) * dx + (this.py - sy) * dy) / (dx * dx + dy * dy)));
        const cx = sx + dx * t;
        const cy = sy + dy * t;
        if (Math.hypot(this.px - cx, this.py - cy) < 16 && this.dashTimer <= 0) {
          this.damagePlayer(Math.round(16 + wave * 1.6), cx, cy);
        }
      }
    }
  }

  private updateMidWaveEvents(dt: number): void {
    // Update active Overcharge Zone capture ring
    if (this.overchargeZone) {
      const z = this.overchargeZone;
      z.life -= dt;
      const inside = Math.hypot(this.px - z.x, this.py - z.y) <= z.radius;
      if (inside) {
        z.progress = Math.min(1, z.progress + dt / z.neededSec);
      } else {
        z.progress = Math.max(0, z.progress - dt * 0.14);
      }
      z.gfx.clear();
      z.gfx.fillStyle(PALETTE.violet, inside ? 0.18 : 0.08);
      z.gfx.fillCircle(z.x, z.y, z.radius);
      z.gfx.lineStyle(3, inside ? PALETTE.cyan : PALETTE.violet, 0.72);
      z.gfx.strokeCircle(z.x, z.y, z.radius);
      if (z.progress > 0) {
        z.gfx.lineStyle(5, PALETTE.amber, 0.95);
        z.gfx.beginPath();
        z.gfx.arc(z.x, z.y, z.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * z.progress);
        z.gfx.strokePath();
      }
      if (z.progress >= 1) {
        this.runState.titanBountyPendingMythic = true;
        this.shield = this.maxShield;
        vaultAudio.playCardPick('mythic');
        this.spawnShockwave(z.x, z.y, PALETTE.violet, 20, 260, 0.55);
        this.showToast('OVERCHARGED! MYTHIC NEXT DRAFT', '#B54CFF', 2.4);
        z.gfx.destroy();
        this.overchargeZone = null;
      } else if (z.life <= 0) {
        z.gfx.destroy();
        this.overchargeZone = null;
      }
    }

    if (this.runState.wave < 2 || this.hellstormActive || this.runState.wave === 10) return;
    this.eventSpawnTimer -= dt;
    if (this.eventSpawnTimer <= 0) {
      if (!this.lootDroneSpawnedThisWave) {
        this.lootDroneSpawnedThisWave = true;
        this.spawnEnemy('loot_drone', Math.floor(Math.random() * 4));
        this.eventSpawnTimer = 6.5;
      } else if (!this.zoneSpawnedThisWave && !this.overchargeZone) {
        this.zoneSpawnedThisWave = true;
        this.spawnOverchargeZone();
        this.eventSpawnTimer = 999;
      }
    }
  }

  private spawnOverchargeZone(): void {
    const spots = [
      { x: 0, y: -230 },
      { x: 230, y: 0 },
      { x: -230, y: 0 },
      { x: 0, y: 230 },
    ];
    const pt = spots[Math.floor(Math.random() * spots.length)];
    const gfx = this.add.graphics().setDepth(-3);
    this.overchargeZone = {
      x: pt.x,
      y: pt.y,
      radius: 72,
      life: 11.5,
      progress: 0,
      neededSec: 3.8,
      gfx,
    };
    this.showToast('CAPTURE ZONE → MYTHIC CARD!', '#B54CFF', 2.2);
  }

  private triggerChainArc(originEnemy: EnemyEntity, dmg: number, count: number): void {
    this.triggerChainArcFromPos(originEnemy.x, originEnemy.y, dmg, count, originEnemy);
  }

  private triggerChainArcFromPos(
    ox: number,
    oy: number,
    dmg: number,
    count: number,
    exclude?: EnemyEntity,
  ): void {
    const visited = new Set<EnemyEntity>();
    if (exclude) visited.add(exclude);
    let curX = ox;
    let curY = oy;
    for (let k = 0; k < count; k++) {
      let best: EnemyEntity | null = null;
      let bestIdx = -1;
      let bestD = 225;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (visited.has(e)) continue;
        const d = Math.hypot(e.x - curX, e.y - curY);
        if (d < bestD) {
          bestD = d;
          best = e;
          bestIdx = j;
        }
      }
      if (!best || bestIdx === -1) break;
      visited.add(best);
      this.pushLightningBolt(curX, curY, best.x, best.y, PALETTE.cyan);
      vaultAudio.playZap();
      const bx = best.x;
      const by = best.y;
      this.damageEnemy(best, bestIdx, Math.round(dmg), 0, 0, 0);
      curX = bx;
      curY = by;
    }
  }

  private pushLightningBolt(x1: number, y1: number, x2: number, y2: number, color: number): void {
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    const segs = 4;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 24,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 24,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.bolts.push({ points: pts, color, life: 0.16, maxLife: 0.16 });
  }

  private updateLightningFx(dt: number): void {
    this.fxGfx.clear();
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const bolt = this.bolts[i];
      bolt.life -= dt;
      if (bolt.life <= 0) {
        this.bolts.splice(i, 1);
        continue;
      }
      const alpha = bolt.life / bolt.maxLife;
      this.fxGfx.lineStyle(3.2, bolt.color, alpha);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(bolt.points[0].x, bolt.points[0].y);
      for (let p = 1; p < bolt.points.length; p++) {
        this.fxGfx.lineTo(bolt.points[p].x, bolt.points[p].y);
      }
      this.fxGfx.strokePath();
    }
  }

  private spawnSplitBolts(x: number, y: number, baseAngle: number, count: number, dmg: number): void {
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (i - (count - 1) / 2) * 0.72 + (Math.random() - 0.5) * 0.15;
      const sprite = this.add
        .image(x, y, 'bullet_pill')
        .setRotation(a)
        .setScale(0.48, 0.42)
        .setTint(PALETTE.cyan)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(11);
      this.bullets.push({
        sprite,
        fromPlayer: true,
        isMini: true,
        x,
        y,
        vx: Math.cos(a) * 690,
        vy: Math.sin(a) * 690,
        radius: 4,
        damage: Math.max(4, Math.round(dmg)),
        pierce: 0,
        bounces: 0,
        splashRadius: 0,
        knockback: 35,
        life: 0.48,
        hitSet: new Set(),
      });
    }
  }

  private applySplashDamage(x: number, y: number, radius: number, dmg: number, skip: EnemyEntity): void {
    this.spawnShockwave(x, y, PALETTE.violet, 8, radius, 0.22);
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      const e = this.enemies[j];
      if (!e || e === skip) continue;
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, j, Math.round(dmg), e.x - x, e.y - y, 50);
      }
    }
  }

  private detonateExplosion(
    x: number,
    y: number,
    radius: number,
    dmg: number,
    canHurtPlayer: boolean,
    color: number,
  ): void {
    vaultAudio.playExplosion(radius > 125);
    this.spawnShockwave(x, y, color, 14, radius, 0.36);
    this.spawnBurst(x, y, color, radius > 125 ? 24 : 14, 260);
    this.cameras.main.shake(radius > 125 ? 190 : 110, radius > 125 ? 0.009 : 0.005);

    for (let j = this.enemies.length - 1; j >= 0; j--) {
      const e = this.enemies[j];
      if (!e) continue;
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, j, Math.round(dmg), e.x - x, e.y - y, 180);
      }
    }
    if (canHurtPlayer && Math.hypot(this.px - x, this.py - y) <= radius) {
      this.damagePlayer(Math.round(dmg * 0.45), x, y);
    }
  }

  private spawnMiniDrone(x: number, y: number): void {
    const wave = this.runState.wave;
    const scaleHp = Math.pow(1.2, wave - 1);
    const sprite = this.add.image(x, y, 'enemy_striker').setScale(0.68).setTint(0x4ef2b8).setDepth(10);
    const hpBarBg = this.add.rectangle(x, y - 16, 22, 4, 0x0b0f17, 0.85).setDepth(14);
    const hpBarFill = this.add.rectangle(x, y - 16, 22, 4, 0x4ef2b8, 0.95).setDepth(15);
    this.waveTotalEnemies += 1;
    this.enemies.push({
      sprite,
      hpBarBg,
      hpBarFill,
      kind: 'striker',
      isMini: true,
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: (Math.random() - 0.5) * 140,
      radius: 11,
      hp: Math.round(24 * scaleHp),
      maxHp: Math.round(24 * scaleHp),
      speed: 220 + Math.min(80, wave * 5),
      damage: Math.round(9 * this.getEnemyDamageScale(wave)),
      shardValue: 1,
      attackTimer: 1,
      telegraphTimer: 0,
      aimAngle: 0,
      hitFlash: 0,
      phase: 1,
      spinAngle: 0,
      stunTimer: 0.15,
    });
  }

  private estimateSurfaceNormal(prevX: number, prevY: number, curX: number, curY: number): { x: number; y: number } {
    // Check central monolith normal first
    const md = Math.hypot(curX, curY);
    if (md < MONOLITH_RADIUS + 20 && md > 0.001) {
      return { x: curX / md, y: curY / md };
    }
    // Check octagon wall normal
    let maxProj = -Infinity;
    let bestN = { x: -(curX - prevX), y: -(curY - prevY) };
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      const proj = curX * nx + curY * ny;
      if (proj > maxProj) {
        maxProj = proj;
        bestN = { x: -nx, y: -ny };
      }
    }
    const len = Math.hypot(bestN.x, bestN.y) || 1;
    return { x: bestN.x / len, y: bestN.y / len };
  }

  private spawnTextPop(x: number, y: number, text: string, color: string, size = 12): void {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        stroke: '#0C1018',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(26);
    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }
}
