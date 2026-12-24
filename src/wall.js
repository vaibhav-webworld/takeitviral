// 150M+ views, drawn as eyes. They open in a wave, blink when they like and follow whoever is there.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const IRIS = ['#ffd60a', '#ffd60a', '#c8b0ff', '#c8b0ff', '#8a5a3c', '#0d0b0e'];

export function wall(section, canvas, keepClear, still) {
  const g = canvas.getContext('2d');
  let eyes = [];
  let w = 0;
  let h = 0;
  let size = 0;
  let live = false;
  let mark = null; // what they're looking at, in page coordinates
  let ripple = null;

  function lay() {
    const box = section.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = box.width;
    h = box.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    size = w / Math.round(clamp(w / 96, 5.6, 19));
    const row = size * 0.6;
    const clear = keepClear.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      const tight = el.getBoundingClientRect(); // the line box hugs the letters, the text range has the font's slack in it
      return [r.left - box.left, tight.top - box.top - 6, r.right - box.left, tight.bottom - box.top + 6];
    });
    eyes = [];
    for (let y = row * 0.55, r = 0; y < h + row; y += row, r++) {
      for (let x = r % 2 ? 0 : size / 2; x < w + size; x += size) {
        const hit = clear.some(([l, t, rr, b]) => x + size * 0.42 > l && x - size * 0.42 < rr && y + row * 0.4 > t && y - row * 0.4 < b);
        if (hit) continue;
        const n = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        eyes.push({ x, y, n, far: Math.hypot(x - w / 2, y - h / 2), open: 0, blink: n * 5000, c: IRIS[Math.floor(n * IRIS.length)] });
      }
    }
  }

  // an almond, or just the lash line when it's shut
  function outline(e, a, b) {
    g.beginPath();
    g.moveTo(e.x - a, e.y);
    if (!b) return g.quadraticCurveTo(e.x, e.y + a * 0.34, e.x + a, e.y);
    g.quadraticCurveTo(e.x, e.y - b * 2, e.x + a, e.y);
    g.quadraticCurveTo(e.x, e.y + b * 1.7, e.x - a, e.y);
    g.closePath();
  }

  function paint(now) {
    const box = section.getBoundingClientRect();
    const seen = clamp((innerHeight * 0.78 - box.top) / (innerHeight * 0.75));
    const reach = seen * Math.hypot(w, h) * 0.72;
    const mx = mark ? mark[0] - box.left : w / 2;
    const my = mark ? mark[1] - box.top : innerHeight / 2 - box.top;
    const a = size * 0.42;
    for (const e of eyes) {
      if (e.y + box.top < -size || e.y + box.top > innerHeight + size) continue;
      let want = e.far < reach ? 1 : 0;
      if (!still) {
        if (now > e.blink + 150) e.blink = now + 1500 + e.n * 6000;
        else if (now > e.blink) want = 0;
      }
      const dx = mx - e.x;
      const dy = my - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (ripple && Math.abs(d0(e) - (now - ripple.t) * 1.1) < 90) want = 0;
      if (want && mark && d < size * 1.6) want = 1.35; // startled when you get close
      e.open += (want - e.open) * (still ? 1 : 0.24);
      if (Math.abs(want - e.open) < 0.004) e.open = want;
      const b = a * 0.62 * e.open;
      const pull = Math.min(1, d / (size * 1.4));
      const ix = e.x + (dx / d) * pull * a * 0.42;
      const iy = e.y + (dy / d) * pull * a * 0.2;
      // most eyes look the same as a frame ago, leave those alone
      const look = `${Math.round(b * 2)},${b < 1.6 ? '' : `${Math.round(ix * 2)},${Math.round(iy * 2)}`}`;
      if (look === e.drawn) continue;
      e.drawn = look;
      if (e.was !== undefined) {
        // rub out this eye's last shape and nothing else, its neighbours are close
        g.globalCompositeOperation = 'destination-out';
        g.lineWidth = e.was ? 3 : 6;
        outline(e, a, e.was);
        if (e.was) g.fill();
        g.stroke();
        g.globalCompositeOperation = 'source-over';
      }
      e.was = b < 1.6 ? 0 : b;
      outline(e, a, e.was);
      if (!e.was) {
        g.strokeStyle = '#4a4350';
        g.lineWidth = 3;
        g.stroke();
        continue;
      }
      g.save();
      g.fillStyle = '#fff';
      g.fill();
      g.clip();
      const r = a * 0.42;
      for (const [k, c] of [[1, '#0d0b0e'], [0.82, e.c], [0.46, '#0d0b0e']]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(ix, iy, r * k, 0, 7);
        g.fill();
      }
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(ix + r * 0.3, iy - r * 0.32, r * 0.17, 0, 7);
      g.fill();
      g.restore();
    }
    if (ripple && now - ripple.t > 2200) ripple = null;
  }
  const d0 = (e) => Math.hypot(e.x - ripple.x, e.y - ripple.y);

  function tick(now) {
    if (!live) return;
    paint(now);
    requestAnimationFrame(tick);
  }

  const point = (x, y) => { mark = [x, y]; };
  addEventListener('pointermove', (e) => point(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', (e) => point(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  section.addEventListener('pointerdown', (e) => {
    const box = section.getBoundingClientRect();
    point(e.clientX, e.clientY);
    if (!still) ripple = { x: e.clientX - box.left, y: e.clientY - box.top, t: performance.now() };
  });
  const watch = new IntersectionObserver(([e]) => {
    if (e.isIntersecting === live) return;
    live = e.isIntersecting;
    if (live) requestAnimationFrame(tick);
  });
  watch.observe(section);
  const sized = new ResizeObserver(lay);
  sized.observe(section);
  document.fonts.ready.then(lay);
}
