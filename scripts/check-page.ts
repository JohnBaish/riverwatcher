// `npm run check`, second part: the postcode view's rules and every sentence it makes
// (src/lib/view.ts, series.ts, format.ts; HOUSE-STYLE §11). Made-up gauges for the edges; if
// the data repo is beside this one, real postcodes too (RG4, CA12, TA8, TR21).

import { existsSync, readFileSync } from 'node:fs'
import { clock, dateYear, floodAbout, metres, milesText, monthYear, placeLine } from '../src/lib/format.ts'
import { gaugePlace, indexPlaces, MILE } from './lib/places.ts'
import type { Place } from './lib/openNames.ts'
import type { PageGauge } from '../src/lib/pageTypes.ts'
import { bandAt, topLineShown, undelta } from '../src/lib/series.ts'
import {
  changeText, chip, comparisons, figureLine, heldNote, joinsBetween, nearestGauges, readingTime, riverGroups, riverSentence, shortChange, summary, theRiver,
  type Ctx, type Item,
} from '../src/lib/view.ts'
import { areaFloods, areaGauges, countyOrder, floodCounties, foldWhere, areaSummary, byRank, ends, inProse, listLabel, rankLine, rankOf, stretchLine, yearsUnusual, floodGauge } from '../src/lib/area.ts'
import { hashOf, parseHash } from '../src/lib/route.ts'
import { COMBINATIONS, combinationRefs, partCounties } from './lib/combinations.ts'
import { councilName } from './lib/councils.ts'
import { floodsOldText, staleText, updatedText } from '../src/lib/freshness.ts'
import { cleanDay, deltas, historyFits, liveBand, ukDate, yearBefore } from './lib/pageData.ts'
import type { History } from './lib/history.ts'
import { andList } from '../src/lib/words.ts'
import { anyTime, howOften, repeatsSince, weekDate, plausibleHigh, yearHigh } from './lib/context.ts'

let passed = 0
const failures: string[] = []
const eq = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++
  else failures.push(`${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`)
}

// ---- wording ----
eq('9.30am', clock(new Date('2026-10-31T09:30:00Z')), '9.30am')
eq('3pm in summer time', clock(new Date('2026-07-01T14:00:00Z')), '3pm')
eq('midday', clock(new Date('2026-10-31T12:00:00Z')), 'midday')
eq('midnight', clock(new Date('2026-10-31T00:00:00Z')), 'midnight')
eq('a date', dateYear('2024-01-07'), 'January 7th 2024')
eq('11th, 12th, 13th', ['2024-01-11', '2024-01-12', '2024-01-13', '2024-01-22'].map(dateYear), ['January 11th 2024', 'January 12th 2024', 'January 13th 2024', 'January 22nd 2024'])
eq('month and year', monthYear('2003-08-04'), 'August 2003')
eq('metres', metres(254), '0.25 m')
eq('negative metres', metres(-43), '-0.04 m')
eq('less than 1 mile', milesText(0.4), 'less than 1 mile')
eq('1 mile', milesText(1.2), '1 mile')
eq('4 miles', milesText(3.8), '4 miles')
eq('the Thames', theRiver('River Thames'), 'the Thames')
eq('Bourne Brook as it is', theRiver('Bourne Brook'), 'Bourne Brook')
eq('UK date after midnight in summer', ukDate('2026-07-01T23:30:00Z'), '2026-07-02')
eq('a year before', yearBefore('2026-10-31'), '2025-10-31')
eq('a year before February 29th', yearBefore('2028-02-29'), '2027-02-28')

// ---- movement ----
eq('steady, up 1 cm', changeText(10), 'Steady: up 1 cm')
eq('steady, no change', changeText(4), 'Steady: no change')
eq('19 mm rounds to 2 cm, so not steady (fresh look 3.4)', changeText(-19), 'Down 2 cm')
eq('14 mm is steady', changeText(-14), 'Steady: down 1 cm')
eq('15 mm rounds the same up and down', [changeText(15), changeText(-15)], ['Up 2 cm', 'Down 2 cm'])
eq('2 cm is not steady', changeText(20), 'Up 2 cm')
eq('down 13 cm', changeText(-130), 'Down 13 cm')
eq('unknown', changeText(null), null)
eq('the table: Steady', shortChange(-14), 'Steady')
eq('the table: Up 3 cm', shortChange(30), 'Up 3 cm')

// ---- the charts' figures ----
eq('delta-coding round trip', undelta(deltas([500, 510, null, 505, 505])), [500, 510, null, 505, 505])
const bands: [number, number, number, number][] = [[0, 10, 20, 30], [100, 110, 120, 130]]
eq('a band read between steps', bandAt(bands, 0, 2, false), [40, 50, 60, 70])
eq('a band on a step', bandAt(bands, 0, 5, false), [100, 110, 120, 130])
eq('the whole table wraps round the year', bandAt(bands, 0, 365 + 5, true), [100, 110, 120, 130])

// ---- a history in a different zero point from the live gauge ----
eq('the live band: recent levels widened', liveBand([300, 500]), [-500, 1300])
eq('a steady gauge still gets room', liveBand([68900, 68950]), [68100, 69750])
const hist = (mid: number) => ({ table: [Array.from({ length: 41 }, (_, i) => mid - 200 + i * 10)] }) as unknown as History
eq('a history that fits', historyFits(hist(400), liveBand([300, 500])), true)
eq("Kings Road Bridge: the archive at 0.1 m, the gauge at 68.9 m", historyFits(hist(110), liveBand([68900, 68950])), false)

// ---- how fresh the figures are (fresh look 5.2) ----
eq('updated today: the time', updatedText('2026-11-02T15:54:00Z', new Date('2026-11-02T17:00:00Z')), '3.54pm')
eq('updated yesterday: the weekday', updatedText('2026-11-01T15:54:00Z', new Date('2026-11-02T09:00:00Z')), 'Sunday 3.54pm')
eq('updated long ago: the date', updatedText('2026-10-20T15:54:00Z', new Date('2026-11-02T09:00:00Z')), 'October 20th, 4.54pm')
eq('flood list as new as the levels: no line', floodsOldText('2026-11-17T17:10:00Z', '2026-11-17T17:11:00Z'), null)
eq('flood list older than the levels: the line', floodsOldText('2026-11-17T17:10:00Z', '2026-11-17T19:10:00Z'), 'Flood warnings as at 5.10pm. The Environment Agency’s list hasn’t been available since.')
eq('flood list from an earlier day: with the weekday', floodsOldText('2026-11-16T17:10:00Z', '2026-11-17T09:10:00Z'), 'Flood warnings as at Monday 5.10pm. The Environment Agency’s list hasn’t been available since.')
eq('fresh: no warning', staleText('2026-11-02T15:54:00Z', new Date('2026-11-02T18:54:00Z')), null)
eq('stale after three hours', staleText('2026-11-02T15:54:00Z', new Date('2026-11-02T18:55:00Z')), "These figures were collected at 3.54pm on Monday November 2nd, and Riverwatcher hasn't been able to update them since. Please check again later.")

