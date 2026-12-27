import Phaser from 'phaser';
import { CardDef, HeatPhaseConfig, PALETTE, RARITY_COLORS } from './types';

export interface CoverRect {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
}

export interface GateDef {
  x: number;
  y: number;
  nx: number;
  ny: number;
  angle: number;
}

export const ARENA_RADIUS = 456;
export const MONOLITH_RADIUS = 56;

export const COVER_LAYOUT: CoverRect[] = [
  { x: -195, y: -195, w: 96, h: 32, angle: -Math.PI / 4 },
  { x: 195, y: -195, w: 96, h: 32, angle: Math.PI / 4 },
  { x: -195, y: 195, w: 96, h: 32, angle: Math.PI / 4 },
  { x: 195, y: 195, w: 96, h: 32, angle: -Math.PI / 4 },
];

export const SPAWN_GATES: GateDef[] = [
  { x: 0, y: -428, nx: 0, ny: 1, angle: Math.PI / 2 },
  { x: 428, y: 0, nx: -1, ny: 0, angle: Math.PI },
  { x: 0, y: 428, nx: 0, ny: -1, angle: -Math.PI / 2 },
  { x: -428, y: 0, nx: 1, ny: 0, angle: 0 },
];

interface DraftBeacon {
  glow: Phaser.GameObjects.Image;
  beam: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  angle: number;
}

export class ArenaRenderer {
  private scene: Phaser.Scene;
  private heatWash: Phaser.GameObjects.Rectangle;
  private monolithGlow: Phaser.GameObjects.Image;
  private monolithCore: Phaser.GameObjects.Arc;
  private monolithVeins: Phaser.GameObjects.Graphics;
  private rimChevrons: Phaser.GameObjects.Graphics;
  private gateIndicators: Phaser.GameObjects.Graphics;
  private startPad: Phaser.GameObjects.Arc;
  private startPadOuter: Phaser.GameObjects.Arc;
  private bossSpotlight: Phaser.GameObjects.Image;
  private draftBeacons: DraftBeacon[] = [];
  private gateFlash: number[] = [0, 0, 0, 0];
  private currentHeat: HeatPhaseConfig;
  private ventTimer = 0;
  private ventEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private dustEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private elapsed = 0;
  private showStartPad = true;

  constructor(scene: Phaser.Scene, initialHeat: HeatPhaseConfig) {
    this.scene = scene;
    this.currentHeat = initialHeat;

    // Octagonal matte concrete floor
    scene.add.image(0, 0, 'vault_floor').setDepth(-20);

    // Subtle atmospheric floor glow beneath the central monolith
    this.monolithGlow = scene.add
      .image(0, 0, 'soft_glow')
      .setScale(5.6)
      .setAlpha(0.28)
      .setTint(initialHeat.accentNum)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-15);

    // Dynamic ambient heat wash over arena
    this.heatWash = scene.add
      .rectangle(0, 0, 1800, 1800, initialHeat.washNum, initialHeat.washAlpha)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setDepth(-14);

    // Outer rim warning chevrons
    this.rimChevrons = scene.add.graphics().setDepth(-12);

    // Spawn gate telegraph strips
    this.gateIndicators = scene.add.graphics().setDepth(-11);

    // Prep / hub Start Pad south of monolith
    this.startPadOuter = scene.add
      .arc(0, 155, 42, 0, 360, false, 0x00e5ff, 0.08)
      .setStrokeStyle(2.5, PALETTE.cyan, 0.85)
      .setDepth(-10);
    this.startPad = scene.add
      .arc(0, 155, 28, 0, 360, false, 0x00e5ff, 0.14)
      .setStrokeStyle(1.5, PALETTE.cyan, 0.6)
      .setDepth(-10);

    // Cover blocks (angled brushed steel ribs)
    for (const c of COVER_LAYOUT) {
      scene.add
        .image(c.x, c.y, 'cover_block')
        .setDisplaySize(c.w + 8, c.h + 10)
        .setRotation(c.angle)
        .setDepth(2);
    }

    // Central Monolith / Vault Pillar
    scene.add.image(0, 0, 'vault_monolith').setDepth(5);
    this.monolithVeins = scene.add.graphics().setDepth(6);
    this.monolithCore = scene.add
      .arc(0, 0, 14, 0, 360, false, initialHeat.veinColorNum, 0.95)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(7);

