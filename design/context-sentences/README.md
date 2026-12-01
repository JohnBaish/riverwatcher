# More historical context in words: ideas (December 1st 2026)

John asked for further sentences giving a gauge's current level historical context, beyond "for the
time of year" and the record, for example "highest at any time of year since". Nothing built.

**What the data allows:** each history file holds, for every year since the record began, the
highest and lowest usual level in each week (`weeks`), plus the record; the day files hold the last
400 days, with hourly figures. So sentences can compare with any time of year, week by week before
the history's last day and day by day after it.

**Tried on December 1st 2026's data** (`ctx.mjs`, `peak.mjs`, run with the data folder and gauge names):
- "Highest at any time of year since …" on today's level is trivial while a river is falling ("since
  Sunday"). Using the last fortnight's peak works: Alverstone's peak (2.95 m, November 19th) was the
  highest at any time of year since December 2023; Warfield's since February 2026; Bampton's since
  March 2026.
- How often a level is reached: Reading's 6.85 m was reached in 13 of the last 32 years, and in about
  1.5 weeks of a typical year; Alverstone's 2.67 m in 10 of 11 years (so not worth saying).
- The last 12 months' highest, and the distance below the record, come straight from the files.
- Caution: Reading's day file for November 24th has 4.97 m, two metres below its neighbours, which
  would make "the lowest since records began". Sentences about extremes need a check against single
  odd days.

## Mock-up (December 1st 2026, the 4.10am update)

John asked to see 1 (any time of year), 2 (how often), 3 (last 12 months and distance below the
record) and how fast it's rising, all where there's something to say. `rows.mjs` works out the rows
for every gauge; `mock.cjs` puts them into the built page (`vite preview` on port 4630) for
Loddiswell (TQ7), Reading (RG4), Alverstone (Central Southern England) and Caton (LA2), at 1200px and
390px with touch, light and dark (`previews/`). No errors, no sideways scrolling.

Found while making it:
- The history and day files hold each day's middle level; the headline and two-week chart show
  readings. A figure from one beside the other contradicts it (a "peak of 1.16 m" under a chart
  peaking near 1.6 m), so the rows give no figures from the daily levels: "Its peak on November
  23rd was its highest at any time of year since January 2025." The distance below the record is
  worked out from the reading shown.
- Hourly figures only go back to October 3rd 2026 (the older days came from the archive as daily
  figures), so "Rising" says "since October 3rd, as far back as Riverwatcher's hourly figures go"
  until a year has built up.
- "Rising" doesn't repeat the headline's "Up 131 cm in the last 24 hours".
- Reading's two-week chart (live) shows the odd 4.97 m reading on November 24th as a deep spike.
On today's figures: 886 gauges get "Any time of year", 30 "How often", 1,103 "Last 12 months" (only
where "Any time of year" says nothing), 140 "Rising".

**Then (same day):** John: "Rising" doesn't work in that form; call it "Daily rise". The row now
carries its own figure: "131 cm, the biggest since October 3rd, as far back as Riverwatcher's hourly
figures go." (Loddiswell) and "158 cm, the biggest since October 25th." (Caton).

**Decided (December 1st 2026, John):**
- "Daily rise": just the figure, no "biggest since"; comparisons much later (if built, from the
  archive's 15-minute readings). Claude pointed out the figure is already on the site ("Up 131 cm in
  the last 24 hours" and the table's "Last 24 hours" column), so a row would repeat it; open.
- "Last 12 months": option C, built in due course: store each day's highest reading (new days in
  the collector, the past year filled once from the archive's daily highest), so the row can say
  "Highest 2.67 m, on March 25th, 21 cm higher than now." Parked until then; the other rows can
  launch first.
