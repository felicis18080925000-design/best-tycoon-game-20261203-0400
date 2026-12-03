// Shared drawing helpers: fonts, rounded panels, glows, icons and money formatting.

export const FONT = '"Trebuchet MS", "DejaVu Sans", "Segoe UI", sans-serif';
export const TITLE_FONT = 'Georgia, "DejaVu Serif", serif';

export const COLORS = {
  ink: '#1b1424',
  panel: '#2a1f33',
  panelLight: '#3a2b45',
  gold: '#ffcf5a',
  goldDeep: '#d99a2b',
  cream: '#fbf0d9',
  muted: '#b9a9c6',
  red: '#e2483b',
  green: '#5fd38a',
  bad: '#ff6b6b',
  teal: '#3fb8c4',
};

export function money(value) {
  const sign = value < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(value)).toLocaleString('en-US')}`;
}

export function signedMoney(value) {
  return `${value >= 0 ? '+' : '-'}$${Math.abs(Math.round(value)).toLocaleString('en-US')}`;
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, fill, stroke, lineWidth = 2) {
  roundRect(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function text(ctx, value, x, y, options = {}) {
  ctx.font = `${options.weight ?? 'bold'} ${options.size ?? 16}px ${options.font ?? FONT}`;
  ctx.textAlign = options.align ?? 'left';
  ctx.textBaseline = options.baseline ?? 'middle';
  if (options.shadow) {
    ctx.fillStyle = options.shadow;
    ctx.fillText(value, x + 1.5, y + 2);
  }
  if (options.stroke) {
    ctx.strokeStyle = options.stroke;
    ctx.lineWidth = options.strokeWidth ?? 4;
    ctx.lineJoin = 'round';
    ctx.strokeText(value, x, y);
  }
  ctx.fillStyle = options.color ?? COLORS.cream;
  ctx.fillText(value, x, y);
  return ctx.measureText(value).width;
}

/** A filled circle, or the arc from a0 to a1 when given. */
export function disc(ctx, x, y, r, fill, a0 = 0, a1 = Math.PI * 2) {
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a1);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A filled ellipse. */
export function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Trace a polyline from [x, y] points as a new path. */
export function trace(ctx, points) {
  ctx.beginPath();
  points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
}

/** A filled polygon from [x, y] points. */
export function poly(ctx, fill, points) {
  trace(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Stroke separate [x1, y1, x2, y2] segments as one path. */
export function segments(ctx, list, color, width) {
  if (color) ctx.strokeStyle = color;
  if (width) ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of list) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
}

/** Secondary text: captions, hints and labels in a normal weight, muted by default. */
export function note(ctx, value, x, y, size = 11, color = COLORS.muted, align = 'left') {
  return text(ctx, value, x, y, { size, color, align, weight: 'normal' });
}

/** A lacquered panel with a gold rim, the game's one frame style. */
export function panel(ctx, x, y, w, h, options = {}) {
  fillRound(ctx, x + 2, y + 5, w, h, options.radius ?? 12, 'rgba(0,0,0,0.35)');
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, options.top ?? '#3b2a48');
  grad.addColorStop(1, options.bottom ?? '#231a2c');
  fillRound(ctx, x, y, w, h, options.radius ?? 12, grad);
  fillRound(ctx, x + 1, y + 1, w - 2, h - 2, (options.radius ?? 12) - 1, null, options.rim ?? 'rgba(255,207,90,0.55)', 1.5);
}

const spriteCache = new Map();

/** Paint once offscreen and reuse: glows and lanterns are drawn hundreds of times a frame. */
export function sprite(key, size, paint, height = size) {
  let canvas = spriteCache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = height;
    paint(canvas.getContext('2d'), size);
    spriteCache.set(key, canvas);
  }
  return canvas;
}

export function glow(ctx, x, y, radius, color, alpha = 1) {
  const image = sprite(`glow:${color}`, 128, (g, size) => {
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  });
  const previousAlpha = ctx.globalAlpha;
  const previousOp = ctx.globalCompositeOperation;
  ctx.globalAlpha = previousAlpha * alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = previousAlpha;
  ctx.globalCompositeOperation = previousOp;
}

export function coinIcon(ctx, x, y, r = 9) {
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.6, '#ffcf3a');
  grad.addColorStop(1, '#c98a12');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#8a5a08';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#9a6508';
  ctx.fillRect(x - r * 0.28, y - r * 0.28, r * 0.56, r * 0.56);
  ctx.fillStyle = '#ffe58a';
  ctx.fillRect(x - r * 0.14, y - r * 0.14, r * 0.28, r * 0.28);
}

export function starIcon(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Stars out of five with a partial last star. */
export function starRow(ctx, x, y, value, r = 8) {
  for (let i = 0; i < 5; i += 1) {
    const cx = x + i * (r * 2.2);
    starIcon(ctx, cx, y, r, 'rgba(255,255,255,0.18)');
    const part = Math.max(0, Math.min(1, value - i));
    if (part > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - r, y - r, r * 2 * part, r * 2);
      ctx.clip();
      starIcon(ctx, cx, y, r, COLORS.gold);
      ctx.restore();
    }
  }
}

export function moonIcon(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe9a8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.45, y - r * 0.3, r * 0.85, 0, Math.PI * 2);
  ctx.fillStyle = '#2a1f33';
  ctx.fill();
}

export function crateIcon(ctx, x, y, s) {
  fillRound(ctx, x - s, y - s * 0.8, s * 2, s * 1.6, 2, '#c58b4a', '#6b4320', 1.5);
  ctx.strokeStyle = '#6b4320';
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x + s, y);
  ctx.moveTo(x - s * 0.2, y - s * 0.8);
  ctx.lineTo(x - s * 0.2, y + s * 0.8);
  ctx.stroke();
}

export function personIcon(ctx, x, y, s, color = COLORS.cream) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.45, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.55, s * 0.7, s * 0.55, 0, Math.PI, 0);
  ctx.fill();
}

/** A paper lantern: body, ribs, cap and a warm glow. */
export function lantern(ctx, x, y, r, color, lit = 1) {
  if (lit > 0) glow(ctx, x, y, r * 4, color, 0.35 * lit);
  if (r <= 12) {
    const image = sprite(`lantern:${color}`, 64, (g, size) => paintLantern(g, size / 2, size / 2, 24, color));
    ctx.drawImage(image, x - r * (32 / 24), y - r * (32 / 24), r * (64 / 24), r * (64 / 24));
    return;
  }
  paintLantern(ctx, x, y, r, color);
}

function paintLantern(ctx, x, y, r, color) {
  ctx.fillStyle = '#2b1a12';
  ctx.fillRect(x - r * 0.45, y - r * 1.05, r * 0.9, r * 0.25);
  ctx.fillRect(x - r * 0.45, y + r * 0.8, r * 0.9, r * 0.25);
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.2, 1, x, y, r * 1.1);
  grad.addColorStop(0, '#fff1c0');
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, shade(color, -0.35));
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.85, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,20,10,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.4, r * 0.9, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Lighten (amount > 0) or darken a #rrggbb colour. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
