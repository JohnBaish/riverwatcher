// The page's figures (stage 3), made from the data repo at build time by
// scripts/lib/pageData.ts and served as parts by the plugin in vite.config.ts. Levels are in
// whole millimetres above each gauge's own zero, as in the data files.

import type { Flood } from '../../scripts/lib/collect.ts'
import type { HeldReason } from '../../scripts/lib/gauges.ts'
import type { Word } from '../../scripts/lib/history.ts'

/** Built into the page: when the figures were made, and the flood warnings in force. */
export type PageMeta = {
  /** When the collector made latest.json (ISO, UTC). */
  made: string
  /** The UK date the figures are for (YYYY-MM-DD). */
  date: string
  floods: Flood[]
  /** When the flood list was fetched: the same as `made`, or earlier when the EA's list
   *  couldn't be fetched since (John, November 17th 2026). */
  floodsAt: string
  /** The chooser's lists (stage 4): every county with a gauge, alphabetical, and the nine
   *  regions north to south. `os` is the name in gauges.json; `name` the one shown. */
  counties: AreaChoice[]
  regions: AreaChoice[]
  /** The combined areas (SPEC §8.5): each a named group of counties, council areas and
   *  constituencies, with the gauges in it worked out at build time
   *  (scripts/lib/combinations.ts), and its "About this combined area" text. */
  combinations: Combination[]
}

export type Combination = {
  name: string; slug: string; about: string; floodOrder: string[]; refs: string[]
  /** Counties only partly in it, with the line under their row ("Only … are in this combined area."). */
  parts: Record<string, string>
}

export type AreaChoice = { name: string; slug: string; os: string }

/** How a gauge's level compares (SPEC §4), worked out at build time with history.ts's
 *  `judge` from the average of the last 24 hours. */
export type PageJudgement =
  | { basis: 'history'; word: Word; percent: number }
  | { basis: 'held'; word: 'high' | 'very high' | null; percent?: number }
  | { basis: 'typical'; word: 'below' | 'within' | 'above' }
  | { basis: 'none' }

export type PageGauge = {
  ref: string
  name: string
  river: string | null
  lat: number
  long: number
  held: HeldReason | null
  lake: boolean
  toSeaKm: number | null
  joins: { river: string; toSeaKm: number } | null
  county: string | null
  region: string | null
  /** The "Near …" place, when the gauge isn't named after a town or village (John, November
   *  3rd 2026; scripts/lib/places.ts): `far` gives "5 miles west of …" instead. */
  place: { name: string; far: { miles: number; dir: string } | null } | null
  /** Flat or stuck, with no history or range: left out (SPEC §3.7). */
  quiet: boolean
  /** The latest reading: level, and minutes between it and `made`; null if none. */
  now: { v: number; age: number; mean: number | null; ch: number | null } | null
  j: PageJudgement
  /** The first year of the record, when it has history. */
  fromYear: number | null
  /** "The highest (lowest) for the time of year since [year]", only when high or low and
   *  not held: the year, or 0 for "since records began". */
  since: { way: 'highest' | 'lowest'; year: number } | null
  /** The same year for a held gauge that's high, worked out only so the area views can rank
   *  it (John, November 1st: never shown at a held gauge). Null otherwise. */
  heldSince: number | null
  /** The usual level on the same date a year ago, and its word (null where not said). */
  yearAgo: { v: number; word: Word | null } | null
  record: { v: number; date: string } | null
  /** "Any time of year" (John, December 1st 2026; scripts/lib/context.ts): the date of the last
   *  fortnight's highest usual level, whether that's today or yesterday, and the last time it was
   *  matched (a date, or null for "since records began"). Null when not worth saying. */
  anyTime: { peak: string; ongoing: boolean; since: string | null } | null
  /** "How often": in how many of the full years on record it reached today's level, and in
   *  about how many weeks of those years. Null unless that's fewer than half the years. */
  often: { reached: number; years: number; weeks: number } | null
  /** "Last 12 months": the highest reading of the last 365 days (mm) and its date. Null unless
   *  at least 330 of those days have a highest reading (scripts/lib/context.ts). */
  yearHigh: { v: number; date: string } | null
  gaps: { from: string; to: string | null }[]
  typical: [number, number] | null
  /** The chart's height covers at least this: the lowest 10% and highest 90% levels at any
   *  time of year, or the typical range. */
  span: [number, number] | null
}

/** Hourly averages (mm) from `start` (UTC hour, "2026-10-17T00"), one an hour, delta-coded:
 *  each figure is the change from the previous one present (the first is the level). The
 *  same for every visitor. Bands: for each gauge with history, the table's 10%, 25%, 75% and
 *  90% levels at table steps `bandFrom`, `bandFrom + 5` … (day of the year). */
export type PageHours = { start: string; hours: number; g: Record<string, (number | null)[]>; bandFrom: number; bands: Record<string, ([number, number, number, number] | null)[]> }

/** Daily levels for the last year, delta-coded as `PageHours`, from `start` (a UTC date),
 *  and every gauge's whole band table (every fifth day of the year). */
export type PageDaily = { start: string; days: number; g: Record<string, (number | null)[]>; bands: Record<string, ([number, number, number, number] | null)[]> }
