# Riverwatcher — specification

**River levels nearby, with historical comparisons.** A free-to-use personal project by John
Baish, at `riverwatcher.baish.net`.

This file is the design, for John to agree before anything is built. `PLAN.md` says what gets
built in what order. `HOUSE-STYLE.md` (copied from `JohnBaish/clockwheel`, which holds the
master copy) covers everything shared with the other tools: colours, type, buttons, phone
rules, dark mode, hosting and ways of working. Where this file is silent, follow the house
style; where they disagree, ask John.

It draws on: John's research notes (`design/research-notes-2026-10-25.md`), the data tests
(`design/data-tests-2026-10-30.md`), John's answers on the page's content
(`design/content-answers-2026-10-30.md`), the research on locks
(`design/locks-research-2026-10-30.md`) and the agreed design, option B revised
(`design/mockups/options.html`, online at https://claude.ai/artifact/SK5qN1PJKSYwgqqJXEpNDG).

**Status, Friday October 30th 2026.** **Agreed** means John has said yes. **Proposed** means
Claude's draft, for John to confirm, change or turn down. Section 13 lists the questions and
John's answers; all are answered.

---

## 1. What it does (Agreed)

A visitor enters a postcode (or picks a county, a region or England) and sees the river gauges
nearby: each one's latest level, whether it is high or low **for the time of year**, how it has
moved over the last two weeks to a year, and how it compares with the same gauge's past years.
Gauges are grouped by river and listed in the river's order. Flood warnings in force nearby are
shown at the top.

Its point is comparison: the EA's own pages give the level, but not whether it is unusual for
the time of year.

**Not in the first version:** tidal and groundwater gauges, rainfall, and river flow (§12).
England only, as the Environment Agency covers England.

## 2. Data sources (Agreed)

All Environment Agency open data under the Open Government Licence, no registration, plus
Ordnance Survey open data.

### 2a. EA real-time flood-monitoring API

`environment.data.gov.uk/flood-monitoring`. The latest level for every gauge in one request
(`/data/readings?latest`, which the EA's documentation recommends instead of asking each
gauge in turn), the gauge list with each gauge's measures and its EA "typical range"
(`/id/stations`), the last four weeks of 15-minute readings per gauge, and flood warnings in
force (`/id/floods`, with each warning's flood area from `/id/floodAreas`). Readings are
provisional. The EA asks for: "This uses Environment Agency flood and river level data from the
real-time data API (Beta)."

### 2b. EA Hydrology API (the archive)

`environment.data.gov.uk/hydrology`. Each gauge's daily highest and lowest level, back to the
1990s at most gauges (1976 at Portinscale). Matched to a live gauge by the same reference
(`wiskiID` or `stationReference`). One request gives every gauge's daily figures for a date (about
2,360 stations, 0.8 MB, five seconds; tested October 30th). Recent days are "Unchecked". Every day
before about 2015 is marked "Incomplete" even when its highest and lowest are there, so
completeness is ignored and only "Suspect" and "Missing" days are left out (data tests). A
record starts in the first year with most of its days present: some gauges have a stray early
reading (Roe Bridge on the Brock has one day in 1919, then nothing for decades). Checked October
30th, all 2,184 river gauges with history: 1,088 start before 2000, 365 before 1980, 153 since
2020; the earliest full record is the Severn at Montford, from 1952.

### 2c. Ordnance Survey

- **OS Open Names**, through Lightreader's `src/data/outcodes.json`: the middle of each of
  England's 2,210 postcode districts. Credits: the OS, Royal Mail and National Statistics lines.
- **OS Open Rivers** (38 MB, downloaded when the gauge list is built, not kept): every river in
  Great Britain and which way it flows. Gives each gauge's place along its river and where a
  tributary joins. Credit: "Contains Ordnance Survey data © Crown copyright and database right
  2026".
- **OS Boundary-Line**, as in Hindcaster's `scripts/build-areas.ts`: each gauge's ceremonial
  county and region.

## 3. The gauges (Proposed, from the data tests)

1. **A river gauge** has no tidal or groundwater measure and has a level measure with the
   qualifier "Stage" in m, mASD or mAOD (2,972 reporting on October 30th; all but one have only
   one such measure). "Downstream Stage" measures aren't used (no archive history; locks
   research, finding 11).
