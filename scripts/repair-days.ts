// `node scripts/repair-days.ts <data folder> <date> [<date> …]`
//
// Makes a day file again from the live feed's bulk list, as the collector does (scripts/collect.ts,
// part 4), replacing what's there. For day files cut short before December 1st 2026, when the
// collector took a short page from the EA for the end of the list (13 November days, and
// November 30th with 77 gauges; 14 days in all). The live feed keeps about four weeks, so only recent dates can
// be made this way.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FM, getText, parseCsv, sleep } from './lib/ea.ts'
import { cleanReadings, highestOfReadings, hourlyAverages, usualOfReadings } from './lib/days.ts'
import { fetchDayRows, mm, readingsByMeasure } from './lib/collect.ts'

const [dataDir, ...dates] = process.argv.slice(2)
if (!dataDir || !dates.length) throw new Error('Usage: node scripts/repair-days.ts <data folder> <date> [<date> …]')
const PAGE_ROWS = 10_000
const { gauges } = JSON.parse(readFileSync(join(dataDir, 'gauges.json'), 'utf8')) as { gauges: { ref: string; measure: string }[] }
const byMeasure = new Map(gauges.map((g) => [g.measure, g.ref]))
type DayFile = { date: string; made: string; from: string[]; gauges: Record<string, { u?: number; x?: number; h?: (number | null)[] }> }

for (const date of dates) {
  const file = join(dataDir, 'days', `${date}.json`)
  const before = existsSync(file) ? Object.keys((JSON.parse(readFileSync(file, 'utf8')) as DayFile).gauges).length : 0
  const { rows, pages, finished, stopped } = await fetchDayRows(
    (offset) => getText(`${FM}/data/readings.csv?parameter=level&startdate=${date}&enddate=${date}&_limit=${PAGE_ROWS}&_offset=${offset}`, 4, 120_000, 15_000),
    parseCsv, PAGE_ROWS, () => true, () => sleep(500))
  if (!finished) { console.log(`${date}: not finished (${stopped}); left as it was.`); continue }
  const day: DayFile = { date, made: new Date().toISOString(), from: ['collector'], gauges: {} }
  for (const [measure, raw] of readingsByMeasure(rows, new Set(byMeasure.keys()))) {
    const readings = cleanReadings(raw)
    const h = hourlyAverages(readings).get(date)
    if (!h) continue
    const u = usualOfReadings(readings, date), x = highestOfReadings(readings, date)
    day.gauges[byMeasure.get(measure)!] = { ...(u !== null ? { u: mm(u) } : {}), ...(x !== null ? { x: mm(x) } : {}), h: h.map((v) => (v === null ? null : mm(v))) }
  }
  const after = Object.keys(day.gauges).length
  if (after <= before) { console.log(`${date}: ${pages} pages, ${after} gauges, no more than the ${before} already there; left as it was.`); continue }
  writeFileSync(file, JSON.stringify(day) + '\n')
  console.log(`${date}: ${pages} pages, ${rows.length} rows, ${after} gauges (was ${before}).`)
}
