// The management panel: Build, Stall, Crew and Market tabs over tonight's live ledger.
import { GUESTS, HUD_HEIGHT, MARKETING, PANEL_X, RIVERSIDE_LEASE, STALLS, STALL_ORDER, SUPPLIES, UPGRADE, VIEW } from '../config.js';
import { appealOf, eventById, nightlyUpkeep, nightlyWages, priceOf, queueMax, serveRate, staffSlots, upgradeCost, willingnessToPay } from '../economy.js';
import { supplyCost } from '../world.js';
import { button, region } from '../ui.js';
import { COLORS as C, fillRound, money, note, panel, sprite, starRow, text } from './draw.js';
import { drawPortrait } from './people.js';
import { drawStallArt } from './stalls.js';

const X = PANEL_X + 8;
const W = VIEW.width - PANEL_X - 16;
const MID = X + W / 2;
const TABS = [['build', 'Build'], ['stall', 'Stall'], ['crew', 'Crew'], ['market', 'Market']];
const TOP = HUD_HEIGHT + 50;
const LEDGER_TOP = 628;
const CARD = 'rgba(255,255,255,0.05)';
const head = (ctx, s, x, y, size = 11) => text(ctx, s, x, y, { size, color: C.gold });

function bar(ctx, x, y, w, h, value, color) {
  fillRound(ctx, x, y, w, h, h / 2, 'rgba(255,255,255,0.1)');
  if (value > 0) fillRound(ctx, x, y, Math.max(h, w * Math.min(1, value)), h, h / 2, color);
}

function drawBuildTab(ctx, ui, game) {
  const cash = game.world.state.cash;
  note(ctx, 'Pick a stall, then click an empty plot', X + 4, TOP + 4);
  STALL_ORDER.forEach((type, i) => {
    const info = STALLS[type];
    const y = TOP + 16 + i * 70;
    const chosen = game.buildType === type;
    fillRound(ctx, X, y, W, 64, 9, chosen ? 'rgba(255,207,90,0.22)' : CARD, chosen ? C.gold : 'rgba(255,255,255,0.12)', chosen ? 2 : 1);
    const thumb = sprite(`thumb:${type}`, 168, (g) => {
      g.scale(0.84, 0.84);
      drawStallArt(g, type, 0, 18, 196, 138, 1, 1.3);
    }, 120);
    ctx.drawImage(thumb, X + 4, y + 2, 84, 60);
    text(ctx, info.short, X + 94, y + 15, { size: 14 });
    text(ctx, `${i + 1}`, X + W - 12, y + 13, { size: 10, align: 'center', color: C.muted });
    text(ctx, money(info.cost), X + 94, y + 35, { size: 15, color: cash >= info.cost ? C.gold : C.bad });
    note(ctx, info.decor ? `+${info.appeal} appeal, calms guests` : `sells $${info.price}  upkeep $${info.upkeep}`, X + 94, y + 53);
    if (!info.decor) note(ctx, `appeal ${info.appeal}`, X + W - 8, y + 35, 10, C.muted, 'right');
    region(ui, X, y, W, 64, () => game.chooseBuild(type));
  });
}

