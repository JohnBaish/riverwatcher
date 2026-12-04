# Riverwatcher — working notes

**River levels in England, compared with recent weeks and longer history.** A
sister tool to Clockmaker and Backtimer (`JohnBaish/clockwheel`), Flowcharter,
Hindcaster, Lightreader and Refueller, for `riverwatcher.baish.net`. You enter a
postcode and it offers the nearest river gauges, from open Environment Agency
(EA) data.

Read these first, in this order:

1. `design/research-notes-2026-10-25.md`: the research from John's Claude chat,
   kept unchanged. Its design recommendation (a serverless layer) is set aside
   (see below), its worked example's readings are illustrations only, and some
   of its sources were seen only in search results.
2. `design/data-tests-2026-10-30.md`: what the EA's APIs really do, tested, and
   John's answers. Then `design/content-answers-2026-10-30.md`: the main page's
   content, as agreed so far.
3. `HOUSE-STYLE.md`: the shared look and ways of working. Copied from
   clockwheel on 2026-10-30 (commit `674122d`; last re-copied 2026-11-09 at `49cbf9e`; `HOUSE-STYLE.md` again 2026-11-17 at `ba9c802` and 2026-11-30 at `51c72f3`), with `SEO-HANDOVER.md`,
   `.claude/skills/fresh-look/` and `.gitignore`. Clockwheel holds the master
   copies; if they change, re-copy them and note it here.
4. The tracker: `projects/riverwatcher.md` in `JohnBaish/baish.net-directory`.

**`SPEC.md` and `PLAN.md`** (agreed by John, October 30th). Read them before anything else.

Design options (step 3): `design/mockups/options.html`, one page with options A, B and C
for RG4, CA12 and Berkshire, from a real EA snapshot (`mock-data.json`, made by
`fetch-mock-data.mjs`; `build-options.mjs` puts it into `options.src.html`). Open Rivers positions: `river-positions.py` (OS Open Rivers, downloaded from api.os.uk, not
kept). Online as a
private page: https://claude.ai/artifact/SK5qN1PJKSYwgqqJXEpNDG (republish after a
rebuild). Previews in `design/previews/options-*.png`.

Key points:

- John is not a developer. Explain plainly and briefly, say what he needs to
  do, and use British spelling. He decides the wording.
- Agree before building anything. **Don't build the tool until John has agreed
  the spec.** Order agreed on October 30th: (1) data tests (done); (2) the main
  page's content and wording, asked in numbered batches; (3) design options A,
  B and C from Hindcaster's real parts, with live data, at 1200px and 390px;
  (4) spec and staged plan.
- Each stage on a branch, merged only when John says (notes and documents may
  be merged without asking, HOUSE-STYLE §10). A dated log entry for every change.
- Check in a real browser at 1200px and at 390px with touch emulation, and say
  what couldn't be checked.
- **Nothing a visitor types or chooses leaves their browser.** Data comes from a
  collector in GitHub Actions, started by cron-job.org, stored in the repo
  (John: "B, definitely"). Postcodes are looked up in bundled district centres.
- **No made-up figures**, in examples and mock-ups too. The research notes'
  October 25th readings are illustrations only.
- "Less than", never "under"; "more than", never "over" for amounts. Times as
  "9.30am". Dates month first ("October 30th"). HOUSE-STYLE §15.
- Reuse Hindcaster's code where it fits, especially its EA handling
  (`scripts/lib/rainBulk.ts`, `scripts/lib/lastYear.ts`), and Lightreader's
  `src/data/outcodes.json`.
- Build dark mode in from the start (HOUSE-STYLE §2, §16).
- **Project tracker:** when something significant changes (a stage finished, a decision made, something goes live or is parked), update this project's file and its line in `INDEX.md` in `JohnBaish/baish.net-directory`, following that repo's README, straight to its `main` (John's standing permission, even when this session was given its own branch). Before committing there, run `node site/check-tracker.mjs` in that repo and fix anything it lists. Also at the end of each session (John).

## Layout (stage 1)

- **Code here, data in `JohnBaish/riverwatcher-data`** (public; `data/`). Scripts take the
  data folder as an argument, by default `../riverwatcher-data/data`.
- `scripts/lib/`: `ea.ts` (fetching, CSV), `gauges.ts` (which stations count,
  near-duplicates, names, the held list and `NAVIGATIONS`), `rivers.ts` (OS Open Rivers:
  the network repaired, each gauge's place and joins), `areas.ts` (county and region,
  from Hindcaster's `build-areas.ts`), `shapefile.ts` (from Hindcaster, with polylines),
  `history.ts` (the time-of-year table, records, "since", the judgement, Steady),
  `days.ts` (hourly averages, a day's usual level).
- `npm run places <OS Open Names Data folder> [<data>]`: `data/gauge-places.json`, the "Near …"
  line for each gauge (`scripts/lib/places.ts`, reader `openNames.ts` from Hindcaster), and
  `design/gauge-places-review.md`. Run again after `npm run gauges`.
- `npm run councils <Boundary-Line folder> [<data>]`: `data/gauge-councils.json`, each gauge's
  council area (`scripts/lib/councils.ts`), for the curated combinations listed in
  `scripts/lib/combinations.ts` (SPEC §8.5). Run again after `npm run gauges`.
- `npm run gauges <Open Rivers data folder> <Boundary-Line folder> [<data>]`:
  `data/gauges.json` and `design/gauge-review.md`. `RW_CACHE=<folder>` reuses the EA
  lists. Both OS downloads come from api.os.uk (ESRI Shapefile, GB) and aren't kept.
- `npm run history [<data>]` and `npm run backfill [<data>]`: `data/history/` and
  `data/days/`, resumable; run by the data repo's History workflow ("Run workflow",
  choose the code branch).
- **The page (stage 3):** `src/` as Hindcaster's; figures from the data repo at build time
  (`scripts/lib/pageData.ts`, served as parts by `vite.config.ts`); view rules in
  `src/lib/view.ts`; `npm run dev` / `build` need the data repo beside this one (or `RW_DATA`).
- `npm run check` (`scripts/check-rules.ts`, then `scripts/check-page.ts`): the rules, with real history fixtures in
  `design/fixtures/history/`, and the gauge list's rivers when the data repo is beside
  this one.

Scope (decided by John):

- River levels only: no tidal, groundwater or rainfall.
- No flow at this stage (October 30th): come back later to whether it's worth
  having and what it would look like.
- Flood warnings in the first version, if easy (they look it: finding 11).

## Log

### December 4th 2026: the monthly update works out new gauges' councils itself (data repo, straight to `main` at John's word; Claude Code)

**John:** yes to a safety measure. **What:** the data repo's Monthly workflow now also downloads OS Open Names and, straight
after rebuilding the gauge list, runs `build-councils.ts`, `build-constituencies.ts` and `build-places.ts`, so gauges added
each month get their council, constituency and "Near …" place before anything else (the steps that fixed this morning's
Berkshire line, run here then with the same downloads and paths). About 840 MB more downloaded each month. Copy in
`design/workflows/monthly.yml`. **Verified:** the workflow parses; the three commands are the ones run here this morning.
**Couldn't check:** a real monthly run (next on January 3rd); the build's warning and `npm run check` still flag any gauge left
without a council.

### December 4th 2026: Berkshire wrongly shown as only partly in "Berks, N Hants, S Oxon" (straight to `main` at John's word; Claude Code)

**John** asked about "Only Bracknell Forest, Reading, Slough, West Berkshire, Windsor and Maidenhead, and Wokingham are in
this combined area." under Berkshire. **Found:** the monthly run this morning added 36 gauges to `gauges.json`, among them
Bucklebury (West Berkshire); their council, constituency and "Near …" place hadn't been worked out (last done November
5th), so Bucklebury counted as outside the area, making Berkshire read as only partly in, and the new gauges were missing
from combined areas. **What:** `npm run councils`, `constituencies` and `places` run again from fresh OS downloads
(Boundary-Line, Open Names; not kept): only the 36 added (and 17 removed gauges dropped); two existing "Near …" lines
changed (Hill End Lane's distance; Castle Irwell Inlet now near Salford). Data repo committed. Safety net: `partCounties`
no longer counts a gauge with no council or constituency yet as outside; each build warns of such gauges; `npm run check`
fails if any gauge lacks either, and checks Berkshire is whole and Bucklebury in the area. **To remember:** the monthly run now does the three lookups itself (entry above). **Verified:** checks 165 + 234, `tsc -b`, lint, build;
the combined area at 1200px and 390px with touch, light and dark: "in Berkshire", no "Only…" line, 80 gauges, no errors,
no sideways scroll (`design/previews/combination-parts/`).

### December 2nd 2026: "Last 12 months" in each gauge's details (branch `year-high`, merged; Claude Code)

**John:** go ahead with the line. **What:** a row before "Highest on record": "Highest 6.93 m, on December 18th 2025,
21 cm higher than now." (the year left out for this year's dates; "Now at its highest in the last 12 months." when the
latest reading is at or above it; not when silent). `yearHigh` and `plausibleHigh` in `scripts/lib/context.ts`, `yearHigh`
on `PageGauge`, worked out in `pageData.ts` from each day file's `x`; shown only when at least 330 of the last 365 days
have one. **Found:** the archive's daily highest is missing on scattered days (one gauge-day in seven); tested on the 33
nearly complete gauges, those gaps hid the real peak in 17% of trials (typically 4 cm, one in ten more than 22 cm), so
`fill-highs.ts` gained part 3: each missing day's highest from the archive's 15-minute readings (118,645 days, none
failed; data repo `2677fd8`). Single faulty readings in the live feed (Mitford Dam 19.02 m, Ordsall 253 m) are left out
when more than 20 cm (or a quarter of the day's range) above the day's hourly averages, and the line isn't shown when the
year's highest is above the gauge's record (a new record can't be told from a fault). 1,900 gauges get the line. The
distance figures ("21 cm") no longer break across lines. **Verified:** checks 165 + 230, `tsc -b`, lint, build; RG4 and
LA2 at 1200px and 390px with touch, light and dark: no errors, no sideways scroll (`design/previews/year-high/`).
**Merged** to `main` at John's word ("This looks really good … Please merge"; fast-forward; checks 165 + 230, `tsc -b` and build clean first).

### December 2nd 2026: a page left open picks up a new build by itself (straight to `main`; Claude Code)

**Why** (John, after Refueller's fix on November 30th): a page left open across a rebuild, such as a Home Screen app with no easy refresh, kept the old file list in memory, so it showed old figures and could fail when it asked for a renamed file. **What:** each build writes `build.json` with its own name (the build time, also built into the page; `buildStamp` in `vite.config.ts`); `src/lib/newBuild.ts` reloads the page when a newer build is out, checked when a gauges or chart file fails to load (`load.ts`), as those are renamed by every hourly rebuild, and whenever the page comes back into view (`src/lib/newBuildWatch.ts`: `visibilitychange`, and `pageshow` from Safari's memory); at most one reload per build (sessionStorage), so a file really missing from a new build shows the usual message rather than looping. Where you were is kept (the address after "#" and the choices on the device). **Verified:** checks 165 + 219, lint; build; in Chromium as an iPhone 13 against the built site with a pretend rebuild (every file renamed and a new `build.json` swapped in while the page was open): opening a view after it reloads once and shows the new figures; coming back to the page after it reloads; with no rebuild, nothing reloads; a new build missing a file reloads once, then shows the usual message; no page errors. Nothing on screen changes, so not checked at other sizes. **Couldn't check:** a real iPhone Home Screen app. Straight to `main` at John's word.

### December 2nd 2026: each day's highest reading, begun (branch `day-highs`, merged; Claude Code)

**John:** start building the history for "Last 12 months" (option C). **What so far:** `highestOfReadings` in
`scripts/lib/days.ts`; the collector and `repair-days.ts` write each day's highest reading as `x` (mm) beside `u` and `h`;
`scripts/fill-highs.ts` (not yet run) fills the past year once: the archive's daily highest, one request per date, then
four weeks of live readings, one request per gauge (resumable, `data/days/highs.json`). Checks 165 + 219, types. Paused
here for John's usage limit. **Next:** merge (the collector starts recording `x`), run `fill-highs.ts` (several runs of 25
minutes), check coverage, then mock up the "Last 12 months" line.
**Merged** to `main` at John's word ("go ahead with this work"; fast-forward; checks 165 + 219, `tsc -b` and build clean
first), so the collector records `x` from its next day file.
**Then:** `fill-highs.ts` run here (seven runs of up to 25 minutes, data repo `b8c0501` to `6f29b4f`): the archive's 366
dates, then every gauge's last four weeks. Asking the EA for readings `_sorted` gave HTTP 503 for about one gauge in five;
unsorted works (`cleanReadings` sorts them), and failed gauges are now retried rather than skipped (`ba2640d`, on `main`).
Coverage of the 365 days December 2nd 2025 to December 1st 2026: 1,445 gauges have 300 days or more, 562 have 200 to 299
(days the archive has no daily highest for), 87 have 28 to 199, 789 only the last four weeks (no long record), 5 none.

### December 2nd 2026: the gauge panel on flood cards taps through everywhere (branch `flood-gauge-tap`, merged; Claude Code)

**John:** the panel seemed to have lost its tap; tapping anywhere on it should show the gauge. **Found:** only the name
tapped, and only when the gauge was in a list on that view: this morning 6 of 34 panels in England, 4 of 12 in North
West England, none at LA22. **What:** the whole panel is a button (`.fg-tap`; Enter and space too; the name underlined in
the link colour; a faint change on hover). A gauge the view doesn't list now still opens: in an area view, below the
"most unusual" cards (`ListId` 'flood', chosen from all gauges, its county on the line); in a postcode view, on its own
below the flood warnings (`floodPick`, `#flood-pick`). `.link-button` removed. **Verified:** checks 162 + 219, `tsc -b`,
lint, build; England, North West England, Cumbria, Central Southern England, CA12 and LA22 at 1200px and 390px with touch,
light and dark: every panel tappable, the first three in each view tapped near their right edge and each opened its gauge,
no errors, no sideways scrolling (`design/previews/flood-gauge-tap/`).
**Merged** to `main` at John's word (fast-forward; checks 162 + 219, `tsc -b` and build clean first).

### December 2nd 2026: one gauge named on each flood card (branch `flood-gauge`, merged; Claude Code)

**John:** option A (the gauge inside the flood area highest for the time of year), left off when none is high, the line
"A gauge in this area: Caton (very high for early December)", the bracket copying the gauge's own label. **What:**
`gaugesInside` in `scripts/lib/floodPlaces.ts` (inside the outline or within 50 m); `build-flood-places.ts` records them
as `g` (`RW_ADD_GAUGES=1` adds them to areas already worked out); data repo `177ccf4`: 2,479 of 4,225 flood areas have a
gauge (up to 25), 34 of tonight's 35. `floodGauge` in `area.ts` (ranked as "the most unusual", so a lock or weir only when
high); `src/lib/floodLine.ts` (`floodGaugeLine`); the line on `FloodCard`, the name a `.link-button` that shows the gauge
where this view lists it (the postcode view's nearest; an area's "most unusual", full list or ten highest, opening a
folded list). **Verified:** checks 162 + 219 (new: the highest inside, a high lock, none high, none inside), `tsc -b`, lint,
build; tonight's alerts at 1200px and 390px with touch, light and dark (Berkshire, Cumbria, Central Southern England,
England): every line reads as agreed, a tap on Keswick Campsite opens its details in Cumbria and CA12, no errors, no
sideways scrolling (`design/previews/flood-gauge/`). The EA asked the run here to slow down 12 times (HTTP 429); it waited
and carried on.

