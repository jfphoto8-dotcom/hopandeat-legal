#!/usr/bin/env bash
# Publish hopandeat.app on Firebase Hosting from a git ref (default origin/main),
# never from the working folder: the folder can hold private files (dashboard.html).
# Usage: tools/deploy-hosting.sh [ref]     e.g. tools/deploy-hosting.sh origin/main
set -euo pipefail
REF="${1:-origin/main}"
PROJECT=hopandeat-bd237
REPO="$(cd "$(dirname "$0")/.." && pwd)"

git -C "$REPO" fetch origin --quiet
SHA="$(git -C "$REPO" rev-parse --verify "$REF^{commit}")"
DIR="$(mktemp -d "${TMPDIR:-/tmp}/hopandeat-web.XXXXXX")"
git -C "$REPO" archive "$SHA" | tar -x -C "$DIR"

[ -f "$DIR/firebase.json" ] || { echo "STOP: $REF has no firebase.json"; exit 1; }
for f in dashboard.html declaration-cryptologie-france.pdf; do
  [ ! -e "$DIR/$f" ] || { echo "STOP: $f is committed in $REF"; exit 1; }
done

echo "Ref:    $REF"
echo "Commit: $(git -C "$REPO" log -1 --format='%h %s (%cd)' --date=short "$SHA")"
echo "Folder: $DIR"
echo "Files (firebase.json ignores CNAME, _config.yml, tools/ and its own config):"
(cd "$DIR" && find . -type f | sed 's|^\./||' | sort | sed 's/^/  /')
read -r -p "Deploy ONLY hosting to $PROJECT? [y/N] " answer
[ "$answer" = "y" ] || { echo "Nothing deployed."; exit 1; }
cd "$DIR"
firebase deploy --only hosting --project "$PROJECT" --message "$REF $(git -C "$REPO" rev-parse --short "$SHA")"
