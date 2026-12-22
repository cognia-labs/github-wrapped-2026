// The share film: a vertical MP4 rendered frame by frame in the browser. Nothing is uploaded.
// Every cut falls on a downbeat of score.js, and the picture moves to the same data the music plays.
import { SKY, TAU, rgb } from "./sky.js";
import { facts, persona } from "./persona.js";
import { md, num } from "./chapters.js";
import { score, timeline, pulseAt } from "./score.js";
export const W = 1080, H = 1920;
/** `small` is for chats; `hd` is for video sites, which compress it again. */
export const SIZES = { small: { fps: 30, bitrate: 4_000_000 }, hd: { fps: 60, bitrate: 18_000_000 } };
// Short-video apps cover the top, the bottom and the lower right of the frame, so words stay inside this box.
export const SAFE = { left: 76, right: 888, top: 290, bottom: 1440 };
const PAD = SAFE.left, ROOM = SAFE.right - SAFE.left, INK = "#f3f4ff", SOFT = "#c6cdf3";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, out = (t) => 1 - (1 - clamp(t)) ** 4;
const pct = (x) => (x > 0 && x < .01 ? "不到 1%" : `${Math.round(x * 100)}%`);

/* ---------- time: shared with the score ---------- */
const REWIND = 1, EXPOSE = 4.9;
/** The year runs backwards for one second, then the shutter opens: position 0..1 at second t. */
export const exposed = (t) => { if (t < REWIND) return 1 - smooth(t / REWIND); return clamp((t - REWIND) / EXPOSE) ** 1.5; };
export const dayAt = (D, t) => clamp(D.first + (D.last + 12 - D.first) * exposed(t), D.first, D.last);
/** Flight through the year, 0..1 over the shot; it arrives early so the total can be read. */
export const FLY = (u) => 1 - (1 - clamp(u / .7)) ** 2.4;
/** Seconds the light needs to go once round the 24 hours. */
export const SWEEP = 3;
/** One meteor for each pull request merged elsewhere, up to fourteen, one per sixteenth note. */
export const meteors = (D) => Array.from({ length: Math.min(14, D.merged.n) }, (_, i) => ({ i, at: .75 + i * .125 }));

/* ---------- text ---------- */
const face = (size, font) => `${size}px ${font}, "PingFang SC", sans-serif`;
const fit = (g, s, size, font, max) => { g.font = face(size, font); while (size > 18 && g.measureText(s).width > max) g.font = face((size -= 2), font); return size; };
const text = (g, s, x, y, size, { font = "Smiley", color = INK, align = "left", max = ROOM, glow = 0, a = 1 } = {}) => {
  if (a <= .004) return; g.save(); g.globalAlpha *= a; g.textAlign = align; g.fillStyle = color; fit(g, s, size, font, max);
  if (glow) { g.shadowColor = `rgba(150,170,255,${glow})`; g.shadowBlur = 50; } g.fillText(s, x, y); g.restore();
};
/** Lines rise into place one after another. */
const line = (g, s, x, y, size, t, delay, o = {}) => { const a = out((t - delay) / .6); text(g, s, x, y + (1 - a) * 40, size, { ...o, a: a * (o.a ?? 1) }); };
/** Headlines land one character at a time, from slightly too large. */
const land = (g, s, x, y, size, t, delay, { align = "left", max = ROOM, color = INK, glow = .6, from = 1.7, each = .045 } = {}) => {
  g.save(); size = fit(g, s, size, "Smiley", max); const all = g.measureText(s).width; let left = align === "center" ? x - all / 2 : x, seen = "";
  g.textAlign = "left"; g.fillStyle = color; [...s].forEach((c, i) => {
    const a = out((t - delay - i * each) / .45), at = left + g.measureText(seen).width, w = g.measureText(c).width; seen += c; if (a <= .004) return;
    const k = 1 + (from - 1) * (1 - a), cx = at + w / 2, cy = y - size * .36; g.save(); g.globalAlpha *= Math.min(1, a * 1.2); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); g.shadowColor = `rgba(150,170,255,${glow + (1 - a)})`; g.shadowBlur = 40 + 60 * (1 - a); g.fillText(c, at, y); g.restore();
  }); g.restore(); return { x: left, w: all, size };
};
const metal = (g, x, w) => { const m = g.createLinearGradient(x, 0, x + w, 0); m.addColorStop(0, "#ffffff"); m.addColorStop(.35, "#bcd3ff"); m.addColorStop(.68, "#c7a9ff"); m.addColorStop(1, "#ffb98a"); return m; };
/** A band of light that crosses whatever `draw` paints, once. */
let foil;
const shine = (g, t, x0, x1, draw) => {
  if (t <= 0 || t >= 1 || typeof document === "undefined") return; foil ??= Object.assign(document.createElement("canvas"), { width: W, height: H }); const f = foil.getContext("2d"), x = x0 - 160 + (x1 - x0 + 320) * t;
  f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, W, H); draw(f); f.globalCompositeOperation = "source-in"; const b = f.createLinearGradient(x - 130, 0, x + 130, 70); b.addColorStop(0, "rgba(255,255,255,0)"); b.addColorStop(.5, "rgba(255,250,235,.85)"); b.addColorStop(1, "rgba(255,255,255,0)"); f.fillStyle = b; f.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = "lighter"; g.drawImage(foil, 0, 0); g.restore();
};
/** A soft shade between the sky and small text. */
const shade = (g, y0, y1, strength, color = "10,16,62") => { const s = g.createLinearGradient(0, y0, 0, y1), mid = (n) => `rgba(${color},${n})`; s.addColorStop(0, mid(0)); s.addColorStop(.3, mid(strength)); s.addColorStop(.75, mid(strength)); s.addColorStop(1, mid(0)); g.fillStyle = s; g.fillRect(0, y0, W, y1 - y0); };

