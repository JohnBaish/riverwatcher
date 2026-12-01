// Where a flood area lies, by its outline (John, November 30th and December 2nd 2026; the trial in
// design/flood-outlines-trial/). Each flood area's outline is sampled on a grid (100 m, so each
// point is a hectare; 25 m for small areas). Its main county is the one with the most of its land.
// Another county counts ("Also stretches into …") when at least MIN_HA of its land lies more than
// DEEP_M inside that county: a thin strip along a border is the EA and OS drawing the riverbank
// slightly differently, not a real overlap. A combined area takes the flood area when most of its
// land is inside, or when at least MIN_HA lies more than DEEP_M inside.

export const DEEP_M = 200
export const MIN_HA = 5
export const STEP_M = 100
export const SMALL_STEP_M = 25
/** Fewer points than this at STEP_M: sampled again at SMALL_STEP_M. */
export const SMALL_POINTS = 20

export type Cell = { county: string | null; combos: string[] }
export type Placed = { m: string | null; a?: string[]; c?: string[]; ha: number; g?: string[] }

/** `inside`: the grid cells (column, row) inside the outline; `at`: what's at any cell, inside or
 *  not (the neighbours count too). */
export function placeFromGrid(inside: [number, number][], step: number, at: (i: number, j: number) => Cell): Placed {
  const ha = (step * step) / 10000
  const r = Math.round(DEEP_M / step)
  const ring: [number, number][] = []
  for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) if ((di || dj) && di * di + dj * dj <= r * r) ring.push([di, dj])
  const all = new Map<string, number>(), deep = new Map<string, number>()
  const comboAll = new Map<string, number>(), comboDeep = new Map<string, number>()
  const add = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)
  for (const [i, j] of inside) {
    const c = at(i, j)
    if (c.county) add(all, c.county)
    for (const k of c.combos) add(comboAll, k)
    const around = ring.map(([di, dj]) => at(i + di, j + dj))
    if (c.county && around.every((n) => n.county === c.county)) add(deep, c.county)
    for (const k of c.combos) if (around.every((n) => n.combos.includes(k))) add(comboDeep, k)
  }
  const m = [...all].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0]?.[0] ?? null
  const a = [...deep].filter(([k, n]) => k !== m && n * ha >= MIN_HA).sort((x, y) => (all.get(y[0]) ?? 0) - (all.get(x[0]) ?? 0)).map(([k]) => k)
  const c = [...comboAll].filter(([k, n]) => n * 2 > inside.length || (comboDeep.get(k) ?? 0) * ha >= MIN_HA).map(([k]) => k).sort()
  return { m, ...(a.length ? { a } : {}), ...(c.length ? { c } : {}), ha: Math.round(inside.length * ha * 10) / 10 }
}

/** The grid cells inside rings of [easting, northing] (holes counted by the even-odd rule). */
export function cellsInside(rings: number[][][], step: number): [number, number][] {
  let minY = Infinity, maxY = -Infinity
  for (const r of rings) for (const [, y] of r) { minY = Math.min(minY, y); maxY = Math.max(maxY, y) }
  const out: [number, number][] = []
  for (let j = Math.ceil((minY - step / 2) / step); (j + 0.5) * step < maxY; j++) {
    const y = (j + 0.5) * step
    const xs: number[] = []
    for (const r of rings) for (let k = 0, l = r.length - 1; k < r.length; l = k++) {
      const [x1, y1] = r[k], [x2, y2] = r[l]
      if ((y1 > y) !== (y2 > y)) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
    }
    xs.sort((p, q) => p - q)
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.ceil(xs[k] / step - 0.5); (i + 0.5) * step < xs[k + 1]; i++) out.push([i, j])
  }
  return out
}

/** Gauges inside a flood area's outline, or within GAUGE_MARGIN_M of its edge (some gauges sit just on
 *  it: the trial found 2 to 24 m), as refs in the order given (John, December 2nd 2026). */
export const GAUGE_MARGIN_M = 50
export function gaugesInside(rings: number[][][], gauges: { ref: string; e: number; n: number }[]): string[] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const m = GAUGE_MARGIN_M
  return gauges.filter((g) => {
    if (g.e < x0 - m || g.e > x1 + m || g.n < y0 - m || g.n > y1 + m) return false
    let inside = false, near = false
    for (const r of rings) for (let k = 0, l = r.length - 1; k < r.length; l = k++) {
      const [ax, ay] = r[l], [bx, by] = r[k]
      if ((ay > g.n) !== (by > g.n) && g.e < ax + ((g.n - ay) * (bx - ax)) / (by - ay)) inside = !inside
      const dx = bx - ax, dy = by - ay
      const t = dx || dy ? Math.max(0, Math.min(1, ((g.e - ax) * dx + (g.n - ay) * dy) / (dx * dx + dy * dy))) : 0
      if (Math.hypot(g.e - ax - t * dx, g.n - ay - t * dy) <= m) near = true
    }
    return inside || near
  }).map((g) => g.ref)
}
