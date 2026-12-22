#!/bin/sh
# Commit-only (no trees, no blobs) bare clone of one public repo: clone-history.sh owner/name
d=".cache/repos/$(echo "$1" | tr / +).git"
[ -d "$d" ] && exit 0
GIT_TERMINAL_PROMPT=0 git -c http.lowSpeedLimit=1000 -c http.lowSpeedTime=20 \
  clone -q --bare --single-branch --filter=tree:0 "https://github.com/$1.git" "$d" || echo "failed: $1"
