import { createSky, rgb, SKY, TAU } from "./sky.js";
import { chapters, lookupForm, md, num, TYPE_INFO } from "./chapters.js";
import { drawCard } from "./card.js";
const OWNER = "MaxQian888", $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const login = decodeURIComponent(location.pathname.slice(1)).replace(/\/$/, "") || OWNER, own = login.toLowerCase() === OWNER.toLowerCase();
const main = $("main");

/* ---------- looking someone up ---------- */
const ready = fetch("/api/ready").then((r) => r.json()).then((r) => r.ready, () => false);
const forms = () => ready.then((ok) => { for (const f of $$(".lookup")) {
  f.hidden = !ok;
  f.addEventListener("submit", (e) => { e.preventDefault(); const v = f.login.value.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").replace(/^@|\/.*$/g, "");
    if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(v)) { f.querySelector(".hint").textContent = "用户名只包含字母、数字和连字符，例如 torvalds。"; return; } location.href = `/${v}`; });
} });
const FAILED = {
  missing: ["找不到这颗星", `GitHub 上没有叫 ${login} 的个人账号。组织账号暂时看不了，检查一下拼写再试。`], slow: ["慢一点", "一分钟里查得太多了，等一分钟再试。"],
  busy: ["云层有点厚", "GitHub 暂时没有返回数据，过几分钟刷新这个页面。"], off: ["望远镜还没装好", "查询别人的功能还没有开通。"], invalid: ["这不像用户名", "用户名只包含字母、数字和连字符，例如 torvalds。"],
};
const load = async () => {
  if (own) return (await fetch("/data.json")).json();
  $("#loader p").textContent = `正在收集 ${login} 这一年的星光，大约需要 10 秒`;
  const res = await fetch(`/api/u/${encodeURIComponent(login)}`), body = await res.json().catch(() => ({ error: "busy" }));
  if (!res.ok) throw new Error(body.error); return body;
};
let D;
try { D = await load(); } catch (e) {
  const [title, text] = FAILED[e.message] ?? FAILED.busy; document.title = title;
  const box = document.createElement("section"); box.className = "error"; box.innerHTML = `<div class="page"><div class="text"><h1></h1><p></p>${lookupForm("q0")}<p><a href="/">回到 Max Qian 的星轨</a></p></div></div>`;
  box.querySelector("h1").textContent = title; box.querySelector("p").textContent = text; main.append(box); document.body.classList.remove("loading"); await forms(); throw e;
}