// ---- sentences, on made-up gauges ----
const c: Ctx = { made: '2026-10-31T10:04:00Z', date: '2026-10-31' }
const base: PageGauge = {
  ref: 'X', name: 'Weston', river: 'River Test', lat: 51, long: -1, held: null, lake: false, toSeaKm: 50, joins: null, county: null, region: null, place: null, quiet: false,
  now: { v: 1210, age: 20, mean: 1200, ch: -50 }, j: { basis: 'history', word: 'normal', percent: 55.2 }, fromYear: 2002,
  since: null, heldSince: null, yearAgo: { v: 840, word: 'normal' }, record: { v: 5350, date: '2015-12-05' }, anyTime: null, often: null, yearHigh: null, gaps: [], typical: null, span: [800, 2000],
}
const g = (o: Partial<PageGauge>): PageGauge => ({ ...base, ...o })
eq('chip: normal', chip(base, c), { text: 'Normal for late October', kind: 'normal' })
eq('chip: very high', chip(g({ j: { basis: 'history', word: 'very high', percent: 95 } }), c), { text: 'Very high for late October', kind: 'very-high' })
eq('chip: held', chip(g({ held: 'name', j: { basis: 'held', word: null } }), c), { text: 'Held steady by a lock or weir', kind: 'held' })
eq('chip: held but high', chip(g({ held: 'thames', j: { basis: 'held', word: 'high' } }), c), { text: 'High for late October', kind: 'high' })
eq('chip: a drain', chip(g({ held: 'drain', j: { basis: 'held', word: null } }), c), { text: 'Held steady by pumping', kind: 'held' })
eq('chip: the typical range', chip(g({ j: { basis: 'typical', word: 'above' } }), c), { text: 'Above its normal range', kind: 'range' })
eq('chip: no record (a plain line)', chip(g({ j: { basis: 'none' } }), c), { text: 'No long record to compare.', kind: 'plain' })
eq('chip: silent since yesterday', chip(g({ now: { v: 1210, age: 60 * 20, mean: null, ch: null } }), c), { text: 'No reading since Friday 2.04pm', kind: 'plain' })
eq('reading time today', readingTime(c.made, 20, c.date), '9.44am')
eq('figure line', figureLine(base, c), '1.21 m at 9.44am. Down 5 cm in the last 24 hours.')
eq('figure line, steady', figureLine(g({ now: { v: 6730, age: 20, mean: 6739, ch: 2 } }), c), '6.73 m at 9.44am. Steady: no change in the last 24 hours.')
eq('figure line, no change known', figureLine(g({ now: { v: 6730, age: 20, mean: null, ch: null } }), c), '6.73 m at 9.44am.')
eq('figure line, silent', figureLine(g({ now: { v: 6730, age: 400, mean: null, ch: null } }), c), 'No reading since 3.24am. The last was 6.73 m.')
eq('held note at a lock', heldNote(g({ held: 'navigation' })), 'The level here is held by a weir, so it rises in very wet weather but doesn’t fall much in dry weather.')
eq('held note at a drain', heldNote(g({ held: 'drain' })), 'The level in this drain is usually set by pumping, so it rises in very wet weather but doesn’t fall much in dry weather.')
eq('no held note', heldNote(base), null)

eq('comparisons, normal with a gap', comparisons(g({ gaps: [{ from: '2023-05-01', to: '2024-05-06' }] }), c), [
  ['This time of year', 'Higher than on 55% of late October days since 2002.'],
  ['A year ago', '0.84 m, normal for the time of year.'],
  ['Highest on record', '5.35 m, on December 5th 2015, 4.14 m higher than now.'],
  ['History incomplete', 'No records from May 2023 to May 2024.'],
])
eq('comparisons, low, the lowest since', comparisons(g({ j: { basis: 'history', word: 'very low', percent: 4.4 }, since: { way: 'lowest', year: 2022 }, yearAgo: null, gaps: [{ from: '2025-08-01', to: null }] }), c), [
  ['This time of year', 'Lower than on 96% of late October days since 2002.'],
  ['Since', 'The lowest for the time of year since 2022.'],
  ['Highest on record', '5.35 m, on December 5th 2015, 4.14 m higher than now.'],
  ['History incomplete', 'No records from August 2025 to now.'],
])
eq('comparisons, since records began', comparisons(g({ j: { basis: 'history', word: 'very high', percent: 99.8 }, since: { way: 'highest', year: 0 }, yearAgo: null, record: null }), c), [
  ['This time of year', 'Higher than on any late October day since 2002.'],
  ['Since', 'The highest for the time of year since records began in 2002.'],
])
eq('comparisons, held: no percentage or "since"', comparisons(g({ held: 'thames', j: { basis: 'held', word: null }, yearAgo: { v: 6720, word: null } }), c), [
  ['A year ago', '6.72 m.'],
  ['Highest on record', '5.35 m, on December 5th 2015, 4.14 m higher than now.'],
])
eq('comparisons, the typical range', comparisons(g({ j: { basis: 'typical', word: 'within' }, typical: [132, 3100], fromYear: null, yearAgo: null, record: null }), c), [
  ['Normal range', "The Environment Agency gives 0.13 m to 3.10 m as this gauge's normal range, all year round. It has no long record to compare with past years."],
])
eq('comparisons, no record', comparisons(g({ j: { basis: 'none' }, fromYear: null, yearAgo: null, record: null }), c), [
  ['No long record', "This gauge has no long record, and the Environment Agency gives no normal range for it, so its level can't be compared with past years."],
])

