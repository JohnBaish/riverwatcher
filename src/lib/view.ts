// The postcode view's rules (SPEC §7; stage 3): which gauges are shown, how they're grouped by
// river, and every sentence the page makes from them. Plain functions with no browser
// needed, so `npm run check` tests them (scripts/check-page.ts).

import { timeOfYear, type Word } from '../../scripts/lib/history.ts'
import { capital, clock, dateYear, dayMonth, metres, milesBetween, monthYear, weekday } from './format.ts'
import type { PageGauge } from './pageTypes.ts'
import { countOf, numberWord } from './words.ts'

/** The nearest five within 10 miles (SPEC §7.4). */
export const NEAR_MILES = 10
export const NEAREST = 5
/** No reading for more than six hours: silent (SPEC §3.3; the collector's SILENT_HOURS). */
export const SILENT_MINUTES = 6 * 60

export type Item = { g: PageGauge; miles: number; extra: boolean }

const hasJudgement = (g: PageGauge) => g.j.basis !== 'none'
export const isSilent = (g: PageGauge) => !g.now || g.now.age > SILENT_MINUTES
/** Held by a lock, weir or pumping, and not high just now. */
export const heldSteady = (g: PageGauge) => g.j.basis === 'held' && g.j.word === null
const freeFlowing = (g: PageGauge) => g.held === null && hasJudgement(g)

/** The nearest five within 10 miles: gauges with a judgement first; gauges with no history or
 *  range only make up the numbers, and flat or stuck ones are left out (SPEC §3.7). When
 *  every one is held, the nearest free-flowing gauge within 10 miles is added (SPEC §7.4). */
export function nearestGauges(gauges: PageGauge[], at: [number, number]): Item[] {
  const near = gauges
    .filter((g) => !g.quiet)
    .map((g) => ({ g, miles: milesBetween(at, [g.lat, g.long]), extra: false }))
    .filter((x) => x.miles <= NEAR_MILES)
    .sort((a, b) => a.miles - b.miles)
  const judged = near.filter((x) => hasJudgement(x.g)).slice(0, NEAREST)
  const items = [...judged, ...near.filter((x) => !hasJudgement(x.g)).slice(0, NEAREST - judged.length)].sort((a, b) => a.miles - b.miles)
  if (items.length && items.every((x) => x.g.held !== null)) {
    const free = near.find((x) => freeFlowing(x.g))
    if (free) items.push({ ...free, extra: true })
  }
  return items
}

// ---- grouping by river ----

const key = (name: string) => name.toLowerCase().replace(/^river /, '').trim()
/** "River Thames" → "the Thames"; other names as they are ("Bourne Brook"). */
export const theRiver = (name: string) => (/^River /.test(name) ? `the ${name.replace(/^River /, '')}` : name)

export type Group = {
  name: string
  /** No river name: the group is one gauge, named by the gauge (fresh look 2.4). */
  unnamed: boolean
  items: Item[]
  nearest: number
  extra: boolean
  /** Where this river joins another shown: "Joins the Thames between Caversham Lock and Sonning Lock." */
  joins: string | null
  /** Rivers shown that join this one, and where (distance to the sea, km). */
  inflows: { name: string; km: number }[]
}

