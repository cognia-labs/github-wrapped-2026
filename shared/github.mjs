// GitHub GraphQL access shared by the Worker (any user) and scripts/build-data.mjs.
export const YEAR = 2026;
export const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export const profileQuery = `query($login: String!, $from: DateTime!, $to: DateTime!, $merged: String!) {
  user(login: $login) {
    id login name bio createdAt
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) { nodes { stargazerCount } }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions totalRepositoryContributions restrictedContributionsCount
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
      commitContributionsByRepository(maxRepositories: 100) { repository { nameWithOwner isPrivate stargazerCount primaryLanguage { name color } } contributions { totalCount } }
    }
  }
  merged: search(query: $merged, type: ISSUE, first: 100) { issueCount nodes { ... on PullRequest { repository { nameWithOwner } } } }
}`;
export const profileVariables = (login, now = new Date()) => {
  const end = new Date(Date.UTC(YEAR, 11, 31, 23, 59, 59));
  return { login, from: `${YEAR}-01-01T00:00:00Z`, to: (now < end ? now : end).toISOString(), merged: `author:${login} -user:${login} is:pr is:merged is:public merged:${YEAR}-01-01..${YEAR}-12-31` };
};

/** One request per repository. Busy ones are read in equal time windows so the sample covers the whole year. */
export const historyQuery = (repo, authorId, count, to) => {
  const [owner, name] = repo.split("/").map((s) => JSON.stringify(s));
  const start = Date.UTC(YEAR, 0, 1), span = Date.parse(to) - start, parts = Math.min(6, Math.ceil(count / 100));
  const windows = Array.from({ length: parts }, (_, i) => {
    const at = (k) => new Date(start + (span * k) / parts).toISOString();
    return `w${i}: history(first: 100, author: { id: ${JSON.stringify(authorId)} }, since: "${at(i)}", until: "${at(i + 1)}") { nodes { oid messageHeadline author { date } } }`;
  });
  return `{ repository(owner: ${owner}, name: ${name}) { defaultBranchRef { target { ... on Commit { ${windows.join(" ")} } } } } }`;
};
export const readHistory = (repo, data) => Object.values(data?.repository?.defaultBranchRef?.target ?? {}).flatMap((w) => w.nodes.map((c) => ({ repo, oid: c.oid, iso: c.author.date, subject: c.messageHeadline })));