// ---- more historical context (John, December 1st 2026) ----
const row = (o: Partial<PageGauge>, k: string) => comparisons(g(o), c).find(([x]) => x === k)?.[1] ?? null
eq('any time of year: a past peak', row({ anyTime: { peak: '2026-10-23', ongoing: false, since: '2025-01-09' } }, 'Any time of year'), 'Its peak on October 23rd was its highest at any time of year since January 2025.')
eq('any time of year: now, since records began', row({ anyTime: { peak: '2026-10-31', ongoing: true, since: null } }, 'Any time of year'), 'Now at its highest at any time of year since records began in 2002.')
eq('any time of year: not when silent', row({ anyTime: { peak: '2026-10-23', ongoing: false, since: '2025-01-09' }, now: { v: 1210, age: 600, mean: 1200, ch: null } }, 'Any time of year'), null)
eq('how often: several years', row({ often: { reached: 14, years: 32, weeks: 4 } }, 'How often'), 'It has reached this level in only 14 of the last 32 years. In those years, it was this high at some point in about four weeks of the year.')
eq('how often: one year, one week', row({ often: { reached: 1, years: 9, weeks: 1 } }, 'How often'), 'It has reached this level in only one of the last nine years. In that year, it was this high at some point in about one week of the year.')
eq('last 12 months: this year', row({ yearHigh: { v: 1420, date: '2026-03-25' } }, 'Last 12 months'), 'Highest 1.42 m, on March 25th, 21\u00a0cm higher than now.')
eq('last 12 months: last year, metres', row({ yearHigh: { v: 2650, date: '2025-12-04' } }, 'Last 12 months'), 'Highest 2.65 m, on December 4th 2025, 1.44 m higher than now.')
eq('last 12 months: now', row({ yearHigh: { v: 1214, date: '2026-10-30' } }, 'Last 12 months'), 'Now at its highest in the last 12 months.')
eq('last 12 months: not when silent', row({ yearHigh: { v: 1420, date: '2026-03-25' }, now: { v: 1210, age: 600, mean: 1200, ch: null } }, 'Last 12 months'), null)
eq('last 12 months: before the record row', comparisons(g({ yearHigh: { v: 1420, date: '2026-03-25' } }), c).map(([k]) => k).slice(-2), ['Last 12 months', 'Highest on record'])
{
  const days: [string, number | null][] = []
  for (let k = 365; k >= 1; k--) days.push([new Date(Date.parse('2026-12-02') - k * 864e5).toISOString().slice(0, 10), k === 200 ? 900 : 500])
  eq('year high: the top day', yearHigh(days, '2026-12-02'), { v: 900, date: days[165][0] })
  eq('year high: too few days', yearHigh(days.map(([d, v], i) => [d, i < 40 ? null : v] as [string, number | null]), '2026-12-02'), null)
  eq('plausible high: a real peak', plausibleHigh(1950, Array.from({ length: 24 }, (_, i) => 1000 + i * 35)), 1950)
  eq('plausible high: a single faulty reading (Mitford Dam)', plausibleHigh(19022, Array.from({ length: 24 }, () => 9600)), null)
  eq('plausible high: no hours to check', plausibleHigh(1972, undefined), 1972)
  eq('year high: older days ignored', yearHigh([['2025-06-01', 5000], ...days], '2026-12-02')?.v, 900)
}
eq('how often: never', row({ often: { reached: 0, years: 12, weeks: 0 } }, 'How often'), 'It hasn’t reached this level in any of the last 12 full years.')
eq('record: centimetres below', row({ now: { v: 6850, age: 20, mean: 6800, ch: 0 }, record: { v: 7540, date: '2024-01-07' } }, 'Highest on record'), '7.54 m, on January 7th 2024, 69\u00a0cm higher than now.')
eq('record: at or above it, no distance', row({ now: { v: 7545, age: 20, mean: 7500, ch: 0 }, record: { v: 7540, date: '2024-01-07' } }, 'Highest on record'), '7.54 m, on January 7th 2024.')
eq('record: silent, no distance', row({ now: { v: 6850, age: 600, mean: 6800, ch: 0 }, record: { v: 7540, date: '2024-01-07' } }, 'Highest on record'), '7.54 m, on January 7th 2024.')
eq('the new rows sit after "Since"', comparisons(g({ since: { way: 'highest', year: 2014 }, j: { basis: 'history', word: 'very high', percent: 97 }, anyTime: { peak: '2026-10-23', ongoing: false, since: '2025-01-09' }, often: { reached: 3, years: 20, weeks: 2 } }), c).map(([k]) => k),
  ['This time of year', 'Since', 'Any time of year', 'How often', 'A year ago', 'Highest on record'])
{
  const weeks = (year: number, top: number) => ({ year, high: Array.from({ length: 52 }, (_, w) => (w === 5 ? top : 500)), low: Array<number | null>(52).fill(400) })
  const hist = { fromYear: 2010, lastDay: '2026-08-31', weeks: [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019].map((y) => weeks(y, y === 2015 ? 2000 : 900)) } as unknown as History
  const days = (vals: number[]): [string, number][] => vals.map((v, i) => [new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10), v])
  eq('anyTime: a peak matched only in the history', anyTime(days([...Array(20).fill(500), ...Array(13).fill(600), 1500]), hist), { peak: '2026-11-03', ongoing: true, since: weekDate(2015, 5) })
  eq('anyTime: never matched, since records began', anyTime(days([...Array(20).fill(500), 2500, ...Array(13).fill(600)]), hist), { peak: '2026-10-21', ongoing: false, since: null })
  eq('anyTime: matched less than six months before, nothing', anyTime(days([700, ...Array(30).fill(500), 650]), hist), null)
  eq('anyTime: too few days', anyTime(days([500, 900]), hist), null)
  eq('anyTime: no history and never matched, nothing', anyTime(days([...Array(20).fill(500), 2500, ...Array(13).fill(600)]), null), null)
  eq('anyTime: a peak today is compared at the 24-hour level', anyTime(days([...Array(20).fill(500), ...Array(13).fill(600), 2500]), hist, 1500), { peak: '2026-11-03', ongoing: true, since: weekDate(2015, 5) })
  eq('anyTime: a past peak keeps its own level', anyTime(days([...Array(20).fill(500), 2500, ...Array(13).fill(600)]), hist, 1500), { peak: '2026-10-21', ongoing: false, since: null })
  eq('repeatsSince: the same year', repeatsSince({ peak: '2026-12-01', ongoing: true, since: '2017-11-23' }, { year: 2017 }), true)
  eq('repeatsSince: a different year', repeatsSince({ peak: '2026-12-01', ongoing: true, since: '2009-11-19' }, { year: 2017 }), false)
  eq('repeatsSince: both since records began', repeatsSince({ peak: '2026-12-01', ongoing: true, since: null }, { year: 0 }), true)
  eq('repeatsSince: a past peak is kept', repeatsSince({ peak: '2026-11-18', ongoing: false, since: '2017-11-23' }, { year: 2017 }), false)
  eq('repeatsSince: no "Since"', repeatsSince({ peak: '2026-12-01', ongoing: true, since: '2017-11-23' }, null), false)
  eq('howOften: reached in one year of ten, in one week', howOften(hist, 1500), { reached: 1, years: 10, weeks: 1 })
  eq('howOften: reached most years, nothing', howOften(hist, 800), null)
  eq('howOften: no history', howOften(null, 1500), null)
}