/** Grouped by river (nearest river first), each listed upstream to downstream (SPEC §7.4). */
export function riverGroups(items: Item[]): Group[] {
  const by = new Map<string, Group>()
  for (const it of items) {
    const name = it.g.river ?? it.g.name
    // A gauge with no river name gets a group of its own, keyed so it can't merge with a
    // river that happens to share its name.
    const k = it.g.river ? key(name) : `gauge:${it.g.ref}`
    if (!by.has(k)) by.set(k, { name, unnamed: !it.g.river, items: [], nearest: Infinity, extra: false, joins: null, inflows: [] })
    by.get(k)!.items.push(it)
  }
  const groups = [...by.values()]
  for (const gr of groups) {
    // Upstream first (further from the sea), so the list reads the way the water flows.
    gr.items.sort((a, b) => (b.g.toSeaKm ?? 0) - (a.g.toSeaKm ?? 0))
    gr.nearest = Math.min(...gr.items.map((i) => i.miles))
    gr.extra = gr.items.every((i) => i.extra)
  }
  groups.sort((a, b) => Number(a.extra) - Number(b.extra) || a.nearest - b.nearest)
  for (const gr of groups) {
    const j = gr.items.find((i) => i.g.joins)?.g.joins
    if (!j) continue
    const main = groups.find((m) => m !== gr && !m.unnamed && key(m.name) === key(j.river))
    if (!main) continue
    const above = main.items.filter((i) => (i.g.toSeaKm ?? 0) > j.toSeaKm)
    const below = main.items.filter((i) => (i.g.toSeaKm ?? 0) <= j.toSeaKm)
    const a = above[above.length - 1], b = below[0]
    gr.joins = a && b ? `Joins ${theRiver(main.name)} between ${a.g.name} and ${b.g.name}.`
      : a ? `Joins ${theRiver(main.name)} below ${a.g.name}.` : `Joins ${theRiver(main.name)} above ${b.g.name}.`
    main.inflows.push({ name: gr.name, km: j.toSeaKm })
  }
  return groups
}

/** The rivers joining between two rows of a group: "The Kennet joins here". */
export const joinsBetween = (gr: Group, a: Item, b: Item) =>
  gr.inflows.filter((f) => (a.g.toSeaKm ?? 0) > f.km && (b.g.toSeaKm ?? 0) <= f.km).map((f) => `${capital(theRiver(f.name))} joins here`)

// ---- the judgement ----

export type Chip = { text: string; kind: 'very-low' | 'low' | 'normal' | 'high' | 'very-high' | 'held' | 'range' | 'plain' }

const heldBy = (g: PageGauge) => (g.held === 'drain' ? 'pumping' : 'a lock or weir')
const kindOf = (w: Word) => w.replace(' ', '-') as Chip['kind']

/** The words beside each gauge (SPEC §4; the agreed design). */
export function chip(g: PageGauge, c: Ctx): Chip {
  const toy = timeOfYear(c.date)
  if (isSilent(g)) return { text: g.now ? `No reading since ${since(g.now.age, c)}` : 'No reading', kind: 'plain' }
  const j = g.j
  if (j.basis === 'history') return { text: `${capital(j.word)} for ${toy}`, kind: kindOf(j.word) }
  if (j.basis === 'held') return j.word ? { text: `${capital(j.word)} for ${toy}`, kind: kindOf(j.word) } : { text: `Held steady by ${heldBy(g)}`, kind: 'held' }
  if (j.basis === 'typical') return { text: `${capital(j.word)} its normal range`, kind: 'range' }
  return { text: 'No long record to compare.', kind: 'plain' }
}

/** When a reading was: "4.15pm", or "Thursday 4.15pm" before today. `made` is when the
 *  figures were made; `age` the minutes before it. */
export function readingTime(made: string, age: number, date: string): string {
  const t = new Date(Date.parse(made) - age * 60000)
  const sameDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(t) === date
  return sameDay ? clock(t) : `${weekday(t)} ${clock(t)}`
}
/** When the figures were made (ISO) and the UK date they're for. */
export type Ctx = { made: string; date: string }
const since = (age: number, c: Ctx) => readingTime(c.made, age, c.date)

// ---- movement ----

/** Steady: a change that rounds to less than 2 cm (SPEC §7.4; fresh look 3.4, John,
 *  November 2nd: decided on the rounded figure, so "Steady: down 2 cm" can't sit beside
 *  "Down 2 cm"). `ch` in mm. */
