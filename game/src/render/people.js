// People: walking guests with their purchases, thought bubbles, cooks and portraits.
import { FONT, disc, fillRound, glow, oval, poly, roundRect, segments, shade } from './draw.js';

const PI = Math.PI;
const INK = '#1b1424';

/** What a guest carries away from each kind of stall. */
const ITEMS = {
  bowl(ctx, x, y) {
    disc(ctx, x, y, 4, '#f6efe0', 0, PI);
    ctx.fillStyle = '#e2483b';
    ctx.fillRect(x - 4, y - 0.5, 8, 1.2);
  },
  dumpling(ctx, x, y) {
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(x - 4, y - 2, 8, 4);
    disc(ctx, x, y - 2, 2.6, '#fff3dc', PI, 0);
  },
  cup(ctx, x, y) {
    [['#ffd5e5', -2.5, -4, 5, 7], ['#4a2a1a', -2.5, 1, 5, 2], ['#3fb8c4', 0.5, -7, 1.2, 4]].forEach(([c, dx, dy, w, h]) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + dx, y + dy, w, h);
    });
  },
  skewer(ctx, x, y) {
    segments(ctx, [[x - 1, y + 4, x + 2, y - 6]], '#d9b27a', 1);
    ctx.fillStyle = '#a3471f';
    ctx.fillRect(x - 1, y - 5, 3, 2.5);
    ctx.fillRect(x - 0.5, y - 2, 3, 2.5);
  },
  lantern(ctx, x, y) {
    glow(ctx, x, y - 3, 10, '#ffcf5a', 0.5);
    oval(ctx, x, y - 3, 3.2, 3.8, '#ff7a3a');
  },
  prize(ctx, x, y) {
    oval(ctx, x, y - 2, 4.5, 2.5, '#ff8a3a');
    poly(ctx, '#ff8a3a', [[x + 4, y - 2], [x + 7, y - 5], [x + 7, y + 1]]);
  },
};

/** Two small eyes. */
function eyes(ctx, x1, x2, y, w, h) {
  ctx.fillStyle = INK;
  ctx.fillRect(x1, y, w, h);
  ctx.fillRect(x2, y, w, h);
}

/** A smile: a short arc below the eyes. */
function smile(ctx, x, y, r, width) {
  ctx.strokeStyle = '#7a3a2a';
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0.2, PI - 0.2);
  ctx.stroke();
}

/** A guest seen from the front, three-quarter scale; walking bobs the body and swings the legs. */
export function drawGuest(ctx, guest) {
  const { look, x, y } = guest;
  const scale = look.kid ? 0.78 : 1;
  const moving = guest.path.length > 0;
  const swing = moving ? Math.sin(guest.walk * 0.35) : 0;
  const bob = moving ? Math.abs(Math.sin(guest.walk * 0.35)) * 1.5 : 0;
  oval(ctx, x, y + 1, 7 * scale, 2.5 * scale, 'rgba(0,0,0,0.3)');
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#2a2233';
  ctx.fillRect(-4 + swing * 1.5, -9, 3, 9);
  ctx.fillRect(1 - swing * 1.5, -9, 3, 9);
  fillRound(ctx, -6, -21, 12, 14, 4, look.shirt);
  ctx.fillStyle = shade(look.shirt, -0.25);
  ctx.fillRect(-6, -10, 12, 3);
  disc(ctx, 0, -26, 6, look.skin);
  disc(ctx, 0, -27.5, 6.2, look.hair, PI * 1.05, PI * 1.95);
  if (look.hat) {
    oval(ctx, 0, -31, 9, 2.6, '#d9b23a');
    ctx.fillRect(-4, -36, 8, 5);
  }
  eyes(ctx, -2.6, 1.4, -26, 1.4, 1.6);
  if (guest.carrying) ITEMS[guest.carrying]?.(ctx, 7, -12);
  ctx.restore();
}

/** Thought bubbles float above heads: green for happy, red for a lost sale. */
export function drawThought(ctx, guest) {
  const thought = guest.thought;
  if (!thought) return;
  const mood = thought.mood;
  ctx.save();
  ctx.globalAlpha = Math.min(1, thought.t * 2);
  ctx.font = `bold 11px ${FONT}`;
  const w = ctx.measureText(thought.text).width + 14;
  const x = Math.max(4, Math.min(950 - w, guest.x - w / 2));
  const y = guest.y - 58 + (1 - Math.min(1, (2.6 - thought.t) * 4)) * 6;
  const color = mood > 0 ? '#eafff0' : mood < 0 ? '#ffe3e0' : '#fff8e8';
  fillRound(ctx, x, y, w, 19, 9, color, mood > 0 ? '#3fae6a' : mood < 0 ? '#d9483b' : '#b9a06a', 1.5);
  poly(ctx, color, [[guest.x - 3, y + 19], [guest.x + 3, y + 19], [guest.x, y + 25]]);
  ctx.fillStyle = mood < 0 ? '#9a2a20' : '#1f5a35';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(thought.text, x + 7, y + 10);
  ctx.restore();
}

/** A crew member behind a counter: head, shoulders, apron, a bob while cooking. */
export function drawCook(ctx, x, y, member, time, busy, scale = 1) {
  const look = member.look;
  const bob = busy ? Math.sin(time * 10 + member.id) * 1.4 : Math.sin(time * 2 + member.id) * 0.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  fillRound(ctx, -9, -4, 18, 16, 5, '#f4eee2');
  fillRound(ctx, -6, 0, 12, 12, 3, look.apron);
  disc(ctx, 0, -11, 7, look.skin);
  disc(ctx, 0, -12.5, 7.2, look.hair, PI * 1.05, PI * 1.95);
  if (look.bun) disc(ctx, 0, -20, 3.2, look.hair);
  else {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -6, -23, 12, 6, 2);
    ctx.fill();
  }
  eyes(ctx, -3, 1.6, -11, 1.6, 1.8);
  smile(ctx, 0, -8, 2.2, 1);
  if (busy) {
    ctx.fillStyle = look.skin;
    ctx.fillRect(7, -2 + Math.sin(time * 14) * 2, 6, 3);
  }
  ctx.restore();
}

/** A portrait for panels: a crew member or guest drawn big inside a round frame. */
export function drawPortrait(ctx, x, y, r, look, ring = '#ffcf5a') {
  ctx.save();
  disc(ctx, x, y, r, '#4a3a5a');
  ctx.clip();
  oval(ctx, x, y + r * 0.95, r * 0.8, r * 0.55, look.apron ?? look.shirt ?? '#888');
  disc(ctx, x, y - r * 0.1, r * 0.5, look.skin);
  disc(ctx, x, y - r * 0.22, r * 0.52, look.hair, PI * 1.02, PI * 1.98);
  if (look.bun) disc(ctx, x, y - r * 0.78, r * 0.2, look.hair);
  eyes(ctx, x - r * 0.22, x + r * 0.12, y - r * 0.12, r * 0.1, r * 0.12);
  smile(ctx, x, y + r * 0.05, r * 0.15, Math.max(1, r * 0.06));
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, PI * 2);
  ctx.strokeStyle = ring;
  ctx.lineWidth = 2;
  ctx.stroke();
}
