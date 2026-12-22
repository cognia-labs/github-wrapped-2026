// Turns raw GitHub answers into the dataset the page draws. Pure, so the Worker and the build script agree.
import { YEAR } from "./github.mjs";
export const TYPES = ["feat", "fix", "refactor", "test", "docs", "chore", "other"];
const ALIAS = { feature: "feat", features: "feat", bugfix: "fix", hotfix: "fix", fixes: "fix", perf: "refactor", style: "refactor", tests: "test", doc: "docs", build: "chore", ci: "chore", deps: "chore", revert: "chore", release: "chore" };
export const typeOf = (subject) => {
  const m = /^(\w+)(?:\(.*?\))?!?:/.exec(subject);
  const t = m && (ALIAS[m[1].toLowerCase()] ?? m[1].toLowerCase());
  return TYPES.includes(t) ? t : "other";
};
const DAY = 864e5, START = Date.UTC(YEAR, 0, 1);
export const dayOf = (iso) => Math.round((Date.parse(iso.slice(0, 10)) - START) / DAY);

const STOP = new Set(("the and for with from into that this when not are but all its has have was were will only also more than then them they their after before over under via per out off use uses used using add adds added adding fix fixes fixed fixing feat feature refactor update updates updated updating remove removes removed merge merged branch pull request test tests testing docs chore commit commits make makes made set sets get new support supports keep keeps let lets allow allows show shows move moves one two each every any own same instead about between while where what which who how can does did should would could must may might bump wip main master dev develop minor major patch version initial readme change changes changed improve improves improved improvement create creates created delete deleted drop drops dropped rename clean cleanup handle handles ensure run runs running co authored signed http https www com org github without across during against still just some most other through till until stop stops start starts read reads write writes give gives take takes put puts name names file files code line lines part your our his her you was been being because so if else tag tags deps release released it is on in to of at by an as or no do be up we he me my us").split(" "));
/** Words from commit subjects, counted once per commit. Conventional scopes count as words. */
export const wordsOf = (subjects) => {
  const count = new Map(), segmenter = new Intl.Segmenter("zh", { granularity: "word" });
  for (const s of subjects) {
    const text = s.replace(/^(\w+)(\((.*?)\))?!?:/, (_, _t, _p, scope) => `${scope ?? ""} `).replace(/\w+:\/\/\S+|[0-9a-f]{7,40}|@\S+/g, " ");
    const words = new Set((text.toLowerCase().match(/[a-z][a-z+#]{2,17}/g) ?? []).filter((w) => !STOP.has(w)));
    if (/\p{Script=Han}/u.test(text)) for (const { segment } of segmenter.segment(text)) if (/^\p{Script=Han}{2,6}$/u.test(segment)) words.add(segment);
    for (const w of words) count.set(w, (count.get(w) ?? 0) + 1);
  }
  // "plugin" and "plugins" are one word to a reader.
  for (const [w, n] of count) if (w.endsWith("s") && count.has(w.slice(0, -1))) { const one = w.slice(0, -1); count.set(one, count.get(one) + n); count.delete(w); }
  return [...count].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 28);
};

/**
 * user: GraphQL profile; commits: [{repo, oid, iso, subject}] with local time in iso; merged: names of outside repositories.
 * `exact` means commits holds every commit, so per-day and per-repo numbers come from it instead of from GitHub's totals.
 */
export const summarize = ({ user, merged, mergedCount, commits, exact = false, asOf }) => {
  const cc = user.contributionsCollection, last = dayOf(asOf);
  const seen = new Set();
  commits = commits.filter((c) => c.iso.startsWith(String(YEAR)) && dayOf(c.iso) <= last && !seen.has(c.oid) && seen.add(c.oid)).sort((a, b) => Date.parse(a.iso) - Date.parse(b.iso));
  const days = Array(last + 1).fill(0), hours = Array(24).fill(0), byType = Object.fromEntries(TYPES.map((t) => [t, 0])), counted = {};
  const calendar = cc.contributionCalendar?.weeks?.flatMap((w) => w.contributionDays) ?? [];
  let late = null;
  const points = commits.map((c) => {
    const type = typeOf(c.subject), d = dayOf(c.iso), h = +c.iso.slice(11, 13), min = h * 60 + +c.iso.slice(14, 16);
    hours[h]++; byType[type]++; counted[c.repo] = (counted[c.repo] ?? 0) + 1;
    if (exact) days[d]++;
    // The latest night: closest to, but before, 5 in the morning.
    if (min < 300 && (!late || min > late.min)) late = { day: d, min, repo: c.repo, subject: c.subject.slice(0, 120) };
    return [d, min, TYPES.indexOf(type)];
  });
  if (!exact) for (const { date, contributionCount } of calendar) { const d = dayOf(date); if (d >= 0 && d <= last) days[d] = contributionCount; }
  const repos = cc.commitContributionsByRepository.filter((r) => !r.repository.isPrivate)
    .map(({ repository: r, contributions }) => ({ name: r.nameWithOwner, n: exact ? (counted[r.nameWithOwner] ?? 0) : contributions.totalCount, stars: r.stargazerCount ?? 0, lang: r.primaryLanguage?.name ?? null, color: r.primaryLanguage?.color ?? null }))
    .filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
  const langs = new Map();
  for (const r of repos) if (r.lang) langs.set(r.lang, { name: r.lang, color: r.color ?? "#a7b0d6", n: (langs.get(r.lang)?.n ?? 0) + r.n });
  const created = user.createdAt.startsWith(String(YEAR)) ? dayOf(user.createdAt) : 0;
  const total = exact ? commits.length : cc.totalCommitContributions;
  return {
    year: YEAR, login: user.login, name: user.name || user.login, bio: user.bio || "", asOf: asOf.slice(0, 10), first: created, last,
    unit: exact ? "提交" : "贡献", sampled: points.length < total,
    total: { commits: total, contributions: exact ? total + cc.totalPullRequestContributions + cc.totalIssueContributions + cc.totalPullRequestReviewContributions + cc.totalRepositoryContributions : cc.contributionCalendar.totalContributions,
      prs: cc.totalPullRequestContributions, issues: cc.totalIssueContributions, reviews: cc.totalPullRequestReviewContributions, newRepos: cc.totalRepositoryContributions,
      hidden: cc.restrictedContributionsCount ?? 0, followers: user.followers?.totalCount ?? 0, stars: (user.repositories?.nodes ?? []).reduce((a, r) => a + r.stargazerCount, 0) },
    official: cc.contributionCalendar.totalContributions,
    types: TYPES, byType, days, hours, points, late, words: wordsOf(commits.map((c) => c.subject)),
    repoCount: repos.length, repos: repos.slice(0, 40), langs: [...langs.values()].sort((a, b) => b.n - a.n).slice(0, 8),
    merged: { n: mergedCount, repos: [...new Set(merged)] },
  };
};
