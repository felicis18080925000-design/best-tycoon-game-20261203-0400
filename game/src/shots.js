// Screenshot scenes (?shot=title|market|riverside|crowd|report|end): real runs from a fixed seed.
import { STEP } from './config.js';
import { createWorld, leaseRiverside, nextMorning, openGates, step } from './world.js';
import { planMorning } from './autopilot.js';
import { plotRect } from './layout.js';

const SEED = 20261203;

function playNights(world, nights) {
  for (let i = 0; i < nights; i += 1) {
    planMorning(world, { reserve: 150, marketing: true });
    openGates(world);
    while (world.state.phase === 'night') step(world, STEP);
    if (world.state.result) return;
    nextMorning(world);
  }
}

function runInto(world, seconds, morning) {
  if (morning) morning(world);
  planMorning(world, { reserve: 150 });
  openGates(world);
  for (let t = 0; t < seconds; t += STEP) step(world, STEP);
}

export function stageShot(name, game) {
  const world = createWorld(SEED);
  game.world = world;
  game.speed = 1;
  if (name === 'title') {
    game.screen = 'title';
    return;
  }
  game.screen = 'play';
  if (name === 'market' || name === 'riverside') {
    playNights(world, name === 'market' ? 17 : 22);
    // The riverside scene: this morning the owner leases the riverside row before anything else.
    runInto(world, 46, name === 'riverside' ? (w) => leaseRiverside(w) : null);
    game.tab = 'build';
    game.buildType = 'tea';
    const open = world.state.riverside ? 12 : 8;
    const empty = world.state.plots.findIndex((plot, i) => !plot.stall && i < open);
    if (empty >= 0) {
      const rect = plotRect(empty);
      game.hoverPlot = empty;
      game.ui.mouse = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
    }
  } else if (name === 'crowd') {
    playNights(world, 14);
    runInto(world, 50);
    game.overlay = 'crowd';
  } else if (name === 'report') {
    playNights(world, 11);
    planMorning(world, { reserve: 150 });
    openGates(world);
    while (world.state.phase === 'night') step(world, STEP);
  } else if (name === 'end') {
    playNights(world, 40);
    game.screen = world.state.result ? 'ending' : 'play';
  }
  world.events = [];
}