// ---- the nearest five and the groups ----
const at: [number, number] = [51, -1]
const place = (ref: string, name: string, river: string | null, miles: number, o: Partial<PageGauge> = {}) => g({ ref, name, river, lat: 51 + miles / 69.05, long: -1, ...o })
const many = [
  place('a', 'A Lock', 'River Thames', 1, { held: 'thames', j: { basis: 'held', word: null }, toSeaKm: 200 }),
  place('b', 'B Lock', 'River Thames', 2, { held: 'thames', j: { basis: 'held', word: 'very high' }, toSeaKm: 190 }),
  place('c', 'C Lock', 'River Kennet', 3, { held: 'navigation', j: { basis: 'held', word: null }, toSeaKm: 197, joins: { river: 'River Thames', toSeaKm: 195 } }),
  place('d', 'D', 'River Loddon', 6, { joins: { river: 'River Thames', toSeaKm: 185 }, toSeaKm: 190 }),
  place('e', 'E', 'Some Brook', 4, { j: { basis: 'none' } }),
  place('f', 'F', 'Flat Brook', 0.5, { j: { basis: 'none' }, quiet: true }),
  place('g', 'G', 'Far River', 12),
]
const near = nearestGauges(many, at)
eq('the nearest: judged first, quiet and far left out', near.map((i) => i.g.ref), ['a', 'b', 'c', 'e', 'd'])
eq('no free-flowing gauge added when one is in', near.some((i) => i.extra), false)
const allHeld = nearestGauges([...many.slice(0, 3), place('d', 'D', 'River Loddon', 9, { joins: { river: 'River Thames', toSeaKm: 185 }, toSeaKm: 190 }), ...many.slice(0, 3).map((x, k) => ({ ...x, ref: `h${k}`, lat: x.lat + 0.01 }))], at)
eq('every one held: the nearest free-flowing added', allHeld.filter((i) => i.extra).map((i) => i.g.ref), ['d'])
const groups = riverGroups(near)
eq('groups, nearest river first', groups.map((gr) => gr.name), ['River Thames', 'River Kennet', 'Some Brook', 'River Loddon'])
eq('upstream to downstream', groups[0].items.map((i) => i.g.ref), ['a', 'b'])
eq('where the Kennet joins', groups[1].joins, 'Joins the Thames between A Lock and B Lock.')
eq('the Loddon joins below', groups[3].joins, 'Joins the Thames below B Lock.')
eq('"The Kennet joins here"', joinsBetween(groups[0], groups[0].items[0], groups[0].items[1]), ['The Kennet joins here'])
eq('the Thames sentence', riverSentence(groups[0], c), 'The Thames is very high for late October at B Lock, and held steady by a lock or weir elsewhere.')
eq('the Kennet sentence', riverSentence(groups[1], c), "The Kennet is held steady by a lock or weir here, and isn't high for late October.")
eq('no record', riverSentence(groups[2], c), 'Some Brook has no long record to compare with here.')
eq('one free-flowing gauge', riverSentence(groups[3], c), 'The Loddon at D is normal for late October.')
const mixed = riverGroups([{ g: place('p', 'P', 'River Eden', 1, { j: { basis: 'history', word: 'normal', percent: 60 } }), miles: 1, extra: false }, { g: place('q', 'Q', 'River Eden', 2, { j: { basis: 'history', word: 'high', percent: 80 } }), miles: 2, extra: false }])
eq('a span of words next to each other', riverSentence(mixed[0], c), 'The Eden is normal to high for late October.')
const apart = riverGroups([{ g: place('t1', 'Team Valley', 'River Team', 1, { toSeaKm: 9, j: { basis: 'history', word: 'very low', percent: 9.9 } }), miles: 1, extra: false }, { g: place('t2', 'Gateshead St Omers Haugh', 'River Team', 2, { toSeaKm: 3, j: { basis: 'history', word: 'very high', percent: 100 } }), miles: 2, extra: false }])
eq('words further apart: each gauge named (option C)', riverSentence(apart[0], c), 'The Team is very low at Team Valley and very high at Gateshead St Omers Haugh, for late October.')
const three = riverGroups([1, 2, 3].map((k) => ({ g: place(`u${k}`, `U${k}`, 'River Ure', k, { toSeaKm: 10 - k, j: { basis: 'history' as const, word: (k === 3 ? 'high' : 'low') as 'high' | 'low', percent: k === 3 ? 80 : 20 } }), miles: k, extra: false })))
eq('three gauges, two words apart', riverSentence(three[0], c), 'The Ure is low at U1 and U2, and high at U3, for late October.')
const drain: Item[] = [{ g: place('r', 'North Drain', 'North Drain', 1, { held: 'drain', j: { basis: 'held', word: 'high' } }), miles: 1, extra: false }]
eq('no "North Drain at North Drain"', riverSentence(riverGroups(drain)[0], c), 'North Drain is high for late October.')
const pumped: Item[] = [{ g: place('s', 'Bradney', 'Kings Sedgemoor Drain', 1, { held: 'drain', j: { basis: 'held', word: null } }), miles: 1, extra: false }, { g: place('t', 'Dunball', 'Kings Sedgemoor Drain', 2, { held: 'drain', j: { basis: 'held', word: null } }), miles: 2, extra: false }]
eq('drains held by pumping', riverSentence(riverGroups(pumped)[0], c), "Kings Sedgemoor Drain is held steady by pumping here, and isn't high for late October.")
const typ: Item[] = [{ g: place('u', 'Uggleton', 'River Ugg', 1, { j: { basis: 'typical', word: 'within' } }), miles: 1, extra: false }]
eq('the normal range', riverSentence(riverGroups(typ)[0], c), 'The Ugg at Uggleton is within its normal range.')
const silent: Item[] = [{ g: place('v', 'V', 'River Vee', 1, { now: { v: 100, age: 500, mean: null, ch: null } }), miles: 1, extra: false }]
eq('every gauge silent', riverSentence(riverGroups(silent)[0], c), 'The Vee has sent no reading for more than six hours.')
eq('the summary', summary('RG4', groups.slice(0, 2), c), "Near RG4: the Thames is very high for late October at B Lock, and held steady by a lock or weir elsewhere. The Kennet is held steady by a lock or weir here, and isn't high for late October.")
eq('a summary starting with a name', summary('TA8', riverGroups(drain), c), 'Near TA8: North Drain is high for late October.')
eq('no gauges', summary('TR21', [], c), 'There are no river gauges within 10 miles of TR21.')
// Fresh look 3.3: several rivers with nothing to say but "held steady" share one sentence.
const sewers: Item[] = ['Haverings New Sewer', 'The Gores', 'Rainham Creek'].map((r, k) => ({ g: place(`w${k}`, `W${k} Sluice`, r, k + 1, { held: 'name', j: { basis: 'held', word: null } }), miles: k + 1, extra: false }))
eq('held rivers joined', summary('DA18', riverGroups(sewers), c), 'Near DA18: Haverings New Sewer, The Gores and Rainham Creek are held steady by locks or weirs here, and none is high for late October.')
eq('two held rivers: neither', summary('DA18', riverGroups(sewers.slice(0, 2)), c), 'Near DA18: Haverings New Sewer and The Gores are held steady by locks or weirs here, and neither is high for late October.')
eq('one held river keeps its own sentence', summary('RG4', riverGroups([...near.filter((i) => i.g.ref === 'c'), ...near.filter((i) => i.g.ref === 'd')]), c), "Near RG4: the Kennet is held steady by a lock or weir here, and isn't high for late October. The Loddon at D is normal for late October.")
eq('held rivers joined where the first was', summary('X1', riverGroups([sewers[0], ...near.filter((i) => i.g.ref === 'd').map((i) => ({ ...i, miles: 1.5 })), sewers[1]]), c), "Near X1: Haverings New Sewer and The Gores are held steady by locks or weirs here, and neither is high for late October. The Loddon at D is normal for late October.")
// Fresh look 2.4: a gauge with no river name is spoken of as a gauge.
const nameless: Item[] = [{ g: place('n1', 'Birmingham Perry Beeches Beeches Road', null, 1, { j: { basis: 'history', word: 'very low', percent: 3 } }), miles: 1, extra: false }]
const nl = riverGroups(nameless)
eq('no river name: a group of its own', [nl.length, nl[0].unnamed], [1, true])
eq('no river name: the sentence', summary('B44', nl, c), 'Near B44: the gauge at Birmingham Perry Beeches Beeches Road is very low for late October.')
eq('a nameless gauge never merges with a river of its name', riverGroups([...nameless, { g: place('n2', 'X', 'Birmingham Perry Beeches Beeches Road', 2), miles: 2, extra: false }]).length, 2)

