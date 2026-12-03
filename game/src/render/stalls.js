// The buildings: seven stall types, each with its own silhouette, plus empty and locked plots.
import { STALLS } from '../config.js';
import { priceOf, queueMax } from '../economy.js';
import { COLORS, FONT, disc, fillRound, glow, lantern, note, oval, poly, roundRect, segments, shade, starIcon, text, trace } from './draw.js';
import { drawCook } from './people.js';

const TAU = Math.PI * 2;

/** The serving counter along the front; `hook` draws the crew behind it first. */
function counter(ctx, x, y, w, h, color, accent, hook) {
  const top = y + h - 38;
  if (hook) hook(top);
  fillRound(ctx, x + 14, top, w - 28, 30, 4, shade(color, -0.15), shade(color, -0.45), 1.5);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 14, top, w - 28, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let px = x + 26; px < x + w - 20; px += 16) ctx.fillRect(px, top + 9, 2, 19);
  return top;
}

/** Rising puffs: steam from pots, smoke from the grill chimney. */
function puffs(ctx, x, y, time, alpha, color, speed, drift, rise, grow) {
  for (let i = 0; i < 3; i += 1) {
    const p = (time * speed + i / 3) % 1;
    ctx.globalAlpha = (1 - p) * alpha;
    disc(ctx, x + drift(p, i), y - p * rise, grow[0] + p * grow[1], color);
  }
  ctx.globalAlpha = 1;
}

const steam = (ctx, x, y, time, strength) => puffs(ctx, x, y, time, 0.45 * strength, '#f4f0ff', 0.6, (p, i) => Math.sin(p * 6 + i) * 4, 30, [4, 6]);

function stripes(ctx, x, y, w, h, a, b, n) {
  const sw = w / n;
  for (let i = 0; i < n; i += 1) {
    ctx.fillStyle = i % 2 ? b : a;
    ctx.fillRect(x + i * sw, y, sw + 0.5, h);
  }
}

function scallops(ctx, x, y, w, r, a, b) {
  const n = Math.round(w / (r * 2));
  const step = w / n;
  for (let i = 0; i < n; i += 1) {
    ctx.fillStyle = i % 2 ? b : a;
    ctx.beginPath();
    ctx.arc(x + step * i + step / 2, y, step / 2, 0, Math.PI);
    ctx.fill();
  }
}

/** Paint inside a closed polygon only. */
function clipped(ctx, points, paint) {
  ctx.save();
  trace(ctx, points);
  ctx.closePath();
  ctx.clip();
  paint();
  ctx.restore();
}

/** Moonbeam Noodles: a low red cart on big wheels under a striped awning, a steaming pot. */
function noodle(ctx, x, y, w, h, level, time, hook) {
  const info = STALLS.noodle;
  const cx = x + w / 2;
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x + 30, y + 30, 4, h - 60);
  ctx.fillRect(x + w - 34, y + 30, 4, h - 60);
  clipped(ctx, [[x + 14, y + 44], [x + 30, y + 24], [x + w - 30, y + 24], [x + w - 14, y + 44]], () => stripes(ctx, x + 14, y + 20, w - 28, 26, info.color, '#fbf0d9', 9));
  scallops(ctx, x + 14, y + 44, w - 28, 8, info.color, '#fbf0d9');
  fillRound(ctx, x + 28, y + 62, w - 56, 26, 3, '#3a2418');
  const top = counter(ctx, x + 12, y, w - 24, h - 6, info.color, info.accent, hook);
  const wy = y + h - 10;
  for (const wx of [x + 44, x + w - 44]) {
    disc(ctx, wx, wy, 11, '#2a1a12');
    ctx.strokeStyle = '#c9a26b';
    ctx.lineWidth = 2;
    ctx.stroke();
    segments(ctx, [[wx - 8, wy, wx + 8, wy], [wx, wy - 8, wx, wy + 8]]);
  }
  fillRound(ctx, x + w - 62, top - 14, 30, 16, 4, '#8a8a96', '#4a4a56', 1.5);
  steam(ctx, x + w - 47, top - 18, time, 1);
  if (level >= 2) for (let i = 0; i < 3; i += 1) lantern(ctx, x + 50 + i * 48, y + 52, 5, '#ff5a3a');
  if (level >= 3) {
    fillRound(ctx, cx - 28, y + 4, 56, 18, 9, '#ffcf5a', '#8a5a08', 1.5);
    text(ctx, 'RAMEN', cx, y + 13, { size: 11, align: 'center', color: '#7a1a10' });
  }
  return top;
}

