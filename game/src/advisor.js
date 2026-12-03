// Mira's advice: the most useful thing to say right now; warnings first, then growth tips.
import { GOAL, RIVERSIDE_LEASE, STALLS } from './config.js';
import { eventById, netWorth, plannedGuests, priceOf, queueMax } from './economy.js';
import { plotLocked } from './world.js';

const happy = (text) => ({ mood: 'happy', text });
const worried = (text) => ({ mood: 'worried', text });
const nameOf = (plot) => STALLS[plot.stall.type].short;

export function adviceFor(world) {
  const { state } = world;
  const stalls = state.plots.filter((plot) => plot.stall && !STALLS[plot.stall.type].decor);
  const event = eventById(state.event);
  if (state.phase === 'prep') {
    if (!stalls.length) return happy('Grandma\'s lane is ours! Pick the Noodle Cart in the Build tab (key 1) and click an empty plot.');
    const unstaffed = stalls.find((plot) => !plot.stall.staff.length);
    if (unstaffed) return worried(`The ${nameOf(unstaffed)} has no crew. Hire someone in the Crew tab or it stays shut.`);
    const guests = plannedGuests(state);
    if (state.supplies < Math.round(guests * 1.4) * 0.6) return worried(`About ${guests} guests tonight but only ${state.supplies} supplies. Buy stock in the Market tab before we open!`);
    if (event.id !== 'clear' && state.night > 1) return happy(`Tonight: ${event.name}. ${event.tip}`);
    if (stalls.length < 3 && state.cash > 1200) return happy('We have cash to spare. More kinds of stall draw bigger crowds.');
    if (!state.riverside && state.plots.every((plot, i) => plot.stall || plotLocked(state, i)) && state.cash > RIVERSIDE_LEASE) return happy('Every plot is full. Lease the riverside row in the Market tab!');
    return happy(`Ready when you are. Press Enter or click Open the Gates. Tomorrow: ${eventById(state.forecast).name}.`);
  }
  if (state.phase !== 'night') return null;
  const lost = world.stats.lost.price;
  const full = stalls.find((plot) => plot.stall.queue.length >= queueMax(plot.stall));
  if (state.supplies < 15 && !state.autoRestock) return worried('We\'re nearly out of supplies! Buy more (key S) or guests leave hungry.');
  if (lost > 6 && lost > world.stats.served * 0.2) {
    const pricey = stalls.slice().sort((a, b) => b.stall.priceMult - a.stall.priceMult).find((plot) => plot.stall.priceMult > 1.1);
    return worried(pricey ? `Guests balk at $${priceOf(pricey.stall)} at the ${nameOf(pricey)}. Lower the price?` : 'Guests find us pricey tonight.');
  }
  if (full) return worried(`The ${nameOf(full)} line is full. Upgrade it or hire a second cook.`);
  if (netWorth(state) > GOAL.netWorth * 0.8 && state.rep < GOAL.rep) return happy(`Nearly rich enough! We need ${GOAL.rep} stars too: keep guests happy.`);
  return null;
}
