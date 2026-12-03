// Guests: arrive, pick a stall they like and can afford, queue, pay and head home. Lost sales have reasons.
import { DEMAND, GATE, GUESTS, STALLS, WALKWAYS } from './config.js';
import { appealOf, eventById, priceOf, queueMax, willingnessToPay } from './economy.js';
import { plotRect, queueSpot, routeTo } from './layout.js';

const GUEST_NAMES = ['Aiko', 'Bram', 'Chloe', 'Dmitri', 'Elif', 'Femi', 'Greta', 'Hugo', 'Isla', 'Jonah', 'Keiko', 'Luis', 'Maya', 'Nico', 'Odile', 'Priya', 'Rafa', 'Sana', 'Theo', 'Vera', 'Wim', 'Yusuf', 'Zoe', 'Arlo', 'Bea', 'Cyrus'];
const SHIRTS = ['#f2c14e', '#e86a5c', '#5fb3a9', '#8f7ad6', '#f1f1f1', '#6aa0e8', '#e58fc1', '#9bc46a', '#ffa45c'];
const HAIR = ['#21160f', '#5a3a22', '#0e0d14', '#b88b4a', '#a33d2c', '#d8d0c0'];
const SKIN = ['#f3d2b3', '#e0b089', '#c68b5e', '#9b6440', '#6e452b'];
const HAPPY = ['Yum!', 'So good!', 'Worth it!', 'Delicious!', 'Love this place', 'Coming back!'];
const PRAISE = { noodle: 'Best noodles in town!', dumpling: 'These dumplings!', tea: 'Perfect pearls!', grill: 'Smoky and juicy!', crafts: 'A lantern to keep!', arcade: 'I won a koi plush!' };

export function spawnGuest(world) {
  const { state, rng } = world;
  const kindId = rng.weighted(Object.keys(GUESTS), (id) => GUESTS[id].weight);
  const kind = GUESTS[kindId];
  const event = eventById(state.event);
  const lane = rng.int(0, state.riverside ? 2 : 1);
  // Properties are filled in this order, so the random draws stay in a fixed sequence.
  const guest = {
    id: world.nextGuestId++, kind: kindId, name: rng.pick(GUEST_NAMES),
    x: GATE.x - rng.range(0, 20), y: WALKWAYS[lane] + rng.range(-5, 5), path: [], mode: 'browse', target: -1,
    budget: Math.round(rng.range(kind.budget[0], kind.budget[1]) * (event.budget ?? 1)), wants: rng.int(kind.wants[0], kind.wants[1]),
    visited: [], retries: 0, waited: 0, timer: 0,
    offset: rng.range(-6, 6), speed: DEMAND.walkSpeed * rng.range(0.85, 1.15), walk: rng.range(0, 6), carrying: null, thought: null,
    look: { shirt: rng.pick(SHIRTS), hair: rng.pick(HAIR), skin: rng.pick(SKIN), hat: rng.chance(0.2), kid: kindId === 'family' && rng.chance(0.5) },
  };
  world.guests.push(guest);
  guest.path = [{ x: 20 + rng.range(0, 40), y: guest.y }];
  return guest;
}

export function think(world, guest, text, mood) {
  guest.thought = { text, mood, t: 2.6 };
  world.feed.unshift({ name: guest.name, kind: GUESTS[guest.kind].label, text, mood, clock: world.state.clock, look: guest.look });
  if (world.feed.length > 14) world.feed.length = 14;
}

/** The stall this guest would walk to next, or -1. Guests read menu prices and line lengths. */
export function chooseStall(world, guest) {
  const { state, rng } = world;
  const event = eventById(state.event);
  const kind = GUESTS[guest.kind];
  const options = [];
  let blocked = false;
  for (const plot of state.plots) {
    const stall = plot.stall;
    if (!stall || STALLS[stall.type].decor || stall.staff.length === 0) continue;
    if (guest.visited.includes(plot.index)) continue;
    const price = priceOf(stall);
    if (price > guest.budget) continue;
    if (stall.queue.length + stall.incoming * 0.5 >= queueMax(stall)) {
      blocked = true;
      continue;
    }
    const wtp = willingnessToPay(kind, stall, state, 0);
    const priceFeel = Math.max(0.15, Math.min(1.3, 1.5 - 0.65 * (price / wtp)));
    const score = (kind.prefs[stall.type] ?? 1) * (event.mods[stall.type] ?? 1) * appealOf(stall) * priceFeel / (1 + 0.3 * stall.queue.length);
    options.push({ index: plot.index, score: score * score });
  }
  if (options.length === 0) return blocked ? -2 : -1;
  return rng.weighted(options, (option) => option.score).index;
}

const fountainPlot = (world, guest) => world.state.plots.find((p) => p.stall?.type === 'fountain' && !guest.visited.includes(p.index))?.index ?? -1;

function headHome(world, guest) {
  guest.mode = 'leave';
  guest.target = -1;
  const lane = Math.min(WALKWAYS.length - 1, Math.max(0, Math.round((guest.y - WALKWAYS[0]) / (WALKWAYS[1] - WALKWAYS[0]))));
  guest.path = routeTo(guest, { x: GATE.x - 30, y: WALKWAYS[lane] + guest.offset }, guest.offset);
}

