// The world: a run's saved state, every player action on it, and the night loop that closes the books.
import { GOAL, MARKETING, NIGHT, NIGHT_SECONDS, PRICE_STEPS, RIVERSIDE_LEASE, START, STALLS, SUPPLIES } from './config.js';
import { eventById, isBankrupt, netWorth, nextReputation, nextSupplyPrice, nightlyUpkeep, plannedGuests, priceOf, rollEvent, staffSlots, upgradeCost, upkeepOf } from './economy.js';
import { makeApplicants, makeStarterCook } from './staff.js';
import { spawnGuest, think, updateGuests } from './customers.js';
import { updateService } from './service.js';
import { PLOT_COUNT } from './layout.js';
import { createRandom } from './random.js';

function freshLedger() {
  return { sales: {}, supplies: 0, rush: 0, wages: 0, upkeep: 0, marketing: 0, build: 0, upgrade: 0, lease: 0, hiring: 0 };
}

function freshStats() {
  return { served: 0, satisfaction: 0, lostTotal: 0, lost: { price: 0, queue: 0, stock: 0, closed: 0 } };
}

export function createState(seed) {
  const rng = createRandom(seed);
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) plots.push({ index, stall: null });
  const state = {
    version: 1, seed, rngState: 0, night: 1, phase: 'prep', clock: 0,
    cash: START.cash, supplies: START.supplies, supplyPrice: SUPPLIES.basePrice, rep: START.rep,
    riverside: false, autoRestock: true, supplyBase: SUPPLIES.basePrice,
    marketingBoost: 0, marketingBought: [], marketingActive: [],
    plots, staff: [], applicants: [], nextStaffId: 1,
    event: 'clear', forecast: rollEvent(rng, 2), ledger: freshLedger(),
    history: [], report: null, result: null, totals: { revenue: 0, served: 0, guests: 0 },
  };
  state.applicants = makeApplicants(rng, state.nextStaffId);
  state.nextStaffId += state.applicants.length;
  state.rngState = rng.state;
  return state;
}

export function createWorld(seed = 7, saved = null) {
  const state = saved ?? createState(seed);
  const rng = createRandom(state.seed);
  rng.state = state.rngState || state.seed;
  const world = {
    state, rng, guests: [], feed: [], events: [], stats: freshStats(), staffById: new Map(),
    nextGuestId: 1, spawnCarry: 0, planned: 0, spawned: 0, admired: 0,
    emit(event) {
      world.events.push(event);
    },
    guestById(id) {
      return world.guests.find((guest) => guest.id === id);
    },
    lose(guest, reason, text) {
      world.stats.lost[reason] = (world.stats.lost[reason] ?? 0) + 1;
      world.stats.lostTotal += 1;
      think(world, guest, text, -1);
      world.emit({ type: 'lost', reason, x: guest.x, y: guest.y });
    },
  };
  reindexStaff(world);
  return world;
}

export function reindexStaff(world) {
  world.staffById = new Map(world.state.staff.map((member) => [member.id, member]));
}

const ok = (message) => ({ ok: true, message });
const no = (message) => ({ ok: false, message });

function spend(state, amount, ledgerKey) {
  state.cash -= amount;
  state.ledger[ledgerKey] += amount;
}

export function plotLocked(state, index) {
  return index >= 8 && !state.riverside;
}

/** Build a stall on an empty plot; food stalls come with a starter cook. */
export function build(world, index, type) {
  const { state } = world;
  const plot = state.plots[index];
  const info = STALLS[type];
  if (!plot || !info) return no('Pick an empty plot first');
  if (plotLocked(state, index)) return no(`Lease the riverside row first ($${RIVERSIDE_LEASE.toLocaleString()})`);
  if (plot.stall) return no('That plot is taken');
  if (state.cash < info.cost) return no(`Need $${info.cost.toLocaleString()} for ${info.short}`);
  spend(state, info.cost, 'build');
  plot.stall = { type, level: 1, priceMult: 1, staff: [], queue: [], incoming: 0, serving: null, revenue: 0, sales: 0, lost: 0, bounce: 1, built: state.night };
  if (!info.decor) {
    const cook = makeStarterCook(world.rng, state.nextStaffId++);
    cook.plot = index;
    state.staff.push(cook);
    plot.stall.staff.push(cook.id);
    reindexStaff(world);
  }
  world.emit({ type: 'build', plot: index });
  return ok(`${info.name} opened!`);
}

export function upgrade(world, index) {
  const { state } = world;
  const stall = state.plots[index]?.stall;
  if (!stall) return no('Nothing to upgrade');
  const cost = upgradeCost(stall);
  if (cost === null) return no('Already at the top level');
  if (state.cash < cost) return no(`Need $${cost.toLocaleString()} to upgrade`);
  spend(state, cost, 'upgrade');
  stall.level += 1;
  stall.bounce = 1;
  world.emit({ type: 'upgrade', plot: index });
  return ok(`${STALLS[stall.type].short} is now level ${stall.level}`);
}

