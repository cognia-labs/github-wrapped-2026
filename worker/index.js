import { LOGIN, profileQuery, profileVariables, historyQuery, readHistory } from "../shared/github.mjs";
import { summarize } from "../shared/summary.mjs";

const json = (body, status, cache) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache } });

const graphql = async (env, query, variables) => {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST", signal: AbortSignal.timeout(15000), body: JSON.stringify({ query, variables }),
    headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, "content-type": "application/json", "user-agent": "star-trails-2026" },
  });
  if (!res.ok) { console.error("github", res.status, (await res.text()).slice(0, 200)); throw new Error(res.status === 403 || res.status === 429 ? "busy" : "github"); }
  return res.json();
};

const lookup = async (env, login) => {
  const vars = profileVariables(login);
  const { data, errors } = await graphql(env, profileQuery, vars);
  if (!data?.user) { if (errors?.some((e) => e.type === "NOT_FOUND")) throw new Error("missing"); console.error("profile", JSON.stringify(errors)?.slice(0, 300)); throw new Error("github"); }
  const { user, merged } = data;
  // Commit times come from the ten busiest public repositories. One that fails only thins the sample.
  const busy = user.contributionsCollection.commitContributionsByRepository.filter((r) => !r.repository.isPrivate).slice(0, 10);
  const parts = await Promise.allSettled(busy.map(async ({ repository: r, contributions }) =>
    readHistory(r.nameWithOwner, (await graphql(env, historyQuery(r.nameWithOwner, user.id, contributions.totalCount, vars.to))).data)));
  const failed = parts.filter((p) => p.status === "rejected");
  if (failed.length) console.warn("history", login, failed.length, String(failed[0].reason));
  if (busy.length && failed.length === busy.length) throw new Error("busy");
  return summarize({ user, commits: parts.flatMap((p) => p.value ?? []), asOf: vars.to, mergedCount: merged?.issueCount ?? 0, merged: (merged?.nodes ?? []).map((n) => n?.repository?.nameWithOwner).filter(Boolean) });
};

const FAIL = { missing: [404, "public, max-age=600"], busy: [503, "no-store"], github: [502, "no-store"] };

const api = async (request, env, ctx, path) => {
  if (path === "/api/ready") return json({ ready: Boolean(env.GITHUB_TOKEN) }, 200, "no-store");
  const login = /^\/api\/u\/([^/]+)$/.exec(path)?.[1];
  if (!login || !LOGIN.test(login)) return json({ error: "invalid" }, 400, "no-store");
  if (!env.GITHUB_TOKEN) return json({ error: "off" }, 503, "no-store");
  const cache = caches.default, key = new Request(new URL(`/api/u/${login.toLowerCase()}?v=2`, request.url));
  const hit = await cache.match(key);
  if (hit) return hit;
  const { success } = await env.LOOKUPS.limit({ key: request.headers.get("cf-connecting-ip") ?? "local" });
  if (!success) return json({ error: "slow" }, 429, "no-store");
  let res;
  try { res = json(await lookup(env, login), 200, "public, max-age=300, s-maxage=21600"); }
  catch (e) { const [status, age] = FAIL[e.message] ?? FAIL.github; if (!FAIL[e.message]) console.error("lookup", login, e); res = json({ error: FAIL[e.message] ? e.message : "github" }, status, age); }
  if (res.headers.get("cache-control") !== "no-store") ctx.waitUntil(cache.put(key, res.clone()));
  return res;
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
    if (url.pathname.startsWith("/api/")) return api(request, env, ctx, url.pathname);
    // Static files are served before this runs, so what is left is /<username>.
    const login = url.pathname.slice(1).replace(/\/$/, "");
    if (!LOGIN.test(login)) return new Response("Not found", { status: 404 });
    const page = await env.ASSETS.fetch(new URL("/", url));
    const title = `${login} 的 2026 星轨`, set = (attr, v) => ({ element: (e) => e.setAttribute(attr, v) });
    const out = new HTMLRewriter().on("title", { element: (e) => e.setInnerContent(title) }).on('meta[property="og:title"]', set("content", title))
      .on('meta[property="og:image"]', set("content", `${url.origin}/og-any.jpg`)).on('meta[property="og:url"]', set("content", `${url.origin}/${login}`)).transform(page);
    const res = new Response(out.body, out); res.headers.set("x-robots-tag", "noindex"); res.headers.delete("etag");
    return res;
  },
};
