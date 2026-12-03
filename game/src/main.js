// Lantern Lane boots here: the game controller, the fixed-step loop, canvas scaling and mouse input.
import { SPEEDS, STALLS, STEP, VIEW } from './config.js';
import { createWorld, build, buyMarketing, buySupplies, demolish, fireStaff, hire, leaseRiverside, nextMorning, openGates, plotLocked, reindexStaff, setPrice, step, upgrade } from './world.js';
import { planMorning } from './autopilot.js';
import { beginFrame, createUI, dispatchClick } from './ui.js';
import { createFx, floatText, puff, spawnCoin, toast, updateFx, drawFxOverlay } from './fx.js';
import { plotAt, plotRect } from './layout.js';
import { drawHud } from './render/hud.js';
import { drawPanel } from './render/panel.js';
import { drawPlaza } from './render/plaza.js';
import { drawCrowd, drawEnding, drawHelp, drawReport, drawTitle } from './render/screens.js';
import { bindKeyboard } from './input.js';
import { resumeAudio, setMuted, sfx, startMusic } from './audio.js';
import { clearRun, loadRun, saveRun } from './save.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

/** A market already in full swing, for the title screen's backdrop. */
function demoWorld() {
  const world = createWorld(11);
  for (let night = 0; night < 9; night += 1) {
    planMorning(world, { reserve: 100 });
    openGates(world);
    while (world.state.phase === 'night') step(world, STEP * 4);
    nextMorning(world);
  }
  planMorning(world);
  openGates(world);
  for (let i = 0; i < 900; i += 1) step(world, STEP);
  world.events = [];
  return world;
}

const saved = shot ? null : loadRun();
const game = {
  world: createWorld(1), demo: null, fx: createFx(), ui: createUI(),
  time: 0, speed: 1, lastSpeed: 1, accumulator: 0,
  screen: 'title', overlay: null, tab: 'build', buildType: null,
  selectedPlot: -1, hoverPlot: -1, cursorPlot: 5, showCursor: false,
  muted: false, gestured: false, lastAdviceAt: 0,
  hasSave: Boolean(saved), savedNight: saved?.night ?? 0,

  onUserGesture() {
    if (this.gestured) return;
    this.gestured = true;
    resumeAudio();
    startMusic();
  },
  start(world, fields) {
    Object.assign(this, { world, fx: createFx(), screen: 'play', overlay: null }, fields);
    sfx.open();
  },
  newGame() {
    clearRun();
    this.start(createWorld((Date.now() & 0xffff) + 1), { tab: 'build', buildType: 'noodle', selectedPlot: -1, speed: 1 });
    saveRun(this.world.state);
  },
  continueGame() {
    const state = loadRun();
    if (!state) return this.newGame();
    const world = createWorld(state.seed, state);
    reindexStaff(world);
    this.start(world, { buildType: null });
  },
  toTitle() {
    this.screen = 'title';
    this.overlay = null;
    const save = loadRun();
    this.hasSave = Boolean(save);
    this.savedNight = save?.night ?? 0;
  },
  openGates() {
    this.report(openGates(this.world));
    if (this.speed === 0) this.setSpeed(1);
    this.buildType = null;
  },
  continueFromReport() {
    const state = this.world.state;
    if (state.result) {
      this.screen = 'ending';
      if (state.result === 'win') sfx.win();
      clearRun();
      return;
    }
    nextMorning(this.world);
    saveRun(state);
    toast(this.fx, `Morning of night ${state.night}: ${state.applicants.length} new applicants`, true);
  },
  setSpeed(index) {
    if (index > 0) this.lastSpeed = index;
    this.speed = index;
  },
  toggleMute() {
    this.muted = !this.muted;
    setMuted(this.muted);
  },
  setTab(id) {
    this.tab = id;
    if (id !== 'build') this.buildType = null;
    sfx.click();
  },
  chooseBuild(type) {
    this.buildType = this.buildType === type ? null : type;
    if (type) this.tab = 'build';
    sfx.click();
  },
  selectPlot(index) {
    this.selectedPlot = index;
    if (index >= 0 && this.world.state.plots[index]?.stall && this.tab !== 'crew') this.tab = 'stall';
  },
  clickPlot(index) {
    const state = this.world.state;
    const plot = state.plots[index];
    this.cursorPlot = index;
    if (plotLocked(state, index)) {
      this.tab = 'market';
      toast(this.fx, 'Lease the riverside row in the Market tab', false);
      return;
    }
    if (!plot.stall && this.buildType) {
      const result = build(this.world, index, this.buildType);
      this.report(result);
      if (result.ok) {
        this.selectPlot(index);
        if (state.cash < STALLS[this.buildType].cost) this.buildType = null;
      }
      return;
    }
    if (!plot.stall) {
      this.tab = 'build';
      toast(this.fx, 'Pick a stall from the Build tab (keys 1-7)', true);
      return;
    }
    this.buildType = null;
    this.selectPlot(index);
    sfx.click();
  },
  act(kind, ...args) {
    const world = this.world;
    if ((kind === 'price' || kind === 'upgrade') && args[0] < 0) return this.report({ ok: false, message: 'Select a stall first' });
    if (kind === 'demolish') this.selectedPlot = -1;
    if (kind === 'autorestock') {
      world.state.autoRestock = !world.state.autoRestock;
      return this.report({ ok: true, message: `Auto rush-restock ${world.state.autoRestock ? 'on' : 'off'}` });
    }
    const actions = { price: setPrice, upgrade, demolish, hire, fire: fireStaff, supplies: buySupplies, marketing: buyMarketing, lease: leaseRiverside };
    this.report(actions[kind](world, ...args));
  },
  report(result) {
    if (!result) return;
    toast(this.fx, result.message, result.ok);
    (result.ok ? sfx.click : sfx.error)();
    status.textContent = result.message;
  },
  openOverlay(id) {
    this.overlay = id;
    sfx.click();
  },
  closeOverlay() {
    this.overlay = null;
  },
};