function drawStallTab(ctx, ui, game) {
  const { world, selectedPlot: at } = game;
  const state = world.state;
  const stall = state.plots[at]?.stall;
  if (!stall) {
    text(ctx, 'Click a stall on the plaza', MID, TOP + 60, { size: 14, align: 'center', color: C.muted });
    note(ctx, 'to set its price, upgrade it', MID, TOP + 82, 12, C.muted, 'center');
    note(ctx, 'and manage its crew.', MID, TOP + 100, 12, C.muted, 'center');
    return;
  }
  const info = STALLS[stall.type];
  let y = TOP;
  text(ctx, info.name, X + 4, y + 8, { size: 16, color: C.gold });
  starRow(ctx, X + 10, y + 30, stall.level, 6);
  note(ctx, `Level ${stall.level}/${UPGRADE.maxLevel}`, X + 76, y + 30);
  note(ctx, `appeal ${appealOf(stall).toFixed(1)}`, X + W - 4, y + 30, 11, C.muted, 'right');
  y += 46;
  if (!info.decor) {
    fillRound(ctx, X, y, W, 74, 8, CARD);
    text(ctx, 'MENU PRICE   keys [ ]', X + 10, y + 13, { size: 10, color: C.muted });
    button(ctx, ui, X + 10, y + 26, 34, 34, '-', () => game.act('price', at, -1), { size: 20 });
    text(ctx, `$${priceOf(stall)}`, X + 82, y + 43, { size: 26, align: 'center', color: C.gold });
    button(ctx, ui, X + 120, y + 26, 34, 34, '+', () => game.act('price', at, 1), { size: 20 });
    const [fair, rich] = [GUESTS.student, GUESTS.tourist].map((g) => willingnessToPay(g, stall, state, 0).toFixed(0));
    note(ctx, 'Guests happily pay', X + 166, y + 30, 10);
    text(ctx, `$${fair} - $${rich}`, X + 166, y + 48, { size: 15 });
    note(ctx, `x${stall.priceMult.toFixed(1)} of list $${info.price}`, X + 166, y + 64, 10);
    y += 82;
    note(ctx, `Tonight: ${stall.sales} sold  ${money(stall.revenue)}  ${stall.lost} turned away`, X + 4, y + 6, 11, C.cream);
    const rate = serveRate(stall, world.staffById);
    note(ctx, `Serves ${(rate * 12).toFixed(1)}/hour  line ${stall.queue.length}/${queueMax(stall)}  upkeep $${Math.round(info.upkeep * (1 + 0.3 * (stall.level - 1)))}`, X + 4, y + 24);
    y += 38;
  }
  const cost = upgradeCost(stall);
  if (cost !== null) {
    const afford = state.cash >= cost;
    button(ctx, ui, X, y, W, 40, `Upgrade to Lv ${stall.level + 1}   ${money(cost)}`, () => game.act('upgrade', at), { style: afford ? 'primary' : 'default', disabled: !afford, hotkey: 'U', size: 14 });
    note(ctx, info.decor ? '+appeal, more koi' : '+speed  +appeal  +fair price  +1 crew slot  +2 line', MID, y + 52, 10, C.muted, 'center');
    y += 64;
  } else {
    text(ctx, 'Fully upgraded', MID, y + 14, { size: 13, align: 'center', color: C.green });
    y += 30;
  }
  if (!info.decor) {
    head(ctx, `CREW ${stall.staff.length}/${staffSlots(stall)}`, X + 4, y + 6);
    y += 16;
    for (const id of stall.staff) {
      const member = world.staffById.get(id);
      if (!member) continue;
      fillRound(ctx, X, y, W, 46, 8, CARD);
      drawPortrait(ctx, X + 22, y + 23, 17, member.look);
      text(ctx, member.name, X + 46, y + 13, { size: 13 });
      note(ctx, `skill ${member.skill}  charm ${member.charm}  $${member.wage}/night`, X + 46, y + 30, 10);
      bar(ctx, X + 46, y + 38, 120, 4, member.energy, member.energy > 0.4 ? C.green : C.bad);
      button(ctx, ui, X + W - 54, y + 10, 48, 26, 'Fire', () => game.act('fire', member.id), { style: 'danger', size: 11 });
      y += 50;
    }
    if (stall.staff.length < staffSlots(stall)) button(ctx, ui, X, y, W, 30, '+ Hire crew from the notice board', () => game.setTab('crew'), { size: 12, style: 'ghost' });
  }
  button(ctx, ui, X + W - 110, LEDGER_TOP - 36, 110, 26, `Sell  +${money(Math.round(info.cost * 0.25))}`, () => game.act('demolish', at), { style: 'danger', size: 11 });
}

