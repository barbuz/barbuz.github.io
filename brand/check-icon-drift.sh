#!/usr/bin/env bash
# Compares each copy in brand/app-icons/ with the app repo it came from, using
# the "Copied from" table in brand/app-icons/README.md as the map. Nothing in
# the build can see those repos, so this is the only thing that notices an app
# shipping a new icon.
#
#   0  every copy matches its source
#   1  at least one copy has drifted
#   2  a source could not be read, so nothing can be said about it
#
# Drift is reported, not failed: a red run every day is noise, and the issue is
# the notification. An unreadable source is a failure, because "unreachable" and
# "changed" are not the same thing.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TABLE="$ROOT/brand/app-icons/README.md"

AUTH=()
[ -n "${GITHUB_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $GITHUB_TOKEN")

drift=0
unread=0

while IFS='|' read -r left right; do
  file=$(printf '%s' "$left" | tr -d ' `')
  src=$(printf '%s' "$right" | tr -d ' `')
  [ -z "$file" ] && continue

  repo=${src%%/*}
  path=${src#*/}
  url="https://raw.githubusercontent.com/barbuz/$repo/main/$path"

  if ! remote=$(curl -fsSL "${AUTH[@]}" "$url" | sha256sum | cut -d' ' -f1); then
    echo "unreadable  $file  $url"
    unread=$((unread + 1))
    continue
  fi

  if [ ! -f "$ROOT/brand/app-icons/$file" ]; then
    echo "missing     $file  (the table names a file that is not there)"
    unread=$((unread + 1))
    continue
  fi

  local_sum=$(sha256sum "$ROOT/brand/app-icons/$file" | cut -d' ' -f1)
  if [ "$remote" = "$local_sum" ]; then
    echo "same        $file"
  else
    echo "drifted     $file  local ${local_sum:0:12}  source ${remote:0:12}"
    drift=$((drift + 1))
  fi
done < <(grep -E '^\| `' "$TABLE" | sed 's/^|//; s/|$//')

[ "$unread" -gt 0 ] && exit 2
[ "$drift" -gt 0 ] && exit 1
exit 0
