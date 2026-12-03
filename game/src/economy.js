// The money rules: prices, costs, what guests pay, crowd size, net worth, reputation. Pure functions.
import { DEMAND, EVENTS, RIVERSIDE_LEASE, STALLS, START, SUPPLIES, UPGRADE } from './config.js';

/** The menu price a stall charges right now, in whole dollars. */
export function priceOf(stall) {
  return Math.max(1, Math.round(STALLS[stall.type].price * stall.priceMult));
}

export function upgradeCost(stall) {
  if (stall.level >= UPGRADE.maxLevel) return null;
  return Math.round(STALLS[stall.type].cost * UPGRADE.costShare * stall.level);
}

export function upkeepOf(stall) {
  return Math.round(STALLS[stall.type].upkeep * (1 + 0.3 * (stall.level - 1)));
}

export function appealOf(stall) {
  return STALLS[stall.type].appeal * (1 + UPGRADE.appealPer * (stall.level - 1));
}

export function queueMax(stall) {
  return UPGRADE.queueBase + UPGRADE.queuePer * (stall.level - 1);
}

export function staffSlots(stall) {
  return STALLS[stall.type].decor ? 0 : stall.level;
}

/** Guests served per second by this stall's crew, given each cook's skill and remaining energy. */
export function serveRate(stall, staffById) {
  const info = STALLS[stall.type];
  if (info.decor || stall.staff.length === 0) return 0;
  let crew = 0;
  for (const id of stall.staff) {
    const member = staffById.get(id);
    if (!member) continue;
    crew += (0.55 + 0.12 * member.skill) * (0.55 + 0.45 * member.energy);
  }
  return (crew * (1 + UPGRADE.speedPer * (stall.level - 1))) / info.serve;
}

/** The highest price a guest of this kind happily pays at this stall tonight. */
export function willingnessToPay(guestKind, stall, state, crewCharm) {
  const info = STALLS[stall.type];
  const event = eventById(state.event);
  const level = 1 + UPGRADE.tolerancePer * (stall.level - 1);
  const stars = 0.85 + 0.06 * state.rep;
  return info.price * guestKind.tolerance * level * stars * (event.budget ?? 1) * (1 + 0.03 * crewCharm);
}

/** How a guest feels about a purchase, 0 (robbed) to 1 (delighted). */
export function satisfactionFor(price, wtp, waitSeconds, stall, crewCharm, fountains) {
  const ratio = price / wtp;
  const value = 1.28 - 0.5 * ratio - 0.012 * waitSeconds + 0.05 * (stall.level - 1) + 0.02 * crewCharm + 0.04 * fountains;
  return Math.max(0, Math.min(1, value));
}

export function eventById(id) {
  return EVENTS.find((event) => event.id === id) ?? EVENTS[0];
}

export function rollEvent(rng, night) {
  if (night <= 2) return 'clear';
  return rng.weighted(EVENTS, (event) => event.weight).id;
}

/** Wholesale price for a night: a slow random walk around the base, doubled by a shortage. */
export function nextSupplyPrice(rng, previous, eventId) {
  const drift = previous + (SUPPLIES.basePrice - previous) * 0.3 + rng.range(-0.22, 0.22);
  const base = Math.max(SUPPLIES.minPrice, Math.min(SUPPLIES.maxPrice, drift));
  return Math.round(base * (eventById(eventId).supplyPrice ?? 1) * 100) / 100;
}

/** The market's pull: every open stall's appeal plus a bonus for variety. */
export function marketAppeal(state) {
  let appeal = 0;
  const kinds = new Set();
  for (const plot of state.plots) {
    const stall = plot.stall;
    if (!stall) continue;
    if (!STALLS[stall.type].decor && stall.staff.length === 0) continue;
    appeal += appealOf(stall);
    kinds.add(stall.type);
  }
  return appeal + 0.6 * kinds.size;
}

/** How many guests come through the gate tonight. */
export function plannedGuests(state) {
  const event = eventById(state.event);
  const appeal = marketAppeal(state);
  if (appeal === 0) return 0;
  const stars = DEMAND.repFloor + DEMAND.repPer * state.rep;
  const growth = 1 + DEMAND.growthPerNight * (state.night - 1);
  return Math.round((DEMAND.base + DEMAND.perAppeal * appeal) * stars * event.visitors * (1 + state.marketingBoost) * growth);
}

/** What the business would fetch: cash, half the money sunk into stalls, the lease and the stock. */
export function netWorth(state) {
  let assets = 0;
  for (const plot of state.plots) {
    const stall = plot.stall;
    if (!stall) continue;
    let sunk = STALLS[stall.type].cost;
    for (let level = 1; level < stall.level; level += 1) sunk += Math.round(STALLS[stall.type].cost * UPGRADE.costShare * level);
    assets += sunk * 0.5;
  }
  if (state.riverside) assets += RIVERSIDE_LEASE * 0.5;
  return Math.round(state.cash + assets + state.supplies * state.supplyPrice);
}

export function nightlyWages(state) {
  return state.staff.reduce((sum, member) => sum + member.wage, 0);
}

export function nightlyUpkeep(state) {
  return state.plots.reduce((sum, plot) => sum + (plot.stall ? upkeepOf(plot.stall) : 0), 0);
}

/** Stars after a night: satisfied guests lift them, lost ones drag them down; a critic triples the swing. */
export function nextReputation(state, stats) {
  const attempts = stats.served + stats.lostTotal;
  if (attempts === 0) return state.rep;
  const satisfaction = stats.served > 0 ? stats.satisfaction / stats.served : 0;
  const lostShare = stats.lostTotal / attempts;
  let delta = ((satisfaction - 0.55) * 1.4 - lostShare * 0.9) * 0.6;
  if (delta > 0) delta *= Math.max(0.15, 1.25 - state.rep / 4.5);
  if (eventById(state.event).critic) delta *= 3;
  delta = Math.max(-0.9, Math.min(0.6, delta));
  return Math.max(0.5, Math.min(5, Math.round((state.rep + delta) * 100) / 100));
}

export function isBankrupt(state) {
  return state.cash < START.bankrupt;
}