function drawCrewTab(ctx, ui, game) {
  const state = game.world.state;
  const plot = state.plots[game.selectedPlot];
  const chosen = plot?.stall && !STALLS[plot.stall.type].decor ? plot.stall : null;
  const full = chosen && chosen.staff.length >= staffSlots(chosen);
  const target = full ? null : chosen;
  head(ctx, 'NOTICE BOARD  new faces every morning', X + 4, TOP + 4);
  const hint = target ? `Hiring for: ${STALLS[target.type].short} (${target.staff.length}/${staffSlots(target)})` : full ? `${STALLS[chosen.type].short} crew is full: upgrade for a slot` : 'Select a stall on the plaza to hire for it';
  note(ctx, hint, X + 4, TOP + 22, 11, target ? C.cream : '#ffb07a');
  let y = TOP + 34;
  for (const a of state.applicants) {
    fillRound(ctx, X, y, W, 76, 9, CARD, 'rgba(255,255,255,0.1)', 1);
    drawPortrait(ctx, X + 28, y + 30, 22, a.look);
    text(ctx, a.name, X + 58, y + 14, { size: 14 });
    note(ctx, `"${a.trait}"`, X + 58, y + 31, 10);
    note(ctx, 'skill', X + 58, y + 49, 10);
    starRow(ctx, X + 104, y + 49, a.skill, 5);
    note(ctx, 'charm', X + 58, y + 64, 10);
    starRow(ctx, X + 104, y + 64, a.charm, 5);
    text(ctx, `$${a.wage}/night`, X + W - 8, y + 14, { size: 12, align: 'right', color: C.gold });
    button(ctx, ui, X + W - 92, y + 30, 84, 36, `Hire $${Math.round(a.wage * 1.5)}`, () => game.act('hire', a.id, game.selectedPlot), { size: 12, style: target ? 'primary' : 'default', disabled: !target });
    y += 82;
  }
  if (!state.applicants.length) text(ctx, 'Everyone was hired. Come back tomorrow.', MID, y + 20, { size: 12, align: 'center', color: C.muted });
  y = Math.max(y, TOP + 370);
  note(ctx, `${state.staff.length} crew on payroll   wages ${money(nightlyWages(state))}/night`, X + 4, y + 8, 11, C.cream);
  button(ctx, ui, X, y + 20, W, 30, 'Open Crew & Crowd view (V)', () => game.openOverlay('crowd'), { size: 12, style: 'ghost' });
}

function drawMarketTab(ctx, ui, game) {
  const state = game.world.state;
  const prep = state.phase === 'prep';
  let y = TOP;
  head(ctx, 'SUPPLIES', X + 4, y + 4);
  note(ctx, `${state.supplies} in the crate   wholesale $${state.supplyPrice.toFixed(2)}/unit`, X + 4, y + 22, 12, C.cream);
  y += 34;
  SUPPLIES.packs.forEach((units, i) => {
    const cost = supplyCost(state, units);
    button(ctx, ui, X + i * (W / 2 + 2), y, W / 2 - 2, 38, `+${units}  ${money(cost)}`, () => game.act('supplies', units), { size: 13, style: 'default', disabled: state.cash < cost, hotkey: i === 0 ? 'S' : '' });
  });
  y += 44;
  note(ctx, 'Bulk 200 saves 15%. Each food sale uses 1 unit (grill 2).', X + 4, y + 4, 10);
  y += 16;
  button(ctx, ui, X, y, W, 28, `Auto rush-restock: ${state.autoRestock ? 'ON (+30% price)' : 'OFF (risk sell-outs)'}`, () => game.act('autorestock'), { size: 11, style: state.autoRestock ? 'active' : 'ghost' });
  y += 42;
  head(ctx, 'ADVERTISING', X + 4, y);
  y += 12;
  for (const ad of MARKETING) {
    const running = (prep ? state.marketingActive : state.marketingBought).includes(ad.id);
    button(ctx, ui, X, y, W, 34, running ? `${ad.name}: booked` : `${ad.name}  ${money(ad.cost)}  ${ad.text}`, () => game.act('marketing', ad.id), { size: 11, disabled: running || state.cash < ad.cost });
    y += 40;
  }
  note(ctx, prep ? 'Ads bought before opening count tonight.' : 'Ads bought now count tomorrow.', X + 4, y + 2, 10);
  y += 20;
  head(ctx, 'LAND', X + 4, y);
  y += 12;
  if (!state.riverside) button(ctx, ui, X, y, W, 34, `Lease the riverside row (4 plots)  ${money(RIVERSIDE_LEASE)}`, () => game.act('lease'), { size: 11, disabled: state.cash < RIVERSIDE_LEASE });
  else text(ctx, 'Riverside row leased', X + 4, y + 14, { size: 12, color: C.green });
  y += 48;
  const forecast = eventById(state.forecast);
  fillRound(ctx, X, y, W, 64, 9, 'rgba(120,100,255,0.12)', 'rgba(160,140,255,0.4)', 1);
  text(ctx, `TOMORROW: ${forecast.name.toUpperCase()}`, X + 10, y + 16, { size: 12, color: '#c8b8ff' });
  note(ctx, forecast.tip, X + 10, y + 36, 10, C.cream);
  note(ctx, `guests x${forecast.visitors.toFixed(2)}`, X + 10, y + 52, 10);
}