/* ---------- shots ---------- */
const DIAL = .33, HUB = .345, SHORE = 1690;
/** kind names the shot for the score. move(t) bends the scene over time, back() paints behind the hills, draw() on top. */
export const shots = (D, card) => {
  const f = facts(D), P = persona(D, f), span = D.last - D.first + 1, list = [], timed = D.points.length >= 20;
  const base = { hz: .12, len: .3, alpha: 1, dial: 0, lab: 0, ridge: .5, hour: 0, day: 0, type: 0, sky: SKY.night, near: ["#16205a", "#0a1138"], far: ["#2f3d86", "#1d2a66"], rim: .3, aurora: 0, milky: .6, veil: 0, veilW: 3, turn: 0, tun: 0, cam: 0, twist: 0, sweep: 2, unlit: 1, rays: 0, aber: 0 };
  const add = (kind, dur, scene, parts) => { const s = { ...base, ...scene }; list.push({ kind, dur, scene: { ...s, near: s.near.map(rgb), far: s.far.map(rgb) }, ...parts }); };
  let run = 0; const total = D.days.map((n) => (run += n));
  const cover = (g, a) => { if (a <= .004) return; text(g, `${D.year}`, PAD - 10, 1330, 380, { glow: .8, a }); text(g, D.name, PAD, 1430, 80, { color: SOFT, a }); };
  const stamp = (g, d, a = 1) => { shade(g, 170, 560, .4 * a); text(g, md(D.year, d), PAD, 370, 96, { glow: .8, a }); text(g, `第 ${num(Math.max(1, total[d]))} 次${D.unit}`, PAD, 436, 40, { font: "NotoSC", color: SOFT, a }); };

  add("open", 6, { cx: .56, cy: .3, R: 1.06, len: .32, alpha: .66, hz: .42, ridge: 1.02, sky: SKY.dusk, far: ["#5a4a94", "#2b2c6c"], near: ["#1c2560", "#0a1138"], rim: .8, milky: .8 }, {
    move: (t) => ({ turn: -(1 - exposed(t)) * 1.5, R: 1.06 * (1 + .05 * smooth((t - 1) / 5)), rays: .5 * smooth((t - 4) / 2) }),
    draw: (g, t) => {
      cover(g, 1 - smooth((t - .6) / .4)); stamp(g, Math.floor(dayAt(D, t)));
      land(g, "快门开了", PAD - 6, 1264, 176, t, 1.15); land(g, `${span} 天`, PAD - 6, 1424, 176, t, 1.5);
    },
  });
  add("drop", 4, { cx: .5, cy: .285, R: 1.1, len: .5, alpha: .8, sky: SKY.deep, milky: .9, ridge: .33, tun: 1, twist: .16, rays: .9, aber: .006 }, {
    cut: .55, warp: 0, move: (t) => ({ cam: -1.6 + 14.4 * FLY(t / 4) + t * .22, turn: .12 * t }),
    // A ring for the start of every month, so the flight can be read as time.
    back: (g, t, s) => { for (let m = 0; m < 12; m++) { const day = (Date.UTC(D.year, m, 1) - Date.UTC(D.year, 0, 1)) / 864e5, z = ((day - D.first) / span) * 18 - s.cam; if (day < D.first - 31 || day > D.last || z < .16 || z > 9) continue;
      const r = (.34 * W * 1.05) / z, a = s.tun * smooth((z - .16) * 2.5) * Math.exp(-z * .42) * .75, x = s.cx * W, y = s.cy * H; g.save(); g.globalAlpha *= a; g.strokeStyle = "#cfd8ff"; g.lineWidth = clamp(2.4 / z, 1, 6); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); text(g, `${m + 1} 月`, x + r * .72, y - r * .74, clamp(64 / z, 14, 150), { max: 400 }); g.restore(); } },
    draw: (g, t) => {
      const whole = total[D.last] || 1, n = Math.round(D.total.contributions * clamp(total[Math.floor(D.first + (D.last - D.first) * FLY(t / 4))] / whole)), done = FLY(t / 4) >= 1, s = num(done ? D.total.contributions : n);
      shade(g, 700, 1560, .5); line(g, "这一年，一共点亮了", PAD, 826, 76, t, .05); const size = 286; line(g, s, PAD - 10, 1062, size, t, .1, { color: metal(g, PAD, 720), glow: .6 }); shine(g, (t - 2.85) / .8, PAD, 860, (c) => text(c, s, PAD - 10, 1062, size, { color: "#fff" })); line(g, "次贡献", PAD, 1180, 52, t, .25);
      [["提交", D.total.commits], ["PR", D.total.prs], ["Issue", D.total.issues], ["代码评审", D.total.reviews], ["新仓库", D.total.newRepos], ["活跃天数", f.active]].filter(([, v]) => v).slice(0, 6).forEach(([k, v], i) => { const x = PAD + (i % 3) * 276, y = 1256 + Math.floor(i / 3) * 120, at = .5 + i * .25; line(g, k, x, y, 28, t, at, { font: "NotoSC", color: SOFT }); line(g, num(v), x, y + 62, 66, t, at, { max: 250 }); });
    },
  });
  if (timed) { const hi = D.hours.indexOf(Math.max(...D.hours)), late = f.nightShare >= .1, dark = f.nightShare > 0 && f.nightShare < .01, slots = Array(144).fill(0), crown = [];
    // Commits in every ten minutes of the day, lightly smoothed, as rays around the dial.
    for (const [, m] of D.points) slots[Math.floor(m / 10) % 144]++; for (let i = 0; i < 144; i++) crown.push((slots[(i + 143) % 144] + 2 * slots[i] + slots[(i + 1) % 144]) / 4); const most = Math.max(...crown); crown.forEach((n, i) => (crown[i] = n / most));
    add("clock", 4, { cx: .5, cy: HUB, R: DIAL, dial: 1, lab: 484, len: .09, ridge: .28, alpha: 1.05 }, {
      warp: 0, move: (t) => ({ sweep: t < SWEEP ? t / SWEEP : 1 + (t - SWEEP), unlit: .07, hour: late ? smooth((t - SWEEP) / .5) : 0 }),
      back: (g, t, s) => { const x = W * s.cx, y = H * s.cy, r0 = DIAL * W + 14, now = (t / SWEEP) * 24;
        g.save(); g.globalCompositeOperation = "lighter"; g.lineWidth = 7; for (let i = 0; i < 144; i++) { const h = i / 6, a = out((now - h) / 1.6); if (a <= 0 || !crown[i]) continue; const at = ((i + .5) / 144) * TAU - TAU / 4, len = 10 + 76 * crown[i] * a, hot = Math.exp(-Math.max(0, now - h) * .9), gold = late ? h < 6 : Math.floor(h) === hi, c = Math.cos(at), n = Math.sin(at), ray = g.createLinearGradient(x + c * r0, y + n * r0, x + c * (r0 + len), y + n * (r0 + len));
          ray.addColorStop(0, gold ? "rgba(255,214,150,.95)" : "rgba(130,165,255,.8)"); ray.addColorStop(1, gold ? "rgba(255,150,90,.12)" : "rgba(150,110,255,.1)"); g.globalAlpha = s.dial; g.strokeStyle = ray; g.beginPath(); g.moveTo(x + c * r0, y + n * r0); g.lineTo(x + c * (r0 + len), y + n * (r0 + len)); g.stroke(); if (hot > .05) { g.globalAlpha = s.dial * hot; g.strokeStyle = "#fff3da"; g.stroke(); } }
        if (now < 24) { const a = (now / 24) * TAU - TAU / 4, m = g.createLinearGradient(x, y, x + Math.cos(a) * (r0 + 90), y + Math.sin(a) * (r0 + 90)); m.addColorStop(0, "rgba(255,240,210,0)"); m.addColorStop(1, "rgba(255,240,210,.9)"); g.globalAlpha = 1; g.strokeStyle = m; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (r0 + 90), y + Math.sin(a) * (r0 + 90)); g.stroke(); } g.restore(); },
      draw: (g, t) => { land(g, late ? "零点以后还亮着" : `${hi} 点的光最密`, PAD, 1290, 116, t, .1); line(g, `0 点到 6 点之间的提交${dark ? "" : "占 "}${pct(f.nightShare)}`, PAD, 1366, 42, t, .75, { font: "NotoSC" }); line(g, `最亮的是 ${hi} 点，${D.sampled ? `占 ${pct(D.hours[hi] / f.timed)}` : `${num(D.hours[hi])} 次`}`, PAD, 1430, 42, t, 1, { font: "NotoSC" }); },
    }); }
  const share = .07 + .93 * ((f.topDay - D.first + .4) / span), ring = Math.min(1.35, DIAL / share);
  if (f.all) add("ring", 4, { cx: .5, cy: HUB, R: ring, dial: timed ? 1 : 0, lab: DIAL * W + 62, len: .24, ridge: .28, day: timed ? 1 : 0, alpha: 1.1, rays: .35 }, {
    cut: .8, warp: 0, move: (t) => ({ R: ring * (1 + .025 * t), lab: DIAL * W * (1 + .025 * t) + 62, ...(timed ? { sweep: t < 2 ? t / 2 : 1 + (t - 2), unlit: .35 } : {}) }),
    draw: (g, t) => { const n = D.days[f.topDay]; shade(g, 1060, 1500, .5, "14,26,86"); line(g, "全年最亮的一圈", PAD, 1180, 42, t, .1, { font: "NotoSC", color: SOFT }); const s = `${md(D.year, f.topDay)}，${num(Math.round(n * out(t / 1.9)))} 次`; line(g, s, PAD, 1312, 126, t, .1, { glow: .6 }); shine(g, (t - 2) / .7, PAD, 860, (c) => text(c, s, PAD, 1312, 126, { color: "#fff" })); if (f.streak > 2) line(g, `最长连续 ${f.streak} 天，没有熄灭`, PAD, 1396, 46, t, 2, { font: "NotoSC" }); },
  });
  if (D.repoCount) { const falls = meteors(D); add("flow", 4, { cx: .16, cy: .06, R: 1.75, len: .8, alpha: .42, sky: SKY.deep, milky: 1, ridge: .52, rim: .6, aber: .0022 }, {
    warp: 1, move: (t) => ({ turn: .2 * t, cx: .16 + .05 * t, R: 1.75 + .06 * t }),
    back: (g, t) => { g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; for (const { i, at } of falls) { const k = (t - at) / .75; if (k <= 0 || k > 1.6) continue; const x1 = 110 + ((i * 397) % 860), y1 = 1330 + ((i * 71) % 90), x0 = x1 + 620, y0 = y1 - 1350, p = Math.min(1, k) ** 1.4, q = Math.max(0, p - .42), a = k < 1 ? Math.min(1, k * 5) : 1 - (k - 1) / .6, X = x0 + (x1 - x0) * p, Y = y0 + (y1 - y0) * p, X2 = x0 + (x1 - x0) * q, Y2 = y0 + (y1 - y0) * q;
      if (k < 1) { const m = g.createLinearGradient(X2, Y2, X, Y); m.addColorStop(0, "rgba(120,150,255,0)"); m.addColorStop(.7, "rgba(170,190,255,.45)"); m.addColorStop(1, "rgba(255,248,232,1)"); g.globalAlpha = a; g.fillStyle = m; g.beginPath(); g.moveTo(X2, Y2); g.lineTo(X - 6, Y - 3); g.lineTo(X + 6, Y + 3); g.fill(); }
      const r = k < 1 ? 26 : 60 + 130 * (k - 1), b = g.createRadialGradient(X, Y, 0, X, Y, r); b.addColorStop(0, "rgba(255,246,226,1)"); b.addColorStop(.25, "rgba(255,226,190,.5)"); b.addColorStop(1, "rgba(150,170,255,0)"); g.globalAlpha = a * (k < 1 ? 1 : .8); g.fillStyle = b; g.fillRect(X - r, Y - r, r * 2, r * 2); } g.restore(); },
    draw: (g, t) => { const all = D.langs.reduce((s, l) => s + l.n, 0); let y = 470; shade(g, 330, 1300, .34);
      if (D.langs[0]) { line(g, "写得最多的是", PAD, y, 48, t, .05, { font: "NotoSC", color: SOFT }); const s = D.langs[0].name; line(g, s, PAD - 6, y + 186, 210, t, .1, { color: metal(g, PAD, 860), glow: .6 }); shine(g, (t - 1.1) / .7, PAD, 880, (c) => text(c, s, PAD - 6, y + 186, 210, { color: "#fff" }));
        let x = PAD; const wide = ROOM * out((t - .25) / .9); g.save(); g.globalAlpha *= out((t - .2) / .5); for (const l of D.langs) { const w = Math.max(3, (l.n / all) * wide); g.fillStyle = l.color; g.shadowColor = l.color; g.shadowBlur = 30; g.fillRect(x, y + 246, w, 22); x += w; } g.restore(); y += 450; }
      land(g, `${num(D.repoCount)} 个仓库`, PAD, y, 124, t, .5); if (D.merged.n) line(g, `${num(D.merged.n)} 个 PR 落进了别人的仓库`, PAD, y + 88, 48, t, .75, { font: "NotoSC" }); },
  }); }
  add("title", 4, { cx: .5, cy: .38, R: .98, alpha: .15, len: .7, sky: SKY.aurora, aurora: 1.25, milky: .4, ridge: .27, rim: .6, hz: .22, far: ["#1f6b7a", "#123a5c"], near: ["#123050", "#071027"], rays: .8 }, {
    cut: .2, warp: 0, move: (t) => ({ turn: .1 * t, R: .98 + .05 * t, alpha: .15 + .12 * Math.exp(-t * 3), aurora: 1.25 + .7 * Math.exp(-t * 2.4), rays: .5 + .8 * Math.exp(-t * 3) }),
    draw: (g, t, pulse) => { const c = { align: "center" }, k = 1 + .02 * pulse; shade(g, 440, 1480, .42, "6,20,58"); line(g, `${D.year} 年的 ${D.name} 是`, W / 2, 580, 54, t, 0, { ...c, font: "NotoSC" });
      g.save(); g.translate(W / 2, 780); g.scale(k, k); g.translate(-W / 2, -780); land(g, P.name, W / 2, 880, 310, t, 0, { align: "center", glow: .95, max: 940, from: 1.6, each: .05 }); g.restore(); shine(g, (t - .9) / .8, 80, 1000, (o) => text(o, P.name, W / 2, 880, 310, { ...c, color: "#fff", max: 940 })); line(g, P.why, W / 2, 984, 50, t, .5, { ...c, font: "NotoSC", max: 900 });
      P.badges.slice(0, 3).forEach((b, i) => { const at = 1 + i * .5; land(g, b.name, W / 2, 1120 + i * 134, 66, t, at, { align: "center", from: 1.4, max: 680 }); line(g, b.why, W / 2, 1168 + i * 134, 32, t, at + .1, { ...c, font: "NotoSC", color: "#cdeef0", max: 690 }); }); },
  });
  add("end", 4, { cx: .5, cy: .1, R: 1.3, alpha: 0, len: .6, milky: .2, ridge: .28, sky: SKY.dawn, far: ["#c3c5ea", "#a9b4dc"], near: ["#7c8cc8", "#5568a8"], rim: .2 }, {
    cut: .9, warp: .6, cover: (g, a) => { cover(g, a); stamp(g, D.last, a); }, move: (t) => ({ hz: .16 + .06 * t, cy: .1, turn: .1 * t }),
    draw: (g, t) => { const gone = smooth((t - 3.25) / .28), a = out(t / .9), w = 700 * (.9 + .1 * a) * (1 + .008 * t + .5 * gone), h = (w * 4) / 3, x = (W - w) / 2, y = 262 + (1 - a) * 420 - (h - 949) / 2 + 5 * Math.sin(t * 1.6);
      g.save(); g.globalAlpha *= Math.min(1, a * 1.3) * (1 - gone); g.translate(W / 2, y + h / 2); g.rotate(-.05 * (1 - a)); g.translate(-W / 2, -y - h / 2); g.shadowColor = "rgba(50,40,110,.5)"; g.shadowBlur = 90; g.shadowOffsetY = 40; g.beginPath(); g.roundRect(x, y, w, h, 32); g.fillStyle = "#141f57"; g.fill(); g.shadowColor = "transparent"; g.clip(); if (card) g.drawImage(card, x, y, w, h);
      const q = (t - 1) / .9; if (q > 0 && q < 1) { const s = x - 300 + (w + 600) * q, b = g.createLinearGradient(s - 150, y, s + 150, y + 160); b.addColorStop(0, "rgba(255,255,255,0)"); b.addColorStop(.5, "rgba(255,255,255,.32)"); b.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = b; g.fillRect(x, y, w, h); } g.restore();
      const c = { align: "center", color: "#13204f", a: 1 - gone, max: 700 }; line(g, "输入用户名，看看你的夜空", W / 2, 1346, 64, t, .5, c); line(g, "2026.cognia.cn", W / 2, 1430, 56, t, .75, { ...c, font: "NotoSC" }); },
  });
  return list;
};