/** Steam Cloud Dumplings: a timber house with an upturned green tile roof and bamboo steamers. */
function dumpling(ctx, x, y, w, h, level, time, hook) {
  const info = STALLS.dumpling;
  const q = (a, b, c, d) => ctx.quadraticCurveTo(x + a, y + b, x + c, y + d);
  fillRound(ctx, x + 22, y + 40, w - 44, h - 50, 2, '#7a4a2a', '#4a2a16', 2);
  ctx.fillStyle = '#5a3218';
  for (let px = x + 30; px < x + w - 24; px += 14) ctx.fillRect(px, y + 42, 2, h - 56);
  ctx.fillStyle = '#ffe2a0';
  ctx.globalAlpha = 0.9;
  ctx.fillRect(x + 36, y + 56, w - 72, 26);
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade(info.color, -0.35);
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 34);
  q(30, 34, 46, 8);
  ctx.lineTo(x + w - 46, y + 8);
  q(w - 30, 34, w - 2, 34);
  q(w - 2, 44, w - 12, 46);
  ctx.lineTo(x + 12, y + 46);
  q(2, 44, 2, 34);
  ctx.fill();
  ctx.fillStyle = info.color;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 34);
  q(34, 32, 48, 10);
  ctx.lineTo(x + w - 48, y + 10);
  q(w - 34, 32, w - 8, 34);
  ctx.lineTo(x + w - 14, y + 40);
  ctx.lineTo(x + 14, y + 40);
  ctx.fill();
  ctx.strokeStyle = shade(info.color, 0.25);
  ctx.lineWidth = 1.5;
  for (let px = x + 30; px < x + w - 24; px += 10) segments(ctx, [[px, y + 38, px + (px - (x + w / 2)) * 0.12, y + 14]]);
  ctx.fillStyle = '#ffcf5a';
  ctx.fillRect(x + 46, y + 6, w - 92, 4);
  const top = counter(ctx, x, y, w, h, '#8a5a32', info.accent, hook);
  const stack = 2 + level;
  for (let i = 0; i < stack; i += 1) fillRound(ctx, x + 22, top - 10 - i * 9, 32, 10, 3, '#d9b27a', '#8a6a3a', 1.2);
  steam(ctx, x + 38, top - 14 - stack * 9, time, 1.2);
  lantern(ctx, x + 16, y + 52, 6, '#ff4a3a');
  lantern(ctx, x + w - 16, y + 52, 6, '#ff4a3a');
  return top;
}

/** Pearl Tide Tea: a round kiosk with a striped teal dome and a giant cup on top. */
function tea(ctx, x, y, w, h, level, time, hook) {
  const info = STALLS.tea;
  const cx = x + w / 2;
  fillRound(ctx, x + 30, y + 52, w - 60, h - 60, 16, '#f6f0ff', '#9a8ab0', 2);
  ctx.fillStyle = '#bfe9ef';
  ctx.fillRect(x + 42, y + 64, w - 84, 22);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, y + 54, w / 2 - 18, 30, 0, Math.PI, 0);
  ctx.closePath();
  ctx.clip();
  stripes(ctx, x + 18, y + 20, w - 36, 36, info.color, info.accent, 10);
  ctx.restore();
  ctx.fillStyle = shade(info.color, -0.3);
  ctx.fillRect(x + 16, y + 52, w - 32, 6);
  // The cup sign.
  const cupY = y - 2 - level * 2;
  fillRound(ctx, cx - 14, cupY + 4, 28, 26, 5, '#ffd5e5', '#b06a8a', 1.5);
  ctx.fillStyle = '#5a3020';
  ctx.fillRect(cx - 13, cupY + 20, 26, 9);
  for (let i = 0; i < 4; i += 1) disc(ctx, cx - 8 + i * 5.5, cupY + 25, 2, '#2a1410');
  ctx.fillStyle = '#e65a8a';
  ctx.fillRect(cx + 4, cupY - 8, 3, 14);
  glow(ctx, cx, cupY + 16, 30, 'rgba(120,230,255,0.6)', 0.5 + 0.2 * Math.sin(time * 3));
  const top = counter(ctx, x + 8, y, w - 16, h, '#2f8f9a', '#ffffff', hook);
  if (level >= 2) for (let i = 0; i < 5; i += 1) disc(ctx, x + 36 + i * 31, y + 58, 3, ['#ff7aa8', '#ffe07a', '#7af0ff'][i % 3]);
  return top;
}

