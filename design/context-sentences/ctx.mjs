import { readFileSync, readdirSync, existsSync } from 'node:fs'
const D = process.argv[2], names = process.argv.slice(3)
const gauges = JSON.parse(readFileSync(D + '/gauges.json')).gauges
const latest = JSON.parse(readFileSync(D + '/latest.json'))
const dayFiles = readdirSync(D + '/days').filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort()
const days = dayFiles.map((f) => JSON.parse(readFileSync(D + '/days/' + f)))
const m = (v) => (v / 1000).toFixed(2) + ' m'
const weekDate = (y, w) => new Date(Date.UTC(y, 0, 1 + w * 7)).toISOString().slice(0, 10)
for (const name of names) {
  const g = gauges.find((x) => x.name === name); if (!g) { console.log('no', name); continue }
  const hf = `${D}/history/${g.ref}.json`; if (!existsSync(hf)) { console.log('no history', name); continue }
  const h = JSON.parse(readFileSync(hf)); const L = latest.gauges[g.ref]; const now = L[2] ?? L[0]
  // daily usual levels: history weeks up to lastDay, then day files after it
  const after = days.filter((d) => d.date > h.lastDay).map((d) => [d.date, d.gauges[g.ref]?.u]).filter(([, u]) => u != null)
  // 1. highest/lowest at any time of year since
  let hiSince = null, loSince = null
  for (const [dt, u] of [...after].reverse()) { if (hiSince === null && u >= now) hiSince = dt; if (loSince === null && u <= now) loSince = dt }
  for (let i = h.weeks.length - 1; i >= 0 && (hiSince === null || loSince === null); i--) for (let w = 51; w >= 0; w--) {
    const hi = h.weeks[i].high[w], lo = h.weeks[i].low[w]
    if (hiSince === null && hi != null && hi >= now) hiSince = weekDate(h.weeks[i].year, w)
    if (loSince === null && lo != null && lo <= now) loSince = weekDate(h.weeks[i].year, w)
  }
  // 2. how many years reached this level at some point
  const yearsFull = h.weeks.filter((y) => y.high.filter((x) => x != null).length >= 40)
  const reached = yearsFull.filter((y) => Math.max(...y.high.filter((x) => x != null)) >= now).length
  // 3. weeks a year at or above this level (average over full years)
  const wk = yearsFull.reduce((s, y) => s + y.high.filter((x) => x != null && x >= now).length, 0) / yearsFull.length
  // 4. highest in the last 12 months (day files)
  const last365 = days.slice(-365).map((d) => [d.date, d.gauges[g.ref]?.u]).filter(([, u]) => u != null)
  const peak = last365.reduce((a, b) => (b[1] > a[1] ? b : a), [null, -Infinity])
  console.log(`\n${name} (${g.river}): now ${m(now)} (24-hour average); record ${m(h.record.high.value)} on ${h.record.high.date}; from ${h.fromYear}, ${yearsFull.length} full years`)
  console.log(`  1. highest at any time of year since: ${hiSince ?? 'never (higher than the record)'} | lowest at any time of year since: ${loSince ?? 'never'}`)
  console.log(`  2. reached this level at some point in ${reached} of ${yearsFull.length} full years`)
  console.log(`  3. at or above this level in about ${wk.toFixed(1)} weeks a year on average`)
  console.log(`  4. highest in the last 12 months: ${m(peak[1])} on ${peak[0]} (${now >= peak[1] ? 'now higher' : m(peak[1] - now) + ' above now'})`)
  console.log(`  5. ${m(h.record.high.value - now)} below the record`)
}
