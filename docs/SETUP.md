# BPNY Online: setup guide

Coach-run site: athletes train at home with a code; the coach manages everything from the admin page.

## What this is

- Two pages: `index.html` (athletes: type a code, tap today's session on the calendar and it starts) and `admin.html` (coach: athletes, consent, workouts, calendar, athlete programs, results graphs, baselines, streaks and rewards, setup check). Hosted on Netlify. Logins, schedules and scores live in a Supabase database.
- Athletes see only their own schedule, streak, badges, graphs and results. No board, no other athletes.
- The coach builds workouts (bundles of drills with settings), then clicks days on the calendar to schedule them for one athlete, a group, or everyone, optionally repeating weekly.
- Streak = scheduled sessions finished / scheduled sessions over the last 28 days. Only scheduled days count; it never resets.
- The older single-file hub (`bpny-hub.html` / `BPNY-Training-App.html`) is separate and not needed.

## What has been tested, and what has not

- **Tested automatically** (`npm test`, see the README): the database rules on a local PostgreSQL with a small stand-in for Supabase's login roles; every drill loading, taking its settings and starting by itself in Chromium; the athlete page and the admin page against a stand-in backend.
- **Not tested:** the pages talking to the real Supabase project (that is what the admin page's **Setup check** tab is for: run it after steps 1 to 6 and if anything fails, note exactly what it says), Safari, Firefox, phones, Chromebooks, a projector or a big TV, and any drill played start to finish by a real athlete after these changes.
- Supabase and Netlify menu names below may have changed. Treat them as guides and verify.

## Step 1: Supabase project

Make a project (a new one named "bpny" keeps this apart from anything else). Free plan limits (how many projects, pausing when unused, backups) change: check supabase.com/pricing before real use.

## Step 2: Create the tables

Supabase > **SQL Editor** > **New query**. Paste the whole of each file in `supabase/migrations/`, **one at a time, in name order**, and press **Run** after each:

1. `20261101000100_initial_schema.sql`
2. `20261101000200_schedule_streaks_badges.sql`
3. `20261101000300_round_by_round_trials.sql`

Each should finish without errors. Every file is safe to run again, and re-running any one of them on its own does not remove access granted by the others (this is tested). If you are ever unsure, run all of them again in order.

## Step 3: Make yourself admin

1. Supabase > **Authentication** > **Users** > **Add user**. Use your email and a long, unique password. Choose the option that skips email confirmation if offered.
2. SQL Editor: open `supabase/make-me-admin.sql`, replace `PUT-YOUR-ADMIN-EMAIL-HERE` with that email, Run. It should show one row with your email.

## Step 4: Turn on anonymous sign-ins

Supabase > **Authentication** > **Sign In / Providers** (the name may differ) > allow anonymous sign-ins.

Athletes use this behind the scenes: they are signed in anonymously, then their code links that browser to their record. Leave "allow new users to sign up" as it is: strangers who sign up get no access to anything, because every table is locked to admins. It is not confirmed whether turning sign-ups off would also block anonymous sign-ins, so do not change it unless the Setup check still passes afterwards.

## Step 5: Put your two project values in `site/config.js`

Supabase > **Project Settings** > **API** (or "API Keys"). Copy the Project URL and the public key (called "anon" or "publishable") into `site/config.js`.

**Never** put the `service_role` or "secret" key anywhere in this project. The public key is meant to be visible; the database rules are what protect the data.

## Step 6: Put the site on Netlify

Either way works:

- **From GitHub (recommended):** Netlify > **Add new site** > **Import an existing project** > pick this repository. `netlify.toml` tells Netlify to publish the `site/` folder with no build step. Every push to the main branch then redeploys by itself.
- **By hand:** Netlify > **Deploys** > drag the `site/` folder (not the whole repository, not a zip) onto the drag-and-drop area. Do this again after every change.

The athlete page is the site's address; the admin page is that address plus `/admin.html`.

## Step 7: Check it

Open `/admin.html`, log in, open the **Setup check** tab, press **Run check**. Everything should say OK, including "Round-by-round storage is installed".

Then **Athletes** > **Add athlete** (tick consent), copy the code, open the athlete page in another browser or a private window, type the code, and run one drill. The result should appear under **Results**.

## Day to day

- **Add athlete:** records name, group, parent name, and consent (checkbox, date, note). The 12-character code is shown **once**; only a scrambled version is stored. Lost code: use **New code** (the old code and any signed-in devices stop working).
- **No consent recorded** = that athlete cannot log in and cannot be assigned drills.
- **Workouts tab:** build a bundle of drills with settings, in order, and save it. Edit / Duplicate / Delete. Changing a workout later does not change sessions already on the calendar. Each drill has "Starting level each session": *Continue from last level* (default) or *Always start at the level set here*.
- **Calendar tab:** 1) pick who (one athlete, a group, or everyone), 2) pick a workout, 3) click days. Each click saves at once. Tick "repeat every week for 4 weeks" first to add the same day for 4 weeks. Click the x on a chip to remove it (not allowed once an athlete has started that session; past days cannot be scheduled).
- **Athlete programs tab:** one calendar per athlete. Drag drills or workouts onto days, tailor each drill's settings for that athlete, copy and paste days, repeat a week, ramp a level, or copy another athlete's program.
- **Athletes see:** Home (streak %, today's session, badges), Schedule (tapping today's session starts it, drill after drill with a short countdown), Progress (graphs and baseline retest comparison).
- **Today only:** a session can be started on its own day. Future days are locked. A missed day stays missed.
- **Streaks & rewards tab:** the rules, an optional reward text per badge (shown to athletes), and a table of every athlete's streak, badges, and a checkbox to mark a reward as given.
- The first time on a device each drill shows its instructions; later runs start by themselves.
- **Results tab:** filters, run-by-run graph, monthly graph, and two downloads that follow the filters:
  - *Summary CSV*: one row per finished drill (accuracy, level, response time mean and spread, every drill-specific number as an `x_` column, refresh rate, screen, window, settings).
  - *Round-by-round CSV*: one row per round or trial. The `time_unit_for_rt_fields` column says whether `rt` / `answerRt` are in seconds or milliseconds (stop-and-go, pass-or-hold, saccade and peripheral trainers use milliseconds; the others use seconds). Up to 400 trials per run are kept, within a size limit (the summary then shows `trialsKept` / `trialsTotal`).