export const isSteady = (ch: number) => Math.abs(cmOf(ch)) < 2
/** Whole centimetres from mm, rounding halves away from zero, so up and down match. */
const cmOf = (ch: number) => Math.sign(ch) * Math.round(Math.abs(ch) / 10)

/** "Steady: up 1 cm", "Down 3 cm". Null when unknown. */
export function changeText(ch: number | null): string | null {
  if (ch === null) return null
  const cm = cmOf(ch)
  const dir = cm > 0 ? `up ${cm} cm` : cm < 0 ? `down ${-cm} cm` : 'no change'
  return isSteady(ch) ? `Steady: ${dir}` : capital(dir)
}
/** "up 1 cm" under "Steady" (SPEC §7.4: "Steady", with the figure). */
export const changeFigure = (ch: number) => { const cm = cmOf(ch); return cm > 0 ? `up ${cm} cm` : cm < 0 ? `down ${-cm} cm` : 'no change' }
/** The table's "Last 24 hours": "Steady", "Up 3 cm". */
export const shortChange = (ch: number | null) => (ch === null ? null : isSteady(ch) ? 'Steady' : changeText(ch))

/** "0.26 m at 10.45am. Steady: up 1 cm in the last 24 hours." */
export function figureLine(g: PageGauge, c: Ctx): string | null {
  if (!g.now) return null
  if (isSilent(g)) return `No reading since ${since(g.now.age, c)}. The last was ${metres(g.now.v)}.`
  const ch = changeText(g.now.ch)
  return `${metres(g.now.v)} at ${since(g.now.age, c)}.${ch ? ` ${ch} in the last 24 hours.` : ''}`
}

/** The line under a held gauge's figures (SPEC §7.5; drains drafted for John). */
export function heldNote(g: PageGauge): string | null {
  if (g.held === null) return null
  if (g.held === 'drain') return 'The level in this drain is usually set by pumping, so it rises in very wet weather but doesn’t fall much in dry weather.'
  return 'The level here is held by a weir, so it rises in very wet weather but doesn’t fall much in dry weather.'
}

// ---- the comparisons (SPEC §7.5) ----

