import { readFileSync, readdirSync, existsSync } from 'node:fs'
const D = process.argv[2], names = process.argv.slice(3)
const gauges = JSON.parse(readFileSync(D + '/gauges.json')).gauges
const latest = JSON.parse(readFileSync(D + '/latest.json'))
const days = readdirSync(D + '/days').filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(D + '/days/' + f)))
const m = (v) => (v / 1000).toFixed(2) + ' m'
const mon = (y, w) => new Date(Date.UTC(y, 0, 1 + w * 7 + 3)).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
for (const name of names) {
  const g = gauges.find((x) => x.name === name); const h = JSON.parse(readFileSync(`${D}/history/${g.ref}.json`))
  const now = latest.gauges[g.ref][2]
  const daily = days.map((d) => [d.date, d.gauges[g.ref]?.u]).filter(([, u]) => u != null)
  const recent = daily.slice(-14), older = daily.slice(0, -14).filter(([dt]) => dt > h.lastDay)
  const peak = recent.reduce((a, b) => (b[1] > a[1] ? b : a))
  const trough = recent.reduce((a, b) => (b[1] < a[1] ? b : a))
  const since = (test) => {
    for (const [dt, u] of [...older].reverse()) if (test(u, 'd')) return new Date(dt).toLocaleString('en-GB', { month: 'long', year: 'numeric' })
    for (let i = h.weeks.length - 1; i >= 0; i--) for (let w = 51; w >= 0; w--) { const y = h.weeks[i]; if (y.year * 100 + w > Number(h.lastDay.slice(0, 4)) * 100 + 52) continue; if (test(null, w, y)) return mon(y.year, w) }
    return null
  }
  const hiS = since((u, w, y) => (u != null ? u >= peak[1] : y.high[w] != null && y.high[w] >= peak[1]))
  const loS = since((u, w, y) => (u != null ? u <= trough[1] : y.low[w] != null && y.low[w] <= trough[1]))
  console.log(`${name}: now ${m(now)}; fortnight's peak ${m(peak[1])} on ${peak[0]} -> highest at any time of year since ${hiS ?? 'records began in ' + h.fromYear}; fortnight's lowest ${m(trough[1])} on ${trough[0]} -> lowest since ${loS ?? 'records began'}`)
}
