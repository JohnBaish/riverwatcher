import { readFileSync, existsSync } from 'node:fs'
import proj4 from 'proj4'
proj4.defs('EPSG:27700', '+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +towgs84=446.448,-125.157,542.06,0.15,0.247,0.842,-20.489 +units=m +no_defs')
const to = proj4('EPSG:4326', 'EPSG:27700')
const [polyDir, data] = process.argv.slice(2)
const latest = JSON.parse(readFileSync(data + '/latest.json'))
const gauges = JSON.parse(readFileSync(data + '/gauges.json')).gauges.filter((g) => g.region)
const quiet = JSON.parse(readFileSync(data + '/quiet.json')).gauges
let withNone = 0
for (const f of latest.floods) {
  const p = `${polyDir}/${f.id}.json`; if (!existsSync(p)) continue
  const rings = []
  for (const ft of JSON.parse(readFileSync(p)).features) for (const poly of ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates) for (const r of poly) rings.push(r.map(([lo, la]) => to.forward([lo, la])))
  const inside = (x, y) => { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c }
  const dist = (x, y) => { let b = Infinity; for (const r of rings) for (let i = 1; i < r.length; i++) { const [ax, ay] = r[i - 1], dx = r[i][0] - ax, dy = r[i][1] - ay, t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0; b = Math.min(b, Math.hypot(x - ax - t * dx, y - ay - t * dy)) } return b }
  const res = []
  for (const g of gauges) { if (quiet[g.ref]) continue; const d = inside(g.e, g.n) ? 0 : dist(g.e, g.n); if (d <= 250) res.push([g.name, g.river, Math.round(d)]) }
  const inn = res.filter((r) => r[2] === 0), near = res.filter((r) => r[2] > 0)
  if (!inn.length) withNone++
  console.log(`${f.level} ${f.area}: ${inn.length} inside${near.length ? `, ${near.length} within 250 m` : ''} | ${inn.slice(0, 6).map((r) => r[0]).join(', ')}${inn.length > 6 ? ', …' : ''}${near.length ? ' | near: ' + near.slice(0, 3).map((r) => `${r[0]} ${r[2]} m`).join(', ') : ''}`)
}
console.log('with no gauge inside:', withNone)
