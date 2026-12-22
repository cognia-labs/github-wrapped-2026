// The title each year earns. Every rule is a measured share or count against a fixed bar; the furthest past its bar wins.
const sum = (a) => a.reduce((x, y) => x + y, 0);
const pct = (x) => `${Math.round(x * 100)}%`;
export const facts = (D) => {
  const active = D.days.filter(Boolean).length, all = sum(D.days);
  let streak = 0, end = 0;
  D.days.reduce((run, n, i) => { run = n ? run + 1 : 0; if (run > streak) { streak = run; end = i; } return run; }, 0);
  const week = Array(7).fill(0); D.days.forEach((n, i) => { week[new Date(Date.UTC(D.year, 0, 1 + i)).getUTCDay()] += n; });
  const months = Array(12).fill(0); D.days.forEach((n, i) => { months[new Date(Date.UTC(D.year, 0, 1 + i)).getUTCMonth()] += n; });
  const timed = sum(D.hours) || 1, night = sum(D.hours.slice(0, 6)), typed = sum(D.types.filter((t) => t !== "other").map((t) => D.byType[t]));
  return { active, all, streak, streakFrom: end - streak + 1, streakTo: end, week, months, timed: sum(D.hours), night, nightShare: night / timed, dawnShare: sum(D.hours.slice(5, 9)) / timed, weekendShare: (week[0] + week[6]) / (all || 1),
    typed, typedShare: typed / (D.points.length || 1), topDay: D.days.indexOf(Math.max(...D.days)), perDay: active ? all / active : 0 };
};
const RULES = [
  ["不落星", (D, f) => f.streak / 40, (D, f) => `连续 ${f.streak} 天没有熄灭`],
  ["夜行星", (D, f) => f.timed >= 30 ? f.nightShare / .2 : 0, (D, f) => `${pct(f.nightShare)} 的提交发生在 0 点到 6 点`],
  ["晨星", (D, f) => f.timed >= 30 ? f.dawnShare / .2 : 0, (D, f) => `${pct(f.dawnShare)} 的提交发生在 5 点到 9 点`],
  ["周末彗星", (D, f) => f.all >= 50 ? f.weekendShare / .36 : 0, (D, f) => `${pct(f.weekendShare)} 的${D.unit}落在周末`],
  ["星图测绘师", (D) => D.repoCount / 30, (D) => `在 ${D.repoCount} 个仓库留下了提交`],
  ["摆渡人", (D) => D.merged.n / 10, (D) => `${D.merged.n} 个 PR 合并进了别人的仓库`],
  ["修星匠", (D, f) => f.typed >= 30 ? D.byType.fix / f.typed / .4 : 0, (D, f) => `${pct(D.byType.fix / f.typed)} 的提交是在修复问题`],
  ["造星者", (D, f) => f.typed >= 30 ? D.byType.feat / f.typed / .42 : 0, (D, f) => `${pct(D.byType.feat / f.typed)} 的提交是新功能`],
  ["守望者", (D) => D.total.reviews / 120, (D) => `做了 ${D.total.reviews.toLocaleString("en-US")} 次代码评审`],
  ["超新星", (D, f) => f.active >= 20 ? D.days[f.topDay] / f.perDay / 7 : 0, (D, f) => `最亮的一天是平时的 ${(D.days[f.topDay] / f.perDay).toFixed(1)} 倍`],
];
/** @returns {{name: string, why: string, badges: {name: string, why: string}[]}} */
export const persona = (D, f = facts(D)) => {
  const ranked = RULES.map(([name, score, why]) => ({ name, score: score(D, f), why: why(D, f) })).sort((a, b) => b.score - a.score);
  const [first, ...rest] = ranked;
  if (!f.all) return { name: "待亮的星", why: `${D.year} 年还没有公开的贡献`, badges: [] };
  if (first.score < .25) return { name: "新生的星", why: `这一年亮过 ${f.active} 天，光还在路上`, badges: [] };
  return { name: first.name, why: first.why, badges: rest.filter((r) => r.score >= 1).slice(0, 4).map(({ name, why }) => ({ name, why })) };
};
