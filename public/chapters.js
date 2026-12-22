// What the page says. Each chapter decides from the data whether it has something to show, and how the sky looks behind it.
import { SKY, TAU } from "./sky.js";
import { facts, persona } from "./persona.js";
export const TYPE_INFO = {
  feat: ["新功能", "#7fb0ff"], docs: ["文档", "#d5e2ff"], refactor: ["重构与优化", "#fff0b8"],
  chore: ["构建与杂务", "#ffcc66"], fix: ["修复", "#ff8f4d"], test: ["测试", "#ff6a7a"], other: ["没写前缀", "#a99bf0"],
};
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const num = (n) => n.toLocaleString("en-US");
export const md = (year, i) => { const d = new Date(Date.UTC(year, 0, 1 + i)); return `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`; };
const clock = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const count = (n, cls = "") => `<span class="${cls}" data-n="${n}">${num(n)}</span>`;
const pct = (x) => (x > 0 && x < .01 ? "不到 1%" : `${Math.round(x * 100)}%`);

const moon = (f) => { const r = 46, rx = (r * Math.abs(1 - 2 * f)).toFixed(2); return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs><radialGradient id="moonlight" cx=".62" cy=".36" r=".75"><stop offset="0" stop-color="#fffdf4"/><stop offset=".55" stop-color="#ffe9bd"/><stop offset="1" stop-color="#d9a878"/></radialGradient></defs><circle r="${r}" class="dark"/><path class="lit" d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${f > .5 ? 1 : 0} 0 ${-r}"/></svg>`; };

const heat = (D, f, narrow) => {
  const pad = new Date(Date.UTC(D.year, 0, 1)).getUTCDay(), max = Math.max(...D.days);
  const from = Math.floor((D.first + pad) / 7), cols = Math.floor((D.last + pad) / 7) - from + 1, wide = narrow && cols > 20 ? Math.ceil(cols / 2) : cols;
  const cell = (n, i) => { if (i < D.first) return ""; const c = i + pad - from * 7, w = Math.floor(c / 7), r = n ? 1.1 + 3.1 * Math.sqrt(n / max) : .7, on = f.streak > 2 && i >= f.streakFrom && i <= f.streakTo; return `<circle cx="${(w % wide) * 10 + 5}" cy="${(c % 7) * 10 + 5 + Math.floor(w / wide) * 84}" r="${r.toFixed(2)}" class="${n ? (on ? "gold" : "on") : ""}" style="--i:${w}"><title>${md(D.year, i)}，${n} 次${D.unit}</title></circle>`; };
  return `<svg class="heat" viewBox="0 0 ${wide * 10} ${wide < cols ? 154 : 70}" role="img" aria-label="全年每天的${D.unit}量">${D.days.map(cell).join("")}</svg>`;
};

/* Handmade constellations for the owner of this site; everyone else gets an automatic layout grouped by repository owner. */
const M = "MaxQian888/", C = "cognia-labs/";
const HAND = [
  ["Cognia", [[C + "cognia", 46, 46], [C + "cognia-docs", 66, 18], [C + "cognia-plugins", 74, 56], [C + "cognia-services", 30, 14], [C + "cognia-website", 18, 44], [C + "cognia-browser-extension", 26, 78], [M + "Cognia", 58, 84], [M + "CogniaLauncher", 88, 32], [M + "cognia-ts-bridge", 90, 82], [M + "agentforge-next", 8, 70], [C + ".github", 48, 6]], [[0, 1], [0, 2], [0, 3], [0, 5], [0, 6], [3, 4], [1, 7], [2, 8], [4, 9], [3, 10]]],
  ["脚手架", [[M + "react-quick-starter", 34, 18], [M + "vscode-extension-quick-starter", 40, 46], [M + "react-go-quick-starter", 20, 52], [M + "react-electron-quick-starter", 34, 84], [M + "react-heroui-quick-starter", 78, 70], [M + "ai-quick-starter", 88, 10]], [[0, 1], [0, 2], [2, 3], [1, 4], [0, 5]]],
  ["自己造的工具", [[M + "agentpack-gui", 40, 42], [M + "ZhiYuanApp", 58, 16], [M + "cobalt-fits-viewer", 18, 20], [M + "maxqian888.github.io", 71, 54], [M + "issue-fixer", 24, 66], [M + "zget-cli", 54, 74], [M + "folder-formatter", 86, 28], [M + "tallycode", 38, 90], [M + "openagent-python-sdk", 83, 78], [M + "MaxQian888", 38, 6], [M + "vscode-office-next", 14, 90], [M + "job-hunt-copilot", 62, 98]], [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 6], [4, 7], [3, 8], [2, 9], [4, 10], [5, 11]]],
  ["SAST", [["NJUPT-SAST-CXX/mikuOJ", 24, 30], ["NJUPT-SAST/sast-approval-next", 50, 58], ["SAST-NextSig/sast-nextsig-docs", 72, 24], ["NJUPT-SAST/sast-link-frontend-v2", 74, 80], [M + "sast-nextsig-docs", 22, 82]], [[0, 1], [1, 2], [1, 3], [1, 4]]],
  ["别人的项目", [["Arxtect/StellarLatex", 30, 34], ["henriklovhaug/md-tui", 54, 16], ["knro/smtranslation", 60, 54], ["io-wy/gateyes", 82, 34], ["qiufuyu123/Positron", 20, 78], ["AShujiao/vscode-background-cover", 62, 86]], [[0, 1], [0, 2], [1, 3], [0, 4], [2, 5]]],
];
const automatic = (repos) => {
  const by = Map.groupBy ? Map.groupBy(repos, (r) => r.name.split("/")[0]) : repos.reduce((m, r) => m.set(r.name.split("/")[0], [...(m.get(r.name.split("/")[0]) ?? []), r]), new Map());
  const groups = [], rest = [];
  for (const [owner, list] of by) list.length > 1 ? groups.push([owner, list]) : rest.push(...list);
  groups.sort((a, b) => b[1].reduce((s, r) => s + r.n, 0) - a[1].reduce((s, r) => s + r.n, 0));
  for (const [, list] of groups.splice(5)) rest.push(...list);
  if (rest.length) groups.push([groups.length ? "散落的星" : "这一年的星", rest.sort((a, b) => b.n - a.n)]);
  return groups.map(([title, list]) => {
    const stars = list.slice(0, 9).map((r, i) => { const a = i * 2.399 + list.length, d = i ? .34 + .62 * Math.sqrt(i / Math.min(9, list.length)) : 0; return [r.name, 50 + Math.cos(a) * d * 38, 48 + Math.sin(a) * d * 42]; });
    // Each star joins its nearest already-placed neighbour, which reads as a constellation and never crosses far.
    const lines = stars.slice(1).map((s, k) => { let best = 0, near = 1e9; for (let j = 0; j <= k; j++) { const dist = Math.hypot(s[1] - stars[j][1], s[2] - stars[j][2]); if (dist < near) { near = dist; best = j; } } return [best, k + 1]; });
    return [title, stars, lines];
  });
};
const constellations = (D) => {
  const n = Object.fromEntries(D.repos.map((r) => [r.name, r.n])), placed = new Set(HAND.flatMap(([, s]) => s.map(([r]) => r)));
  const groups = D.login === "MaxQian888" && D.repos.every((r) => placed.has(r.name)) ? HAND : automatic(D.repos);
  return { n: groups.length, html: groups.map(([title, stars, lines]) => `<div class="con${stars.length < 4 ? " few" : ""}"><h3>${esc(title)}</h3><div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.map(([a, b]) => `<line x1="${stars[a][1]}" y1="${stars[a][2]}" x2="${stars[b][1]}" y2="${stars[b][2]}"/>`).join("")}</svg>${stars.filter(([r]) => n[r]).map(([r, x, y]) => `<a href="https://github.com/${esc(r)}" style="left:${x}%;top:${y}%;--s:${(10 + Math.log2(n[r] + 1) * 3.6).toFixed(1)}px"><span>${esc(r.split("/")[1])}<b>${num(n[r])} 次</b></span></a>`).join("")}</div></div>`).join("") };
};

