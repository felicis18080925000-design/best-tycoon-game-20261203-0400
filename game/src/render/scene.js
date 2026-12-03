// The plaza backdrop: dusk-to-midnight sky, skyline, stone lanes, river boats, gate and festoons.
import { HUD_HEIGHT, PANEL_X, PLOT, VIEW, WALKWAYS } from '../config.js';
import { createRandom } from '../random.js';
import { FONT, disc, glow, lantern, poly, segments, shade, text, trace } from './draw.js';

const SKY_BOTTOM = 158;
const RIVER_TOP = 748;
let groundCache = null;
let skylineCache = null;

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function buildSkyline() {
  const canvas = makeCanvas(PANEL_X, SKY_BOTTOM);
  const ctx = canvas.getContext('2d');
  const rng = createRandom(42);
  // Far hills.
  ctx.fillStyle = '#2a2147';
  ctx.beginPath();
  ctx.moveTo(0, SKY_BOTTOM);
  for (let x = 0; x <= PANEL_X; x += 40) ctx.lineTo(x, 118 - Math.sin(x / 130) * 16 - Math.sin(x / 47) * 5);
  ctx.lineTo(PANEL_X, SKY_BOTTOM);
  ctx.fill();
  // Towers with lit windows.
  for (let x = -10; x < PANEL_X; ) {
    const w = rng.int(26, 58);
    const h = rng.int(26, 70);
    const top = SKY_BOTTOM - 10 - h;
    ctx.fillStyle = rng.pick(['#1d1834', '#221b3b', '#191530']);
    ctx.fillRect(x, top, w, h + 10);
    if (rng.chance(0.3)) poly(ctx, ctx.fillStyle, [[x - 4, top], [x + w / 2, top - 12], [x + w + 4, top]]);
    for (let wy = top + 6; wy < SKY_BOTTOM - 8; wy += 9) {
      for (let wx = x + 4; wx < x + w - 5; wx += 8) {
        if (rng.chance(0.3)) {
          ctx.fillStyle = rng.pick(['#ffd27a', '#ffb85c', '#fff0b8', '#9ad7ff']);
          ctx.globalAlpha = rng.range(0.4, 0.9);
          ctx.fillRect(wx, wy, 3, 4);
          ctx.globalAlpha = 1;
        }
      }
    }
    x += w + rng.int(-6, 10);
  }
  // A pagoda on the hill: an original landmark for Lantern Lane.
  const px = 690;
  ctx.fillStyle = '#15112a';
  for (let tier = 0; tier < 4; tier += 1) {
    const y = 70 + tier * 16;
    const half = 14 + tier * 6;
    ctx.fillRect(px - half + 6, y, (half - 6) * 2, 16);
    ctx.beginPath();
    ctx.moveTo(px - half - 6, y + 2);
    ctx.quadraticCurveTo(px, y - 10, px + half + 6, y + 2);
    ctx.lineTo(px + half, y + 5);
    ctx.lineTo(px - half, y + 5);
    ctx.fill();
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(px - 3, y + 8, 6, 5);
    ctx.fillStyle = '#15112a';
  }
  ctx.fillRect(px - 1, 52, 2, 18);
  return canvas;
}

