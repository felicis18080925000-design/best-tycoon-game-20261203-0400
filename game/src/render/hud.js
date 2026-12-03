// The top strip: cash, night and clock, supplies, stars, guests, the goal bar and speed controls.
import { GOAL, HUD_HEIGHT, NIGHT_SECONDS, VIEW } from '../config.js';
import { eventById, netWorth, plannedGuests } from '../economy.js';
import { clockLabel } from '../world.js';
import { button } from '../ui.js';
import { COLORS as C, coinIcon, crateIcon, fillRound, money, moonIcon, note, personIcon, starRow, text } from './draw.js';

function divider(ctx, x) {
  ctx.fillStyle = 'rgba(255,207,90,0.25)';
  ctx.fillRect(x, 10, 1.5, HUD_HEIGHT - 20);
}

function gradient(grad, a, b) {
  grad.addColorStop(0, a);
  grad.addColorStop(1, b);
  return grad;
}

export function drawHud(ctx, ui, game) {
  const { world, fx } = game;
  const state = world.state;
  ctx.fillStyle = gradient(ctx.createLinearGradient(0, 0, 0, HUD_HEIGHT), '#4a2030', '#2a1424');
  ctx.fillRect(0, 0, VIEW.width, HUD_HEIGHT);
  ctx.fillStyle = C.goldDeep;
  ctx.fillRect(0, HUD_HEIGHT - 3, VIEW.width, 3);
  ctx.fillStyle = 'rgba(255,207,90,0.35)';
  ctx.fillRect(0, HUD_HEIGHT - 5, VIEW.width, 1);

  const pulse = fx.cashPulse;
  coinIcon(ctx, 24, 32, 13 + pulse * 3);
  text(ctx, money(state.cash), 46, 24, { size: 24 + pulse * 3, color: state.cash < 0 ? C.bad : C.gold, shadow: 'rgba(0,0,0,0.5)' });
  const sales = Object.values(state.ledger.sales).reduce((a, b) => a + b, 0);
  note(ctx, `tonight sales +${money(sales).slice(1)}`, 46, 48);
  divider(ctx, 196);

  moonIcon(ctx, 222, 32, 12);
  text(ctx, `Night ${state.night}/${GOAL.nights}`, 242, 22, { size: 17 });
  const event = eventById(state.event);
  note(ctx, `${state.phase === 'prep' ? 'Gates closed' : clockLabel(state)}  ${event.name}`, 242, 42, 11, event.id === 'clear' ? C.muted : '#ffb07a');
  fillRound(ctx, 242, 52, 130, 5, 2.5, 'rgba(255,255,255,0.12)');
  fillRound(ctx, 242, 52, 130 * Math.min(1, state.clock / NIGHT_SECONDS), 5, 2.5, '#9a8aff');
  divider(ctx, 388);

  const low = state.supplies < Math.min(60, Math.round(plannedGuests(state) * 1.5) * 0.3);
  crateIcon(ctx, 410, 30, 11);
  text(ctx, `${state.supplies}`, 430, 22, { size: 18, color: low ? C.bad : C.cream });
  note(ctx, `supplies @ $${state.supplyPrice.toFixed(2)}`, 430, 44, 11, low ? '#ffb0a0' : C.muted);
  divider(ctx, 538);

  starRow(ctx, 558, 24, state.rep, 8);
  note(ctx, `${state.rep.toFixed(1)} stars`, 550, 46);
  divider(ctx, 666);

  personIcon(ctx, 688, 30, 12, C.cream);
  text(ctx, `${world.guests.length}`, 706, 22, { size: 18 });
  note(ctx, state.phase === 'night' ? `of ${world.planned} tonight` : `~${plannedGuests(state)} expected`, 706, 44);
  divider(ctx, 806);

  const worth = netWorth(state);
  const progress = Math.max(0, Math.min(1, worth / GOAL.netWorth));
  text(ctx, 'GOLDEN LANTERN GOAL', 822, 16, { size: 10, color: C.gold });
  fillRound(ctx, 822, 26, 220, 14, 7, 'rgba(255,255,255,0.1)', 'rgba(255,207,90,0.4)', 1);
  if (progress > 0) fillRound(ctx, 822, 26, Math.max(14, 220 * progress), 14, 7, gradient(ctx.createLinearGradient(822, 0, 1042, 0), '#ff8a3a', '#ffe07a'));
  text(ctx, `${money(worth)} / ${money(GOAL.netWorth)}`, 932, 33.5, { size: 10, align: 'center', color: '#2a1408' });
  note(ctx, `net worth  +  ${GOAL.rep} stars by night ${GOAL.nights}`, 822, 51, 10);
  divider(ctx, 1058);

  ['II', '1x', '2x', '4x'].forEach((label, i) => button(ctx, ui, 1068 + i * 44, 12, 40, 26, label, () => game.setSpeed(i), { style: game.speed === i ? 'primary' : 'default', size: 13 }));
  const paused = game.speed === 0 && state.phase === 'night';
  note(ctx, paused ? 'PAUSED (Space)' : 'Space / F', 1068, 50, 10, paused ? '#ffb07a' : C.muted);
  button(ctx, ui, 1222, 42, 52, 18, game.muted ? 'sound off' : 'sound on', () => game.toggleMute(), { size: 9, style: 'ghost', radius: 4 });
}