/** Tonight's books, live: sales in, costs out, wages and upkeep that fall due at midnight. */
function drawLedger(ctx, game) {
  const state = game.world.state;
  const l = state.ledger;
  const y = LEDGER_TOP;
  const closed = state.phase === 'report';
  panel(ctx, PANEL_X + 4, y, VIEW.width - PANEL_X - 8, VIEW.height - y - 6, { radius: 10, top: '#2f2238', bottom: '#1f1628' });
  head(ctx, `LEDGER  Night ${state.night}`, X + 6, y + 14, 12);
  const sales = Object.values(l.sales).reduce((a, b) => a + b, 0);
  const wages = closed ? l.wages : nightlyWages(state);
  const upkeep = closed ? l.upkeep : nightlyUpkeep(state);
  const supplies = l.supplies + l.rush;
  const other = l.marketing + l.hiring;
  const rows = [['Sales', sales], ['Supplies', -supplies], ['Wages (at midnight)', -wages], ['Upkeep (at midnight)', -upkeep], ['Ads & hiring', -other]];
  rows.forEach(([label, value], i) => {
    const ry = y + 34 + i * 18;
    note(ctx, label, X + 6, ry);
    text(ctx, value === 0 ? '-' : money(value), X + W - 8, ry, { size: 12, align: 'right', color: value === 0 ? C.muted : i ? C.bad : C.green });
  });
  const net = sales - supplies - wages - upkeep - other;
  ctx.fillStyle = 'rgba(255,207,90,0.3)';
  ctx.fillRect(X + 6, y + 124, W - 12, 1);
  text(ctx, 'Projected profit', X + 6, y + 140, { size: 13 });
  text(ctx, money(net), X + W - 8, y + 140, { size: 16, align: 'right', color: net >= 0 ? C.green : C.bad });
  const invested = l.build + l.upgrade + l.lease;
  if (invested > 0) note(ctx, `invested ${money(invested)}`, X + 6, y + 158, 10);
}

export function drawPanel(ctx, ui, game) {
  ctx.fillStyle = '#1d1526';
  ctx.fillRect(PANEL_X, HUD_HEIGHT, VIEW.width - PANEL_X, VIEW.height - HUD_HEIGHT);
  ctx.fillStyle = 'rgba(255,207,90,0.3)';
  ctx.fillRect(PANEL_X, HUD_HEIGHT, 2, VIEW.height - HUD_HEIGHT);
  const tw = (W + 4) / TABS.length;
  TABS.forEach(([id, label], i) => button(ctx, ui, X + i * tw, HUD_HEIGHT + 8, tw - 4, 32, label, () => game.setTab(id), { style: game.tab === id ? 'primary' : 'default', size: 14 }));
  ({ build: drawBuildTab, stall: drawStallTab, crew: drawCrewTab }[game.tab] ?? drawMarketTab)(ctx, ui, game);
  drawLedger(ctx, game);
}