    // Stark bright spotlight illuminating center pit (especially for Fracture boss!)
    this.bossSpotlight = scene.add
      .image(0, 0, 'soft_glow')
      .setScale(4.8)
      .setTint(0xffffff)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(18);

    // 3 world-space draft light beacons around the monolith
    const beaconAngles = [-Math.PI * 0.72, -Math.PI * 0.5, -Math.PI * 0.28];
    for (const angle of beaconAngles) {
      const bx = Math.cos(angle) * 112;
      const by = Math.sin(angle) * 112;
      const glow = scene.add
        .image(bx, by, 'soft_glow')
        .setScale(1.8)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0)
        .setDepth(22);
      const beam = scene.add
        .image(bx, by, 'light_beam')
        .setOrigin(0.5, 1)
        .setDisplaySize(54, 420)
        .setAlpha(0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(23);
      const ring = scene.add
        .arc(bx, by, 30, 0, 360, false, PALETTE.cyan, 0)
        .setStrokeStyle(3, PALETTE.cyan, 0)
        .setDepth(21);
      this.draftBeacons.push({ glow, beam, ring, angle });
    }

    // Calm floating vault dust motes (low cost, high atmosphere)
    this.dustEmitter = scene.add.particles(0, 0, 'spark_dot', {
      x: { min: -420, max: 420 },
      y: { min: -420, max: 420 },
      speedY: { min: -14, max: -4 },
      speedX: { min: -8, max: 8 },
      lifespan: { min: 2600, max: 4800 },
      scale: { start: 0.2, end: 0.04 },
      alpha: { start: 0.26, end: 0 },
      quantity: 1,
      frequency: 190,
      tint: [0x88b4e6, 0x00e5ff],
      blendMode: Phaser.BlendModes.ADD,
    });
    this.dustEmitter.setDepth(-6);