export function comparisons(g: PageGauge, c: Ctx): [string, string][] {
  const toy = timeOfYear(c.date)
  const out: [string, string][] = []
  const j = g.j
  if (j.basis === 'history' && g.fromYear && !isSilent(g)) {
    const p = j.percent
    out.push(['This time of year', p >= 50
      ? (p >= 99.5 ? `Higher than on any ${toy} day since ${g.fromYear}.` : `Higher than on ${Math.round(p)}% of ${toy} days since ${g.fromYear}.`)
      : (p <= 0.5 ? `Lower than on any ${toy} day since ${g.fromYear}.` : `Lower than on ${Math.round(100 - p)}% of ${toy} days since ${g.fromYear}.`)])
  }
  if (g.since && !isSilent(g)) out.push(['Since', g.since.year ? `The ${g.since.way} for the time of year since ${g.since.year}.` : `The ${g.since.way} for the time of year since records began in ${g.fromYear}.`])
  // More historical context (John, December 1st 2026; scripts/lib/context.ts).
  if (g.anyTime && !isSilent(g)) {
    const a = g.anyTime
    const when = a.since ? monthYear(a.since) : `records began in ${g.fromYear}`
    out.push(['Any time of year', a.ongoing
      ? `Now at its highest at any time of year since ${when}.`
      : `Its peak on ${dayMonth(a.peak)} was its highest at any time of year since ${when}.`])
  }
  if (g.often && !isSilent(g)) {
    const o = g.often
    out.push(['How often', o.reached
      ? `It has reached this level in only ${numberWord(o.reached)} of the last ${numberWord(o.years)} years. In ${o.reached === 1 ? 'that year' : 'those years'}, it was this high at some point in about ${countOf(o.weeks, 'week')} of the year.`
      : `It hasn’t reached this level in any of the last ${numberWord(o.years)} full years.`])
  }
  if (j.basis === 'typical' && g.typical) out.push(['Normal range', `The Environment Agency gives ${metres(g.typical[0])} to ${metres(g.typical[1])} as this gauge's normal range, all year round. It has no long record to compare with past years.`])
  if (j.basis === 'none') out.push(['No long record', "This gauge has no long record, and the Environment Agency gives no normal range for it, so its level can't be compared with past years."])
  if (g.yearAgo) out.push(['A year ago', g.yearAgo.word ? `${metres(g.yearAgo.v)}, ${g.yearAgo.word} for the time of year.` : `${metres(g.yearAgo.v)}.`])
  if (g.yearHigh && !isSilent(g)) {
    // "Last 12 months" (John, December 2nd 2026): from each day's highest reading.
    const y = g.yearHigh
    const gap = Math.round((y.v - g.now!.v) / 10)
    const on = y.date.slice(0, 4) === c.date.slice(0, 4) ? dayMonth(y.date) : dateYear(y.date)
    out.push(['Last 12 months', gap < 1
      ? 'Now at its highest in the last 12 months.'
      : `Highest ${metres(y.v)}, on ${on}, ${gap >= 100 ? metres(gap * 10) : `${gap}\u00a0cm`} higher than now.`])
  }
  if (g.record) {
    // How far below the record the latest reading is (John, December 1st 2026), worked out from
    // the reading shown, not a daily level.
    const gap = g.now && !isSilent(g) ? Math.round((g.record.v - g.now.v) / 10) : 0
    const below = gap >= 1 ? `, ${gap >= 100 ? metres(gap * 10) : `${gap}\u00a0cm`} higher than now` : ''
    out.push(['Highest on record', `${metres(g.record.v)}, on ${dateYear(g.record.date)}${below}.`])
  }
  if (g.gaps.length) out.push(['History incomplete', g.gaps.map((x) => `No records from ${monthYear(x.from)} to ${x.to ? monthYear(x.to) : 'now'}.`).join(' ')])
  return out
}

// ---- the summary, river by river (SPEC §7.3) ----

const ORDER: Word[] = ['very low', 'low', 'normal', 'high', 'very high']
const spanOf = (ws: Word[]) => {
  const i = ws.map((w) => ORDER.indexOf(w))
  const lo = Math.min(...i), hi = Math.max(...i)
  return lo === hi ? ORDER[lo] : `${ORDER[lo]} to ${ORDER[hi]}`
}
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const heldWords = (gs: PageGauge[]) => {
  const drains = gs.every((g) => g.held === 'drain')
  return drains ? 'pumping' : gs.length > 1 ? 'locks and weirs' : 'a lock or weir'
}

/** How a group is named in a sentence: "the Thames", "Bourne Brook", or for a gauge with
 *  no river name "the gauge at Birmingham Perry Beeches Beeches Road" (fresh look 2.4). */
export const groupName = (gr: Group) => (gr.unnamed ? `the gauge at ${gr.name}` : theRiver(gr.name))