/* ---------- page ---------- */
document.title = `${D.name} 的 ${D.year} 星轨`; const who = $("#who"); who.textContent = D.login; who.href = `https://github.com/${D.login}`;
const story = chapters(D, innerWidth <= 900);
main.innerHTML = story.map((c) => `<section id="s-${c.id}" class="${c.cls}"><div class="page">${c.id === "share" ? c.html : `<div class="text">${c.html}</div>`}</div></section>`).join("");
for (const h of $$("main h1, main h2")) if (h.textContent && !h.id) { // titles light up character by character
  const text = h.textContent; h.setAttribute("aria-label", text); h.textContent = "";
  (text.match(/[A-Za-z0-9.,%+#'-]+|\s|./gu) ?? []).forEach((ch, i) => { if (/\s/.test(ch)) return h.append(" "); const s = document.createElement("span"); s.className = "ch"; s.ariaHidden = "true"; s.style.setProperty("--c", i); s.textContent = ch; h.append(s); });
}
document.body.classList.remove("loading"); forms(); $("#play").hidden = false;

/* ---------- ridge line ---------- */
const FIRST = D.first, LAST = D.last, N = Math.max(1, LAST - FIRST), LIFT = 40, RISE = 46;
const smooth = (n) => D.days.slice(FIRST, LAST + 1).map((_, i) => { const w = D.days.slice(Math.max(FIRST, FIRST + i - n), Math.min(LAST, FIRST + i + n) + 1); return w.reduce((a, b) => a + b, 0) / w.length; });
const trace = (v, k, lift) => { const max = Math.max(...v) || 1, pts = v.map((y, i) => `${((i / N) * 1000).toFixed(1)} ${(100 - lift - (y / max) * k).toFixed(2)}`).join("L"); return { area: `M0 100L${pts}L1000 100Z`, line: `M${pts}` }; };
const nearV = smooth(3), nearMax = Math.max(...nearV) || 1, ridge = { near: trace(nearV, RISE, LIFT), far: trace(smooth(10), 40, 56) };
for (const k of ["near", "far"]) { $(`#${k}`).setAttribute("d", ridge[k].area); $(`#${k}-rim`).setAttribute("d", ridge[k].line); }
for (let m = 0; m < 12; m++) { const d = (Date.UTC(D.year, m, 1) - Date.UTC(D.year, 0, 1)) / 864e5; if (d >= FIRST - 10 && d < LAST) $("#months").insertAdjacentHTML("beforeend", `<span style="left:${clamp(((d + 14 - FIRST) / N) * 100, 4, 96)}%">${m + 1}<i> 月</i></span>`); }

/* ---------- meteors: one per pull request merged elsewhere ---------- */
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
$("#meteors").innerHTML = Array.from({ length: Math.min(40, D.merged.n) }, () => `<i style="left:${(rnd() * 90 + 20).toFixed(1)}%;top:${(rnd() * 55 - 8).toFixed(1)}%;--l:${(90 + rnd() * 190).toFixed(0)}px;--d:${(1.1 + rnd() * 1.3).toFixed(2)}s;--w:${(-rnd() * 9).toFixed(2)}s;--p:${(3.2 + rnd() * 3.2).toFixed(2)}s"></i>`).join("");

/* ---------- scenes ---------- */
// Without commit prefixes there are no types to colour by, so the hour of day colours the light instead.
const HOURS = ["#6f8dff", "#8d7bff", "#ff8fb0", "#ffd27a", "#fff0b8", "#ffa45c", "#b48cff"], byType = story.some((c) => c.id === "type");
const skyOn = (c) => byType ? createSky(c, D, D.types.map((t) => TYPE_INFO[t][1])) : createSky(c, { ...D, points: D.points.map(([d, m]) => [d, m, Math.floor((m / 1440) * 7)]) }, HOURS);
const canvas = $("#sky"), paint = skyOn(canvas);
const BASE = { hz: .12, len: .24, alpha: 1, dial: 0, ridge: .09, months: 0, hour: 0, day: 0, type: 0, sky: SKY.night, near: ["#16205a", "#0a1138"], far: ["#2f3d86", "#1d2a66"], rim: .3, aurora: 0, milky: .55, meteor: 0, spin: 0, veil: 0, veilW: .6 };
const small = () => innerWidth <= 900;
let list = [];
const stage = () => { list = story.map((c) => { const s = { ...BASE, ...c.scene(small(), innerWidth, innerHeight) }; return { el: $(`#s-${c.id}`), ...s, near: s.near.map(rgb), far: s.far.map(rgb) }; }); };
const mix = (a, b, t) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], t)) : a + (b - a) * t;
const current = (y) => {
  const mid = y + innerHeight / 2, at = list.map(({ el }) => { const half = Math.min(el.offsetHeight, innerHeight) / 2; return [el.offsetTop + half, el.offsetTop + el.offsetHeight - half]; });
  for (let i = 0; i < list.length - 1; i++) {
    const from = at[i][1] + innerHeight * .1, to = at[i + 1][0] - innerHeight * .1;
    if (mid <= from) return list[i];
    if (mid < to) { let t = (mid - from) / (to - from); t = t * t * (3 - 2 * t); const a = list[i], b = list[i + 1], out = {}; for (const k in BASE) out[k] = mix(a[k], b[k], t); for (const k of ["cx", "cy", "R"]) out[k] = mix(a[k], b[k], t); out.pick = (a.day > b.day ? a : b).pick; return out; }
  }
  return list.at(-1);
};
const langLight = (i, fallback) => { const c = rgb(/^#[\da-f]{6}$/i.test(D.langs[i]?.color ?? "") ? D.langs[i].color : fallback), m = Math.max(...c); return c.map((x) => (x / m) * .7 + .08); };
const top = D.days.indexOf(Math.max(...D.days));
const state = { reveal: reduced ? LAST + 12 : FIRST, rot: 0, day: Math.max(FIRST, top), type: 0, typeAmt: 0, time: 0, warp: 0, y: scrollY, turn: 0, aurA: [.12, .85, .58], aurB: langLight(0, "#7a5cff") };
let typeOn = -1;

const dial = $("#dial"); for (let h = 0; h < 24; h += 3) dial.insertAdjacentHTML("beforeend", `<span>${h} 点</span>`);
const css = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join(" ")})`, stops = { "far-a": ["far", 0], "far-b": ["far", 1], "near-a": ["near", 0], "near-b": ["near", 1] };
for (const k in stops) stops[k].push($(`.${k}`));
let ridgeScale = 1, monthsOn = 0;
const layout = (s) => {
  dial.style.opacity = s.dial;
  if (s.dial > .01) [...dial.children].forEach((el, i) => { const a = (i / 8) * TAU, r = s.R * Math.min(innerWidth, innerHeight) + (small() ? 12 : 20); el.style.transform = `translate(${s.cx * innerWidth + Math.sin(a) * r}px,${s.cy * innerHeight - Math.cos(a) * r}px) translate(${-50 + Math.sin(a) * 50}%,-50%)`; });
  ridgeScale = s.ridge; monthsOn = s.months; $("#ridge svg").style.transform = `scaleY(${s.ridge})`; $("#months").style.opacity = s.months; $("#ridge").style.setProperty("--rim", s.rim);
  for (const k in stops) { const [key, i, el] = stops[k]; el.style.stopColor = css(s[key][i]); }
  const mt = $("#meteors"); mt.style.opacity = s.meteor; mt.classList.toggle("on", s.meteor > .05);
  if (monthsOn < .5) $("#marker").style.opacity = 0;
  counter.style.opacity = clamp(1.6 - (state.y / innerHeight) * 2.5);
  document.body.classList.toggle("light", s.sky[0][0] > .4);
};

/* ---------- frame loop ---------- */
let raf = 0, lastT = 0, exposing = 0, filming = false, quality = 1, slow = 0, drawn = false;
const counter = $("#counter"), cumulative = []; D.days.reduce((a, n, i) => (cumulative[i] = a + n), 0);
const resize = () => { const dpr = Math.min(devicePixelRatio || 1, 2) * quality; canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); stage(); wake(); };
const frame = (t) => {
  raf = 0; if (filming) return; const dt = Math.min(60, t - lastT || 16); lastT = t;
  // On a slow GPU the resolution steps down instead of the motion stuttering.
  if (drawn && !reduced) { slow = slow * .95 + (dt > 30 ? .05 : 0); if (slow > .6 && quality > .5) { quality -= .25; slow = 0; return resize(); } }
  if (exposing) {
    const k = clamp((t - exposing) / 6500), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; state.reveal = FIRST + (LAST + 12 - FIRST) * e; state.turn = -(1 - e) * 1.2;
    const d = clamp(Math.floor(state.reveal), FIRST, LAST); counter.textContent = `${md(D.year, d)}，第 ${num(Math.max(1, cumulative[d]))} 次${D.unit}`; if (k >= 1) { exposing = 0; counter.textContent = `${D.year} 年度总结`; }
  }
  const ease = reduced ? 1 : 1 - Math.exp(-dt / 110), before = state.y; state.y += (scrollY - state.y) * ease; if (Math.abs(scrollY - state.y) < .3) state.y = scrollY;
  // Scrolling fast lengthens every trail, as if the sky turned faster.
  const speed = reduced ? 0 : clamp(Math.abs(state.y - before) / dt / 5) * 1.5; state.warp += (speed - state.warp) * (speed > state.warp ? .2 : .06);
  const goal = typeOn < 0 ? 0 : 1; state.typeAmt += (goal - state.typeAmt) * ease; if (!reduced) state.time = t / 1000;
  const s = current(state.y), drift = ((state.time * .012 + Math.PI) % TAU) - Math.PI; state.rot = state.turn + drift * s.spin;
  if (paint) paint(s, canvas.width, canvas.height, canvas.width / canvas.clientWidth, state); layout(s); drawn = true;
  if (!reduced && !document.hidden) wake();
};
const wake = () => { raf ||= requestAnimationFrame(frame); };
const expose = () => { if (reduced) counter.textContent = `${D.year} 年度总结`; else exposing = performance.now(); wake(); };
addEventListener("resize", resize); addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", () => { lastT = 0; drawn = false; wake(); });
$("#replay").addEventListener("click", () => { scrollTo({ top: 0, behavior: "smooth" }); expose(); });

/* ---------- entering a chapter ---------- */
const roll = (el) => { const n = +el.dataset.n, t0 = performance.now(); if (reduced || n < 10) return; (function step(t) { const k = clamp((t - t0) / 1500), e = 1 - (1 - k) ** 4; el.textContent = num(Math.round(n * e)); if (k < 1) requestAnimationFrame(step); })(t0); };
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && !e.target.classList.contains("in")) { e.target.classList.add("in"); e.target.querySelectorAll("[data-n]").forEach(roll); } }, { threshold: .25 });
$$("main .text").forEach((t) => seen.observe(t));

/* ---------- autoplay ---------- */
const play = $("#play"); let timer = 0;
const stop = () => { clearTimeout(timer); timer = 0; play.textContent = "自动播放"; };
const next = () => {
  const y = scrollY + innerHeight * .3, s = $$("main section").find((x) => x.offsetTop > y); if (!s) return stop();
  const from = scrollY, to = s.offsetTop + Math.max(0, Math.min(s.offsetHeight - innerHeight, innerHeight * .2)), t0 = performance.now(), ms = reduced ? 1 : 1900;
  (function go(t) { if (!timer) return; const k = clamp((t - t0) / ms), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; scrollTo(0, from + (to - from) * e); if (k < 1) requestAnimationFrame(go); })(t0);
  timer = setTimeout(next, 7000);
};
play.addEventListener("click", () => { if (timer) return stop(); play.textContent = "停止播放"; timer = 1; next(); });
for (const e of ["wheel", "touchmove", "keydown"]) addEventListener(e, (ev) => { if (timer && ev.target !== play) stop(); }, { passive: true });

/* ---------- spectrum: one thin line per commit, placed inside its language's share ---------- */
const band = $("#spectrum");
if (band) {
  const w = (band.width = 1600), h = (band.height = 260), g = band.getContext("2d"), all = D.langs.reduce((a, l) => a + l.n, 0), light = Math.min(.9, 1.5 / Math.sqrt(all / w + .02)) * .34; let x = 0; g.globalCompositeOperation = "lighter";
  for (const l of D.langs) { const span = (l.n / all) * w, wide = Math.max(span, 3); g.fillStyle = l.color; g.globalAlpha = .2; g.fillRect(x, 0, wide, h);
    for (let i = 0, k = Math.min(l.n, 12000); i < k; i++) { g.globalAlpha = light * (.3 + rnd() ** 3 * 2); g.fillRect(x + rnd() * wide, 0, rnd() < .06 ? 2.4 : 1, h); } x += span; }
}

/* ---------- one day ---------- */
const range = $("#day-range");
if (range) {
  Object.assign(range, { min: FIRST, max: LAST, value: state.day });
  const show = () => { const d = state.day = +range.value, n = D.days[d], every = 1440 / n; range.setAttribute("aria-valuetext", `${md(D.year, d)}，${n} 次${D.unit}`); $("#day-title").textContent = `${md(D.year, d)}，${num(n)} 次`;
    $("#day-note").textContent = n === 0 ? "这一圈是暗的，那天没有记录。" : n === 1 ? `那天只有这一次${D.unit}。` : `${d === top ? "全年最密的一圈。" : ""}平均每 ${every < 60 ? `${every < 10 ? every.toFixed(1) : Math.round(every)} 分钟` : `${(every / 60).toFixed(1)} 小时`}就有一次${D.unit}。`; };
  range.addEventListener("input", show); show();
}

/* ---------- commit types ---------- */
const legend = $("#legend");
legend?.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const id = +b.dataset.type; typeOn = typeOn === id ? -1 : id; if (typeOn >= 0) state.type = id; legend.toggleAttribute("data-on", typeOn >= 0); for (const x of legend.querySelectorAll("button")) x.setAttribute("aria-pressed", x === b && typeOn >= 0); });

/* ---------- star labels: the first side that hits nothing already placed ---------- */
const label = () => { const taken = []; for (const a of $$(".con a")) { const span = a.firstElementChild; let best = null;
  for (const side of ["", "r", "l", "t"]) { a.className = side; const b = span.getBoundingClientRect(); const hit = taken.filter((o) => b.left < o.right + 2 && o.left < b.right + 2 && b.top < o.bottom && o.top < b.bottom).length + (b.left < 4 || b.right > innerWidth - 4 ? 5 : 0); if (!best || hit < best.hit) best = { side, hit, b }; if (!hit) break; }
  a.className = best.side; taken.push(best.b); } };
document.fonts.ready.then(label); addEventListener("resize", label);

/* ---------- ridge pointer ---------- */
const marker = $("#marker");
const mark = (e) => { const H = innerHeight * .6; if (monthsOn < .9 || e.clientY < innerHeight - H) { marker.style.opacity = 0; return; }
  const i = clamp(Math.round((e.clientX / innerWidth) * N), 0, N), x = (i / N) * innerWidth; Object.assign(marker.style, { opacity: 1, left: `${x}px`, height: `${((LIFT + (nearV[i] / nearMax) * RISE) / 100) * H * ridgeScale}px` });
  const tag = marker.firstElementChild; tag.textContent = `${md(D.year, FIRST + i)}，${num(D.days[FIRST + i])} 次`; tag.style.left = `${clamp(x, 90, innerWidth - 90) - x}px`; };
addEventListener("pointermove", mark); addEventListener("pointerdown", mark);

/* ---------- share: card and film are drawn on their own canvas, so the page behind keeps its picture ---------- */
let studio;
const studioSky = (scene, st, w, h, dpr) => {
  if (!studio) { const c = document.createElement("canvas"); studio = { c, paint: skyOn(c) }; } const { c, paint } = studio;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  paint?.({ ...BASE, ...scene }, w, h, dpr, { ...state, reveal: LAST + 12, rot: 0, type: 0, typeAmt: 0, warp: 0, time: 3, ...st }); return c;
};
const render = (scene, w, h, dpr) => studioSky(scene, {}, w, h, dpr);
export const card = (look = "dusk", scale = 1) => drawCard(D, ridge, render, look, scale);
const NAME = `${D.login}-${D.year}-star-trails`, touch = matchMedia("(pointer: coarse)").matches, holder = $("#card"), note = $("#share-note");
let look = "dusk", shown = null, film = null, stopFilm = null;
const preview = async () => { const want = look, c = await card(want); if (want !== look) return; shown = c; c.setAttribute("role", "img"); c.setAttribute("aria-label", `${D.name} 的年度卡片`); holder.replaceChildren(c); stage(); };
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); preview(); } }, { rootMargin: "80%" }).observe(holder);
const flash = (b, text) => { b.dataset.t ??= b.textContent; b.textContent = text; setTimeout(() => (b.textContent = b.dataset.t), 2500); };
/** Phones get the system share sheet; everything else downloads. */
const hand = async (file) => {
  if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return false; }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
};
const encode = (c, type, q) => new Promise((ok) => c.toBlob(ok, type, q));
$("#save").addEventListener("click", async ({ currentTarget: b }) => { const c = shown ?? (await card(look)); if (await hand(new File([await encode(c, "image/jpeg", .9)], `${NAME}.jpg`, { type: "image/jpeg" }))) flash(b, "卡片已保存"); });
const copyImage = $("#copy-image"); copyImage.hidden = touch || !window.ClipboardItem || !navigator.clipboard?.write;
copyImage.addEventListener("click", async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": (async () => encode(shown ?? (await card(look)), "image/png"))() })]); flash(copyImage, "图片已复制"); } catch { note.textContent = "浏览器没有允许复制图片，可以改用保存卡片。"; } });
$("#copy").addEventListener("click", async ({ currentTarget: b }) => { const url = `${location.origin}/${D.login}`; try { await navigator.clipboard.writeText(url); flash(b, "链接已复制"); } catch { prompt("复制这个链接", url); } });

const filmButton = $("#film"), idle = "生成视频"; if (filmButton) {
  const reset = () => { if (film) { URL.revokeObjectURL(film.url); film = null; } filmButton.textContent = idle; note.textContent = ""; };
  for (const set of $$(".skies,.sizes")) set.addEventListener("change", () => { stopFilm?.abort(); reset(); if (set.matches(".sizes") && shown) holder.replaceChildren(shown); });
  filmButton.addEventListener("click", async () => {
    if (stopFilm) return stopFilm.abort();
    if (film) { if (await hand(film.file)) flash(filmButton, "视频已保存"); return; }
    const stopper = (stopFilm = new AbortController()); stop(); filming = true; filmButton.textContent = "取消生成，0%"; note.textContent = "视频在你的浏览器里合成，不会上传。生成时请留在这个页面。";
    try {
      const { makeFilm } = await import("./film.js"), c = await card(look, 1);
      const made = await makeFilm({ D, ridge, card: c, sky: studioSky, signal: stopper.signal, size: $("[name=size]:checked").value, onProgress: (k) => (filmButton.textContent = `取消生成，${Math.floor(k * 100)}%`) });
      film = { file: new File([made.blob], `${NAME}.mp4`, { type: "video/mp4" }), url: URL.createObjectURL(made.blob) };
      const v = Object.assign(document.createElement("video"), { src: film.url, controls: true, playsInline: true, loop: true }); v.setAttribute("aria-label", `${D.name} 的年度视频`); holder.replaceChildren(v); holder.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      filmButton.textContent = "保存视频"; note.textContent = `${Math.round(made.length)} 秒，${(made.blob.size / 1048576).toFixed(1)} MB。${made.silent ? "这个浏览器不能编码声音，所以视频没有配乐。" : "配乐里的音符来自每周、每小时和最亮那天的提交量。"}`;
    } catch (e) {
      filmButton.textContent = idle; note.textContent = e.message === "cancelled" ? "" : e.message === "unsupported" ? "这个浏览器不支持生成视频，请用新版的 Chrome、Edge 或 Safari 打开。" : "视频没有生成成功，关掉其他标签页后再试一次。"; if (!["cancelled", "unsupported"].includes(e.message)) console.error(e);
    } finally { stopFilm = null; filming = false; lastT = 0; drawn = false; wake(); }
  });
}
$(".skies").addEventListener("change", (e) => { look = e.target.value; shown = null; preview(); });
window.__sky = { card, render, state, studioSky, ridge, D };
resize(); expose();
