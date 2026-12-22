# GitHub Wrapped 2026

**English** · [简体中文](README.zh-CN.md)

A year of GitHub activity, exposed as a star trail. Every trail is one real commit: the angle is the time of day, the distance from the centre is the date, and the colour is the kind of commit.

Live at [2026.cognia.cn](https://2026.cognia.cn). Enter a GitHub username, or open `https://2026.cognia.cn/<username>`, to see any personal account. The interface is in Chinese.

![Four moments of the share film: the finished star trail, the flight through the year, the 24-hour dial and the earned title](docs/preview.jpg)

## What it makes

- **A scrolling page** with up to fifteen chapters. A chapter appears only when the data has something to show.
- **A share card** as a 1080×1440 JPEG, in three skies.
- **A 30-second vertical film** with music, rendered in the browser and never uploaded. Every cut falls on a downbeat, and the notes come from the weekly, hourly and busiest-day commit counts. It exports at 30 fps (about 15 MB) or 60 fps (about 65 MB) and needs a browser with WebCodecs.

## How it is built

There is no build step and there are no runtime dependencies to install.

| Path | Purpose |
| --- | --- |
| `public/` | The page: plain ES modules and WebGL2. `sky.js` renders the sky, `chapters.js` holds the copy and scenes, `persona.js` the title rules, `card.js` the card, `film.js` the film and `score.js` its music. |
| `worker/` | A Cloudflare Worker. `/api/u/<username>` queries GitHub, caches the answer for six hours and allows twelve lookups a minute per visitor. |
| `shared/` | Queries and statistics used by both the Worker and the offline scripts, with their tests. |
| `scripts/` | Refreshes the home page data and subsets the fonts. |

## Run it

You need Node.js (tested with 26) and [Wrangler](https://developers.cloudflare.com/workers/wrangler/).

```bash
npx wrangler dev
```

Lookups need a GitHub token. Use a classic token with **no scopes**, which can only read public data. For local work put `GITHUB_TOKEN=<token>` in `.dev.vars`; for production store it as a secret:

```bash
npx wrangler secret put GITHUB_TOKEN
```

Without the token the page still works, but the lookup form is hidden.

```bash
node --test shared/
```

## Deploy your own

Change `name` and `routes` in `wrangler.jsonc`, then run `npx wrangler deploy`.

The home page shows one account from `public/data.json`, which is counted offline from every commit and deduplicated by commit id. To rebuild it, list your commit emails as `GH_EMAILS` in `.env`, replace the username in `scripts/` and in `OWNER` at the top of `public/app.js`, and run `scripts/update.sh`. It needs `gh`, `git` and `jq`.

After changing any copy, run `scripts/build-fonts.sh`, because the fonts contain only the characters in use. It needs [uv](https://docs.astral.sh/uv/) and the original fonts:

- [Smiley Sans 2.0.1](https://github.com/atelier-anchor/smiley-sans/releases/tag/v2.0.1) at `.cache/fonts/smiley/SmileySans-Oblique.ttf`
- [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) at `.cache/fonts/noto/NotoSansSC.ttf`

## What the numbers mean

- Only public repositories are read. Private contributions appear only as the total GitHub itself publishes.
- For looked-up accounts, totals come from GitHub, while times, words and commit types are sampled from the ten most active public repositories.
- Times are in each commit author's own time zone.

## License

[AGPL-3.0](LICENSE). Bundled fonts and the MP4 writer keep their own licences; see [NOTICE](NOTICE).
