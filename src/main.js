import { audio, bus, groove, kill, swish, tapeStop, thud } from './sound.js';
import { BEAT, EDIT, draw, length, raw, ready, starring } from './film.js';
import { wall } from './wall.js';
import { booking } from './booking.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const top = $('.top');
const sections = $$('main > section');
const visit = { since: performance.now(), lasted: null, px: 0, asks: 0, held: 0, backs: 0, trail: [] }; // what the closing reel is made of
const bands = new Map(sections.map((s) => [s, getComputedStyle(s).backgroundColor])); // header takes the colour of the section under it

/* ---------- story segments: one per section, filled by scrolling ---------- */
const segments = sections.map((s) => {
  const a = document.createElement('a');
  a.href = '#' + s.id;
  a.title = s.dataset.name;
  a.setAttribute('aria-label', s.dataset.name);
  a.append(document.createElement('i'));
  $('.story').append(a);
  return a;
});

/* ---------- the eyes ---------- */
const faces = $$('[data-eyes]').map((el) => {
  el.append($('#eyes').content.cloneNode(true));
  return el;
});

function look(x, y) {
  for (const el of faces) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const dx = x - (r.left + r.width * 0.48);
    const dy = y - (r.top + r.height * 0.33);
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, d / 260);
    // eye units: 8 per artwork pixel
    el.style.setProperty('--ex', (dx / d) * reach * 82 + 'px');
    el.style.setProperty('--ey', (dy / d) * reach * 26 + 'px');
  }
}
addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
addEventListener('pointerdown', (e) => look(e.clientX, e.clientY), { passive: true });

const feel = (el, mood) => { if ((el.dataset.mood || '') !== mood) el.dataset.mood = mood; };

// a small copy of him, for the two moments he leaves the hero
function mini(mood = '') {
  const el = document.createElement('div');
  const art = document.createElement('div');
  el.className = 'kanda mini';
  art.className = 'art';
  art.append(...[...$('.scene .kanda').children].map((c) => c.cloneNode(true)));
  $('img', art).alt = '';
  el.append(art);
  el.setAttribute('aria-hidden', 'true');
  feel(el, mood);
  faces.push(el);
  return el;
}

if (!still) {
  (function blink() {
    setTimeout(() => {
      for (const el of faces) {
        el.classList.add('blink');
        setTimeout(() => el.classList.remove('blink'), 260);
      }
      blink();
    }, 2600 + Math.random() * 3600);
  })();
}

// repaint a whole section, header included
function flood(s, color) {
  s.style.background = color;
  bands.set(s, color || getComputedStyle(s).backgroundColor);
  queue();
}

/* ---------- a staring contest, for anyone who does as they're told ---------- */
const [w1, w2] = [$('.w1'), $('.w2')];
const say = (a, b) => [[w1, a], [w2, b]].forEach(([el, s]) => {
  if (el.textContent === s) return;
  el.textContent = s;
  el.classList.remove('pop');
  void el.offsetWidth;
  if (!still) el.classList.add('pop');
});
const DARES = [[0, 'Don’t', 'scroll.', ''], [5, 'Good.', 'Stay.', 'thrilled'], [9, 'Still', 'here?', ''], [13, 'Okay,', 'wow.', 'shocked'], [17, 'Blink', 'twice.', ''], [21, 'Fine.', 'Scroll.', 'hurt']];
const POKES = [['Ow.', 'Hey.', 'ow'], ['Rude.', 'Stop.', 'ow'], ['Not', 'again.', 'hurt'], ['Just', 'scroll.', '']];
const wink = () => { stare.classList.add('blink'); setTimeout(() => stare.classList.remove('blink'), 200); };
let calm = performance.now();
let pokes = 0;
let sulk = 0;
let away = false; // they scrolled off, so coming back is a big deal
function react(a, b, mood, ms) {
  say(a, b);
  feel(stare, mood);
  calm = performance.now();
  sulk = calm + ms;
}
setInterval(() => {
  const now = performance.now();
  if (scrollY > innerHeight) away = true;
  if (document.hidden || scrollY > innerHeight * 0.03) { calm = now; return; }
  if (away) { away = false; return react('Miss', 'me?', 'thrilled', 2600); }
  if (now < sulk) return;
  const sec = (now - calm) / 1000;
  const [, a, b, mood] = DARES.findLast(([from]) => sec >= from);
  if (a === 'Blink' && w1.textContent !== a) for (const wait of [500, 900]) setTimeout(wink, wait); // he goes first
  say(a, b);
  feel(stare, mood);
  stare.style.scale = still ? 1 : 1 + Math.min(sec, 21) * 0.0035; // leaning in
}, 250);
$('.scene .kanda').addEventListener('click', () => {
  react(...POKES[pokes++ % POKES.length], 1600);
  stare.classList.remove('poke');
  void stare.offsetWidth;
  stare.classList.add('poke');
});
// a mouse on the booking button is the best news he's had all day
$('.pitch .btn').addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') react('Yes.', 'That.', 'thrilled', Infinity); });
$('.pitch .btn').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') react('Oh.', 'Okay.', 'hurt', 1800); });