2. **Near-duplicates:** backup gauges are left out; of gauges on the same river within 100 m,
   one is kept, preferring one with archive history (2,895 left).
3. **Silent gauges:** no reading for more than six hours: no judgement, "No reading since
   [Thursday 4.15pm]", and the gauge stays in the list (Agreed).
4. **Held by a lock or weir** (Agreed; the list is Claude's, John doesn't need to see it): a gauge whose level is
   held by a structure. A gauge is held if it is named after a lock, weir, sluice, mill or gate;
   or has a downstream gauge too; or is on a list of managed reaches checked by hand (the
   non-tidal Thames below Lechlade, and the EA's other navigations: the Medway, the Great Ouse,
   the Nene, the Stour, the Welland, the Ancholme, the Glen and the Black Sluice Navigation,
   and any others found). Names alone miss gauges in a lock reach: the "Reading" gauge's level
   barely follows the Thames's flow.
   *Stage 1 (October 30th, Claude): a downstream gauge on its own no longer counts (136 such
   gauges are gauging weirs or culverts, where the level follows the flow); each navigation
   on the list is held from its head down (`NAVIGATIONS` in `scripts/lib/gauges.ts`;
   `design/gauge-review.md` §2).*
   *Fresh look 2.1 (November 2nd, John, option a): a gauge held only by its name (a mill,
   weir, gate or sluice, never a lock) is judged like a river when, over the past year, its
   word for the time of year agrees with the free-flowing gauges within 20 miles on at least
   64% of days (`scripts/lib/heldCheck.ts`, worked out at each build): 61 such gauges on
   November 2nd, Riding Mill on the Tyne among them.*
5. **Place along the river:** each gauge is put on its nearest stretch in OS Open Rivers
   (preferring one with the EA's river name, within 600 m) and given its distance to the sea
   along the river. A tributary's route shows which river it joins, and where.
6. **County and region:** from OS Boundary-Line, as Hindcaster's gauges.
7. **No history and no typical range** (John, October 31st, as Claude advised;
   `design/level-only-2026-10-31.md`): 422 such gauges, mostly the EA's operational sites. They
   move like rivers, so they're kept, but the nearest five are chosen from gauges with a
   judgement first, and these only make up the numbers. They show level, movement and chart,
   with a plain line instead of the judgement. Left out while flat or stuck (no change of more
   than 2 cm in four weeks, or the same reading more than 90% of the time), worked out by the
   collector.
8. **"Near …" line** (Agreed, John, November 3rd 2026): a gauge not named after a town, city or
   village gets the nearest town or city within 3 miles, else a village within 2 miles, else a suburb or
   hamlet within 2 miles ("Near Eton"); further out, "5 miles west of Wooler". A gauge named after a suburb
   or hamlet gets a line only from a town or village; none repeats a word of the gauge's name. From OS Open
   Names (`npm run places`, `data/gauge-places.json`). Shown before the distance in the nearest gauges
   ("Near Eton · 1 mile away"), and after the river in the detail and area lists ("The Cut · near Bracknell").

## 4. "For the time of year" (Proposed rules; the five words Agreed)

1. **The usual level for a day** is the middle of that day's highest and lowest level (the
   archive has no daily average level; all 2,141 matched river gauges have both).
2. **Today's level** is the average of the last 24 hours' readings.
3. **The comparison:** today's level against the usual levels of every past year's days within
   a week either side of today's date.
4. **The five words** (Agreed): very low (lowest 10%), low (10% to 25%), normal, high (highest
   10% to 25%), very high (highest 10%), written "Normal for late October". "Early", "mid" and
   "late" are days 1 to 10, 11 to 20 and 21 onwards.
