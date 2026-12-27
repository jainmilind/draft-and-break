import { AimPriority, CardId, getHeatPhaseForWave, HudSnapshot, RARITY_COLORS, UPGRADE_DEFS, UpgradeKey } from '../game/types';
import type { VaultScene } from '../game/VaultScene';

const CARD_SVGS: Record<CardId, string> = {
  rapid_cycling: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  heavy_caliber: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="3" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="21"/><line x1="3" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="21" y2="12"/></svg>`,
  leech_rounds: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/><path d="M12 10v6M9 13h6"/></svg>`,
  vault_roulette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor"/></svg>`,
  low_g_thrusters: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/><path d="M7 21h10"/></svg>`,
  kinetic_shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4z"/><path d="M12 8v8M8 12h8"/></svg>`,
  overdrive_sprint: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14l4-4 4 4 8-8"/><path d="M15 6h5v5"/></svg>`,
  phase_salvage: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 20 9 12 22 4 9 12 2"/><path d="M4 9h16"/></svg>`,
  glass_cannon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7l3-7z"/></svg>`,
  double_trouble: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 21l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  zero_brake: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/><path d="M4 4l16 16"/></svg>`,
  titan_bounty: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l4 4 5-7 5 7 4-4-2 12H5L3 7z"/></svg>`,
  chain_arc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h6l-1 8 11-12h-6l-1-8z"/><circle cx="19" cy="5" r="2"/></svg>`,
  volatile_kills: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15 8 22 9 17 14 18 21 12 17 6 21 7 14 2 9 9 8 12 2"/></svg>`,
  ricochet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 18 11 7 17 15 21 8"/><polyline points="17 8 21 8 21 12"/></svg>`,
  orbital_drone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-35 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(35 12 12)"/></svg>`,
  split_shot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="12" x2="11" y2="12"/><path d="M11 12l8-6"/><path d="M11 12l8 6"/><circle cx="19.5" cy="5.5" r="1.5"/><circle cx="19.5" cy="18.5" r="1.5"/></svg>`,
  dash_nova: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="4"/></svg>`,
  singularity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 2a10 10 0 0 1 8.66 5"/><path d="M20.66 17A10 10 0 0 1 12 22"/><path d="M3.34 7A10 10 0 0 0 3.34 17"/></svg>`,
  blood_pact: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5s7 7.2 7 12.2a7 7 0 1 1-14 0C5 9.7 12 2.5 12 2.5z"/><path d="M9.5 14.5l5-5M9.5 9.5l5 5"/></svg>`,
};

const METRIC_SVGS = {
  dmg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  dps: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1.5 4 5 5.5 5 10a5 5 0 1 1-10 0c0-2.5 1.5-4.5 2.5-5.5.3 1.5 1 2.2 1.8 2.5C11.1 6.2 11.4 4 12 2z"/></svg>`,
  rof: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  spd: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h12"/><path d="M11 7l5 5-5 5"/><path d="M17 6l4 6-4 6"/></svg>`,
  dash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2.5"/></svg>`,
  shard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 20 9 12 22 4 9 12 2"/></svg>`,
  kills: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="6"/><path d="M9 19h6"/><path d="M10 15v4M14 15v4"/><circle cx="10" cy="10" r="1" fill="currentColor"/><circle cx="14" cy="10" r="1" fill="currentColor"/></svg>`,
  pierce: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/><path d="M9 6l2 6-2 6"/></svg>`,
};