function buildGround() {
  const canvas = makeCanvas(PANEL_X, VIEW.height - SKY_BOTTOM);
  const ctx = canvas.getContext('2d');
  const oy = SKY_BOTTOM;
  const rng = createRandom(9);
  // Plaza stone.
  const base = ctx.createLinearGradient(0, 0, 0, canvas.height);
  base.addColorStop(0, '#4b3a4c');
  base.addColorStop(1, '#3a2c3c');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 22) {
    for (let x = (y / 22) % 2 ? -18 : 0; x < canvas.width; x += 36) {
      ctx.fillStyle = shade('#4a3949', rng.range(-0.12, 0.08));
      ctx.fillRect(x + 1, y + 1, 34, 20);
    }
  }
  // Lanes: warm brick paths where the guests walk.
  for (const lane of WALKWAYS) {
    const top = lane - 28 - oy;
    const grad = ctx.createLinearGradient(0, top, 0, top + 56);
    grad.addColorStop(0, '#7a5a4a');
    grad.addColorStop(1, '#6a4b3e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, top, PANEL_X, 56);
    for (let x = 0; x < PANEL_X; x += 28) {
      for (let row = 0; row < 4; row += 1) {
        ctx.fillStyle = shade('#7d5c4b', rng.range(-0.12, 0.1));
        ctx.fillRect(x + (row % 2) * 14 + 1, top + row * 14 + 1, 26, 12);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, top, PANEL_X, 3);
    ctx.fillStyle = 'rgba(255,220,170,0.12)';
    ctx.fillRect(0, top + 53, PANEL_X, 3);
  }
  // Side aisles.
  for (const ax of [12, 922]) {
    ctx.fillStyle = '#6a4b3e';
    ctx.fillRect(ax, WALKWAYS[0] - 28 - oy, 46, WALKWAYS[2] - WALKWAYS[0] + 56);
    for (let y = WALKWAYS[0] - 28 - oy; y < WALKWAYS[2] + 28 - oy; y += 14) {
      for (let x = ax; x < ax + 46; x += 23) {
        ctx.fillStyle = shade('#7a5a4a', rng.range(-0.12, 0.1));
        ctx.fillRect(x + 1, y + 1, 21, 12);
      }
    }
  }
  // Riverbank.
  const riverTop = RIVER_TOP - oy;
  ctx.fillStyle = '#5b4a3a';
  ctx.fillRect(0, riverTop - 8, PANEL_X, 10);
  for (let x = 0; x < PANEL_X; x += 24) {
    ctx.fillStyle = shade('#6d5a48', rng.range(-0.15, 0.1));
    ctx.fillRect(x + 1, riverTop - 8, 22, 8);
  }
  return canvas;
}

/** 0 at 17:00 dusk, 1 by full night. */
export function nightness(state) {
  if (state.phase === 'prep') return 0.15;
  const f = state.clock / ((24 - 17) * 12);
  return Math.min(1, 0.25 + f * 2.2);
}

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export function drawSky(ctx, time, dark) {
  const grad = ctx.createLinearGradient(0, HUD_HEIGHT, 0, SKY_BOTTOM);
  grad.addColorStop(0, mix('#5a3d7a', '#0f0b26', dark));
  grad.addColorStop(0.6, mix('#c0607a', '#2a1b4a', dark));
  grad.addColorStop(1, mix('#f2a05a', '#4a2a5a', dark));
  ctx.fillStyle = grad;
  ctx.fillRect(0, HUD_HEIGHT, PANEL_X, SKY_BOTTOM - HUD_HEIGHT);
  const rng = createRandom(3);
  for (let i = 0; i < 70; i += 1) {
    const x = rng.range(0, PANEL_X);
    const y = rng.range(HUD_HEIGHT + 2, SKY_BOTTOM - 30);
    const tw = 0.5 + 0.5 * Math.sin(time * rng.range(1, 3) + i);
    ctx.globalAlpha = dark * (0.3 + 0.6 * tw);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  const mx = 120;
  const my = 100 - dark * 8;
  glow(ctx, mx, my, 70, 'rgba(255,240,200,0.55)', 0.5 + dark * 0.5);
  disc(ctx, mx, my, 17, '#fff4d0');
  ctx.fillStyle = 'rgba(220,200,160,0.5)';
  ctx.beginPath();
  ctx.arc(mx - 5, my - 3, 4, 0, Math.PI * 2);
  ctx.arc(mx + 6, my + 5, 3, 0, Math.PI * 2);
  ctx.fill();
  if (!skylineCache) skylineCache = buildSkyline();
  ctx.drawImage(skylineCache, 0, 0);
}

/** A sagging string of lanterns between two points. */
export function festoon(ctx, x1, y1, x2, y2, sag, spacing, time, colors) {
  ctx.strokeStyle = 'rgba(20,10,20,0.8)';
  ctx.lineWidth = 1.5;
  const rope = [];
  for (let i = 0; i <= 30; i += 1) rope.push([x1 + (x2 - x1) * (i / 30), y1 + (y2 - y1) * (i / 30) + Math.sin(Math.PI * (i / 30)) * sag]);
  trace(ctx, rope);
  ctx.stroke();
  const count = Math.floor(Math.abs(x2 - x1) / spacing);
  for (let i = 1; i < count; i += 1) {
    const t = i / count;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * sag + 7 + Math.sin(time * 1.5 + i) * 1.2;
    lantern(ctx, x, y, 5.5, colors[i % colors.length], 0.8);
  }
}

export function drawGround(ctx) {
  if (!groundCache) groundCache = buildGround();
  ctx.drawImage(groundCache, 0, SKY_BOTTOM);
  ctx.fillStyle = '#1c1426';
  ctx.fillRect(0, SKY_BOTTOM - 4, PANEL_X, 6);
}

/** Lanterns floating on the river and moonlight on the water. */
export function drawRiver(ctx, time, dark) {
  const grad = ctx.createLinearGradient(0, RIVER_TOP, 0, VIEW.height);
  grad.addColorStop(0, mix('#3b5f86', '#14284a', dark));
  grad.addColorStop(1, mix('#2a4568', '#0b1630', dark));
  ctx.fillStyle = grad;
  ctx.fillRect(0, RIVER_TOP, PANEL_X, VIEW.height - RIVER_TOP);
  ctx.strokeStyle = 'rgba(180,210,255,0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 18; i += 1) {
    const y = RIVER_TOP + 10 + (i % 4) * 11;
    const x = ((i * 137 + time * 14) % (PANEL_X + 80)) - 40;
    segments(ctx, [[x, y, x + 26, y]]);
  }
  for (let i = 0; i < 6; i += 1) {
    const x = ((i * 173 + time * (8 + i)) % (PANEL_X + 60)) - 30;
    const y = RIVER_TOP + 18 + (i % 3) * 10 + Math.sin(time * 2 + i) * 1.5;
    poly(ctx, '#5a3a22', [[x - 9, y + 3], [x + 9, y + 3], [x + 6, y + 7], [x - 6, y + 7]]);
    lantern(ctx, x, y - 2, 4.5, ['#ff7a4a', '#ffcf5a', '#ff5a8a'][i % 3], 0.6 + 0.4 * dark);
  }
}

/** The red gate on the west edge where guests come and go. */
export function drawGate(ctx, time) {
  const x = 0;
  for (let row = 0; row < WALKWAYS.length; row += 1) {
    const lane = WALKWAYS[row];
    const top = lane - 52;
    ctx.fillStyle = '#9a1f1f';
    ctx.fillRect(x + 2, top, 7, 82);
    ctx.fillRect(x + 56, top, 7, 82);
    ctx.fillStyle = '#c8302a';
    ctx.beginPath();
    ctx.moveTo(x - 6, top + 2);
    ctx.quadraticCurveTo(x + 32, top - 10, x + 70, top + 2);
    ctx.lineTo(x + 66, top + 9);
    ctx.quadraticCurveTo(x + 32, top - 2, x - 2, top + 9);
    ctx.fill();
    ctx.fillStyle = '#2b1a12';
    ctx.fillRect(x + 4, top + 12, 56, 4);
    lantern(ctx, x + 14, top + 24, 5, '#ff6a3a', 1);
    lantern(ctx, x + 51, top + 24, 5, '#ff6a3a', 1);
  }
  // Fence segments between gates.
  ctx.fillStyle = '#7a1a1a';
  for (let y = PLOT.rowTops[0]; y < WALKWAYS[2] + 30; y += 6) {
    const inLane = WALKWAYS.some((lane) => Math.abs(lane - y) < 30);
    if (!inLane) ctx.fillRect(4, y, 5, 4);
  }
  text(ctx, 'ENTRANCE', 30, (WALKWAYS[0] + WALKWAYS[1]) / 2, { size: 10, align: 'center', color: '#ffcf5a', font: FONT });
}

export { SKY_BOTTOM, RIVER_TOP };