5. **At least three years of history** are needed; otherwise the EA's typical range (exceeded
   95% and 5% of the time, all year round): "Below / Within / Above its normal range".
6. **Held gauges** (Agreed, October 30th): only "High" or "Very high" for the time of year is
   said; otherwise "Held steady by a lock or weir". Their time-of-year percentage and "since"
   lines are left out. *Fen drains and rhynes in the drained lowlands are held too (John,
   October 31st); the wording for them ("held steady by pumping"?) to settle in stage 3.*
7. **History incomplete** (John, October 31st): where a gauge's archive record has a gap that
   can't be filled (its readings stop, then start again or not at all), it says "History
   incomplete" and names the gap (for example "no records from August 2003 to now"). **Which
   gaps count** (John, October 31st, as Claude suggested): a gap of a year or more in the last
   five years, or one of three months or more that runs to the end of the record (99 gauges,
   kept as `gaps` in each history file). The exact wording to settle in stage 3.
8. **Cleaning the archive** (stage 3, October 31st; Claude's rules, measured on every gauge's
   archive): before a history is built, three kinds of bad figure are left out
   (`cleanDays` in `scripts/lib/history.ts`). **Stuck stretches:** 30 or more days in a row the
   same to the millimetre (192 gauges had some, often years at exactly 0 m). **Another zero
   point:** at 31 gauges the archive's levels change their zero point (Maidenhead about 21 m
   before 2010, 2.4 m after); stretches not on today's zero point are left out, and earlier
   stretches that match it are kept. A change must jump by at least 0.5 m from one day to the
   next and last (a wet winter, a flood, or a reservoir drawn down over weeks doesn't count).
   **Impossible figures:** more than 20 times the gauge's ordinary range beyond it (real floods
   reach about 12 times, as at Liversedge in Storm Ciara), or a logger's stand-in value (32.767,
   0, -9.999 and the like) more than 4 times out. On the page, a history whose middle level
   doesn't fit what the gauge reads now (the archive and the live feed on different zero
   points, 18 gauges such as Kings Road Bridge) is set aside, and the gauge is judged by its
   typical range; day-file figures outside the plausible levels are left out of the charts and
   "a year ago". **A floor** (fresh look 2.3, November 2nd): a logger reading the same low figure,
   give or take a few millimetres, on many days far below everything else (Greta Bridge read
   about -0.24 m on winter days against a usual 1.1 m) is left out too (`floorDays`).

## 5. Updates (Agreed: hourly)

The collector runs every hour, started by cron-job.org through GitHub's API (as Hindcaster),
with "Run workflow" by hand too. Each run: the latest readings (one EA request), the flood
warnings (one request, plus one per new flood area), and a data commit; Vercel rebuilds the site
from it. Once a day it also writes the day's file (§6). Once a month a separate workflow rebuilds
the gauge list and tops up each gauge's history from the archive.

Free plans checked by web search on October 30th (re-check before launch): GitHub's standard
runners are free in a public repo; cron-job.org allows a job every minute; Vercel's free plan
allows 100 deployments a day and one build at a time (24 hourly builds fit).

## 6. Storing data (Proposed: the repo's size is the real limit)

Every hourly commit stays in git's history for good, so the data must be small and mostly
written once.

1. **`data/latest.json`**, rewritten each hour: each gauge's latest reading, its time, its average
   and change over 24 hours, compact (roughly 35 KB; an estimate, to measure in stage 2).
2. **`data/days/YYYY-MM-DD.json`**, written once, after midnight: each gauge's 24 hourly
   averages and the day's usual level (roughly 300 KB before compression; an estimate). Kept for 400 days, for
   the charts and "a year ago".
3. **`data/gauges.json`**, monthly: the gauge list with its rules (§3).
4. **`data/history/<gauge>.json`**, monthly: each gauge's usual levels for the time of year
   (every fifth day of the year, smoothed), its highest and lowest usual level for each week of
   each past year (for "the highest since"), and its record (roughly 15 KB each, 35 MB in
   all; an estimate).