function fmtCompact(n: number): string {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return n.toLocaleString('en-US');
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export class HudController {
  private root: HTMLElement;
  private scene: VaultScene;
  private lastPhase = '';
  private lastDraftKey = '';
  private lastKioskKey = '';
  private lastSummaryKey = '';
  private lastTitleKey = '';
  private lastUtilityKey = '';

  private combatHud!: HTMLElement;
  private overlayLayer!: HTMLElement;
  private utilityLayer!: HTMLElement;
  private toastEl!: HTMLElement;
  private mobileEl!: HTMLElement;

  constructor(root: HTMLElement, scene: VaultScene) {
    this.root = root;
    this.scene = scene;
    this.root.innerHTML = `
      <div class="hud-top-actions" id="top-actions">
        <div class="aim-mode-switch" id="aim-mode-switch" role="group" aria-label="Aim mode">
          <button class="aim-seg" id="btn-mode-auto" title="Auto-Aim">AUTO</button>
          <button class="aim-seg" id="btn-mode-man" title="Manual Aim">MANUAL</button>
        </div>
        <button class="icon-btn" id="btn-aim-cfg" title="Auto-Aim Settings">⚙</button>
        <button class="icon-btn" id="btn-mute" title="Audio">SFX</button>
        <button class="icon-btn" id="btn-pause" title="Pause">II</button>
      </div>
      <div class="combat-hud" id="combat-hud"></div>
      <div class="vault-toast" id="vault-toast"></div>
      <div class="overlay-layer" id="overlay-layer"></div>
      <div class="utility-layer" id="utility-layer"></div>
      <div class="mobile-controls" id="mobile-controls">
        <div class="joy-zone joy-left" id="joy-move">
          <div class="joy-base"><div class="joy-knob" id="joy-move-knob"></div></div>
        </div>
        <div class="mobile-btns">
          <button class="mob-btn mob-ult" id="mob-ult">ULT</button>
          <button class="mob-btn mob-dash" id="mob-dash">DASH</button>
          <button class="mob-btn mob-fire" id="mob-fire">FIRE</button>
        </div>
      </div>
    `;

    this.combatHud = this.root.querySelector('#combat-hud')!;
    this.overlayLayer = this.root.querySelector('#overlay-layer')!;
    this.utilityLayer = this.root.querySelector('#utility-layer')!;
    this.toastEl = this.root.querySelector('#vault-toast')!;
    this.mobileEl = this.root.querySelector('#mobile-controls')!;

    this.root.querySelector('#btn-mode-auto')!.addEventListener('click', () => this.scene.setAutoAimMode(true));
    this.root.querySelector('#btn-mode-man')!.addEventListener('click', () => this.scene.setAutoAimMode(false));
    this.root.querySelector('#btn-aim-cfg')!.addEventListener('click', () => this.scene.toggleAimSettings());
    this.root.querySelector('#btn-mute')!.addEventListener('click', () => this.scene.toggleMute());
    this.root.querySelector('#btn-pause')!.addEventListener('click', () => this.scene.togglePause());

    this.setupTouchControls();
  }

  private setupTouchControls(): void {
    const joy = this.root.querySelector('#joy-move') as HTMLElement;
    const knob = this.root.querySelector('#joy-move-knob') as HTMLElement;
    const ultBtn = this.root.querySelector('#mob-ult') as HTMLElement;
    const dashBtn = this.root.querySelector('#mob-dash') as HTMLElement;
    const fireBtn = this.root.querySelector('#mob-fire') as HTMLElement;

    let activeId: number | null = null;
    let originX = 0;
    let originY = 0;

    joy.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      activeId = t.identifier;
      const rect = joy.getBoundingClientRect();
      originX = rect.left + rect.width / 2;
      originY = rect.top + rect.height / 2;
    });

    joy.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier !== activeId) continue;
        const dx = t.clientX - originX;
        const dy = t.clientY - originY;
        const max = 44;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(max, dist);
        const angle = Math.atan2(dy, dx);
        const nx = (Math.cos(angle) * clamped) / max;
        const ny = (Math.sin(angle) * clamped) / max;
        knob.style.transform = `translate(${nx * max}px, ${ny * max}px)`;
        this.scene.setMobileInput({ moveX: nx, moveY: ny });
      }
    });

    const resetJoy = () => {
      activeId = null;
      knob.style.transform = 'translate(0px, 0px)';
      this.scene.setMobileInput({ moveX: 0, moveY: 0 });
    };
    joy.addEventListener('touchend', resetJoy);
    joy.addEventListener('touchcancel', resetJoy);

    ultBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.scene.triggerMobileUlt();
    });
    dashBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.scene.triggerMobileDash();
    });
    fireBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.scene.setMobileInput({ fireHeld: true });
    });
    fireBtn.addEventListener('touchend', () => {
      this.scene.setMobileInput({ fireHeld: false });
    });
  }

  render(s: HudSnapshot): void {
    // Top-right highlighted segmented AUTO / MANUAL toggle + settings gear
    const autoSeg = this.root.querySelector('#btn-mode-auto') as HTMLButtonElement;
    const manSeg = this.root.querySelector('#btn-mode-man') as HTMLButtonElement;
    const cfgBtn = this.root.querySelector('#btn-aim-cfg') as HTMLButtonElement;
    const muteBtn = this.root.querySelector('#btn-mute') as HTMLButtonElement;
    const pauseBtn = this.root.querySelector('#btn-pause') as HTMLButtonElement;
    autoSeg.classList.toggle('is-active-auto', s.autoFire);
    manSeg.classList.toggle('is-active-manual', !s.autoFire);
    cfgBtn.classList.toggle('is-on', s.aimSettingsOpen);
    muteBtn.classList.toggle('is-muted', s.muted);
    muteBtn.textContent = s.muted ? 'MUTE' : 'SFX';
    pauseBtn.style.display = s.phase === 'combat' || s.phase === 'prep' || s.phase === 'paused' ? 'inline-flex' : 'none';

    // Lightweight separate utility layer for Level Selector & Auto-Aim Settings (never steals slider focus!)
    const utilKey = `${s.levelsOpen}|${s.aimSettingsOpen}|${s.profile.maxUnlockedWave}|${s.autoFire}|${s.profile.aimSettings.priority}|${s.profile.aimSettings.leadTargets}|${s.profile.aimSettings.showReticle}`;
    if (utilKey !== this.lastUtilityKey) {
      this.lastUtilityKey = utilKey;
      this.renderUtilityLayer(s);
    } else if (s.aimSettingsOpen) {
      // Keep numeric labels synced smoothly during drag
      const rangeVal = this.utilityLayer.querySelector('#val-aim-range');
      const sensVal = this.utilityLayer.querySelector('#val-aim-sens');
      if (rangeVal) rangeVal.textContent = `${s.profile.aimSettings.range}px`;
      if (sensVal) sensVal.textContent = `${Math.round(s.profile.aimSettings.smoothing * 100)}%`;
    }

    // Toast
    if (s.toastText) {
      this.toastEl.textContent = s.toastText;
      this.toastEl.style.borderColor = s.toastColor;
      this.toastEl.style.color = s.toastColor;
      this.toastEl.classList.add('is-visible');
    } else {
      this.toastEl.classList.remove('is-visible');
    }

    // Mobile controls visibility
    this.mobileEl.classList.toggle('is-active', s.isTouchDevice && s.phase === 'combat');

    // Combat HUD (only during combat / wave_clear / prep)
    if (s.phase === 'combat' || s.phase === 'wave_clear' || s.phase === 'prep') {
      this.combatHud.style.display = 'block';
      const hpPct = Math.max(0, Math.min(100, (s.hp / Math.max(1, s.maxHp)) * 100));
      const shPct = Math.max(0, Math.min(100, (s.shield / Math.max(1, s.maxShield)) * 100));
      const dashPct = Math.round(s.dashCharge * 100);
      const ultPct = Math.round(s.ultCharge * 100);
      const ultReady = ultPct >= 100 && !s.ultActive;
      const synergyBadges = s.activeSynergies
        .map(
          (syn) =>
            `<span class="synergy-pill" style="--sc:${syn.colorHex}" title="${syn.desc}">⚡ ${syn.title}</span>`,
        )
        .join('');
      const waveProgress = s.hellstormActive
        ? `HELLSTORM · ${s.hellstormSec.toFixed(1)}s`
        : s.isEndless
          ? `WAVE ${s.wave} ∞`
          : `WAVE ${s.wave} / ${s.waveTarget}`;

      const bossHtml = s.bossName
        ? `
          <div class="boss-bar-wrap">
            <div class="boss-label">${s.bossName}</div>
            <div class="boss-bar-track">
              <div class="boss-bar-fill ${s.bossIsFinal ? 'is-final' : ''}" style="width:${(s.bossHp / Math.max(1, s.bossMaxHp)) * 100}%"></div>
            </div>
          </div>`
        : '';

      const activeBadges = s.activeCards
        .map(({ card, stacks }) => {
          const tip = `${card.title}: ${card.tags.map((t) => t.label).join(' / ')}`;
          return `<span class="mini-card-dot" style="--rc:${RARITY_COLORS[card.rarity].hex}" title="${tip}">${
            stacks > 1 ? `<b class="mini-stack">×${stacks}</b>` : ''
          }${CARD_SVGS[card.icon]}</span>`;
        })
        .join('');

      const m = s.metrics;
      const dmgLabel = m.pellets > 1 ? `${m.damagePerPellet}×${m.pellets}` : `${m.damagePerPellet}`;
      const dpsColor = m.dps >= 420 ? '#B54CFF' : m.dps >= 180 ? '#FFB020' : '#00E5FF';
      const dmgColor = m.damageMult >= 2.0 ? '#B54CFF' : m.damageMult >= 1.3 ? '#FFB020' : '#F2F6FF';
      const rofText = `${m.fireRate.toFixed(1)}/s`;
      const shardText = `${m.shardMult.toFixed(1)}×`;
      const dashText = `${m.dashCooldown.toFixed(1)}s`;

      this.combatHud.innerHTML = `
        <div class="hud-top-center">
          <div class="wave-pill" style="--accent:${s.heatPhase.accentHex}">
            <span class="heat-dot"></span>
            <span class="wave-num">${s.phase === 'prep' ? 'TEST VAULT' : waveProgress}</span>
            <span class="heat-tag">${s.heatPhase.label}</span>
            ${
              s.phase === 'combat' && !s.bossName && !s.hellstormActive
                ? `<span class="enemy-count">${s.enemiesRemaining} LEFT</span>`
                : s.hellstormActive
                  ? `<span class="enemy-count">IMPOSSIBLE</span>`
                  : ''
            }
          </div>
          ${bossHtml}
        </div>

        <div class="hud-top-left">
          <div class="shard-pill">
            <span class="shard-gem">◆</span>
            <span>${s.phase === 'prep' ? s.shardsBanked : s.shardsRun}</span>
            ${s.phase !== 'prep' && s.shardsBanked > 0 ? `<span class="shard-sub">BANK ${s.shardsBanked}</span>` : ''}
          </div>
          ${s.combo >= 3 ? `<div class="combo-badge"><span>${s.combo}×</span> STREAK</div>` : ''}
          ${s.grazeCount > 0 ? `<div class="graze-badge">GRAZE <b>${s.grazeCount}</b></div>` : ''}
          ${s.zoneActive ? `<div class="zone-badge">ZONE <b>${Math.round(s.zoneProgress * 100)}%</b></div>` : ''}
        </div>

        <div class="metrics-rail">
          <div class="metric-chip" style="--mc:${dpsColor}" title="Estimated Damage Per Second">
            <span class="metric-ico">${METRIC_SVGS.dps}</span>
            <span class="metric-lbl">DPS</span>
            <b class="metric-val">${fmtCompact(m.dps)}</b>
          </div>
          <div class="metric-chip" style="--mc:${dmgColor}" title="Damage Per Shot (${m.damageMult.toFixed(2)}×)">
            <span class="metric-ico">${METRIC_SVGS.dmg}</span>
            <span class="metric-lbl">DMG</span>
            <b class="metric-val">${dmgLabel}</b>
          </div>
          <div class="metric-chip" style="--mc:#00E5FF" title="Fire Rate">
            <span class="metric-ico">${METRIC_SVGS.rof}</span>
            <span class="metric-lbl">ROF</span>
            <b class="metric-val">${rofText}</b>
          </div>
          <div class="metric-chip" style="--mc:#4EF2B8" title="Move Speed">
            <span class="metric-ico">${METRIC_SVGS.spd}</span>
            <span class="metric-lbl">SPD</span>
            <b class="metric-val">${m.moveSpeed}</b>
          </div>
          <div class="metric-chip" style="--mc:#9AA7C0" title="Dash Cooldown">
            <span class="metric-ico">${METRIC_SVGS.dash}</span>
            <span class="metric-lbl">DASH</span>
            <b class="metric-val">${dashText}</b>
          </div>
          <div class="metric-chip" style="--mc:#FFB020" title="Core Shard Multiplier">
            <span class="metric-ico">${METRIC_SVGS.shard}</span>
            <span class="metric-lbl">SHD</span>
            <b class="metric-val">${shardText}</b>
          </div>
          ${
            m.pierce > 0
              ? `<div class="metric-chip" style="--mc:#B54CFF" title="Projectile Pierce">
                  <span class="metric-ico">${METRIC_SVGS.pierce}</span>
                  <span class="metric-lbl">PRC</span>
                  <b class="metric-val">+${m.pierce}</b>
                </div>`
              : ''
          }
          <div class="metric-chip" style="--mc:#FF5B7C" title="Eliminations This Run">
            <span class="metric-ico">${METRIC_SVGS.kills}</span>
            <span class="metric-lbl">KO</span>
            <b class="metric-val">${m.kills}</b>
          </div>
        </div>

        <div class="hud-bottom-left">
          <div class="stat-bar hp-bar">
            <div class="stat-fill" style="width:${hpPct}%"></div>
            <span class="stat-label">HP ${s.hp}/${s.maxHp}</span>
          </div>
          <div class="stat-bar sh-bar">
            <div class="stat-fill" style="width:${shPct}%"></div>
            <span class="stat-label">SHD ${s.shield}/${s.maxShield}</span>
          </div>
          <div class="dash-weapon-row">
            <div class="dash-pill ${dashPct >= 100 ? 'is-ready' : ''}">
              <div class="dash-fill" style="width:${dashPct}%"></div>
              <span>DASH [SPACE]</span>
            </div>
            <div class="weapon-pill" style="--wc:${s.weapon.colorHex}">${s.weapon.name}</div>
          </div>
          <button class="ult-bar ${ultReady ? 'is-ready' : ''} ${s.ultActive ? 'is-active' : ''}" id="btn-hud-ult" title="Activate Overclock [Q / E]">
            <div class="ult-fill" style="width:${s.ultActive ? Math.min(100, (s.ultTimer / 4.6) * 100) : ultPct}%"></div>
            <span>${
              s.ultActive
                ? `⚡ OVERCLOCK ${s.ultTimer.toFixed(1)}s`
                : ultReady
                  ? '⚡ OVERCLOCK READY [Q]'
                  : `OVERCLOCK ${ultPct}% [Q]`
            }</span>
          </button>
        </div>

        ${
          activeBadges || synergyBadges
            ? `<div class="hud-bottom-right">${synergyBadges ? `<div class="synergy-row">${synergyBadges}</div>` : ''}<div class="mini-card-row">${activeBadges}</div></div>`
            : ''
        }
      `;
      this.combatHud.querySelector('#btn-hud-ult')?.addEventListener('click', () => this.scene.tryActivateOverclock());
    } else {
      this.combatHud.style.display = 'none';
    }

    // Re-render modal overlay only when phase or key state changes (prevents DOM button flicker!)
    const titleKey = s.phase === 'title' ? `${s.shardsBanked}|${s.profile.maxUnlockedWave}|${s.profile.highestWave}` : '';
    const draftKey =
      s.phase === 'draft'
        ? `${s.rerolls}|${s.draftAdRerollUsed}|${s.bloodDealAvailable}|${s.draftChoices.map((c) => c.id).join(',')}`
        : '';
    const kioskKey = s.phase === 'prep' ? `${s.kioskOpen}|${s.shardsBanked}|${Object.values(s.profile.upgrades).join(',')}` : '';
    const summaryKey = s.phase === 'gameover' && s.summary ? `${s.summary.waveReached}|${s.summary.canRevive}|${s.summary.isVictoryAscend}` : '';

    if (
      s.phase === this.lastPhase &&
      titleKey === this.lastTitleKey &&
      draftKey === this.lastDraftKey &&
      kioskKey === this.lastKioskKey &&
      summaryKey === this.lastSummaryKey
    ) {
      return;
    }
    this.lastPhase = s.phase;
    this.lastTitleKey = titleKey;
    this.lastDraftKey = draftKey;
    this.lastKioskKey = kioskKey;
    this.lastSummaryKey = summaryKey;

    if (s.phase === 'title') {
      this.overlayLayer.innerHTML = `
        <div class="title-screen">
          <div class="eyebrow">OVERCLOCKED TEST VAULT</div>
          <h1 class="game-title">DRAFT <span>&amp;</span> BREAK</h1>
          <p class="title-sub">Quick-run wave shooter made for lobby queues. Draft broken synergies &amp; fracture your Mirror Self.</p>
          <div class="title-actions">
            <button class="btn-primary" id="btn-play-now">PLAY</button>
            <button class="btn-secondary" id="btn-open-levels">LEVELS (${s.profile.maxUnlockedWave}/11)</button>
            <button class="btn-secondary" id="btn-enter-hub">VAULT HUB (${s.shardsBanked} ◆)</button>
          </div>
          ${
            s.profile.highestWave > 0
              ? `<div class="title-meta">BEST WAVE <b>${s.profile.highestWave}</b>${
                  s.profile.fastestWave10Sec ? ` · FASTEST W10 <b>${fmtTime(s.profile.fastestWave10Sec)}</b>` : ''
                }</div>`
              : `<div class="title-controls">WASD Move · Space Dash · Q Overclock · Auto/Manual [Top-Right]</div>`
          }
        </div>
      `;
      this.overlayLayer.querySelector('#btn-play-now')!.addEventListener('click', () => this.scene.enterPrepOrStart(true));
      this.overlayLayer.querySelector('#btn-open-levels')!.addEventListener('click', () => this.scene.toggleLevels(true));
      this.overlayLayer.querySelector('#btn-enter-hub')!.addEventListener('click', () => this.scene.enterPrepOrStart(false));
      return;
    }

    if (s.phase === 'prep') {
      const upgradesHtml = UPGRADE_DEFS.map((u) => {
        const lvl = s.profile.upgrades[u.key as UpgradeKey];
        const cost = lvl < u.maxLevel ? u.costs[lvl] : null;
        const canBuy = cost !== null && s.shardsBanked >= cost;
        return `
          <div class="kiosk-card" style="--uc:${u.accentHex}">
            <div class="kiosk-head">
              <span class="kiosk-title">${u.title}</span>
              <span class="kiosk-lvl">${lvl}/${u.maxLevel}</span>
            </div>
            <div class="kiosk-tag">${u.tag}</div>
            <button class="kiosk-buy ${canBuy ? '' : 'is-disabled'}" data-upg="${u.key}" ${canBuy ? '' : 'disabled'}>
              ${cost === null ? 'MAXED' : `BUY · ${cost} ◆`}
            </button>
          </div>
        `;
      }).join('');

      this.overlayLayer.innerHTML = `
        <div class="prep-bar">
          <button class="btn-secondary" id="btn-toggle-kiosk">${s.kioskOpen ? 'CLOSE KIOSK' : 'UPGRADES'}</button>
          <button class="btn-secondary" id="btn-prep-levels">LEVELS (${s.profile.maxUnlockedWave}/11)</button>
          <button class="btn-primary" id="btn-start-wave">START WAVE 1</button>
        </div>
        ${
          s.kioskOpen
            ? `<div class="kiosk-drawer">
                <div class="kiosk-drawer-head">
                  <div>
                    <div class="eyebrow">PERMANENT VAULT KIOSK</div>
                    <h3>CORE SHARDS: <span>${s.shardsBanked} ◆</span></h3>
                  </div>
                  <div class="aura-pill">AURA TIER ${s.profile.bestAuraTier}/3</div>
                </div>
                <div class="kiosk-grid">${upgradesHtml}</div>
              </div>`
            : ''
        }
      `;
      this.overlayLayer.querySelector('#btn-toggle-kiosk')!.addEventListener('click', () => this.scene.toggleKiosk());
      this.overlayLayer.querySelector('#btn-prep-levels')!.addEventListener('click', () => this.scene.toggleLevels(true));
      this.overlayLayer.querySelector('#btn-start-wave')!.addEventListener('click', () => this.scene.startRunFromPrep());
      this.overlayLayer.querySelectorAll('.kiosk-buy').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = (btn as HTMLElement).dataset.upg as UpgradeKey;
          this.scene.buyUpgrade(key);
        });
      });
      return;
    }

    if (s.phase === 'draft') {
      const cardsHtml = s.draftChoices
        .map((card, i) => {
          const rc = RARITY_COLORS[card.rarity];
          const tagsHtml = card.tags
            .map((t) => `<div class="card-tag tone-${t.tone}">${t.label}</div>`)
            .join('');
          return `
            <button class="draft-card rarity-${card.rarity}" data-idx="${i}" style="--rc:${rc.hex}">
              <div class="card-rarity">${rc.label}</div>
              <div class="card-key">[${i + 1}]</div>
              <div class="card-icon">${CARD_SVGS[card.icon]}</div>
              <div class="card-title">${card.title}</div>
              <div class="card-tags">${tagsHtml}</div>
            </button>
          `;
        })
        .join('');

      this.overlayLayer.innerHTML = `
        <div class="draft-screen">
          <div class="eyebrow" style="color:${s.heatPhase.accentHex}">WAVE ${s.wave} CLEARED · SELECT OVERCLOCK</div>
          <h2 class="draft-heading">DRAFT <span>&amp;</span> BREAK</h2>
          <div class="draft-grid">${cardsHtml}</div>
          <div class="draft-actions">
            <button class="btn-secondary" id="btn-reroll" ${s.rerolls <= 0 ? 'disabled' : ''}>
              REROLL [R] (${s.rerolls})
            </button>
            <button class="btn-secondary" id="btn-skip-draft">
              SKIP (+${s.draftSkipShards} ◆)
            </button>
            ${
              s.bloodDealAvailable
                ? `<button class="btn-crimson" id="btn-blood-deal">BLOOD DEAL (-30 HP → MYTHIC)</button>`
                : ''
            }
            ${
              s.rerolls <= 0 && !s.draftAdRerollUsed && s.rewardedAvailable
                ? `<button class="btn-amber" id="btn-ad-reroll">▶ FREE REROLL (AD)</button>`
                : ''
            }
          </div>
        </div>
      `;
      this.overlayLayer.querySelectorAll('.draft-card').forEach((el) => {
        el.addEventListener('click', () => {
          const idx = Number((el as HTMLElement).dataset.idx);
          this.scene.selectDraftCard(idx);
        });
      });
      this.overlayLayer.querySelector('#btn-reroll')!.addEventListener('click', () => this.scene.rerollDraft());
      this.overlayLayer.querySelector('#btn-skip-draft')!.addEventListener('click', () => this.scene.skipDraftForShards());
      const dealBtn = this.overlayLayer.querySelector('#btn-blood-deal');
      if (dealBtn) dealBtn.addEventListener('click', () => this.scene.takeBloodDeal());
      const adBtn = this.overlayLayer.querySelector('#btn-ad-reroll');
      if (adBtn) adBtn.addEventListener('click', () => this.scene.rerollDraftWithAd());
      return;
    }

    if (s.phase === 'boss_choice') {
      this.overlayLayer.innerHTML = `
        <div class="modal-panel is-victory">
          <div class="eyebrow" style="color:#FFB020">MIRROR SELF SHATTERED · ${fmtTime(s.runTimeSec)}</div>
          <h2>VAULT FRACTURED</h2>
          <p class="modal-sub">You beat your own build. Bank your victory bonus (+80 ◆) and ascend — or enter <b>Wave 11: Impossible Bullet Storm</b> (+3 ◆/s survived).</p>
          <div class="modal-actions">
            <button class="btn-primary" id="btn-ascend">ASCEND (+80 ◆)</button>
            <button class="btn-violet" id="btn-endless">WAVE 11 · HELLSTORM</button>
          </div>
        </div>
      `;
      this.overlayLayer.querySelector('#btn-ascend')!.addEventListener('click', () => this.scene.chooseAscend());
      this.overlayLayer.querySelector('#btn-endless')!.addEventListener('click', () => this.scene.chooseEndless());
      return;
    }

    if (s.phase === 'paused') {
      this.overlayLayer.innerHTML = `
        <div class="modal-panel">
          <div class="eyebrow">SIMULATION HALTED</div>
          <h2>PAUSED</h2>
          <div class="modal-actions">
            <button class="btn-primary" id="btn-resume">RESUME</button>
            <button class="btn-secondary" id="btn-pause-hub">VAULT HUB</button>
          </div>
        </div>
      `;
      this.overlayLayer.querySelector('#btn-resume')!.addEventListener('click', () => this.scene.togglePause());
      this.overlayLayer.querySelector('#btn-pause-hub')!.addEventListener('click', () => this.scene.enterPrepOrStart(false));
      return;
    }

    if (s.phase === 'gameover' && s.summary) {
      const sum = s.summary;
      this.overlayLayer.innerHTML = `
        <div class="modal-panel ${sum.isVictoryAscend ? 'is-victory' : 'is-defeat'}">
          <div class="eyebrow" style="color:${sum.isVictoryAscend ? '#FFB020' : '#FF2A55'}">
            ${sum.isVictoryAscend ? 'RUN ASCENDED' : 'SYSTEM FAILURE'}
          </div>
          <h2>${sum.isVictoryAscend ? 'VICTORY' : `WAVE ${sum.waveReached}`}</h2>
          <div class="summary-stats">
            <div><span>WAVE</span><b>${sum.waveReached}${sum.newHighWave ? ' ★' : ''}</b></div>
            <div><span>KILLS</span><b>${sum.kills}</b></div>
            <div><span>TIME</span><b>${fmtTime(sum.durationSec)}</b></div>
            <div><span>SHARDS</span><b class="amber">+${sum.shardsEarned} ◆</b></div>
          </div>
          ${
            sum.auraUnlocked > 0
              ? `<div class="aura-unlock">UNLOCKED AURA TIER ${sum.auraUnlocked}!</div>`
              : ''
          }
          <div class="modal-actions">
            ${sum.canRevive ? `<button class="btn-amber" id="btn-revive">▶ REVIVE (AD)</button>` : ''}
            <button class="btn-primary" id="btn-retry">RUN AGAIN</button>
            <button class="btn-secondary" id="btn-hub">UPGRADES (${sum.shardsBanked} ◆)</button>
          </div>
        </div>
      `;
      const rev = this.overlayLayer.querySelector('#btn-revive');
      if (rev) rev.addEventListener('click', () => this.scene.reviveWithAd());
      this.overlayLayer.querySelector('#btn-retry')!.addEventListener('click', () => this.scene.retryInstant());
      this.overlayLayer.querySelector('#btn-hub')!.addEventListener('click', () => this.scene.openHubFromGameOver());
      return;
    }

    this.overlayLayer.innerHTML = '';
  }

  private renderUtilityLayer(s: HudSnapshot): void {
    if (s.aimSettingsOpen) {
      const a = s.profile.aimSettings;
      const priorities: Array<{ id: AimPriority; label: string }> = [
        { id: 'closest', label: 'CLOSEST' },
        { id: 'lowest_hp', label: 'LOWEST HP' },
        { id: 'strongest', label: 'BOSS / STRONG' },
      ];
      const prioHtml = priorities
        .map(
          (p) =>
            `<button class="chip-btn ${a.priority === p.id ? 'is-selected' : ''}" data-prio="${p.id}">${p.label}</button>`,
        )
        .join('');

      this.utilityLayer.innerHTML = `
        <div class="settings-panel">
          <div class="settings-head">
            <div>
              <div class="eyebrow">TARGETING SYSTEM</div>
              <h3>AIM SETTINGS</h3>
            </div>
            <button class="icon-btn" id="btn-close-aim">✕</button>
          </div>

          <div class="setting-row">
            <span class="setting-lbl">AIM MODE</span>
            <div class="chip-row">
              <button class="chip-btn ${s.autoFire ? 'is-selected' : ''}" id="cfg-mode-auto">AUTO-AIM</button>
              <button class="chip-btn is-amber-sel ${!s.autoFire ? 'is-selected' : ''}" id="cfg-mode-man">MANUAL</button>
            </div>
          </div>

          <div class="setting-row">
            <span class="setting-lbl">TARGET PRIORITY</span>
            <div class="chip-row">${prioHtml}</div>
          </div>

          <div class="setting-row">
            <div class="setting-slider-head">
              <span class="setting-lbl">AUTO-AIM RANGE</span>
              <b id="val-aim-range">${a.range}px</b>
            </div>
            <input type="range" class="vault-slider" id="inp-aim-range" min="260" max="900" step="20" value="${a.range}" />
          </div>

          <div class="setting-row">
            <div class="setting-slider-head">
              <span class="setting-lbl">AIM SENSITIVITY / SNAP</span>
              <b id="val-aim-sens">${Math.round(a.smoothing * 100)}%</b>
            </div>
            <input type="range" class="vault-slider" id="inp-aim-sens" min="20" max="100" step="5" value="${Math.round(a.smoothing * 100)}" />
          </div>

          <div class="setting-row-inline">
            <button class="toggle-chip ${a.leadTargets ? 'is-on' : ''}" id="cfg-lead">
              LEAD TARGETS: <b>${a.leadTargets ? 'ON' : 'OFF'}</b>
            </button>
            <button class="toggle-chip ${a.showReticle ? 'is-on' : ''}" id="cfg-reticle">
              LOCK RETICLE: <b>${a.showReticle ? 'ON' : 'OFF'}</b>
            </button>
          </div>
        </div>
      `;

      this.utilityLayer.querySelector('#btn-close-aim')!.addEventListener('click', () => this.scene.toggleAimSettings(false));
      this.utilityLayer.querySelector('#cfg-mode-auto')!.addEventListener('click', () => this.scene.setAutoAimMode(true));
      this.utilityLayer.querySelector('#cfg-mode-man')!.addEventListener('click', () => this.scene.setAutoAimMode(false));
      this.utilityLayer.querySelectorAll('[data-prio]').forEach((el) => {
        el.addEventListener('click', () => {
          this.scene.updateAimSettings({ priority: (el as HTMLElement).dataset.prio as AimPriority });
        });
      });
      this.utilityLayer.querySelector('#inp-aim-range')!.addEventListener('input', (e) => {
        const val = Number((e.target as HTMLInputElement).value);
        this.scene.updateAimSettings({ range: val });
      });
      this.utilityLayer.querySelector('#inp-aim-sens')!.addEventListener('input', (e) => {
        const val = Number((e.target as HTMLInputElement).value) / 100;
        this.scene.updateAimSettings({ smoothing: val });
      });
      this.utilityLayer.querySelector('#cfg-lead')!.addEventListener('click', () => {
        this.scene.updateAimSettings({ leadTargets: !a.leadTargets });
      });
      this.utilityLayer.querySelector('#cfg-reticle')!.addEventListener('click', () => {
        this.scene.updateAimSettings({ showReticle: !a.showReticle });
      });
      return;
    }

    if (s.levelsOpen) {
      const labels: Record<number, string> = {
        3: 'ENFORCER',
        6: 'RAVAGER',
        9: 'CORE WARDEN',
        10: 'MIRROR SELF',
        11: 'HELLSTORM',
      };
      const tiles = Array.from({ length: 11 }, (_, idx) => {
        const w = idx + 1;
        const unlocked = w <= s.profile.maxUnlockedWave;
        const hp = getHeatPhaseForWave(w);
        const tag = labels[w] ?? hp.label;
        return `
          <button class="level-tile ${unlocked ? '' : 'is-locked'} ${w >= 10 ? 'is-boss' : ''}" data-wave="${w}" style="--lc:${hp.accentHex}" ${unlocked ? '' : 'disabled'}>
            <span class="lvl-num">${w < 10 ? `0${w}` : w}</span>
            <span class="lvl-tag">${unlocked ? tag : 'LOCKED'}</span>
            ${unlocked ? '' : '<span class="lvl-lock">🔒</span>'}
          </button>
        `;
      }).join('');

      this.utilityLayer.innerHTML = `
        <div class="levels-modal">
          <div class="settings-head">
            <div>
              <div class="eyebrow">SECTOR DEPLOYMENT · ${s.profile.maxUnlockedWave}/11 UNLOCKED</div>
              <h3>SELECT WAVE</h3>
            </div>
            <button class="icon-btn" id="btn-close-levels">✕</button>
          </div>
          <p class="levels-sub">Clear a wave to unlock the next. Higher waves drop you in with matched weapon tiers.</p>
          <div class="levels-grid">${tiles}</div>
        </div>
      `;

      this.utilityLayer.querySelector('#btn-close-levels')!.addEventListener('click', () => this.scene.toggleLevels(false));
      this.utilityLayer.querySelectorAll('.level-tile').forEach((btn) => {
        btn.addEventListener('click', () => {
          const w = Number((btn as HTMLElement).dataset.wave);
          this.scene.startAtWave(w, true);
        });
      });
      return;
    }

    this.utilityLayer.innerHTML = '';
  }
}