/** Decide where to go next: a fountain to admire, a stall to queue at, or home. */
export function planNext(world, guest) {
  const { state, rng } = world;
  if (guest.wants <= 0) return headHome(world, guest);
  const fountain = fountainPlot(world, guest);
  if (fountain >= 0 && rng.chance(0.3)) {
    guest.visited.push(fountain);
    const rect = plotRect(fountain);
    guest.mode = 'admire';
    guest.target = fountain;
    guest.path = routeTo(guest, { x: rect.x + rect.w / 2 + rng.range(-50, 50), y: WALKWAYS[rect.row] - 6 + guest.offset * 0.5 }, guest.offset);
    return;
  }
  const choice = chooseStall(world, guest);
  if (choice === -2) {
    if (guest.retries < 2) {
      // Every line is full: stroll along the lane and look again in a moment.
      guest.retries += 1;
      guest.mode = 'browse';
      const lane = WALKWAYS[rng.int(0, state.riverside ? 2 : 1)];
      guest.path = routeTo(guest, { x: rng.range(90, 900), y: lane + guest.offset }, guest.offset);
      if (guest.retries === 1 && rng.chance(0.25)) think(world, guest, 'Busy tonight!', 0);
      return;
    }
    world.lose(guest, 'queue', 'Lines too long!');
    return headHome(world, guest);
  }
  if (choice < 0) {
    if (guest.visited.length === 0 && state.plots.some((plot) => plot.stall && !STALLS[plot.stall.type].decor)) {
      world.lose(guest, 'price', 'Nothing I can afford...');
    }
    return headHome(world, guest);
  }
  const stall = state.plots[choice].stall;
  guest.visited.push(choice);
  guest.target = choice;
  guest.mode = 'approach';
  guest.waited = 0;
  stall.incoming += 1;
  const spot = queueSpot(choice, Math.min(stall.queue.length, queueMax(stall) - 1));
  guest.path = routeTo(guest, spot, guest.offset);
}

/** A guest reaches the end of a line: join it, or give up if it is already full. */
function joinLine(world, guest) {
  const plot = world.state.plots[guest.target];
  const stall = plot?.stall;
  if (!stall) return planNext(world, guest);
  stall.incoming = Math.max(0, stall.incoming - 1);
  if (stall.queue.length >= queueMax(stall)) {
    world.lose(guest, 'queue', 'Line\'s too long!');
    return planNext(world, guest);
  }
  stall.queue.push(guest.id);
  guest.mode = 'queue';
  guest.waited = 0;
}

function moveAlongPath(guest, dt) {
  let budget = guest.speed * dt;
  while (budget > 0 && guest.path.length > 0) {
    const next = guest.path[0];
    const dx = next.x - guest.x;
    const dy = next.y - guest.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= budget) {
      guest.x = next.x;
      guest.y = next.y;
      guest.path.shift();
      budget -= dist;
      guest.walk += dist;
    } else {
      guest.x += (dx / dist) * budget;
      guest.y += (dy / dist) * budget;
      guest.walk += budget;
      budget = 0;
    }
  }
}

export function updateGuests(world, dt) {
  const { state } = world;
  for (const guest of world.guests) {
    if (guest.thought) {
      guest.thought.t -= dt;
      if (guest.thought.t <= 0) guest.thought = null;
    }
    if (guest.mode === 'queue') {
      const stall = state.plots[guest.target].stall;
      const slot = stall ? stall.queue.indexOf(guest.id) : -1;
      if (slot < 0) {
        planNext(world, guest);
        continue;
      }
      guest.waited += dt;
      const spot = queueSpot(guest.target, slot);
      const last = guest.path[guest.path.length - 1];
      if (guest.path.length > 0 && last && Math.abs(last.y - spot.y) < 30 && Math.abs(guest.y - spot.y) < 30) guest.path = [spot];
      else if (guest.path.length === 0 && Math.hypot(guest.x - spot.x, guest.y - spot.y) > 2) guest.path = [spot];
      const patience = 26 + GUESTS[guest.kind].tolerance * 8;
      if (guest.waited > patience && slot > 0) {
        stall.queue.splice(slot, 1);
        world.lose(guest, 'queue', 'Waited forever!');
        planNext(world, guest);
        continue;
      }
    }
    moveAlongPath(guest, dt);
    if (guest.path.length > 0) continue;
    if (guest.mode === 'browse') planNext(world, guest);
    else if (guest.mode === 'approach') joinLine(world, guest);
    else if (guest.mode === 'admire') {
      guest.timer += dt;
      if (guest.timer > 0.2 && !guest.thought && guest.timer < 0.3) think(world, guest, 'So pretty...', 1);
      if (guest.timer > 3) {
        guest.timer = 0;
        world.admired += 1;
        planNext(world, guest);
      }
    } else if (guest.mode === 'leave') guest.gone = true;
  }
  world.guests = world.guests.filter((guest) => !guest.gone);
}

/** After a purchase: carry the item, maybe say something nice, and move on. */
export function afterPurchase(world, guest, stall, satisfaction) {
  guest.carrying = STALLS[stall.type].item;
  guest.wants -= 1;
  if (satisfaction > 0.8 && world.rng.chance(0.5)) think(world, guest, world.rng.chance(0.5) ? world.rng.pick(HAPPY) : PRAISE[stall.type], 1);
  else if (satisfaction < 0.35) think(world, guest, 'Pricey for what it is', -1);
  planNext(world, guest);
}