/* ---------- hook: the blink cut ----------
   Push in on the stare, eyelids close over the screen until only the eyes are left,
   black for a beat, then the line lands word by word. */
const hook = $('.hook');
const stage = $('.stage');
const scene = $('.scene');
const lids = $('.lids');
const turn = $('.turn');
const pitch = $('.pitch');
const stare = $('.kanda', scene);
const beats = [...$$('h2 span', turn), $('p', turn)];
const EYES = { x: 445 / 924, y: 300 / 894, w: 300 / 924 }; // middle and width of the glasses in the artwork
const INK = '13,11,14';
const smooth = (t) => t * t * (3 - 2 * t);
let shot;

if (!still) hook.classList.add('pin');

function measure() {
  if (still) return;
  scene.style.transform = 'none';
  const s = stage.getBoundingClientRect();
  const lean = stare.style.scale;
  stare.style.scale = 1;
  const k = stare.getBoundingClientRect();
  stare.style.scale = lean;
  shot = {
    x: k.left - s.left + k.width * EYES.x,
    y: k.top - s.top + k.height * EYES.y,
    w: s.width,
    h: s.height,
    zoom: clamp((s.width * (s.width < 700 ? 0.96 : 0.6)) / (k.width * EYES.w), 1.6, 4),
  };
  scene.style.transformOrigin = `${shot.x}px ${shot.y}px`;
}

// returns true once the lids are far enough down to sit behind the header
function blinkCut(y) {
  if (still) return false;
  const p = clamp(y / (hook.offsetHeight - innerHeight));
  const { w, h } = shot;

  const push = span(p, 0, 0.58) ** 1.5;
  scene.style.transform =
    `translate(${(w / 2 - shot.x) * push}px,${(h / 2 - shot.y) * push}px) scale(${1 + (shot.zoom - 1) * push})`;
  stare.style.setProperty('--squint', smooth(span(p, 0.12, 0.46)));
  if (p > 0.015) feel(stare, p < 0.24 ? 'shocked' : ''); // you scrolled
  if (p > 0.02) for (const v of ['--ex', '--ey']) stare.style.setProperty(v, '0px'); // eyes on you

  pitch.style.opacity = 1 - span(p, 0.03, 0.14);
  pitch.style.visibility = p > 0.14 ? 'hidden' : 'visible';

  // an almond opening with a feathered edge, squeezed shut
  const shut = smooth(span(p, 0.14, 0.58));
  const open = h * 0.86 * (1 - shut);
  const feather = h * (0.1 + 0.16 * (1 - shut));
  const ry = open + feather;
  const hole = open / ry;
  const dim = span(shut, 0.86, 1);
  const stop = (alpha, at) => `rgba(${INK},${Math.max(dim, alpha)}) ${(hole + (1 - hole) * at) * 100}%`;
  lids.style.visibility = shut > 0 ? 'visible' : 'hidden';
  lids.style.background = shut >= 1
    ? `rgb(${INK})`
    : `radial-gradient(ellipse ${w * 0.9}px ${ry}px at 50% 50%,${stop(0, 0)},${stop(0.28, 0.35)},${stop(0.8, 0.72)},${stop(1, 1)})`;
  scene.style.visibility = shut >= 1 ? 'hidden' : 'visible';

  turn.style.visibility = p > 0.6 ? 'visible' : 'hidden';
  beats.forEach((el, i) => {
    const t = span(p, 0.62 + i * 0.07, 0.68 + i * 0.07);
    const out = 1 - (1 - t) ** 3;
    el.style.opacity = Math.min(1, t * 2);
    el.style.transform = i < 2 ? `scale(${1.2 - 0.2 * out})` : `translateY(${(1 - out) * 24}px)`;
  });
  return open < h * 0.4;
}

