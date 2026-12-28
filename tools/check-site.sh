#!/usr/bin/env bash
# Compare every public URL of the site on two hosts: status, content type,
# redirect and body. Lines marked "!!" differ.
# Usage: tools/check-site.sh https://hopandeat.app https://hopandeat-bd237.web.app
# Expected differences between GitHub Pages and Firebase: apple-app-site-association
# is application/json on Firebase (octet-stream on Pages), /README.md is not
# published on Firebase (no .md is), and /l/ is 404 on Pages and 200 from invitePage.
# /l/, /og/l/ and /s/ pages carry their own host in the tags, so only their status is compared.
# From the shared place link on (1.4.1): /s/x is 404 on both (too short for a place ID,
# so placePage never asks Google), and og-place.png is 404 on Pages until it reaches main.
# /soporte.html, /soporte and /soporte?lang=en are 404 on Pages until the soporte branch is merged
# and served (Pages has no /soporte rewrite: /soporte stays 404 there for good).
# /ig and /tiktok (bio links, branch enlaces-redes) are 404 until that branch is deployed.
set -uo pipefail
A="${1:?first host}"; B="${2:?second host}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
URLS=( / /index.html /index /privacy.html /privacy /terms.html /terms
  /delete-account.html /delete-account /reviews.html /reviews /sorteo.html /sorteo
  /soporte.html /soporte "/soporte?lang=en" /ig /ig.html /tiktok /tiktok.html
  /404.html /404 /README.md /.well-known/assetlinks.json /.well-known/apple-app-site-association
  /app-icon.png /og-place.png /appstore.svg /googleplay.png /logo.png /og-invite.png /wordmark.png
  "/Screenshot%20hop%20and%20eat.jpeg" "/screenshot%20hop%20and%20eat%202.jpeg" "/screenshot%20hop%20and%20eat%203.jpeg"
  /fonts/Fraunces_700Bold.ttf /fonts/Inter_400Regular.ttf /fonts/Inter_700Bold.ttf
  /fonts/OFL-Fraunces.txt /fonts/OFL-Inter.txt "/privacy.html?lang=en" /nada
  "/l/check-site?t=x" "/s/x" /CNAME /_config.yml /firebase.json /.firebaserc
  /tools/deploy-hosting.sh /docs/ /dashboard.html /declaration-cryptologie-france.pdf )
row() {
  local h s ct loc sha
  h="$(curl -s --max-time 20 -D - -o "$TMP/body" "$1$2" | tr -d '\r')"
  s="$(printf '%s\n' "$h" | head -1 | awk '{print $2}')"
  ct="$(printf '%s\n' "$h" | grep -i '^content-type:' | head -1 | cut -d' ' -f2- | sed 's/; *charset=utf-8//I')"
  loc="$(printf '%s\n' "$h" | grep -i '^location:' | head -1 | cut -d' ' -f2-)"
  sha="$(shasum "$TMP/body" | cut -c1-8)"
  case "$2" in /l/*|/og/l/*|/s/*) sha="-";; esac
  printf '%s|%s|%s|%s' "$s" "$ct" "$loc" "$sha"
}
printf '   %-42s %-38s %s\n' URL "$A" "$B"
diffs=0
for u in "${URLS[@]}"; do
  a="$(row "$A" "$u")"; b="$(row "$B" "$u")"; m="  "
  [ "$a" = "$b" ] || { m="!!"; diffs=$((diffs+1)); }
  printf '%s %-42s %-38s %s\n' "$m" "$u" "$a" "$b"
done
echo "$diffs difference(s). Expected between GitHub Pages and Firebase: apple-app-site-association"
echo "(content type), /README.md (404 on Firebase), /l/ (200"
echo "from invitePage) and og-place.png (until it is on main). Between two Firebase hosts: none."
