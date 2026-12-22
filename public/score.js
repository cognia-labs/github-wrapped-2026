// The film's music. 120 beats a minute, so one bar is two seconds and every cut lands on a downbeat.
// Chords and drums are fixed; the moving notes are the year itself: weeks, hours and the commits of the brightest day.
import { dayAt, FLY, SWEEP, meteors } from "./film.js";
const RATE = 48000, hz = (m) => 440 * 2 ** ((m - 69) / 12), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const STEP = .125, BAR = 2;
/** Bass note and voicing of each chord. */
const CHORD = {
  Bm: [35, [59, 62, 66, 69, 73]], G: [31, [57, 59, 62, 66, 74]], As: [33, [57, 62, 64, 69, 76]], A: [33, [57, 61, 64, 69, 76]],
  D: [38, [57, 62, 66, 69, 76]], AC: [37, [57, 61, 64, 69, 76]], Em: [40, [55, 59, 62, 66, 74]],
};
const BARS = { open: ["Bm", "G", "As"], drop: ["D", "AC"], clock: ["Bm", "G"], ring: ["Em", "As"], flow: ["Bm", "G"], title: ["D", "G"], end: ["A", "D"] };
/** One theme, stated at the drop, varied, raised an octave for the title and slowed down at the end: [step, midi, steps]. */
const THEME = {
  drop: [[[0, 78, 6], [6, 76, 2], [8, 74, 4], [12, 69, 4]], [[0, 76, 6], [6, 74, 2], [8, 73, 4], [12, 76, 4]]],
  flow: [[[0, 74, 6], [6, 73, 2], [8, 71, 4], [12, 66, 4]], [[0, 74, 4], [4, 76, 4], [8, 78, 4]]],
  title: [[[0, 78, 6], [6, 76, 2], [8, 74, 4], [12, 81, 4]], [[0, 78, 6], [6, 76, 2], [8, 74, 8]]],
  end: [[[0, 76, 6], [6, 74, 2], [8, 71, 4], [12, 69, 4]], [[0, 74, 14]]],
};
const pool = ([, notes], lo, hi) => { const pcs = new Set(notes.map((n) => n % 12)), out = []; for (let m = lo; m <= hi; m++) if (pcs.has(m % 12)) out.push(m); return out; };
const WALK = [0, 2, 4, 2, 1, 3, 4, 2];

