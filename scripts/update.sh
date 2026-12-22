#!/bin/sh
# Refresh public/data.json from GitHub. Needs gh (logged in), git, jq and node, plus GH_EMAILS in .env.
set -e
cd "$(dirname "$0")/.."
. ./.env; export GH_EMAILS
mkdir -p .cache; rm -rf .cache/repos; mkdir .cache/repos
node scripts/fetch-profile.mjs > .cache/profile.json &
gh search prs --author MaxQian888 --created 2026-01-01..2026-12-31 --visibility public --limit 200 --json repository,state > .cache/prs.json &
wait
# MaxQian888/cognia-next is skipped: its whole history is inside cognia-labs/cognia.
jq -r '.data.user.contributionsCollection.commitContributionsByRepository[].repository | select(.isPrivate | not) | .nameWithOwner' .cache/profile.json \
  | grep -vx MaxQian888/cognia-next | xargs -P 6 -n 1 ./scripts/clone-history.sh
node scripts/build-data.mjs
