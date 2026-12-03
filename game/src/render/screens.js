// Full screens and overlays: title, night report, ending, Crew & Crowd view and the controls card.
import { GOAL, GUESTS, STALLS, VIEW } from '../config.js';
import { eventById } from '../economy.js';
import { button } from '../ui.js';
import { COLORS as C, FONT, TITLE_FONT, disc, fillRound, glow, lantern, money, note, panel, segments, signedMoney, starRow, text, trace } from './draw.js';
import { drawMira, wrap } from './mira.js';
import { drawPortrait } from './people.js';

const head = (ctx, s, x, y, size = 13) => text(ctx, s, x, y, { size, color: C.gold });
const right = (ctx, s, x, y, size, color) => text(ctx, s, x, y, { size, color, align: 'right' });
const bigTitle = (ctx, s, x, y, size) => text(ctx, s, x, y, { size, color: C.gold, font: TITLE_FONT });
const LOST = [['queue', '#ffb04a'], ['price', '#ff7ad0'], ['stock', '#ff6b6b'], ['closed', '#9a8aff']];

function dim(ctx, alpha = 0.6) {
  ctx.fillStyle = `rgba(12,8,20,${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function fillGradient(ctx, grad, stops, x, y, w, h) {
  stops.forEach(([at, color]) => grad.addColorStop(at, color));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
}

/** Labelled bars for why guests walked away. */
function lostBars(ctx, lost, labels, x, y, step, barX, barW, numX) {
  const most = Math.max(5, ...LOST.map(([k]) => lost[k]));
  LOST.forEach(([k, color], i) => {
    const ry = y + i * step;
    note(ctx, labels[i], x, ry, 12, C.cream);
    fillRound(ctx, barX, ry - 6, Math.max(3, barW * (lost[k] / most)), 12, 4, color);
    right(ctx, `${lost[k]}`, numX, ry, 12);
  });
}

function logo(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  glow(ctx, 0, 0, 260, 'rgba(255,150,60,0.55)', 0.6);
  for (let i = -3; i <= 3; i += 1) lantern(ctx, i * 62, -78 + Math.abs(i) * 6 + Math.sin(time * 2 + i) * 2, 11, ['#ff5a3a', '#ffcf5a', '#ff7ad0'][(i + 3) % 3]);
  text(ctx, 'LANTERN LANE', 0, 0, { size: 76, align: 'center', font: TITLE_FONT, color: '#ffe08a', stroke: '#5a1a10', strokeWidth: 10, shadow: 'rgba(0,0,0,0.6)' });
  fillRound(ctx, -170, 38, 340, 34, 17, '#c8302a', '#ffcf5a', 2);
  text(ctx, 'NIGHT MARKET TYCOON', 0, 55, { size: 20, align: 'center', color: '#fff4d0' });
  ctx.restore();
}

export function drawTitle(ctx, ui, game) {
  dim(ctx, 0.45);
  const t = game.time;
  fillGradient(ctx, ctx.createLinearGradient(0, 90, 0, 320), [[0, 'rgba(12,6,24,0)'], [0.35, 'rgba(12,6,24,0.75)'], [0.75, 'rgba(12,6,24,0.75)'], [1, 'rgba(12,6,24,0)']], 0, 90, VIEW.width, 230);
  fillGradient(ctx, ctx.createRadialGradient(640, 400, 200, 640, 400, 760), [[0, 'rgba(0,0,0,0)'], [1, 'rgba(10,4,20,0.8)']], 0, 0, VIEW.width, VIEW.height);
  logo(ctx, 700, 210, t);
  glow(ctx, 200, 520, 220, 'rgba(255,120,60,0.5)', 0.5);
  drawMira(ctx, 200, 560, 2.6, t);
  panel(ctx, 400, 330, 600, 132, { radius: 14 });
  ctx.font = `bold 16px ${FONT}`;
  const pitch = 'My grandmother ran the best night market on the river. Her lane has sat dark for years. Help me build stalls, hire a crew and fill it with guests again!';
  wrap(ctx, pitch, 560).forEach((line, i) => note(ctx, line, 420, 360 + i * 24, 16, C.cream));
  text(ctx, '- Mira Song, new owner of Lantern Lane', 980, 440, { size: 12, align: 'right', color: C.gold });
  button(ctx, ui, 530, 492, 340, 56, 'Light the First Lantern', () => game.newGame(), { style: 'primary', size: 22, hotkey: 'Enter' });
  if (game.hasSave) button(ctx, ui, 530, 558, 340, 42, `Continue (night ${game.savedNight})`, () => game.continueGame(), { size: 16, hotkey: 'C' });
  button(ctx, ui, 530, game.hasSave ? 610 : 558, 340, 42, 'How to Play', () => game.openOverlay('help'), { size: 16, style: 'ghost', hotkey: 'H' });
  panel(ctx, 900, 560, 340, 186, { radius: 12 });
  head(ctx, 'THE GOAL', 920, 584);
  const goals = [`Reach ${money(GOAL.netWorth)} net worth`, `Hold ${GOAL.rep}+ stars of reputation`, `within ${GOAL.nights} nights to win`, 'the Golden Lantern.'];
  goals.forEach((line, i) => text(ctx, line, 920, 610 + i * 22, { size: 15, weight: i < 2 ? 'bold' : 'normal' }));
  note(ctx, '7 stall types  hire a crew  set prices  plan for weather', 920, 712);
  note(ctx, 'Mouse + keyboard', 920, 730);
  note(ctx, 'An original game. All art drawn in code.', 20, VIEW.height - 16, 11, 'rgba(255,255,255,0.45)');
}

/** A bar chart of every night's profit with the net-worth line and the goal. */
function historyChart(ctx, x, y, w, h, history) {
  fillRound(ctx, x, y, w, h, 8, 'rgba(0,0,0,0.25)');
  const shown = history.slice(-GOAL.nights);
  const maxProfit = Math.max(200, ...shown.map((n) => Math.abs(n.profit)));
  const mid = y + h * 0.62;
  const bw = (w - 16) / GOAL.nights;
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x + 8, mid, w - 16, 1);
  shown.forEach((night, i) => {
    const up = night.profit >= 0;
    const bh = (Math.abs(night.profit) / maxProfit) * h * (up ? 0.55 : 0.3);
    ctx.fillStyle = up ? '#5fd38a' : '#ff6b6b';
    ctx.fillRect(x + 10 + i * bw, up ? mid - bh : mid, bw - 4, bh);
  });
  ctx.lineWidth = 2;
  trace(ctx, shown.map((night, i) => [x + 8 + i * bw + bw / 2, y + h - 6 - Math.min(1, night.netWorth / GOAL.netWorth) * (h - 14)]));
  ctx.strokeStyle = '#ffcf5a';
  ctx.stroke();
  ctx.setLineDash([4, 4]);
  segments(ctx, [[x + 8, y + 8, x + w - 8, y + 8]], 'rgba(255,207,90,0.5)');
  ctx.setLineDash([]);
  note(ctx, 'goal', x + w - 10, y + 16, 9, C.gold, 'right');
  note(ctx, 'profit per night (bars)   net worth (line)', x + 10, y + h - 10, 9);
}

function reportAdvice(r) {
  const lost = r.lost;
  if (r.profit < 0 && r.ledger.rush > 0) return 'We lost money and paid rush delivery prices. Buy supplies in bulk before opening!';
  if (lost.stock > 5) return `${lost.stock} guests found us sold out. Keep the crate full before busy nights.`;
  if (lost.queue > r.served * 0.25) return `${lost.queue} guests gave up on long lines. Upgrade the busiest stall or hire a second cook.`;
  if (lost.price > r.served * 0.15) return `${lost.price} guests thought we were too pricey. Ease off the prices a little.`;
  if (r.profit < 0) return 'A losing night. Check wages and upkeep against what each stall earns.';
  if (r.repAfter > r.repBefore) return 'Happy guests, rising stars. Word is spreading along the river!';
  return 'A steady night. Reinvest in new stalls to draw bigger crowds.';
}

/** The profit screen: income, expenses, guests, stars, season chart and tomorrow. */
export function drawReport(ctx, ui, game) {
  const r = game.world.state.report;
  if (!r) return;
  dim(ctx, 0.62);
  const x = 90;
  const y = 84;
  const top = y + 96;
  panel(ctx, x, y, 1100, 692, { radius: 18 });
  bigTitle(ctx, `NIGHT ${r.night} - THE BOOKS ARE CLOSED`, x + 30, y + 34, 24);
  note(ctx, `${eventById(r.event).name}  -  ${r.guests} guests came and bought ${r.served} orders`, x + 30, y + 62, 14);
  text(ctx, 'NET PROFIT', x + 1070, y + 26, { size: 12, align: 'right', color: C.muted });
  text(ctx, signedMoney(r.profit), x + 1070, y + 58, { size: 40, align: 'right', color: r.profit >= 0 ? C.green : C.bad, shadow: 'rgba(0,0,0,0.5)' });

  const cx = x + 30;
  head(ctx, 'INCOME BY STALL', cx, top);
  const maxRevenue = Math.max(1, ...r.stalls.map((s) => s.revenue));
  const ranked = r.stalls.slice().sort((a, b) => b.revenue - a.revenue).slice(0, 9);
  ranked.forEach((stall, i) => {
    const ry = top + 22 + i * 30;
    const info = STALLS[stall.type];
    fillRound(ctx, cx, ry - 9, 12, 18, 3, info.color);
    note(ctx, info.short, cx + 20, ry - 5, 12, C.cream);
    starRow(ctx, cx + 24, ry + 8, stall.level, 3.5);
    note(ctx, `${stall.sales} sold`, cx + 60, ry + 8, 9);
    fillRound(ctx, cx + 140, ry - 7, Math.max(4, 170 * (stall.revenue / maxRevenue)), 14, 4, info.color);
    right(ctx, money(stall.revenue), cx + 380, ry, 13);
  });
  if (!ranked.length) text(ctx, 'No stalls open.', cx, top + 30, { size: 12, color: C.muted });
  text(ctx, 'Total sales', cx, top + 300, { size: 14 });
  right(ctx, money(r.revenue), cx + 380, top + 300, 16, C.green);

  const ex = x + 470;
  const l = r.ledger;
  head(ctx, 'EXPENSES', ex, top);
  [['Supplies (wholesale)', l.supplies], ['Rush deliveries', l.rush], ['Crew wages', l.wages], ['Stall upkeep', l.upkeep], ['Advertising', l.marketing], ['Hiring fees', l.hiring]].forEach(([label, value], i) => {
    note(ctx, label, ex, top + 24 + i * 26, 13, value > 0 ? C.cream : C.muted);
    right(ctx, value > 0 ? `-${money(value)}` : '-', ex + 270, top + 24 + i * 26, 13, value > 0 ? '#ff9a8a' : C.muted);
  });
  ctx.fillStyle = 'rgba(255,207,90,0.35)';
  ctx.fillRect(ex, top + 186, 270, 1);
  const totals = [['Running costs', `-${money(r.expenses)}`, 14, C.bad, 202], ['Cash on hand', money(r.cash), 16, C.gold, 262], ['Net worth', money(r.netWorth), 16, C.gold, 290]];
  totals.forEach(([label, value, size, color, dy]) => {
    text(ctx, label, ex, top + dy, { size: 14 });
    right(ctx, value, ex + 270, top + dy, size, color);
  });
  note(ctx, 'Invested (build, upgrades, land)', ex, top + 232, 12);
  right(ctx, r.investments ? `-${money(r.investments)}` : '-', ex + 270, top + 232, 12, C.muted);

  const gx = x + 790;
  head(ctx, 'GUESTS', gx, top);
  text(ctx, `Satisfaction ${(r.satisfaction * 100).toFixed(0)}%`, gx, top + 24, { size: 14 });
  note(ctx, `Turned away: ${r.lostTotal}`, gx, top + 50, 12);
  lostBars(ctx, r.lost, ['Lines too long', 'Too pricey', 'Sold out', 'Stall closed'], gx, top + 74, 24, gx + 108, 120, gx + 270);
  head(ctx, 'REPUTATION', gx, top + 190);
  starRow(ctx, gx + 8, top + 216, r.repAfter, 10);
  const delta = r.repAfter - r.repBefore;
  note(ctx, `${r.repBefore.toFixed(2)} -> ${r.repAfter.toFixed(2)}`, gx, top + 242, 13, C.cream);
  text(ctx, `${delta >= 0 ? '+' : ''}${delta.toFixed(2)}`, gx + 160, top + 242, { size: 14, color: delta >= 0 ? C.green : C.bad });

  historyChart(ctx, x + 30, y + 432, 640, 160, game.world.state.history);
  const forecast = eventById(r.forecast);
  const fx = x + 706;
  fillRound(ctx, x + 690, y + 432, 380, 160, 10, 'rgba(120,100,255,0.12)', 'rgba(160,140,255,0.4)', 1);
  text(ctx, `TOMORROW: ${forecast.name.toUpperCase()}`, fx, y + 454, { size: 14, color: '#c8b8ff' });
  ctx.font = `normal 13px ${FONT}`;
  wrap(ctx, forecast.tip, 350).forEach((line, i) => note(ctx, line, fx, y + 478 + i * 18, 13, C.cream));
  head(ctx, 'MIRA SAYS', fx, y + 528, 11);
  ctx.font = `bold 13px ${FONT}`;
  wrap(ctx, reportAdvice(r), 350).forEach((line, i) => text(ctx, line, fx, y + 548 + i * 18, { size: 13 }));
  const label = game.world.state.result ? 'See how it ends' : `Prepare Night ${r.night + 1}`;
  button(ctx, ui, x + 380, y + 618, 340, 52, label, () => game.continueFromReport(), { style: 'primary', size: 20, hotkey: 'Enter' });
}

/** The ending: a golden, dim or dark lantern, the season's stats and a rank. */
export function drawEnding(ctx, ui, game) {
  const state = game.world.state;
  const win = state.result === 'win';
  const bankrupt = state.result === 'bankrupt';
  const t = game.time;
  dim(ctx, 0.72);
  panel(ctx, 140, 90, 1000, 640, { radius: 20 });
  const headline = { size: win ? 48 : 44, align: 'center', font: TITLE_FONT, color: win ? '#ffe08a' : bankrupt ? '#c8c0d8' : '#ffcf9a', stroke: win ? '#5a1a10' : '#2a1020', strokeWidth: 8 };
  if (win) glow(ctx, 640, 260, 260, 'rgba(255,200,80,0.8)', 0.7 + 0.2 * Math.sin(t * 2));
  lantern(ctx, 640, 250, win ? 70 : 56, win ? '#ffcf3a' : bankrupt ? '#6a6a7a' : '#d98a4a', win ? 1 : bankrupt ? 0.1 : 0.5);
  text(ctx, win ? 'THE GOLDEN LANTERN' : bankrupt ? 'THE LANTERNS GO DARK' : 'THE SEASON ENDS', 640, 380, headline);
  const line = win ? `Lantern Lane is the brightest market on the river, won on night ${state.night}.` : bankrupt ? 'The debts piled too high and the bank took the keys.' : 'Lantern Lane glows, but the Golden Lantern went to a rival market.';
  note(ctx, line, 640, 420, 17, C.cream, 'center');
  drawMira(ctx, 270, 640, 1.7, t, win ? 'happy' : 'worried');
  const history = state.history;
  const best = history.reduce((a, b) => (b.profit > a.profit ? b : a), history[0] ?? { profit: 0, night: 0 });
  const worth = state.report?.netWorth ?? 0;
  const stats = [['Nights run', `${state.night}`], ['Guests served', state.totals.served.toLocaleString()], ['Total sales', money(state.totals.revenue)], ['Best night', `${signedMoney(best.profit)} (night ${best.night})`], ['Final net worth', money(worth)], ['Reputation', `${state.rep.toFixed(2)} stars`]];
  stats.forEach(([label, value], i) => {
    const sx = 440 + (i % 2) * 330;
    const sy = 470 + Math.floor(i / 2) * 44;
    fillRound(ctx, sx, sy - 18, 310, 36, 8, 'rgba(255,255,255,0.06)');
    note(ctx, label, sx + 12, sy, 13);
    right(ctx, value, sx + 298, sy, 16, C.gold);
  });
  const progress = Math.min(1, worth / GOAL.netWorth);
  const grade = win ? (state.night <= 22 ? 'S' : 'A') : progress > 0.7 ? 'B' : progress > 0.4 ? 'C' : 'D';
  glow(ctx, 1040, 200, 80, 'rgba(255,210,90,0.7)', 0.6);
  disc(ctx, 1040, 200, 46, '#ffcf3a');
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#c98a12';
  ctx.stroke();
  text(ctx, grade, 1040, 203, { size: 50, align: 'center', color: '#6a3208', font: TITLE_FONT });
  text(ctx, 'RANK', 1040, 262, { size: 12, align: 'center', color: C.gold });
  button(ctx, ui, 520, 640, 240, 50, 'New Season', () => game.newGame(), { style: 'primary', size: 18, hotkey: 'Enter' });
  button(ctx, ui, 780, 640, 200, 50, 'Title Screen', () => game.toTitle(), { size: 16 });
}

const COL_X = [0, 52, 150, 290, 360, 430, 520, 580];
const ROSTER_ROWS = 8;
const moodColor = (mood, good, bad, neutral) => (mood > 0 ? good : mood < 0 ? bad : neutral);

function drawRosterRow(ctx, state, member, x, ry, i) {
  const col = (n) => x + 28 + COL_X[n];
  fillRound(ctx, x + 22, ry - 22, 640, 44, 8, i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)');
  drawPortrait(ctx, x + 48, ry, 18, member.look);
  text(ctx, member.name, col(1), ry - 6, { size: 14 });
  note(ctx, member.trait, col(1), ry + 11, 9);
  const stall = state.plots[member.plot]?.stall;
  if (stall) fillRound(ctx, col(2), ry - 7, 6, 14, 2, STALLS[stall.type].color);
  note(ctx, stall ? STALLS[stall.type].short : '-', col(2) + 10, ry, 12, C.cream);
  starRow(ctx, col(3) + 6, ry, member.skill, 5);
  starRow(ctx, col(4) + 6, ry, member.charm, 5);
  fillRound(ctx, col(5), ry - 5, 72, 10, 5, 'rgba(255,255,255,0.12)');
  fillRound(ctx, col(5), ry - 5, Math.max(10, 72 * member.energy), 10, 5, member.energy > 0.4 ? C.green : C.bad);
  text(ctx, `${member.served}`, col(6), ry, { size: 13 });
  text(ctx, `$${member.wage}`, col(7), ry, { size: 13, color: C.gold });
}

/** The Crew & Crowd view: the crew at work and what guests are saying. */
export function drawCrowd(ctx, ui, game) {
  const { world } = game;
  const { state, stats } = world;
  const x = 30;
  const y = 84;
  dim(ctx, 0.55);
  panel(ctx, x, y, 1220, 692, { radius: 16 });
  bigTitle(ctx, 'CREW & CROWD', x + 28, y + 32, 24);
  note(ctx, `${state.staff.length} crew on shift  -  ${world.guests.length} guests in the lane  -  ${stats.served} served tonight`, x + 260, y + 34, 13);
  button(ctx, ui, x + 1080, y + 14, 120, 34, 'Close (V)', () => game.closeOverlay(), { size: 13 });
  head(ctx, 'THE CREW', x + 28, y + 74);
  ['', 'Name', 'Stall', 'Skill', 'Charm', 'Energy', 'Served', 'Wage'].forEach((label, i) => text(ctx, label, x + 28 + COL_X[i], y + 96, { size: 11, color: C.muted }));
  state.staff.slice(0, ROSTER_ROWS).forEach((member, i) => drawRosterRow(ctx, state, member, x, y + 126 + i * 48, i));
  if (state.staff.length > ROSTER_ROWS) text(ctx, `+ ${state.staff.length - ROSTER_ROWS} more on the payroll`, x + 28, y + 112 + ROSTER_ROWS * 48, { size: 12, color: C.muted });
  if (!state.staff.length) text(ctx, 'No crew yet. Every stall you build comes with a cook.', x + 28, y + 130, { size: 13, color: C.muted });

  const sy = y + 530;
  const served = stats.served;
  const sat = served ? stats.satisfaction / served : 0;
  fillRound(ctx, x + 22, sy, 640, 140, 10, 'rgba(0,0,0,0.22)');
  head(ctx, 'TONIGHT SO FAR', x + 38, sy + 20);
  text(ctx, `${served}`, x + 38, sy + 62, { size: 34, color: C.green });
  note(ctx, 'orders served', x + 38, sy + 90);
  text(ctx, `${(sat * 100).toFixed(0)}%`, x + 160, sy + 62, { size: 34, color: sat > 0.7 ? C.green : '#ffb04a' });
  note(ctx, 'happy with value', x + 160, sy + 90);
  lostBars(ctx, stats.lost, ['Long lines', 'Too pricey', 'Sold out', 'Closed'], x + 330, sy + 30, 26, x + 420, 180, x + 640);
  note(ctx, 'walked away because:', x + 330, sy + 132, 10);

  const fx = x + 690;
  head(ctx, 'WHAT GUESTS ARE SAYING', fx, y + 74);
  const feed = world.feed.slice(0, 9);
  feed.forEach((entry, i) => {
    const ry = y + 112 + i * 50;
    const m = entry.mood;
    fillRound(ctx, fx, ry - 22, 500, 44, 10, moodColor(m, 'rgba(95,211,138,0.14)', 'rgba(255,107,107,0.14)', 'rgba(255,255,255,0.06)'), moodColor(m, 'rgba(95,211,138,0.5)', 'rgba(255,107,107,0.5)', 'rgba(255,255,255,0.2)'), 1);
    drawPortrait(ctx, fx + 24, ry, 16, { skin: entry.look.skin, hair: entry.look.hair, shirt: entry.look.shirt }, moodColor(m, '#5fd38a', '#ff6b6b', '#ffcf5a'));
    note(ctx, `${entry.name}, ${entry.kind}`, fx + 50, ry - 8);
    text(ctx, `"${entry.text}"`, fx + 50, ry + 9, { size: 14, color: m < 0 ? '#ffc0b8' : '#d8ffe4' });
  });
  if (!feed.length) text(ctx, 'Open the gates to hear from guests.', fx, y + 120, { size: 13, color: C.muted });
  const kinds = Object.keys(GUESTS).map((id) => {
    const n = world.guests.filter((g) => g.kind === id).length;
    const label = GUESTS[id].label.toLowerCase();
    return `${n} ${n === 1 ? label : `${label.replace(/y$/, 'ie')}s`}`;
  });
  note(ctx, `In the lane now: ${kinds.join(', ')}`, fx, y + 670, 12);
}

const RULES = [
  ['Each day', 'Build, hire and stock up while the gates are closed, then open them.'],
  ['Each night', 'Guests pick stalls they like and can afford, queue, pay and move on.'],
  ['Money', 'Sales come in as coins. Supplies, wages and upkeep go out.'],
  ['Stars', 'Happy guests raise your reputation; lines, sell-outs and high prices sink it.'],
  ['Forecast', 'Tomorrow\'s weather or event is shown ahead. Plan for it!'],
];
const KEYS = [['1-7', 'choose a stall to build'], ['Arrows', 'move the plot cursor'], ['Enter', 'build here / open gates / continue'], ['Space', 'pause; F cycles speed'], ['[ ]', 'lower / raise price'], ['U', 'upgrade the selected stall'], ['S', 'buy 50 supplies'], ['B E C M', 'Build, Stall, Crew, Market tabs'], ['V', 'Crew & Crowd view'], ['Esc', 'cancel / close']];

export function drawHelp(ctx, ui, game) {
  dim(ctx, 0.7);
  panel(ctx, 240, 110, 800, 580, { radius: 18 });
  text(ctx, 'HOW TO RUN LANTERN LANE', 640, 150, { size: 26, align: 'center', color: C.gold, font: TITLE_FONT });
  [...RULES, ['Win', `${money(GOAL.netWorth)} net worth and ${GOAL.rep} stars by night ${GOAL.nights}.`]].forEach(([title, body], i) => {
    text(ctx, title, 290, 200 + i * 36, { size: 15, color: C.gold });
    note(ctx, body, 400, 200 + i * 36, 14, C.cream);
  });
  KEYS.forEach(([key, body], i) => {
    const kx = 290 + (i % 2) * 380;
    const ky = 440 + Math.floor(i / 2) * 32;
    fillRound(ctx, kx, ky - 12, 70, 24, 6, 'rgba(255,255,255,0.1)', 'rgba(255,207,90,0.4)', 1);
    text(ctx, key, kx + 35, ky, { size: 12, align: 'center' });
    note(ctx, body, kx + 82, ky, 13, C.cream);
  });
  button(ctx, ui, 540, 620, 200, 44, 'Got it', () => game.closeOverlay(), { style: 'primary', size: 16, hotkey: 'Esc' });
}
