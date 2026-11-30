// `npm run constituencies <Boundary-Line folder> [<data folder>]`: each gauge's parliamentary
// constituency (scripts/lib/constituencies.ts) into data/gauge-constituencies.json beside the
// gauge list, for the curated combinations (SPEC §8.5). Run again after `npm run gauges`, so
// new gauges get theirs. OS Boundary-Line comes from api.os.uk (ESRI Shapefile, GB); the
// download isn't kept.

import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { constituencyOf, readConstituencies } from './lib/constituencies.ts'
import { COMBINATIONS } from './lib/combinations.ts'
import { dataDir } from './lib/pageData.ts'

const blDir = process.argv[2]
if (!blDir) throw new Error('Usage: node scripts/build-constituencies.ts <Boundary-Line folder> [<data folder>]')
const data = resolve(process.argv[3] ?? dataDir())
const shapes = readConstituencies(blDir)
type G = { ref: string; name: string; e: number; n: number }
const gauges = (JSON.parse(readFileSync(join(data, 'gauges.json'), 'utf8')) as { gauges: G[] }).gauges

const out: Record<string, string> = {}
for (const g of gauges) {
  const c = constituencyOf(shapes, g.e, g.n)
  if (c) out[g.ref] = c
}
const names = new Set(Object.values(out))
for (const combo of COMBINATIONS) for (const c of combo.constituencies ?? []) {
  if (!names.has(c)) throw new Error(`No gauge is in "${c}" (${combo.name}). Similar names: ${[...new Set(shapes.map((s) => s.fields.NAME))].filter((n) => n.includes(c.split(' ')[0])).join('; ')}`)
}
writeFileSync(join(data, 'gauge-constituencies.json'), JSON.stringify({
  note: "Each gauge's parliamentary constituency (2024 boundaries), from OS Boundary-Line. Made by scripts/build-constituencies.ts in JohnBaish/riverwatcher.",
  made: new Date().toISOString().slice(0, 10), gauges: out,
}) + '\n')
console.log(`${Object.keys(out).length} of ${gauges.length} gauges have a constituency.`)
for (const combo of COMBINATIONS) for (const c of combo.constituencies ?? []) {
  console.log(`  ${combo.name}: ${c}: ${gauges.filter((g) => out[g.ref] === c).length} gauges`)
}
