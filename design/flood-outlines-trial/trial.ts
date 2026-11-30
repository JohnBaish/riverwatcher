// Trial (not part of the site): for tonight's flood alerts and warnings, which counties and
// combined areas each flood area's outline covers, against where the nearest-gauge rule puts it.
// Usage: node trial.ts <Boundary-Line folder> <outlines folder> <data folder>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import proj4 from 'proj4'
import { areaOf, readAreas } from '/home/user/riverwatcher/scripts/lib/areas.ts'
import { councilOf, readCouncils } from '/home/user/riverwatcher/scripts/lib/councils.ts'
import { constituencyOf, readConstituencies } from '/home/user/riverwatcher/scripts/lib/constituencies.ts'
import { COMBINATIONS } from '/home/user/riverwatcher/scripts/lib/combinations.ts'

const [bl, polyDir, data] = process.argv.slice(2)
proj4.defs('EPSG:27700', '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +towgs84=446.448,-125.157,542.06,0.15,0.247,0.842,-20.489 +units=m +no_defs')
const toBng = proj4('EPSG:4326', 'EPSG:27700')
const areas = readAreas(bl), councils = readCouncils(bl), pcons = readConstituencies(bl)
const latest = JSON.parse(readFileSync(join(data, 'latest.json'), 'utf8'))
const gauges: { ref: string; county: string | null; region: string | null; lat: number; long: number }[] = JSON.parse(readFileSync(join(data, 'gauges.json'), 'utf8')).gauges
const located = gauges.filter((g) => g.region)
const STEP = 250 // metres between sample points

function nearestCounty(lat: number, long: number): string | null {
  let best = null, d = Infinity
  for (const g of located) { const x = (g.long - long) * Math.cos(lat * Math.PI / 180), y = g.lat - lat, m = x * x + y * y; if (m < d) { d = m; best = g } }
  return best?.county ?? null
}

const inCombo = (c: (typeof COMBINATIONS)[number], county: string | null, council: string | null, pcon: string | null) =>
  (county !== null && !!c.counties?.includes(county)) || (council !== null && !!c.councils?.includes(council)) || (pcon !== null && !!c.constituencies?.includes(pcon))

const out = []
for (const f of latest.floods) {
  const file = join(polyDir, `${f.id}.json`)
  if (!readdirSync(polyDir).includes(`${f.id}.json`)) continue
  const geo = JSON.parse(readFileSync(file, 'utf8'))
  const rings: number[][][] = []
  for (const ft of geo.features) {
    const g = ft.geometry
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
    for (const p of polys) for (const r of p) rings.push(r.map(([lo, la]: number[]) => toBng.forward([lo, la])))
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const r of rings) for (const [x, y] of r) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y) }
  const byCounty = new Map<string, number>(), byCombo = new Map<string, number>()
  let total = 0
  for (let y = Math.ceil(minY / STEP) * STEP + STEP / 2; y < maxY; y += STEP) {
    // Where each edge crosses this row: inside between alternate crossings (even-odd, so holes work).
    const xs: number[] = []
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [x1, y1] = r[i], [x2, y2] = r[j]
      if ((y1 > y) !== (y2 > y)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
    }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k] / STEP) * STEP + STEP / 2; x < xs[k + 1]; x += STEP) {
        total++
        const county = areaOf(areas, x, y).county ?? '(outside England)'
        byCounty.set(county, (byCounty.get(county) ?? 0) + 1)
        const council = councilOf(councils, x, y), pcon = constituencyOf(pcons, x, y)
        for (const c of COMBINATIONS) if (inCombo(c, county, council, pcon)) byCombo.set(c.name, (byCombo.get(c.name) ?? 0) + 1)
      }
    }
  }
  const pct = (n: number) => Math.round((100 * n) / Math.max(total, 1))
  out.push({
    level: f.level, area: f.area, km2: Math.round(total * STEP * STEP / 1e6),
    nearest: nearestCounty(f.lat, f.long),
    counties: [...byCounty].sort((a, b) => b[1] - a[1]).map(([c, n]) => [c, pct(n)]),
    combos: [...byCombo].sort((a, b) => b[1] - a[1]).map(([c, n]) => [c, pct(n)]),
  })
}
writeFileSync('trial-out.json', JSON.stringify(out, null, 1))
for (const o of out) console.log(`${o.level} ${o.area} (${o.km2} km²) | nearest gauge: ${o.nearest} | outline: ${o.counties.map(([c, p]) => `${c} ${p}%`).join(', ')}${o.combos.length ? ' | combined: ' + o.combos.map(([c, p]) => `${c} ${p}%`).join(', ') : ''}`)
