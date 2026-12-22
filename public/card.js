// The share card: the whole year as one complete dial, the earned title, and the four numbers people ask about.
import { SKY, TAU, rgb } from "./sky.js";
import { facts, persona } from "./persona.js";
import { md, num } from "./chapters.js";
const W = 1080, H = 1440;
const LOOK = {
  dusk: { sky: SKY.dusk, hz: .3, far: ["#6a539c", "#2f2f72"], near: ["#232c6b", "#0a1138"], aurora: 0, ink: "#f3f4ff", soft: "#c6cdf3" },
  aurora: { sky: SKY.aurora, hz: .22, far: ["#23788a", "#123f62"], near: ["#143555", "#060e24"], aurora: 1, ink: "#effcff", soft: "#a9dbe0" },
  dawn: { sky: ["#24407f", "#8d86c4", "#ffb48e"].map(rgb), hz: .3, far: ["#c78fae", "#6b5b9c"], near: ["#4d4a8c", "#1c2258"], aurora: 0, ink: "#fff7f2", soft: "#f0d6dc" },
};
const face = async (login) => {
  const img = new Image(); img.crossOrigin = "anonymous"; img.src = `https://avatars.githubusercontent.com/${login}?s=240`;
  try { await Promise.race([img.decode(), new Promise((_, no) => setTimeout(no, 4000))]); return img; } catch { return null; }
};
let avatar;
/** render(scene, w, h, dpr) must draw the sky and return a drawable of that size. */
export const drawCard = async (D, ridge, render, look = "dusk", scale = 1.5) => {
  const L = LOOK[look], f = facts(D), P = persona(D, f);
  await Promise.all([document.fonts.load("100px Smiley", "不落星 2026"), document.fonts.load("30px NotoSC", "提交")]);
  avatar ??= face(D.login); const img = await avatar;
  const c = Object.assign(document.createElement("canvas"), { width: W * scale, height: H * scale }), g = c.getContext("2d");
  const cy = 610, R = 400;
  g.drawImage(render({ cx: .5, cy: cy / H, R: R / W, len: .3, alpha: .58, hour: 0, day: 0, type: 0, hz: L.hz, sky: L.sky, aurora: L.aurora, milky: .8 }, c.width, c.height, 1.15 * scale), 0, 0);
  g.scale(scale, scale);
  const text = (s, x, y, size, { font = "NotoSC", color = L.ink, align = "left", max } = {}) => {
    g.textAlign = align; g.fillStyle = color; g.font = `${size}px ${font}, "PingFang SC", sans-serif`;
    if (max) while (size > 16 && g.measureText(s).width > max) g.font = `${(size -= 2)}px ${font}, "PingFang SC", sans-serif`;
    g.fillText(s, x, y);
  };
  for (let h = 0; h < 24; h++) { const a = (h / 24) * TAU, r = R + 16, k = h % 6 ? 5 : 11; g.strokeStyle = L.soft; g.globalAlpha = h % 6 ? .45 : .95; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 + Math.sin(a) * r, cy - Math.cos(a) * r); g.lineTo(W / 2 + Math.sin(a) * (r + k), cy - Math.cos(a) * (r + k)); g.stroke(); }
  g.globalAlpha = 1; text("0 点", W / 2, cy - R - 38, 22, { color: L.soft, align: "center" });
  text("6 点", W / 2 + R + 38, cy + 8, 22, { color: L.soft }); text("18 点", W / 2 - R - 38, cy + 8, 22, { color: L.soft, align: "right" });
  const rh = 540;
  for (const [d, [a, b], rim] of [[ridge.far, L.far, .35], [ridge.near, L.near, .7]]) {
    g.save(); g.translate(0, H - rh); g.scale(W / 1000, rh / 100); const fill = g.createLinearGradient(0, 10, 0, 62); fill.addColorStop(0, a); fill.addColorStop(1, b); g.fillStyle = fill; g.fill(new Path2D(d.area));
    g.restore(); g.save(); g.translate(0, H - rh); const p = new Path2D(); p.addPath(new Path2D(d.line), new DOMMatrix([W / 1000, 0, 0, rh / 100, 0, 0])); g.strokeStyle = L.ink; g.globalAlpha = rim * .6; g.lineWidth = 1.5; g.stroke(p); g.restore();
  }
  if (img) { g.save(); g.beginPath(); g.arc(104, 100, 40, 0, TAU); g.clip(); g.drawImage(img, 64, 60, 80, 80); g.restore(); g.strokeStyle = L.ink; g.lineWidth = 2; g.beginPath(); g.arc(104, 100, 42, 0, TAU); g.stroke(); }
  const x = img ? 166 : 64; text(D.name, x, 96, 44, { font: "Smiley", max: 600 }); text(`@${D.login}`, x, 132, 24, { color: L.soft, max: 600 });
  text(String(D.year), W - 64, 124, 84, { font: "Smiley", align: "right" });
  g.shadowColor = L.near[1]; g.shadowBlur = 30; text(P.name, 58, 1190, 176, { font: "Smiley" }); g.shadowBlur = 14; text(P.why, 64, 1240, 30, { max: 950 }); g.shadowBlur = 0;
  const cells = [[num(D.total.commits), "次提交"], [`${f.active} 天`, "有记录"], [`${num(D.days[f.topDay] ?? 0)} 次`, md(D.year, f.topDay)], D.langs[0] ? [D.langs[0].name, "最常用的语言"] : [`${D.repoCount} 个`, "仓库"]];
  cells.forEach(([v, k], i) => { const cx = 64 + i * 244; text(v, cx, 1332, 52, { font: "Smiley", max: 222 }); text(k, cx, 1366, 22, { color: L.soft }); });
  text(`2026.cognia.cn/${D.login}`, 64, 1412, 20, { color: L.soft });
  text("每道光是一次提交，角度是时刻，半径是日期", W - 64, 1412, 20, { color: L.soft, align: "right" });
  return c;
};
