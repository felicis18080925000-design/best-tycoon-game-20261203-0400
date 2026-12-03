// The market view: backdrop, depth-sorted stalls and guests, lights, bubbles, advice and toasts.
import { HUD_HEIGHT, PANEL_X, STALLS, VIEW, WALKWAYS } from '../config.js';
import { plotRect } from '../layout.js';
import { plotLocked } from '../world.js';
import { button, region } from '../ui.js';
import { drawFxWorld } from '../fx.js';
import { adviceFor } from '../advisor.js';
import { COLORS, disc, fillRound, glow, text } from './draw.js';
import { drawGate, drawGround, drawRiver, drawSky, festoon, nightness } from './scene.js';
import { drawGuest, drawThought } from './people.js';
import { drawPlot } from './stalls.js';
import { drawAdvisor } from './mira.js';

const FESTOON_COLORS = ['#ff5a3a', '#ffcf5a', '#ff7ad0', '#ff8a3a', '#7ad0ff'];

export function drawPlaza(ctx, ui, game, interactive = true) {
  const { world, fx } = game;
  const state = world.state;
  const t = game.time;
  const dark = nightness(state);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HUD_HEIGHT, PANEL_X, VIEW.height - HUD_HEIGHT);
  ctx.clip();
  drawSky(ctx, t, dark);
  [[-10, 100, 330, 112, 26], [330, 112, 640, 96, 24], [640, 96, 970, 110, 26]].forEach(([x1, y1, x2, y2, sag]) => festoon(ctx, x1, y1, x2, y2, sag, 34, t, FESTOON_COLORS));
  drawGround(ctx);
  drawRiver(ctx, t, dark);

  const hoverPlot = interactive ? game.hoverPlot : -1;
  const type = game.buildType;
  const items = [];
  state.plots.forEach((plot, index) => {
    const rect = plotRect(index);
    const locked = plotLocked(state, index);
    const view = {
      time: t,
      staffById: world.staffById,
      locked,
      hover: hoverPlot === index,
      selected: interactive && game.selectedPlot === index && !type,
      ghost: interactive && type && !plot.stall && !locked && (hoverPlot === index || game.cursorPlot === index) ? type : null,
      canAfford: type ? state.cash >= STALLS[type].cost : false,
    };
    items.push({ key: rect.y + rect.h, draw: () => drawPlot(ctx, rect, plot, view) });
    if (interactive) region(ui, rect.x, rect.y, rect.w, rect.h + 14, () => game.clickPlot(index));
  });
  for (const guest of world.guests) items.push({ key: guest.y, draw: () => drawGuest(ctx, guest) });
  items.sort((a, b) => a.key - b.key).forEach((item) => item.draw());
  drawGate(ctx);

  // Lamp posts along the lanes, and the warm wash of the market at night.
  for (const lane of WALKWAYS) {
    for (const lx of [36, 946]) {
      ctx.fillStyle = '#2a1a22';
      ctx.fillRect(lx - 2, lane - 46, 4, 24);
      glow(ctx, lx, lane - 50, 46, 'rgba(255,190,110,0.7)', 0.35 + dark * 0.4);
      disc(ctx, lx, lane - 50, 5, '#ffe0a0');
    }
  }
  if (dark > 0.3) {
    ctx.fillStyle = `rgba(20,10,40,${(dark - 0.3) * 0.18})`;
    ctx.fillRect(0, HUD_HEIGHT, PANEL_X, VIEW.height - HUD_HEIGHT);
  }
  // Warm light spilling from every open counter onto the lane in front of it.
  state.plots.forEach((plot, index) => {
    if (!plot.stall) return;
    const rect = plotRect(index);
    glow(ctx, rect.x + rect.w / 2, rect.y + rect.h + 10, 110, plot.stall.type === 'fountain' ? 'rgba(90,190,255,0.5)' : 'rgba(255,170,80,0.55)', 0.18 + dark * 0.22);
  });
  const vignette = ctx.createRadialGradient(PANEL_X / 2, 470, 260, PANEL_X / 2, 470, 720);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, `rgba(8,4,20,${0.25 + dark * 0.2})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, HUD_HEIGHT, PANEL_X, VIEW.height - HUD_HEIGHT);
  drawFxWorld(ctx, fx);
  // At most a handful of bubbles, newest first, never on top of each other.
  const placed = [];
  const thinking = world.guests.filter((guest) => guest.thought).sort((a, b) => b.thought.t - a.thought.t);
  for (const guest of thinking) {
    if (placed.length >= 7) break;
    const box = { x: guest.x - 70, y: guest.y - 62, w: 140, h: 28 };
    if (placed.some((p) => Math.abs(p.x - box.x) < 130 && Math.abs(p.y - box.y) < 30)) continue;
    placed.push(box);
    drawThought(ctx, guest);
  }

  // Keyboard plot cursor.
  if (interactive && game.cursorPlot >= 0 && game.showCursor) {
    const rect = plotRect(game.cursorPlot);
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -t * 30;
    fillRound(ctx, rect.x, rect.y, rect.w, rect.h + 12, 12, null, '#7ad0ff', 2.5);
    ctx.setLineDash([]);
  }

  if (interactive && state.phase !== 'report') {
    const advice = adviceFor(world);
    if (advice && (state.phase === 'prep' || game.time - game.lastAdviceAt < 6 || advice.mood === 'worried')) drawAdvisor(ctx, 16, VIEW.height - 152, advice.text, t, advice.mood);
    if (state.phase === 'prep') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      glow(ctx, 760, VIEW.height - 44, 120, 'rgba(255,190,80,0.8)', 0.25 + pulse * 0.25);
      button(ctx, ui, 620, VIEW.height - 72, 300, 52, `Open the Gates  - Night ${state.night}`, () => game.openGates(), { style: 'primary', size: 18, hotkey: 'Enter' });
    }
    if (game.buildType) {
      fillRound(ctx, 300, HUD_HEIGHT + 10, 360, 30, 10, 'rgba(27,20,36,0.9)', COLORS.gold, 1.5);
      text(ctx, `Placing ${STALLS[game.buildType].short} - click an empty plot (Esc cancels)`, 480, HUD_HEIGHT + 25, { size: 12, align: 'center' });
    }
  }
  // Toasts.
  fx.toasts.forEach((item, i) => {
    ctx.globalAlpha = Math.min(1, (item.life - item.t) * 2, item.t * 6);
    ctx.font = 'bold 15px sans-serif';
    const w = ctx.measureText(item.message).width + 40;
    fillRound(ctx, 480 - w / 2, HUD_HEIGHT + 50 + i * 40, w, 32, 10, item.good ? 'rgba(30,70,45,0.94)' : 'rgba(100,28,28,0.94)', item.good ? '#7aff9a' : '#ff9a8a', 1.5);
    text(ctx, item.message, 480, HUD_HEIGHT + 66 + i * 40, { size: 15, align: 'center' });
    ctx.globalAlpha = 1;
  });
  ctx.restore();
}
