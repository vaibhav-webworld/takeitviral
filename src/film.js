// The in-page edit suite: draws 9:16 kinetic video on a canvas, one shot at a time.
import { INK, LILAC, WHITE, YELLOW, cursor, potato, stare, thumb } from './stars.js';

export const W = 720;
export const H = 1280;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - (1 - clamp(t)) ** 3;
const logo = document.querySelector('.logo img');

export const ready = Promise.all([
  document.fonts.load('100px Bowlby'),
  document.fonts.load('700 40px Schibsted'),
  logo.decode().catch(() => {}),
]);

/* ---------- type: every line is blown up to fill the width ---------- */
function set(g, size) {
  g.font = `${size}px Bowlby, "Arial Black", sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${-size * 0.025}px`;
}

export function type(g, lines, { t = 9, top, bottom, mid, max = 640, cap = 330, color = INK, gap = 20, rot = 0, lag = 0.09 }) {
  const rows = lines.filter(Boolean).map((l) => (typeof l === 'string' ? { s: l } : l)).map((l) => {
    set(g, 100);
    const size = Math.min(l.cap ?? cap, (100 * max) / g.measureText(l.s).width);
    set(g, size);
    const m = g.measureText(l.s);
    return { ...l, size, up: m.actualBoundingBoxAscent, down: Math.max(0, m.actualBoundingBoxDescent) };
  });
  const tall = rows.reduce((a, r) => a + r.up + r.down * 0.8, 0) + gap * (rows.length - 1);
  let y = top ?? (bottom !== undefined ? bottom - tall : (mid ?? H / 2) - tall / 2);
  g.save();
  g.textAlign = 'center';
  if (rot) { g.translate(W / 2, y + tall / 2); g.rotate(rot); g.translate(-W / 2, -y - tall / 2); }
  rows.forEach((r, i) => {
    const p = clamp((t - i * lag) / 0.13);
    y += r.up;
    if (p > 0) {
      const s = 1.4 - 0.4 * ease(p);
      g.save();
      g.globalAlpha = clamp(p * 3);
      g.translate(W / 2, y - r.up / 2);
      g.scale(s, s);
      set(g, r.size);
      g.fillStyle = r.c ?? color;
      g.fillText(r.s, 0, r.up / 2);
      g.restore();
    }
    y += r.down * 0.8 + gap;
  });
  g.restore();
}

export function small(g, s, y, color = INK, size = 40) {
  g.save();
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.font = `700 ${size}px Schibsted, Arial, sans-serif`;
  g.textAlign = 'center';
  g.fillStyle = color;
  g.fillText(s, W / 2, y, W - 60);
  g.restore();
}

/* ---------- cutting shots together ---------- */
export const length = (shots) => shots.reduce((a, s) => a + s.d, 0);

export function draw(g, shots, time) {
  let t = time;
  let i = 0;
  while (i < shots.length - 1 && t >= shots[i].d) t -= shots[i++].d;
  const s = shots[i];
  g.setTransform(g.canvas.width / W, 0, 0, g.canvas.height / H, 0, 0);
  g.fillStyle = s.bg;
  g.fillRect(0, 0, W, H);
  const punch = 1 + 0.07 * (1 - ease(t / (s.land ?? 0.2))); // every cut lands with a little push
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(punch, punch);
  g.translate(-W / 2, -H / 2);
  s.draw(g, t, t / s.d);
  g.restore();
  return s;
}

const crowd = (g, t, size, one) => {
  const cols = Math.ceil(W / size) + 1;
  const row = size * 0.86;
  for (let r = 0; r < H / row + 1; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * size + (r % 2 ? 0 : size / 2) - size / 4;
      one(x, r * row + size * 0.2, r, c, t);
    }
  }
};

