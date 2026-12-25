// A tiny drum machine. Every sound on the site is made here, there are no audio files.
let ac;
let master;
let noise;

export function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createDynamicsCompressor();
    master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume();
  return ac;
}

// everything plays through a bus, so a whole track can be cut dead in one go
export function bus(extra) {
  audio();
  const g = ac.createGain();
  g.gain.value = 0.8;
  g.connect(master);
  if (extra) g.connect(extra);
  return g;
}

export function kill(b) {
  b.gain.cancelScheduledValues(ac.currentTime);
  b.gain.setTargetAtTime(0, ac.currentTime, 0.02);
  setTimeout(() => b.disconnect(), 200);
}

function env(to, t, peak, decay) {
  const g = ac.createGain();
  g.gain.setValueAtTime(peak, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + decay);
  g.connect(to);
  return g;
}

function tone(to, t, type, from, end, sweep, peak, decay) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(end, t + sweep);
  o.connect(env(to, t, peak, decay));
  o.start(t);
  o.stop(t + decay + 0.02);
}

function hiss(to, t, kind, freq, q, peak, decay, freqEnd) {
  const s = ac.createBufferSource();
  const f = ac.createBiquadFilter();
  s.buffer = noise;
  f.type = kind;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + decay);
  s.connect(f).connect(env(to, t, peak, decay));
  s.start(t, Math.random() * 0.3);
  s.stop(t + decay + 0.02);
}

export const kick = (b, t) => { tone(b, t, 'sine', 170, 44, 0.11, 0.95, 0.32); hiss(b, t, 'highpass', 3000, 1, 0.16, 0.02); };
export const clap = (b, t) => { for (const d of [0, 0.012, 0.026]) hiss(b, t + d, 'bandpass', 1500, 1.1, 0.42, d ? 0.13 : 0.03); };
export const hat = (b, t) => hiss(b, t, 'highpass', 8000, 1, 0.13, 0.045);
export const swish = (b, t) => hiss(b, t, 'bandpass', 500, 1.4, 0.4, 0.22, 5200);
export const thud = (b, t) => { tone(b, t, 'sine', 130, 34, 0.18, 1, 0.55); hiss(b, t, 'lowpass', 900, 1, 0.5, 0.09); };
export const tapeStop = (b, t) => tone(b, t, 'sawtooth', 240, 26, 0.42, 0.22, 0.46);

const BASS = [55, 55, 65.41, 49];

// one beat is half a second unless told otherwise, and every cut lands on one
export function groove(b, t0, seconds, quiet = [Infinity, 0], beat = 0.5) {
  hiss(b, t0, 'highpass', 5000, 0.7, 0.22, 0.7);
  const [from, to] = quiet.map((s) => Math.round(s / beat));
  for (let i = 0; i < Math.round(seconds / beat); i++) {
    const t = t0 + i * beat;
    if (i >= from && i < to) { if (i === from) hiss(b, t, 'bandpass', 300, 2, 0.3, (to - from) * beat, 6000); continue; }
    kick(b, t);
    if (i % 2) clap(b, t);
    hat(b, t + beat / 2);
    if (i % 4 === 3) { hat(b, t + beat / 4); hat(b, t + beat * 0.75); }
    const f = BASS[Math.floor(i / 4) % 4];
    for (const [d, m] of [[0.25, 1], [0.5, 1], [0.75, 2]]) tone(b, t + d * beat, 'triangle', f * m, f * m * 0.99, 0.1, 0.5, 0.12);
  }
}
