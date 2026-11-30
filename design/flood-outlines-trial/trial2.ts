// Trial, part 2 (not part of the site): for each flood area that crosses a county boundary, how
// much land is in each other county (hectares, sampled every 100 m) and how far into it the land
// reaches (a thin strip along the border is a drawing mismatch; a block of land is real). Also an
// SVG map of each, for a look. Usage: node trial2.ts <Boundary-Line> <outlines> <data> <out folder>
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import proj4 from 'proj4'
import { areaOf, readAreas, COUNTY_NAME } from '/home/user/riverwatcher/scripts/lib/areas.ts'
import { distanceTo } from '/home/user/riverwatcher/scripts/lib/shapefile.ts'

const [bl, polyDir, data, outDir] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
proj4.defs('EPSG:27700', '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +towgs84=446.448,-125.157,542.06,0.15,0.247,0.842,-20.489 +units=m +no_defs')
const toBng = proj4('EPSG:4326', 'EPSG:27700')
const areas = readAreas(bl)
const shapeOf = (name: string) => areas.counties.find((s) => (COUNTY_NAME[s.fields.NAME] ?? s.fields.NAME) === name)
const latest = JSON.parse(readFileSync(join(data, 'latest.json'), 'utf8'))
const STEP = 100 // metres: each sample point stands for one hectare

const report: string[] = []
for (const f of latest.floods) {
  const file = join(polyDir, `${f.id}.json`)
  if (!existsSync(file)) continue
  const geo = JSON.parse(readFileSync(file, 'utf8'))
  const rings: number[][][] = []
  for (const ft of geo.features) {
    const g = ft.geometry
    for (const p of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) for (const r of p) rings.push(r.map(([lo, la]: number[]) => toBng.forward([lo, la])))
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const r of rings) for (const [x, y] of r) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y) }
  const pts: { x: number; y: number; c: string }[] = []
  for (let y = Math.ceil(minY / STEP) * STEP + STEP / 2; y < maxY; y += STEP) {
    const xs: number[] = []
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [x1, y1] = r[i], [x2, y2] = r[j]
      if ((y1 > y) !== (y2 > y)) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
    }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] / STEP) * STEP + STEP / 2; x < xs[k + 1]; x += STEP) pts.push({ x, y, c: areaOf(areas, x, y).county ?? '(outside England)' })
  }
  const counts = new Map<string, number>()
  for (const p of pts) counts.set(p.c, (counts.get(p.c) ?? 0) + 1)
  if (counts.size < 2) continue
  const order = [...counts].sort((a, b) => b[1] - a[1])
  const main = order[0][0]
  const lines = [`${f.area}: ${order.map(([c, n]) => `${c} ${n} ha`).join(', ')} (main: ${main})`]
  for (const [c, n] of order.slice(1)) {
    // How far into the other county its land reaches: each point's distance from that county's edge.
    const sh = shapeOf(c)
    const depth = sh ? pts.filter((p) => p.c === c).map((p) => distanceTo(sh, p.x, p.y, 50000) ?? 0).sort((a, b) => a - b) : []
    const max = depth.length ? Math.round(depth[depth.length - 1]) : null
    const med = depth.length ? Math.round(depth[Math.floor(depth.length / 2)]) : null
    const deep = (m: number) => depth.filter((d) => d > m).length
    lines.push(`  ${c}: ${n} ha, reaching up to ${max} m inside (half of it within ${med} m of the border); more than 100 m in: ${deep(100)} ha, more than 200 m in: ${deep(200)} ha`)
  }
  report.push(lines.join('\n'))
  // A small map: the outline, county borders and the sample points by county.
  const pad = 1500, W = 640
  const x0 = minX - pad, y0 = minY - pad, sw = maxX - minX + 2 * pad, sh2 = maxY - minY + 2 * pad, H = Math.round(W * sh2 / sw)
  const sx = (x: number) => ((x - x0) / sw * W).toFixed(1), sy = (y: number) => (H - (y - y0) / sh2 * H).toFixed(1)
  const colours = ['#2b6cb0', '#c05621', '#2f855a', '#805ad5', '#b83280']
  const col = new Map(order.map(([c], i) => [c, colours[i % colours.length]]))
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="background:#fff">`
  for (const s of areas.counties) {
    if (s.box[2] < x0 || s.box[0] > x0 + sw || s.box[3] < y0 || s.box[1] > y0 + sh2) continue
    for (const r of s.rings) {
      if (r.box[2] < x0 || r.box[0] > x0 + sw || r.box[3] < y0 || r.box[1] > y0 + sh2) continue
      let d = ''
      for (let i = 0; i < r.xy.length; i += 2) d += `${i ? 'L' : 'M'}${sx(r.xy[i])},${sy(r.xy[i + 1])}`
      svg += `<path d="${d}" fill="none" stroke="#111" stroke-width="1.5"/>`
    }
  }
  for (const p of pts) svg += `<rect x="${sx(p.x - STEP / 2)}" y="${sy(p.y + STEP / 2)}" width="${Math.max(1, STEP / sw * W).toFixed(1)}" height="${Math.max(1, STEP / sh2 * H).toFixed(1)}" fill="${col.get(p.c)}"/>`
  svg += `<text x="8" y="18" font-family="sans-serif" font-size="13">${f.area}</text>`
  order.forEach(([c, n], i) => { svg += `<rect x="8" y="${28 + i * 18}" width="12" height="12" fill="${col.get(c)}"/><text x="26" y="${39 + i * 18}" font-family="sans-serif" font-size="12">${c}: ${n} ha</text>` })
  svg += '</svg>'
  writeFileSync(join(outDir, `${f.id}.svg`), svg)
}
writeFileSync(join(outDir, 'report.txt'), report.join('\n\n') + '\n')
console.log(report.join('\n\n'))
