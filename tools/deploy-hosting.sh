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

# The exact list firebase deploy will upload, from the CLI's own file lister
# with the ignore of firebase.json.
FIREBASE_BIN="$(readlink -f "$(command -v firebase)")"
LIST_FILES="$(dirname "$FIREBASE_BIN")/../listFiles.js"
[ -f "$LIST_FILES" ] || { echo "STOP: cannot find firebase-tools listFiles.js to check the upload"; exit 1; }
UPLOAD="$(cd "$DIR" && node -e '
  const { listFiles } = require(process.argv[1]);
  const ignore = require(process.cwd() + "/firebase.json").hosting.ignore;
  console.log(listFiles(".", ignore).sort().join("\n"));' "$LIST_FILES")"

BAD="$(printf '%s\n' "$UPLOAD" | grep -i -E '(\.md$|(^|/)dashboard\.html$|\.pdf$|^CNAME$|^_config\.yml$|^firebase\.json$|^\.firebaserc$|^tools/|^docs/)' || true)"
[ -z "$BAD" ] || { echo "STOP: these files would be published:"; printf '%s\n' "$BAD" | sed 's/^/  /'; exit 1; }
printf '%s\n' "$UPLOAD" | grep -q -x 'index.html' || { echo "STOP: index.html missing"; exit 1; }
printf '%s\n' "$UPLOAD" | grep -q -x '.well-known/assetlinks.json' || { echo "STOP: .well-known/assetlinks.json missing"; exit 1; }
printf '%s\n' "$UPLOAD" | grep -q -x '.well-known/apple-app-site-association' || { echo "STOP: apple-app-site-association missing"; exit 1; }

echo "Ref:    $REF"
echo "Commit: $(git -C "$REPO" log -1 --format='%h %s (%cd)' --date=short "$SHA")"
echo "Folder: $DIR"
echo "Files to upload ($(printf '%s\n' "$UPLOAD" | wc -l | tr -d ' ')):"
printf '%s\n' "$UPLOAD" | sed 's/^/  /'
read -r -p "Deploy ONLY hosting to $PROJECT? [y/N] " answer
[ "$answer" = "y" ] || { echo "Nothing deployed."; exit 1; }
cd "$DIR"
firebase deploy --only hosting --project "$PROJECT" --message "$REF $(git -C "$REPO" rev-parse --short "$SHA")"