/* ---------- 0 to 75,000 ---------- */
const count = $('.count');
const digits = $('.count span');
function grow() {
  if (still) return;
  const r = count.getBoundingClientRect();
  const p = clamp((innerHeight - r.top) / Math.max(r.height, innerHeight * 0.32)); // done once it is fully on screen
  digits.textContent = Math.round(75000 * p * p * (3 - 2 * p)).toLocaleString('en-US');
}

/* ---------- the timeline ---------- */
const nle = $('.nle');
const wave = $('.wave');
const clips = $$('.clip');
const steps = $$('.steps li');
const cuts = [0, 0.17, 0.39, 0.76];
const bars = Array.from({ length: innerWidth < 800 ? 72 : 150 }, (_, i) => {
  const b = document.createElement('i');
  const n = Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.31) + Math.sin(i * 0.13) * 0.4);
  b.style.height = 12 + clamp(n) * 88 + '%';
  wave.append(b);
  return b;
});
let skim = null;
function seek(x) {
  x = clamp(x);
  nle.style.setProperty('--x', x);
  const now = cuts.findLastIndex((c) => x >= c);
  steps.forEach((s, i) => s.classList.toggle('now', i === now));
  bars.forEach((b, i) => b.classList.toggle('done', i / bars.length < x));
}
function play() {
  if (skim !== null) return seek(skim);
  const list = $('.steps ol').getBoundingClientRect();
  if (innerWidth < 800) {
    // one column: the playhead follows whichever step you're reading
    const line = innerHeight * 0.62;
    let i = steps.findLastIndex((s) => s.getBoundingClientRect().top < line);
    if (i < 0) return seek(0);
    const r = steps[i].getBoundingClientRect();
    const next = cuts[i + 1] ?? 1;
    seek(cuts[i] + (next - cuts[i] - 0.005) * clamp((line - r.top) / (r.height + 44)));
  } else {
    seek((innerHeight * 0.98 - list.top) / (innerHeight * 0.62));
  }
}
nle.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const r = nle.getBoundingClientRect();
  seek((skim = (e.clientX - r.left) / r.width));
});
nle.addEventListener('pointerleave', () => { skim = null; });

/* ---------- one scroll loop ---------- */
let queued = false;
// how long "Don't scroll." held them. Someone who lands halfway down the page never got the dare
function gaveIn() {
  const s = (performance.now() - visit.since) / 1000;
  visit.lasted = s > 0.5 ? s : 0;
  if (!visit.lasted) return;
  // leaving early proves the point, and so does staying
  $('p', turn).textContent = s < 5
    ? `You lasted ${s.toFixed(1)} seconds. So will everyone who sees your next video. Unless the first second is good.`
    : w1.textContent === 'Fine.'
      ? `After ${words(s)}, and only because he let you. That’s a hook. Your next video needs one.`
      : `But first you stayed ${words(s)}, for two words and a face. That’s a hook. Your next video needs one.`;
}

let current = 0;
let before = scrollY;
let turning = { from: scrollY, up: false };
let last = null;

