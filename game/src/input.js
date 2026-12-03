// Keyboard controls: every mouse action has a key; arrows move a plot cursor, Enter builds or opens.
import { PLOT, STALL_ORDER } from './config.js';

/** Keys during play that map straight to one action (letters are matched in lower case). */
const PLAY_KEYS = {
  ' ': (g) => g.setSpeed(g.speed === 0 ? g.lastSpeed || 1 : 0),
  f: (g) => g.setSpeed(g.speed >= 3 ? 1 : g.speed + 1),
  '[': (g) => g.act('price', g.selectedPlot, -1),
  ']': (g) => g.act('price', g.selectedPlot, 1),
  u: (g) => g.act('upgrade', g.selectedPlot),
  s: (g) => g.act('supplies', 50),
  b: (g) => g.setTab('build'),
  e: (g) => g.setTab('stall'),
  c: (g) => g.setTab('crew'),
  m: (g) => g.setTab('market'),
  v: (g) => (g.overlay === 'crowd' ? g.closeOverlay() : g.openOverlay('crowd')),
  h: (g) => g.openOverlay('help'),
  Escape: (g) => (g.overlay ? g.closeOverlay() : g.buildType ? g.chooseBuild(null) : g.selectPlot(-1)),
};

/** Move the plot cursor one step, wrapping around the grid. */
function moveCursor(game, key) {
  const row = Math.floor(game.cursorPlot / PLOT.cols);
  const col = game.cursorPlot % PLOT.cols;
  const [r, c] = {
    ArrowLeft: [row, (col + PLOT.cols - 1) % PLOT.cols],
    ArrowRight: [row, (col + 1) % PLOT.cols],
    ArrowUp: [(row + PLOT.rows - 1) % PLOT.rows, col],
    ArrowDown: [(row + 1) % PLOT.rows, col],
  }[key];
  game.cursorPlot = r * PLOT.cols + c;
  game.showCursor = true;
  if (!game.buildType && game.world.state.plots[game.cursorPlot].stall) game.selectPlot(game.cursorPlot);
}

/** Handle one key; returns false when the key means nothing here. */
function handle(game, key) {
  const k = key.length === 1 ? key.toLowerCase() : key;
  if (game.overlay === 'help') {
    if (k === 'Escape' || k === 'Enter' || k === 'h') game.closeOverlay();
    return true;
  }
  if (game.screen === 'title') {
    if (k === 'Enter' || k === ' ') game.newGame();
    else if (k === 'c' && game.hasSave) game.continueGame();
    else if (k === 'h') game.openOverlay('help');
    return true;
  }
  if (game.screen === 'ending') {
    if (k === 'Enter') game.newGame();
    else if (k === 'Escape') game.toTitle();
    return true;
  }
  const state = game.world.state;
  if (state.phase === 'report') {
    if (k === 'Enter' || k === ' ') game.continueFromReport();
    return true;
  }
  const digit = Number(k);
  if (Number.isInteger(digit) && digit >= 1 && digit <= STALL_ORDER.length) {
    game.chooseBuild(STALL_ORDER[digit - 1]);
    game.showCursor = true;
  } else if (k.startsWith('Arrow')) moveCursor(game, k);
  else if (k === 'Enter') {
    if (game.showCursor && game.buildType) game.clickPlot(game.cursorPlot);
    else if (state.phase === 'prep') game.openGates();
    else if (game.showCursor) game.clickPlot(game.cursorPlot);
  } else if (PLAY_KEYS[k]) PLAY_KEYS[k](game);
  else return false;
  return true;
}

export function bindKeyboard(game) {
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    game.onUserGesture();
    if (handle(game, event.key)) event.preventDefault();
  });
}
