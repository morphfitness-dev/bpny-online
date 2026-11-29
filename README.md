# BPNY Online

Vision and decision-making training for young hockey athletes, done at home. Athletes log in with a code from their coach and run the sessions scheduled for them; the coach builds workouts, schedules them, and follows results from an admin page.

- Plain HTML and JavaScript, no build step. Hosted on Netlify.
- Supabase (PostgreSQL + login) stores athletes, schedules and results. Athletes never touch tables directly: they only call a few database functions, and row-level security locks every table to the coach.

**Setting it up or running it day to day:** see [docs/SETUP.md](docs/SETUP.md).

## What is where

| Path | What it is |
|---|---|
| `site/` | The website exactly as deployed (Netlify publishes this folder). |
| `site/index.html` | Athlete page: code login, schedule, runs drills in a frame, saves results (keeps them on the device when offline). |
| `site/admin.html` | Coach page: athletes and consent, workouts, calendar, athlete programs, results, baselines, streaks and rewards, setup check. |
| `site/common.js` | Database calls for both pages, plus shared logic (continue from last level, baseline comparisons). |
| `site/charts.js` | Small chart helpers. |
| `site/drills-data.js` | The drill catalogue: names, descriptions, and the settings the coach can choose for each drill. |
| `site/drills/*.html` | One file per drill. Each works on its own too (open it in a browser). |
| `site/drills/kit.js` | Shared by every drill: receives settings from the athlete page and reports the result back. |
| `site/config.js` | The Supabase project address and public key. |
| `site/vendor/supabase.js` | The Supabase browser library (bundled copy). |
| `site/vendor/mediapipe/` | The camera pose-tracking library (MediaPipe Tasks Vision 1.1.0, Apache-2.0) used by the movement drills. The pose model itself loads from Google's model server. |
| `supabase/migrations/` | Database setup, in the order to run it. Each file is safe to run again. |
| `supabase/make-me-admin.sql` | Makes a login an admin. |
| `tests/` | Automated tests (below). |
| `tools/` | Maintenance scripts. |
| `docs/` | Setup guide, parent consent template, and the update notes from before this repository. |

## How a drill talks to the athlete page

1. The athlete page opens `drills/<id>.html` in a frame and, once it has loaded, sends `{ bpnyConfig: true, settings, autostart }`. Each key in `settings` is the id of a `<select>` on the drill's start screen.
2. When the drill ends it calls `BPNYKit.report(drillId, payload, getTrials)`. The payload holds `level`, `accuracy`, their labels, and `extras`; `getTrials` returns the round-by-round records, which the kit flattens and caps (400 rows, about 38 KB).
3. The athlete page saves it with the session id, the step number, the device details and the settings used.

Both directions only accept messages from the same website.

## Camera (movement) drills

Four trial drills where the athlete answers by moving to coloured spots on the floor: **Colour Spots**, **Sequence Run** (a series to repeat, forwards or backwards), **Memory Match** (N-back: move only on a match) and **Rule Switch** (white frame = own spot, orange frame = opposite spot). The laptop camera measures when the athlete starts moving, when they arrive and which spot they reached. Video never leaves the device; only positions and times are saved.

- `site/drills/move-kit.js` is the shared engine: page, camera and floor setup, start and arrival detection, trials, levels, feedback, results, and the **Demo** input (a simulated athlete, also used by the tests). Each drill page only describes its cues and correct answers in `makeTrial`.
- Room setup, cone positions and how answers are recorded: [docs/MOVEMENT-SETUP.md](docs/MOVEMENT-SETUP.md). Pictures: [docs/images/colour-spots-storyboard.png](docs/images/colour-spots-storyboard.png).
- `node tools/build-standalone.js` writes single-file copies to `dist/standalone/` that open straight from disk in Chrome, including `bpny-movement-drills.html` with all four behind a menu. Demo works offline; Camera works there too when online (the tracking library then loads from the jsdelivr CDN, since the copy in `site/vendor` is not in the file). Results are not saved in these copies.
- Not yet tried with a person in a real room.

## Adding or changing a drill

1. Put the drill in `site/drills/<id>.html`. Load `kit.js` before the drill's own script (`<script src="kit.js"></script>`), give the start screen a `startOverlay` element and a `startBtn` button, and call `BPNYKit.report(...)` when it ends. An existing drill of the same family is the best template.
2. Add it to `site/drills-data.js`: one entry in `BPNY_DRILLS`, and its settings in `BPNY_OPTS`. Every setting id and value listed there must exist on the drill's start screen (the tests check this).
3. If its reaction times are in milliseconds, add its id to the `MS` list in `site/admin.html` (round-by-round export).
4. Run `npm test`.

## Tests

```bash
npm install
```

```bash
npm test
```

- `npm run test:unit`: the drill kit gives exactly the results the old copied code gave (checked on random data against a frozen copy), and the catalogue lists every drill file.
- `npm run test:e2e`: in Chromium, every drill loads without errors, applies every setting it is sent, starts by itself and reports; every setting the coach can choose exists in the drill; the athlete page (login, today's session, saving each step, next drill) and the admin page (login, every tab) work against a stand-in backend.
- `npm run test:db`: starts a throw-away local PostgreSQL (needs PostgreSQL 16 or newer installed), applies the migrations twice and checks the security rules: what strangers, athletes and the coach can and cannot see or do, code login and lockout, results, streaks, deleting an athlete, and that re-running any one migration does not lock the coach out.

The tests use a stand-in for Supabase, not the real service. The admin page's **Setup check** tab is the check against the real project.

`npm run serve` serves the site locally. Without a real Supabase project in `config.js` the pages cannot log in; individual drills can be opened directly, e.g. `/drills/saccade-trainer.html`.

## Deploying

Pushing to the main branch redeploys the site if Netlify is connected to this repository (see [docs/SETUP.md](docs/SETUP.md), step 6). Database changes are never applied automatically: run new files from `supabase/migrations/` in the Supabase SQL Editor, in order.