/** Every note as plain data, sorted by time: { t, kind, midi?, vel, dur?, pan? }. */
export const timeline = (D, list) => {
  const out = [], put = (t, kind, o = {}) => out.push({ t: Math.max(0, t), kind, vel: 1, pan: 0, ...o });
  const week = (day) => { let n = 0; for (let d = Math.floor(day) - 3; d <= day + 3; d++) n += D.days[d] ?? 0; return n / 7; };
  let loud = 1e-6; for (let d = D.first; d <= D.last; d++) loud = Math.max(loud, week(d));
  const arp = (t, i, k, chord, vel, lo = 62) => { const p = pool(chord, lo, lo + 26); put(t, "pluck", { midi: p[clamp(Math.round(k * (p.length - 6)) + WALK[i % 8], 0, p.length - 1)], vel: vel * (.45 + .55 * k) * (i % 4 ? .72 : 1), pan: i % 2 ? .45 : -.45 }); };
  let start = 0;
  list.forEach((shot, n) => {
    const kind = shot.kind, end = start + shot.dur, next = list[n + 1]?.kind, bars = shot.dur / BAR, hush = next === "title" ? end - .5 : end;
    const groove = { drop: 1, flow: 1, title: 1.12 }[kind];
    for (let b = 0; b < bars; b++) {
      const at = start + b * BAR, name = BARS[kind][b % BARS[kind].length], chord = CHORD[name], step = (i) => at + i * STEP;
      put(at, "pad", { chord: chord[1], dur: Math.min(BAR, hush - at), vel: { open: .34 + b * .14, drop: 1, clock: .4, ring: .66, flow: 1, title: 1.2, end: .8 }[kind], bright: { open: 500 + b * 700, drop: 4200, clock: 900, ring: 1500 + b * 900, flow: 3600, title: 6000, end: 1700 - b * 500 }[kind] });
      if (groove) {
        for (const i of kind === "title" ? [0, 6, 10] : [0, 7, 10]) put(step(i), "kick", { vel: groove }); put(step(8), "clap", { vel: groove });
        for (let i = 0; i < 16; i++) put(step(i), "hat", { vel: [.5, .16, .34, .2][i % 4] * groove, pan: .25 });
        for (const [i, len] of [[0, 6], [7, 2], [10, 5]]) put(step(i), "bass", { midi: chord[0], dur: len * STEP, vel: groove });
      }
      if (kind === "ring") { for (const i of [0, 4, 8, 12]) { put(step(i), "kick", { vel: .72 }); put(step(i + 2), "bass", { midi: chord[0] - (chord[0] > 38 ? 12 : 0), dur: .3, vel: .7 }); put(step(i + 2), "hat", { vel: .34, pan: -.2 }); } if (b) { put(step(8), "clap", { vel: .55 }); for (let i = 12; i < 16; i++) put(step(i), "clap", { vel: .18 + (i - 12) * .13 }); } }
      if (kind === "open" || kind === "clock" || kind === "end") put(at, "bass", { midi: chord[0], dur: BAR - .1, vel: kind === "end" ? .6 : .34 + (kind === "open" ? b * .1 : 0) });
      for (const [i, midi, len] of THEME[kind]?.[b] ?? []) { put(step(i), kind === "end" ? "bell" : "lead", { midi, dur: len * STEP, vel: kind === "end" ? .8 : 1 }); if (kind === "title") put(step(i), "bell", { midi: midi + 12, vel: .4, pan: .2 }); }
      // The weeks of the year: silent weeks stay silent.
      if (kind === "open" || kind === "drop" || kind === "flow" || kind === "title") for (let i = 0; i < 16; i++) {
        const t = step(i), local = t - start; if (t >= hush - 1e-6 || (kind === "open" && local < 1)) continue;
        const day = kind === "open" ? dayAt(D, local) : D.first + (D.last - D.first) * (kind === "drop" ? FLY(local / shot.dur) : local / shot.dur), k = Math.sqrt(week(day) / loud); if (k > .02) arp(t, i, k, chord, kind === "open" ? .5 + .5 * (local / shot.dur) : .62, kind === "title" ? 69 : 62);
      }
    }
    if (kind === "open") {
      put(start, "swell", { dur: 1, chord: CHORD.Bm[1], vel: .8 }); put(start + 1, "boom", { vel: .55 });
      for (let i = 0; i < 8; i++) put(start + 3 + i * .25, "hat", { vel: .1 + i * .03 });
      for (let i = 0; i < 4; i++) put(start + 4 + i * .5, "kick", { vel: .4 + i * .09 });
      for (let i = 0; i < 14; i++) put(start + 5 + (i < 4 ? i * .125 : .5 + (i - 4) * .0375), "clap", { vel: .07 + i * .02 });
      put(end - 2, "riser", { dur: 1.9, vel: 1 });
    }
    // Twenty-four hours as twenty-four sixteenths, in step with the light going round the dial.
    if (kind === "clock") { const peak = Math.max(1, ...D.hours); for (let h = 0; h < 24; h++) { const t = start + (h / 24) * SWEEP, k = Math.sqrt(D.hours[h] / peak), p = pool(CHORD[BARS.clock[t - start < BAR ? 0 : 1]], 62, 95); put(t, "tick", { vel: h % 6 ? .4 : .9, pan: h % 2 ? .3 : -.3 }); if (D.hours[h]) put(t, "bell", { midi: p[Math.round(k * (p.length - 1))], vel: .25 + .75 * k, pan: Math.sin((h / 24) * Math.PI * 2) * .7 }); } }
    // The brightest day in sixteen slices of ninety minutes.
    if (kind === "ring") { const top = D.days.indexOf(Math.max(...D.days)), slots = Array(16).fill(0); for (const [d, m] of D.points) if (d === top) slots[Math.min(15, Math.floor(m / 90))]++; const peak = Math.max(1, ...slots); slots.forEach((c, i) => { if (c) arp(start + i * STEP, i, Math.sqrt(c / peak), CHORD.Em, .9, 67); }); for (let i = 0; i < 16; i++) arp(start + BAR + i * STEP, i, .3 + i * .04, CHORD.As, .5 + i * .02, 67); }
    if (kind === "flow") for (const m of meteors(D)) put(start + m.at, "ping", { midi: 93 - (m.i % 5) * 2, vel: .5, pan: .6 - m.i * .08 });
    if (next === "title") { put(end - 1.5, "riser", { dur: 1.46, vel: 1.1 }); put(end - .5, "swell", { dur: .48, chord: CHORD.D[1], vel: 1 }); }
    if (kind === "drop" || kind === "title") put(start, "boom", { vel: kind === "title" ? 1.15 : .9 });
    if (kind === "flow" || kind === "end") put(start, "boom", { vel: .45 });
    if (kind === "drop" || kind === "flow" || kind === "title" || kind === "end") put(start, "crash", { vel: kind === "end" ? .5 : .8 });
    if (kind === "end") put(end - BAR, "bell", { midi: 86, vel: .4, pan: .3 });
    start = end;
  });
  return out.sort((a, b) => a.t - b.t);
};
/** Strength of the last kick at second t, for the picture to breathe with. */
export const pulseAt = (events, t) => { let p = 0; for (const e of events) { if (e.t > t) break; if (e.kind === "kick" || e.kind === "boom") p = Math.max(p, e.vel * Math.exp(-(t - e.t) * 6.5)); } return Math.min(1.2, p); };