**Then (same branch), John chose option C** from mock-ups A (a stripe), B (the gauge's coloured label) and C
(`design/previews/flood-gauge-styles/`): a small panel at the foot of the card, striped in the gauge's colour, headed "A GAUGE
IN THIS AREA", then the name (bold, tapping through) · "Very high for early December" (the label as the gauge's own).
`.flood-gauge` in `global.css`: nearly white in light mode (the mock-up's tint looked grey on the alert's pink), tinted in
dark, darker on a severe warning's red with cream text. **Verified:** checks 162 + 219, `tsc -b`, build; Cumbria and CA12 at
1200px and 390px with touch, light and dark, and a severe warning's colours (the class changed in the browser): the panel,
the tap opening the gauge, no errors, no sideways scrolling (`design/previews/flood-gauge/c-*.png`).
**Merged** to `main` at John's word (fast-forward; checks 162 + 219, `tsc -b` and build clean first).

### December 1st and 2nd 2026: flood alerts placed by their flood area's outline (branch `flood-outlines`, merged; Claude Code)

**John:** go ahead with the outline rule agreed after the trial; then, from the mock-up: the card names every county
neutrally, "Covers parts of Berkshire and Surrey." (alphabetical; which has most doesn't matter); a county shows every
alert reaching it; in a region, England or a combined area each is listed and counted once, under the county with the
largest part of its flood area (not necessarily more than half); the "most of it" rule kept for very small areas; the
Lune borderline accepted. **What:** `scripts/lib/floodPlaces.ts` (`placeFromGrid`, `cellsInside`: outline sampled on a
100 m grid, 25 m for small areas; main county by most land; another county or a combined area counts with at least 5
hectares more than 200 m inside, a combined area also with more than half its land), `scripts/build-flood-places.ts`
(one-off, resumable; county by council area, as the county outlines were too slow), `proj4` as a dev dependency. Data
repo `flood-area-places.json` (`c0e4f19`): all 4,225 flood areas, none failed; 386 reach more than one county (58 three
or more), 684 in a combined area, 466 smaller than 5 hectares (37 of them in a combined area, kept by the "most of it"
rule). The page: `place` on each flood (`pageData.ts`), `areaFloods` with a `FloodView`, `floodCounties` (main county, or
the first in view), `stretchLine`, the line on cards (`FloodList`'s `here`); the postcode view unchanged; a flood area not
yet worked out falls back to its nearest gauge. Drafted and agreed: "About this combined area" ends "A flood alert or
warning is included if at least 5 hectares of its flood area lie more than 200 metres inside this combined area (or most
of it does, for a very small flood area). One covering more than one county is listed once, under the county with the
largest part of its flood area."; "About these figures" gains the same rule for regions and England, and a paragraph on
"Any time of year", "How often" and the distance below the record. **Verified:** checks 162 + 215 (new: the grid rule,
the views, grouping, the line), `tsc -b`, lint, build; the November 30th trial's areas give the expected counties; the
page with tonight's 35 and with all 4,225 at 1200px and 390px with touch, light and dark (Berkshire, Cumbria, Central
Southern England, England): the lines, no errors, no sideways scrolling (`design/previews/flood-outlines/`).
**Merged** to `main` at John's word (fast-forward; checks 162 + 215, `tsc -b` and build clean first). Next, agreed:
one gauge per flood card, option A (the gauge inside the flood area highest for the time of year, as "the most
unusual"), left off when none is high; wording to settle.

### December 1st 2026: day files checked against the expected number of gauges (branch `day-file-count`, merged; Claude Code)

**John:** a safety net, so a day file cut short another way can't go unnoticed (the 14 in November were all logged
"finished"); merge in Claude's own time. **What:** `expectedGauges` and `dayFileVerdict` in `scripts/lib/collect.ts`;
the collector (`collect.ts`, part 4) counts a new day file's gauges against the middle of the last week's day files
(those not marked incomplete), or the gauges reporting now if more. Less than 95%: not saved, a yellow warning, and
`short` in the run log; the next hour tries again. On the third short try it's saved with `incomplete: { gauges,
expected }`, so nothing is lost. Would have caught all 14 (November 19th's 2,697 against about 2,870). **Repairs:** all
14 cut-short day files made again with `scripts/repair-days.ts` and pushed to the data repo (each now 2,853 to 2,884
gauges; none since October short). **Verified:** checks 157 + 206 (new: the expected count, the verdicts with
November's real counts), types; the real collector on a copy of the data, with the last week's files made to look
twice as big: run 1 held November 30th back (2,853 against 5,848, warning, logged short, no file); run 3 (two short
tries in the log) saved it marked incomplete. **Merged** to `main` at John's word, after checks.

### December 1st 2026: more historical context in each gauge's details (branch `context-lines`, merged; Claude Code)

**John:** yes to "Any time of year" and the distance below the record, "How often" in its long version;
"Daily rise" dropped (it repeats "Up 131 cm in the last 24 hours"); "Last 12 months" parked until each
day's highest reading is stored (option C). And: keep the running list of what's still to decide in the
tracker's Open questions (done). **What:** `scripts/lib/context.ts` (`anyTime`, `howOften`), worked out at
build time in `pageData.ts` from each day's usual level (the last year's day files, today's so far, then
the history's weeks); `anyTime` and `often` on `PageGauge`; the sentences in `comparisons` (`view.ts`),
after "Since"; the record line ends ", 69 cm higher than now." (from the latest reading; none when silent
or at or above the record). SPEC §7.5. On today's 6.10am figures: 945 gauges get "Any time of year", 32
"How often". **Verified:** checks 148 + 199 (new: the wording, the order, both rules on a made-up
history), `tsc -b`, lint, build; RG4 (Reading), LA22 (Jeffy Knotts) and TQ7 (Loddiswell) at 1200px and
390px with touch, light and dark: the rows in place, no errors, no sideways scrolling
(`design/previews/context-lines/`).

**Then (same branch), John:** Jeffy Knotts read "Since: … since 2017" and "Any time of year: Now at its highest …
since November 2009". Both true but contradictory-looking: "Since" compares the last 24 hours' average (2.30 m),
"Any time" compared the middle of today's range (2.82 m). Now a peak today or yesterday is compared at the 24-hour
level, and the line is left out when it names the same year as "Since" (`repeatsSince`). Jeffy Knotts: "since November
2023"; 778 gauges get the line. Checks 149 + 206.

**Found while checking (same branch):** the collector took any page of the EA's bulk list shorter than
10,000 rows as the end. The EA sometimes sends a short page partway (November 30th's first page: 9,951 rows), so 14 day
files since November 3rd are cut short (November 30th 77 gauges, November 5th 92, November 10th to 12th about 350; the
run log marks them finished). Fix: only an empty page ends the list (`fetchDayRows`; the EA answers an empty page past
the end with 200). `scripts/repair-days.ts <data> <dates…>` remakes such days from the live feed (which keeps about
four weeks). Tried on a copy of the data: the fixed collector made November 30th with 41 pages, 2,853 gauges.
**Merged** to `main` at John's word (fast-forward; checks 149 + 206, `tsc -b` and build clean first).

### December 1st 2026: context rows, decisions (notes only, straight to `main`; Claude Code)

John: "Daily rise" as a figure only, comparisons much later; "Last 12 months" parked until option C
(each day's highest reading stored) is built; the other rows may launch first. In
`design/context-sentences/README.md`.
### December 1st 2026: single faulty drops left out (branch `claude/dreamy-archimedes-cji64y`, merged; Claude Code)

**John:** yes to fixing the spike on Reading's chart. **Found:** on November 24th one hourly figure was 5.88 m between
6.79 m and 6.78 m, and the day's usual level 4.97 m (so one 15-minute reading near 3.15 m). **What:** `spikes`,
`withoutSpikes` and `cleanReadings` in `days.ts`: a figure that drops below both neighbours by more than six times the
series' typical step (never less than 20 cm) while they agree is left out. Only drops: rises and falls back within an
hour are real at tidal gauges (the Severn bore at Gloucester and Epney, Paull, Fiddlers Ferry, Brentford) and flashy
brooks, which a rule both ways would have cut (640 cases, mostly those). The collector cleans each gauge's readings before
the hourly figures and the day's level; the build mends stored days (`cleanDay` in `pageData.ts`: faulty hours out, the
day's level worked out again when far outside its hours) and today's hours, without changing the files. Across all 3.47
million stored hourly figures: 158 drops in 81 gauges (Trenear 3.60 m to −22.32 m and back; Reading's). **Verified:**
checks 148 + 181 (new: Reading's real hours, a bore-shaped rise kept, a lasting fall kept, a small dip kept, gaps, the
day's level with and without the fix), `tsc -b`, lint, build; RG4 at 1200px and 390px with touch: Reading's two-week and
six-week charts without the spike, now scaled 6.7 m to 6.9 m; no errors, no sideways scrolling.
**Merged** to `main` at John's word (fast-forward; checks 148 + 181, `tsc -b` and build clean first). From the next
hourly update, new days are cleaned as they're made. The historical-context rows stay a mock-up (`design/context-sentences/`).
### December 1st 2026: more historical context in words, ideas (notes only, straight to `main`; Claude Code)

John asked for sentences beyond "for the time of year" and the record. Tried on today's data:
`design/context-sentences/` (ideas, real examples, two scripts). Found: "highest at any time since" needs the recent
peak, not today's level; Reading's November 24th day file has a 4.97 m figure two metres below its neighbours, which
extreme-value sentences would need to guard against. Nothing on the site changed.
**Then (same day):** mock-up of the four rows John picked, with real figures (`design/context-sentences/`, README and
`previews/`): the rows give no figures from the daily levels, as they contradict the readings shown; hourly figures only
go back to October 3rd; Reading's live chart shows the November 24th odd reading as a spike.
### December 1st 2026: which gauges lie inside each flood area (notes only, straight to `main`; Claude Code)

John asked about linking an alert or warning to the gauges inside its flood area (and the area being viewed), in
preparation for the outline work. Tested on last night's 31 (`design/flood-outlines-trial/`, part 3): every one has
at least one gauge inside; warnings one each, alerts 1 to 18; a 50 m margin catches gauges on the edge. Design ideas
put to John; nothing on the site changed.
### November 30th 2026: flood-area outlines, a trial (notes only, straight to `main`; Claude Code)

John asked what placing alerts by their flood area's outline would involve, and agreed a short trial (nothing on the
site changed): `design/flood-outlines-trial/` (the script and the results). Tonight's 31: 25 lie wholly in the
nearest gauge's county; six cross a boundary, two of them (Upper River Tamar, South East Somerset Rivers) mostly in the
other county. Test areas: Upper River Wey 85% Surrey (now placed in Hampshire); River Thame 43% in Berks, N Hants,
S Oxon (now not in it at all). Also checked: the 9.10pm collector run fetched 31 descriptions; every flood in
`latest.json` now has one.
### November 30th 2026: each flood area's description under its name (branch `claude/dreamy-archimedes-cji64y`, merged; Claude Code)

**John (after a mock-up, option A):** the EA's description of each flood area under its alert's or warning's name, on
its own ("Rivers Lim, Char, Winniford, Simene, Brit, Asker, Mangerton and Bride."); and the bar's lines all starting under
its first word when its heading wraps. **What:** the collector looks up each flood area once, the first time a warning
for it is in force, now also for its description, kept in the data repo's new `flood-area-descriptions.json` (`''` where
the EA gives none); areas saved before tonight are looked up once more for theirs (30 requests on the first run, then
none). `flood-areas.json` is unchanged. Each flood in `latest.json` gains `about`. The page (`floodAbout` in `format.ts`,
`FloodCard`): a capital and a full stop added; no line when it only repeats the name (Clanfield Brook, Severn Vyrnwy
confluence); paler, 15px; cream on a severe warning's red. The bar is now a two-column grid, so a wrapped heading's second
line and "in …" start under its first word. **Verified:** checks 141 + 178 (new: tidying, repeats, none; `about` carried
through), `tsc -b`, lint, build; the real collector run here twice on a copy of the data: 30 descriptions fetched, then
none; the page built from that copy, at 1200px and 390px with touch, light and dark (Central Southern England, England,
Cumbria, CA12): 28 of 30 with a line, the bar's lines lined up, no errors, no sideways scrolling.

**Then (same branch), counties only partly in a combined area (John, after two mock-ups):** the bar names the whole
counties first, then "and the parts of Surrey and Buckinghamshire within this combined area" ("in the part(s) of … within
this combined area" when there are no whole ones); each such county's row has a line under its name: "Only Guildford,
Surrey Heath and Waverley are in this combined area." / "Only the Aylesbury, Buckingham and Bletchley, and Mid
Buckinghamshire constituencies are in this combined area." A county is part when some of its gauges are outside the
area; the line is made at build time from the definition (`partCounties` in `combinations.ts`; each listed council or
constituency belongs to the county most of its gauges are in, so a stray boundary gauge adds no name), and the county
rows show even for one county when it's a part. `foldWhere` in `area.ts`. Also the Change button: the strip no longer
wraps, so a long name ("Central Southern England") goes onto two lines beside Change on a phone. **Verified:** checks
141 + 180 (new: the bar's wording in five cases; the lines, whole counties none, a stray gauge); the real lines for all
three areas (Hampshire and Oxfordshire in Berks, N Hants, S Oxon; Hampshire in S Hants, Dorset, IoW; Surrey and
Buckinghamshire in Central Southern England); the page built from a scratch copy with six made-up alerts (real EA flood
areas near Guildford, Aylesbury and Hook), at 1200px and 390px with touch, light and dark: the wording, the line starting
under the name in ordinary weight, Change beside the name, no errors, no sideways scrolling. Found: the Upper River Wey
alert's middle is nearest a gauge in Hampshire (near Alton), so it goes under Hampshire, not Surrey (the nearest-gauge rule).
**Merged** to `main` at John's word (fast-forward; checks 141 + 180, `tsc -b` and build clean first).
### November 30th 2026: Central Southern England and "About this combined area" (branch `claude/dreamy-archimedes-cji64y`, merged; Claude Code)

**John:** a third combined area, **Central Southern England** (his choice of Claude's names; generic, though
made for one public service broadcaster): all of Berkshire, Dorset, Hampshire, the Isle of Wight, Oxfordshire,
West Sussex and Wiltshire (with Swindon); Guildford, Surrey Heath and Waverley in Surrey; and the Aylesbury,
Buckingham and Bletchley, and Mid Buckinghamshire constituencies. And every combined area gets "About this
combined area" before "About these figures", with his approved wording (in `combinations.ts`), ending with the
gauge and flood-alert sentences. **What:** a combination can now list counties (gauges.json, as the county
views), council areas and constituencies (`combinationRefs`); each gauge's constituency from OS Boundary-Line
(September 2026 edition, checksum matched OS's, not kept): `scripts/lib/constituencies.ts`,
`npm run constituencies`, data repo `gauge-constituencies.json` (`abf4892`; all 2,888 gauges; the code on
`main` ignores it). `AboutCombination` in `About.tsx`, shown from `App.tsx`. SPEC §8.5. Central Southern
England: 466 gauges shown; it contains every gauge in the other two. **Verified:** checks 140 + 172 (new: county,
council or constituency; a misspelt name or a missing file stops the build; every "About" ends with the agreed
sentences; the area's counties and sample gauges), `tsc -b`, lint, build; the constituencies agree with an ONS
lookup for all 105 Bucks and Wilts gauges; Chromium at 1200px and 390px with touch, light and dark (the three
combined areas, Berkshire and the chooser): the card on combined areas only, no errors (bar the analytics script,
absent locally), no sideways scrolling.

**Then (same branch), flood warnings grouped by county (John):** in combined areas, regions and England, a folded bar
also says where ("In Dorset, Oxfordshire and Wiltshire"), and opens to a second fold for each county ("Wiltshire · TWO
FLOOD ALERTS", 46px, arrow at the end); one county only: the cards straight away. Each warning's county is its nearest
gauge's (`floodCounties`, `nearestGauge` in `area.ts`). Order (`countyOrder`): a combined area's own `floodOrder` (John's
choice, option 2: Central Southern England sweeps along the coast from the west and back across the north: Dorset, Isle of
Wight, Hampshire, West Sussex, Surrey, Berkshire, Buckinghamshire, Oxfordshire, Wiltshire; the other two follow the same
sweep), checked at build to name every county; regions and England: regions north to south, then west to east. Dark mode:
the bar keeps `#5a3419`, cards under it `#3a2618` (option A). `FloodList`'s `counties`, `andList` in `words.ts`, styles
`details.county-fold`. **Verified:** checks 140 + 177 (new: the order both ways, a warning's county, "and" lists, the
agreed order), `tsc -b`, lint, build; Chromium at 1200px and 390px with touch, light and dark, tonight's real alerts (four
in Central Southern England, 26 in England, North West England, Cumbria, S Hants, Dorset, IoW): bars, county folds and cards
open with a tap or click, no errors, no sideways scrolling.

