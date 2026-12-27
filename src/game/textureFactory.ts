import Phaser from 'phaser';
import { PALETTE } from './types';

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function addConcreteNoise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha = 0.04,
  count = 4500,
): void {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 1 + Math.random() * 2.2;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? `rgba(180,200,230,${alpha * 0.7})` : `rgba(8,10,16,${alpha})`;
    ctx.fillRect(x, y, r, r);
  }
}

export function generateAllTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('vault_floor')) return;

  // 1. Octagonal matte concrete arena floor (1024x1024 crisp procedural art)
  {
    const size = 1024;
    const cx = size / 2;
    const cy = size / 2;
    const r = 472;
    const { canvas, ctx } = makeCanvas(size, size);

    // Subtle matte radial floor pool (brighter slate in center pit, deeper edges)
    const drawOct = (radius: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 8) + (i * Math.PI) / 4;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    ctx.save();
    drawOct(r);
    ctx.clip();

    const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, r * 1.05);
    grad.addColorStop(0, '#252c38');
    grad.addColorStop(0.42, '#1f2532');
    grad.addColorStop(0.82, '#181c26');
    grad.addColorStop(1, '#12161f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Concrete slab grid lines (subtle industrial panels)
    ctx.strokeStyle = 'rgba(12, 16, 24, 0.55)';
    ctx.lineWidth = 2;
    const step = 64;
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let y = 0; y <= size; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    // Subtle inner highlight bevel on slabs
    ctx.strokeStyle = 'rgba(120, 140, 175, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 2; x <= size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }

    // Diagonal cardinal lane strips leading from 4 outer gates to monolith
    ctx.save();
    ctx.strokeStyle = 'rgba(75, 85, 104, 0.38)';
    ctx.lineWidth = 54;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(18, 22, 31, 0.65)';
    ctx.lineWidth = 2;
    for (const off of [-27, 27]) {
      ctx.beginPath();
      ctx.moveTo(cx - r, cy + off);
      ctx.lineTo(cx + r, cy + off);
      ctx.moveTo(cx + off, cy - r);
      ctx.lineTo(cx + off, cy + r);
      ctx.stroke();
    }
    ctx.restore();

    // Recessed tactical range rings
    for (const ringR of [125, 225, 340, 415]) {
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = ringR === 340 ? 'rgba(95, 112, 140, 0.25)' : 'rgba(8, 11, 18, 0.5)';
      ctx.lineWidth = ringR === 340 ? 2 : 3;
      ctx.stroke();
    }

    // Brushed concrete roughness speckle
    addConcreteNoise(ctx, size, size, 0.055, 6500);

    // Subtle recessed inner rim step
    drawOct(r - 22);
    ctx.strokeStyle = 'rgba(9, 12, 19, 0.72)';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.restore();

    // Outer thick brushed steel octagonal parapet
    drawOct(r + 18);
    ctx.strokeStyle = '#384152';
    ctx.lineWidth = 36;
    ctx.stroke();

    drawOct(r + 36);
    ctx.strokeStyle = '#141822';
    ctx.lineWidth = 4;
    ctx.stroke();

    drawOct(r);
    ctx.strokeStyle = '#4b5568';
    ctx.lineWidth = 3;
    ctx.stroke();

    scene.textures.addCanvas('vault_floor', canvas);
  }

  // 2. Central Monolith / Vault Core pillar
  {
    const s = 148;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    // Grounded contact shadow
    const sh = ctx.createRadialGradient(c, c + 6, 18, c, c + 6, 68);
    sh.addColorStop(0, 'rgba(4, 6, 12, 0.8)');
    sh.addColorStop(1, 'rgba(4, 6, 12, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, s, s);

    // Octagonal brushed steel plinth
    const drawOct = (r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        const px = c + Math.cos(a) * r;
        const py = c + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    drawOct(56);
    const baseGrad = ctx.createLinearGradient(0, 0, s, s);
    baseGrad.addColorStop(0, '#4b5568');
    baseGrad.addColorStop(0.5, '#343d4e');
    baseGrad.addColorStop(1, '#202633');
    ctx.fillStyle = baseGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#181c26';
    ctx.stroke();

    // Inner bevel plate
    drawOct(42);
    ctx.fillStyle = '#202633';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#4b5568';
    ctx.stroke();

    // Corner armor ribs
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(a);
      ctx.fillStyle = '#4b5568';
      ctx.fillRect(22, -6, 30, 12);
      ctx.strokeStyle = '#12161f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(22, -6, 30, 12);
      ctx.restore();
    }

    // Core dark glass lens socket
    ctx.beginPath();
    ctx.arc(c, c, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#101520';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#4b5568';
    ctx.stroke();

    scene.textures.addCanvas('vault_monolith', canvas);
  }

  // 3. Cover block (angled brushed steel rib)
  {
    const w = 110;
    const h = 44;
    const { canvas, ctx } = makeCanvas(w, h);

    // Subtle shadow
    ctx.fillStyle = 'rgba(4, 7, 13, 0.55)';
    ctx.beginPath();
    ctx.roundRect(4, 8, w - 8, h - 8, 6);
    ctx.fill();

    // Main brushed steel block
    const g = ctx.createLinearGradient(0, 0, 0, h - 6);
    g.addColorStop(0, '#546075');
    g.addColorStop(0.35, '#3b4557');
    g.addColorStop(1, '#262d3b');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(4, 3, w - 8, h - 10, 6);
    ctx.fill();
    ctx.strokeStyle = '#141923';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top bevel seam
    ctx.fillStyle = '#242b38';
    ctx.fillRect(14, 10, w - 28, h - 24);
    ctx.fillStyle = '#5c6980';
    ctx.fillRect(10, 6, w - 20, 2.5);

    // Side rivets
    ctx.fillStyle = '#151a24';
    for (const rx of [12, w - 12]) {
      ctx.beginPath();
      ctx.arc(rx, 19, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    scene.textures.addCanvas('cover_block', canvas);
  }

  // 4. Player operator (crisp forward-facing mecha silhouette)
  {
    const s = 64;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    // Subtle gun barrel pointing right (+X)
    ctx.fillStyle = '#4b5568';
    ctx.fillRect(c + 4, c - 4, 24, 8);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(c + 22, c - 2.5, 8, 5);

    // Shoulders
    ctx.fillStyle = '#384152';
    ctx.strokeStyle = '#0e1219';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(c - 15, c - 18, 26, 36, 9);
    ctx.fill();
    ctx.stroke();

    // Armored chassis plate
    ctx.fillStyle = '#252c38';
    ctx.beginPath();
    ctx.arc(c - 2, c, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan visor facing +X
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.roundRect(c + 1, c - 8, 8, 16, 4);
    ctx.fill();

    // Crisp rim highlight
    ctx.fillStyle = '#e8fbff';
    ctx.fillRect(c + 4, c - 5, 2.5, 10);

    scene.textures.addCanvas('player_unit', canvas);
  }

  // 4b. Mirror Self boss (inverted crimson-violet duplicate of the player operator)
  {
    const s = 64;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    // Subtle crimson-violet aura rim
    const glow = ctx.createRadialGradient(c, c, 8, c, c, 30);
    glow.addColorStop(0, 'rgba(181, 76, 255, 0.35)');
    glow.addColorStop(0.6, 'rgba(255, 42, 85, 0.25)');
    glow.addColorStop(1, 'rgba(255, 42, 85, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, s, s);

    // Gun barrel pointing right (+X)
    ctx.fillStyle = '#2c2238';
    ctx.fillRect(c + 4, c - 4.5, 25, 9);
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(c + 22, c - 2.5, 8, 5);

    // Shoulders
    ctx.fillStyle = '#23192d';
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(c - 15, c - 18, 26, 36, 9);
    ctx.fill();
    ctx.stroke();

    // Armored chassis plate
    ctx.fillStyle = '#181120';
    ctx.strokeStyle = '#b54cff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c - 2, c, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing crimson-violet visor facing +X
    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.roundRect(c + 1, c - 8, 8, 16, 4);
    ctx.fill();

    // Crisp rim highlight
    ctx.fillStyle = '#ffe5ee';
    ctx.fillRect(c + 4, c - 5, 2.5, 10);

    scene.textures.addCanvas('clone_unit', canvas);
  }

  // 5. Enemy: Striker (fast crimson diamond drone)
  {
    const s = 52;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = '#252b36';
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(c + 18, c);
    ctx.lineTo(c - 8, c - 15);
    ctx.lineTo(c - 15, c);
    ctx.lineTo(c - 8, c + 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.moveTo(c + 10, c);
    ctx.lineTo(c - 3, c - 6);
    ctx.lineTo(c - 3, c + 6);
    ctx.closePath();
    ctx.fill();

    scene.textures.addCanvas('enemy_striker', canvas);
  }

  // 6. Enemy: Rifleman (angular turret bot)
  {
    const s = 56;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = '#4b5568';
    ctx.fillRect(c + 4, c - 3.5, 20, 7);
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(c + 18, c - 2, 7, 4);

    ctx.fillStyle = '#242b38';
    ctx.strokeStyle = '#0e1118';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(c - 15, c - 15, 28, 30, 5);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 2;
    ctx.strokeRect(c - 10, c - 10, 18, 20);

    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(c + 2, c, 4.5, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('enemy_rifleman', canvas);
  }

  // 7. Enemy: Bruiser (heavy hex mech)
  {
    const s = 72;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = '#2c3444';
    ctx.strokeStyle = '#0d1018';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = c + Math.cos(a) * 25;
      const py = c + Math.sin(a) * 25;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, 15, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(c + 8, c - 7, 11, 14);
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(c - 3, c, 6, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('enemy_bruiser', canvas);
  }

  // 8. Enemy: Splicer (sleek violet-crimson wing dasher)
  {
    const s = 54;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    ctx.fillStyle = '#281e36';
    ctx.strokeStyle = '#b54cff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(c + 20, c);
    ctx.lineTo(c - 4, c - 17);
    ctx.lineTo(c - 14, c - 6);
    ctx.lineTo(c - 8, c);
    ctx.lineTo(c - 14, c + 6);
    ctx.lineTo(c - 4, c + 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(c + 3, c, 4.5, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('enemy_splicer', canvas);
  }

  // 9. Boss: Core Warden (massive octagonal titan silhouette)
  {
    const s = 128;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);

    // Outer armor claws
    ctx.fillStyle = '#202633';
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillRect(28, -10, 26, 20);
      ctx.strokeRect(28, -10, 26, 20);
      ctx.restore();
    }

    // Core octagonal hull
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      const px = c + Math.cos(a) * 40;
      const py = c + Math.sin(a) * 40;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#1b202b';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4b5568';
    ctx.stroke();

    // Glowing furnace ring
    ctx.beginPath();
    ctx.arc(c, c, 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Eye core
    const g = ctx.createRadialGradient(c, c, 2, c, c, 17);
    g.addColorStop(0, '#fff0f3');
    g.addColorStop(0.4, '#ff2a55');
    g.addColorStop(1, '#5a0018');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, 17, 0, Math.PI * 2);
    ctx.fill();

    scene.textures.addCanvas('enemy_boss', canvas);
  }

  // 10. Soft radial glow sprite (reused with tint & ADD blend!)
  {
    const s = 128;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    scene.textures.addCanvas('soft_glow', canvas);
  }

  // 11. Bullet capsule & particle spark
  {
    const { canvas, ctx } = makeCanvas(28, 12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(1, 1, 26, 10, 5);
    ctx.fill();
    scene.textures.addCanvas('bullet_pill', canvas);
  }

  {
    const { canvas, ctx } = makeCanvas(16, 16);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8, 8, 6, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('spark_dot', canvas);
  }

  // 12. Core Shard pickup (amber diamond crystal)
  {
    const s = 28;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#ffb020';
    ctx.strokeStyle = '#fff6da';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c, 2);
    ctx.lineTo(s - 5, c);
    ctx.lineTo(c, s - 2);
    ctx.lineTo(5, c);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff4d2';
    ctx.beginPath();
    ctx.moveTo(c, 7);
    ctx.lineTo(c + 4, c);
    ctx.lineTo(c, c + 4);
    ctx.lineTo(c - 4, c);
    ctx.closePath();
    ctx.fill();

    scene.textures.addCanvas('shard_crystal', canvas);
  }

  // 13. Vertical volumetric light beam (soft tapered top & glowing core)
  {
    const w = 64;
    const h = 360;
    const { canvas, ctx } = makeCanvas(w, h);
    const vGrad = ctx.createLinearGradient(0, h, 0, 0);
    vGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    vGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.48)');
    vGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, w, h);

    // Mask horizontally with soft bell curve so edges feather cleanly
    ctx.globalCompositeOperation = 'destination-in';
    const hGrad = ctx.createLinearGradient(0, 0, w, 0);
    hGrad.addColorStop(0, 'rgba(255,255,255,0)');
    hGrad.addColorStop(0.32, 'rgba(255,255,255,0.75)');
    hGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
    hGrad.addColorStop(0.68, 'rgba(255,255,255,0.75)');
    hGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    scene.textures.addCanvas('light_beam', canvas);
  }

  // 14. Crisp vignette overlay (subtle, never harsh)
  {
    const s = 512;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    const g = ctx.createRadialGradient(c, c, s * 0.28, c, c, s * 0.56);
    g.addColorStop(0, 'rgba(6, 9, 15, 0)');
    g.addColorStop(1, 'rgba(6, 9, 15, 0.78)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    scene.textures.addCanvas('vignette_tex', canvas);
  }

  // 15. Enemy: Shieldbearer (heavy bot with glowing front shield arc facing +X)
  {
    const s = 68;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#252c38';
    ctx.strokeStyle = '#0d1018';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(c - 18, c - 16, 28, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(c - 4, c, 5, 0, Math.PI * 2);
    ctx.fill();

    // Thick cyan-amber directional shield wall in front (+X)
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(c - 2, c, 24, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();

    ctx.strokeStyle = '#d8fcff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c - 2, c, 24, -Math.PI * 0.3, Math.PI * 0.3);
    ctx.stroke();
    scene.textures.addCanvas('enemy_shieldbearer', canvas);
  }

  // 16. Enemy: Splitter (triangular lime-cyan cluster pod)
  {
    const s = 54;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#1b2b30';
    ctx.strokeStyle = '#4ef2b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const px = c + Math.cos(a) * 18;
      const py = c + Math.sin(a) * 18;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3 glowing mini cores inside
    ctx.fillStyle = '#4ef2b8';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * 6, c + Math.sin(a) * 6, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    scene.textures.addCanvas('enemy_splitter', canvas);
  }

  // 17. Enemy: Kamikaze (spiked ticking bomb drone)
  {
    const s = 52;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#33151d';
    ctx.strokeStyle = '#ff6a2b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 18 : 11;
      const px = c + Math.cos(a) * r;
      const py = c + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(c, c, 6, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('enemy_kamikaze', canvas);
  }

  // 18. Enemy: Link Medic (support hex with glowing green cross)
  {
    const s = 54;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#182b27';
    ctx.strokeStyle = '#38f2a6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(c, c, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38f2a6';
    ctx.fillRect(c - 3, c - 9, 6, 18);
    ctx.fillRect(c - 9, c - 3, 18, 6);
    scene.textures.addCanvas('enemy_medic', canvas);
  }

  // 19. Golden Loot Drone (sleek amber bonus target)
  {
    const s = 56;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#382a10';
    ctx.strokeStyle = '#ffd666';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(c + 20, c);
    ctx.lineTo(c, c - 14);
    ctx.lineTo(c - 18, c);
    ctx.lineTo(c, c + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(c, c, 5.5, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('loot_drone', canvas);
  }

  // 20. Explosive Fuel Cell (interactive arena barrel)
  {
    const s = 44;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#2d181e';
    ctx.strokeStyle = '#ff5733';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(c, c, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.moveTo(c, c - 8);
    ctx.lineTo(c + 7, c + 5);
    ctx.lineTo(c - 7, c + 5);
    ctx.closePath();
    ctx.fill();
    scene.textures.addCanvas('fuel_cell', canvas);
  }

  // 21. EMP Pylon (cyan shock pillar)
  {
    const s = 44;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#122633';
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(c - 13, c - 13, 26, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#e0fbff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(c + 2, c - 8);
    ctx.lineTo(c - 5, c + 1);
    ctx.lineTo(c + 1, c + 1);
    ctx.lineTo(c - 2, c + 8);
    ctx.stroke();
    scene.textures.addCanvas('emp_pylon', canvas);
  }

  // 22. Orbital Plasma Saw Blade
  {
    const s = 40;
    const c = s / 2;
    const { canvas, ctx } = makeCanvas(s, s);
    ctx.fillStyle = '#b54cff';
    ctx.strokeStyle = '#f3d9ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const r = i % 2 === 0 ? 17 : 9;
      const px = c + Math.cos(a) * r;
      const py = c + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0e121a';
    ctx.beginPath();
    ctx.arc(c, c, 4.5, 0, Math.PI * 2);
    ctx.fill();
    scene.textures.addCanvas('orbital_blade', canvas);
  }

  // Suppress unused import hint if palette adjusted
  void PALETTE;
}
