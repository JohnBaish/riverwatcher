// The four new comparison rows for every gauge (mock-up only): JSON ref -> rows.
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs'
const D = process.argv[2]
const gauges = JSON.parse(readFileSync(D + '/gauges.json')).gauges
const latest = JSON.parse(readFileSync(D + '/latest.json'))
const today = JSON.parse(readFileSync(D + '/today.json'))
const days = readdirSync(D + '/days').filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(D + '/days/' + f)))
const W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const num = (n) => (n < 10 ? W[n] : String(n))
const m = (v) => (v / 1000).toFixed(2) + ' m'
const cm = (v) => (v >= 1000 ? m(v) : Math.round(v / 10) + ' cm')
const ord = (d) => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th')
const dayMonth = (s) => { const d = new Date(s + 'T12:00Z'); return `${d.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })} ${ord(d.getUTCDate())}` }
const monYear = (s) => new Date(s + 'T12:00Z').toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const weekStart = (y, w) => new Date(Date.UTC(y, 0, 1 + w * 7 + 3)).toISOString().slice(0, 10)
const lastDate = days[days.length - 1].date
const monthsBetween = (a, b) => (new Date(b) - new Date(a)) / (30.44 * 864e5)
const out = {}
for (const g of gauges) {
  const L = latest.gauges[g.ref]; if (!L || L[1] > 360) continue
  const now = L[2] ?? L[0], change = L[3]
  const hf = `${D}/history/${g.ref}.json`; const h = existsSync(hf) ? JSON.parse(readFileSync(hf)) : null
  // daily usual levels, with single odd days left out (2 m or more away from both neighbours that agree)
  let daily = days.map((d) => [d.date, d.gauges[g.ref]?.u]).filter(([, u]) => u != null)
  // today so far, as the middle of today's range (the same measure as every other day)
  const th = (today.gauges[g.ref] ?? []).filter((x) => x != null)
  if (th.length >= 6) daily.push([today.date, Math.round((Math.max(...th) + Math.min(...th)) / 2)])
  daily = daily.filter(([, u], i) => { const a = daily[i - 1]?.[1], b = daily[i + 1]?.[1]; if (a == null || b == null) return true; const typ = Math.max(Math.abs(a - b), 100); return !(Math.abs(u - a) > 4 * typ && Math.abs(u - b) > 4 * typ) })
  const rows = []
  // 1. any time of year, from the fortnight's peak
  const recent = daily.slice(-14)
  if (recent.length >= 10) {
    const peak = recent.reduce((a, b) => (b[1] > a[1] ? b : a))
    const before = daily.filter(([dt]) => dt < recent[0][0] && (!h || dt > h.lastDay))
    let since = null
    for (const [dt, u] of [...before].reverse()) if (u >= peak[1]) { since = dt; break }
    if (!since && h) outer: for (let i = h.weeks.length - 1; i >= 0; i--) for (let w = 51; w >= 0; w--) { const x = h.weeks[i].high[w]; if (x != null && x >= peak[1]) { since = weekStart(h.weeks[i].year, w); break outer } }
    const from = h ? h.fromYear : Number(daily[0][0].slice(0, 4))
    const ongoing = peak[0] >= daily[daily.length - 2][0]
    const when = since ? monYear(since) : `records began in ${from}`
    if ((!since && h) || (since && monthsBetween(since, peak[0]) >= 6)) rows.push(['Any time of year', ongoing ? `Now at its highest at any time of year since ${when}.` : `Its peak on ${dayMonth(peak[0])} was its highest at any time of year since ${when}.`])
  }
  // 2. how often it gets this high (only when that's uncommon)
  if (h) {
    const full = h.weeks.filter((y) => y.high.filter((x) => x != null).length >= 40)
    const reached = full.filter((y) => Math.max(...y.high.filter((x) => x != null)) >= now).length
    if (full.length >= 5 && reached * 2 < full.length) {
      const yrs = full.filter((y) => Math.max(...y.high.filter((x) => x != null)) >= now)
      const wk = yrs.length ? Math.max(1, Math.round(yrs.reduce((s, y) => s + y.high.filter((x) => x != null && x >= now).length, 0) / yrs.length)) : 0
      rows.push(['How often', reached
        ? `It has reached this level in only ${num(reached)} of the last ${num(full.length)} years. In ${reached === 1 ? 'that year' : 'those years'}, it was this high at some point in about ${num(wk)} week${wk === 1 ? '' : 's'} of the year.`
        : `It hasn't reached this level in any of the last ${num(full.length)} full years.`])
    }
  }
  // 3a. last 12 months, by days (the year chart's measure), without a figure, only when 1 says nothing
  const yr12 = daily.slice(-365)
  if (yr12.length > 300 && !rows.some((r) => r[0] === 'Any time of year')) {
    const top = yr12.reduce((a, b) => (b[1] > a[1] ? b : a))
    if (top[0] < yr12[yr12.length - 14][0]) rows.push(['Last 12 months', `Its highest day was ${dayMonth(top[0])}${top[0].slice(0, 4) !== lastDate.slice(0, 4) ? ' ' + top[0].slice(0, 4) : ''}.`])
  }
  // 4. how fast it's rising: hourly readings only go back as far as the day files have them
  if (change != null && change >= 100) {
    const hours = []
    for (const d of days) { const hh = d.gauges[g.ref]?.h; if (hh) for (const x of hh) hours.push([d.date, x]) }
    for (const x of today.gauges[g.ref] ?? []) hours.push([today.date, x])
    if (hours.length > 24 * 14) {
      let lastBig = null
      for (let i = 24; i < hours.length - 72; i++) { const a = hours[i - 24][1], b = hours[i][1]; if (a != null && b != null && b - a >= change) lastBig = hours[i][0] }
      const span = Math.floor(monthsBetween(hours[0][0], lastDate))
      const yr = (d) => (d.slice(0, 4) !== lastDate.slice(0, 4) ? ' ' + d.slice(0, 4) : '')
      const amount = `${Math.round(change / 10)} cm`
      if (!lastBig) rows.push(['Daily rise', span >= 12 ? `${amount}, the biggest in the past year.` : `${amount}, the biggest since ${dayMonth(hours[0][0])}, as far back as Riverwatcher’s hourly figures go.`])
      else if (monthsBetween(lastBig, lastDate) >= 1) rows.push(['Daily rise', `${amount}, the biggest since ${dayMonth(lastBig)}${yr(lastBig)}.`])
    }
  }
  // 3b. distance below the record (added to the existing row)
  if (h && h.record.high.value > L[0]) rows.push(['Record gap', `${cm(h.record.high.value - L[0])} higher than now.`])
  out[g.ref] = { name: g.name, rows, change, held: !!g.held }
}
writeFileSync(process.argv[3], JSON.stringify(out))
const list = Object.values(out)
console.log('any time:', list.filter((x) => x.rows.some((r) => r[0] === 'Any time of year')).length, ' how often:', list.filter((x) => x.rows.some((r) => r[0] === 'How often')).length, ' 12 months:', list.filter((x) => x.rows.some((r) => r[0] === 'Last 12 months')).length, ' rising:', list.filter((x) => x.rows.some((r) => r[0] === 'Rising')).length)
for (const x of list.filter((x) => x.rows.some((r) => r[0] === 'Rising')).sort((a, b) => b.change - a.change).slice(0, 8)) console.log(x.name, JSON.stringify(x.rows))
for (const n of ['Alverstone', 'Reading', 'Warfield', 'Bampton']) console.log(n, JSON.stringify(list.find((x) => x.name === n)?.rows))