/** Still water: everything above the shore, upside down, squeezed to half its height and broken by slow ripples. */
let pond;
const lake = (g, from, t, s, pulse) => {
  const h = H - SHORE; pond ??= Object.assign(document.createElement("canvas"), { width: W, height: h }); const p = pond.getContext("2d", { alpha: false }); p.setTransform(1, 0, 0, -1, 0, h); p.drawImage(from, 0, SHORE - h * 2.6, W, h * 2.6, 0, 0, W, h);
  for (let y = 0, n = 0; y < h; n++) { const step = 5 + y * .06, k = y / h, dx = (Math.sin(t * 1.7 + n * .9) + .6 * Math.sin(t * 2.9 - n * 1.7)) * (1.5 + 13 * k), src = clamp(y + Math.sin(t * 2.2 + n * 1.3) * (1 + 7 * k), 0, h - step); g.drawImage(pond, 0, src, W, step, dx - 20, SHORE + y, W + 40, step + 1); y += step; }
  const dusk = g.createLinearGradient(0, SHORE, 0, H), c = s.near[1].map((v) => Math.round(v * 255)); dusk.addColorStop(0, `rgba(${c},.28)`); dusk.addColorStop(1, `rgba(${c},.82)`); g.fillStyle = dusk; g.fillRect(0, SHORE, W, h);
  const edge = g.createLinearGradient(0, 0, W, 0); edge.addColorStop(0, "rgba(220,225,255,0)"); edge.addColorStop(.5, `rgba(220,225,255,${.3 + .3 * pulse})`); edge.addColorStop(1, "rgba(220,225,255,0)"); g.fillStyle = edge; g.fillRect(0, SHORE - 1, W, 2);
};