5. **Backfill at the start:** the past year's daily levels from the archive (one request per
   date), and the last four weeks of hourly readings from the live feed (one request per gauge,
   once, at a gentle pace).

**The data lives in its own repo** (`JohnBaish/riverwatcher-data`, public: free Actions minutes,
no key needed to read it, and the EA data is open; John, October 30th, taking Claude's advice), so
the code repo stays small. Its README gives the EA credit. Its history can be cleared from time to time
without losing anything that matters; the collector asks Vercel to rebuild through a deploy hook
(a secret, kept in GitHub Actions).

## 7. The page (Agreed: option B revised)

From `design/mockups/options.html` ("B revised"). Built from Hindcaster's parts: its top bar,
place strip with Change, date, summary card, cards, footer and dark mode (following the device,
with the switch).

1. **The place strip** ("Near RG4 (Caversham)", Change), the kicker "River levels nearby, with
   historical comparisons" and the date.
2. **Flood warnings**, only when there are any within 10 miles (measured to the middle of each
   warning's flood area; John, October 30th): severity, area, time issued, a
   link to GOV.UK, and "Riverwatcher isn't a flood warning service. For warnings, see GOV.UK's
   Check for flooding or call Floodline on 0345 988 1188."
   If the EA's flood list can't be fetched (John, November 17th 2026), the collector still saves
   the levels and keeps the last flood list with its time; above the warnings, in every view and
   even when none are near, the page says "Flood warnings as at 5.10pm. The Environment Agency's
   list hasn't been available since. Check GOV.UK for the latest." (more than 30 minutes behind
   the levels; the weekday too if an earlier day).
3. **Summary**, river by river (real figures, 4.15pm on October 30th): "Near RG4: the Thames is very high for late October at Sonning
   Lock, and held steady by locks and weirs elsewhere. The Kennet is held steady by a lock or weir
   here, and isn't high for late October. The Loddon at Twyford is high for late October." A
   river whose gauges differ gets a span ("normal to high") when the words are next to each
   other; further apart, each gauge is named: "The Team is very low at Team Valley and very high
   at Gateshead St Omers Haugh, for late October." (John, October 31st, option C).
4. **The nearest gauges, river by river:** the nearest five within 10 miles, grouped under each
   river's name (nearest river first), each river listed upstream to downstream, the nearest gauge
   marked "Nearest"; "The Kennet joins here" between the right gauges, and "Joins the Thames
   between Caversham Lock and Sonning Lock" on the tributary. A lake has its own card. When every
   nearby gauge is held, the nearest free-flowing gauge within 10 miles is added in its own card
   (to try). A gauge with no river name is spoken of as a gauge ("the gauge at …"), under
   "Unnamed watercourse" (fresh look 2.4). Rivers with nothing to say but "held steady" share one
   sentence in the summary (fresh look 3.3). Each row: name, distance in whole miles ("less than 1 mile"), the judgement, latest
   level and time, last 24 hours ("Steady" when the change rounds to less than 2 cm, with the
   figure; fresh look 3.4), a year ago, and a two-week
   line.
5. **The chosen gauge in detail** (the nearest at first; tap or choose another): the judgement,
   "0.26 m at 10.45am. Steady: up 1 cm in the last 24 hours.", A's line at a held gauge ("The level
   here is held by a weir, so it rises in very wet weather but doesn’t fall much in dry weather."),
   the chart, and the comparisons:
   - "Higher than on 61% of late October days since 2000." (Greta Bridge; not at held gauges);
   - "The highest for the time of year since 2025." (Keswick Campsite; only when high or low; not at held gauges);
   - "Any time of year: Its peak on November 18th was its highest at any time of year since
     February 2026." ("Now at its highest …" when the peak is today or yesterday): the last
     fortnight's highest usual level against every day since; only when it hadn't been matched for
     six months or more (John, December 1st 2026; scripts/lib/context.ts);
   - "How often: It has reached this level in only 14 of the last 32 years. In those years, it was
     this high at some point in about four weeks of the year." (Reading): only when that's fewer
     than half the full years, with at least five; at a held gauge only when high (John, December
     1st 2026, the long version);
   - "A year ago: 6.71 m, normal for the time of year." (Reading);
   - "Highest on record: 7.54 m, on January 7th 2024, 69 cm higher than now." (Reading; the distance
     from the latest reading, added December 1st 2026; corrected in stage 1, October 30th:
     the mock-up's 7.44 m on January 8th left out days with no lowest level)
6. **The chart:** two, four, six, 10 or 26 weeks or a year, starting on two weeks and remembered
   on the device (John may review). Hourly averages up to six weeks, daily averages beyond. Shaded
   in the five judgement colours for each day of the period, all at the same strength (John,
   October 31st, option A; at first the outer two were paler, which made "very high" look weaker
   than "high"); at a held gauge
   only the high zones. Its height always covers the gauge's normal range over the whole year, so a
   small wobble looks small. The key: "Level, Very low, Low, Normal, High, Very high for the time of
   year", left-aligned to the chart's own left edge, in line with its first date (Agreed, John,
   October 30th). A tooltip on hover or touch.
7. **About these figures** (§9) and the credits at the foot (§10).
8. **Fresh look, November 2nd 2026** (John agreed every fix): figures more than three hours old
   by the visitor's clock get a warning ("These figures were collected at … and Riverwatcher
   hasn't been able to update them since."); a flood alert, warning and severe warning look
   different (pale card; thick red edge; solid red); printing gives the collection time and the
   credits, without the period buttons or "About these figures"; a page for a place that doesn't
   exist shows just its message.

Judgement colours (Agreed): low water terracotta, high water blue, normal grey, each always with
its word; each arm checked with the dataviz validator in light and dark.

## 8. Choosing a place and the area views (Agreed in outline)

1. **The chooser**, as Hindcaster's: a postcode box (England only, "RG1" or "RG1 8FR", only the
   first half used), a county list, a region list and England. Addresses after "#", never sent to
   the server. The last choice kept on the device.
