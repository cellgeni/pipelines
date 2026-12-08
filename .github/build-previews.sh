#!/usr/bin/env bash
# Build each open pull request's pages into <out>/pr-preview/pr-<N>/, with this checkout's framework
# (main's), never the pull request's: only its site.json, pages/ and homepage/ are taken.
#
#   .github/build-previews.sh <out> <list>
#
# <list>: one "<number> <commit>" per line; each commit already fetched. Writes <list>.tsv beside it:
# "<number>\t<commit>\tok|failed\t<ids of the pages the pull request changes>", for the preview comments.
set -uo pipefail

out=$(cd "$1" && pwd)
list=$2
fw="$PWD/pipeline-pages/framework"
base=$(git rev-parse HEAD)
: > "$list.tsv"

while read -r n sha <&3; do        # fd 3: nothing in the loop can eat the list
  [ -n "${n:-}" ] || continue
  dest="$out/pr-preview/pr-$n"
  tmp=$(mktemp -d)
  status=ok
  if git archive "$sha" site.json pages homepage | tar -x -C "$tmp" \
     && python3 "$fw/build.py" --site "$tmp" -o "$dest"; then
    :
  else
    status=failed
    echo "::warning::Pull request #$n ($sha): the preview didn't build"
  fi
  # The page folders it changes, against where it branched from main (names kept to safe characters).
  changed=$(git diff --name-only "$(git merge-base "$base" "$sha")" "$sha" -- pages/ \
            | cut -d/ -f2 | grep -E '^[A-Za-z0-9._-]+$' | sort -u \
            | while read -r id; do [ -f "$dest/$id.html" ] && printf '%s ' "$id"; done)
  printf '%s\t%s\t%s\t%s\n' "$n" "$sha" "$status" "${changed% }" >> "$list.tsv"
  rm -rf "$tmp"
done 3< "$list"