/** Ember Skewers: zig-zag orange awning, a long charcoal grill with live flames and smoke. */
function grill(ctx, x, y, w, h, level, time, hook) {
  const info = STALLS.grill;
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(x + 18, y + 26, 6, h - 34);
  ctx.fillRect(x + w - 24, y + 26, 6, h - 34);
  fillRound(ctx, x + 24, y + 44, w - 48, h - 70, 2, '#4a2e20');
  const zig = [];
  for (let i = 0; i <= 10; i += 1) zig.push([x + w - 10 - i * ((w - 20) / 10), i % 2 ? y + 44 : y + 52]);
  poly(ctx, info.color, [[x + 6, y + 22], [x + w - 6, y + 22], [x + w - 10, y + 44], ...zig, [x + 6, y + 22]]);
  ctx.fillStyle = '#ffd08a';
  ctx.fillRect(x + 6, y + 22, w - 12, 4);
  ctx.fillStyle = '#2a1a12';
  ctx.fillRect(x + w - 50, y - 4, 10, 28);
  puffs(ctx, x + w - 45, y - 8, time, 0.35, '#8a8a9a', 0.5, (p) => p * 12, 28, [5, 8]);
  const top = counter(ctx, x, y, w, h, '#5a3424', '#ffb04a', hook);
  // The grill bed.
  fillRound(ctx, x + 28, top - 12, w - 56, 12, 2, '#1a1010');
  for (let i = 0; i < 9 + level * 2; i += 1) {
    const fx = x + 34 + i * ((w - 68) / (8 + level * 2));
    const fh = 6 + Math.abs(Math.sin(time * 9 + i * 1.7)) * 8;
    ctx.fillStyle = i % 2 ? '#ffcf3a' : '#ff6a1a';
    ctx.beginPath();
    ctx.moveTo(fx - 3, top - 10);
    ctx.quadraticCurveTo(fx, top - 10 - fh * 1.4, fx + 3, top - 10);
    ctx.fill();
  }
  glow(ctx, x + w / 2, top - 12, 60, 'rgba(255,120,30,0.8)', 0.55);
  ctx.strokeStyle = '#d9b27a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i += 1) {
    const sx = x + 46 + i * 24;
    segments(ctx, [[sx - 8, top - 14, sx + 8, top - 18]]);
    ctx.fillStyle = '#9a3a16';
    ctx.fillRect(sx - 4, top - 19, 4, 4);
    ctx.fillRect(sx + 1, top - 20, 4, 4);
  }
  return top;
}