// ---- the area views (stage 4), on made-up gauges ----
const ag = (ref: string, o: Partial<PageGauge>) => g({ ref, name: ref, county: 'Berkshire', region: 'South East England', ...o })
const hj = (word: 'very low' | 'low' | 'normal' | 'high' | 'very high', percent: number) => ({ j: { basis: 'history' as const, word, percent } })
const area = [
  ag('A', { ...hj('very high', 97), since: { way: 'highest', year: 2020 } }), ag('B', { ...hj('high', 80), since: { way: 'highest', year: 0 } }),
  ag('C', hj('normal', 50)), ag('D', hj('normal', 60)), ag('E', { ...hj('low', 20), since: { way: 'lowest', year: 2010 } }),
  ag('F', { held: 'name', j: { basis: 'held', word: null } }), ag('G', { held: 'thames', j: { basis: 'held', word: 'very high', percent: 99 }, heldSince: 2014 }),
  ag('H', { j: { basis: 'typical', word: 'within' } }), ag('I', { now: { v: 1, age: 600, mean: null, ch: null } }),
  ag('Q', { quiet: true }), ag('W', { county: 'Wiltshire', region: 'South West England' }), ag('Z', { county: null, region: null }),
]
eq('area: a county leaves out quiet gauges and other counties', areaGauges(area, 'county', 'Berkshire').map((x) => x.ref), ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'])
eq('area: England leaves out the gauges over the border', areaGauges(area, 'england').map((x) => x.ref).includes('Z'), false)
eq('area: held steady and silent gauges are not ranked', [rankOf(area[5]), rankOf(area[8])], [null, null])
eq('area: years since it was last this high (records began in 2002)', [yearsUnusual(area[1], c.date), yearsUnusual(area[0], c.date), yearsUnusual(area[6], c.date), yearsUnusual(area[2], c.date)], [24, 6, 12, null])
eq('area: the longest since first, a high held gauge among them', byRank(areaGauges(area, 'county', 'Berkshire'), c.date).map((x) => x.ref), ['B', 'G', 'A', 'D', 'C', 'E', 'H', 'F', 'I'])
eq('area: the most unusual, held gauges only high', ends(areaGauges(area, 'county', 'Berkshire'), 3, c.date), { high: [area[1], area[6], area[0]], low: [area[4]] })
// The fault John spotted: 0% everywhere, settled by the alphabet. Now the longer record wins.
const lows = [ag('Zoons', { ...hj('very low', 0), fromYear: 2022, since: { way: 'lowest', year: 0 } }), ag('Stourton', { ...hj('very low', 0), fromYear: 1967, since: { way: 'lowest', year: 0 } }), ag('Mid', { ...hj('very low', 3), since: { way: 'lowest', year: 2001 } })]
eq('area: lowest since 1967 before lowest since 2001 before lowest since 2022', ends(lows, 3, c.date).low.map((x) => x.ref), ['Stourton', 'Mid', 'Zoons'])
eq('area: the summary', areaSummary('Berkshire', areaGauges(area, 'county', 'Berkshire'), c),
  ['Rivers in Berkshire are mostly normal or high for late October.', 'Three of the six gauges with long records are high or very high, and one is low or very low.',
    "One is held steady by a lock or weir, so it's only counted when high.", 'One more has no long record to compare.', 'One has sent no reading for more than six hours.'])
eq('area: most normal', areaSummary('Berkshire', [ag('a', hj('normal', 50)), ag('b', hj('normal', 40)), ag('c', hj('high', 80))], c),
  ['Most rivers in Berkshire are normal for late October.', 'One of the three gauges with long records is high or very high, and none is low.'])
eq('area: none high or low', areaSummary('West Midlands', [ag('a', hj('normal', 50)), ag('b', hj('normal', 40))], c),
  ['Most rivers in the West Midlands are normal for late October.', 'None of the two gauges with long records is high or low.'])
eq('area: one gauge', areaSummary('Rutland', [ag('a', hj('low', 20))], c), ['The one river gauge in Rutland with a long record is low for late October.'])
eq('area: none with a long record', areaSummary('Bristol', [ag('a', { j: { basis: 'typical', word: 'within' } })], c),
  ['The one river gauge in Bristol has no long record to compare with late October.'])
eq('area: none with a long record, four', areaSummary('Rutland', [1, 2, 3, 4].map((i) => ag(`r${i}`, { j: { basis: 'none' } })), c),
  ['None of the four river gauges in Rutland has a long record to compare with late October.'])
eq('area: no gauges', areaSummary('Bristol', [], c), ["There are no river gauges in Bristol in Riverwatcher's list."])
eq('area: more low than high is not "normal or high"', areaSummary('Devon', [ag('a', hj('normal', 50)), ag('b', hj('normal', 50)), ag('c', hj('low', 20)), ag('d', hj('high', 80)), ag('e', hj('low', 15))], c)[0],
  'Rivers in Devon are mostly normal or low for late October.')
eq('area: on the Isle of Wight', areaSummary('Isle of Wight', [ag('a', hj('low', 20))], c)[0], 'The one river gauge on the Isle of Wight with a long record is low for late October.')
eq('area: thousands with a comma', areaSummary('England', Array.from({ length: 1001 }, (_, i) => ag(`n${i}`, hj('normal', 50))), c)[1], 'None of the 1,001 gauges with long records is high or low.')
eq('area: the folded lists name only gauges that are high or low', [listLabel(2, 'high'), listLabel(1, 'low'), listLabel(10, 'high'), listLabel(11, 'low'), listLabel(889, 'high')],
  ['The two gauges that are high for the time of year', 'The one gauge that is low for the time of year', 'The ten highest for the time of year', 'The ten lowest for the time of year', 'The ten highest for the time of year'])
eq('area: no normal gauge in the high or low lists', [...ends(area, Infinity, c.date).high, ...ends(area, Infinity, c.date).low].some((x) => x.j.basis === 'history' && x.j.word === 'normal'), false)
eq('area: "the" in a sentence', [inProse('Isle of Wight'), inProse('Berkshire')], ['the Isle of Wight', 'Berkshire'])
eq('area: the rank line', rankLine(area[0], c), 'The highest for the time of year since 2020.')
eq('area: the rank line, since records began', rankLine(area[1], c), 'The highest for the time of year since records began in 2002.')
eq('area: the rank line, held', rankLine(area[6], c), "Held by a lock or weir, so it's only counted when high.")
const fl = (lat: number, long: number) => ({ id: 'f', area: 'X', severity: 'Flood alert', lat, long, raised: null, changed: null }) as unknown as Parameters<typeof areaFloods>[0][number]
eq('combination: its address both ways', [parseHash('#combination/berks-n-hants-s-oxon'), hashOf({ kind: 'combination', slug: 'berks-n-hants-s-oxon' })],
  [{ kind: 'combination', slug: 'berks-n-hants-s-oxon' }, '#combination/berks-n-hants-s-oxon'])
eq('combination: its gauges, across counties, leaving out quiet ones', areaGauges(area, 'combination', undefined, ['A', 'W', 'Q']).map((x) => x.ref), ['A', 'W'])
eq('combination: the summary says "this combined area"', areaSummary('S Hants, Dorset, IoW', [ag('a', hj('low', 20)), ag('b', hj('low', 15)), ag('c', hj('normal', 50))], c, 'in this combined area')[0],
  'Most rivers in this combined area are low for late October.')
eq('combination: none without its list', areaGauges(area, 'combination').length, 0)
{
  // A combination by county, council area and constituency (John, November 30th 2026).
  const gs = [{ ref: 'w', county: 'Wiltshire' }, { ref: 'g', county: 'Surrey' }, { ref: 'k', county: 'Surrey' },
    { ref: 'a', county: 'Buckinghamshire' }, { ref: 'y', county: 'Buckinghamshire' }, { ref: 'x', county: null }]
  const cn = { w: 'Swindon', g: 'Guildford', k: 'Elmbridge', a: 'Buckinghamshire', y: 'Buckinghamshire' }
  const pc = { w: 'Swindon North', g: 'Godalming and Ash', k: 'Esher and Walton', a: 'Aylesbury', y: 'Wycombe' }
  const def = { name: 'Test', counties: ['Wiltshire'], councils: ['Guildford'], constituencies: ['Aylesbury'], about: '', floodOrder: [] }
  eq('combination: by county, council area or constituency', combinationRefs(def, gs, cn, pc), ['w', 'g', 'a'])
  eq('combination: a name no gauge is in stops the build', (() => { try { combinationRefs({ ...def, constituencies: ['Aylesbry'] }, gs, cn, pc); return 'built' } catch { return 'stopped' } })(), 'stopped')
  eq('combination: constituencies without their file stop the build', (() => { try { combinationRefs(def, gs, cn, null); return 'built' } catch { return 'stopped' } })(), 'stopped')
  eq('combination: every "About" ends with the agreed two sentences', COMBINATIONS.every((c) => c.about.endsWith('A gauge is included if it stands inside one of these areas. A flood alert or warning is included if at least 5 hectares of its flood area lie more than 200 metres inside this combined area (or most of it does, for a very small flood area). One covering more than one county is listed once, under the county with the largest part of its flood area.')), true)
  // Flood warnings grouped by county (John, November 30th 2026).
  const pg = (ref: string, county: string, region: string, long: number) => ({ ref, county, region, long, lat: 51 }) as unknown as PageGauge
  const all4 = [pg('c', 'Cumbria', 'North West England', -3), pg('l', 'Lancashire', 'North West England', -2.5), pg('d', 'Devon', 'South West England', -3.7), pg('w', 'Wiltshire', 'South West England', -2), pg('o', 'Oxfordshire', 'South East England', -1.3)]
  const regs = ['North West England', 'South West England', 'South East England']
  eq('counties: regions north to south, then west to east', countyOrder(['Oxfordshire', 'Wiltshire', 'Lancashire', 'Devon', 'Cumbria'], all4, regs), ['Cumbria', 'Lancashire', 'Devon', 'Wiltshire', 'Oxfordshire'])
  eq('counties: a combined area\'s own order, others last', countyOrder(['Oxfordshire', 'Kent', 'Dorset', 'Avon'], all4, regs, ['Dorset', 'Oxfordshire']), ['Dorset', 'Oxfordshire', 'Avon', 'Kent'])
  eq('a flood warning takes its nearest gauge\'s county', [...floodCounties([{ id: 'x', level: 3, severity: '', area: '', raised: null, changed: null, lat: 51, long: -1.9 }], all4)], [['x', 'Wiltshire']])
  eq('"and" lists', [andList(['Dorset']), andList(['Dorset', 'Wiltshire']), andList(['Dorset', 'Wiltshire', 'Oxfordshire'])], ['Dorset', 'Dorset and Wiltshire', 'Dorset, Wiltshire and Oxfordshire'])
  eq('Central Southern England: the agreed flood order', COMBINATIONS[2].floodOrder, ['Dorset', 'Isle of Wight', 'Hampshire', 'West Sussex', 'Surrey', 'Berkshire', 'Buckinghamshire', 'Oxfordshire', 'Wiltshire'])
  // Counties only partly in a combined area (John, November 30th 2026).
  eq('the bar: whole counties, then the parts', [
    foldWhere(['Dorset', 'Oxfordshire', 'Wiltshire'], ['Surrey', 'Buckinghamshire']),
    foldWhere(['Dorset'], ['Surrey']), foldWhere([], ['Hampshire', 'Oxfordshire']), foldWhere([], ['Surrey']), foldWhere(['Dorset', 'Wiltshire'], []),
  ], [
    'in Dorset, Oxfordshire and Wiltshire, and the parts of Surrey and Buckinghamshire within this combined area',
    'in Dorset, and the part of Surrey within this combined area', 'in the parts of Hampshire and Oxfordshire within this combined area',
    'in the part of Surrey within this combined area', 'in Dorset and Wiltshire',
  ])
  {
    const gs = [{ ref: 'a', county: 'Surrey' }, { ref: 'b', county: 'Surrey' }, { ref: 'c', county: 'Surrey' }, { ref: 'd', county: 'Bucks' }, { ref: 'e', county: 'Bucks' }, { ref: 'f', county: 'Dorset' }, { ref: 'x', county: 'Oxon' }, { ref: 'y', county: 'Oxon' }]
    const cn = { a: 'Guildford', b: 'Waverley', c: 'Elmbridge', d: 'Bucks', e: 'Bucks', f: 'Dorset', x: 'Waverley', y: 'Cherwell' }
    const pc = { a: 'Godalming', b: 'Godalming', c: 'Esher', d: 'Aylesbury', e: 'Wycombe', f: 'West Dorset', x: 'Henley', y: 'Banbury' }
    const def = { name: 'T', counties: ['Dorset'], councils: ['Guildford', 'Waverley'], constituencies: ['Aylesbury'], about: '', floodOrder: [] }
    eq('part counties: the line for each, whole counties none, a stray gauge adds no name', partCounties(def, ['a', 'b', 'd', 'f', 'x'], gs, cn, pc),
      { Surrey: 'Only Guildford and Waverley are in this combined area.', Bucks: 'Only the Aylesbury constituency is in this combined area.', Oxon: 'Only part of Oxon is in this combined area.' })
    // A gauge not yet given a council (new on December 4th 2026: Bucklebury) doesn't make its county "part".
    const { y: _y, ...cnNoY } = cn
    eq('part counties: a gauge with no council yet is not counted as outside', partCounties(def, ['a', 'b', 'd', 'f', 'x'], gs, cnNoY, pc).Oxon, undefined)
  }
  // A stored day spoilt by one faulty reading is mended when the page is built (December 1st 2026).
  {
    const h = [6738, 6741, 6744, 6747, 6749, 6749, 6750, 6750, 6750, 6749, 6749, 6763, 6775, 6782, 6786, 5876, 6782, 6776, 6773, 6766, 6756, 6749, 6743, 6738]
    const d = cleanDay({ gauges: { '2200TH': { u: 4967, h: [...h] }, ok: { u: 6760, h: [...h.slice(0, 15), 6780, ...h.slice(16)] } } })
    eq('cleanDay: the faulty hour gone, the day worked out again; a good day untouched', [d.gauges['2200TH'].h![15], d.gauges['2200TH'].u, d.gauges.ok.u], [null, 6762, 6760])
  }
  // Each flood area's description under its name (John, November 30th 2026).
  eq('flood area descriptions: tidied, or none', [
    floodAbout('Rivers Lim, Char, Winniford, Simene, Brit, Asker, Mangerton and Bride', 'West Dorset Rivers and Streams'),
    floodAbout('the Rivers Avon, Erme and Harbourne', 'South Devon Rivers'),
    floodAbout('Lower Derwent to the coast. The Cocker to Cockermouth.', 'Rivers Cocker'),
    floodAbout('Severn Vyrnwy confluence', 'Severn Vyrnwy confluence'),
    floodAbout('', 'X'), floodAbout(null, 'X'), floodAbout(undefined, 'X'),
  ], ['Rivers Lim, Char, Winniford, Simene, Brit, Asker, Mangerton and Bride.', 'The Rivers Avon, Erme and Harbourne.', 'Lower Derwent to the coast. The Cocker to Cockermouth.', null, null, null, null])
}
eq("council names without OS's bookkeeping", ['Reading (B)', 'South Oxfordshire District', 'Basingstoke and Deane District (B)', 'Isle of Wight', 'City of Portsmouth (B)'].map(councilName),
  ['Reading', 'South Oxfordshire', 'Basingstoke and Deane', 'Isle of Wight', 'City of Portsmouth'])
eq('area: a flood warning goes with its nearest gauge', areaFloods([fl(51, -1.01)], area, { kind: 'county', os: 'Berkshire' }, (x) => x.county === 'Berkshire').length, 1)
{
  // By the flood area's outline (John, December 2nd 2026).
  const wey = { ...fl(51.2, -0.8), id: 'wey', place: { m: 'Surrey', a: ['Hampshire'], c: ['Central Southern England'] } }
  const one = { ...fl(51.2, -0.8), id: 'one', place: { m: 'Surrey' } }
  const none = fl(51, -1.01)
  const at = (v: Parameters<typeof areaFloods>[2]) => areaFloods([wey, one, none], area, v, (x) => x.county === v.os || v.kind === 'england').map((f) => f.id)
  eq('outline: its main county takes it', at({ kind: 'county', os: 'Surrey' }), ['wey', 'one'])
  eq('outline: a county it stretches into takes it', at({ kind: 'county', os: 'Hampshire' }), ['wey'])
  eq('outline: a county it doesn\'t reach doesn\'t, whatever its middle\'s nearest gauge', at({ kind: 'county', os: 'Berkshire' }), ['f'])
  eq('outline: a combined area by its own list', at({ kind: 'combination', combo: 'Central Southern England' }), ['wey'])
  eq('outline: grouped under its main county', floodCounties([wey], area).get('wey'), 'Surrey')
  eq('outline: grouped under a county in view when its main one isn\'t', floodCounties([wey], area, (c) => c === 'Hampshire').get('wey'), 'Hampshire')
  const name = (c: string) => c
  eq('outline: the counties it covers, in alphabetical order', stretchLine(wey, name), 'Covers parts of Hampshire and Surrey.')
  eq('outline: three counties', stretchLine({ ...wey, place: { m: 'Devon', a: ['Somerset', 'Dorset'] } }, name), 'Covers parts of Devon, Dorset and Somerset.')
  // The one gauge named on a flood card (John, December 2nd 2026): the highest for the time of year inside.
  const withG = (g: string[]) => ({ ...fl(51, -1), id: 'g', place: { m: 'Berkshire', g } })
  eq('flood gauge: the highest for the time of year inside', floodGauge(withG(['C', 'A', 'B']), area, c.date)?.ref, 'B')
  eq('flood gauge: a high lock or weir counts', floodGauge(withG(['C', 'G']), area, c.date)?.ref, 'G')
  eq('flood gauge: none high, none named', floodGauge(withG(['C', 'D', 'F']), area, c.date), null)
  eq('flood gauge: no gauges inside, none named', floodGauge(withG([]), area, c.date), null)
  eq('outline: no line for one county', stretchLine(one, name), null)
}

// ---- real postcodes, when the data repo is beside this one ----
const dataDir = new URL('../../riverwatcher-data/data/', import.meta.url)
if (existsSync(new URL('gauges.json', dataDir))) {
  const { pageData } = await import('./lib/pageData.ts')
  const p = pageData()
  const o = JSON.parse(readFileSync(new URL('../src/data/outcodes.json', import.meta.url), 'utf8')).outcodes as Record<string, [number, number, string]>
  const view = (code: string) => riverGroups(nearestGauges(p.gauges, [o[code][0], o[code][1]]))
  const rg4 = view('RG4')
  eq('RG4: the Thames, the Kennet, then the Loddon added', rg4.map((gr) => [gr.name, gr.extra]), [['River Thames', false], ['River Kennet', false], ['River Loddon', true]])
  eq('RG4: the Thames upstream to downstream', rg4[0].items.map((i) => i.g.name), ['Mapledurham Lock', 'Reading', 'Caversham Lock', 'Sonning Lock'])
  eq('RG4: the Kennet joins between Caversham Lock and Sonning Lock', rg4[1].joins, 'Joins the Thames between Caversham Lock and Sonning Lock.')
  eq("RG4: Reading's record", comparisons(rg4[0].items[1].g, { made: p.meta.made, date: p.meta.date }).find(([k]) => k === 'Highest on record')?.[1]?.replace(/, [0-9.]+\s?c?m higher than now/, ''), '7.54 m, on January 7th 2024.')
  const ca12 = view('CA12')
  eq('CA12: the Greta joins the Derwent above Portinscale', ca12.find((gr) => gr.name === 'River Greta')?.joins, 'Joins the Derwent above Portinscale.')
  eq('CA12: Derwentwater has its own card', ca12.some((gr) => gr.name === 'Derwentwater'), true)
  eq('TR21: no gauges within 10 miles', view('TR21').length, 0)
  // Every gauge has its council and constituency, so none is missing from a combined area (December 4th 2026).
  {
    const cn = JSON.parse(readFileSync(new URL('gauge-councils.json', dataDir), 'utf8')).gauges as Record<string, string>
    const pc = JSON.parse(readFileSync(new URL('gauge-constituencies.json', dataDir), 'utf8')).gauges as Record<string, string>
    const all = (JSON.parse(readFileSync(new URL('gauges.json', dataDir), 'utf8')).gauges as { ref: string; name: string }[])
    eq('every gauge has a council and constituency (if not: npm run councils, npm run constituencies)', all.filter((g) => !cn[g.ref] || !pc[g.ref]).map((g) => g.name), [])
    const berks = p.meta.combinations.find((c) => c.name === 'Berks, N Hants, S Oxon')
    eq('Berks, N Hants, S Oxon: Berkshire is whole', berks?.parts.Berkshire, undefined)
    eq('Berks, N Hants, S Oxon: Bucklebury is in it', berks?.refs.includes('2149aTH'), true)
  }
  // Every sentence the page can make for every postcode district: none says "undefined",
  // "null" or "NaN", or is empty.
  let bad = 0
  for (const code of Object.keys(o)) {
    const gs = view(code)
    const ctx = { made: p.meta.made, date: p.meta.date }
    const texts = [summary(code, gs, ctx), ...gs.flatMap((gr) => [gr.joins ?? '', ...gr.items.flatMap((i) => [chip(i.g, ctx).text, figureLine(i.g, ctx) ?? '', ...comparisons(i.g, ctx).flat()])])]
    if (texts.some((t) => /undefined|null|NaN/.test(t))) bad++
  }
  eq('every district: no "undefined", "null" or "NaN"', bad, 0)

  // Every county and region, and England: the summary and every gauge's lines make sense.
  const actx = { made: p.meta.made, date: p.meta.date }
  let badArea = 0
  const views: [string, ReturnType<typeof areaGauges>][] = [
    ...p.meta.counties.map((a) => [a.name, areaGauges(p.gauges, 'county', a.os)] as [string, ReturnType<typeof areaGauges>]),
    ...p.meta.regions.map((a) => [a.name, areaGauges(p.gauges, 'region', a.os)] as [string, ReturnType<typeof areaGauges>]),
    ['England', areaGauges(p.gauges, 'england')],
  ]
  for (const [name, gs] of views) {
    const texts = [...areaSummary(name, gs, actx), ...gs.map((x) => rankLine(x, actx) ?? '')]
    if (texts.some((t) => /undefined|null|NaN/.test(t))) badArea++
  }
  eq('every area: no "undefined", "null" or "NaN"', badArea, 0)
  eq('47 counties with gauges, nine regions', [p.meta.counties.length, p.meta.regions.length], [47, 9])
  eq('Salterns is left out', p.gauges.some((x) => x.ref === 'E11610'), false)
  eq('England counts every gauge with a region', areaGauges(p.gauges, 'england').length, p.gauges.filter((x) => x.region && !x.quiet).length)
  // The curated combinations (SPEC §8.5), when the council file is there.
  if (p.meta.combinations.length) {
    eq('the three combinations, by name', p.meta.combinations.map((x) => [x.name, x.slug]),
      [['Berks, N Hants, S Oxon', 'berks-n-hants-s-oxon'], ['S Hants, Dorset, IoW', 's-hants-dorset-iow'], ['Central Southern England', 'central-southern-england']])
    const byRef = new Map(p.gauges.map((x) => [x.ref, x]))
    const combo = (i: number) => p.meta.combinations[i].refs.map((r) => byRef.get(r)!)
    eq('Berks, N Hants, S Oxon: Reading and Caversham Lock in it', ['Reading', 'Caversham Lock'].every((nm) => combo(0).some((x) => x.name === nm)), true)
    eq('Berks, N Hants, S Oxon: only Berkshire, Hampshire and Oxfordshire', [...new Set(combo(0).map((x) => x.county))].sort(), ['Berkshire', 'Hampshire', 'Oxfordshire'])
    eq('S Hants, Dorset, IoW: only Hampshire, Dorset and the Isle of Wight', [...new Set(combo(1).map((x) => x.county))].sort(), ['Dorset', 'Hampshire', 'Isle of Wight'])
    eq('no gauge in both combinations', combo(0).some((x) => combo(1).includes(x)), false)
    const cse = combo(2)
    eq('Central Southern England: the right counties', [...new Set(cse.map((x) => x.county))].sort(),
      ['Berkshire', 'Buckinghamshire', 'Dorset', 'Hampshire', 'Isle of Wight', 'Oxfordshire', 'Surrey', 'West Sussex', 'Wiltshire'])
    const all = (county: string) => p.gauges.filter((x) => x.county === county).every((x) => cse.includes(x))
    eq('Central Southern England: all of each whole county', ['Berkshire', 'Dorset', 'Hampshire', 'Isle of Wight', 'Oxfordshire', 'West Sussex', 'Wiltshire'].every(all), true)
    eq('Central Southern England: Swindon, Guildford and Aylesbury in it', ['Lower Stratton', 'Aylesbury Thame', 'Bearbrook'].every((nm) => cse.some((x) => x.name === nm)), true)
    eq('Central Southern England: not Wycombe or Elmbridge', ['High Wycombe', 'Wycombe Hugh'].some((nm) => cse.some((x) => x.name === nm)), false)
    eq('Central Southern England: has both other combinations in it', [combo(0), combo(1)].every((c) => c.every((x) => cse.includes(x))), true)
    const texts = p.meta.combinations.flatMap((x) => { const gs = areaGauges(p.gauges, 'combination', undefined, x.refs); return [...areaSummary(x.name, gs, actx), ...gs.map((y) => rankLine(y, actx) ?? '')] })
    eq('combinations: no "undefined", "null" or "NaN"', texts.some((t) => /undefined|null|NaN/.test(t)), false)
  }
}

// The EA's top of normal range: drawn when it fits the chart's usual height, not otherwise
// (John, November 3rd; Caversham Lock and Sheepbridge's real figures, mm).
{
  const pts: [number, number][] = [[0, 140], [1, 280]]
  eq('top line drawn at Caversham Lock', topLineShown(g({ typical: [68, 300], span: [71, 319] }), pts, null, true), true)
  eq('top line not drawn at Sheepbridge', topLineShown(g({ typical: [80, 890], span: [74, 449] }), pts, null, true), false)
  eq('no top line without bands', topLineShown(g({ typical: [68, 300], span: [71, 319] }), pts, null, false), false)
  eq('no top line without a range', topLineShown(g({ typical: null, span: [71, 319] }), pts, null, true), false)
}

// The "Near …" line (John, November 3rd 2026; scripts/lib/places.ts), on made-up places in
// grid metres round a gauge at 0, 0.
{
  const P = (name: string, type: string, x: number, y: number): Place => ({ name, type, x, y, district: '', county: '' })
  const at = (...ps: Place[]) => indexPlaces(ps)
  const town = P('Eton', 'Town', 0, 2 * MILE), village = P('Dorney', 'Village', MILE, 0), hamlet = P('Boveney', 'Hamlet', 0, -0.5 * MILE)
  eq('a town within 3 miles comes first', gaugePlace('Roundmoor Ditch', 0, 0, at(town, village, hamlet))?.name, 'Eton')
  eq('else a village within 2 miles', gaugePlace('Roundmoor Ditch', 0, 0, at(P('Eton', 'Town', 0, 4 * MILE), village, hamlet))?.name, 'Dorney')
  eq('else a hamlet within 2 miles', gaugePlace('Roundmoor Ditch', 0, 0, at(P('Eton', 'Town', 0, 4 * MILE), hamlet))?.name, 'Boveney')
  const far = gaugePlace('Coalburn Beck', 0, 0, at(P('Falstone', 'Village', 0, 6 * MILE)))
  eq('further out: miles and direction', far && placeLine(far, true), '6 miles south of Falstone')
  eq('named after a village: no line', gaugePlace('Dorney Weir', 0, 0, at(town, village)), null)
  eq('named after a town 4 miles off: no line', gaugePlace('Eton', 0, 0, at(P('Eton', 'Town', 0, 4 * MILE), village)), null)
  eq('a same-named village 3 miles off is a coincidence', gaugePlace('Dorney', 0, 0, at(P('Dorney', 'Village', 0, 3 * MILE), town))?.name, 'Eton')
  eq('named after a hamlet: a town still given', gaugePlace('Boveney', 0, 0, at(town, hamlet))?.name, 'Eton')
  eq('named after a suburb, nothing bigger near: no line', gaugePlace('Pinner, Avenue Road', 0, 0, at(P('Pinner', 'Suburban Area', 0, 300), P('Pinnerwood Park', 'Suburban Area', 0, 900))), null)
  eq('a place repeating the name: no line', gaugePlace('Horsforth Cornmill View', 0, 0, at(P('Horsforth Woodside', 'Suburban Area', 0, 400))), null)
  eq('river words alone are not a place', gaugePlace('Mill Bridge', 0, 0, at(P('Mill', 'Hamlet', 0, 100), town))?.name, 'Eton')
  eq('placeLine mid-line', placeLine({ name: 'Eton', far: null }, false), 'near Eton')
  eq('placeLine one mile', placeLine({ name: 'Gayle', far: { miles: 1, dir: 'west' } }, true), '1 mile west of Gayle')
}

// The real lines, when the data repo is beside this one.
{
  const f = new URL('../../riverwatcher-data/data/gauge-places.json', import.meta.url)
  if (existsSync(f)) {
    const pl = (JSON.parse(readFileSync(f, 'utf8')) as { gauges: Record<string, { name: string; far: { miles: number; dir: string } | null }> }).gauges
    eq('Roundmoor Ditch is near Eton', pl['2732TH'] && placeLine(pl['2732TH'], true), 'Near Eton')
    eq('Reading has no line', pl['2200TH'], undefined)
    eq('Sonning Lock has no line', pl['2301TH'], undefined)
    eq('Mapledurham Lock has no line (John)', pl['2199TH'], undefined)
    eq('De Lank is near St Breward (John)', pl['49129'] && placeLine(pl['49129'], true), 'Near St Breward')
  }
}

console.log(`${passed} passed${failures.length ? `, ${failures.length} failed:\n  ${failures.join('\n  ')}` : ''}`)
if (failures.length) process.exit(1)
