import test from "node:test"; import assert from "node:assert/strict";
import { summarize, typeOf, wordsOf } from "./summary.mjs";
import { LOGIN, historyQuery } from "./github.mjs";
const repo = (nameWithOwner, n, isPrivate = false) => ({ repository: { nameWithOwner, isPrivate, stargazerCount: 1, primaryLanguage: { name: "Go", color: "#0ad" } }, contributions: { totalCount: n } });
const user = { login: "a", name: null, bio: null, createdAt: "2020-01-01T00:00:00Z", contributionsCollection: { totalCommitContributions: 9, totalPullRequestContributions: 1, totalIssueContributions: 0, totalPullRequestReviewContributions: 0, totalRepositoryContributions: 0,
  contributionCalendar: { totalContributions: 10, weeks: [{ contributionDays: [{ date: "2026-01-01", contributionCount: 4 }, { date: "2026-01-03", contributionCount: 6 }] }] }, commitContributionsByRepository: [repo("a/x", 7), repo("a/secret", 2, true)] } };
const c = (oid, iso, subject = "feat: sky") => ({ repo: "a/x", oid, iso, subject });
test("times keep the author's own clock and duplicates count once", () => {
  const d = summarize({ user, merged: [], mergedCount: 0, asOf: "2026-01-03T10:00:00Z", commits: [c("1", "2026-01-02T04:59:00+08:00"), c("1", "2026-01-02T04:59:00+08:00"), c("2", "2026-01-02T05:00:00+08:00", "Fix: x"), c("3", "2025-12-31T23:00:00+08:00")] });
  assert.deepEqual(d.points, [[1, 299, 0], [1, 300, 1]]); assert.equal(d.late.min, 299); assert.equal(d.sampled, true);
  assert.deepEqual(d.days, [4, 0, 6]); assert.equal(d.name, "a");
});
test("private repositories never reach the dataset", () => {
  assert.doesNotMatch(JSON.stringify(summarize({ user, merged: [], mergedCount: 0, asOf: "2026-01-03T10:00:00Z", commits: [] })), /secret/);
});
test("exact mode counts from commits", () => {
  const d = summarize({ user, merged: [], mergedCount: 0, exact: true, asOf: "2026-01-03T10:00:00Z", commits: [c("1", "2026-01-02T12:00:00+08:00")] });
  assert.deepEqual(d.days, [0, 1, 0]); assert.equal(d.total.commits, 1); assert.equal(d.repos[0].n, 1);
});
test("types, words and names", () => {
  assert.equal(typeOf("perf(ui)!: x"), "refactor"); assert.equal(typeOf("hello: x"), "other");
  assert.deepEqual(wordsOf(["feat(tui): add plugin", "fix(tui): list plugins"]), [["plugin", 2], ["tui", 2]]);
  assert.ok(LOGIN.test("a-b")); for (const bad of ["-a", "a--b", "a/b", "a\"b", "", "x".repeat(40)]) assert.ok(!LOGIN.test(bad), bad);
  assert.match(historyQuery('a/b"c', "id", 1, "2026-02-01T00:00:00Z"), /name: "b\\"c"/);
});