/** Paper Moon Crafts: a tall two-tier purple pagoda hung with lanterns of every colour. */
function crafts(ctx, x, y, w, h, level, time, hook) {
  const info = STALLS.crafts;
  const cx = x + w / 2;
  fillRound(ctx, x + 26, y + 46, w - 52, h - 54, 2, '#5a2a4a', '#2a1020', 2);
  ctx.fillStyle = '#ffd8a0';
  ctx.fillRect(x + 38, y + 60, w - 76, 30);
  // An upturned roof tier: a dark eave, the coloured tiles over it and a gold trim.
  const roof = (ry, half, depth) => {
    const eave = (fill, out, curve, inner, rise, bottom) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(cx - half - out, ry + depth);
      ctx.quadraticCurveTo(cx - half * 0.6, ry + depth * curve, cx - half * inner, ry + rise);
      ctx.lineTo(cx + half * inner, ry + rise);
      ctx.quadraticCurveTo(cx + half * 0.6, ry + depth * curve, cx + half + out, ry + depth);
      if (bottom) {
        ctx.lineTo(cx + half, ry + depth + 6);
        ctx.lineTo(cx - half, ry + depth + 6);
      }
      ctx.fill();
    };
    eave(shade(info.color, -0.35), 10, 0.7, 0.4, 0, true);
    eave(info.color, 4, 0.65, 0.38, 3, false);
    ctx.fillStyle = '#ffcf5a';
    ctx.fillRect(cx - half, ry + depth + 3, half * 2, 3);
  };
  fillRound(ctx, cx - 30, y - 2, 60, 26, 2, '#5a2a4a');
  roof(y - 22, 42, 20);
  roof(y + 14, w / 2 - 8, 26);
  ctx.fillStyle = '#ffcf5a';
  ctx.fillRect(cx - 1.5, y - 38, 3, 16);
  const colors = ['#ff5a3a', '#ffcf5a', '#5ad1ff', '#ff7ad0', '#8aff8a'];
  const count = 4 + level * 2;
  for (let i = 0; i < count; i += 1) {
    const lx = x + 18 + i * ((w - 36) / (count - 1));
    const ly = y + 56 + Math.sin(time * 1.6 + i) * 1.5 + (i % 2) * 6;
    segments(ctx, [[lx, y + 46, lx, ly - 6]], '#2a1020', 1);
    lantern(ctx, lx, ly, 6, colors[i % colors.length]);
  }
  return counter(ctx, x, y, w, h, '#6a2a5a', info.accent, hook);
}

/** Lucky Koi Arcade: a big striped tent, a marquee of chasing bulbs and a spinning prize wheel. */
function arcade(ctx, x, y, w, h, level, time, hook) {
  const info = STALLS.arcade;
  const cx = x + w / 2;
  fillRound(ctx, x + 14, y + 40, w - 28, h - 48, 4, '#1e2a5a', '#0e1430', 2);
  clipped(ctx, [[x + 4, y + 44], [cx, y - 4], [x + w - 4, y + 44]], () => {
    for (let i = -6; i < 7; i += 1) poly(ctx, (i + 6) % 2 ? info.color : info.accent, [[cx, y - 4], [cx + i * 18, y + 46], [cx + (i + 1) * 18, y + 46]]);
  });
  scallops(ctx, x + 4, y + 44, w - 8, 9, info.color, info.accent);
  // Marquee bulbs chase around the frame.
  for (let i = 0; i < 16; i += 1) {
    const bx = x + 22 + i * ((w - 44) / 15);
    const on = (Math.floor(time * 8) + i) % 3 === 0;
    disc(ctx, bx, y + 62, 2.6, on ? '#fff6a0' : '#7a6a30');
    if (on) glow(ctx, bx, y + 62, 9, 'rgba(255,240,120,0.9)', 0.6);
  }
  // Prize wheel.
  const wy = y - 10;
  const spin = time * (1.5 + level * 0.5);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = ['#ff5a5a', '#ffe04a', '#5ad1ff', '#7aff9a'][i % 4];
    ctx.beginPath();
    ctx.moveTo(cx, wy);
    ctx.arc(cx, wy, 16, spin + (i * Math.PI) / 4, spin + ((i + 1) * Math.PI) / 4);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffcf5a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, wy, 16, 0, TAU);
  ctx.stroke();
  disc(ctx, cx, wy, 3, '#ffcf5a');
  // Prize shelf: plush fish.
  for (let i = 0; i < 3 + level; i += 1) {
    const px = x + 34 + i * 26;
    const color = ['#ff8a3a', '#ffffff', '#ff5a7a', '#ffe04a', '#5ad1ff', '#ff8a3a'][i];
    oval(ctx, px, y + 80, 9, 5, color);
    poly(ctx, color, [[px + 8, y + 80], [px + 14, y + 75], [px + 14, y + 85]]);
  }
  glow(ctx, cx, y + 70, 70, 'rgba(90,140,255,0.6)', 0.35);
  return counter(ctx, x, y, w, h, '#2a3a8a', info.accent, hook);
}

