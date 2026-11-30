// Each gauge's parliamentary constituency (the 2024 boundaries), from OS Boundary-Line's
// westminster_const_region layer (ESRI Shapefile download, Open Government Licence; not kept
// in the repo), for the curated combinations (SPEC §8.5; John, November 30th 2026). A point
// just off the coast takes the constituency within 2 km, as the counties and councils do.

import { join } from 'node:path'
import { COAST_M } from './areas.ts'
import { contains, distanceTo, readShapes, type Shape } from './shapefile.ts'

/** OS's name without its bookkeeping: "Aylesbury Co Const" → "Aylesbury",
 *  "Reading Central Boro Const" → "Reading Central". */
export function constituencyName(os: string): string {
  return os.replace(/ (Co|Boro) Const$/, '').trim()
}

export function readConstituencies(boundaryLineDir: string): Shape[] {
  return readShapes(join(boundaryLineDir, 'Data/GB/westminster_const_region'))
}

export function constituencyOf(shapes: Shape[], e: number, n: number): string | null {
  const hit = shapes.find((s) => contains(s, e, n))
  if (hit) return constituencyName(hit.fields.NAME)
  let best: { s: Shape; d: number } | null = null
  for (const s of shapes) {
    const d = distanceTo(s, e, n, COAST_M)
    if (d !== null && (!best || d < best.d)) best = { s, d }
  }
  return best ? constituencyName(best.s.fields.NAME) : null
}
