import test from "node:test"; import assert from "node:assert/strict";
import { summarize } from "./summary.mjs"; import { chapters } from "../public/chapters.js"; import { persona } from "../public/persona.js";
import { shots, frameAt, dayAt, meteors, SAFE, SWEEP } from "../public/film.js"; import { timeline, pulseAt, BAR, STEP } from "../public/score.js";
const make = ({ commits = [], days = {}, name = "Ann", bio = "", repos = [], reviews = 0, hidden = 0, createdAt = "2020-01-01T00:00:00Z", merged = [] } = {}) => summarize({
  asOf: "2026-12-22T00:00:00Z", merged, mergedCount: merged.length, commits: commits.map((c, i) => ({ repo: "a/x", oid: String(i), subject: "x", ...c })),
  user: { login: "ann", name, bio, createdAt, contributionsCollection: { totalCommitContributions: commits.length, totalPullRequestContributions: merged.length, totalIssueContributions: 0, totalPullRequestReviewContributions: reviews, totalRepositoryContributions: 0, restrictedContributionsCount: hidden,
    contributionCalendar: { totalContributions: Object.values(days).reduce((a, b) => a + b, 0), weeks: [{ contributionDays: Object.entries(days).map(([date, contributionCount]) => ({ date, contributionCount })) }] },
    commitContributionsByRepository: repos.map((n) => ({ repository: { nameWithOwner: n, isPrivate: false, stargazerCount: 0, primaryLanguage: null }, contributions: { totalCount: 1 } })) } } });
const render = (D) => { const list = chapters(D); for (const c of list) { for (const m of [true, false]) for (const [k, v] of Object.entries(c.scene(m, 390, 844))) if (typeof v === "number") assert.ok(Number.isFinite(v), `${c.id}.${k}`); assert.doesNotMatch(c.html, /NaN|undefined|Infinity|null/, c.id); } return list; };
test("an empty year still has a first and a last page", () => { const D = make(); assert.deepEqual(render(D).map((c) => c.id), ["hero", "share"]); assert.equal(persona(D).name, "待亮的星"); });
test("a single commit", () => { render(make({ commits: [{ iso: "2026-05-01T03:00:00+08:00" }], days: { "2026-05-01": 1 }, repos: ["a/x"] })); });
test("only private contributions", () => { const ids = render(make({ days: { "2026-02-01": 40 }, hidden: 40 })).map((c) => c.id); assert.ok(ids.includes("total")); assert.ok(!ids.includes("clock") && !ids.includes("repo")); });
test("an account created today", () => { render(make({ createdAt: "2026-12-22T01:00:00Z", days: { "2026-12-22": 3 } })); });
test("text from GitHub is escaped", () => {
  const evil = "<img src=x onerror=alert(1)>", D = make({ name: evil, bio: evil, repos: ["a/x"], merged: ["b/y"], days: { "2026-05-01": 30 }, commits: [{ iso: "2026-05-01T03:00:00+08:00", subject: evil }] });
  for (const c of render(D)) assert.ok(!c.html.includes("<img"), c.id);
});
test("titles follow the numbers", () => {
  const days = {}; for (let i = 1; i <= 28; i++) days[`2026-02-${String(i).padStart(2, "0")}`] = 2; for (let i = 1; i <= 31; i++) days[`2026-03-${String(i).padStart(2, "0")}`] = 2;
  assert.equal(persona(make({ days })).name, "不落星"); assert.equal(persona(make({ days: { "2026-02-01": 50 }, reviews: 900 })).name, "守望者");
});

const paper = () => { const said = []; const g = new Proxy({ said, measureText: (t) => ({ width: [...String(t)].length * 10 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), fillText: (t, x, y) => { assert.ok(Number.isFinite(x) && Number.isFinite(y), t); said.push([String(t), y]); } }, { get: (o, k) => (k in o ? o[k] : k === "globalAlpha" ? 1 : () => {}), set: () => true }); return g; };
const years = {
  "one commit": make({ commits: [{ iso: "2026-05-01T03:00:00+08:00" }], days: { "2026-05-01": 1 }, repos: ["a/x"] }), "private only": make({ days: { "2026-02-01": 40 }, hidden: 40 }), "created today": make({ createdAt: "2026-12-22T01:00:00Z", days: { "2026-12-22": 3 } }),
  busy: make({ commits: Array.from({ length: 60 }, (_, i) => ({ iso: `2026-${String((i % 12) + 1).padStart(2, "0")}-10T${String(i % 24).padStart(2, "0")}:00:00+08:00`, subject: "feat: x" })), days: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`2026-${String(i + 1).padStart(2, "0")}-10`, 5])), repos: ["a/x", "a/y"], merged: ["b/z"], reviews: 9 }),
};
const PITCH = new Set([2, 4, 6, 7, 9, 11, 1]); // D major
for (const [name, D] of Object.entries(years)) test(`the film holds together: ${name}`, () => {
  const list = shots(D, null), length = list.reduce((s, x) => s + x.dur, 0), events = timeline(D, list); assert.ok(length > 15 && length <= 30, String(length));
  for (const s of list) assert.equal(s.dur % BAR, 0, `${s.kind} must end on a downbeat`);
  for (let t = 0; t < length; t += .1) {
    const F = frameAt(list, D, t, pulseAt(events, t)); for (const [k, v] of Object.entries({ ...F.scene, reveal: F.reveal, rot: F.rot, warp: F.warp, fade: F.fade, dim: F.dim, shock: F.shock, shockA: F.shockA })) for (const n of [v].flat(3)) assert.ok(Number.isFinite(n), `${k} at ${t}`);
    const g = paper(); list[F.i].back?.(g, F.local, F.scene); g.said.length = 0; list[F.i].draw(g, F.local, 0); assert.doesNotMatch(g.said.map(([s]) => s).join("|"), /NaN|undefined|Infinity|null/);
    for (const [s, y] of g.said) assert.ok(y >= SAFE.top && y <= SAFE.bottom + 40, `"${s}" at y ${y} is under the player's own controls`);
  }
  for (const e of events) { assert.ok(e.t >= 0 && e.t < length && e.vel > 0 && e.vel <= 1.3, JSON.stringify(e)); if (e.midi) assert.ok(PITCH.has(e.midi % 12), `${e.kind} ${e.midi} is out of key`); if (e.dur) assert.ok(e.dur > 0, JSON.stringify(e)); }
});
test("the film ends where it begins", () => { const D = years.busy, list = shots(D, null), length = list.reduce((s, x) => s + x.dur, 0), a = frameAt(list, D, 0), b = frameAt(list, D, length - 1 / 60); assert.equal(a.reveal, b.reveal); for (const k of ["cx", "cy", "R", "len", "alpha", "hz", "ridge", "aurora", "turn", "tun"]) assert.ok(Math.abs(a.scene[k] - b.scene[k]) < .02, `${k}: ${a.scene[k]} and ${b.scene[k]}`); });
test("the music plays the data", () => {
  const D = years.busy, list = shots(D, null), events = timeline(D, list), start = list.slice(0, list.findIndex((s) => s.kind === "clock")).reduce((s, x) => s + x.dur, 0);
  const bells = events.filter((e) => e.kind === "bell" && e.t >= start && e.t < start + SWEEP); assert.deepEqual(bells.map((e) => Math.round((e.t - start) / STEP)), D.hours.flatMap((n, h) => (n ? [h] : [])));
  assert.equal(events.filter((e) => e.kind === "ping").length, D.merged.n); assert.equal(meteors(D).length, D.merged.n); assert.equal(dayAt(D, 0), D.last); assert.equal(dayAt(D, 1), D.first);
});
