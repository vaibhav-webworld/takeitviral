// The cast. Everything here is drawn by hand on a canvas: a potato, a thumb, a cursor and a pair of eyes.
export const YELLOW = '#ffd60a';
export const INK = '#0d0b0e';
export const LILAC = '#c8b0ff';
export const WHITE = '#fff';

const spot = (g, x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };

function eye(g, x, y, r, look, lid, skin, line) {
  const round = () => { g.beginPath(); g.arc(x, y, r, 0, 7); };
  g.save();
  round();
  g.fillStyle = WHITE;
  g.fill();
  g.clip();
  const ix = x + look[0] * r * 0.4;
  const iy = y + look[1] * r * 0.4;
  spot(g, ix, iy, r * 0.54, r * 0.54, INK);
  spot(g, ix + r * 0.18, iy - r * 0.2, r * 0.15, r * 0.15, WHITE);
  if (lid > 0) {
    const edge = y - r + r * 2 * lid;
    g.fillStyle = skin;
    g.fillRect(x - r, y - r, r * 2, edge - y + r);
    g.fillStyle = INK;
    g.fillRect(x - r, edge - line * 0.5, r * 2, line);
  }
  g.restore();
  round();
  g.lineWidth = line;
  g.strokeStyle = INK;
  g.stroke();
}

const place = (g, { x, y, w, rot = 0 }, unit) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(w / unit, w / unit); g.lineJoin = g.lineCap = 'round'; };

/* ---------- a potato ---------- */
const SPUD = new Path2D('M-196 26C-214 -62-128 -136-34 -130C38 -126 84 -158 150 -108C222 -54 224 70 150 118C84 160 14 126-58 142C-136 158-184 104-196 26Z');
const DIMPLES = [[-120, -40, 0.3], [-28, 78, -0.2], [96, 66, 0.5], [146, -44, -0.5], [-138, 62, 0.1], [30, -92, 0.2]];

// open: 0 is just a vegetable, 1 is a vegetable that has noticed you
export function potato(g, o) {
  const { look = [0, 0], open = 1, lid = 0, tint } = o;
  place(g, o, 420);
  if (tint) { g.fillStyle = tint; g.fill(SPUD); g.restore(); return; }
  g.save();
  g.clip(SPUD);
  g.fillStyle = '#d89c56';
  g.fillRect(-230, -170, 460, 340);
  spot(g, 40, 180, 270, 130, '#b97b3a', -0.08);
  spot(g, -86, -84, 74, 24, '#efc58a', -0.42);
  spot(g, 8, -106, 17, 9, '#efc58a', -0.2);
  for (const [x, y, r] of DIMPLES) { spot(g, x, y, 13, 7, '#7d4a1f', r); spot(g, x + 2, y + 6, 12, 5, '#efc58a', r); }
  g.restore();
  g.lineWidth = 13;
  g.strokeStyle = INK;
  g.stroke(SPUD);
  if (open > 0) {
    for (const [x, y, r] of [[-46, -22, 46], [56, -28, 52]]) {
      g.save();
      g.translate(x, y);
      g.scale(1, Math.min(1.12, open));
      eye(g, 0, 0, r, look, lid, '#c98b47', 11);
      g.restore();
    }
  }
  g.restore();
}

/* ---------- whoever is reading: a thumb on a phone, a cursor on a laptop ---------- */
const THUMB = new Path2D('M-112 330C-116 210-128 150-122 52C-126 -10-134 -36-130 -92C-124 -210-62 -262 4 -262C76 -262 132 -206 134 -96C136 -36 124 -6 122 54C120 150 136 214 142 330Z');

const NAIL = new Path2D('M-66 -134C-74 -196-50 -234 3 -235C58 -235 82 -196 72 -136C50 -120-42 -118-66 -134Z');

export function thumb(g, o) {
  const { look = [0, 0], lid = 0, fill = LILAC } = o;
  place(g, o, 270);
  g.fillStyle = fill;
  g.fill(THUMB);
  g.lineWidth = 13;
  g.strokeStyle = INK;
  g.stroke(THUMB);
  g.fillStyle = fill === WHITE ? LILAC : '#fff3f0';
  g.fill(NAIL);
  g.lineWidth = 9;
  g.stroke(NAIL);
  g.lineWidth = 9;
  for (const [y, k] of [[78, 70], [101, 46]]) { g.beginPath(); g.moveTo(-k, y); g.quadraticCurveTo(4, y + 18, k, y - 4); g.stroke(); }
  eye(g, -50, -44, 44, look, lid, fill, 11);
  eye(g, 52, -48, 48, look, lid, fill, 11);
  g.restore();
}

const ARROW = new Path2D('M0 0V168L38 133L63 192L96 178L71 121L124 118Z');

export function cursor(g, o) {
  const { look = [0, 0], lid = 0, fill = WHITE } = o;
  place(g, o, 130);
  g.translate(-52, -96);
  g.lineWidth = 15;
  g.strokeStyle = INK;
  g.stroke(ARROW);
  g.fillStyle = fill;
  g.fill(ARROW);
  eye(g, 24, 82, 19, look, lid, fill, 5.5);
  eye(g, 64, 92, 21, look, lid, fill, 5.5);
  g.restore();
}

/* ---------- two very large eyes ---------- */
export function stare(g, { x, y, w, look = [0, 0], open = 1, iris = YELLOW }) {
  const a = w * 0.23;
  for (const side of [-1, 1]) {
    const cx = x + side * w * 0.255;
    const b = a * 0.72 * open;
    const almond = () => { g.beginPath(); g.moveTo(cx - a, y); g.quadraticCurveTo(cx, y - b * 2, cx + a, y); g.quadraticCurveTo(cx, y + b * 1.7, cx - a, y); g.closePath(); };
    g.save();
    almond();
    g.fillStyle = WHITE;
    g.fill();
    g.clip();
    const ix = cx + look[0] * a * 0.36;
    const iy = y + look[1] * a * 0.16;
    spot(g, ix, iy, a * 0.46, a * 0.46, INK);
    spot(g, ix, iy, a * 0.38, a * 0.38, iris);
    spot(g, ix, iy, a * 0.21, a * 0.21, INK);
    spot(g, ix + a * 0.14, iy - a * 0.15, a * 0.08, a * 0.08, WHITE);
    g.restore();
  }
}
