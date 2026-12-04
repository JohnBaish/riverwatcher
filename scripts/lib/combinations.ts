// The curated combinations (SPEC §8.5): named groups of areas, each shown like a county, made
// for particular groups of users (John, November 5th 2026). A gauge is in a combination if its
// county (gauges.json, as the county views), its council area (scripts/lib/councils.ts, OS
// Boundary-Line, tidied) or its parliamentary constituency (scripts/lib/constituencies.ts, the
// 2024 boundaries) is listed. A name that matches no gauge stops the build, so a typo can't
// quietly leave an area out. `about` is the "About this combined area" text (John,
// November 30th 2026).

export type CombinationDef = {
  name: string
  counties?: string[]
  councils?: string[]
  constituencies?: string[]
  about: string
  /** The order its counties' flood warnings come in (John, November 30th 2026: a sweep along
   *  the coast from the west and back across the north). Every county its gauges are in must
   *  be named; pageData stops the build otherwise. */
  floodOrder: string[]
}

// The flood sentence changed with placing flood warnings by their outline (drafted for John,
// December 2nd 2026); it was "… if the river gauge nearest to the middle of its flood area is in
// this combined area."
const ENDING = ' A gauge is included if it stands inside one of these areas. A flood alert or warning is included if at least'
  + ' 5 hectares of its flood area lie more than 200 metres inside this combined area (or most of it does, for a very small'
  + ' flood area). One covering more than one county is listed once, under the county with the largest part of its flood area.'

export const COMBINATIONS: CombinationDef[] = [
  {
    name: 'Berks, N Hants, S Oxon',
    councils: [
      'Bracknell Forest', 'Reading', 'Slough', 'West Berkshire', 'Windsor and Maidenhead', 'Wokingham',
      'Basingstoke and Deane', 'South Oxfordshire',
    ],
    about: 'This combined area is made up of all of Berkshire (Bracknell Forest, Reading, Slough, West Berkshire,'
      + ' Windsor and Maidenhead, and Wokingham), the Basingstoke and Deane council area in Hampshire, and the South'
      + ' Oxfordshire council area.' + ENDING,
    floodOrder: ['Hampshire', 'Berkshire', 'Oxfordshire'],
  },
  {
    name: 'S Hants, Dorset, IoW',
    councils: [
      'Eastleigh', 'Fareham', 'Gosport', 'Havant', 'New Forest', 'Winchester', 'City of Portsmouth', 'City of Southampton',
      'Dorset', 'Bournemouth, Christchurch and Poole', 'Isle of Wight',
    ],
    about: 'This combined area is made up of all of Dorset (including Bournemouth, Christchurch and Poole), the Isle of'
      + ' Wight, and eight council areas in Hampshire: Eastleigh, Fareham, Gosport, Havant, New Forest, Winchester,'
      + ' Portsmouth and Southampton.' + ENDING,
    floodOrder: ['Dorset', 'Isle of Wight', 'Hampshire'],
  },
  {
    name: 'Central Southern England',
    counties: ['Berkshire', 'Dorset', 'Hampshire', 'Isle of Wight', 'Oxfordshire', 'West Sussex', 'Wiltshire'],
    councils: ['Guildford', 'Surrey Heath', 'Waverley'],
    constituencies: ['Aylesbury', 'Buckingham and Bletchley', 'Mid Buckinghamshire'],
    about: 'This combined area is made up of: all of Berkshire, Dorset (including Bournemouth, Christchurch and Poole),'
      + ' Hampshire (including Portsmouth and Southampton), the Isle of Wight, Oxfordshire, West Sussex and Wiltshire'
      + ' (including Swindon); the Guildford, Surrey Heath and Waverley council areas in Surrey; and the Aylesbury,'
      + ' Buckingham and Bletchley, and Mid Buckinghamshire parliamentary constituencies in Buckinghamshire (as drawn in'
      + ' 2024).' + ENDING,
    floodOrder: ['Dorset', 'Isle of Wight', 'Hampshire', 'West Sussex', 'Surrey', 'Berkshire', 'Buckinghamshire', 'Oxfordshire', 'Wiltshire'],
  },
]