/** Koi Fountain: a round stone basin, leaping jets and koi circling under the lanterns. */
function fountain(ctx, x, y, w, h, level, time) {
  const cx = x + w / 2;
  const cy = y + h * 0.62;
  oval(ctx, cx, cy + 10, w * 0.44, 30, 'rgba(0,0,0,0.25)');
  oval(ctx, cx, cy, w * 0.44, 34, '#9a8f88');
  const water = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.4);
  water.addColorStop(0, '#6ad0f0');
  water.addColorStop(1, '#2a6a9a');
  oval(ctx, cx, cy, w * 0.39, 27, water);
  for (let i = 0; i < 3 + level; i += 1) {
    const a = time * (0.6 + i * 0.1) + i * 2.1;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * (40 + i * 8), cy + Math.sin(a) * 15);
    ctx.rotate(a + Math.PI / 2);
    oval(ctx, 0, 0, 7, 3, i % 2 ? '#ff8a3a' : '#ffffff');
    poly(ctx, ctx.fillStyle, [[-6, 0], [-11, -3], [-11, 3]]);
    ctx.restore();
  }
  fillRound(ctx, cx - 10, cy - 40, 20, 40, 4, '#b0a69e', '#6a605a', 1.5);
  for (let i = 0; i < 5; i += 1) {
    const p = (time * 1.4 + i / 5) % 1;
    const side = i % 2 ? 1 : -1;
    disc(ctx, cx + side * p * 34, cy - 40 - Math.sin(p * Math.PI) * 26 + p * 30, 2.4, 'rgba(200,240,255,0.7)');
  }
  glow(ctx, cx, cy, 80, 'rgba(90,200,255,0.5)', 0.45);
  lantern(ctx, x + 18, y + 30, 7, '#ff6a3a');
  lantern(ctx, x + w - 18, y + 30, 7, '#ff6a3a');
  return y + h;
}

const ART = { noodle, dumpling, tea, grill, crafts, arcade, fountain };

/** Draw a stall's building alone; used on the plaza and as a thumbnail in the build menu. */
export function drawStallArt(ctx, type, x, y, w, h, level, time, hook) {
  return ART[type](ctx, x, y, w, h, level, time, hook);
}

function priceSign(ctx, x, y, stall) {
  const info = STALLS[stall.type];
  const label = info.short;
  const price = `$${priceOf(stall)}`;
  ctx.font = `bold 12px ${FONT}`;
  const tw = ctx.measureText(label).width;
  ctx.font = `bold 14px ${FONT}`;
  const w = tw + ctx.measureText(price).width + 30;
  fillRound(ctx, x - w / 2, y, w, 22, 6, 'rgba(27,20,36,0.88)', shade(info.color, 0.2), 1.5);
  text(ctx, label, x - w / 2 + 8, y + 11.5, { size: 12, color: COLORS.cream });
  text(ctx, price, x + w / 2 - 8, y + 11.5, { size: 14, align: 'right', color: stall.priceMult > 1.25 ? '#ffb07a' : stall.priceMult < 0.85 ? '#9affb0' : COLORS.gold });
}

/** An empty plot: locked riverside lot, ghost of the stall being placed, or a "+ BUILD" sign. */
function drawEmpty(ctx, x, y, w, h, view) {
  const { time, locked, hover, ghost, canAfford } = view;
  const mx = x + w / 2;
  const my = y + h / 2;
  fillRound(ctx, x + 4, y + 8, w - 8, h - 10, 8, locked ? 'rgba(20,14,26,0.55)' : 'rgba(30,22,34,0.45)');
  ctx.setLineDash([7, 6]);
  fillRound(ctx, x + 4, y + 8, w - 8, h - 10, 8, null, hover ? COLORS.gold : locked ? 'rgba(160,140,180,0.35)' : 'rgba(255,207,90,0.45)', 2);
  ctx.setLineDash([]);
  if (locked) {
    const fence = [[x + 12, y + 50, x + w - 12, y + 50], [x + 12, y + h - 30, x + w - 12, y + h - 30]];
    for (let px = x + 16; px < x + w - 10; px += 24) segments(ctx, [[px, y + 30, px, y + h - 12]], 'rgba(160,120,90,0.6)', 3);
    segments(ctx, fence);
    fillRound(ctx, mx - 62, my - 16, 124, 34, 6, '#e8d8b0', '#6a4a2a', 2);
    text(ctx, 'RIVERSIDE LOT', mx, my - 6, { size: 11, align: 'center', color: '#5a2a1a' });
    note(ctx, 'Lease row in Market tab', mx, my + 8, 9, '#5a2a1a', 'center');
  } else if (ghost) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawStallArt(ctx, ghost, x, y, w, h, 1, time);
    ctx.restore();
    fillRound(ctx, mx - 44, my - 14, 88, 26, 8, canAfford ? 'rgba(30,80,40,0.92)' : 'rgba(110,30,30,0.92)', canAfford ? '#7aff9a' : '#ff7a7a', 1.5);
    text(ctx, canAfford ? `Build $${STALLS[ghost].cost.toLocaleString()}` : 'Too costly', mx, my - 1, { size: 12, align: 'center' });
  } else {
    // Wooden stake sign.
    ctx.fillStyle = '#6a4a2a';
    ctx.fillRect(mx - 2, my, 4, 30);
    fillRound(ctx, mx - 46, my - 26, 92, 34, 5, '#c9a26b', '#6a4a2a', 2);
    text(ctx, '+ BUILD', mx, my - 15, { size: 13, align: 'center', color: '#4a2a12' });
    note(ctx, 'empty plot', mx, my - 1, 10, '#6a4a2a', 'center');
  }
}

