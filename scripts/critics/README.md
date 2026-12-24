# The critics' tools

People with a goal use the app in a browser version of it, against sample data or the real server code. Only for testing:
nothing here goes into the iPhone app. What they can't see: a real phone (camera, keyboard, Expo Go), real purchases, the
real AI.

Pictures, builds and logs go to `$CRITICS_DIR` (default: `critics` in the system's temp folder), never into the project.

| What                                                         | How                                                                                    |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Build the browser version (after every change)               | `scripts/critics/build.sh`                                                             |
| People: `p1`–`p94`, `q1`–`q21`, four at a time               | `scripts/critics/run.sh p1 q21`, or `run.sh all` (about 10 minutes, in the background) |
| Random tapping, 8 rounds                                     | `scripts/critics/run.sh tap`                                                           |
| Every page: cut text, holes, controls without a name         | `node scripts/critics/crawl.js <us\|en\|ro\|de> <w> <h> <light\|dark> <1\|2\|3> [big]` |
| Contrast and touch size                                      | `node scripts/critics/contrast.js light`                                               |
| Many pictures in one                                         | `python3 scripts/critics/grid.py name 6 'p1_*'` → `$CRITICS_DIR/pictures/name.png`     |
| The database file as a new Supabase project, and as a hacker | `node scripts/critics/database.mjs` (every `!!!` is a hole)                            |
| The app against the real server code                         | see below                                                                              |

First time: `mkdir -p $CRITICS_DIR/tools && cd $CRITICS_DIR/tools && npm init -y && npm i deno @electric-sql/pglite`

Against the real server code (accounts in memory, a stand-in AI, the real NHTSA):

```
scripts/critics/build.sh live
deno run --allow-all --no-check --node-modules-dir=none --config supabase/functions/vehicle/deno.json scripts/critics/live-server.mts &
OUT=live node scripts/critics/live-walk.js
```

Behind the cloud proxy add `DENO_CERT=/root/.ccr/ca-bundle.crt` and a `DENO_DIR` in `$CRITICS_DIR`.

## Reading the results

- `FAIL`: the person couldn't go on. Look at the last picture first: it can be the script (it wanted a button that rightly
  isn't there). `p30` fails on purpose: an ad that is too short can't be checked.
- `ERR`: an error in the app. Always real, except failed requests in `live-walk.js`, which are the point there.
- `CUT`, `OUT`, `HOLE`, `ENG`, `USW`, `UKW`: text cut off, off the screen, with a hole, or in the wrong language or country.
  `DOT |·` are the dots of `InfoLine`, not a mistake.
- Run several at once on a quiet machine only: a slow machine looks like a broken app.

A new person: one line in `people-3.js` (`x` = the phone, `K` = whole steps like "add a car", see `kit.js`).
