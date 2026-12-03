// Immediate-mode UI: renderers register click regions each frame; a click hits the top-most one.
import { COLORS, FONT, fillRound, text } from './render/draw.js';

export function createUI() {
  return { regions: [], mouse: { x: -1, y: -1 }, pressed: null, cursor: 'default' };
}

export function beginFrame(ui) {
  ui.regions = [];
  ui.cursor = 'default';
}

export function isHover(ui, x, y, w, h) {
  return ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
}

export function region(ui, x, y, w, h, onClick, cursor = 'pointer') {
  ui.regions.push({ x, y, w, h, onClick });
  if (isHover(ui, x, y, w, h)) ui.cursor = cursor;
}

/** A clickable button. Styles: primary (gold), danger (red), ghost (outline) or default. */
export function button(ctx, ui, x, y, w, h, label, onClick, options = {}) {
  const hover = !options.disabled && isHover(ui, x, y, w, h);
  const style = options.style ?? 'default';
  const fills = {
    primary: hover ? '#ffe08a' : COLORS.gold,
    danger: hover ? '#ff7a6a' : '#d9483b',
    ghost: hover ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.05)',
    default: hover ? '#5a4470' : '#47365a',
    active: '#7a5aa0',
  };
  const fill = options.disabled ? 'rgba(80,70,90,0.6)' : fills[style];
  ctx.save();
  if (hover && !options.disabled) {
    ctx.shadowColor = 'rgba(255,207,90,0.5)';
    ctx.shadowBlur = 10;
  }
  fillRound(ctx, x, y + (hover ? -1 : 0), w, h, options.radius ?? 8, fill, style === 'primary' ? '#8a5a08' : 'rgba(255,207,90,0.45)', 1.5);
  ctx.restore();
  const color = options.disabled ? 'rgba(255,255,255,0.4)' : style === 'primary' ? '#3a1a08' : COLORS.cream;
  text(ctx, label, x + w / 2, y + h / 2 + (hover ? -1 : 0), { size: options.size ?? 14, align: 'center', color, font: FONT });
  if (options.hotkey) {
    const tw = 14 + options.hotkey.length * 6;
    fillRound(ctx, x + w - tw - 3, y + 3, tw, 13, 4, 'rgba(0,0,0,0.35)');
    text(ctx, options.hotkey, x + w - tw / 2 - 3, y + 10, { size: 9, align: 'center', color: 'rgba(255,255,255,0.75)' });
  }
  if (!options.disabled) region(ui, x, y, w, h, onClick);
  else region(ui, x, y, w, h, options.onDisabled ?? (() => {}), 'not-allowed');
}

/** Send a click to the top-most region under the point. Returns true when something took it. */
export function dispatchClick(ui, x, y) {
  for (let i = ui.regions.length - 1; i >= 0; i -= 1) {
    const r = ui.regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      r.onClick(x, y);
      return true;
    }
  }
  return false;
}