2. **County, region and England views:** a summary ("Most rivers in Berkshire are normal for late
   October. [Seven] of the [43] gauges with long records are high or very high, and [15] are low or
   very low. [18] are held steady by locks or weirs, so they're only counted when high."), the most
   unusual high and low gauges, Hindcaster-style (held gauges only on the high side), then every
   gauge folded away, highest for the time of year first. For a region or England, the ten highest
   and ten lowest instead of every gauge (Agreed, as Hindcaster), counting only gauges that really
   are high or low: "The two gauges that are high for the time of year" when fewer than ten are,
   and no list when none is (John, November 2nd, option B).
3. **"The most unusual"** (Agreed, John, November 1st, option B): ranked by how long it has been
   since the gauge was last as high (or low) for the time of year: its "since" year, or its whole
   record when it's the highest (lowest) since records began. The percentage only settles ties.
   So a gauge at its lowest since 1967 comes before one at its lowest since 2022, and short records
   don't crowd out long ones (ranking by the percentage alone tied 173 gauges at 0% or 100% and
   settled them alphabetically). Each gauge's line says what it's ranked by: "The lowest for the
   time of year since records began in 1967." Held gauges that are high are ranked by the same
   year, worked out for ranking only and never shown (John: yes).
4. **Wording** (Agreed, John, November 2nd, as drafted in stage 4): the summary and its variants
   (`areaSummary` in `src/lib/area.ts`), the headings ("The most unusual for the time of year",
   Highest, Lowest), "Held by a lock or weir, so it's only counted when high.", the kicker, the
   folded labels, the chooser's England line, flood warnings placed by their nearest gauge. Since November
   5th (John): in a county, the flood alerts are folded away ("Seven flood alerts in force here",
   opened with a tap); in a region, England or a curated combination, the flood warnings are too;
   severe flood warnings and the postcode view's are never folded, and "on the Isle of Wight".

