// Stall service: the crew serves each line's front; a sale needs crew, an accepted price and stock.
import { GUESTS, STALLS, SUPPLIES } from './config.js';
import { priceOf, satisfactionFor, serveRate, willingnessToPay } from './economy.js';
import { afterPurchase, planNext } from './customers.js';
import { drainEnergy } from './staff.js';
import { plotRect, queueSpot } from './layout.js';

function crewCharm(stall, staffById) {
  let charm = 0;
  for (const id of stall.staff) charm += staffById.get(id)?.charm ?? 0;
  return stall.staff.length ? charm / stall.staff.length : 0;
}

/** Buy a rush delivery when the crate runs low and auto-restock is on. */
export function rushRestock(world) {
  const { state } = world;
  if (!state.autoRestock || state.supplies >= SUPPLIES.autoAt) return;
  const cost = Math.round(SUPPLIES.autoPack * state.supplyPrice * SUPPLIES.autoPremium);
  if (state.cash < cost) return;
  state.cash -= cost;
  state.supplies += SUPPLIES.autoPack;
  state.ledger.rush += cost;
  world.emit({ type: 'rush', amount: cost });
}

function startService(world, plot, guest) {
  const { state, rng } = world;
  const stall = plot.stall;
  const info = STALLS[stall.type];
  const charm = crewCharm(stall, world.staffById);
  const price = priceOf(stall);
  const wtp = willingnessToPay(GUESTS[guest.kind], stall, state, charm);
  const refuse = Math.max(0, Math.min(1, (price / wtp - 1.05) * 2.5));
  if (price > guest.budget || rng.chance(refuse)) {
    stall.lost += 1;
    world.lose(guest, 'price', price > guest.budget ? 'Can\'t afford that' : 'Too pricey!');
    return false;
  }
  if (info.supplies > 0 && state.supplies < info.supplies) rushRestock(world);
  if (info.supplies > 0 && state.supplies < info.supplies) {
    stall.lost += 1;
    world.lose(guest, 'stock', 'Sold out?!');
    return false;
  }
  state.supplies -= info.supplies;
  stall.serving = { guest: guest.id, t: 0, total: 1 / Math.max(0.05, serveRate(stall, world.staffById)), price, wtp, charm };
  return true;
}

function finishService(world, plot, guest) {
  const { state } = world;
  const stall = plot.stall;
  const serving = stall.serving;
  const fountains = state.plots.filter((p) => p.stall && p.stall.type === 'fountain').length;
  const satisfaction = satisfactionFor(serving.price, serving.wtp, guest.waited, stall, serving.charm, fountains);
  state.cash += serving.price;
  state.ledger.sales[stall.type] = (state.ledger.sales[stall.type] ?? 0) + serving.price;
  stall.revenue += serving.price;
  stall.sales += 1;
  stall.bounce = 1;
  guest.budget -= serving.price;
  world.stats.served += 1;
  world.stats.satisfaction += satisfaction;
  for (const id of stall.staff) {
    const member = world.staffById.get(id);
    if (member) member.served += 1;
  }
  const rect = plotRect(plot.index);
  world.emit({ type: 'coin', amount: serving.price, x: rect.x + rect.w / 2, y: rect.y + rect.h * 0.45, plot: plot.index });
  stall.serving = null;
  afterPurchase(world, guest, stall, satisfaction);
}

export function updateService(world, dt) {
  const { state } = world;
  for (const plot of state.plots) {
    const stall = plot.stall;
    if (!stall || STALLS[stall.type].decor) continue;
    if (stall.bounce > 0) stall.bounce = Math.max(0, stall.bounce - dt * 3);
    if (stall.serving) {
      for (const id of stall.staff) {
        const member = world.staffById.get(id);
        if (member) drainEnergy(member, dt / stall.staff.length);
      }
    }
    if (stall.staff.length === 0 && stall.queue.length > 0) {
      for (const id of stall.queue.splice(0)) {
        const guest = world.guestById(id);
        if (!guest) continue;
        world.lose(guest, 'closed', 'Closed?! Nobody\'s cooking');
        planNext(world, guest);
      }
      stall.serving = null;
      continue;
    }
    if (stall.serving) {
      const guest = world.guestById(stall.serving.guest);
      if (!guest) {
        stall.serving = null;
        continue;
      }
      stall.serving.t += dt;
      if (stall.serving.t >= stall.serving.total) {
        stall.queue.shift();
        finishService(world, plot, guest);
      }
      continue;
    }
    if (stall.queue.length === 0) continue;
    const front = world.guestById(stall.queue[0]);
    if (!front) {
      stall.queue.shift();
      continue;
    }
    const spot = queueSpot(plot.index, 0);
    if (Math.hypot(front.x - spot.x, front.y - spot.y) > 4) continue;
    if (!startService(world, plot, front)) {
      stall.queue.shift();
      planNext(world, front);
    }
  }
}