// their route down the page, for the reel
function track(x = last?.[0], y = last?.[1]) {
  if (x === undefined) return;
  last = [x, y];
  const t = visit.trail;
  const at = [clamp(x / innerWidth), clamp((y + scrollY) / document.documentElement.scrollHeight)];
  const was = t[t.length - 1];
  if (was && Math.hypot(at[0] - was[0], at[1] - was[1]) < 0.006) return;
  t.push(at);
  if (t.length > 1400) visit.trail = t.filter((_, i) => i % 2);
}
addEventListener('pointermove', (e) => track(e.clientX, e.clientY), { passive: true });
addEventListener('touchmove', (e) => track(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
function turned(y) {
  if (turning.up ? y < turning.from : y > turning.from) turning.from = y; // still going the same way
  else if (Math.abs(y - turning.from) > innerHeight * 0.4) {
    turning = { from: y, up: !turning.up };
    if (turning.up) visit.backs++;
  }
}

function frame() {
  queued = false;
  const y = scrollY;
  visit.px += Math.abs(y - before);
  before = y;
  track();
  turned(y);
  if (visit.lasted === null && y > 12) gaveIn();
  const mid = innerHeight * 0.5;
  const dark = blinkCut(y);
  sections.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    const last = i === sections.length - 1;
    const done = last
      ? clamp((innerHeight - r.top) / r.height)
      : clamp((mid - r.top) / r.height);
    segments[i].style.setProperty('--p', i === 0 ? clamp(y / (r.height - mid)) : done);
    if (r.top <= mid && r.bottom > mid) current = i;
  });
  const under = sections.findLast((s) => s.getBoundingClientRect().top <= 36) ?? sections[0];
  top.dataset.tone = under === hook && dark ? 'light' : under.dataset.tone;
  top.style.background = under === hook ? 'none' : bands.get(under);
  grow();
  play();
}
function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
addEventListener('scroll', queue, { passive: true });
let width = 0;
addEventListener('resize', () => {
  // phones fire resize when the address bar slides away; only re-measure on real changes
  if (innerWidth !== width || matchMedia('(pointer: fine)').matches) { width = innerWidth; measure(); }
  queue();
});
measure();
frame();
document.fonts?.ready.then(() => { measure(); frame(); });

/* ---------- reels ---------- */
const reels = $$('.reels .reel');
const start = (v) => v.play().catch(() => {});
// nothing is heard once it's scrolled away. Zero is in there for things started while half off screen
function whenGone(el, least, stop) {
  let last = 0;
  new IntersectionObserver((entries) => {
    for (const { intersectionRatio: seen } of entries) {
      if (seen < least && seen <= last) stop();
      last = seen;
    }
  }, { threshold: [0, least] }).observe(el);
}
const watch = new IntersectionObserver((entries) => {
  for (const { target, intersectionRatio } of entries) {
    const isIntersecting = intersectionRatio >= 0.55;
    const v = $('video', target);
    if (isIntersecting) { if (!still || target.classList.contains('on')) start(v); }
    else { v.pause(); quiet(target); }
  }
}, { threshold: [0, 0.55] });

function quiet(r) {
  r.classList.remove('on');
  $('video', r).muted = true;
  $('.chip', r).textContent = 'Sound';
}
for (const r of reels) {
  watch.observe(r);
  r.addEventListener('click', () => {
    const v = $('video', r);
    if (r.classList.contains('on')) { quiet(r); if (still) v.pause(); return; }
    reels.forEach(quiet);
    hushLong();
    hushReel();
    r.classList.add('on');
    $('.chip', r).textContent = 'Mute';
    v.muted = false;
    v.currentTime = 0;
    start(v);
  });
}

/* ---------- long form ---------- */
const long = $('.long');
const show = $('.show', long);
const films = $$('video', show);
const picks = $$('.picks button');
const sound = $('.sound', show);
let act = 0; // the one on screen
let seen = false;
// full screen and picture in picture are a choice, so those are left alone
const big = () => document.fullscreenElement || films[act].webkitDisplayingFullscreen || document.pictureInPictureElement === films[act];