/* ---------- the most boring video in the world, and what we'd do to it ---------- */
export function raw(g, time) {
  g.setTransform(g.canvas.width / W, 0, 0, g.canvas.height / H, 0, 0);
  g.fillStyle = '#b9b7b1';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#a19d94';
  g.fillRect(0, 960, W, 320);
  // a clock, in case you wondered how long this is
  g.fillStyle = '#cfcdc7';
  g.strokeStyle = '#8b887f';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(170, 330, 74, 0, 7);
  g.fill();
  g.stroke();
  const hand = (turn, len, wide) => { g.lineWidth = wide; g.beginPath(); g.moveTo(170, 330); g.lineTo(170 + Math.sin(turn * 6.2832) * len, 330 - Math.cos(turn * 6.2832) * len); g.stroke(); };
  hand(0.3, 34, 8);
  hand(0.62, 52, 6);
  hand(Math.floor(time) / 60, 58, 3);
  g.fillStyle = 'rgba(0,0,0,.16)';
  g.beginPath();
  g.ellipse(452, 1010, 150, 20, 0, 0, 7);
  g.fill();
  potato(g, { x: 446, y: 922, w: 292, open: 0, rot: 0.06 });
  const line = ['so um', 'this is a potato', 'its like', 'a vegetable', 'anyway'][Math.floor(time / 1.6) % 5];
  g.font = '34px Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(0,0,0,.6)';
  const w = g.measureText(line).width + 28;
  g.fillRect(W / 2 - w / 2, 1130, w, 54);
  g.fillStyle = WHITE;
  g.fillText(line, W / 2, 1168);
}

export const EDIT = [
  { d: 0.5, bg: YELLOW, wall: YELLOW, draw(g, t) {
    potato(g, { x: 360, y: 820, w: 640 + t * 120, open: 0, rot: -0.14 + t * 0.2 });
    type(g, ['Nobody'], { t, top: 230, cap: 420 });
  } },
  { d: 0.5, bg: LILAC, wall: YELLOW, draw(g, t) {
    potato(g, { x: 330, y: 700, w: 1700 + t * 300, open: 0, rot: 0.5 + t * 0.25 });
    type(g, ['asked for'], { t, mid: 640, max: 670 });
  } },
  { d: 0.5, bg: WHITE, wall: LILAC, draw(g, t) {
    const k = ease(t / 0.3);
    potato(g, { x: 360 - 90 * k, y: 780 + 110 * k, w: 620, tint: YELLOW, rot: -0.1 });
    potato(g, { x: 360 + 90 * k, y: 780 - 110 * k, w: 620, tint: LILAC, rot: -0.1 });
    potato(g, { x: 360, y: 780, w: 620, open: 0, rot: -0.1 });
    type(g, ['a potato.'], { t, top: 240 });
  } },
  { d: 0.5, bg: INK, wall: LILAC, draw(g, t) {
    // potatoes have eyes, this is where it uses them
    g.fillStyle = YELLOW;
    g.beginPath();
    g.moveTo(260, -20);
    g.lineTo(460, -20);
    g.lineTo(820, 1000);
    g.lineTo(-100, 1000);
    g.fill();
    g.beginPath();
    g.ellipse(360, 1000, 460, 90, 0, 0, 7);
    g.fill();
    potato(g, { x: 360, y: 830, w: 600, open: 1.12 * ease((t - 0.14) / 0.14) });
  } },
  { d: 0.5, bg: YELLOW, wall: YELLOW, draw(g, t) {
    crowd(g, t, 240, (x, y, r, c) => potato(g, { x: x + 30, y: y + 40, w: 208, look: [Math.cos(t * 14 + r + c), Math.sin(t * 14 + r + c)], rot: Math.sin(t * 12 + c) * 0.16 }));
  } },
  { d: 0.5, bg: LILAC, wall: YELLOW, draw(g, t) {
    potato(g, { x: 360, y: 860, w: 780 + t * 160, rot: 0.1 - t * 0.2, look: [0, -0.7] });
    type(g, ['But you’re'], { t, top: 230, rot: -0.05 });
  } },
  { d: 1, bg: YELLOW, wall: LILAC, draw(g, t) {
    type(g, ['still', 'watching.'], { t, top: 200, cap: 400, lag: 0.12 });
    potato(g, { x: 360, y: 1560 - 520 * ease((t - 0.3) / 0.22), w: 740, look: [0, -0.5], lid: t > 0.72 && t < 0.86 ? 1 : 0 });
  } },
];