/** Turn world events into coins, puffs, sounds and messages. */
function consumeEvents(world, quiet) {
  for (const event of quiet ? [] : world.events) {
    if (event.type === 'coin') {
      spawnCoin(game.fx, event.x, event.y, event.amount);
      sfx.coin();
    } else if (event.type === 'build' || event.type === 'upgrade') {
      const rect = plotRect(event.plot);
      puff(game.fx, rect.x + rect.w / 2, rect.y + rect.h - 10, event.type === 'upgrade' ? '#ffe08a' : '#e8d8c0', 22);
      sfx.build();
    } else if (event.type === 'close') {
      sfx.gong();
      game.overlay = null;
    } else if (event.type === 'open') sfx.open();
    else if (event.type === 'rush') floatText(game.fx, 400, 120, `Rush delivery -$${event.amount}`, '#ffb07a');
    else if (event.type === 'lost' && Math.random() < 0.3) sfx.lost();
    else if (event.type === 'lease') sfx.win();
  }
  world.events = [];
}

function update(dt) {
  game.time += dt;
  if (game.screen === 'title') {
    if (!game.demo) game.demo = demoWorld();
    step(game.demo, dt);
    if (game.demo.state.phase !== 'night') game.demo = null;
    else game.demo.events = [];
    return;
  }
  if (game.screen !== 'play') return;
  const world = game.world;
  if (world.state.phase === 'night' && game.overlay !== 'help') {
    game.accumulator += Math.min(dt, 0.1) * SPEEDS[game.speed];
    while (game.accumulator >= STEP) {
      game.accumulator -= STEP;
      step(world, STEP);
      if (world.state.phase !== 'night') {
        game.accumulator = 0;
        break;
      }
    }
  }
  consumeEvents(world, false);
  updateFx(game.fx, dt);
}

function render() {
  const ui = game.ui;
  beginFrame(ui);
  ctx.fillStyle = '#120c1a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (game.screen === 'title') {
    const shown = { ...game, world: game.demo ?? game.world, fx: createFx(), buildType: null };
    const scratch = createUI();
    drawPlaza(ctx, scratch, shown, false);
    drawPanel(ctx, scratch, shown);
    drawHud(ctx, scratch, shown);
    drawTitle(ctx, ui, game);
    if (game.overlay === 'help') drawHelp(ctx, ui, game);
    canvas.style.cursor = ui.cursor;
    return;
  }
  drawPlaza(ctx, ui, game, game.screen === 'play' && !game.overlay);
  drawPanel(ctx, ui, game);
  drawHud(ctx, ui, game);
  const report = game.world.state.phase === 'report';
  const play = game.screen === 'play';
  const layer = !play ? (game.screen === 'ending' ? drawEnding : null) : report ? drawReport : { crowd: drawCrowd, help: drawHelp }[game.overlay];
  if (layer) {
    beginFrame(ui);
    if (layer === drawReport) drawHud(ctx, createUI(), game);
    layer(ctx, ui, game);
  }
  if (play && !game.overlay && !report) drawFxOverlay(ctx, game.fx);
  canvas.style.cursor = ui.cursor;
}

// Canvas scaling: the logical 1280x800 view is fitted to the window and letterboxed.
let scale = 1;
let offsetX = 0;
let offsetY = 0;
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  scale = Math.min(w / VIEW.width, h / VIEW.height);
  offsetX = (w - VIEW.width * scale) / 2;
  offsetY = (h - VIEW.height * scale) / 2;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offsetX * dpr, offsetY * dpr);
}
window.addEventListener('resize', resize);
resize();

function toLogical(event) {
  return { x: (event.clientX - offsetX) / scale, y: (event.clientY - offsetY) / scale };
}
canvas.addEventListener('mousemove', (event) => {
  const p = toLogical(event);
  game.ui.mouse = p;
  game.hoverPlot = game.screen === 'play' && !game.overlay && game.world.state.phase !== 'report' ? plotAt(p.x, p.y) : -1;
  if (game.hoverPlot >= 0) game.showCursor = false;
});
canvas.addEventListener('mousedown', (event) => {
  game.onUserGesture();
  const p = toLogical(event);
  game.ui.mouse = p;
  if (event.button === 2) {
    game.buildType = null;
    return;
  }
  dispatchClick(game.ui, p.x, p.y);
});
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
bindKeyboard(game);

if (shot) stageShot(shot, game);

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__lanternLane = game;