/* ---------- sound ---------- */
const seeded = () => { let s = 20261223; return () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; }; };
export const score = async (D, list, length) => {
  const ac = new OfflineAudioContext(2, Math.ceil(length * RATE), RATE), events = timeline(D, list), rnd = seeded();
  // Each year has its own key: the busiest hour moves it by up to three semitones.
  const key = (D.hours.indexOf(Math.max(...D.hours)) % 7) - 3, f = (m) => hz(m + key);
  const node = (type, set = {}, ...to) => { const n = ac[`create${type}`](); for (const k in set) n[k] instanceof AudioParam ? (n[k].value = set[k]) : (n[k] = set[k]); for (const d of to) n.connect(d); return n; };
  const curve = (drive) => Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * drive) / Math.tanh(drive));
  const noise = ac.createBuffer(2, RATE * 3, RATE); for (let c = 0; c < 2; c++) { const x = noise.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = rnd(); }

  /* mix bus */
  const out = node("Gain", { gain: 1 }, ac.destination), clip = node("WaveShaper", { curve: curve(1.3), oversample: "4x" }, out), air = node("BiquadFilter", { type: "highshelf", frequency: 3200, gain: 4.5 }, clip), mud = node("BiquadFilter", { type: "peaking", frequency: 320, Q: .8, gain: -2 }, air);
  const glue = node("DynamicsCompressor", { threshold: -16, ratio: 2.5, attack: .02, release: .18, knee: 8 }, mud), bus = node("BiquadFilter", { type: "highpass", frequency: 36, Q: .7 }, glue);
  const wetCut = node("BiquadFilter", { type: "highpass", frequency: 260, Q: .5 }, bus), room = node("Convolver", {}, wetCut), pre = node("Delay", { delayTime: .022 }, room);
  // The tail loses its highs first, like a large real space.
  const ir = ac.createBuffer(2, RATE * 3.4, RATE); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const t = i / RATE, n = rnd(); a += (n - a) * .5; b += (n - b) * .09; x[i] = ((n - a) * Math.exp(-t * 7) * .5 + (a - b) * Math.exp(-t * 3) + b * Math.exp(-t * 1.9) * 1.1) * Math.min(1, t * 160); } } room.buffer = ir;
  // Dotted-eighth echoes, left then right.
  const left = node("Delay", { delayTime: .375 }), right = node("Delay", { delayTime: .375 }), tone = node("BiquadFilter", { type: "lowpass", frequency: 3600 }, left), back = node("Gain", { gain: .38 }, tone), echo = node("Gain", { gain: .5 }, tone);
  left.connect(right); right.connect(back); left.connect(node("StereoPanner", { pan: -.7 }, bus, pre)); right.connect(node("StereoPanner", { pan: .7 }, bus, pre));
  const duck = node("Gain", { gain: 1 }, bus), duckWet = node("Gain", { gain: 1 }, pre), low = node("Gain", { gain: 1 }, bus);
  const send = (n, { dry = bus, wet = 0, delay = 0 } = {}) => { if (dry) n.connect(dry); if (wet) n.connect(node("Gain", { gain: wet }, dry === duck ? duckWet : pre)); if (delay) n.connect(node("Gain", { gain: delay }, echo)); };
  let last = -1; for (const e of events) if (e.kind === "kick" && e.t - last >= .24) { last = e.t; for (const [g, floor] of [[duck, .3], [duckWet, .45], [low, .15]]) { const deep = 1 - (1 - floor) * Math.min(1, e.vel); g.gain.setValueAtTime(1, Math.max(0, e.t - .001)); g.gain.linearRampToValueAtTime(deep, e.t + .012); g.gain.linearRampToValueAtTime(1, e.t + .23); } }

  /* instruments */
  const env = (g, t, attack, peak, hold, release) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setValueAtTime(peak, t + attack + hold); g.gain.exponentialRampToValueAtTime(.0001, t + attack + hold + release); return t + attack + hold + release + .02; };
  const osc = (type, freq, t, end, to, set = {}) => { const o = node("Oscillator", { type, frequency: freq, ...set }, to); o.start(t); o.stop(end); return o; };
  const hiss = (t, dur, to, offset = 0) => { const s = node("BufferSource", { buffer: noise }, to); s.start(t, offset, dur); return s; };
  const play = {
    pad: ({ t, chord, dur, vel, bright }) => {
      const lp = node("BiquadFilter", { type: "lowpass", frequency: bright, Q: .4 }), g = node("Gain", { gain: 0 }, lp), hp = node("BiquadFilter", { type: "highpass", frequency: 170, Q: .5 }); lp.connect(hp); send(hp, { dry: duck, wet: .55 }); const end = env(g, t, .05, .052 * vel, Math.max(.05, dur - .1), .35);
      lp.frequency.setValueAtTime(bright * .7, t); lp.frequency.linearRampToValueAtTime(bright, t + dur * .6);
      for (const m of chord) for (const [cents, pan] of [[-14, -.8], [-6, .5], [0, 0], [7, -.5], [13, .8]]) osc("sawtooth", f(m), t, end, node("StereoPanner", { pan }, g), { detune: cents });
    },
    bass: ({ t, midi, dur, vel }) => { const g = node("Gain", { gain: 0 }, low), end = env(g, t, .008, .15 * vel, Math.max(.02, dur - .06), .09), lp = node("BiquadFilter", { type: "lowpass", frequency: 700, Q: 1 }, g); lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + .3); osc("sine", f(midi), t, end, g); osc("sawtooth", f(midi) * 2, t, end, node("Gain", { gain: .6 }, lp), { detune: -5 }); osc("sawtooth", f(midi) * 2, t, end, node("Gain", { gain: .6 }, lp), { detune: 6 }); },
    pluck: ({ t, midi, vel, pan }) => { const p = node("StereoPanner", { pan }), g = node("Gain", { gain: 0 }, p), lp = node("BiquadFilter", { type: "lowpass", Q: 3 }, g), end = env(g, t, .003, .2 * vel, .02, .34); send(p, { dry: duck, wet: .3, delay: .28 }); lp.frequency.setValueAtTime(900 + 6200 * vel, t); lp.frequency.exponentialRampToValueAtTime(700, t + .2); osc("sawtooth", f(midi), t, end, lp, { detune: 5 }); osc("square", f(midi), t, end, node("Gain", { gain: .5 }, lp), { detune: -5 }); },
    lead: ({ t, midi, dur, vel }) => { const g = node("Gain", { gain: 0 }), lp = node("BiquadFilter", { type: "lowpass", frequency: 4200, Q: .8 }, g), end = env(g, t, .015, .15 * vel, Math.max(.02, dur - .05), .28); send(g, { dry: bus, wet: .5, delay: .45 }); const wob = node("Gain", { gain: 0 }); wob.gain.setValueAtTime(0, t + .15); wob.gain.linearRampToValueAtTime(9, t + .5); osc("sine", 5.4, t, end, wob);
      for (const [type, cents, amp] of [["sawtooth", -7, .5], ["sawtooth", 7, .5], ["triangle", 0, .9]]) wob.connect(osc(type, f(midi), t, end, node("Gain", { gain: amp }, lp), { detune: cents }).detune); },
    bell: ({ t, midi, vel, pan }) => { const p = node("StereoPanner", { pan }), g = node("Gain", { gain: 0 }, p), end = env(g, t, .002, .27 * vel, 0, 1.7); send(p, { wet: .55, delay: .3 }); const c = osc("sine", f(midi), t, end, g), m = node("Gain", { gain: 0 }, c.frequency); m.gain.setValueAtTime(f(midi) * 2.2 * vel, t); m.gain.exponentialRampToValueAtTime(1, t + .5); osc("sine", f(midi) * 3.51, t, end, m); osc("sine", f(midi) * 2, t, end, node("Gain", { gain: .3 }, g)); },
    ping: ({ t, midi, vel, pan }) => { const p = node("StereoPanner", { pan }), g = node("Gain", { gain: 0 }, p), end = env(g, t, .01, .09 * vel, .05, .7); send(p, { dry: null, wet: 1, delay: .5 }); p.connect(node("Gain", { gain: .5 }, bus)); const o = osc("triangle", f(midi), t, end, g); o.frequency.setValueAtTime(f(midi + 7), t); o.frequency.exponentialRampToValueAtTime(f(midi - 12), t + .7); },
    kick: ({ t, vel }) => { const g = node("Gain", { gain: 0 }, bus), end = env(g, t, .002, .56 * vel, .04, .24), o = osc("sine", 160, t, end, g); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(50, t + .07); o.frequency.exponentialRampToValueAtTime(42, t + .35); const c = node("Gain", { gain: 0 }, bus), h = node("BiquadFilter", { type: "highpass", frequency: 2500 }, c); env(c, t, .001, .3 * vel, 0, .02); hiss(t, .05, h, .3); },
    clap: ({ t, vel }) => { const g = node("Gain", { gain: 0 }), b = node("BiquadFilter", { type: "bandpass", frequency: 1900, Q: .7 }, g); send(g, { wet: .4 }); if (vel > .5) for (const d of [0, .011, .023]) { g.gain.setValueAtTime(.5 * vel, t + d); g.gain.exponentialRampToValueAtTime(.06, t + d + .01); } else g.gain.setValueAtTime(.5 * vel, t); const at = t + (vel > .5 ? .034 : .002); g.gain.linearRampToValueAtTime(.5 * vel, at); g.gain.exponentialRampToValueAtTime(.0001, at + (vel > .5 ? .24 : .09)); hiss(t, .4, b, .7); if (vel > .5) { const s = node("Gain", { gain: 0 }, bus); const e = env(s, t, .002, .22 * vel, .01, .12); osc("triangle", 190, t, e, s).frequency.exponentialRampToValueAtTime(140, t + .1); } },
    hat: ({ t, vel, pan }) => { const p = node("StereoPanner", { pan }, bus), g = node("Gain", { gain: 0 }, p), h = node("BiquadFilter", { type: "highpass", frequency: 8200, Q: .8 }, g); env(g, t, .001, .46 * vel, .004, vel > .4 ? .075 : .035); hiss(t, .14, h, (t * 7) % 2); },
    tick: ({ t, vel, pan }) => { const p = node("StereoPanner", { pan }), g = node("Gain", { gain: 0 }, p), b = node("BiquadFilter", { type: "bandpass", frequency: vel > .6 ? 2600 : 3800, Q: 9 }, g); send(p, { wet: .25 }); env(g, t, .001, 2.4 * vel, .002, .035); hiss(t, .06, b, (t * 5) % 2); },
    boom: ({ t, vel }) => { const g = node("Gain", { gain: 0 }, bus), end = env(g, t, .004, .5 * vel, .08, 1.5), o = osc("sine", 90, t, end, g); o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(34, t + .5); const n = node("Gain", { gain: 0 }), l = node("BiquadFilter", { type: "lowpass", frequency: 1200 }, n); send(n, { wet: .6 }); env(n, t, .003, .3 * vel, .02, .5); hiss(t, .6, l, .1); },
    crash: ({ t, vel }) => { const g = node("Gain", { gain: 0 }), h = node("BiquadFilter", { type: "highpass", frequency: 4200 }, g); send(g, { wet: .3 }); env(g, t, .002, .24 * vel, .03, 1.7); hiss(t, 1.9, h, .9); },
    riser: ({ t, dur, vel }) => { const g = node("Gain", { gain: 0 }), b = node("BiquadFilter", { type: "bandpass", Q: 1.1 }, g); send(g, { wet: .35 }); g.gain.setValueAtTime(.0005, t); g.gain.exponentialRampToValueAtTime(.26 * vel, t + dur - .02); g.gain.linearRampToValueAtTime(0, t + dur); b.frequency.setValueAtTime(350, t); b.frequency.exponentialRampToValueAtTime(7500, t + dur); hiss(t, dur, b, 0); const s = node("Gain", { gain: 0 }, g); s.gain.value = .12; for (const d of [-9, 9]) { const o = osc("sawtooth", f(62), t, t + dur, s, { detune: d }); o.frequency.setValueAtTime(f(62), t); o.frequency.exponentialRampToValueAtTime(f(86), t + dur); } },
    swell: ({ t, dur, chord, vel }) => { const g = node("Gain", { gain: 0 }), lp = node("BiquadFilter", { type: "lowpass", frequency: 600 }, g); send(g, { wet: .3 }); g.gain.setValueAtTime(.0005, t); g.gain.exponentialRampToValueAtTime(.09 * vel, t + dur - .015); g.gain.linearRampToValueAtTime(0, t + dur); lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(5200, t + dur); for (const m of chord) for (const [d, pan] of [[-8, -.6], [8, .6]]) osc("sawtooth", f(m), t, t + dur, node("StereoPanner", { pan }, lp), { detune: d }); },
  };
  for (const e of events) if (e.t < length - .01) play[e.kind](e);
  out.gain.setValueAtTime(1, length - 1.1); out.gain.linearRampToValueAtTime(0, length - .02);
  const mix = await ac.startRendering(); let peak = 0; for (let c = 0; c < 2; c++) for (const v of mix.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
  // AAC overshoots by almost 2 dB on the drops, so the peak stays well below full scale; this also lands near -14 LUFS.
  if (peak) for (let c = 0; c < 2; c++) { const x = mix.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] *= .68 / peak; }
  return mix;
};
