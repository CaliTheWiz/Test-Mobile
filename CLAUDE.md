# Working rules for this repo

Read this first, every session. Then read `docs/TASKS.md`.

## What this is

A phone game played from a home-screen link (GitHub Pages serves `index.html` from the root of `main`). It plays like
old-school RuneScape on mobile: tap to walk, tap to act, press and hold for a list of options, fights by the 0.6 s tick,
small numbers with room to grow, and the map, orbs, tabs and bag on the right of the screen. `README.md` explains the
code; `docs/DESIGN.md` and `docs/CITY.md` hold the design as built.

The owner plays each build on a real phone and sends short notes. The names, story and big design choices are theirs:
use neutral placeholders, do not invent lore, and ask before changing what kind of game this is.

## How work is done here

1. **Every piece of feedback becomes a task** in `docs/TASKS.md` before any code changes: a place in the game, what is
   wrong, and a check that can pass or fail. If a note is too vague to write a check for, ask one short question.
2. **Take the "before" picture first** (`npm run shot -- T012_before X Z ...`), then fix, then take the "after" from
   the same spot. Look at both pictures yourself.
3. **Someone who did not write the fix reviews it.** Give a separate agent only the task text and the two pictures
   (and the diff if it helps) and ask whether the check passes. If it says no, the task is not done.
4. **`npm test` must pass before every push.** It taps the game by finger in a phone-sized browser. If a fix breaks a
   check, fix the cause; never weaken a check to get a pass. When a task adds behaviour worth keeping, add a check for it.
5. **Closed stays closed.** When a task's check passes it moves to Done. Anything newly wrong nearby is a new task, not
   a reason to reopen the old one.
6. **Breadth before polish.** Work the list in the order a player would notice things, a batch at a time. One pass per
   task; a second pass is a new task.
7. **Report per task**: task number, what changed in plain words, pass or fail, and what could not be checked here.
   Things only the phone can show (how it feels, real frame rate, real touch) go under "Waiting on the phone".

## Each push

- `npm test` passes.
- Bump `VERSION` in `sw.js` and the build number in `src/index.html` (`#buildno`) together, and name the build in the
  commit message. The owner reads that number off the screen to say which build a note is about.
- Commit `index.html` (the built file) with the source. Push to `main`.
- GitHub Pages can serve the old page for up to ten minutes. Say so when reporting.

## Never, without asking

- Change the kind of game, the controls scheme, or the scale of the numbers.
- Add names, story or quest text beyond placeholders.
- Delete or reset saves, or change the save format without a migration.
- Add libraries or outside assets, or anything that needs a network at play time.
- Rewrite files wholesale for tidiness. Change what the task needs.

## Tools

- `npm run build` bundles `src/` into `index.html`.
- `npm test` builds, then runs `tests/touch_test.py` (Python with Playwright and Chromium). Pictures go to `tests/shots/`.
- `npm run shot -- NAME X Z [YAW] [TILT] [ZOOM] [--bag]` takes a picture of a place in the world.
- `python3 tests/tour.py NAME "X Z YAW TILT ZOOM" ...` takes several pictures in one go (YAW 0 looks north, 1.57 west, 3.14 south; a ZOOM of 5 to 7 is a view from far off). `python3 tests/sheet.py OUT COLS NAME...` joins pictures into one.
- `python3 tests/plan.py NAME X0 X1 Z0 Z1 [SCALE]` draws a plan of a place from what is really there. `GAME_HTML=/path/to/old/index.html` in front of any of these uses another build, for a before picture.
- In `src/`, many statements share one long line: a `//` comment added in the middle of a line cuts off the rest of it. Use `/* */` there.
- `python3 tests/drawcount.py` prints draws and triangles a frame at a set of places (what costs a phone most); `python3 tests/bridges.py NAME` pictures the hero on each bridge.
- In the page, `__game`, `__input` and `__renderer` are there for tests (`__game.player`, `__game.dbg.tappables()`, and so on).
- `python3 tests/panel.py NAME TAB X Z [YAW] [TILT] [ZOOM] [JS]` pictures a place with a side tab open. `python3 tests/worldmap.py --atlas` rewrites `src/atlas.js` (the game's table of chunks) from the world plan's one table; never edit `src/atlas.js` by hand.
- The wide world: `src/atlas.js` (what each chunk is), `src/land.js` (its shape), `src/ground.js` (ground by the chunk), `src/chunks.js` (what stands on a chunk, from a table of kinds of country), `src/bestiary.js` (its animals). Chunk E8 is region `chE8`: `__game.dbg.region('chE8')`.
- `python3 tests/arrive.py` times the frames after the hero arrives where new country must be made. Before a push, run the test so that a failure cannot be missed: `npm test > /tmp/t.log 2>&1; grep -v '^PASS' /tmp/t.log | tail; grep -q '^all passed' /tmp/t.log && git commit ...` (a pipe to `tail` hides the test's own exit code).
- The test machine draws about 5 frames a second. It cannot judge smoothness or feel.