function hushLong() {
  films[act].muted = true;
  show.classList.remove('loud');
  sound.textContent = 'Sound';
}
function loud() {
  reels.forEach(quiet);
  hushReel();
  films[act].muted = false;
  show.classList.add('loud');
  sound.textContent = 'Mute';
}
function cutTo(i) {
  if (i === act) return;
  hushLong(); // the next one always starts silent
  films[act].pause();
  act = i;
  films.forEach((v, n) => v.classList.toggle('on', n === act));
  picks.forEach((b, n) => b.setAttribute('aria-pressed', n === act));
  if (films[act].readyState) films[act].currentTime = 0;
  if (seen && !still) start(films[act]);
}
// the section holds still while the scroll runs through all three. With reduced motion it's just a list
const run = () => long.offsetHeight - innerHeight;
const held = () => !still && run() > innerHeight * 0.5;
addEventListener('scroll', () => {
  if (!held() || big()) return;
  const p = -long.getBoundingClientRect().top / run();
  cutTo(Math.min(2, Math.max(0, Math.floor(p * 3))));
}, { passive: true });
picks.forEach((b, i) => b.addEventListener('click', () => {
  if (held()) return scrollTo({ top: scrollY + long.getBoundingClientRect().top + (run() * (i + 0.5)) / 3 });
  cutTo(i);
  start(films[act]);
}));
show.addEventListener('click', (e) => {
  if (e.target.closest('.full') || big()) return;
  if (!films[act].muted) { hushLong(); if (still) films[act].pause(); return; }
  loud();
  if (films[act].readyState) films[act].currentTime = 0;
  start(films[act]);
});
$('.full', show).addEventListener('click', () => {
  const v = films[act];
  loud();
  start(v);
  if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
  else v.webkitEnterFullscreen?.(); // iPhones
});
document.addEventListener('fullscreenchange', () => films.forEach((v) => { v.controls = document.fullscreenElement === v; }));
films.forEach((v) => v.addEventListener('webkitendfullscreen', () => setTimeout(start, 100, v))); // iPhones pause on the way out
new IntersectionObserver((entries) => {
  const was = seen;
  seen = entries.at(-1).intersectionRatio >= 0.4;
  if (big()) return;
  if (seen && !was && !still) start(films[act]);
  if (!seen) { hushLong(); films[act].pause(); }
}, { threshold: [0, 0.4] }).observe(show);

/* ---------- the names ---------- */
new IntersectionObserver(([e], io) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.disconnect(); }
}, { threshold: 0.5 }).observe($('.names'));

/* ---------- 150M+ eyes ---------- */
const screens = Math.round(150e6 / (innerWidth * innerHeight));
$('.screens').textContent = `${screens} of your screens`;
wall($('.views'), $('.wall'), [$('.huge'), $('.lead')], still);

// run a painter only while its canvas is on screen
function whileSeen(el, paint, busy = () => false) {
  let on = false;
  let running = false;
  const loop = (now) => {
    running = on || busy();
    if (running) { paint(now); requestAnimationFrame(loop); }
  };
  const eye = new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on && !running) { running = true; requestAnimationFrame(loop); }
  });
  eye.observe(el);
}

/* ---------- hold to edit ---------- */
const edit = $('.edit');
const cutaway = $('.edit canvas');
const pen = cutaway.getContext('2d');
const hold = $('.hold');
const EDIT_LENGTH = length(EDIT);
const aside = $('.edit .aside');
const book = $('.pitch .btn').href;
let rolling = null; // { at, bus, until }

function roll() {
  if (rolling) return;
  reels.forEach(quiet);
  hushLong();
  hushReel();
  const ac = audio();
  const b = bus();
  groove(b, ac.currentTime + 0.03, EDIT_LENGTH * 8);
  rolling = { at: performance.now(), bus: b, until: Infinity };
  edit.classList.add('on');
  hold.textContent = 'Let go';
  aside.textContent = 'Keep holding.';
}
function release() {
  if (!rolling || rolling.until < Infinity) return;
  const gone = performance.now() - rolling.at;
  // a quick tap still gets to see one full pass
  rolling.until = gone < 350 ? rolling.at + EDIT_LENGTH * 1000 : 0;
}
function stopRolling(now) {
  visit.held += (now - rolling.at) / 1000;
  kill(rolling.bus);
  tapeStop(bus(), audio().currentTime);
  rolling = null;
  edit.classList.remove('on');
  hold.textContent = 'Hold to edit';
  flood(edit, '');
  edit.classList.add('done');
  $('.before', edit).textContent = `You watched a potato for ${words(Math.max(1, visit.held))}.`;
  aside.innerHTML = `Now imagine it was you. <a href="${book}">Book a call</a>`;
}
hold.addEventListener('pointerdown', (e) => { if (e.button) return; hold.setPointerCapture(e.pointerId); roll(); });
for (const type of ['pointerup', 'pointercancel']) hold.addEventListener(type, release);
hold.addEventListener('contextmenu', (e) => e.preventDefault());
hold.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) roll(); } });
hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
hold.addEventListener('blur', release);
whenGone(cutaway, 0.2, () => { if (rolling) stopRolling(performance.now()); });