/* ---------- camera ---------- */
const mix = (a, b, k) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], k)) : typeof a === "number" ? a + (b - a) * k : a;
const sceneAt = (shot, t) => ({ ...shot.scene, ...shot.move?.(t) }), css = (c) => `rgb(${c.map((x) => Math.round(clamp(x) * 255)).join(" ")})`;
const LOOP = .75;
/** Everything the picture needs at second t. `pulse` is the strength of the last kick. */
export const frameAt = (list, D, t, pulse = 0) => {
  let i = 0, start = 0; while (i < list.length - 1 && t >= start + list[i].dur) start += list[i++].dur;
  const now = list[i], local = t - start, cut = now.cut ?? .7, x = i ? clamp(local / cut) : 1, k = now.kind === "end" ? smooth(x) : 1 - (1 - x) ** 3, to = sceneAt(now, local); let s = to;
  if (k < 1) { const from = sceneAt(list[i - 1], list[i - 1].dur + local); s = {}; for (const key in to) s[key] = mix(from[key], to[key], k);
    // The light on the dial belongs to one shot, and the tunnel keeps its depth while it opens or closes.
    s.sweep = to.sweep; if (!to.tun) { s.cam = from.cam; s.twist = from.twist; } else if (!from.tun) { s.cam = to.cam; s.twist = to.twist; } }
  // The last shot turns into the first frame, so the film loops without a seam.
  const back = now.kind === "end" ? smooth((local - now.dur + LOOP) / (LOOP - .08)) : 0; if (back) { const first = sceneAt(list[0], 0); s = Object.fromEntries(Object.keys(s).map((key) => [key, mix(s[key], first[key], back)])); }
  // Stretching the trails at a cut spreads the same light, so the frame does not flash white.
  const warp = i ? (now.warp ?? .8) * Math.sin(Math.PI * clamp(local / cut)) ** 2 : 0; s.alpha *= s.len / (s.len + warp); s.R *= 1 + .012 * pulse;
  const hit = { drop: 1, title: 1.2, flow: .35, end: .25 }[now.kind] ?? 0, dim = list[i + 1]?.kind === "title" ? smooth((local - now.dur + .5) / .3) : now.kind === "title" ? 1 - clamp(local / .1) : 0;
  return { i, local, scene: s, back, dim, fade: now.kind === "end" ? 1 : clamp((now.dur - local) / .22), reveal: i ? D.last + 12 : D.first + (D.last + 12 - D.first) * exposed(t), rot: s.turn, warp,
    shock: [.5, now.kind === "title" ? 1 - 780 / H : 1 - s.cy, local * 1.25], shockA: hit * Math.exp(-local * 2.1) * clamp(1.6 - local), flash: hit * .3 * Math.exp(-local * 9) };
};

