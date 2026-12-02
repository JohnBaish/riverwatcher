// `node scripts/fill-highs.ts [<data folder>]`
//
// Each day's highest reading (`x`, mm) in the day files for the last year, for "Last 12 months"
// (John, December 2nd 2026, option C). The collector records it for each new day from December 2nd
// 2026; this fills in the days before, once:
// 1. From the Hydrology archive, one request per date: every gauge's daily highest (gauges with a
//    long record only; the archive runs about three weeks behind, and its days run 9am to 9am).
// 2. From the live feed, one request per gauge for its last four weeks of readings: each UTC day's
//    highest, after leaving out single faulty drops (`cleanReadings`, which also sorts them: asking the
//    EA for them sorted failed with HTTP 503 for about one gauge in five). These replace the archive's
//    for the same days, as the collector's own days are UTC days of readings too.
// 3. Where the archive's daily highest is missing (scattered days: about one gauge-day in seven, which
//    hid the year's real peak in 17% of trials), one request per gauge for its 15-minute readings over
//    those dates, each UTC day's highest (Suspect and Missing left out, at least MIN_DAY_READINGS), as
//    scripts/fill-days.ts does for the usual level (December 2nd 2026).
// Carries on where it stopped (data/days/highs.json); stops itself after RW_MINUTES (default 25).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FM, HY, getJson, getText, parseCsv, sleep } from './lib/ea.ts'
import { readDailyCsv } from './lib/history.ts'
import { cleanReadings, daysFromReadings, highestOfReadings } from './lib/days.ts'

const dataDir = process.argv[2] ?? '../riverwatcher-data/data'
const MINUTES = Number(process.env.RW_MINUTES ?? 25)
const DAYS = 366, LIVE_DAYS = 28
const started = Date.now()
const now = new Date()
const out = () => (Date.now() - started) / 60000 > MINUTES
const ymd = (t: number) => new Date(t).toISOString().slice(0, 10)
const mm = (m: number) => Math.round(m * 1000)

type Gauge = { ref: string; measure: string; archive: string | null }
type DayFile = { date: string; made: string; from: string[]; gauges: Record<string, { u?: number; x?: number; h?: (number | null)[] }> }
const { gauges } = JSON.parse(readFileSync(join(dataDir, 'gauges.json'), 'utf8')) as { gauges: Gauge[] }
const byArchive = new Map(gauges.filter((g) => g.archive).map((g) => [g.archive!, g.ref]))
const dayPath = (d: string) => join(dataDir, 'days', `${d}.json`)
const read = (d: string): DayFile | null => (existsSync(dayPath(d)) ? JSON.parse(readFileSync(dayPath(d), 'utf8')) : null)
const write = (f: DayFile) => writeFileSync(dayPath(f.date), JSON.stringify(f) + '\n')

type Progress = { archiveDone: string[]; liveSince?: string; liveDone: string[]; liveFailed: number; done?: string; fillDone?: string[]; filled?: number; fillFailed?: number }
const progressFile = join(dataDir, 'days', 'highs.json')
const progress: Progress = existsSync(progressFile) ? JSON.parse(readFileSync(progressFile, 'utf8')) : { archiveDone: [], liveDone: [], liveFailed: 0 }
const saveProgress = () => writeFileSync(progressFile, JSON.stringify(progress) + '\n')

// ---- 1. the archive, one date at a time (only days that have a day file) ----
let archiveDays = 0
for (let k = DAYS; k >= 1 && !out(); k--) {
  const date = ymd(now.getTime() - k * 86400e3)
  if (progress.archiveDone.includes(date)) continue
  const day = read(date)
  if (!day) { progress.archiveDone.push(date); continue }
  const text = await getText(`${HY}/data/readings.csv?observedProperty=waterLevel&period=86400&date=${date}&_limit=20000`)
  await sleep(300)
  const per = new Map<string, Record<string, string>[]>()
  for (const r of text ? parseCsv(text) : []) {
    const m = /\/measures\/(.+)-level-max-86400-m-qualified$/.exec(r.measure ?? '')
    const ref = m && byArchive.get(m[1])
    if (ref) per.set(ref, [...(per.get(ref) ?? []), r])
  }
  let n = 0
  for (const [ref, rows] of per) {
    const x = readDailyCsv(rows, Math.max).get(date)
    // Only beside a day already there: a gauge-day with no other figures isn't started here.
    if (x === undefined || !day.gauges[ref] || day.gauges[ref].x !== undefined) continue
    day.gauges[ref] = { ...day.gauges[ref], x: mm(x) }
    n++
  }
  if (n) write(day)
  progress.archiveDone.push(date)
  archiveDays++
  if (archiveDays % 10 === 0) { saveProgress(); console.log(`Archive: ${archiveDays} dates this run, ${((Date.now() - started) / 60000).toFixed(0)} minutes`) }
}
saveProgress()
console.log(`Archive: ${archiveDays} dates this run; ${progress.archiveDone.length} of ${DAYS} in all.`)