/** Tear a stall down for a quarter of its build price; its crew go back on the notice board. */
export function demolish(world, index) {
  const { state } = world;
  const plot = state.plots[index];
  if (!plot?.stall) return no('Nothing here');
  const refund = Math.round(STALLS[plot.stall.type].cost * 0.25);
  for (const id of plot.stall.staff) fireStaff(world, id);
  for (const id of plot.stall.queue) {
    const guest = world.guestById(id);
    if (guest) guest.mode = 'browse';
  }
  state.cash += refund;
  state.ledger.build -= refund;
  plot.stall = null;
  return ok(`Sold the stall for $${refund}`);
}

export function setPrice(world, index, direction) {
  const stall = world.state.plots[index]?.stall;
  if (!stall || STALLS[stall.type].decor) return no('No menu here');
  const next = Math.round((stall.priceMult + direction * PRICE_STEPS.step) * 10) / 10;
  stall.priceMult = Math.max(PRICE_STEPS.min, Math.min(PRICE_STEPS.max, next));
  return ok(`${STALLS[stall.type].short}: $${priceOf(stall)}`);
}

export function hire(world, applicantId, index) {
  const { state } = world;
  const stall = state.plots[index]?.stall;
  if (!stall || STALLS[stall.type].decor) return no('Pick a food or game stall to staff');
  if (stall.staff.length >= staffSlots(stall)) return no(`Level ${stall.level} holds ${staffSlots(stall)} crew: upgrade for more`);
  const at = state.applicants.findIndex((member) => member.id === applicantId);
  if (at < 0) return no('That applicant left');
  const fee = Math.round(state.applicants[at].wage * 1.5);
  if (state.cash < fee) return no(`Signing fee is $${fee}`);
  const [member] = state.applicants.splice(at, 1);
  spend(state, fee, 'hiring');
  member.plot = index;
  state.staff.push(member);
  stall.staff.push(member.id);
  reindexStaff(world);
  world.emit({ type: 'hire', plot: index });
  return ok(`${member.name} joins ${STALLS[stall.type].short}`);
}

export function fireStaff(world, staffId) {
  const { state } = world;
  const at = state.staff.findIndex((member) => member.id === staffId);
  if (at < 0) return no('No such crew member');
  const [member] = state.staff.splice(at, 1);
  const stall = state.plots[member.plot]?.stall;
  if (stall) stall.staff = stall.staff.filter((id) => id !== staffId);
  reindexStaff(world);
  return ok(`${member.name} has left the crew`);
}

export function buySupplies(world, units) {
  const { state } = world;
  const cost = supplyCost(state, units);
  if (state.cash < cost) return no(`Need $${cost} for ${units} supplies`);
  spend(state, cost, 'supplies');
  state.supplies += units;
  world.emit({ type: 'supplies', amount: units });
  return ok(`+${units} supplies for $${cost}`);
}

export function supplyCost(state, units) {
  const discount = units >= SUPPLIES.packs[1] ? SUPPLIES.bulkDiscount : 1;
  return Math.round(units * state.supplyPrice * discount);
}

export function buyMarketing(world, id) {
  const { state } = world;
  const campaign = MARKETING.find((entry) => entry.id === id);
  if (!campaign) return no('Unknown campaign');
  const tonight = state.phase === 'prep';
  const list = tonight ? state.marketingActive : state.marketingBought;
  if (list.includes(id)) return no('Already running');
  if (state.cash < campaign.cost) return no(`Need $${campaign.cost}`);
  spend(state, campaign.cost, 'marketing');
  list.push(id);
  if (tonight) state.marketingBoost += campaign.boost;
  return ok(`${campaign.name}: ${campaign.text} ${tonight ? 'tonight' : 'tomorrow'}`);
}

export function leaseRiverside(world) {
  const { state } = world;
  if (state.riverside) return no('Already leased');
  if (state.cash < RIVERSIDE_LEASE) return no(`Need $${RIVERSIDE_LEASE.toLocaleString()}`);
  spend(state, RIVERSIDE_LEASE, 'lease');
  state.riverside = true;
  world.emit({ type: 'lease' });
  return ok('Riverside row leased: 4 new plots!');
}

/** Open the gates: the forecast becomes tonight and guests start arriving. */
export function openGates(world) {
  const { state } = world;
  if (state.phase !== 'prep') return no('The night is already running');
  state.phase = 'night';
  state.clock = 0;
  world.stats = freshStats();
  world.planned = plannedGuests(state);
  world.spawned = 0;
  world.spawnCarry = 0;
  world.feed = [];
  for (const member of state.staff) {
    member.energy = 1;
    member.served = 0;
  }
  for (const plot of state.plots) if (plot.stall) Object.assign(plot.stall, { revenue: 0, sales: 0, lost: 0 });
  world.emit({ type: 'open' });
  return ok(`Gates open: about ${world.planned} guests expected`);
}