**Then (same branch), the fold arrow (John, after Trainchecker's):** a chevron, pointing down for a fold that can be
opened and up once it's open. The bar's keeps the bar's size and colour (the text colour, or red for warnings); each
county's is the text colour (white in dark mode, near-black in light), the same size, on the left of the county's name
(CSS `::before` in `global.css`, replacing the triangles). Checked at 1200px and 390px with touch, light and dark: down
when closed, up when open, no errors, no sideways scrolling.

**Then (John):** the chevron on every fold in Riverwatcher (the full gauge lists too: `details > summary::before`); the
bar's second line now "in Dorset, Oxfordshire and Wiltshire", lower case, starting under the bar's first word. And a
fault found from John's screenshot: in dark mode the judgement edges (blue, terracotta) of rows not chosen were drawn
3px inside the chosen row's orange edge, as every row kept a hidden 3px border; now those rows have no border and the
edge starts at the card's edge, with the name in the same place. Measured at 1200px and 390px with touch, light and dark:
the edges and names line up, "in" starts under the first word, no errors, no sideways scrolling.
`HOUSE-STYLE.md` re-copied from clockwheel `51c72f3` (§5: fold arrows, down to open and up to close, agreed per site).
**Merged** to `main` at John's word ("Please merge and tidy"; fast-forward; checks 140 + 177, `tsc -b` and build clean first).

### November 27th 2026: a Home Screen icon, short name and manifest; live (`main`; Claude Code)

A Home Screen icon (`public/apple-touch-icon.png`, drawn from the favicon, John's choice, made in clockwheel's `design/home-icons/`), the short name and a web app manifest (start "/"), so "Add to Home Screen" on an iPhone offers the short name and opens the front page (house style §7; tried first on Trainchecker). Checks and build clean. Not checked: a real iPhone.

### 2026-11-23 — the collector waits longer when the EA says "slow down" (branch `claude/wonderful-ptolemy-5ai6c2`, merged)

**What happened:** the 8.10am Collect run failed in 50 seconds: the EA answered the latest-readings
request (`/data/readings?latest`) with "HTTP 429" (too many requests) four times in about 30
seconds. The first 429 since the collector started; the 9.10am run worked, so one hour was lost.
Likely the EA briefly limiting GitHub's shared computers (not confirmed). **John:** yes to waiting
longer. **What:** `retryWait` in `scripts/lib/ea.ts`: after a 429, a minute, then two, then two
(or what the EA's Retry-After asks, never more than two minutes), with a yellow warning line each
time; other failures keep 5, 10, 15 seconds. A run that meets a 429 now takes up to about five
minutes before failing. The day-file pages cap the wait at 15 seconds (`getText`'s new
`slowCapMs`), so their timing within the workflow's 30 minutes is unchanged. **Verified:**
`npm run check` 129 + 140 (11 new: the waits, Retry-After as seconds or a date, the cap, and a
real local server answering 429 twice then the page, and 429 every time), `tsc -b`, lint, build;
a real collector run here against the EA on a copy of the data: exit 0, every gauge.
**Couldn't check:** a real 429 from the EA. **Merged** to `main` at John's word (fast-forward; checks first).

### 2026-11-17 — the levels keep updating when the EA's flood list is down (straight to `main`, at John's word)

**What happened:** the 6.10pm Collect run (run 44144952018) failed: the EA's flood-warnings list
(`/id/floods`) gave "HTTP 503" four times, so the collector stopped before saving anything and the
page stayed at 5.10pm. The latest readings and flood areas were working; the list itself was back
by 6.22pm. **John:** do the "better version" and merge straight to `main`. **What:**
`floodsOrLast` in `scripts/lib/collect.ts`: if the list can't be fetched, the run warns (yellow,
not a failure), keeps the last saved list and its time, and saves the levels as usual;
`latest.json` gains `floodsAt` (when the flood list was fetched); a new flood area that can't be
looked up is skipped and tried next run. The page (`floodsOldText` in `src/lib/freshness.ts`,
`FloodList`): when the list is more than 30 minutes behind the levels, a line above the warnings,
in every view and even with none near: "Flood warnings as at 5.10pm. The Environment Agency’s
list hasn’t been available since. Check GOV.UK for the latest." (GOV.UK linked to Check for
flooding; Claude's draft wording, approved by John). SPEC §7. **Verified:** `tsc -b`, lint (no
warnings), checks 129 + 163 (new: the list kept, its time, the line); the real collector run here
on a copy of the data: with the EA working, `floodsAt` equals `made`; with `/id/floods` faked as
503 twice, exit 0, the warning, 24 warnings kept and `floodsAt` held at 5.10pm across both runs.
The page built from that copy: YO11, RG4 (no warnings near) and England at 1200px and 390px with
touch, light and dark: the line and link shown, no errors, no sideways scroll; built from today's
real data, no line. **Couldn't check:** a real EA outage end to end in GitHub Actions.

### 2026-11-17 — words with a shared picture (branch `claude/happy-turing-3so1yn`, merged)

**John** (after testing shares on iPhone and Android, in Lightreader's thread): every Share button sends a sentence, a link
to the same view (its address after "#", sent separately) and a title ("Riverwatcher: Caversham Lock"). His wording: "The
River Thames at Caversham Lock over the last two weeks, from Riverwatcher." ("The" only before a name starting "River":
"Beverley Brook at Arabella Drive …"; no river for an unnamed watercourse; the period as chosen). `ShareWords`,
`shareWords()` and `deliver(…, words)` in `src/lib/shareImage.ts`; the sentence in `PostcodeView.tsx`. The link opens the
view (postcode, county …), not the gauge, which the address doesn't hold. **Checked:** tsc, lint, checks (160), build;
in Chromium as an iPhone 13, the share sheet replaced by a recorder: gauges near RG4 and SW1A at two weeks and a year
give the words and links above; no errors. **Live** at John's word;
`HOUSE-STYLE.md` re-copied (new §17, sharing a picture).

### 2026-11-14 — dark mode colours: options 5 and 7 built and live (branch `dark-colours`, merged)

**John:** build 5 and 7 and make them live without asking again, with Claude's defaults (no edge on held or unjudged gauges;
the edge kept clear of the name). **What (`global.css`, one block at the end, dark mode on screen only):** the page `#24211e`
(was `#2a2723`); cards lifted with a shadow; an opened gauge's details on `#403b35`, keeping its orange edge; flood alerts on
`#5a3419`; links and accents in those panels `#ea9862` (4.7:1 or more); river bands `#22333f`; each judged gauge edged in a
lighter version of its colour, 7px for "very", 4px otherwise, in the computer table, phone rows and the "most unusual" lists;
rows given 8px more room on the left so the edge doesn't touch the name. Light mode, printing and copied charts unchanged.
**Verified:** `tsc -b`, lint, checks 114 + 137, build; Chromium, RG4, Berkshire, England and the chooser at 1200px, 390px and
844×390 with touch, light and dark: light background unchanged, dark `#24211e`, no errors, no sideways scroll; an opened gauge's
panel lines up with its row (a first try had pushed it 17px right; fixed). **Couldn't check:** a real phone or Mac.

### 2026-11-14 — dark mode review: options 5 and 7 together (design only, straight to `main`)

John asked to see 5 and 7 together: `opt57.css` (7 then 5) and `opt57.png`, made as before from this morning's
6.10am figures, with `now-2026-11-14.png` beside it for the same figures. Fixed in 7: its card shadow had replaced the orange edge down the
side of an opened gauge's details; that edge is now kept (`opt7.png` remade). No errors, no sideways scroll.
Waiting for John's choice.

### 2026-11-13 — dark mode colour review: mock-ups 1, 2, 5 and 7 (design only, straight to `main`)

John asked to review Riverwatcher's dark colours (house style §2, "Reviewing dark mode colours"). Mock-ups made by
adding CSS in the browser only to the built site (nothing in the app changed), dark mode, with RG4 at 1200px, RG4 at 390px with touch,
and Berkshire's lists at 390px with touch: **now**; **1** a dark blue-green ground (`#1d2a2b`, cards `#273839`); **2** headings in
a soft water blue (`#8fc3d6`); **5** each gauge edged in its high-or-low colour, 7px for "very" and 4px otherwise (edges lightened
to at least 3.6:1 on the cards), with river bands in dark water blue (`#22333f`); **7** clearer layers (page a step darker,
`#24211e`; open detail panels a step lighter, `#403b35`). 1 and 2 are alternatives; 5 and 7 can go with either. Pictures and CSS in
`design/previews/dark-review-2026-11-13/` (`shot.cjs` remakes them against `vite preview` on port 4610). Text contrast checked:
all at least 4.5:1. No errors, no sideways scroll. Waiting for John's choice.

### 2026-11-09 — "Copy chart" / "Share chart", and tapping away from a chart (branch `claude/amazing-albattani-t8s1nk`, not merged)