- **Baselines tab:** each baseline retest compared with the previous and the first (better / about the same / worse), per measure, with a CSV download.
- **Setup check tab:** checks and a full backup (JSON), which includes the round-by-round data.
- If the internet drops while an athlete finishes a drill, the result is kept on that device and uploaded later.

## Limits and things to know

- **Home scores are not directly comparable between homes:** screen size, refresh rate, brightness, window size, distance and room light all change flash and timing drills. Each result stores the screen size, window size and an estimated refresh rate (the chart hollows dots recorded at an unusual refresh rate). Compare an athlete with themselves on the same setup. Nothing verifies that the athlete did the work or looked where they should.
- **Input:** the drills assume a keyboard and a mouse or trackpad. Several need mouse clicks (the trackers) and number keys. Game controllers are not supported.
- **Not built:** two-factor login for the admin (use a long unique password), email or text reminders, notifications, a leaderboard, live updating (press Refresh), editing drills inside the site.
- **Code guessing:** 12 characters from 31 symbols (roughly 59 bits). Wrong guesses are limited per browser (8 in 15 minutes) and for the whole site (100 in 10 minutes). Someone able to create unlimited anonymous sessions could trip the site-wide limit and lock everyone out for 10 minutes; that trade-off was accepted. Have the setup reviewed by a security professional before relying on it for real athlete data.
- **Privacy and consent:** this stores minors' names and performance data. `PARENT-CONSENT-TEMPLATE.txt` is a starting point only and is not legal advice. Check state rules and your club's requirements, keep a record of consent, and delete an athlete's data when asked (**Athletes** > **Delete** removes the athlete, their sessions and results).
- **Backups:** Setup check > Download backup. Treat the file as private; never put it in this repository (`.gitignore` blocks the default name).
- This site keeps its own data. Results in the old hub's browser storage are not copied over.