/** Share of tonight's guests arriving at a point in the night: a gentle evening peak. */
function arrivalWeight(f) {
  return 0.25 + Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.15)), 1.4);
}
const ARRIVAL_MEAN = (() => {
  let sum = 0;
  for (let i = 0; i < 200; i += 1) sum += arrivalWeight((i + 0.5) / 200);
  return sum / 200;
})();

/** Advance the world by dt seconds of game time. Returns true when the night just ended. */
export function step(world, dt) {
  const { state } = world;
  if (state.phase !== 'night') return false;
  state.clock += dt;
  const f = state.clock / NIGHT_SECONDS;
  if (f < 0.92) {
    world.spawnCarry += (world.planned / (NIGHT_SECONDS * 0.92)) * (arrivalWeight(f / 0.92) / ARRIVAL_MEAN) * dt;
    while (world.spawnCarry >= 1 && world.spawned < world.planned && world.guests.length < 170) {
      world.spawnCarry -= 1;
      world.spawned += 1;
      spawnGuest(world);
    }
  }
  updateService(world, dt);
  updateGuests(world, dt);
  if (state.clock >= NIGHT_SECONDS) {
    closeNight(world);
    return true;
  }
  return false;
}

export function clockLabel(state) {
  const minutes = Math.floor((state.clock / NIGHT_SECONDS) * (NIGHT.endHour - NIGHT.startHour) * 60);
  const hour = NIGHT.startHour + Math.floor(minutes / 60);
  return `${String(hour % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Midnight: pay wages and upkeep, move the stars, write the night's report, decide the run. */
export function closeNight(world) {
  const { state, stats } = world;
  world.guests = [];
  for (const plot of state.plots) if (plot.stall) Object.assign(plot.stall, { queue: [], incoming: 0, serving: null });
  const wages = state.staff.reduce((sum, member) => sum + member.wage, 0);
  const upkeep = nightlyUpkeep(state);
  spend(state, wages, 'wages');
  spend(state, upkeep, 'upkeep');
  const ledger = state.ledger;
  const revenue = Object.values(ledger.sales).reduce((a, b) => a + b, 0);
  const expenses = ledger.supplies + ledger.rush + ledger.wages + ledger.upkeep + ledger.marketing + ledger.hiring;
  const investments = ledger.build + ledger.upgrade + ledger.lease;
  const repBefore = state.rep;
  state.rep = nextReputation(state, stats);
  const stalls = state.plots
    .filter((plot) => plot.stall && !STALLS[plot.stall.type].decor)
    .map((plot) => ({ index: plot.index, type: plot.stall.type, level: plot.stall.level, revenue: plot.stall.revenue, sales: plot.stall.sales, lost: plot.stall.lost, upkeep: upkeepOf(plot.stall) }));
  const report = {
    night: state.night, event: state.event, revenue, expenses, investments, profit: revenue - expenses,
    ledger: JSON.parse(JSON.stringify(ledger)), stalls, guests: world.spawned, served: stats.served,
    lost: { ...stats.lost }, lostTotal: stats.lostTotal, satisfaction: stats.served ? stats.satisfaction / stats.served : 0,
    repBefore, repAfter: state.rep, netWorth: netWorth(state), cash: state.cash, forecast: state.forecast,
  };
  state.history.push({ night: state.night, revenue, expenses, profit: report.profit, guests: world.spawned, served: stats.served, rep: state.rep, netWorth: report.netWorth });
  state.totals.revenue += revenue;
  state.totals.served += stats.served;
  state.totals.guests += world.spawned;
  state.report = report;
  state.phase = 'report';
  if (isBankrupt(state)) state.result = 'bankrupt';
  else if (report.netWorth >= GOAL.netWorth && state.rep >= GOAL.rep) state.result = 'win';
  else if (state.night >= GOAL.nights) state.result = 'lose';
  world.emit({ type: 'close' });
  state.rngState = world.rng.state;
}

/** After the report: a new morning with tomorrow's forecast, fresh applicants and a new supply price. */
export function nextMorning(world) {
  const { state, rng } = world;
  state.night += 1;
  state.event = state.forecast;
  state.forecast = rollEvent(rng, state.night + 1);
  state.supplyBase = nextSupplyPrice(rng, state.supplyBase ?? SUPPLIES.basePrice, 'clear');
  state.supplyPrice = Math.round(state.supplyBase * (eventById(state.event).supplyPrice ?? 1) * 100) / 100;
  state.marketingActive = state.marketingBought;
  state.marketingBoost = state.marketingActive.reduce((sum, id) => sum + (MARKETING.find((m) => m.id === id)?.boost ?? 0), 0);
  state.marketingBought = [];
  state.ledger = freshLedger();
  state.applicants = makeApplicants(rng, state.nextStaffId, 4);
  state.nextStaffId += 4;
  state.phase = 'prep';
  state.clock = 0;
  state.lastReport = state.report;
  state.report = null;
  state.rngState = rng.state;
}
