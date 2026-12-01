// More historical context for a gauge's details (John, December 1st 2026; mock-up and findings in
// design/context-sentences/): "Any time of year" (its recent peak's place in its whole record) and
// "How often" (in how many years it reaches today's level). Both compare each day's usual level
// (the middle of its highest and lowest, as the history's), never a reading with a daily level, so
// they give dates and counts rather than heights. Worked out at build time; the page words them.
import type { History } from './history.ts'

/** Days making up "recent" (the peak looked at), and the fewest of them needed. */
export const PEAK_DAYS = 14
const PEAK_MIN_DAYS = 10
/** A peak is only worth mentioning when the last time it was matched is this many months back. */
export const PEAK_MIN_MONTHS = 6
const monthsBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / (30.44 * 864e5)
/** The Thursday of week `w` (0 to 51) of a year: the history's weeks count from January 1st. */
export const weekDate = (year: number, w: number) => new Date(Date.UTC(year, 0, 1 + w * 7 + 3)).toISOString().slice(0, 10)

export type AnyTime = { peak: string; ongoing: boolean; since: string | null }

/** The highest usual level of the last fortnight and the last time it was matched or beaten:
 *  first in the daily levels after the history ends, then week by week back through the history.
 *  `since` null means never ("since records began"; only with a history). Null when there's too
 *  little to go on, or when it was matched less than six months before. `daily` is [date, mm]
 *  in date order, the newest last (today's figure so far may be the last). */
export function anyTime(daily: [string, number][], h: History | null): AnyTime | null {
  const recent = daily.slice(-PEAK_DAYS)
  if (recent.length < PEAK_MIN_DAYS) return null
  const peak = recent.reduce((a, b) => (b[1] > a[1] ? b : a))
  let since: string | null = null
  for (const [d, u] of [...daily].reverse()) if (d < recent[0][0] && (!h || d > h.lastDay) && u >= peak[1]) { since = d; break }
  if (!since && h) {
    search: for (let i = h.weeks.length - 1; i >= 0; i--) for (let w = 51; w >= 0; w--) {
      const x = h.weeks[i].high[w]
      if (x !== null && x >= peak[1]) { since = weekDate(h.weeks[i].year, w); break search }
    }
  }
  if (since === null ? !h : monthsBetween(since, peak[0]) < PEAK_MIN_MONTHS) return null
  return { peak: peak[0], ongoing: peak[0] >= daily[daily.length - 2][0], since }
}

export type HowOften = { reached: number; years: number; weeks: number }

/** In how many of the full years on record (40 weeks or more with figures) the level reached `mm`
 *  at some point, and in about how many weeks of those years. Only when that's fewer than half
 *  the years, and there are at least five. */
export function howOften(h: History | null, mm: number): HowOften | null {
  if (!h) return null
  const full = h.weeks.map((y) => y.high.filter((x): x is number => x !== null)).filter((y) => y.length >= 40)
  const yrs = full.filter((y) => Math.max(...y) >= mm)
  if (full.length < 5 || yrs.length * 2 >= full.length) return null
  const weeks = yrs.length ? Math.max(1, Math.round(yrs.reduce((s, y) => s + y.filter((x) => x >= mm).length, 0) / yrs.length)) : 0
  return { reached: yrs.length, years: full.length, weeks }
}