5. **Combined areas** (Agreed and live, John, November 5th 2026): a
   fourth list of choices below "All of England", headed "Combined areas" (renamed from "Curated combinations" by John, November 5th), each a named
   group of council areas shown as an area view. The first, "Berks, N Hants, S Oxon": Bracknell
   Forest, Reading, Slough, West Berkshire, Windsor and Maidenhead, Wokingham, Basingstoke and
   Deane, and South Oxfordshire. The second, "S Hants, Dorset, IoW": Eastleigh, Fareham,
   Gosport, Havant, New Forest, Winchester, Portsmouth, Southampton, Dorset, Bournemouth,
   Christchurch and Poole, and the Isle of Wight. (An "Oxfordshire" combination was dropped: it
   would match the county view exactly.) Needs each gauge's council area (district or unitary) added to
   the gauge list from OS Boundary-Line, with the district names checked there. "About these
   figures" to add: "Combined areas have been created specifically for individual groups of
   users. Email workshop@baish.net if you would like one (subject to capacity)." The idea may be
   reused in Refueller and Hindcaster later.
   Built: the councils are listed in `scripts/lib/combinations.ts`; each gauge's council is in
   the data repo's `gauge-councils.json` (`npm run councils`, from Boundary-Line); the address
   is `#combination/<slug>`; a combination is shown like a county (every gauge folded away),
   with each gauge's county on its line; its full list is "All 144 gauges in this combined area,
   with the highest for the time of year first" (John; and "with the" added in every view's full
   list); every sentence in a combination says "in this combined area", the heading keeps its
   name (John). A council named there that no gauge is in stops the
   build.
   *November 30th 2026 (John):* a third, "Central Southern England" (John's choice of Claude's
   names; generic, though made for one broadcaster): all of Berkshire, Dorset, Hampshire, the
   Isle of Wight, Oxfordshire, West Sussex and Wiltshire (by each gauge's county, as the county
   views); the Guildford, Surrey Heath and Waverley council areas in Surrey; and the Aylesbury,
   Buckingham and Bletchley, and Mid Buckinghamshire parliamentary constituencies (2024
   boundaries). A combination can now list counties, council areas and constituencies; each
   gauge's constituency is in the data repo's `gauge-constituencies.json`
   (`npm run constituencies`, from Boundary-Line). Every combined area also gets "About this
   combined area" just before "About these figures", saying what it's made up of (each text,
   John's approval, is in `combinations.ts`), ending: "A gauge is included if it stands inside
   one of these areas. A flood alert or warning is included if the river gauge nearest to the
   middle of its flood area is in this combined area."
   *Flood warnings grouped by county (John, November 30th 2026):* in combined areas, regions and
   England, each folded bar says which counties ("in Dorset, Oxfordshire and Wiltshire") and opens
   to a second fold per county, with its count; a warning's county is its nearest gauge's. Order:
   each combined area's own (Central Southern England: Dorset, Isle of Wight, Hampshire, West
   Sussex, Surrey, Berkshire, Buckinghamshire, Oxfordshire, Wiltshire); regions and England,
   regions north to south, then west to east. In dark mode the cards under a fold are `#3a2618`.
   Every fold's arrow is a chevron: down to open, up once open (HOUSE-STYLE).
   *Flood area descriptions (John, November 30th 2026):* under each alert's or warning's name,
   the EA's description of its flood area, on its own, with a capital and a full stop; none
   when it only repeats the name. Looked up once per flood area by the collector.
   *Counties only partly in a combined area (John, November 30th 2026):* the bar names whole
   counties first, then "and the parts of Surrey and Buckinghamshire within this combined area";
   each such county's row says "Only Guildford, Surrey Heath and Waverley are in this combined area."

## 9. "About these figures" (Agreed, John, November 2nd 2026)

