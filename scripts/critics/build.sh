#!/bin/sh
# The browser version of the app, for the critics: build.sh (sample data) or build.sh live (talks to live-server.mts).
# The iPhone and Android apps never use any of this.
cd "$(dirname "$0")/../.." || exit 1
DIR="${CRITICS_DIR:-${TMPDIR:-/tmp}/critics}"
OUT="$DIR/web"
mkdir -p "$DIR"
if [ -e metro.config.js ]; then echo "metro.config.js already exists: not touching it"; exit 1; fi
if [ "$1" = live ]; then
  OUT="$DIR/live"
  export CRITICS_LIVE=1 EXPO_PUBLIC_API_MODE=live EXPO_PUBLIC_SUPABASE_URL=http://localhost:9999 EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_test
  export EXPO_PUBLIC_PRIVACY_URL=https://example.com/privacy EXPO_PUBLIC_TERMS_URL=https://example.com/terms EXPO_PUBLIC_SUPPORT_EMAIL=help@example.com
else
  export EXPO_PUBLIC_API_MODE=mock
fi
trap 'rm -f metro.config.js' EXIT INT TERM
echo "module.exports = require('./scripts/critics/metro-web');" > metro.config.js
rm -rf "$OUT.new"
CI=1 npx expo export --platform web --output-dir "$OUT.new" > "$DIR/build.log" 2>&1
if [ -d "$OUT.new/_expo" ]; then rm -rf "$OUT"; mv "$OUT.new" "$OUT"; echo "built $OUT"; else tail -5 "$DIR/build.log"; exit 1; fi
