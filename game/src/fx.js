// Juice: coins arcing into the cash counter, floating "+$8" text, build dust and toasts.
import { coinIcon, disc, FONT, glow } from './render/draw.js';

export const CASH_TARGET = { x: 118, y: 32 };

export function createFx() {
  return { coins: [], texts: [], puffs: [], cashPulse: 0, toasts: [] };
}

export function spawnCoin(fx, x, y, amount) {
  fx.coins.push({ x0: x, y0: y, x, y, t: 0, life: 0.9 + Math.random() * 0.25, amount });
  fx.texts.push({ x, y: y - 10, text: `+$${amount}`, t: 0, life: 1.1, color: '#ffe07a' });
}

export function floatText(fx, x, y, value, color = '#ffffff') {
  fx.texts.push({ x, y, text: value, t: 0, life: 1.4, color });
}

export function puff(fx, x, y, color = '#e8d8c0', count = 14) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = 30 + Math.random() * 70;
    fx.puffs.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5 - 20, t: 0, life: 0.7 + Math.random() * 0.5, r: 4 + Math.random() * 6, color });
  }
}

export function toast(fx, message, good = true) {
  fx.toasts.unshift({ message, good, t: 0, life: 2.8 });
  if (fx.toasts.length > 3) fx.toasts.length = 3;
}

export function updateFx(fx, dt) {
  for (const coin of fx.coins) {
    coin.t += dt;
    const p = Math.min(1, coin.t / coin.life);
    const ease = p * p * (3 - 2 * p);
    coin.x = coin.x0 + (CASH_TARGET.x - coin.x0) * ease;
    coin.y = coin.y0 + (CASH_TARGET.y - coin.y0) * ease - Math.sin(p * Math.PI) * 90;
    if (p >= 1 && !coin.done) {
      coin.done = true;
      fx.cashPulse = 1;
    }
  }
  fx.coins = fx.coins.filter((coin) => !coin.done);
  for (const p of fx.puffs) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
  }
  for (const key of ['texts', 'puffs', 'toasts']) {
    for (const item of fx[key]) item.t += dt;
    fx[key] = fx[key].filter((item) => item.t < item.life);
  }
  fx.cashPulse = Math.max(0, fx.cashPulse - dt * 3);
}

export function drawFxWorld(ctx, fx) {
  for (const p of fx.puffs) {
    ctx.globalAlpha = (1 - p.t / p.life) * 0.7;
    disc(ctx, p.x, p.y, p.r * (1 + p.t), p.color);
  }
  ctx.globalAlpha = 1;
  for (const item of fx.texts) {
    const p = item.t / item.life;
    ctx.globalAlpha = 1 - p * p;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(40,20,10,0.85)';
    ctx.strokeText(item.text, item.x, item.y - p * 34);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y - p * 34);
  }
  ctx.globalAlpha = 1;
}

/** Coins draw above everything, including the HUD they fly into. */
export function drawFxOverlay(ctx, fx) {
  for (const coin of fx.coins) {
    glow(ctx, coin.x, coin.y, 16, 'rgba(255,210,80,0.9)', 0.6);
    coinIcon(ctx, coin.x, coin.y, 7);
  }
}
