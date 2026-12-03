// Plaza layout: plot rectangles, queue spots and guest routes along lanes and side aisles.
import { AISLES, PLOT, WALKWAYS } from './config.js';

export const PLOT_COUNT = PLOT.cols * PLOT.rows;

export function plotRect(index) {
  const row = Math.floor(index / PLOT.cols);
  const col = index % PLOT.cols;
  return { x: PLOT.x0 + col * (PLOT.w + PLOT.gap), y: PLOT.rowTops[row], w: PLOT.w, h: PLOT.h, row, col };
}

/** The spot in the lane where the n-th guest in line stands; the line trails off to the left. */
export function queueSpot(index, slot) {
  const rect = plotRect(index);
  const lane = WALKWAYS[rect.row];
  return { x: rect.x + rect.w / 2 + 6 - slot * 19, y: lane - 8 + (slot % 2) * 4 };
}

export function laneOf(y) {
  let best = 0;
  for (let row = 1; row < WALKWAYS.length; row += 1) {
    if (Math.abs(WALKWAYS[row] - y) < Math.abs(WALKWAYS[best] - y)) best = row;
  }
  return best;
}

/** Waypoints from a point in one lane to a point in any lane, through whichever aisle is shorter. */
export function routeTo(from, to, laneOffset = 0) {
  const fromLane = laneOf(from.y);
  const toLane = laneOf(to.y);
  if (fromLane === toLane) return [{ x: to.x, y: to.y }];
  const aisle = AISLES.reduce((best, a) => (Math.abs(from.x - a) + Math.abs(to.x - a) < Math.abs(from.x - best) + Math.abs(to.x - best) ? a : best), AISLES[0]);
  const ax = aisle + laneOffset;
  return [{ x: ax, y: WALKWAYS[fromLane] + laneOffset }, { x: ax, y: WALKWAYS[toLane] + laneOffset }, { x: to.x, y: to.y }];
}

/** Which plot (if any) a point on the plaza falls in. */
export function plotAt(x, y) {
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    const rect = plotRect(index);
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h + 14) return index;
  }
  return -1;
}