/* ---------- a reel about whoever is reading the page ---------- */
// Slower than the potato on purpose: this one has things to read. Every cut still lands on a beat
export const BEAT = 0.6;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function starring({ name, hour, minute, lasted, metres, touch, stops, asks, held, total, trail, backs }) {
  const star = touch ? thumb : cursor;
  const size = touch ? 1 : 0.86;
  const at = `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
  const aside = hour < 5 ? 'Go to bed.' : hour < 9 ? 'Before coffee, probably.' : hour < 18 ? 'On company time, maybe.' : 'Good choice.';
  const far = metres < 1 ? `${Math.max(1, Math.round(metres * 100))} cm` : `${metres < 10 ? metres.toFixed(1) : Math.round(metres)} m`;
  const best = stops.reduce((a, s) => (s.sec > a.sec ? s : a), stops[0]);
  const most = Math.max(best.sec, 1);
  const SLOW = 0.6; // lines land this much slower than in the potato edit
  const shots = [
    { d: 3 * BEAT, bg: YELLOW, draw(g, t) {
      type(g, [name || 'You'], { t: t * SLOW, top: 170, cap: 380 });
      star(g, { x: 360, y: 1330 - 420 * ease(t / 0.5), w: 470 * size, fill: LILAC, look: [0, -0.8], rot: Math.sin(t * 5) * 0.05 });
    } },
    { d: 6 * BEAT, bg: LILAC, draw(g, t) {
      type(g, ['opened', 'our site', { s: `at ${at}` }], { t: t * SLOW, mid: 560, lag: 0.25 });
      if (t > 3 * BEAT) small(g, aside, 960, INK, 52);
    } },
    { d: 4 * BEAT, bg: YELLOW, draw(g, t) {
      type(g, ['We said', 'don’t.'], { t: t * SLOW, lag: 0.3, top: 150 });
      star(g, { x: 360, y: 1010, w: 480 * size, fill: WHITE, look: [t < 2 * BEAT ? -1 : 1, -0.1], lid: 0.28 }); // very guilty
    } },
  ];
  if (lasted) shots.push({ d: 5 * BEAT, bg: INK, draw(g, t) {
    const n = lasted * ease(t / 1.2);
    type(g, [{ s: `${name ? 'They' : 'You'} ${lasted < 5 ? 'lasted' : 'held out'}`, cap: 120 }, { s: lasted < 60 ? n.toFixed(1) : clock(n), c: YELLOW, cap: 420 }, { s: lasted < 60 ? 'seconds.' : 'minutes.', cap: 170 }], { t: t * SLOW + 0.2, color: WHITE, gap: 46 });
  } });
  shots.push({ d: 5 * BEAT, bg: WHITE, draw(g, t) {
    // a tape measure whipping past
    const run = ease(t / 2) * 4600;
    g.fillStyle = YELLOW;
    g.fillRect(0, 0, 190, H);
    g.fillStyle = INK;
    for (let i = 0; i < 40; i++) {
      const y = H - (((i * 64 - run) % 2560) + 2560) % 2560 + 640;
      g.fillRect(0, y, i % 5 ? 70 : 130, i % 5 ? 6 : 12);
    }
    g.save();
    g.translate(90, 0);
    type(g, [{ s: touch ? 'Thumb ran' : 'Scrolled', cap: 110 }, { s: far, cap: 330 }], { t: t * SLOW, max: 450, gap: 40 });
    g.restore();
  } });
  if (trail.length > 12) shots.push({ d: 7 * BEAT, bg: INK, draw(g, t) {
    // the actual way they went, top of the page to the bottom
    const upto = Math.max(2, Math.floor(trail.length * ease(t / 3)));
    const at = ([x, y]) => [60 + x * 600, 340 + y * 650];
    g.lineWidth = 9;
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = YELLOW;
    g.beginPath();
    g.moveTo(...at(trail[0]));
    for (let i = 1; i < upto; i++) {
      const [a, b] = [at(trail[i - 1]), at(trail[i])];
      g.quadraticCurveTo(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    g.stroke();
    const [x, y] = at(trail[upto - 1]);
    star(g, { x: x + (touch ? 0 : 40), y: y + (touch ? 70 : 60), w: 118, fill: touch ? LILAC : WHITE, look: [0, 1] });
    type(g, backs ? [{ s: 'Went back up', cap: 100 }, { s: backs === 1 ? 'once.' : `${backs} times.`, cap: 140 }] : [{ s: 'Never once', cap: 100 }, { s: 'looked back.', cap: 140 }], { t: t * SLOW, top: 70, color: WHITE });
    small(g, touch ? 'Where the thumb went, for real' : 'Where the cursor went, for real', 1206, WHITE, 32);
  } });
  shots.push({ d: 7 * BEAT, bg: YELLOW, draw(g, t) {
    type(g, [{ s: 'Got stuck on', cap: 96 }, { s: best.name, cap: 190 }], { t: t * SLOW, top: 120, gap: 34 });
    stops.forEach((s, i) => {
      const y = 480 + i * (670 / stops.length);
      const h = 670 / stops.length - 12;
      g.fillStyle = s === best ? INK : 'rgba(13,11,14,.28)';
      g.fillRect(40, y, 14 + 626 * (s.sec / most) * ease((t - 0.6 - i * 0.08) / 0.7), h);
    });
    small(g, 'Every second of the visit, section by section', 1212, INK, 30);
  } });
  if (asks > 1) shots.push({ d: 6 * BEAT, bg: LILAC, draw(g, t) {
    type(g, [{ s: 'Asked for viral', cap: 100 }, `${asks} times.`, { s: 'Still no.', cap: 210 }], { t: t * SLOW, top: 130, lag: 0.42 });
    star(g, { x: 360, y: 1060, w: 400 * size, fill: YELLOW, look: [0, -0.9], lid: 0.2, rot: Math.sin(t * 7) * 0.05 });
  } });
  else if (held > 1.5) shots.push({ d: 6 * BEAT, bg: LILAC, draw(g, t) {
    type(g, [{ s: 'Watched a potato', cap: 100 }, `${Math.round(held)} sec.`], { t: t * SLOW, top: 150, lag: 0.42 });
    potato(g, { x: 360, y: 880, w: 580, rot: Math.sin(t * 12) * 0.04, look: [0, -0.4] });
  } });
  const hush = length(shots);
  shots.push({ d: 5 * BEAT, bg: INK, draw(g, t) {
    stare(g, { x: 360, y: 420, w: 680 + t * 12, open: ease(t / 0.4) * (t > 1.8 && t < 1.94 ? 0.05 : 1) });
    type(g, [{ s: 'and stayed', cap: 100 }, { s: clock(total), cap: 330, c: YELLOW }], { t: (t - 0.4) * SLOW, top: 740, color: WHITE, gap: 40 });
  } });
  shots.push({ d: 7 * BEAT, bg: YELLOW, draw(g, t) {
    if (t < 3 * BEAT) type(g, ['Now', 'picture', 'your'], { t: t * SLOW, lag: 0.24 });
    else {
      crowd(g, t, 180, (x, y, r, c) => star(g, { x: x + 40, y: y + 60, w: 118, fill: (r + c) % 3 ? ((r + c) % 3 === 1 ? LILAC : WHITE) : YELLOW, look: [Math.sin(t * 3 + r), -0.4], lid: Math.sin(t * 5 + r * 2 + c * 5) > 0.95 ? 1 : 0, rot: Math.sin(t * 6 + c + r) * 0.08 }));
      g.fillStyle = INK;
      g.fillRect(0, 500, W, 260);
      type(g, ['customers.'], { t: (t - 3 * BEAT) * SLOW, mid: 630, color: WHITE });
    }
  } });
  const end = 5 * BEAT;
  shots.push({ d: end, bg: INK, draw(g, t) {
    const s = 520 * (1.25 - 0.25 * ease(t / 0.4));
    g.drawImage(logo, W / 2 - s / 2, 330 - s * 0.247, s, s * 0.495);
    small(g, 'takeitviral.com', 600, WHITE, 64);
    star(g, { x: 360, y: 1400 - 370 * ease((t - 0.5) / 0.5), w: 400 * size, fill: YELLOW, look: [0, -0.8], lid: t > 2 && t < 2.15 ? 1 : 0 });
  } });
  for (const s of shots) s.land = 0.4;
  return { shots, hush: [hush, hush + 5 * BEAT], end };
}