/**
 * Renders the film. sky(scene, state, w, h, dpr) draws and returns the WebGL canvas.
 * Returns { blob, silent, length } or throws "unsupported"; stops with "cancelled" when signal aborts.
 */
export const makeFilm = async ({ D, ridge, card, sky, onProgress = () => {}, signal, size = "small" }) => {
  if (!("VideoEncoder" in window)) throw new Error("unsupported");
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, Quality, canEncodeVideo, canEncodeAudio } = await import("./vendor/mux.js");
  const { fps, bitrate } = SIZES[size], quality = new Quality({ bitrate }), sound = new Quality({ bitrate: size === "hd" ? 256_000 : 160_000 });
  if (!(await canEncodeVideo("avc", { width: W, height: H, quality, frameRate: fps }))) throw new Error("unsupported");
  await Promise.all([document.fonts.load("100px Smiley", "快门开了 2026"), document.fonts.load("40px NotoSC", "提交")]);
  const list = shots(D, card), length = list.reduce((s, x) => s + x.dur, 0), frames = Math.round(length * fps), beats = timeline(D, list);
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = canvas.getContext("2d", { alpha: false });
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: "avc", quality, keyFrameInterval: 2 }); output.addVideoTrack(video, { frameRate: fps });
  const hasSound = "AudioEncoder" in window && (await canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: 48000, quality: sound }));
  const audio = hasSound ? new AudioBufferSource({ codec: "aac", quality: sound }) : null; if (audio) output.addAudioTrack(audio);
  const top = facts(D).topDay, hills = { near: [new Path2D(ridge.near.area), new Path2D(ridge.near.line)], far: [new Path2D(ridge.far.area), new Path2D(ridge.far.line)] };
  // A message channel yields to the page without the one-second throttle timers get in a background tab.
  const { port1, port2 } = new MessageChannel(), breathe = () => new Promise((ok) => { port1.onmessage = ok; port2.postMessage(0); });
  try {
    await output.start(); const music = audio && score(D, list, length); music?.catch(() => {});
    for (let n = 0; n < frames; n++) {
      if (signal?.aborted) throw new Error("cancelled");
      const t = n / fps, pulse = pulseAt(beats, t), F = frameAt(list, D, t, pulse), s = F.scene, shot = list[F.i];
      g.globalAlpha = 1; g.drawImage(sky(s, { reveal: F.reveal, rot: F.rot, warp: F.warp, time: t + 3, day: top, pulse, shock: F.shock, shockA: F.shockA }, W, H, 1.7), 0, 0, W, H);
      if (s.dial > .01) for (let h = 0; h < 24; h += 6) { const a = (h / 24) * TAU, x = s.cx * W + Math.sin(a) * s.lab, y = s.cy * H - Math.cos(a) * s.lab; text(g, `${h} 点`, clamp(x, 44, W - 44), y + 10, 30, { font: "NotoSC", color: SOFT, align: "center", a: s.dial }); }
      g.save(); g.globalAlpha = F.fade; shot.back?.(g, F.local, s); g.restore();
      // The hills are wider than the frame and slide at different speeds.
      const rh = 760 * s.ridge, wide = W * 1.16, sway = Math.sin((t / length) * TAU);
      for (const [key, edge, reach] of [["far", .35, 26], ["near", .28, 74]]) {
        const x = (W - wide) / 2 + sway * reach, c = s[key]; g.save(); g.translate(x, SHORE - rh); g.scale(wide / 1000, rh / 100); const fill = g.createLinearGradient(0, 8, 0, 60); fill.addColorStop(0, css(c[0])); fill.addColorStop(1, css(c[1])); g.fillStyle = fill; g.fill(hills[key][0]); g.restore();
        g.save(); const p = new Path2D(); p.addPath(hills[key][1], new DOMMatrix([wide / 1000, 0, 0, rh / 100, x, SHORE - rh])); g.strokeStyle = "#e9dcff"; g.globalAlpha = s.rim * edge; g.lineWidth = 2; g.stroke(p); g.restore();
        if (key === "far") { const m = g.createLinearGradient(0, SHORE - rh * .8, 0, SHORE), low = s.sky[2].map((v) => Math.round(v * 255)); m.addColorStop(0, `rgba(${low},0)`); m.addColorStop(1, `rgba(${low},.34)`); g.fillStyle = m; g.fillRect(0, SHORE - rh * .8, W, rh * .8); }
      }
      lake(g, canvas, t, s, pulse);
      if (F.dim > .004) { g.globalAlpha = F.dim * .94; g.fillStyle = "#04081f"; g.fillRect(0, 0, W, H); }
      // The words drift a little, so no shot ever stands still.
      const near = 1 + .018 * (F.local / shot.dur); g.save(); g.globalAlpha = F.fade; g.translate(PAD, 900); g.scale(near, near); g.translate(-PAD, -900); if (shot.kind === "title" || shot.kind === "end") g.setTransform(1, 0, 0, 1, 0, 0); shot.draw(g, F.local, pulse); g.restore();
      if (F.back > .5) shot.cover?.(g, (F.back - .5) * 2); if (F.flash > .004) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = F.flash; g.fillStyle = "#aebcff"; g.fillRect(0, 0, W, H); g.restore(); }
      await video.add(t, 1 / fps); if (n % 3 === 0) { onProgress(n / frames); await breathe(); }
    }
    if (audio) await audio.add(await music); await output.finalize(); return { blob: new Blob([output.target.buffer], { type: "video/mp4" }), silent: !audio, length };
  } catch (e) { if (output.state !== "finalized") await output.cancel().catch(() => {}); throw e; }
};
