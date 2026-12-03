// A scripted owner that plays the morning; used by the screenshot scenes and tools/balance.mjs.
import { RIVERSIDE_LEASE, STALLS, SUPPLIES } from './config.js';
import { eventById, plannedGuests, staffSlots, upgradeCost } from './economy.js';
import { build, buyMarketing, buySupplies, hire, leaseRiverside, plotLocked, setPrice, upgrade } from './world.js';

const BUILD_ORDER = ['noodle', 'dumpling', 'tea', 'grill', 'fountain', 'crafts', 'arcade', 'tea', 'dumpling', 'grill', 'arcade', 'crafts'];

function freePlot(state) {
  const order = [5, 6, 1, 2, 4, 7, 0, 3, 9, 10, 8, 11];
  return order.find((index) => !state.plots[index].stall && !plotLocked(state, index)) ?? -1;
}

function nextBuild(state) {
  const count = (list, type) => list.filter((t) => t === type).length;
  const built = state.plots.filter((plot) => plot.stall).map((plot) => plot.stall.type);
  return BUILD_ORDER.find((type, i) => count(built, type) < count(BUILD_ORDER.slice(0, i + 1), type)) ?? null;
}

export function planMorning(world, options = {}) {
  const { state } = world;
  const reserve = options.reserve ?? 250;
  const report = state.lastReport;
  // Prices: follow last night's lines and refusals.
  for (const plot of state.plots) {
    const stall = plot.stall;
    if (!stall || STALLS[stall.type].decor) continue;
    const past = report?.stalls.find((entry) => entry.index === plot.index);
    if (!past) continue;
    if (past.lost > past.sales * 0.25) setPrice(world, plot.index, -1);
    else if (past.lost < past.sales * 0.05 && stall.priceMult < 1.4) setPrice(world, plot.index, 1);
  }
  // Build.
  for (let tries = 0; tries < 3; tries += 1) {
    const type = nextBuild(state);
    const index = freePlot(state);
    if (!type || index < 0) break;
    if (state.cash - STALLS[type].cost < reserve + 200) break;
    build(world, index, type);
  }
  if (!state.riverside && freePlot(state) < 0 && state.cash > RIVERSIDE_LEASE + 1500) leaseRiverside(world);
  // Upgrade the busiest stall.
  const busy = state.plots
    .filter((plot) => plot.stall && !STALLS[plot.stall.type].decor && upgradeCost(plot.stall) !== null)
    .sort((a, b) => b.stall.sales + b.stall.lost * 2 - (a.stall.sales + a.stall.lost * 2));
  const saving = freePlot(state) >= 0 && nextBuild(state) ? STALLS[nextBuild(state)].cost : 0;
  for (const plot of busy.slice(0, 2)) {
    const cost = upgradeCost(plot.stall);
    if (state.cash - cost > reserve + 600 + saving * 0.2) upgrade(world, plot.index);
  }
  // Staff open slots with the most skilled applicant.
  for (const plot of state.plots) {
    const stall = plot.stall;
    if (!stall || STALLS[stall.type].decor || stall.staff.length >= staffSlots(stall)) continue;
    const best = [...state.applicants].sort((a, b) => b.skill * 2 + b.charm - (a.skill * 2 + a.charm))[0];
    if (best && state.cash > best.wage * 4 + reserve) hire(world, best.id, plot.index);
  }
  // Stock for tonight's expected crowd.
  const event = eventById(state.event);
  const need = Math.round(plannedGuests(state) * 1.6) + 20;
  if (state.supplies < need) {
    const units = need - state.supplies >= SUPPLIES.packs[1] * 0.6 ? SUPPLIES.packs[1] : SUPPLIES.packs[0];
    const packs = Math.ceil((need - state.supplies) / units);
    for (let i = 0; i < packs; i += 1) if (state.cash > units * state.supplyPrice + reserve) buySupplies(world, units);
  }
  if (options.marketing && event.visitors >= 1 && state.cash > 4000) buyMarketing(world, 'flyers');
}