/** A whole plot: empty lot, locked lot or a working stall with its crew, sign and status. */
export function drawPlot(ctx, rect, plot, view) {
  const { time, staffById, hover, selected } = view;
  const { x, y, w, h } = rect;
  const stall = plot.stall;
  if (!stall) return drawEmpty(ctx, x, y, w, h, view);
  const mx = x + w / 2;
  const squash = 1 + stall.bounce * 0.04 * Math.sin(stall.bounce * 12);
  ctx.save();
  ctx.translate(mx, y + h);
  ctx.scale(1, squash);
  ctx.translate(-mx, -(y + h));
  oval(ctx, mx, y + h - 2, w * 0.46, 10, 'rgba(0,0,0,0.3)');
  if (selected) glow(ctx, mx, y + h / 2, w * 0.7, 'rgba(255,207,90,0.7)', 0.5);
  const crew = stall.staff.map((id) => staffById.get(id)).filter(Boolean);
  const drawCrew = (counterTop) => {
    const startX = mx - ((crew.length - 1) * 30) / 2 + 10;
    crew.forEach((member, i) => drawCook(ctx, startX + i * 30, counterTop - 2, member, time, Boolean(stall.serving)));
  };
  const top = drawStallArt(ctx, stall.type, x, y, w, h, stall.level, time, drawCrew);
  if (STALLS[stall.type].decor) {
    fillRound(ctx, mx - 50, y + h - 22, 100, 20, 6, 'rgba(27,20,36,0.85)', '#7ad0ff', 1.5);
    text(ctx, 'Koi Fountain', mx, y + h - 12, { size: 12, align: 'center' });
  } else {
    priceSign(ctx, mx, top + 6, stall);
    if (!crew.length) {
      fillRound(ctx, mx - 40, y + h / 2 - 30, 80, 22, 6, 'rgba(140,20,20,0.92)', '#ff9a8a', 1.5);
      text(ctx, 'NO CREW', mx, y + h / 2 - 19, { size: 12, align: 'center' });
    }
    if (stall.serving) {
      fillRound(ctx, mx - 22, top - 34, 44, 6, 3, 'rgba(0,0,0,0.5)');
      fillRound(ctx, mx - 22, top - 34, 44 * Math.min(1, stall.serving.t / stall.serving.total), 6, 3, '#7aff9a');
    }
    if (stall.queue.length >= queueMax(stall)) {
      fillRound(ctx, x + 6, y + h - 60, 46, 18, 6, 'rgba(160,60,20,0.92)');
      text(ctx, 'FULL', x + 29, y + h - 51, { size: 10, align: 'center' });
    }
  }
  for (let i = 0; i < stall.level; i += 1) starIcon(ctx, x + 10 + i * 11, y + 12, 5, COLORS.gold);
  ctx.restore();
  if (hover || selected) {
    roundRect(ctx, x + 2, y + 2, w - 4, h + 8, 10);
    ctx.strokeStyle = selected ? COLORS.gold : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
  }
}
