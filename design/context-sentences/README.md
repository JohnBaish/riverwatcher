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
