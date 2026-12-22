// Build public/data.json from the cached GitHub profile and local git histories. Run through scripts/update.sh.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { summarize } from "../shared/summary.mjs";
const MINE = new Set((process.env.GH_EMAILS ?? "").split(",").filter(Boolean));
if (!MINE.size) throw new Error("Set GH_EMAILS to the commit emails linked to the account");
const { user } = JSON.parse(readFileSync(".cache/profile.json", "utf8")).data;
// The clones hold commits only. Reading .mailmap would fetch trees over the network, repo by repo.
const log = (dir) => execFileSync("git", ["-C", dir, "-c", "log.mailmap=false", "log", "HEAD", "--since=2025-12-31", "--format=%H%x1f%ae%x1f%aI%x1f%s"], { maxBuffer: 1 << 28, env: { ...process.env, GIT_NO_LAZY_FETCH: "1" } }).toString().split("\n").filter(Boolean);
const commits = readdirSync(".cache/repos").flatMap((d) => log(`.cache/repos/${d}`).map((l) => l.split("\x1f")).filter(([, email]) => MINE.has(email))
  .map(([oid, , iso, subject]) => ({ repo: d.replace(/\.git$/, "").replace("+", "/"), oid, iso, subject })));
const outside = JSON.parse(readFileSync(".cache/prs.json", "utf8")).filter((p) => p.state === "merged" && !/^(MaxQian888|cognia-labs)\//.test(p.repository.nameWithOwner)).map((p) => p.repository.nameWithOwner);
const asOf = commits.map((c) => c.iso).sort().at(-1);
const data = summarize({ user, commits, exact: true, asOf, merged: outside, mergedCount: outside.length });
writeFileSync("public/data.json", JSON.stringify(data));
console.log({ asOf, commits: data.points.length, repos: data.repoCount, total: data.total, late: data.late, merged: data.merged.n, langs: data.langs.map((l) => `${l.name} ${l.n}`).join(", "), words: data.words.map((w) => w.join(" ")).join(", ") });