**John:** bring Refueller's chart sharing and tap-away to Riverwatcher, with a heading. **What:** `src/components/ShareButton.tsx`
and `src/lib/tapAway.ts` copied from Refueller; `src/lib/shareImage.ts` draws a gauge's chart as a picture in the light colours
(zones, range lines, level, latest dot, key), headed "RIVERWATCHER", the gauge's name, "River Thames · Held steady by a lock or
weir" and "The level over the last two weeks, to 1.10pm on Monday November 9th." (drafts, for John), with the EA credit line.
The button sits under the key (`.chart-share`): "Copy chart" with a mouse, "Share chart" on a touch screen (44px), hidden in
print. `Chart.tsx`: a tap or click outside the chart removes its date line and label. **Verified:** `tsc -b`, lint, checks
125 + 160, build; Chromium at 1200px, 390px and 844×390 with touch, light and dark (RG4): "Copied" and the picture read back
from the clipboard (light colours in dark mode); on touch screens saved (headless browsers can't share); the tip shows on a tap,
stays after a tap inside, goes after a tap outside; no errors, no sideways scroll. **Couldn't check:** a real phone's share
sheet, Safari's clipboard.

### 2026-11-09 — house style and fresh look re-copied (notes only, straight to `main`)

From clockwheel `49cbf9e`: §6 adds "A phone held sideways" (a short screen is `max-height: 500px`; keep the top small; no chart, map or pop-up taller than the screen; draggable things shorter than it; 16px boxes), §10 and §11 check at 844×390 with touch too, and the fresh-look review now does every pass sideways as well (its `SKILL.md` and report template, re-copied); also the November 5th §2 section on reviewing dark mode colours. No app code changed.

### 2026-11-09 — the chart fits a phone held sideways (branch `claude/bold-rubin-n8utv4`, merged)

From a check of every site on a sideways iPhone (John: make the fixes and merge each without asking): on a smaller iPhone held sideways
(667×375, or 667×320 with Safari's bar) a gauge's chart was 348px tall, taller than the screen. On a screen held sideways and less than
500px tall, `.chart-wrap` is narrowed so the chart's height fits (`--ar`, set in `Chart.tsx`); the wrapper narrows, not just the
drawing, so the tip still lands under the finger. Now 458×280 at 667×320 and 548×335 at 667×375; unchanged at 844×390, 390×844 and
1200px. **Verified:** build, checks (160), lint; RG4's first gauge in Chromium at those sizes: the tip's centre within 1px of the
pointer, no errors.

### 2026-11-05 — what we know about Wales, Scotland and Northern Ireland (notes only, straight to `main`)

At John's request: `design/uk-nations-2026-11-05.md`, a summary of the investigation done for
Hindcaster (NRW, SEPA, OS geography, Northern Ireland) and what Riverwatcher would need. SPEC
§12.5 points to it; added to the tracker as an idea.

### 2026-11-05 — "Curated combinations" renamed "Combined areas" (branch `combined-areas`, merged)

John chose Claude's suggestion: the chooser's card "Combined areas", its list "A combined area" /
"Choose a combined area", "About these figures" ("Combined areas have been created specifically for
individual groups of users. …") and the not-found message. Addresses unchanged (`#combination/…`),
so saved choices still work; the code's own names (`combination`) unchanged. Checks 125 + 160,
`tsc -b`, lint, build; Chromium at 1200px and 390px with touch: the card, the sentence and the
message, no errors, no sideways scrolling. Merged at John's word; branch tidied (trial run, then the real
run; only `main` left).

### 2026-11-05 — flood alerts and warnings folded away in area views (branch `flood-folds`, merged)

John (after mock-ups of one alert and two warnings near RG4, seven and five in Berkshire, ten and
six in S Hants, Dorset, IoW, all made up with real EA flood-area names): option 3. A county shows
its flood warnings in full and folds its alerts under "Seven flood alerts in force here"; a region,
England or a curated combination folds both ("Six flood warnings in force here"). Severe flood
warnings are never folded (Claude's judgement), and the postcode view is unchanged. The fold is a
bar in the warning's colours, at least 44px tall; it opens to the usual cards. The "ten, then And N
more" limit for regions and England is gone, as the lists are folded. `FloodList` and `FloodCard`
in `PostcodeView.tsx`, `details.flood-fold` in `global.css`. Checks 125 + 160, `tsc -b`, lint,
build; Chromium at 1200px and 390px with touch, light and dark, with the made-up warnings: no
errors, no sideways scrolling. Merged to `main` at John's word (fast-forward; checks first). Branch
tidied: trial run 42072246416, then the real run; only `main` left.

### 2026-11-05 — Salterns left out; a sentence on Ordnance Datum (branch `salterns-about`, merged)

John asked how Salterns (E11610) could read −1.18 m: it is one of 450 gauges measured in mAOD
(above Ordnance Datum, roughly mean sea level), not above its own zero. John: add Claude's
sentence to "About these figures" ("Some gauges measure from Ordnance Survey's national zero,
close to average sea level, so their figures can be below zero."), and leave Salterns out (a
pumping station, "SALTERNS PS", with no river, long record or normal range). `LEFT_OUT` in
`scripts/lib/gauges.ts`, used by `build-gauges.ts` and `pageData.ts`. Checks 125 + 160, `tsc -b`,
lint, build; Chromium at 1200px and 390px with touch (PO4, Hampshire, S Hants, Dorset, IoW):
no Salterns, the sentence shown, no errors, no sideways scrolling. Merged at John's word.

### 2026-11-05 — curated combinations merged to `main`

John said merge. `curated-combinations` fast-forwarded into `main` (checks 125 + 159, `tsc -b`
and build clean first). Branch tidied: "Delete merged branches" trial run 42059460172, then the
real run; `git ls-remote --heads origin` shows only `main`.

### 2026-11-05 — "in this combined area" in a combination's sentences (branch `curated-combinations`, not merged)

John: the summary says "Most rivers in this combined area are …", not the combination's name.
Every sentence in a combination view now says "in this combined area" (`IN_COMBINATION` in
`area.ts`): the summary, the line under the date ("River levels in this combined area, with
historical comparisons"), the "No river gauge … is high" lines and the full list; the heading keeps
the name. Checks 125 + 159; Chromium at 1200px and 390px with touch: both combinations and
Berkshire (unchanged), no errors, no sideways scrolling.

### 2026-11-05 — "with the highest for the time of year first" (branch `curated-combinations`, not merged)

John: a combination's full list reads "All 144 gauges in this combined area, with the highest for
the time of year first", and "with the" in every view's ("All 55 gauges in Berkshire, with the
highest …"). `AreaView.tsx`. Checks 125 + 158, `tsc -b`, lint, build; Chromium at 1200px and
390px with touch (a combination and Berkshire): both labels, no errors, no sideways scrolling.

### 2026-11-05 — curated combinations built (branch `curated-combinations`, not merged)

**John:** build the two agreed combinations. **What:** each gauge's council area from OS
Boundary-Line (October 2026 download from api.os.uk, checksum matched OS's, not kept):
`scripts/lib/councils.ts`, `scripts/build-councils.ts` (`npm run councils`), committed to the
data repo as `data/gauge-councils.json` (`5aba9d4`; all 2,888 gauges have one; the code on
`main` ignores it). All 24 council names offered to John were found in Boundary-Line as given.
`scripts/lib/combinations.ts` lists the two; `pageData.ts` works out each one's gauges into
`meta.combinations` (a council no gauge is in stops the build). The page: a "Curated
combinations" card below All of England (`Chooser.tsx`), `#combination/<slug>` (`route.ts`), the
view as a county's with each gauge's county on its line (`AreaView.tsx`, `inArea` in `area.ts`),
remembered like any choice, and John's sentence at the end of "About these figures". Gauges:
79 in "Berks, N Hants, S Oxon", 145 in "S Hants, Dorset, IoW" (144 shown; one quiet).
**Verified:** checks 125 + 158 (new: the address, the gauges, council names, both real
combinations, no "undefined"), `tsc -b`, lint, build; Chromium at 1200px and 390px with touch,
light and dark: the chooser, both combinations, an unknown one, choosing from the list and
reopening on it: no errors, no sideways scrolling.

### 2026-11-05 — a second curated combination (notes only, straight to `main`)

John: "S Hants, Dorset, IoW" (his choice of Claude's names, option A): Eastleigh, Fareham,
Gosport, Havant, New Forest, Winchester, Portsmouth, Southampton, Dorset, Bournemouth,
Christchurch and Poole, and the Isle of Wight (SPEC §8.5). An "Oxfordshire" combination of all
five districts was dropped, as it would repeat the county view. Nothing built.

### 2026-11-05 — curated combinations: the first one chosen (notes only, straight to `main`)

John: a "Curated combinations" list below "All of England" on the chooser, and a sentence for
"About these figures" (SPEC §8.5). The first, "Berks, N Hants, S Oxon", from a numbered list of
the 24 council areas in the three counties: the six Berkshire unitaries, Basingstoke and Deane,
and South Oxfordshire (John first said Vale of White Horse, then corrected it to South Oxfordshire). Agreed: the gauge list needs council areas added from OS Boundary-Line
(district names to be checked there); the full stop goes outside the bracket. Nothing built.

### 2026-11-05 — tapping a river's band opens its first gauge (branch `river-head-tap`, merged)

**John:** tapping the river's band (the count, the name, "Upstream to downstream") should open the gauge below, as tapping
the gauge does. **What (`GroupCard` in `PostcodeView.tsx`, `global.css`):** the band is a button ("Show Mapledurham
Lock" for screen readers; Enter and space work) that opens the first gauge listed, the most upstream; tapping it again
leaves it open; the river's name underlines when a mouse is over it; opened this way, the page scrolls the band, not the
row, to the top, so the river's name stays in sight. Postcode views only (area views have no river bands). **Verified:**
checks 125 + 148, `tsc -b`, lint, build; RG4, SL1 and NE30 at 1200px and 390px with touch, light and dark: the last band's
first gauge opens with its details under it, one set of details only, still open after a second tap, Enter on the first
band works on a computer, the band 18px from the top afterwards, no errors, no sideways scroll.
**Merged** to `main` at John's word ("Please merge and tidy"; fast-forward; checks 125 + 148, `tsc -b` and build clean
first; Vercel's deployment of `2589915` completed). Branch tidied: trial run 41985915222, real run 41985945028;
`git ls-remote --heads origin` shows only `main`.

### 2026-11-04 — the collector tries saving three times (data repo `c78ee0b`)

Two gaps this morning, both GitHub's own server: at 10.10 UTC cron-job.org's call got "502 Bad Gateway",
so no run started; at 11.10 UTC the run collected but GitHub refused the save ("Internal Server Error"),
and the run failed. The 12.10 run worked. **John:** retry the save, and merge. **What:** the Collect
workflow's Commit step now tries pull and push three times (waits of 15 and 30 seconds, abandoning any
half-done rebase between tries), warning on each retry and failing only after the third; the drafted copy
in `design/workflows/collect.yml` matches. Nothing can be done here about a run that never starts.
**Verified:** the workflow parses; the loop tried here with a pretend push that succeeds on the first,
third and never: exits 0, 0 and 1. Not checked: a real refused push (can't be made to happen).

### 2026-11-03 — a gauge's details just below it in the list, style A (branch `details-inline`, merged)

**John:** not folded; the chosen gauge's name in the larger heading type in its highlighted row, the details' repeated
name, line and label dropped; style A (the row's tint and orange edge running down beside the details) on phones and
computers; build on a branch to look at. **What:** `Detail` takes `inline` (`PostcodeView.tsx`); `GroupCard` and the area
view's `Rows` and `EndCard` show it under the chosen entry (a full-width table row on a computer); the area view
remembers which list a gauge was chosen from (`Choice`), as a gauge can be in more than one. The two "most unusual" cards
sit side by side on a computer, too narrow for the details, so there they open just below the pair; on a phone, under
the entry. Choosing scrolls the chosen entry to the top. Styles `.b-detail-inline`, `.gname-chosen`, `.detail-row`.
**Verified:** checks 125 + 148, `tsc -b`, lint, build; SL1, Berkshire and England at 1200px and 390px with touch, light
and dark (20 views): one set of details each time, starting straight under its entry, nothing repeated, no errors, no
sideways scroll.

**Then (same branch):** John found the river's heading ("River Thames") read like another gauge. Mock-ups A (layout),
B (words) and C (both) sent; **John chose C** for phones and computers: a shaded band across the top of each river's
card, "Four nearby gauges" (`.river-count`, the card-kicker style) above a 26px river name, "Upstream to downstream" on
its own line, and an orange rule beneath (`.river-head` in `global.css`; the card now clips to its corners). Also fixed:
"NEAREST" had dropped under the larger chosen name on a computer. **Verified:** checks 125 + 148, `tsc -b`, lint, build;
RG4, SL1, CA12, Berkshire and England at 1200px and 390px with touch, light and dark: the counts right ("Four nearby
gauges", "One nearby gauge"), no errors, no sideways scroll.

**Then:** John: on a computer, details opened below the "Highest" and "Lowest" cards need the gauge's name back, being
away from the entry (rather than cards across the whole width). There they're the full details again (name, line,
label), in the ordinary card style; under an entry they stay as before. **Verified:** checks, `tsc -b`, lint, build;
Berkshire and England at 1200px and 390px with touch: the name and label below the cards on a computer, none repeated
under entries, no errors, no sideways scroll.

**Merged** to `main` at John's word ("Please merge and tidy"; fast-forward; checks 125 + 148, `tsc -b` and build clean
first; Vercel's deployment of `a9e44e7` completed). Branch tidied: trial run 41699678791, real run 41699731989;
`git ls-remote --heads origin` shows only `main`.

### 2026-11-03 — mock-up: a gauge's details just below it in the list (design only, nothing changed)

**John** asked to see the chosen gauge's details opening just below it in the list, not at the bottom. Mocked up by
moving the details in the browser (SL1 with Roundmoor Ditch, Berkshire's full list with Tidmarsh; 1200px and 390px with
touch; no errors, no sideways scroll). Points put to John: on a phone the details (about 830px) split the list;
they blend into the card around them; on a computer they fill a river's whole card. **John:** needs more work; he'll
come back to it in a day or two (perhaps details folded, and an outline or a different shade).

### 2026-11-03 — "Near …" lines: John's fixes; merged to `main`

**John:** yes to the "About these figures" sentence ("Where a gauge isn't named after a town or village, the nearest one
is given, from Ordnance Survey's place names.", added to the rivers paragraph) and merge with the fixes:
`PLACE_EXCEPTIONS` in `scripts/lib/places.ts` (Mapledurham Lock no line; De Lank "Near St Breward", not "Near Bradford").
Data file rebuilt (data repo `ea8d9e7`): 1,242 lines. The review list is also a private page,
https://claude.ai/artifact/UYR9dLemDQF4o2whdc7tK6 (the repo's .md wouldn't open in John's app). **Verified:** checks
125 + 148, `tsc -b`, lint, build; RG4, PL30, Cornwall and SL1 at 1200px and 390px with touch, light and dark: no errors, no
sideways scroll, the sentence present, Mapledurham Lock with no line.
Merged to `main` at John's word (fast-forward; checks first). Branch tidied: trial run 41621269206, real run
41621313202; `git ls-remote --heads origin` shows only `main`.

### 2026-11-03 — "Near …" lines for gauges (branch `gauge-places`)

**John** (a tester had never heard of Roundmoor Ditch): extend Hindcaster's "near …" idea. He chose a
river rule over Hindcaster's own (which often picked a hamlet: "near Spitalhatch", "near Coat") and approved
a mock-up. **What:** `scripts/lib/places.ts` (the rule, SPEC §3.8), `scripts/lib/openNames.ts` (copied from
Hindcaster), `scripts/build-places.ts` (`npm run places`), `placeLine` in `src/lib/format.ts`, `place` on
`PageGauge` (`pageData.ts` reads `data/gauge-places.json` if present), the lines in `PostcodeView.tsx` and
`AreaView.tsx`. Made from OS Open Names (October 2026 download from api.os.uk, not kept): 1,243 of 2,888
gauges get a line (6 with miles and a direction, 51 a suburb or hamlet), pushed to the data repo
(`cbc5661`; the code on `main` ignores it). A first version gave gauges named after a suburb another suburb
("Pinner, Avenue Road" → "Near Pinnerwood Park"); now they get a line only from a town or village. Review
list `design/gauge-places-review.md`. No new credit: the OS line is already on the page. **Verified:** checks
125 + 146 (16 new; removing the suburb rule made its check fail, then restored), `tsc -b`, lint, build;
Chromium at 1200px and 390px with touch, light and dark (SL1, RG4, NE66, Berkshire, Greater London,
England): no errors, no sideways scrolling, no "undefined" or "null" in any line.

### 2026-11-03 — both ends of the normal range labelled, in terracotta (branch `range-lines`, merged)

**John** (on his phone, Reading Calcot Bridge): with no long record, the chart showed the EA's normal range as two
identical grey dashed lines, so it wasn't clear what they were; use the terracotta? **What (`Chart.tsx`, `global.css`):**
both lines now in the top line's style, labelled "Top of normal range, 2.67 m" and "Bottom of normal range, 1.93 m"; the
key says "Environment Agency’s normal range"; the grey `.typ` styles removed. Each label (the top line's on other charts
too) goes where it covers least of the river's line: right or left end, above or below its line, inside the plotting area
(`rangeLabel`); the first try, always at the right, sat on the latest reading. **Verified:** checks 125 + 130, `tsc -b`,
lint, build; Reading Calcot Bridge at 1200px, 390px and 320px with touch, light and dark, two weeks and a year: both labels
inside the chart and not overlapping, no errors, no sideways scroll; Caversham Lock's chart unchanged. Pictures
`design/previews/range-lines/`. **Merged** to `main` at John's word (fast-forward; checks, `tsc -b` and build clean
first; Vercel's deployment completed). Branch tidied: trial run 41607288547 (one merged branch), real run 41607328242;
`git ls-remote --heads origin` shows only `main`.

### 2026-11-03 — top of normal range: John's choices; "normal range" throughout; merged to `main`

**John:** the note above the chart where the line doesn't fit (as built); the "About these figures" paragraph agreed;
"usual range" becomes "normal range" throughout (About, the no-record gauges' line and key, the detail line, the summary,
SPEC). **What:** the paragraph after the one on each gauge's own zero (`About.tsx`); the `VITE_TOPLINE` switch removed;
the key shows the dashed entry only when the line is drawn (`topLineShown` and `heights` in `src/lib/series.ts`, shared by
the chart and the key). **Verified:** checks 125 + 130 (new: the line at Caversham Lock, not at Sheepbridge, none without
bands or a range), `tsc -b`, lint clean, build; Chromium at 1200px and 390px with touch, light and dark, two weeks and a
year (48 views: Caversham Lock, Reading, Sheepbridge, Arborfield Bridge, CA12, HU1): the line and its key entry always
together, the paragraph present, no "usual range" left, no errors, no sideways scroll. Left as it was: About's lock
sentence still ends "doesn't tell us much about low water" (John asked only for the chart line). Merged at John's word.
Branch tidied: "Delete merged branches" trial run (run 41597617382: one merged branch, nothing unmerged), then the
real run (41597655729); `git ls-remote --heads origin` shows only `main`.

### 2026-11-03 — the EA's top of normal range on every chart (branch `held-wording`, not merged)

**John:** yes, on all gauges, with care for dark-mode text on Macs. **What (`Chart.tsx`, `global.css`):** on charts with
the time-of-year bands, a dashed accent line at the EA's `typical[1]` labelled "Top of normal range, 0.30 m", and
"Environment Agency’s top of normal range" in the key (charts without bands already draw the range in grey). The label
has no outline (the mock-up's halo looked heavy) and has the finer smoothing in dark mode. **Found:** the line sits above
the chart's usual height at most free-flowing gauges: of 2,226 gauges with both a history and a range, including it would
stretch 1,124 charts by more than half and 811 more than double (Sheepbridge on the Loddon, 0.89 m against a usual top
of about 0.4 m). So by default the line is drawn only when it fits, and otherwise the chart says "↑ Top of normal range,
0.89 m, is above the chart"; `VITE_TOPLINE=always` builds the stretched version, for pictures only, to remove once John
chooses. Pictures `design/previews/top-of-range/` (Sheepbridge and Caversham, both ways). Draft "About these figures"
paragraph put to John, not yet added. **Verified:** checks, `tsc -b`, lint, build; Chromium at 1200px and 390px with
touch, light and dark: no errors, no sideways scroll. **Couldn't check:** a Mac's text drawing.

### 2026-11-03 — mock-up: the EA's top of normal range on the chart (branch `held-wording`, design only)

**John** asked to see option B for Caversham Lock: the EA's top of normal range (`typical[1]`, 0.30 m there; 2,226 of
2,888 gauges have one) as a dashed terracotta line across the chart, labelled "Top of normal range, 0.30 m" at its right
end, with "Environment Agency’s top of normal range" in the key; the chart's height stretched to always include it. Drawn
with a temporary change to `Chart.tsx` and `global.css`, photographed, then put back (no code change kept). Pictures
`design/previews/top-of-range/` (computer and phone, light and dark, two weeks and a year). No errors, no sideways
scrolling. John's reason: it's an absolute level, so it can tell a visitor whether a nearby path may flood.

### 2026-11-03 — chart tip: "(middle of the day’s range)" (branch `held-wording`, not merged)

**John chose A:** the long charts' tip says "(middle of the day’s range)" instead of "(day’s usual level)", with no hours,
since archive days run 9am to 9am UTC and recent days midnight to midnight (`src/components/Chart.tsx`). On a phone a long
tip now wraps (`.tip` in `global.css`): at 320px it ran 11px off the screen. **Verified:** checks, `tsc -b`, build; the
tip tried at 24 points across Caversham Lock's year chart at 1200px, 390px and 320px with touch: nothing off the screen,
no errors.

### 2026-11-03 — held line reworded; mock-up of the chart tip's label (branch `held-wording`, not merged)

**John chose C:** the held line now ends "…but doesn’t fall much in dry weather." (was "…but says little about low
water."), for weirs and drains (`src/lib/view.ts`, the check, SPEC §7.5). **Mock-up only:** the long charts' tip with
"(middle of the day’s range, 9am to 9am)" in place of "(day’s usual level)", text swapped in the browser, nothing in the
code: `design/previews/tip-range-*.png`. On a phone it runs off the screen on one line, so a two-line version is shown.
**Found:** the archive's daily highest and lowest run from 9am UTC on the date to 9am UTC the next day (94% of
Caversham's 2018–2026 days match that window from the 15-minute readings; most of the rest are duplicate entries). In
summer that's 10am to 10am UK time. Days from the live feed and the collector (Caversham's last 31) are UTC midnight to
midnight, so a fixed "9am to 9am" label would be wrong for recent weeks. **Verified:** checks 125 + 126, `tsc -b`,
build; Chromium at 1200px and 390px with touch, no errors.

### 2026-11-02 — on the baish.net hub and in the overview (notes only)

John chose option (a) for the hub card: "River levels in your chosen area, with historical comparisons." (the link-preview
line). Added in clockwheel (`74ddc9f`, after Refueller), with the hub's search description now ending "…, fuel prices and river
levels." (148 characters) and Riverwatcher's column in `SEO-HANDOVER.md`. The overview (`design/overview/` in clockwheel,
`5e369de`): a Riverwatcher section in the words, and four pages of pictures from the live site in
`baish-net-pictures-2026-11-02.pdf`. Tracker updated. PLAN stage 5 is complete.

### 2026-11-02 — fresh look, and every fix John chose (branch `claude/elegant-franklin-sm00mx`, merged)

**Review** (`/fresh-look` of `main` at `2e007ad`, data at 3.54pm; PDF sent): 2.1 gauges named after a mill held
though free-flowing; 2.2 "A year ago" for only 894 of 2,864 gauges, long charts patchy (the archive's daily lowest
missing for most gauges); 2.3 pockets of bad low readings in some histories; 2.4 rivers with no name; 3.1 labels over
the levels at iPad widths; 3.2 no scroll to the detail on a computer; 3.3 repeated "held steady" sentences; 3.4 "Steady:
down 2 cm" beside "Down 2 cm"; 4.1 tooltip gone on touch; 5.1 print; 5.2 no warning when figures are old; 5.3 error pages
showed "About these figures"; 5.4 phone buttons 36px; 5.5 flood alerts and warnings alike; 6.1–6.8 left alone.

**John: do them all** (2.1 and 2.2 option a), Claude's judgement throughout, merge without asking. **What:**
- 2.2: `scripts/fill-days.ts` (`npm run fill-days`): each missing day's usual level from the archive's 15-minute
  readings (Suspect and Missing left out), run here once: 353,889 days filled for 2,108 gauges, pushed to the data repo
  (`f94ea41`). "A year ago" now 1,979 of 2,865; long charts 72% of days. Going forward the collector's own day files cover it.
- 2.1: `scripts/lib/heldCheck.ts`, used by `pageData` at each build (a few seconds; the whole build takes about 7). A first measure (the shape of each
  history) didn't separate locks from mills (it kept Riding Mill held and freed two Thames locks), so not used.
- 2.3: `floorDays` in `history.ts`. Rebuilt the ten: three fixed and kept (Greta Bridge, Brigstock, Chatburn Pendle
  Avenue); the other seven are long stretches at another level (drawn-down sluices, older zero points), not floors, so
  their histories were left as they were (Islip Sluice's rebuild came out worse). The monthly rebuild will apply the rule
  to every gauge as its history is refreshed.
- 2.4, 3.3, 3.4 in `view.ts`; 3.1, 5.4, 5.5 in `global.css`; 3.2 in `PostcodeView.tsx`; 4.1 in `Chart.tsx`; 5.1 print rules,
  `CollectedLine`, credits printed; 5.2 `src/lib/freshness.ts` (warning after three hours; "Updated Sunday 3.54pm");
  5.3 `isReal` in `App.tsx`. Wording drafted by Claude (John left it to Claude): the stale warning, "Unnamed watercourse",
  the joined held sentence.

**Verified:** `tsc -b`, lint, checks 125 + 126 (new: floors, the river test, Steady, joined sentences, unnamed rivers,
freshness). Chromium at 1200px, 744/768/820px touch, and 390px touch, light and dark: 56 views with no errors or
sideways scroll; each fix tried (clock moved forward 5 and 26 hours for 5.2; made-up flood warnings in a scratch copy for
5.5; print to PDF). **Couldn't check:** a real iPhone, a real printer, a real flood warning.

### 2026-11-02 — live at riverwatcher.baish.net; launch steps done (notes only)

John: launch steps B to E done (the domain, Web Analytics, the deploy hook, Search Console). Vercel shows the
hook-started deployment, and the site's figures updated at 3.54pm. Next: `/fresh-look` in a new thread
(`design/prompt-fresh-look-2026-11-02.md`); then the tracker, the hub card (with John's OK) and the overview.

### 2026-11-02 — the hourly rebuild: deploy hook wired in (data repo `4bccefe`)

John made the Vercel deploy hook and the `VERCEL_DEPLOY_HOOK` secret in the data repo (launch steps B to D). The step
drafted in `design/workflows/collect.yml` added to the data repo's Collect workflow (push access to the data repo
attached for this session). **Verified:** Collect run by hand (run 41476201235, green): data committed, then "Vercel asked
to rebuild."; the secret shown only as `***`. Not checkable from here: the Vercel deployment it started (Vercel's site is
blocked). **Noticed:** GitHub warns that `actions/cache` v4 runs on a retired Node version; harmless now, worth moving to
the next version when one is released.

### 2026-11-02 — stage 5 steps 1 to 4A merged to `main`

John said merge. `claude/sweet-hamilton-oje25t` fast-forwarded into `main` (checks 118 + 112, `tsc -b` and the build clean
first): "About these figures", the favicon, the link-preview image and tags, search, `vercel.json`, Web Analytics. `main`'s
Vercel build should now work. Branch tidied: "Delete merged branches" trial run (one merged branch), then the real run;
`git ls-remote --heads origin` shows only `main`. **Next (John):** launch steps B to E (`design/launch-steps-2026-11-02.md`).

### 2026-11-02 — Vercel project created (notes only, on the branch)

John created the Vercel project (launch steps, part A). This entry is the push that starts the branch's own preview
build; `main` has no `vercel.json` yet, so its first build failed, as expected. The branch's preview built
successfully (Vercel's status on `d28cb73`), so `scripts/vercel-build.sh` works on Vercel. The preview address can't be
opened from this session (`*.vercel.app` is blocked).

### 2026-11-02 — stage 5 begun: About, favicon, preview image, search, launch set-up (branch `claude/sweet-hamilton-oje25t`, not merged)

**John:** "About these figures" agreed (the October 31st drafts kept; a paragraph on the area views and a sentence on
gauges left out as faulty, his wording; SPEC §9). Favicon **A** (two waves; options in `design/favicon-options/`).
Link-preview image with "River levels in your chosen area, with historical comparisons." (`design/og-riverwatcher.html`,
`public/og-riverwatcher.png`; both fonts confirmed loaded); John approved it. Search: title
"Riverwatcher – river levels in England", description A, the chooser paragraph (Hindcaster's `.chooser-about`), canonical,
`robots.txt`, `sitemap.xml`, `og:`/`twitter:` tags. **Launch set-up:** `vercel.json` and `scripts/vercel-build.sh` (each
Vercel build fetches the data repo, git or tarball, then builds; 15 s here); `@vercel/analytics` as Hindcaster's (the part
after "#" dropped); the deploy-hook step drafted in `design/workflows/collect.yml` (not yet in the data repo); John's steps in
`design/launch-steps-2026-11-02.md`. **Verified:** checks 118 + 112, `tsc -b`, lint, build; chooser and RG4 at 1200px and
390px with touch, light and dark: no errors, no sideways scroll; `robots.txt`, `sitemap.xml`, image and favicon served
with the right types. **Couldn't check:** Vercel itself; the codeload tarball route (blocked here). Free plans re-checked by
search only (Vercel's and cron-job.org's pages are blocked here): see PLAN. Collector runs healthy since the November 2nd fix.

### 2026-11-02 — the prompt for stage 5 (notes only)

`design/prompt-stage-5-2026-11-02.md`: what John pastes into a new thread to start stage 5 (finishing and launch).

### 2026-11-02 — stage 4 wording agreed (notes only)

John: "The wording is all excellent and all your other points are agreed" (the six drafted points: summary, headings,
held line, kicker and labels, flood rule, "on the Isle of Wight"). SPEC §8.4.

**Then (branch `area-ten-lists`, merged to `main` at John's word, fast-forward; checks, `tsc -b` and build clean first):** a region's "ten highest" was filled with normal gauges when fewer than
ten were high (North East England: eight of the ten). **John chose B:** only gauges that really are high or low, labelled
"The two gauges that are high for the time of year" (`listLabel` and `TEN` in `src/lib/area.ts`; "The ten highest for the
time of year" from ten up; no list when none). SPEC §8.2. Checks 118 + 112; North East England, Greater London, England
and Berkshire at 1200px and 390px with touch, light and dark: no normal gauge in those lists (Berkshire's full list
unchanged), no errors, no sideways scroll. Private page republished. Picture `design/previews/stage4-north-east-390.png`.
Branch tidied (trial run, then the real run; only `main` left). Slip: `pkill -f` to stop the preview server also stopped this session's shell (the house style warns of it); nothing lost.

### 2026-11-02 — stage 4 merged to `main`

John said merge. `main`'s collector fix (`collect-retry`) brought into `stage-4-areas` first (the only clash was this
log; both kept), then checks 118 + 110, `tsc -b`, lint and the build clean, and `main` fast-forwarded. On `main` now: the
full chooser, the county, region and England views, and "the most unusual" ranked by how long since (option B). The
drafted wording still waits for John (the summary, headings, held line, kicker, folded labels, the chooser's England
line, the flood rule, "on the Isle of Wight"). Nothing is public yet (no Vercel project until stage 5). Branches tidied:
"Delete merged branches" trial run (only `stage-4-areas`), then the real run; only `main` is left.

### 2026-11-02 — a failed page no longer fails the collector's run (branch `collect-retry`, merged)

**What happened:** the Collect run at 00:10 UTC (run 41365705249) failed, and GitHub emailed John. Page 26 of the
EA's bulk list for November 1st got "HTTP 503" (the EA's server temporarily unavailable) twice, and the script
stopped. The latest readings and flood warnings were already written and were committed (`3e2eeb7`). The November
1st day file and that run's log line were not. The same page loaded normally at 00:52. Each run makes a day file
that's missing, so the 01:10 run tries again.

**John:** yes to making the collector carry on when this happens. **What:** `fetchDayRows()` in
`scripts/lib/collect.ts`. Each page is now tried four times (was two; waits of 5, 10 and 15 seconds). At most about
8½ minutes, so a page started just before the 20-minute stop still ends inside the workflow's 30. If a page still
fails, or time runs out, the run log says `finished: false` with the reason (`stopped`) and the run shows a yellow
warning, not a failure. The next hour tries again.

**Verified:** `npm run check` (118 + 85; new: a full download, a page that still fails, out of time, no such page).
Making the download throw again made the new check fail, then the code was restored. `tsc -b` and lint are clean. A
trial run with the real EA in a scratch copy of the data, with no time allowed for the day file: exit 0, the
warning, and `"dayFile":{"date":"2026-11-01","pages":0,"rows":0,"finished":false,"stopped":"out of time"}` in the log.
**Not checked:** a real 503 from the EA (can't be made to happen).

**Then:** the 01:10 UTC run (old code) made the November 1st day file: 37 pages, 361,344 readings, 2,879 gauges,
`finished: true` (`fad0b55` in the data repo). Merged to `main` at John's word (fast-forward; checks 118 + 85, `tsc -b`
and lint clean first), so the collector runs it from the next hour. Branches tidied: "Delete merged branches" trial run, then the
real run, deleted `collect-retry`; `stage-4-areas` (unmerged, stage 4 work in another thread) left alone.

### 2026-11-01 — house style re-copied: sessions delete merged branches themselves (notes only, straight to `main`)

From clockwheel `5086657`: §10 now asks a session to run the "Delete merged branches" workflow itself after a merge (trial run
first, then the real run, then check the branches are gone and log it), rather than listing branches for John (John). No app code
changed.

### 2026-11-01 — "the most unusual" ranked by how long since (branch `stage-4-areas`, not merged)

**John** asked how the larger areas chose "the most unusual", and suggested counting the longest time
periods. **Found:** ranking by the percentage alone tied 173 of England's 1,751 ranked gauges at 0% or
100%, settled alphabetically (England's "Lowest" was Zoons Court, Wightwick, Wickham…), and short records
reach the extremes far more often (37% of gauges with less than five years, 5% of those with 40 or more).
**John chose B, and yes for held gauges:** `yearsUnusual` in `src/lib/area.ts` (years since it was last this
high or low; the whole record when "since records began"), used by `byRank` and `ends`; the percentage only
settles ties. `heldSince` in `PageGauge` (`pageData.ts`): the same year for a held gauge that's high, for
ranking only, never shown. The line under each gauge now says what it's ranked by ("The lowest for the time
of year since records began in 1967."). SPEC §8.3. Now: England's lowest Stourton (1967), Colliers Land
Bridge (1969), Auckley (1972); highest Staines Ash (1996), Parsons Street (2004), Tidworth Manor Bridge
(2010). **Verified:** checks 114 + 110 (new: the years, John's tie case), lint; the same 28-view browser sweep
and the click-through: no errors, no sideways scroll. Private page republished.

### 2026-11-01 — stage 4: the area views and the full chooser, for John to look at (branch `stage-4-areas`, not merged)

**John:** start stage 4 (`design/prompt-stage-4-2026-10-31.md`); show before wiring in.

**What:** the chooser, as Hindcaster's (postcode box, a county list, a region list, England;
`AreaList` with its keyboard rule), and `src/components/AreaView.tsx` for `#county/<slug>`,
`#region/<slug>` and `#england`, built from the postcode view's parts (`Waiting`, `JChip`,
`Spark`, `Detail`, now exported from `PostcodeView.tsx`; `FloodList` split out of `Floods`). Rules in
`src/lib/area.ts`: which gauges count (county or region from `gauges.json`; quiet ones out; the
nine over the borders only in postcode views), the ranking (held gauges only when high, using a
percentage now kept for them in `pageData.ts` for ranking only), the three most unusual high and low,
the summary, the rank line, and flood warnings in an area (each warning goes with its nearest gauge).
A county lists every gauge folded away, highest first; a region or England the ten highest and ten
lowest. Tapping any gauge shows it in detail below. `meta` gains the 47 counties with gauges (City of
London has none) and nine regions, north to south. Numbers of 1,000 or more get a comma.

**Drafted for John (not agreed):** the summary ("Most rivers in Berkshire are low or very low for early
November. Eight of the 35 gauges with long records are high or very high, and 18 are low or very low.
17 are held steady by locks or weirs, so they're only counted when high. Three more have no long record
to compare."), its variants ("mostly normal or low", "mixed", one gauge, none with a long record, silent
gauges), the headings ("The most unusual for the time of year", Highest, Lowest), "Held by a lock or
weir, so it's only counted when high.", the kicker, the folded labels, the chooser's England line, and
the flood rule. Found on the way: "mostly normal or high" hid Devon's 45 low gauges (47 normal, two
high), so it's only said when more are high than low.

**Verified:** `npx tsc -b`, lint (no warnings), `npm run check` (114 + 107; new: the area rules, every
county, region and England with no "undefined", "null" or "NaN"). Chromium against `vite preview`: the
chooser, Berkshire, Rutland, the Isle of Wight, South East England, England and an unknown county at 1200px
and 390px with touch, light and dark (28 views): no errors, no sideways scroll, fonts loaded; choosing from
the list, opening the full list, choosing a gauge, and reopening on the last choice. Private page:
https://claude.ai/artifact/HPLho3yo9oYxEjb2tNDgNd (data at 3.10pm, made as stage 3's). Pictures
`design/previews/stage4-*.png`. **Couldn't check:** a real phone; a flood warning (none in force).

### 2026-11-01 — "Delete merged branches" workflow (straight to `main`)

A "Delete merged branches" workflow (`.github/workflows/tidy-branches.yml`, Run workflow only, nothing scheduled): deletes only branches fully merged into `main`, never `main`, and only if a branch hasn't moved since it was checked; "Only list" (ticked by default) changes nothing; named unmerged branches can be added, each kept as an `archive/<name>` tag first. Added because cloud sessions can't delete branches (John: automate it, with no danger to the websites; the sites build from `main`, and deletions made by the job start no other workflows). Tested against a pretend GitHub here: the trial changed nothing; the real run deleted the merged branch and the named one (kept as a tag), and refused `main`. House style re-copied from clockwheel (§10 mentions it).

### 2026-11-01 — house style re-copied (notes only, straight to `main`)

From clockwheel `a6cb099` (was `9edeea5`). New since then: §10 asks sessions to delete a branch as soon as it's merged,
keep unmerged ones only for work worth returning to, tag dead unmerged work before deleting, check with full history,
and list branches for John to delete, as cloud sessions can't (John); and the October 31st to November 1st changes from
the Refueller session (§1 and §16 describe the baish.net overview in two parts; §15 lists Lightreader's 24-hour times).
No app code changed.

### 2026-10-31 — the prompt for stage 4; option C merged (notes only)

John said merge (option C, fast-forward, checks 114 + 85 first) and to start stage 4 tomorrow in a
new thread: `design/prompt-stage-4-2026-10-31.md` is what he pastes in.

### 2026-10-31 — the summary names gauges when their words are far apart (option C; merged)

John chose C: a river's gauges keep the span when their words are next to each other ("normal to
high"); two or more steps apart, each is named ("The Team is very low at Team Valley and very high
at Gateshead St Omers Haugh, for late October."). `riverSentence` in `src/lib/view.ts`; SPEC §7.3;
checks 114 + 85. NE30 and SW1A at 1200px and 390px, light and dark: no errors, no sideways scroll.

### 2026-10-31 — stage 3 approved; last checks (notes only)

**John** tried the private page: "This looks great. Really good. I have no amends at this stage."
Last stage 3 sweep (PLAN 3.3): PL1, NE30, CH1, TD15 (border), HR3 (border), SW1A, HU1 (drains),
PE13 (fens), TR21 (Scilly) and TR18 (coast) at 1200px and 390px with touch, light and dark (40
views): no errors, no sideways scroll, both fonts loaded; every summary read through. **For John
(not urgent):** where a river's gauges differ a lot the summary says "very low to very high"
(the Team near NE30, Beverley Brook near SW1A); true, but it reads oddly.

### 2026-10-31 — the postcode view as a private page (notes only)

At John's request: the real build (from `main`, data at 7.10pm) published as a private page,
https://claude.ai/artifact/4dtJG2SmggjVjhq4PgsvJt, for him to try. Made with
`npx vite build --base ./`, the page's wrapper tags dropped (the artifact adds its own) and a
preview-only line that opens a first visit on RG4. It doesn't update itself: rebuild and
republish to show newer figures. Untested here: whether the artifact frame keeps the page's own
`#postcode/RG4` addresses (if not, choosing a place still works through the box).

### 2026-10-31 — chart bands all at the same strength (option A)

John chose A: the chart's five bands (and the key's swatches) at the same strength, so "very high"
and "very low" are the deepest, as on the labels. `global.css`; SPEC §7.6. Pictures
`design/previews/chart-colours-*.png`. Merged to `main` at John's word.

### 2026-10-31 — the archive cleaned; today's hours; merged to `main` (branch `claude/inspiring-hypatia-60x279`)

**John:** fix the "two zero points" fault; point 2 ends "No long record to compare."; 7 (a year ago
at a held gauge: the level only) right; 8 keep the promise (every visitor loads the same files);
9 yes (today's hours); the key's colours looked the wrong way round; then "merge please".

**What:** `cleanDays` in `scripts/lib/history.ts` (SPEC §4.8): stuck stretches, stretches on
another zero point than today's, and impossible figures are left out before a history is built
(`stuckDays`, `steps`, `otherZero`, `plausibleBounds`; history files gain `otherZero` and
`bounds`, the index `otherZero` and `droppedDays`; a gauge left "short" has its old file removed).
`scripts/lib/pageData.ts`: `liveBand` and `historyFits` set aside a history that doesn't fit what
the gauge reads now; day-file figures outside the plausible levels are left out. The collector
writes `data/today.json` (`todayHours`, the hours so far, one line per gauge), and the charts'
hourly parts end with it. The key's swatches use the chart's own shading. Checks 114 + 83.

**Measured, to set the rules:** every gauge's archive daily figures fetched (2,108, none failed)
and the rules run over them. The first impossible-figure limit (4 times out) would have removed
real floods (Morpeth, September 25th 2012; Wakefield, Storm Christoph): real floods reach about
12 times, every figure 20 times out was impossible, so 20 it is, plus loggers' stand-in values.
The first step rule cut Melton Park's 18 good years for a two-year fault, and read stuck stretches
as changes; fixed. Known limit: Melton Park's two years at -0.27 m (2021 to 2023) stay in its
history (the step into them isn't sharp enough to find).

**Rebuilt:** 215 gauges' histories (`build-history.ts` with `RW_ONLY`, run here, 30 minutes):
210 ok, 5 now too short; records now real floods (Maidenhead 3.74 m in February 2014, Walton
3.50 m in July 2007, Corbridge 5.76 m in Storm Desmond). Pushed to the data repo's `main`. 18
gauges' whole archive is on another zero point; the page uses their typical range.

**For John:** the chart's outer bands are paler (as agreed), so "very high" reads weaker than
"high"; the key now matches the chart, and two ways to change it are offered.

**Merged:** the branch fast-forwarded into `main` at John's word, so the collector writes
`today.json` from its next run. `main` also carries the stage 3 page, not yet reviewed by John
(nothing is visible: no Vercel project until stage 5).

### 2026-10-31 — cron-job.org set up; the key's expiry noted (notes only)

John set up the hourly cron-job.org job (first run 6.10pm today); its GitHub access key expires
on January 29th 2027 (PLAN.md, "Dates to remember"). Tracker updated.

### 2026-10-31 — stage 3.1: the postcode view built, for John to look at (branch `claude/inspiring-hypatia-60x279`, not merged)

**John:** start stage 3 (`design/prompt-stage-3-2026-10-31.md`): show the agreed design rebuilt
with the app's own parts and the real data before wiring anything in.

**What:** the page, from Hindcaster's parts (top bar, strip with Change, date, summary card,
chooser, footer, dark mode following the device, the safety net; `organic.css`, `theme.ts`,
`ThemeSwitch.tsx`, `responsive.ts`, `words.ts`, `route.ts` copied) and Lightreader's
`outcodes.json`. `scripts/lib/pageData.ts` makes the figures at build time from the data repo
(`RW_DATA`, or `../riverwatcher-data/data`), judging every gauge with `history.ts`'s `judge`,
`sinceYear` and `levelsFor`; `vite.config.ts` serves them as parts (as Hindcaster's): `meta`
built in; `gauges`, `hours` (two weeks hourly), `hours42` and `daily` loaded when needed
(`src/lib/load.ts`). The view's rules and sentences in `src/lib/view.ts` (the nearest five,
river groups and joins, chips, figure line, comparisons, summary), the chart's figures in
`series.ts`, the chart in `components/Chart.tsx`, the view in `PostcodeView.tsx`.
`npm run check` now also runs `scripts/check-page.ts` (79 checks, including every postcode
district's sentences for "undefined", "null" or "NaN").

**Drafted for John (not agreed):** "Held steady by pumping" (drains); the drain line under the
figures; "No long record to compare with" (a plain line, for gauges with no history or range);
"No reading since Friday 2.04pm"; "History incomplete: No records from May 2023 to May 2024.";
"There are no river gauges within 10 miles of TR21."; three sentences in "About these figures";
a year ago at a held gauge gives the level only (the held rule), not "normal".

**Found:** (1) 12 gauges' histories mix two zero points (Kings Road Bridge reads 68.9 m, its
history includes days near 0 m; Maidenhead's 90% level is 22 m), so their judgements are wrong:
a stage 1 fault to fix before launch. (2) The charts stop at midnight UTC and jump to the latest
reading, as today's hourly figures aren't in the data repo (the collector keeps them in its cache).
(3) Sizes: every visitor loading the same files means about 1 MB compressed for the first view
(gauges 203 KB, two weeks hourly 821 KB), 1.6 MB more for six weeks, 1.75 MB for 10 weeks or
more. Per-gauge files would be about 20 KB but tell the server which gauges were looked at.
Question for John.

**Verified:** `npx tsc -b`, lint (no warnings), `npm run check` (100 + 79), build. Chromium
against `vite preview`, RG4, CA12, TA8, TR21 and LA22 at 1200px and 390px with touch, light and
dark (20 views): no errors, no sideways scroll, both fonts loaded. Also: the periods (six weeks,
10 weeks, a year), the tooltip, choosing another gauge, the period kept after a reload, the
chooser (a word, a Welsh postcode, TR21), a returning visitor. Pictures
`design/previews/stage3-*.png`. **Couldn't check:** a real phone; a flood warning (none in
force today).

### 2026-10-31 — the prompt for stage 3 (notes only)

`design/prompt-stage-3-2026-10-31.md`: what John pastes into a new thread to start stage 3 (this
thread had grown very long). The stage 3 branch started here was empty and was removed.

### 2026-10-31 — stage 2: the collector (branch `stage-2-collector`)

**John:** "please merge and continue" (stage 1 merged; stage 2 started).

**What:** `scripts/collect.ts` and its rules in `scripts/lib/collect.ts` (checks 100). Every
hour: every gauge's latest reading (one request), the flood warnings (one, plus one per new
flood area, kept in `data/flood-areas.json`), `data/latest.json` ([level, minutes old, 24-hour
average, change], mm). The hourly samples for the last 48 hours are kept in GitHub's Actions
cache, not git; if lost, they're rebuilt from the day files. Once a day, after UTC midnight:
yesterday's day file from the EA's bulk list (38 pages of 10,000, about 12 minutes; the
all-gauges list takes a date, not `since`), `data/quiet.json` (flat or stuck, only gauges with
no history or range, as John decided), day files older than 400 days removed. `data/runs/`
logs each run. The workflows are drafted in `design/workflows/`: `collect.yml` is in the data
repo (no schedule; started by cron-job.org or by hand); `monthly.yml` (a schedule) waits for
John. `design/cron-job-org-steps.md`: John's steps.

**Found on the way:** `latest.json` was 122 KB with dates (SPEC §6.1 estimated 35 KB); minutes
before the run bring it to 72 KB (26 KB compressed). The flat test first took in lock gauges
(86); limited to gauges with no history or range: 23.

**Verified:** a trial here against the real EA, then two runs in GitHub Actions (code from this
branch): run 1, 12 minutes, no cache, made the October 30th day file from 374,490 readings
(2,885 gauges), quiet 23, one old day file removed; run 2, 4 seconds, the cache found. Every
gauge's line in `latest.json`; 19 to 23 silent; no flood warnings in force this morning, so
that part is untested against a real warning.

**John:** merge (done: `main` brought in the house-style re-copy first, both log entries kept,
checks 100); the Monthly workflow yes (in the data repo, on the 3rd at 02.23 UTC); cron-job.org
when he can. Until then the collector runs only by hand.

### 2026-10-31 — house style re-copied (notes only, straight to `main`)

From clockwheel `9edeea5`: §10 asks sessions to run `node site/check-tracker.mjs` in
`JohnBaish/baish.net-directory` before committing tracker changes, and gives John's standing
permission to commit tracker changes straight to that repo's `main`, even when a session was
given its own branch. The tracker line in the key points above says the same. No app code changed.

### 2026-10-31 — Twyford, Barnwell and Scots Float; the archive's gaps (branch `stage-1-gauges`)

**John** asked about the gauges whose history stops early.
- **Twyford** (John: go ahead): its live gauge is the archive's "Twyford Main" (from September
  2010; 15-minute readings identical), not the suspended "Twyford" (1994 to 2011), whose levels
  differ by 8 to 24 cm where they overlap, so not joined (`ARCHIVE_INSTEAD`). Its daily figures
  still stop in August 2023.
- **Matches checked by readings:** of the 13 gauges matched by name though their positions
  disagree, 11 agree to the millimetre; two were wrong and are refused (`ARCHIVE_REFUSED`):
  Barnwell FSR (32.6 m live, the archive's Lower Barnwell 21.4 m, 3.6 km away) and Scots Float
  Sluice E6380, whose archive record is really the other side of the sluice, E6381 (given to it).
  The held test now reads the EA's own name too (E6381's archive name drops "Sluice").
- **Found:** the archive's daily highest and lowest stop early at about 275 gauges (33 before
  2024, 243 in early 2024), while their 15-minute readings usually go on to now (22 of the 32
  checked to October 2026, 6 partly; Wilfholme, Didsbury and Knapp Mill have neither since
  2003, 2022 and 2023). Proposed to John: work out the missing days from the 15-minute readings.
- **John agreed:** fill the gaps (`RW_FILL=1` in `build-history.ts`, the workflow's "fill";
  run 3); trial: Twyford 567 days filled (11 years), Coalburn Beck 8,155 (34 years).
- **John decided (A):** gauges whose gaps can't be filled say "History incomplete" and name
  the gap (SPEC §4.7). **(B11):** fen drains and rhynes are held (SPEC §4.6), and "About these
  figures" must say so (SPEC §9). Rule: a drainage word in the river's name, in the drained
  counties only (`DRAINED_COUNTIES`); 76 held this way, 520 held in all. "Dike" and "dyke"
  elsewhere are usually hill streams; "Cut" and "Leam" are rivers. **(B10):** open; John asked
  whether the 422 gauges with neither history nor typical range give usable information.
  Four weeks of live readings fetched (and 149 ordinary gauges to compare): they move like
  rivers (median four-week range 28 cm against 38 cm; 81% moved 10 cm or more; 11 flat, 19
  repeating one reading). Advice to John: keep them, prefer judged gauges in the nearest five,
  a plain line instead of the judgement, leave out the flat or stuck ones. **John agreed all of
  it** (SPEC §3.7; `design/level-only-2026-10-31.md`, with the 24 that would be left out now).
- **Run 2** (backfill, 02.56 to 04.57 UTC) stopped at its two-hour limit in the live part and,
  as that part only saved at the end, kept nothing. `backfill.ts` now saves every 100 gauges
  (three at a time) and carries on from `data/days/backfill.json`, which also remembers archive
  dates that had nothing yet (to be asked again by the monthly top-up). Trial: two runs on five
  gauges, the second doing nothing again. Run 3 (fill) started 04.57; a backfill run queued.
- **Run 3** (fill, 04.57 to 05.57 UTC): 405 gauges filled, 344,846 days; history now 2,097
  gauges (was 1,967), 11 too short (was 142). **Run 4** (backfill, 05.58 to 07.39): the live
  four weeks for all 2,888 gauges, none failed; 401 day files, 18 MB; history 56 MB. Then 18
  gauges whose daily figures stop for months and start again this autumn were filled from
  their last daily figure before the cutoff (run here): little came back, as their 15-minute
  readings have the same gaps.
- **Gaps measured** (weeks with no records, before September 1st 2026): 1,124 of 2,097 gauges
  have a gap of three months or more somewhere, mostly long ago; within the last five years,
  433 (three months or more), 250 (six), 87 (a year); 38 reach the present. Only Wilfholme,
  Didsbury and Knapp Mill stop more than two years ago. **John agreed** Claude's definition of
  "History incomplete": a gap of a year or more in the last five years, or three months or
  more to the end (SPEC §4.7; `incompleteGaps` in `history.ts`, `npm run gaps` for files made
  before it): 99 gauges (38 whose record stops, 67 with a gap in the middle). Checks 90.
- **Merged to `main`** at John's word ("please merge and continue"). Stage 1 done.

### 2026-10-30 — stage 1: the gauge list, the history and the backfill (branch `stage-1-gauges`)

**John** agreed the spec and created `JohnBaish/riverwatcher-data`; start stage 1.

**What:** Vite, React and TypeScript set up as Hindcaster's (same versions, a placeholder
page), and the layout above. Downloads checked against OS's checksums (Open Rivers
October 2026, Boundary-Line).
- **The gauge list:** 3,204 river gauges by SPEC §3.1; 2,954 reported in the last week;
  2 backups and 64 near-duplicates left out: **2,888**. 2,109 have archive history, 358
  only the EA's typical range, 421 neither.
- **Archive matches** need the same name or to be within 1 km: four matches by reference
  alone were different stations (Uphill Rhyne took Sampford Brett's history, 29 km away).
  Where the names agree but the lists disagree on the position, the one on the gauge's
  own river is used (Canal Road and Warwick Old Budbrooke Road from the archive).
- **Names:** all-capital labels take the archive's name or are tidied ("MANTHORPE GS
  WITS" → "Manthorpe"); river names from the EA, then the archive, then Open Rivers.
- **OS Open Rivers had to be repaired** to give each river one order from source to sea:
  nodes at the same spot merged (within 1.5 m); a river ends only at the sea (a tidal
  stretch or within 500 m of Boundary-Line's high-water line) unless a gap can be bridged;
  other dead ends are gaps, bridged to a stretch within 300 m (1 km on the same river,
  150 m at the sea's edge), never to one that flows back; stretches drawn backwards used
  only where nothing else reaches; Welsh names in English. Now the Thames (Ewen 339 km to
  the sea, Caversham 191), Trent, Severn, Great Ouse, Aire, Nene, Medway, Kennet and
  Witham are each one river in order; 19 smaller cases stay in pieces (review §3).
- **Held** (SPEC §3.4 changed, the list being Claude's): a downstream measure alone no
  longer counts (136 such gauges are gauging weirs or culverts, where the level follows
  the flow); "Locks" isn't a lock (Locks Weir on the Ribble). Navigations come from a
  checked list (`NAVIGATIONS`), each held from its head down: the Thames, the Medway,
  the Great Ouse from Bedford, the Nene, the Kennet from Newbury, the Severn from
  Worcester, the Aire from Leeds, and others. 443 held.
- **History:** for every fifth day of the year, the levels below which each 2.5% of past
  days (a week either side) lie, in whole millimetres; each week's highest and lowest; the
  records. About 26 KB for a 30-year gauge. Against exact day-by-day sums at Caversham, the
  table is 0.6 points out on average (worst 3.1), and the word never differs (1,098 tests).
  The last 60 days aren't used. "Since" uses the three weeks round the date.
- **Day files** are UTC days (24 UTC hours), so clock changes need nothing. A live day's
  usual level matched the archive's to the millimetre on 15 of 18 days tried.

**Found:**
- **Reading's record is 7.54 m on January 7th 2024**, not the mock-up's 7.44 m on the 8th:
  the archive's "lowest" is sometimes a little above its "highest" for the same date, and
  January 7th has no lowest. Such days are kept now; SPEC §7.5 corrected.
- The Loddon at Twyford's archive levels stop in June 2011 (review §11 lists all such).
- Six of the agreed mock-up's figures checked against the history files, all within 5
  points, same word (Caversham 50% against 46%: the table reads between steps five days
  apart while levels rise fast in late October).

**Checks:** `npm run check` 79 passed; breaking the "low" edge and the Thames rule on
purpose made them fail. `tsc -b`, lint and build clean. No page yet, so nothing in a
browser.

**Run 1** of the data repo's History workflow (20.18 to 23.54 UTC, green): **history done**,
1,967 gauges with a file and 142 too short (less than three years), none failed; 54 MB in all
(about 27 KB each; SPEC §6.4 estimated 35 MB). Day files: the archive's 382 dates (September
25th 2025 to October 11th 2026) in its two hours, about 19 seconds a date (6 measured here),
so the live four weeks weren't reached; run 2 (backfill only) started October 31st. The review
remade with the history: 33 gauges' archive levels stop more than two years ago (§11).

### 2026-10-30 — the prompt for stage 1 (notes only)

`design/prompt-stage-1-2026-10-30.md`: what John pastes into a new thread to start stage 1, once
he has agreed the spec and created `JohnBaish/riverwatcher-data`.

### 2026-10-30 — the key agreed; the data repo to be public (branch `claude/hopeful-cerf-uld21e`)

John: the key aligned to the chart is "great" (SPEC question 6 closed; all of §13 answered). He
asked whether the data repo should be public or private: public, on Claude's advice (unlimited free
Actions minutes, Vercel reads it with no key, the EA data is open under the OGL; a README carries
the credit). SPEC §6 and §13 updated.

### 2026-10-30 — flow for locks after launch; the key aligned to the chart (branch `claude/hopeful-cerf-uld21e`)

John agreed flow for lock reaches as stage 6, after launch, with a mock-up first. On the key, he
found left-aligned too far left: it now starts at the chart's own left edge (46/640 of its width on a
computer, 46/360 on a phone), in line with the first date; three-way comparison in
`design/previews/key-compare-*.png`. His wording for "About these figures" on when records start.
Swept again (48 views); private page republished.

### 2026-10-30 — house style re-copied (notes only, straight to `main`)

From clockwheel `674122d`, which now records this repo's two dark-mode findings as house rules: §2
finer text smoothing in dark mode, §3 never bold Caprasimo. The mock-up already follows both.

### 2026-10-30 — John's answers to SPEC §13; "About these figures" edited (branch `claude/hopeful-cerf-uld21e`)

John: the data in its own repo; the managed-reaches list is Claude's; flood warnings measured to
each area's middle; ten highest and lowest for region and England; one OS credit line; his
changes to "About these figures". Open: flow for lock reaches (Claude's advice in SPEC §12.1,
suggested as stage 6 after launch) and the key (left-aligned and centred pictures sent). Checked
for the new "on record" sentence: the first year of all 2,184 river gauges' histories (1,088
before 2000, 365 before 1980, 153 since 2020; the earliest full record the Severn at Montford,
1952; Roe Bridge's single 1919 reading is a stray, so a record starts in its first year with most
days). Counted for flow: 239 of 535 held gauges have a flow gauge on the same river within 15 km;
the Thames 52 of 56. Also wrote John a prompt for a new thread to put the sharper dark text on the
other sites and in the house style (sent to him, not in this repo).

### 2026-10-30 — dark mode: blurry names (branch `claude/hopeful-cerf-uld21e`)

John saw river and gauge names blurry at the edges in dark mode. The colours are the latest
(Hindcaster's agreed dark set). Found: the "Nearest" tag inherited Caprasimo at bold weight,
which Caprasimo doesn't have, so the browser faked the bold (fixed: the body font, as the other
small labels). The headings themselves are true Caprasimo 400; light text on dark looks heavier
on a Mac, so the mock-up now asks for finer smoothing in dark mode only
(`-webkit-font-smoothing: antialiased`), for John to compare. Mac only; can't be seen from this
container. If it helps, it belongs in the house style (Hindcaster has the same). Swept again (48
views); private page republished.

### 2026-10-30 — spec and plan drafted (branch `claude/hopeful-cerf-uld21e`)

`SPEC.md` (what Riverwatcher does, with Agreed and Proposed marked, and eight questions in §13)
and `PLAN.md` (stages 0 to 5). Checked while writing: the archive gives every gauge's daily
highest and lowest for a date in one request (about 2,360 stations, 0.8 MB, five seconds), and all
2,141 matched river gauges have both, so "the usual level" works everywhere; the OS Open Rivers
licence line ("Contains Ordnance Survey data © Crown copyright and database right 2026"). The
storage sizes in SPEC §6 are estimates, to measure in stage 2. Docs only.

### 2026-10-30 — option B revised: John's answers (branch `claude/hopeful-cerf-uld21e`)

John answered batch 3 (`design/content-answers-2026-10-30.md`): all six agreed or to try.
Mock-up: the zero sentence taken out of the charts (kept for "About these figures"), and
"Very high for the time of year" kept on one line in the key. Swept again (48 views, no
errors, no sideways scroll); private page republished.

### 2026-10-30 — option B chosen and revised; locks decided (branch `claude/hopeful-cerf-uld21e`)

**John decided:** locks: B (only "high" and "very high" said at a lock or weir; otherwise
"Held steady by a lock or weir"), A's line ("The level here is held by a weir, so it rises in
very wet weather but says little about low water."), C (prefer free-flowing gauges), and D
(a flow gauge for the reach) when flow is collected, which he's now open to for this. Design:
option B, with gauges grouped by river and in river order (point 1), a chart height that
doesn't exaggerate (point 2) and clearer chart shading (point 3).

**Built in the mock-up (`opt r`, "B revised"):** gauges grouped under each river's name,
nearest river first, each listed upstream to downstream, using each gauge's distance to the
sea along OS Open Rivers (`design/mockups/river-positions.py`); "The Kennet joins here"
between the right Thames gauges, and "Joins the Thames between Caversham Lock and Sonning
Lock" (checked against the map: correct for the Kennet, the Loddon and the Greta). When all
five nearest are held by structures, the nearest free-flowing gauge is added (RG4: the Loddon
at Twyford). Each chart's height always covers its gauge's usual range over the whole year;
its shading is the five judgement colours (pale at the ends), with the five words as the
key; at a lock only the high zones show. The summary goes river by river. "Held by a
structure": named after a lock, weir, sluice, mill or gate, with a downstream gauge, or on
the non-tidal Thames below Lechlade (the Reading gauge isn't named after a lock but its level
barely follows the flow); a first rule only.

**Verified:** all four options for RG4, CA12 and Berkshire at 1200px and 390px with touch,
light and dark (48 views): no errors, no sideways scroll, fonts loaded. Private page
republished. **Couldn't check:** a real phone.

### 2026-10-30 — research: gauges at locks and weirs (branch `claude/hopeful-cerf-uld21e`)

John asked for as much as reasonable on how lock gauges behave, before choosing a design.
`design/locks-research-2026-10-30.md`: what the EA and others publish, and the data. In
short: at the four Thames locks near Reading the level barely moves until flows are in the
top 10%, and its time-of-year word agrees with Reading's flow on 32% to 42% of days
(about 80% at most free-flowing gauges); deliberate lowerings show up as "very low"; the
downstream gauge moved more at 22 of 38 Thames locks this month but has no archive history.
Options A to E for John, with a recommendation (B, A's line, and C). Docs only.

### 2026-10-30 — design options A, B and C (branch `claude/hopeful-cerf-uld21e`)

**What:** one mock-up page in Hindcaster's look (its tokens, dark values, cards, strip,
summary, footer), with a mock-up bar to switch between the options and places:
A, a card for each gauge, figures beside its chart; B, one table of the five gauges, then
the chosen one in detail; C, the five on one shared scale from lowest to highest for the
time of year, then each in detail. The postcode views have the round-up sentence, the
chart with its period buttons (remembered on the device) and the four comparisons; CA12 has
this morning's real flood alert; Berkshire shows the area view (summary, the most unusual
high and low, every gauge folded away).

**Rules used for the mock-ups (to confirm in the spec):** "the usual level" for a day is
the middle of its highest and lowest level (the archive has no daily average level);
the judgement is the last 24 hours' average against those days, a week either side of the
date, in every past year; the chart's bands are the middle half and eight in 10 of those
days. Near-duplicates: backups dropped; on the same river within 100 m, one kept (300 m
merged Caversham Lock into the separate Reading gauge). A gauge's county is its nearest
postcode district's (good enough for a mock-up only). The judgement colours are new (low
water terracotta, high water blue, normal grey, always with the word), each arm checked
with the dataviz validator in light and dark.

**Found:** the archive marks almost every day before about 2015 "Incomplete" though the
day's highest and lowest are there; filtering on it had cut records back to 2011 or 2015.
At locks the level also shows how the lock is run: Sonning Lock was drawn down below zero in
June and July 2026, and reads "very high" today while the Thames's flow is middling.

**Verified:** Chromium, all three options for RG4, CA12 and Berkshire at 1200px and at
390px with touch, light and dark (36 views): no script errors, no sideways scroll, nothing
sticking out, both fonts loaded. Also the year chart, its tooltip, and the chosen period
kept after a reload. Fixed on the way: phone screenshots first came out at 980px (no
viewport tag; `build-options.mjs` now writes a complete page); chart text too small on
phones (now drawn at phone width); the Floodline number breaking across lines.

**Couldn't be checked:** a real phone; whether the GOV.UK link for a flood alert
(`check-for-flooding.service.gov.uk/target-area/<id>`) is right (that host is blocked here).

### 2026-10-30 — batch 2 answered; hourly updates checked (branch `claude/hopeful-cerf-uld21e`)

John answered batch 2 (`design/content-answers-2026-10-30.md`). Hourly updates
checked against the free plans (by web search, so second-hand; re-check before
launch): GitHub's standard runners are free in public repos; cron-job.org allows a
job every minute; Vercel's Hobby plan allows 100 deployments a day and 6,000
build minutes a month, with one build at a time (24 hourly builds a day, plus
branch previews, fits). The EA's own guidance is one call for all latest readings
every 15 minutes. **The real limit is the repo's size:** every hourly commit adds
to git history for good, so the collector must keep its hourly files small (to
design in the spec). The cron-job.org token will expire and need renewing, as
Hindcaster's.

### 2026-10-30 — the main page's content, batch 1 (branch `claude/hopeful-cerf-uld21e`)

John answered batch 1 (`design/content-answers-2026-10-30.md`): judgement first;
the five words; a choice of two weeks to a year for the chart; all four history
comparisons if room; the nearest five within 10 miles; metres and centimetres;
flood warnings only when there are some; Hindcaster's views. Checked: the live
feed keeps about four weeks, so longer charts come from the archive.

### 2026-10-30 — correction: lock levels do move (branch `claude/hopeful-cerf-uld21e`)

John asked whether Caversham's downstream gauge would move more. Checked across
October: the upstream gauge (the one chosen) rose from about 0.16 m to 0.29 m as the
Thames's flow rose, from higher than 17% to higher than 88% of daily highs for the
time of year; the downstream gauge moved less (about 1.99 m to 2.05 m) and has no
archive history. My earlier "barely moves" compared figures from dates that didn't
overlap. `design/data-tests-2026-10-30.md` finding 10 corrected.

### 2026-10-30 — data tests; repo started (branch `claude/hopeful-cerf-uld21e`)

**What:** tested the research notes' open questions against the EA's live APIs
(`design/data-tests-2026-10-30.md`). In short: a browser can call both APIs; 2,972
river gauges report now, each with one usable level measure; about 2,200 match
the archive by the same reference, and the archive's 15-minute levels equal the
live ones; Caversham Lock's level goes back to 1995 and Reading's flow to 1992;
the nearest gauge to a postcode district's middle is 1.5 miles at the median.

**John decided:** a Hindcaster-style collector (B); postcode district centres;
no flow for now; flood warnings in the first version if easy. He created the
repo. Copied in the house style files and the research notes (word for word, as
`design/research-notes-2026-10-25.md`). Tracker updated.

**Couldn't be checked:** gauges just over the Welsh or Scottish borders; how
often the EA corrects its provisional figures; the history of more than two
gauges; anything in a browser at phone width (nothing to show yet).

### 2026-11-14 — house style re-copied (notes only, straight to `main`)

From clockwheel: §2 now records the darker dark page (`#24211e`), the card shadow, raised panels
`#403b35` with `#ea9862` accents, and coloured state edges. No app code changed.