/* ---------- the reel about you ---------- */
const you = sections.length - 1;
const spent = sections.map(() => 0);
const screen = $('#reel');
const film = screen.getContext('2d');
const player = $('.play');
const save = $('.save');
const star = $('#star');
const touch = matchMedia('(pointer: coarse)').matches;
let story = null; // { shots, hush, long }
let began = 0;
let score = null;
let taping = false;

function write() {
  const now = new Date();
  const made = starring({
    name: star.value.trim(),
    hour: now.getHours(),
    minute: now.getMinutes(),
    lasted: visit.lasted,
    metres: visit.px * (touch ? 0.00016 : 0.00024), // a css pixel on a phone is smaller than on a laptop
    touch,
    stops: sections.slice(0, you).map((s, i) => ({ name: s.dataset.name, sec: spent[i] })),
    asks: visit.asks,
    held: visit.held,
    trail: visit.trail.slice(),
    backs: visit.backs,
    total: spent.reduce((a, b) => a + b, 0),
  });
  story = { ...made, long: length(made.shots) };
  began = performance.now();
}
function hushReel() {
  if (!score || taping) return;
  kill(score);
  score = null;
  player.classList.remove('on');
  $('.chip', player).textContent = 'Sound';
}
function sing(extra) {
  const ac = audio();
  if (score) kill(score);
  score = bus(extra);
  began = performance.now() + 60;
  groove(score, ac.currentTime + 0.06, story.long - story.end, story.hush, BEAT);
  thud(score, ac.currentTime + 0.06 + story.long - story.end);
}
player.addEventListener('click', () => {
  if (taping) return;
  if (score) return hushReel();
  reels.forEach(quiet);
  hushLong();
  write();
  sing();
  player.classList.add('on');
  $('.chip', player).textContent = 'Mute';
});
whenGone(player, 0.3, hushReel);
star.addEventListener('input', () => { if (!taping) { hushReel(); write(); fresh(); } });
star.addEventListener('keydown', (e) => { if (e.key === 'Enter') { star.blur(); player.click(); } });

ready.then(() => {
  whileSeen(cutaway, (now) => {
    if (rolling && now > rolling.until) stopRolling(performance.now());
    if (!rolling) return raw(pen, still ? 1 : now / 1000);
    const s = draw(pen, EDIT, ((now - rolling.at) / 1000) % EDIT_LENGTH);
    if (edit.style.background === '' || rolling.wall !== s) {
      rolling.wall = s;
      flood(edit, s.wall);
      cutaway.style.setProperty('--tilt', still ? '0deg' : (EDIT.indexOf(s) % 2 ? 2 : -2) + 'deg');
    }
  });
  whileSeen(screen, (now) => {
    if (!story) write();
    let t = Math.max(0, now - began) / 1000;
    if (t >= story.long && !taping) {
      if (score) hushReel();
      write(); // the next take has fresher numbers
      t = 0;
    }
    draw(film, story.shots, still && !score && !taping ? 0.6 : Math.min(t, story.long - 0.001));
  }, () => taping);
});

/* save it as an actual video file */
const KINDS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.4D0028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
const kind = window.MediaRecorder && screen.captureStream && KINDS.find((k) => MediaRecorder.isTypeSupported(k));
let file = null;
let scrap = null; // stops a take that can't be finished
if (!kind) save.hidden = true;

