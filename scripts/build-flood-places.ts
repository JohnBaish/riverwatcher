// `node scripts/build-flood-places.ts <Boundary-Line folder> [<data folder>]`
//
// data/flood-area-places.json: for every EA flood area (about 4,200), its main county, any other
// counties it stretches into and the combined areas it's in, from its outline
// (scripts/lib/floodPlaces.ts). Each outline is fetched once from the EA and not kept. Carries on
// where it stopped (saved every 25 areas); stops itself after RW_MINUTES (default 25). Run again
// when the combined areas change (RW_FRESH=1 starts again), or for flood areas the EA adds.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import proj4 from 'proj4'
import { FM, getText } from './lib/ea.ts'
import { areaOf, readAreas } from './lib/areas.ts'
import { centre, contains } from './lib/shapefile.ts'
import { councilName, councilOf, readCouncils } from './lib/councils.ts'
import { constituencyOf, readConstituencies } from './lib/constituencies.ts'
import { COMBINATIONS } from './lib/combinations.ts'
import { cellsInside, gaugesInside, placeFromGrid, SMALL_POINTS, SMALL_STEP_M, STEP_M, type Cell, type Placed } from './lib/floodPlaces.ts'

const [bl, dataDir = '../riverwatcher-data/data'] = process.argv.slice(2)
if (!bl) throw new Error('Usage: node scripts/build-flood-places.ts <Boundary-Line folder> [<data folder>]')
const MINUTES = Number(process.env.RW_MINUTES ?? 25)
const started = Date.now()
proj4.defs('EPSG:27700', '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +towgs84=446.448,-125.157,542.06,0.15,0.247,0.842,-20.489 +units=m +no_defs')
const toGrid = proj4('EPSG:4326', 'EPSG:27700')

// A county by its council area: much faster than the county outlines (long coastlines), and
// every council area lies in one ceremonial county.
const areas = readAreas(bl), councils = readCouncils(bl), pcons = readConstituencies(bl)
const councilCounty = new Map<string, string | null>()
// A point inside each council area: its middle, or (for an odd shape whose middle falls outside)
// the first point of a grid across its box that's inside.
const inner = (s: (typeof councils)[number]) => {
  const p = centre(s)
  if (contains(s, p.e, p.n)) return p
  const [x0, y0, x1, y1] = s.box
  for (let k = 1; k < 40; k++) for (let i = 0; i <= k; i++) for (let j = 0; j <= k; j++) {
    const e = x0 + ((x1 - x0) * (i + 0.5)) / (k + 1), n = y0 + ((y1 - y0) * (j + 0.5)) / (k + 1)
    if (contains(s, e, n)) return { e, n }
  }
  return p
}
for (const s of councils) { const p = inner(s); councilCounty.set(s.fields.NAME, areaOf(areas, p.e, p.n).county) }
const nameToCounty = new Map<string, string | null>()
for (const s of councils) nameToCounty.set(councilName(s.fields.NAME), councilCounty.get(s.fields.NAME) ?? null)
// Constituencies are only looked up where a combined area names some, in those counties.
const pconCounties = new Set<string>()
if (COMBINATIONS.some((c) => c.constituencies?.length)) {
  const g = JSON.parse(readFileSync(join(dataDir, 'gauges.json'), 'utf8')).gauges as { ref: string; county: string | null }[]
  const pc = JSON.parse(readFileSync(join(dataDir, 'gauge-constituencies.json'), 'utf8')).gauges as Record<string, string>
  const wanted = new Set(COMBINATIONS.flatMap((c) => c.constituencies ?? []))
  for (const x of g) if (x.county && wanted.has(pc[x.ref])) pconCounties.add(x.county)
}

function cellAt(step: number, cache: Map<string, Cell>) {
  return (i: number, j: number): Cell => {
    const k = `${i},${j}`
    const hit = cache.get(k)
    if (hit) return hit
    const x = (i + 0.5) * step, y = (j + 0.5) * step
    const council = councilOf(councils, x, y)
    const county = council ? nameToCounty.get(council) ?? null : null
    const pcon = county && pconCounties.has(county) ? constituencyOf(pcons, x, y) : null
    const combos = COMBINATIONS.filter((c) => (county !== null && !!c.counties?.includes(county)) || (council !== null && !!c.councils?.includes(council))
      || (pcon !== null && !!c.constituencies?.includes(pcon))).map((c) => c.name)
    const cell = { county, combos }
    cache.set(k, cell)
    return cell
  }
}

type Out = { note: string; made: string; done: boolean; areas: Record<string, Placed>; failed: string[] }
const file = join(dataDir, 'flood-area-places.json')
const out: Out = existsSync(file) && !process.env.RW_FRESH ? JSON.parse(readFileSync(file, 'utf8'))
  : { note: '', made: '', done: false, areas: {}, failed: [] }
out.note = "Each EA flood area's main county (m), other counties it stretches into (a: at least 5 hectares more than 200 m inside), combined areas it's in (c), its size in hectares (ha) and the gauges inside it or within 50 m (g), from its outline (scripts/build-flood-places.ts)."
out.failed = []
const save = () => { out.made = new Date().toISOString(); writeFileSync(file, JSON.stringify(out, null, 0).replace(/},"/g, '},\n"') + '\n') }

const list = JSON.parse((await getText(`${FM}/id/floodAreas?_limit=10000`))!).items as { notation: string }[]
// RW_ADD_GAUGES=1: only the gauges inside, for flood areas worked out before they were recorded.
const addGauges = !!process.env.RW_ADD_GAUGES
const ids = list.map((x) => x.notation).filter((id) => (addGauges ? out.areas[id] && !out.areas[id].g : !out.areas[id]))
const allGauges = JSON.parse(readFileSync(join(dataDir, 'gauges.json'), 'utf8')).gauges as { ref: string; e: number; n: number }[]
const only = process.env.RW_ONLY?.split(',')
let n = 0
for (const id of only ?? ids) {
  if ((Date.now() - started) / 60000 > MINUTES) break
  let text: string | null = null
  try { text = await getText(`${FM}/id/floodAreas/${id}/polygon`, 4, 120_000, 15_000) } catch { /* below */ }
  if (!text) { out.failed.push(id); continue }
  const geo = JSON.parse(text) as { features: { geometry: { type: string; coordinates: number[][][] | number[][][][] } }[] }
  const rings: number[][][] = []
  for (const f of geo.features) {
    const g = f.geometry
    const polys = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as number[][][][]
    for (const p of polys) for (const r of p) rings.push(r.map(([lo, la]) => toGrid.forward([lo, la])))
  }
  let step = STEP_M, inside = cellsInside(rings, step)
  if (inside.length < SMALL_POINTS) { step = SMALL_STEP_M; inside = cellsInside(rings, step) }
  if (!inside.length) { out.failed.push(id); continue }
  const g = gaugesInside(rings, allGauges)
  out.areas[id] = { ...(addGauges && out.areas[id] ? out.areas[id] : placeFromGrid(inside, step, cellAt(step, new Map()))), g }
  if (++n % 25 === 0) { save(); console.log(`${n} done, ${Object.keys(out.areas).length} of ${list.length} in all, ${Math.round((Date.now() - started) / 60000)} minutes`) }
}
out.done = list.every((x) => out.areas[x.notation]?.g)
save()
console.log(`${n} this run; ${Object.keys(out.areas).length} of ${list.length} in all; failed ${out.failed.length}; ${out.done ? 'all done' : 'run again to carry on'}.`)