    // Rising floor vent embers (activated during Overload / Critical Mass / Fracture)
    this.ventEmitter = scene.add.particles(0, 0, 'spark_dot', {
      speedY: { min: -95, max: -45 },
      speedX: { min: -18, max: 18 },
      lifespan: { min: 650, max: 1150 },
      scale: { start: 0.42, end: 0.06 },
      alpha: { start: 0.78, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    this.ventEmitter.setDepth(-4);
  }

  setHeatPhase(heat: HeatPhaseConfig): void {
    this.currentHeat = heat;
    this.scene.tweens.add({
      targets: this.heatWash,
      alpha: heat.washAlpha,
      duration: 900,
      ease: 'Sine.easeInOut',
    });
    this.heatWash.setFillStyle(heat.washNum, heat.washAlpha);
    this.monolithGlow.setTint(heat.accentNum);
    this.monolithCore.setFillStyle(heat.veinColorNum, 0.95);
    this.scene.tweens.add({
      targets: this.bossSpotlight,
      alpha: heat.id === 'fracture' ? 0.16 : 0,
      duration: 1100,
      ease: 'Sine.easeInOut',
    });
  }

  setStartPadVisible(visible: boolean): void {
    this.showStartPad = visible;
    this.startPad.setVisible(visible);
    this.startPadOuter.setVisible(visible);
  }

  triggerGateTelegraph(gateIndex: number): void {
    if (gateIndex >= 0 && gateIndex < 4) {
      this.gateFlash[gateIndex] = 1.0;
    }
  }

  showDraftBeacons(cards: CardDef[]): void {
    this.draftBeacons.forEach((b, i) => {
      const card = cards[i];
      if (!card) return;
      const color = RARITY_COLORS[card.rarity].num;
      b.glow.setTint(color);
      b.beam.setTint(color);
      b.ring.setStrokeStyle(3, color, 0.95);
      b.ring.setFillStyle(color, 0.12);

      this.scene.tweens.killTweensOf([b.glow, b.beam, b.ring]);
      this.scene.tweens.add({
        targets: b.glow,
        alpha: 0.72,
        scale: { from: 1.0, to: 2.3 },
        duration: 420,
        ease: 'Back.easeOut',
      });
      this.scene.tweens.add({
        targets: b.beam,
        alpha: { from: 0, to: 0.48 },
        scaleY: { from: 0.1, to: 1.15 },
        duration: 380,
        ease: 'Cubic.easeOut',
      });
      this.scene.tweens.add({
        targets: b.ring,
        alpha: { from: 0, to: 1 },
        scale: { from: 0.4, to: 1.15 },
        duration: 450,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
  }

  hideDraftBeacons(): void {
    for (const b of this.draftBeacons) {
      this.scene.tweens.killTweensOf([b.glow, b.beam, b.ring]);
      this.scene.tweens.add({
        targets: [b.glow, b.beam, b.ring],
        alpha: 0,
        duration: 240,
      });
    }
  }

  update(dt: number, isBossActive: boolean): void {
    this.elapsed += dt;
    const h = this.currentHeat;

    // Monolith breathing pulse
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * h.chevronPulseSpeed);
    this.monolithGlow.setAlpha(0.2 + pulse * 0.15 + (isBossActive ? 0.12 : 0));
    this.monolithGlow.setScale(5.2 + pulse * 0.65);
    this.monolithCore.setScale(0.92 + pulse * 0.16);

    // Monolith energized veins
    this.monolithVeins.clear();
    this.monolithVeins.lineStyle(2.5, h.veinColorNum, h.veinAlpha * (0.65 + pulse * 0.35));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const x1 = Math.cos(a) * 18;
      const y1 = Math.sin(a) * 18;
      const x2 = Math.cos(a) * 51;
      const y2 = Math.sin(a) * 51;
      this.monolithVeins.beginPath();
      this.monolithVeins.moveTo(x1, y1);
      this.monolithVeins.lineTo(x2, y2);
      this.monolithVeins.strokePath();
    }

    // Outer rim emissive chevron segments
    this.rimChevrons.clear();
    const chevAlpha = 0.25 + pulse * 0.52;
    this.rimChevrons.lineStyle(4, h.chevronColorNum, chevAlpha);
    for (let i = 0; i < 8; i++) {
      const a1 = Math.PI / 8 + (i * Math.PI) / 4;
      const a2 = a1 + Math.PI / 4;
      const mx = (Math.cos(a1) + Math.cos(a2)) * 0.5 * 462;
      const my = (Math.sin(a1) + Math.sin(a2)) * 0.5 * 462;
      const dx = Math.cos(a2) - Math.cos(a1);
      const dy = Math.sin(a2) - Math.sin(a1);
      const len = Math.hypot(dx, dy) || 1;
      const ux = (dx / len) * 68;
      const uy = (dy / len) * 68;
      this.rimChevrons.beginPath();
      this.rimChevrons.moveTo(mx - ux, my - uy);
      this.rimChevrons.lineTo(mx + ux, my + uy);
      this.rimChevrons.strokePath();
    }

    // Spawn gate telegraph warning bars
    this.gateIndicators.clear();
    for (let i = 0; i < 4; i++) {
      const g = SPAWN_GATES[i];
      this.gateFlash[i] = Math.max(0, this.gateFlash[i] - dt * 1.15);
      const f = this.gateFlash[i];
      const baseAlpha = 0.22 + f * 0.78;
      const col = f > 0.08 ? PALETTE.crimson : 0x4b5568;
      const tx = -g.ny;
      const ty = g.nx;
      this.gateIndicators.lineStyle(6 + f * 4, col, baseAlpha);
      this.gateIndicators.beginPath();
      this.gateIndicators.moveTo(g.x - tx * 46, g.y - ty * 46);
      this.gateIndicators.lineTo(g.x + tx * 46, g.y + ty * 46);
      this.gateIndicators.strokePath();

      if (f > 0.05) {
        this.gateIndicators.fillStyle(PALETTE.crimson, f * 0.24);
        this.gateIndicators.fillCircle(g.x + g.nx * 26, g.y + g.ny * 26, 26 + (1 - f) * 24);
      }
    }

    // Prep start pad pulse
    if (this.showStartPad) {
      const sp = 0.5 + 0.5 * Math.sin(this.elapsed * 3.8);
      this.startPadOuter.setScale(0.95 + sp * 0.14);
      this.startPad.setFillStyle(PALETTE.cyan, 0.1 + sp * 0.12);
    }

    // Floor vents emit sparks when arena heats up (Waves 4+)
    if (h.ventActive) {
      this.ventTimer -= dt;
      if (this.ventTimer <= 0) {
        this.ventTimer = h.id === 'fracture' ? 0.08 : 0.16;
        const corner = COVER_LAYOUT[Math.floor(Math.random() * COVER_LAYOUT.length)];
        const vx = corner.x * 1.48 + (Math.random() - 0.5) * 32;
        const vy = corner.y * 1.48 + (Math.random() - 0.5) * 32;
        this.ventEmitter.setParticleTint(h.accentNum);
        this.ventEmitter.emitParticleAt(vx, vy, 1);
      }
    }
  }
}