function fresh() {
  file = null;
  save.disabled = false;
  save.textContent = 'Save my reel';
  const old = $('.screen video');
  if (old) { URL.revokeObjectURL(old.src); old.remove(); player.hidden = false; }
}
async function tape() {
  hushReel();
  reels.forEach(quiet);
  hushLong();
  write();
  taping = true;
  save.disabled = true;
  try {
    await ready;
    const ac = audio();
    const out = ac.createMediaStreamDestination();
    const stream = screen.captureStream(30);
    stream.addTrack(out.stream.getAudioTracks()[0]);
    const rec = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 4e6 });
    const parts = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    const done = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = no; });
    rec.start(500);
    sing(out);
    let ruined = false;
    scrap = () => { ruined = true; clearInterval(tick); if (rec.state !== 'inactive') rec.stop(); };
    const tick = setInterval(() => {
      const left = Math.ceil(story.long - (performance.now() - began) / 1000);
      save.textContent = left > 0 ? `Filming, ${left}s` : 'Finishing';
      if (left <= 0) { clearInterval(tick); rec.stop(); }
    }, 100);
    await done;
    scrap = null;
    if (ruined) return fresh();
    const type = kind.split(';')[0];
    const name = star.value.trim().replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() || 'you';
    file = new File(parts, `take-it-viral-starring-${name}.${type.split('/')[1]}`, { type });
    const v = document.createElement('video');
    whenGone(v, 0.3, () => v.pause());
    v.src = URL.createObjectURL(file);
    v.poster = screen.toDataURL('image/jpeg', 0.8);
    v.controls = v.loop = v.playsInline = true;
    player.hidden = true;
    $('.screen').append(v);
    save.textContent = navigator.canShare?.({ files: [file] }) && touch ? 'Share my reel' : 'Download it';
  } catch {
    save.textContent = 'Couldn’t film it here';
    save.disabled = true;
    return;
  } finally {
    taping = false;
    if (score) { kill(score); score = null; }
  }
  save.disabled = false;
}
save.addEventListener('click', () => {
  if (!file) return tape();
  if (touch && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = document.createElement('a');
  a.href = $('.screen video').src;
  a.download = file.name;
  a.click();
});

/* ---------- can you guarantee it? ---------- */
const no = $('.no');
const nope = $('.nope span');
const NOPES = [['No.', ''], ['Still no.', '#ffd60a'], ['Nope.', '#fff'], ['Nahi.', '#c8b0ff'], ['Nein.', '#ffd60a'], ['Non.', '#fff'], ['Ask mum.', '#c8b0ff'], ['Okay, maybe', '#ffd60a']];
function fit() {
  nope.style.fontSize = '100px';
  const room = nope.parentElement;
  nope.style.fontSize = Math.min((98 * room.clientWidth) / nope.offsetWidth, room.clientHeight * 1.32) + 'px';
}
function answer(i) {
  const [word, color] = NOPES[i];
  nope.textContent = word;
  fit();
  flood(no, color);
  thud(bus(), audio().currentTime);
  if (still) return;
  for (const [el, c] of [[nope, 'hit'], [no, 'shake']]) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
}
let maybe = 0;
let turnNo = 0;
$('.again').addEventListener('click', () => {
  clearTimeout(maybe);
  visit.asks++;
  turnNo = (turnNo + 1) % NOPES.length;
  answer(turnNo);
  if (turnNo === NOPES.length - 1) maybe = setTimeout(() => answer(turnNo = 0), 1100);
});
addEventListener('resize', fit);
document.fonts.ready.then(fit);

/* ---------- how long they stayed ---------- */
const words = (s) => {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  if (!m) return `${r} second${r === 1 ? '' : 's'}`;
  return `${m} min${r ? ` ${r} sec` : ''}`;
};
function report() {
  const total = spent.reduce((a, b) => a + b, 0);
  $('.you h2').textContent = total < 15 ? 'You skipped to the end.' : `You gave us ${words(total)}.`;
  $('.punch').textContent = total < 15
    ? `After ${words(total)}. Fair. We made a reel about it anyway.`
    : 'So we made a reel about it. You’re the star.';
}
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now();
  // a throttled or sleeping tab shouldn't count as attention
  if (!document.hidden) spent[current] += Math.min(now - lastTick, 1000) / 1000;
  lastTick = now;
  if (current >= you - 1) report();
}, 500);
report();

/* ---------- booking ---------- */
booking({ mini, mood: feel, who: () => star.value.trim() });

/* ---------- they left ---------- */
const title = document.title;
let hiddenAt = document.hidden ? performance.now() : 0;
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? 'You scrolled off. Classic.' : title;
  if (document.hidden) hiddenAt = performance.now();
  else visit.since += performance.now() - hiddenAt; // another tab isn't staying
  if (document.hidden) { release(); hushReel(); scrap?.(); reels.forEach((r) => $('video', r).pause()); if (!big()) { hushLong(); films[act].pause(); } }
  else if (seen && !still) start(films[act]);
  if (!document.hidden) reels.forEach((r) => {
    const b = r.getBoundingClientRect();
    if (!still && b.top < innerHeight * 0.45 && b.bottom > innerHeight * 0.55 && b.left < innerWidth && b.right > 0) start($('video', r));
  });
});
