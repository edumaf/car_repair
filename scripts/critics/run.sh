#!/bin/sh
# Several people at once, four at a time: ./run.sh p1 p2 q3 · ./run.sh all · ./run.sh tap (random tapping, 8 rounds)
cd "$(dirname "$0")" || exit 1
DIR="${CRITICS_DIR:-${TMPDIR:-/tmp}/critics}"
export CRITICS_DIR="$DIR"
mkdir -p "$DIR/logs"
[ "$1" = all ] && set -- $(seq -f 'p%g' 1 94) $(seq -f 'q%g' 1 21)
if [ "$1" = tap ]; then
  set -- "buyer us 390 844 light 1" "dealer ro 390 844 dark 2" "seller en 375 667 light 3" "owner ro 430 932 light 4" \
    "buyer en 430 932 dark 5" "dealer us 390 844 light 6" "seller ro 375 667 dark 7" "owner en 390 844 dark 8"
  printf '%s\n' "$@" | xargs -P 4 -I{} sh -c 'n=$(echo "{}" | cut -d" " -f6); PORT=$((8100 + n)) timeout 100 node tapper.js {} > "$CRITICS_DIR/logs/tap$n.txt" 2>&1 || echo "FAIL stopped" >> "$CRITICS_DIR/logs/tap$n.txt"'
  grep -hE "taps|errors [1-9]|FAIL|BAD SCREEN|AFTER|ERR" "$DIR"/logs/tap*.txt | cut -c1-200
  exit 0
fi
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c 'PORT=$((8200 + $(printf "%s" "{}" | cksum | cut -d" " -f1) % 1700)) timeout 100 node walk.js {} > "$CRITICS_DIR/logs/{}.txt" 2>&1 || echo "FAIL {} stopped" >> "$CRITICS_DIR/logs/{}.txt"'
for id in "$@"; do grep -hE "^FAIL|MISSING|ERR|errors [1-9]" "$DIR/logs/$id.txt" | cut -c1-220; done
echo "$# done, logs in $DIR/logs, pictures in $DIR/pictures"