export function riverSentence(gr: Group, c: Ctx): string {
  const toy = timeOfYear(c.date)
  const cap = capital(groupName(gr))
  const live = gr.items.map((i) => i.g).filter((g) => !isSilent(g))
  const free = live.filter((g) => g.j.basis === 'history')
  const highs = live.filter((g) => g.j.basis === 'held' && g.j.word)
  const steady = live.filter(heldSteady)
  const typical = live.filter((g) => g.j.basis === 'typical')
  const wordOf = (g: PageGauge) => (g.j.basis === 'history' || g.j.basis === 'held' ? g.j.word! : null)
  // "at Reading", but not "North Drain … at North Drain".
  const atName = (g: PageGauge) => (gr.unnamed || key(g.name) === key(gr.name) ? '' : ` at ${g.name}`)
  if (free.length) {
    const at = free.length === 1 ? atName(free[0]) : ''
    const also = highs.length ? `, and ${spanOf(highs.map(wordOf) as Word[])} at ${list(highs.map((g) => g.name))}` : ''
    // Words next to each other read as a span ("normal to high"); further apart, each gauge is
    // named, as a span like "very low to very high" reads oddly (John, October 31st, option C).
    const steps = free.map((g) => ORDER.indexOf(wordOf(g)!))
    if (Math.max(...steps) - Math.min(...steps) >= 2) {
      const parts = ORDER.filter((w) => free.some((g) => wordOf(g) === w)).map((w) => `${w} at ${list(free.filter((g) => wordOf(g) === w).map((g) => g.name))}`)
      const joined = parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')}${parts.some((x) => x.includes(' and ')) || parts.length > 2 ? ', and ' : ' and '}${parts[parts.length - 1]}`
      return `${cap} is ${joined}, for ${toy}${also}.`
    }
    return `${cap}${at} is ${spanOf(free.map(wordOf) as Word[])} for ${toy}${also}.`
  }
  if (highs.length) {
    const rest = steady.length ? `, and held steady by ${heldWords(steady)} elsewhere` : ''
    const where = highs.length === 1 ? atName(highs[0]) : ` at ${list(highs.map((g) => g.name))}`
    return `${cap} is ${spanOf(highs.map(wordOf) as Word[])} for ${toy}${where}${rest}.`
  }
  if (steady.length) return `${cap} is held steady by ${heldWords(steady)} here, and isn't high for ${toy}.`
  if (typical.length) {
    const words = [...new Set(typical.map((g) => (g.j.basis === 'typical' ? g.j.word : '')))]
    const at = typical.length === 1 ? atName(typical[0]) : ''
    return words.length === 1 ? `${cap}${at} is ${words[0]} its normal range.` : `${cap} is ${list(typical.map((g) => `${g.j.basis === 'typical' ? g.j.word : ''} its normal range at ${g.name}`))}.`
  }
  return live.length ? `${cap} has no long record to compare with here.` : `${cap} has sent no reading for more than six hours.`
}

/** A group with nothing to say but "held steady here, and isn't high": every reporting gauge
 *  is held steady (none high, none free-flowing, none with only a normal range). */
const onlySteady = (gr: Group) => {
  const live = gr.items.map((i) => i.g).filter((g) => !isSilent(g))
  return live.length > 0 && live.every(heldSteady)
}

/** Several such groups in one sentence (fresh look 3.3, John, November 2nd): "Haverings New
 *  Sewer, the Gores, Rainham Creek and Beam River are held steady by locks or weirs here, and
 *  none is high for early November." */
export function steadySentence(grs: Group[], c: Ctx): string {
  const toy = timeOfYear(c.date)
  const gauges = grs.flatMap((gr) => gr.items.map((i) => i.g).filter((g) => !isSilent(g)))
  const drains = gauges.filter((g) => g.held === 'drain').length
  const by = drains === gauges.length ? 'pumping' : drains ? 'locks, weirs or pumping' : 'locks or weirs'
  const none = grs.length === 2 ? 'neither is' : 'none is'
  return `${capital(list(grs.map(groupName)))} are held steady by ${by} here, and ${none} high for ${toy}.`
}

/** "Near RG4: the Thames is very high … The Kennet is …" */
export function summary(code: string, groups: Group[], c: Ctx): string {
  if (!groups.length) return `There are no river gauges within ${NEAR_MILES} miles of ${code}.`
  const steady = groups.filter(onlySteady)
  const joined = steady.length > 1
  const sentences: string[] = []
  for (const gr of groups) {
    if (joined && onlySteady(gr)) {
      // Said once, where the first of them would have been.
      if (gr === steady[0]) sentences.push(steadySentence(steady, c))
    } else sentences.push(riverSentence(gr, c))
  }
  return `Near ${code}: ` + sentences.map((s, i) => (i === 0 ? s.replace(/^The /, 'the ') : s)).join(' ')
}
