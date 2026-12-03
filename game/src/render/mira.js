// Mira Song, the protagonist who reopens her grandmother's lane: a bust for the title and advisor.
import { FONT, disc, fillRound, glow, oval, poly, segments } from './draw.js';

export function drawMira(ctx, x, y, s, time = 0, mood = 'happy') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const breathe = Math.sin(time * 2) * 0.8;
  // Jacket.
  ctx.fillStyle = '#c8302a';
  ctx.beginPath();
  ctx.moveTo(-46, 70);
  ctx.quadraticCurveTo(-44, 22 + breathe, -16, 14);
  ctx.lineTo(16, 14);
  ctx.quadraticCurveTo(44, 22 + breathe, 46, 70);
  ctx.fill();
  ctx.fillStyle = '#ffcf5a';
  ctx.fillRect(-2, 18, 4, 52);
  for (let i = 0; i < 3; i += 1) fillRound(ctx, -8, 26 + i * 13, 16, 4, 2, '#ffcf5a');
  poly(ctx, '#9a1f1f', [[-16, 14], [0, 24], [16, 14], [10, 10], [-10, 10]]);
  // Neck and face.
  ctx.fillStyle = '#e8b892';
  ctx.fillRect(-7, 2, 14, 12);
  oval(ctx, 0, -16, 22, 25, '#e8b892');
  // Hair: a dark bob with a high bun and a gold pin.
  ctx.fillStyle = '#1e1418';
  ctx.beginPath();
  ctx.ellipse(0, -26, 25, 18, 0, Math.PI, 0);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(25 * side, -26);
    ctx.quadraticCurveTo(28 * side, -4, 20 * side, 4);
    ctx.lineTo(17 * side, -20);
    ctx.fill();
  }
  disc(ctx, 0, -46, 11, '#1e1418');
  segments(ctx, [[-16, -52, 16, -40]], '#ffcf5a', 2.5);
  disc(ctx, 16, -40, 3.5, '#ff5a3a');
  // Fringe.
  ctx.fillStyle = '#1e1418';
  ctx.beginPath();
  ctx.moveTo(-20, -30);
  ctx.quadraticCurveTo(-4, -20, 6, -34);
  ctx.quadraticCurveTo(12, -22, 21, -28);
  ctx.lineTo(18, -38);
  ctx.lineTo(-18, -38);
  ctx.fill();
  // Round glasses and eyes.
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-9, -14, 6.5, 0, Math.PI * 2);
  ctx.moveTo(15.5, -14);
  ctx.arc(9, -14, 6.5, 0, Math.PI * 2);
  ctx.moveTo(-2.5, -15);
  ctx.lineTo(2.5, -15);
  ctx.stroke();
  ctx.fillStyle = '#1e1418';
  const blink = Math.sin(time * 1.3) > 0.97 ? 0.3 : 1;
  ctx.beginPath();
  ctx.ellipse(-9, -14, 2.2, 2.6 * blink, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -14, 2.2, 2.6 * blink, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,120,120,0.35)';
  ctx.beginPath();
  ctx.ellipse(-14, -4, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(14, -4, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a3020';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (mood === 'worried') {
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(0, -3, 6, 0);
  } else {
    ctx.arc(0, -3, 6, 0.25, Math.PI - 0.25);
  }
  ctx.stroke();
  ctx.restore();
}

/** Mira in a round frame with a speech bubble: the advisor corner on the plaza. */
export function drawAdvisor(ctx, x, y, message, time, mood) {
  glow(ctx, x + 34, y + 34, 60, 'rgba(255,180,90,0.5)', 0.4);
  ctx.save();
  disc(ctx, x + 34, y + 34, 34, '#3a2848');
  ctx.clip();
  drawMira(ctx, x + 34, y + 44, 0.62, time, mood);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x + 34, y + 34, 34, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffcf5a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = `bold 13px ${FONT}`;
  const lines = wrap(ctx, message, 330);
  const bw = Math.max(...lines.map((line) => ctx.measureText(line).width)) + 24;
  const bh = lines.length * 17 + 28;
  const bx = x + 76;
  const by = y + 34 - bh / 2;
  fillRound(ctx, bx, by, bw, bh, 10, 'rgba(251,240,217,0.96)', '#c8302a', 2);
  poly(ctx, 'rgba(251,240,217,0.96)', [[bx, y + 28], [bx - 9, y + 34], [bx, y + 40]]);
  ctx.fillStyle = '#c8302a';
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MIRA', bx + 12, by + 11);
  ctx.fillStyle = '#2a1a14';
  ctx.font = `bold 13px ${FONT}`;
  lines.forEach((line, i) => ctx.fillText(line, bx + 12, by + 27 + i * 17));
}

export function wrap(ctx, message, width) {
  const words = message.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