export const lookupForm = (id) => `<form class="lookup" hidden><label for="${id}">看看另一个人的夜空</label><div><input id="${id}" name="login" placeholder="GitHub 用户名" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="39" required><button>生成星轨</button></div><p class="hint" role="alert"></p></form>`;

/** Returns [{ id, cls, html, scene }]; scene values are blended by scroll position. */
export const chapters = (D, narrow = false) => {
  const f = facts(D), who = esc(D.name), day = (i) => md(D.year, i), span = D.last - D.first + 1, list = [];
  const hi = D.hours.indexOf(Math.max(...D.hours)), lo = D.hours.indexOf(Math.min(...D.hours)), top = f.months.indexOf(Math.max(...f.months));
  const add = (when, id, html, scene, cls = "") => when && list.push({ id, html: typeof html === "function" ? html() : html, scene, cls });
  const enough = D.points.length >= 20;
  const disc = (m, w, h) => m ? { cx: .5, cy: .23, R: Math.min(.36, (.18 * h) / Math.min(w, h)) } : { cx: .7, cy: .47, R: Math.min(.4, (.235 * w) / Math.min(w, h)) };

  add(true, "hero", `<h1 class="lit">${f.all ? `快门开了 ${span} 天` : "天空很安静"}</h1>
    <p>${!f.all ? `${who} 在 ${D.year} 年还没有公开的贡献，所以天上还没有星轨。</p><p hidden>` : ""}${D.first ? `从 ${day(D.first)}注册账号算起` : "从 1 月 1 日算起"}，${who} 的 ${num(D.total.commits)} 次提交曝光成了这张星轨。每道光是一次提交，离圆心越远，日子越近。${D.sampled && D.points.length ? `这里取了其中 ${num(D.points.length)} 次的准确时刻。` : ""}${D.points.length ? "" : "公开仓库里没有能读到时刻的提交，所以天上是空的。"}</p>
    <div class="row"><button id="replay" type="button">重新曝光</button></div>${lookupForm("q1")}`,
    (m) => ({ cx: m ? .6 : .66, cy: m ? .32 : .34, R: m ? 1.25 : 1.12, len: .34, hz: .36, ridge: m ? 1.2 : .95, sky: SKY.dusk, far: f.all ? ["#5a4a94", "#2b2c6c"] : ["#0d1442", "#0a1138"], near: f.all ? ["#1c2560", "#0a1138"] : ["#0d1442", "#0a1138"], rim: f.all ? .8 : 0, milky: .8, spin: 1 }), "bottom");

  add(f.all > 0, "total", `<h2>这一年，一共点亮了</h2><p class="big">${count(D.total.contributions)}</p><p class="unit">次贡献</p>
    <dl class="stats">${[["提交", D.total.commits], ["PR", D.total.prs], ["Issue", D.total.issues], ["代码评审", D.total.reviews], ["新仓库", D.total.newRepos], ["活跃天数", f.active]].filter(([, n]) => n).map(([k, n]) => `<div><dt>${k}</dt><dd>${count(n)}</dd></div>`).join("")}</dl>
    <p>有${D.unit}的日子里，平均每天 ${Math.max(1, Math.round(f.perDay))} 次。${D.total.hidden ? `其中 ${num(D.total.hidden)} 次在私有仓库，只计数，不显示内容。` : ""}</p>`,
    (m) => ({ cx: m ? .5 : .86, cy: m ? .1 : .3, R: 1.9, len: .55, alpha: m ? .5 : .9, veil: m ? .75 : .86, veilW: m ? 3 : .72, sky: SKY.deep, milky: 1, ridge: .2, spin: 1 }), "wide-text");

  add(enough, "clock", `<h2>${f.nightShare >= .1 ? "零点以后还亮着" : `${hi} 点的光最密`}</h2>
    <p>把一天摊成一圈，零点在正上方。0 点到 6 点之间的提交${f.nightShare > 0 && f.nightShare < .01 ? "" : "占 "}${pct(f.nightShare)}。${f.typed >= 20 && f.typedShare >= .3 ? "" : "光的颜色也跟着时刻走：夜里偏蓝，正午偏金，傍晚偏橙。"}</p>
    <p>最亮的是 ${hi} 点，${D.sampled ? `占 ${pct(D.hours[hi] / f.timed)}` : `${num(D.hours[hi])} 次`}。最暗的是 ${lo} 点，${D.hours[lo] ? (D.sampled ? `只占 ${pct(D.hours[lo] / f.timed)}` : `只有 ${num(D.hours[lo])} 次`) : D.sampled ? "几乎没有提交" : "一次也没有"}。</p>`,
    (m, w, h) => ({ ...disc(m, w, h), len: .07, dial: 1, hour: f.nightShare >= .1 ? 1 : 0 }));

  if (D.late) {
    const L = D.late, ang = (L.min / 1440) * TAU, rr = .07 + .93 * (L.day - D.first + .5) / span;
    add(true, "late", `<h2>最晚的一次，凌晨</h2><p class="big">${clock(L.min)}</p><p>${day(L.day)}，${who} 在 ${esc(L.repo.split("/")[1])} 写下了这一笔：</p><blockquote>${esc(L.subject)}</blockquote>`,
      (m, w, h) => { const R = m ? 3 : 2.4, side = Math.min(w, h), tx = m ? .62 : .72, ty = m ? .2 : .42; return { cx: tx - (Math.sin(ang) * rr * R * side) / w, cy: ty + (Math.cos(ang) * rr * R * side) / h, R, len: .16, day: 1, pick: L.day, sky: SKY.night, milky: .5 }; });
  }

  add(f.all >= 20, "week", () => { const best = f.week.indexOf(Math.max(...f.week)); return `<h2>${WEEK[best]}的月亮最圆</h2><ol class="moons">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<li>${moon(f.week[d] / f.week[best])}<span>${WEEK[d]}</span><b>${num(f.week[d])}</b></li>`).join("")}</ol><p>月亮的亮面，是那一天${D.unit}的多少。${f.weekendShare >= .24 ? `周末占了 ${pct(f.weekendShare)}，和平日几乎没有差别。` : `周末只占 ${pct(f.weekendShare)}，会好好休息。`}</p>`; },
    () => ({ cx: .5, cy: 1.3, R: 1.6, len: .5, alpha: .16, sky: SKY.deep, milky: 1, spin: 1 }), "wide-text");

  add(f.all > 0, "day", `<h2 id="day-title" aria-live="polite"></h2><p id="day-note"></p><label for="day-range">换一天看看</label><input id="day-range" type="range">`,
    (m, w, h) => ({ ...disc(m, w, h), len: .2, dial: 1, day: 1 }));

  add(f.all > 0, "heat", `<h2>${f.streak > 2 ? `连续 ${f.streak} 天，没有熄灭` : `亮过 ${f.active} 天`}</h2>${heat(D, f, narrow)}<p>${f.streak > 2 ? `从 ${day(f.streakFrom)}到 ${day(f.streakTo)}，图里金色的那一段。` : ""}全年有 ${f.active} 天留下了记录，占 ${pct(f.active / span)}。</p>`,
    () => ({ cx: .5, cy: -.2, R: 1.7, len: .6, alpha: .15, sky: SKY.night, milky: .9, spin: 1 }), "wide-text");

  add(f.typed >= 20 && f.typedShare >= .3, "type", `<h2>颜色是提交的种类</h2><p>${D.byType.fix && D.byType.feat ? (D.byType.feat >= D.byType.fix ? `每修 1 个问题，就做了 ${(D.byType.feat / D.byType.fix).toFixed(1)} 个新功能。` : `每做 1 个新功能，就修了 ${(D.byType.fix / D.byType.feat).toFixed(1)} 个问题。`) : ""}点一种颜色，单独看它。</p><ul id="legend">${Object.entries(TYPE_INFO).filter(([k]) => D.byType[k]).sort((a, b) => D.byType[b[0]] - D.byType[a[0]]).map(([k, [name, c]]) => `<li><button type="button" aria-pressed="false" data-type="${D.types.indexOf(k)}" style="--c:${c}"><i></i><span>${name}</span><span>${num(D.byType[k])}</span></button></li>`).join("")}</ul>`,
    (m, w, h) => ({ ...disc(m, w, h), len: .34, type: 1 }));

  add(D.words.length >= 8, "words", () => { const max = D.words[0]?.[1], min = D.words.at(-1)?.[1] - 1; return `<h2>说得最多的词，是 ${esc(D.words[0]?.[0])}</h2><p class="cloud">${D.words.map((_, i) => D.words[(i * 11 + 3) % D.words.length]).filter((w, i, a) => a.indexOf(w) === i).map(([w, n], i) => { const k = Math.sqrt((n - min) / (max - min)); return `<span style="--k:${k.toFixed(3)};--i:${(i * 7) % 28}" title="${num(n)} 次提交里出现">${esc(w)}</span>`; }).join(" ")}</p><p>从提交信息里数出来的，${esc(D.words[0]?.[0])} 出现在 ${num(max ?? 0)} 次提交里。</p>`; },
    () => ({ cx: .5, cy: .5, R: 2.4, len: .8, alpha: .13, sky: SKY.deep, milky: 1, spin: 1 }), "wide-text");

  add(D.langs.length > 0, "lang", () => {
    const total = D.langs.reduce((s, l) => s + l.n, 0);
    return `<h2>光谱里 ${pct(D.langs[0].n / total)} 是 ${esc(D.langs[0].name)}</h2><canvas id="spectrum" class="spectrum" aria-hidden="true"></canvas><ul class="langs">${D.langs.map((l) => `<li><i style="background:${l.color}"></i>${esc(l.name)}<b>${l.n / total >= .01 ? pct(l.n / total) : `${num(l.n)} 次`}</b></li>`).join("")}</ul><p>每条细线是一次提交，颜色取自它所在仓库的主要语言。</p>`;
  }, () => ({ cx: .5, cy: -.35, R: 1.8, len: .9, alpha: .14, sky: SKY.night, milky: .6, spin: 1 }), "wide-text");

  add(D.repos.length > 0, "repo", () => { const c = constellations(D), m = D.repos[0]; return `<h2>${D.repoCount} 个仓库，连成 ${c.n} 个星座</h2><p>最亮的那颗是 ${esc(m.name.split("/")[1])}，${num(m.n)} 次提交。星星的大小按提交数取对数，不然别的都会看不见。</p><div id="constellations">${c.html}</div>`; },
    () => ({ cx: .5, cy: .5, R: 1.7, alpha: .12, ridge: 0, milky: .9, spin: 1 }), "flow");

  add(D.merged.n > 0, "ferry", `<h2>${num(D.merged.n)} 颗流星，落进了别人的仓库</h2><p>这一年有 ${num(D.merged.n)} 个 PR 被自己名下之外的项目合并。每颗划过的流星，就是其中一个。</p><ul class="ports">${D.merged.repos.slice(0, 12).map((r) => `<li><a href="https://github.com/${esc(r)}">${esc(r)}</a></li>`).join("")}</ul>`,
    (m) => ({ cx: m ? .5 : .8, cy: -.1, R: 1.5, len: .4, alpha: .13, sky: SKY.night, milky: 1, meteor: 1, spin: 1, ridge: .35, rim: .4 }), "wide-text");

  add(f.all > 0, "month", `<h2>${top + 1} 月是最高的那座山</h2><p>山脊线就是每天的${D.unit}量，取七天平均。${top + 1} 月一个月有 ${num(f.months[top])} 次。<span class="fine">把指针或手指放到山上，可以看到那一天。</span></p>`,
    (m) => ({ cx: m ? .5 : .72, cy: .12, R: 1.1, alpha: m ? .5 : .85, len: .34, hz: .4, ridge: 1, months: 1, sky: SKY.early, far: ["#7a6fc0", "#3d4691"], near: ["#26306f", "#0a1138"], rim: 1, spin: 1 }), "bottom");

  const P = persona(D, f);
  add(f.all > 0, "persona", `<p class="lead">${D.year} 年的 ${who} 是</p><h2 class="giant lit">${P.name}</h2><p class="lead">${P.why}</p>${P.badges.length ? `<ul class="badges">${P.badges.map((b) => `<li><b>${b.name}</b>${b.why}</li>`).join("")}</ul>` : ""}`,
    (m) => ({ cx: .5, cy: m ? .3 : .42, R: m ? 1.1 : .95, alpha: .17, len: .7, sky: SKY.aurora, aurora: 1, milky: .4, ridge: .5, rim: .5, hz: .2, far: ["#1f6b7a", "#123a5c"], near: ["#123050", "#071027"], spin: 1 }), "center");

  add(true, "share", `<div class="text"><h2>天快亮了</h2>${D.bio ? `<blockquote>${esc(D.bio)}</blockquote><p>这是 ${who} 写在 GitHub 简介里的话。</p>` : `<p>把这一年的夜空带走吧。</p>`}
    <fieldset class="skies"><legend>卡片的天色</legend>${[["dusk", "黄昏"], ["aurora", "极光"], ["dawn", "黎明"]].map(([k, n], i) => `<label><input type="radio" name="sky" value="${k}"${i ? "" : " checked"}><i class="${k}"></i>${n}</label>`).join("")}</fieldset>
    <div class="row"><button id="save" type="button" class="solid">保存卡片</button><button id="copy-image" type="button">复制图片</button>${f.all ? `<button id="film" type="button">生成视频</button>` : ""}<button id="copy" type="button">复制链接</button></div>${f.all ? `<fieldset class="sizes"><legend>视频大小</legend><label><input type="radio" name="size" value="small" checked>小文件，适合发聊天</label><label><input type="radio" name="size" value="hd">高清 60 帧，适合投稿</label></fieldset>` : ""}<p id="share-note" class="hint" role="status"></p>${lookupForm("q2")}
    <p class="fine">数据截至 ${day(D.last)}，只含公开仓库，时刻以提交者当地时间为准。${D.login === "MaxQian888" ? `GitHub 主页显示的是 ${num(D.official)} 次贡献：主仓库中途搬过一次家，搬家前的提交被两个仓库各算了一遍。这里按提交去重，只算一次。` : D.sampled ? "提交总数来自 GitHub，时刻、词语和种类来自最活跃的 10 个仓库的抽样。" : ""}</p></div><div id="card"></div>`,
    (m) => ({ cx: .5, cy: .1, R: 1.3, alpha: 0, len: .6, ridge: m ? .1 : .3, hz: .12, milky: .2, sky: SKY.dawn, far: ["#c3c5ea", "#a9b4dc"], near: ["#7c8cc8", "#5568a8"], rim: .2 }), "dawn");
  return list;
};