The text is in `src/components/About.tsx`, which is the reference. Since October 30th: the
sentences on "History incomplete", fen drains and rhynes, and gauges with neither a long record
nor a normal range were added (drafted October 31st, agreed November 2nd), a sentence on gauges left out as probably faulty ("Gauges whose level hasn't moved for weeks, or that keep repeating the same reading, are left out, as they're probably faulty."), and a last paragraph on
the area views, with John's changes: "In a county, a region, or in the England view, the summary
counts only gauges that can be compared with past years. Those on rivers with locks and weirs,
and fen drains, are only counted when they're high. "The most unusual" are the gauges that are
higher or lower for the time of year than they have been for the longest period of time, so a
river at its lowest since 1967 comes before one at its lowest since 2022."

The sentences on how far back records go are John's wording (October 30th), from these figures: from the archive on October
30th, 1,088 of 2,184 river gauges' records start before 2000; the earliest full one is the Severn
at Montford, from 1952; 153 started in 2020 or later.

## 10. Credits and footer (Agreed)

At the foot of the page: "This uses Environment Agency flood and river level data from the
real-time data API (Beta)."; "Contains public sector information licensed under the Open
Government Licence v3.0."; "Contains OS data © Crown Copyright and database rights 2026.";
"Contains Royal Mail data © Royal Mail copyright and database right 2026."; "Contains National
Statistics data © Crown copyright and database right 2026." One OS line covers both Open Names
and Open Rivers (John, October 30th).

The footer as Hindcaster's: "Riverwatcher is a free-to-use personal project by John Baish. More
free tools at www.baish.net. Contact: workshop@baish.net. We don't record anything you do here,
apart from anonymous visit statistics (no cookies, no personal data) showing us how the site is
used. Your device, rather than the website, stores your last choices (location, chart period and
light or dark mode), so the page opens the same way next time."

## 11. Hosting (Agreed)

A public GitHub repo (`JohnBaish/riverwatcher`); Vercel's free plan; `riverwatcher.baish.net`;
Vercel Web Analytics; cron-job.org. Nothing a visitor types or chooses leaves their browser. The
cron-job.org access key has an expiry date to note in `PLAN.md`.

## 12. Later (not in the first version)

1. **River flow for lock reaches** (John, October 30th: worth collecting if it helps there). How
   it would work (Claude's advice, question 4): a held gauge is paired with the nearest flow gauge
   on the same river, with no tributary joining in between (from OS Open Rivers). Its row keeps
   "Held steady by a lock or weir", and adds the river's flow for the time of year, worked out the
   same way as levels: "Flow at Reading: normal for late October (Wednesday)". The summary uses it:
   "The Thames's flow at Reading is normal for late October; its locks hold the level steady."
   Agreed as stage 6, after launch, with a mock-up first (John, October 30th). Coverage (October 30th): 239 of 535 held gauges have a flow gauge on the same river within 15
   km; on the Thames, 52 of 56 (eight flow gauges, Farmoor to Walton). Most flow comes only from
   the archive's daily figures, usually two days behind (about 80 gauges send flow live), so the
   day it's for is always named.
2. **Downstream gauges** at locks, once Riverwatcher has its own history for them.
3. **Tidal stations** for coastal postcodes; **groundwater**.
4. **Full postcodes** rather than districts.
5. **Wales and Scotland** (Natural Resources Wales and SEPA, as explored for Hindcaster). What is known so far, Northern Ireland included: `design/uk-nations-2026-11-05.md`.

## 13. Questions for John (all answered October 30th)

1. **Where the data lives:** its own repo (John: "happy to take your advice"). §6.
2. **The list of managed reaches:** Claude drafts it; John doesn't need to see it. §3.4.
3. **Flood warnings within 10 miles:** to the middle of each flood area first. §7.2.
4. **Flow for lock reaches:** as advised in §12.1, the first stage after launch (stage 6), with a
   mock-up first (John agreed, October 30th).
5. **Region and England views:** the ten highest and ten lowest. §8.2.
6. **The key's alignment:** aligned to the chart's own left edge ("great", John, October 30th).
7. **Credits:** one OS line. §10.
8. **"About these figures":** John's changes made (§9); the new sentence on how far back records
   go is for him to check.