// ---- 2. the last four weeks from the live feed, one gauge at a time ----
if (!out() && !progress.done) {
  progress.liveSince ??= new Date(now.getTime() - LIVE_DAYS * 86400e3).toISOString().slice(0, 19) + 'Z'
  const today = ymd(now.getTime())
  const doneSet = new Set(progress.liveDone)
  const todo = gauges.filter((g) => !doneSet.has(g.ref))
  let perDay = new Map<string, Map<string, number>>()
  let batch: string[] = []
  const flush = () => {
    for (const [date, m] of perDay) {
      if (date >= today) continue
      const day = read(date)
      if (!day) continue
      for (const [ref, x] of m) if (day.gauges[ref]) day.gauges[ref] = { ...day.gauges[ref], x }
      write(day)
    }
    progress.liveDone.push(...batch)
    saveProgress()
    perDay = new Map()
    batch = []
  }
  let next = 0
  await Promise.all([0, 1, 2].map(async () => {
    while (next < todo.length && !out()) {
      const g = todo[next++]
      try {
        const body = await getJson<{ items: { dateTime: string; value: unknown }[] }>(`${FM}/id/measures/${g.measure}/readings?since=${progress.liveSince}&_limit=10000`)
        const readings = cleanReadings((body?.items ?? []).filter((r) => typeof r.value === 'number').map((r) => [r.dateTime, r.value as number] as [string, number]))
        for (const date of new Set(readings.map(([t]) => new Date(t).toISOString().slice(0, 10)))) {
          const x = highestOfReadings(readings, date)
          if (x === null) continue
          const m = perDay.get(date) ?? new Map<string, number>()
          m.set(g.ref, mm(x))
          perDay.set(date, m)
        }
        batch.push(g.ref)
      } catch { progress.liveFailed++ } // not marked done: tried again on the next run
      if (batch.length >= 100) { flush(); console.log(`Live: ${progress.liveDone.length} of ${gauges.length} (${progress.liveFailed} failed), ${((Date.now() - started) / 60000).toFixed(0)} minutes`) }
      await sleep(300)
    }
  }))
  flush()
  if (progress.liveDone.length >= gauges.length) { progress.done = new Date().toISOString(); saveProgress() }
  console.log(`Live: ${progress.liveDone.length} of ${gauges.length} gauges done, ${progress.liveFailed} failed.`)
}

// ---- 3. the archive's missing days, from its 15-minute readings, one gauge at a time ----
let fillComplete = false
if (progress.done && !out()) {
  progress.fillDone ??= []; progress.filled ??= 0; progress.fillFailed ??= 0
  const doneSet = new Set(progress.fillDone)
  const dates: string[] = []
  for (let k = DAYS; k >= 4; k--) dates.push(ymd(now.getTime() - k * 86400e3)) // the last three days are the collector's
  const files = new Map(dates.map((d) => [d, read(d)] as const).filter((x): x is [string, DayFile] => x[1] !== null))
  const changed = new Set<string>()
  const save = () => { for (const d of changed) write(files.get(d)!); changed.clear(); saveProgress() }
  const todo = gauges.filter((g) => g.archive && !doneSet.has(g.ref))
  let next = 0, n = 0
  await Promise.all([0, 1, 2].map(async () => {
    while (next < todo.length && !out()) {
      const g = todo[next++]
      const missing = [...files].filter(([, f]) => f.gauges[g.ref] && f.gauges[g.ref].x === undefined).map(([d]) => d)
      try {
        if (missing.length) {
          const t = await getText(`${HY}/id/measures/${g.archive}-level-i-900-m-qualified/readings.csv?mineq-date=${missing[0]}&maxeq-date=${missing[missing.length - 1]}&_limit=40000`)
          await sleep(300)
          const got = daysFromReadings(t ? parseCsv(t) : [])
          for (const d of missing) {
            const v = got.get(d)
            if (!v) continue
            const f = files.get(d)!
            f.gauges[g.ref] = { ...f.gauges[g.ref], x: mm(v.high) }
            changed.add(d)
            progress.filled!++
          }
        }
        progress.fillDone!.push(g.ref)
      } catch { progress.fillFailed!++ }
      if (++n % 100 === 0) { save(); console.log(`Fill: ${progress.fillDone!.length} gauges, ${progress.filled} days filled, ${progress.fillFailed} failed, ${((Date.now() - started) / 60000).toFixed(0)} minutes`) }
    }
  }))
  save()
  fillComplete = gauges.every((g) => !g.archive || progress.fillDone!.includes(g.ref))
  console.log(`Fill: ${progress.fillDone.length} gauges done, ${progress.filled} days filled, ${progress.fillFailed} failed.`)
}
console.log(fillComplete ? 'All done.' : 'Run again to carry on.')