/** Which gauges a combination takes: the refs, in the gauge list's order. Throws if a listed
 *  name matches no gauge (a typo, or a data file that's out of date). */
export function combinationRefs(
  c: CombinationDef,
  gauges: { ref: string; county: string | null }[],
  councils: Record<string, string>,
  constituencies: Record<string, string> | null,
): string[] {
  const check = (names: string[] | undefined, have: Set<string>, what: string, fix: string) => {
    const missing = (names ?? []).filter((x) => !have.has(x))
    if (missing.length) throw new Error(`${c.name}: no gauge is in the ${what} ${missing.join(', ')} (${fix})`)
  }
  check(c.counties, new Set(gauges.map((g) => g.county ?? '')), 'county', 'check the name against gauges.json')
  check(c.councils, new Set(Object.values(councils)), 'council area', 'run npm run councils')
  if (c.constituencies?.length && !constituencies) throw new Error(`${c.name}: gauge-constituencies.json is missing (run npm run constituencies)`)
  check(c.constituencies, new Set(Object.values(constituencies ?? {})), 'constituency', 'run npm run constituencies')
  const counties = new Set(c.counties), cs = new Set(c.councils), pcs = new Set(c.constituencies)
  return gauges.filter((g) => (g.county !== null && counties.has(g.county)) || cs.has(councils[g.ref])
    || (constituencies !== null && pcs.has(constituencies[g.ref]))).map((g) => g.ref)
}

/** "A and B", "A, B and C"; with ", and" when an item has its own "and" ("Aylesbury,
 *  Buckingham and Bletchley, and Mid Buckinghamshire"). */
function listOf(items: string[]): string {
  if (items.length < 2) return items[0] ?? ''
  const last = items.some((x) => x.includes(' and ')) ? ', and ' : ' and '
  return items.slice(0, -1).join(', ') + last + items[items.length - 1]
}

/** For each county only partly in a combination (some of its gauges are outside it), the line
 *  under its row in the flood list (John, November 30th 2026): "Only Guildford, Surrey Heath and
 *  Waverley are in this combined area." Each listed council area or constituency belongs to the
 *  county most of its gauges are in, so a gauge just over a boundary doesn't add a wrong name. */
export function partCounties(
  c: CombinationDef,
  refs: string[],
  gauges: { ref: string; county: string | null }[],
  councils: Record<string, string>,
  constituencies: Record<string, string> | null,
): Record<string, string> {
  const inIt = new Set(refs)
  const countyOf = (pick: (ref: string) => string | undefined, name: string) => {
    const n = new Map<string, number>()
    for (const g of gauges) if (g.county && pick(g.ref) === name) n.set(g.county, (n.get(g.county) ?? 0) + 1)
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0]
  }
  const out: Record<string, string> = {}
  const counties = [...new Set(gauges.filter((g) => inIt.has(g.ref) && g.county).map((g) => g.county!))]
  for (const county of counties) {
    // A gauge whose council or constituency hasn't been worked out yet (added to the list since
    // `npm run councils` last ran) isn't counted as outside: Bucklebury, new on December 4th 2026,
    // made the whole of Berkshire read as only partly in "Berks, N Hants, S Oxon".
    const known = (r: string) => r in councils && (!c.constituencies?.length || !constituencies || r in constituencies)
    if (gauges.every((g) => g.county !== county || inIt.has(g.ref) || !known(g.ref))) continue
    const cs = (c.councils ?? []).filter((x) => countyOf((r) => councils[r], x) === county).map((x) => x.replace(/^City of /, ''))
    const pcs = (c.constituencies ?? []).filter((x) => constituencies && countyOf((r) => constituencies[r], x) === county)
    const parts = [...cs, ...(pcs.length ? [`the ${listOf(pcs)} constituenc${pcs.length > 1 ? 'ies' : 'y'}`] : [])]
    const many = cs.length + pcs.length > 1
    out[county] = parts.length ? `Only ${listOf(parts)} ${many ? 'are' : 'is'} in this combined area.` : `Only part of ${county} is in this combined area.`
  }
  return out
}
