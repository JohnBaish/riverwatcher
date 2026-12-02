// The postcode view (SPEC §7; the agreed design, option B revised): flood warnings, the
// summary river by river, the nearest gauges grouped by river, and the chosen one in detail.

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import meta from 'virtual:riverwatcher/meta'
import { capital, clock, floodAbout, longDate, metres, milesBetween, milesText, placeLine, weekday } from '../lib/format.ts'
import { useParts, type Loaded } from '../lib/load.ts'
import { district } from '../lib/postcode.ts'
import { floodsOldText } from '../lib/freshness.ts'
import type { PageGauge } from '../lib/pageTypes.ts'
import { useIsNarrow } from '../lib/responsive.ts'
import { bandDays, hourly, PERIODS, points, topLineShown, type Point, type Weeks } from '../lib/series.ts'
import {
  chip, comparisons, figureLine, heldNote, isSilent, joinsBetween, NEAR_MILES, nearestGauges, readingTime, riverGroups, shortChange, summary,
  changeFigure, isSteady, type Ctx, type Group, type Item,
} from '../lib/view.ts'
import { Chart, Key } from './Chart.tsx'
import { ShareButton } from './ShareButton.tsx'
import { deliver, shareWords, imageName, makeImage } from '../lib/shareImage.ts'
import { saveChoice } from '../lib/route.ts'
import { countOf, numberWord } from '../lib/words.ts'
import { foldWhere, stretchLine } from '../lib/area.ts'
import { floodGaugeLine, type FloodGaugeLine } from '../lib/floodLine.ts'
import type { Flood } from '../../scripts/lib/collect.ts'

const ctx: Ctx = { made: meta.made, date: meta.date }
const WEEKS_KEY = 'riverwatcher.weeks'

function savedWeeks(): Weeks {
  try {
    const w = Number(localStorage.getItem(WEEKS_KEY))
    return (PERIODS as readonly number[]).includes(w) ? (w as Weeks) : 2
  } catch {
    return 2
  }
}

/** In print only (fresh look 5.1): when the figures were collected, as the top bar isn't printed. */
export function CollectedLine() {
  return <p className="print-only collected">Figures collected at {clock(new Date(meta.made))} on {longDate(new Date(meta.made))}.</p>
}

export function Waiting<T>({ loaded, children }: { loaded: Loaded<T>; children: (value: T) => React.ReactNode }) {
  if (loaded.state === 'ready') return <>{children(loaded.value)}</>
  if (loaded.state === 'loading') return <p className="muted loading">Loading the river levels…</p>
  return (
    <div className="card load-failed" role="alert">
      <p>The river levels couldn't be loaded. Check your connection, then try again.</p>
      <button className="btn btn-secondary" type="button" onClick={() => location.reload()}>Try again</button>
    </div>
  )
}

export function JChip({ g }: { g: PageGauge }) {
  const c = chip(g, ctx)
  if (c.kind === 'plain') return <span className="jplain">{c.text}</span>
  return <span className={`jchip ${c.kind}`}>{c.text}</span>
}

/** The latest reading's time. */
const timeOf = (g: PageGauge) => (g.now ? readingTime(meta.made, g.now.age, meta.date) : '')
const latestPoint = (g: PageGauge): Point | null => (g.now ? [Date.parse(meta.made) - g.now.age * 60000, g.now.v] : null)

/** The two-week line in each row. */
export function Spark({ g, pts }: { g: PageGauge; pts: Point[] }) {
  if (!pts.length) return null
  const W = 120, H = 32, t1 = Date.parse(meta.made), t0 = t1 - 14 * 86400e3
  const all = [...pts, ...(latestPoint(g) ? [latestPoint(g)!] : [])]
  let lo = Math.min(...all.map((p) => p[1])), hi = Math.max(...all.map((p) => p[1]))
  if (g.span) { lo = Math.min(lo, g.span[0]); hi = Math.max(hi, g.span[1]) }
  const pad = (hi - lo) * 0.1 || 20
  lo -= pad; hi += pad
  const x = (t: number) => ((t - t0) / (t1 - t0)) * W, y = (v: number) => 2 + (1 - (v - lo) / (hi - lo)) * (H - 4)
  return <svg className="spark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={`M${pts.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('L')}`} /></svg>
}

function Floods({ at, gauges, shown, onTap, onOther }: { at: [number, number]; gauges: PageGauge[] | null; shown: Set<string>; onTap: (ref: string) => void; onOther: (ref: string) => void }) {
  return <FloodList floods={meta.floods.filter((f) => f.lat !== null && f.long !== null && milesBetween(at, [f.lat, f.long]) <= NEAR_MILES)}
    gaugeOf={gauges ? floodGaugeLine(gauges, (ref) => (shown.has(ref) ? () => onTap(ref) : () => onOther(ref))) : undefined} />
}


/** One flood alert or warning, as a card. */
function FloodCard({ f, line, gauge }: { f: Flood; line?: string | null; gauge?: FloodGaugeLine | null }) {
  const t = f.changed ?? f.raised
  const when = t ? new Date(t) : null
  const today = when && new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(when) === meta.date
  const about = floodAbout(f.about, f.area)
  return (
    <div className={`card alert sev-${f.level}`} role="note">
      <span className="sev">{f.severity}</span>
      <h4>{f.area}</h4>
      {about && <p className="area-about">{about}</p>}
      {line && <p className="area-about area-also">{line}</p>}
      {gauge && (
        // A small panel striped in the gauge's own colour (John, December 2nd 2026, option C).
        // Tapping anywhere on it shows the gauge (John, December 3rd 2026).
        <div className={`flood-gauge${gauge.tap ? ' fg-tap' : ''}`} data-j={gauge.kind}
          {...(gauge.tap ? {
            role: 'button', tabIndex: 0, 'aria-label': `Show ${gauge.g.name}, ${gauge.label.toLowerCase()}`, onClick: gauge.tap,
            onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gauge.tap!() } },
          } : {})}>
          <div className="fg-kicker">A gauge in this area</div>
          <span className="fg-name">{gauge.g.name}</span> · {gauge.label}
        </div>
      )}
      <p>
        {when && <>Issued at {clock(when)} {today ? 'today' : `on ${weekday(when)}`}. </>}
        <a href={`https://check-for-flooding.service.gov.uk/target-area/${encodeURIComponent(f.id)}`} target="_blank" rel="noopener noreferrer">Read it on GOV.UK</a>
      </p>
    </div>
  )
}

/** Which flood cards are folded away, to be opened with a tap (John, November 5th): none in a
 *  postcode view; the flood alerts in a county; the flood warnings and the flood alerts in a
 *  region, England or a combined area. Severe flood warnings are never folded. */
export type FloodFold = 'none' | 'alerts' | 'both'

/** Grouping folded flood warnings by county (John, November 30th 2026), in a combined area, a
 *  region or England: each warning's county, the counties in order, and their shown names. */
export type FloodCounties = {
  of: Map<string, string>; order: string[]; name: (os: string) => string
  /** A county only partly in a combined area: the line under its row (John, November 30th 2026). */
  part?: (os: string) => string | undefined
}


/** The flood warnings given (SPEC §7.2); nothing when there are none, unless the EA's list
 *  couldn't be fetched lately, when a line says how old the list is (even with none in it).
 *  Grouped by county, a folded bar also says where ("In Dorset, Wiltshire and Oxfordshire"),
 *  and opens to a second fold for each county when there's more than one. */
export function FloodList({ floods: near, fold = 'none', counties, here, gaugeOf }: { floods: Flood[]; fold?: FloodFold; counties?: FloodCounties; here?: { county: string; name: (os: string) => string }; gaugeOf?: (f: Flood) => FloodGaugeLine | null }) {
  const old = floodsOldText(meta.floodsAt, meta.made)
  // In an area view, the other counties a flood area reaches (none in a postcode view).
  const card = (f: Flood) => <FloodCard f={f} key={f.id} gauge={gaugeOf?.(f)} line={counties ? stretchLine(f, counties.name) : here ? stretchLine(f, here.name) : null} />
  if (!near.length && !old) return null
  const severe = near.filter((f) => f.level === 1)
  const warnings = near.filter((f) => f.level === 2)
  const alerts = near.filter((f) => f.level === 3)
  const group = (fs: Flood[], folded: boolean, level: number, one: string) => {
    if (!fs.length) return null
    if (!folded) return fs.map(card)
    const groups = counties ? counties.order.map((c) => [c, fs.filter((f) => counties.of.get(f.id) === c)] as const).filter(([, x]) => x.length) : []
    const placed = new Set(groups.flatMap(([, x]) => x))
    const rest = fs.filter((f) => !placed.has(f))
    const part = (c: string) => counties?.part?.(c)
    const shown = (c: string) => counties!.name(c)
    const where = groups.length ? foldWhere(groups.filter(([c]) => !part(c)).map(([c]) => shown(c)), groups.filter(([c]) => part(c)).map(([c]) => shown(c))) : null
    // A second fold for each county when there's more than one, or when one is only partly in
    // the combined area, so its "Only … are in this combined area." line is shown.
    const folds = groups.length > 1 || groups.some(([c]) => part(c))
    return (
      <details className={`flood-fold sev-${level}`}>
        <summary>
          <span className="fold-title">{capital(countOf(fs.length, one))} in force here</span>
          {where && <span className="fold-where">{where}</span>}
        </summary>
        <div className="flood-fold-list">
          {folds
            ? groups.map(([c, x]) => (
              <details className={`county-fold sev-${level}`} key={c}>
                <summary>
                  <span className="county-name">{shown(c)}</span> <span className="county-count">{countOf(x.length, one)}</span>
                  {part(c) && <span className="county-part">{part(c)}</span>}
                </summary>
                <div className="flood-fold-list">{x.map(card)}</div>
              </details>
            ))
            : groups.flatMap(([, x]) => x).map(card)}
          {rest.map(card)}
        </div>
      </details>
    )
  }
  return (
    <section className="warnings">
      {old && <div className="stale floods-old"><p>{old} Check <a href="https://check-for-flooding.service.gov.uk/" target="_blank" rel="noopener noreferrer">GOV.UK</a> for the latest.</p></div>}
      {group(severe, false, 1, 'severe flood warning')}
      {group(warnings, fold === 'both', 2, 'flood warning')}
      {group(alerts, fold !== 'none', 3, 'flood alert')}
      <p className="not-service">Riverwatcher isn't a flood warning service. For warnings, see GOV.UK's Check for flooding or call Floodline on <span className="nowrap">0345 988 1188</span>.</p>
    </section>
  )
}

function GroupCard({ gr, code, nearest, selected, onSelect, narrow, spark, detail }: { gr: Group; code: string; nearest: Item; selected: string; onSelect: (ref: string) => void; narrow: boolean; spark: (g: PageGauge) => Point[]; detail: ReactNode }) {
  const notes = [gr.items.length > 1 ? 'Upstream to downstream' : null, gr.joins, gr.extra ? `Added: the nearest gauge to ${code} not held by a lock or weir.` : null].filter(Boolean) as string[]
  const near = (it: Item) => (it === nearest ? <span className="nearest">Nearest</span> : null)
  // Opened from the band, the band stays in sight at the top, rather than scrolling past it to the row.
  const head = useRef<HTMLDivElement>(null)
  const openFirst = () => {
    onSelect(gr.items[0].g.ref)
    requestAnimationFrame(() => head.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const rows = gr.items.map((it, k) => {
    const between = k > 0 ? joinsBetween(gr, gr.items[k - 1], it) : []
    const g = it.g
    const sel = g.ref === selected
    if (narrow) {
      return (
        <div key={g.ref}>
          {between.map((t) => <div className="b-join" key={t}>{t}</div>)}
          <button type="button" className="b-row" aria-pressed={sel} data-chosen={sel || undefined} onClick={() => onSelect(g.ref)}>
            <span>
              <h4 className="gname">{g.name}{near(it)}</h4>
              <span className="gsub">{g.place && `${placeLine(g.place, true)} · `}{milesText(it.miles)} away</span>
              <span className="b-chip"><JChip g={g} /></span>
            </span>
            <span className="mono b-fig">
              <b>{g.now ? metres(g.now.v) : '–'}</b>
              <span className="note">{g.now && !isSilent(g) ? shortChange(g.now.ch) : ''}</span>
            </span>
          </button>
          {sel && detail}
        </div>
      )
    }
    return [
      ...between.map((t) => <tr className="joins" key={t}><td colSpan={6}>{t}</td></tr>),
      <tr key={g.ref} aria-selected={sel} data-chosen={sel || undefined} tabIndex={0} onClick={() => onSelect(g.ref)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(g.ref) } }}>
        <td><b className={sel ? 'gname-chosen' : undefined}>{g.name}</b>{near(it)}<div className="gsub">{g.place && `${placeLine(g.place, true)} · `}{milesText(it.miles)} away</div></td>
        <td><JChip g={g} /></td>
        <td className="mono"><b>{g.now ? metres(g.now.v) : '–'}</b><div className="note">{timeOf(g)}</div></td>
        <td>{g.now && !isSilent(g) ? <>{shortChange(g.now.ch) ?? '–'}{g.now.ch !== null && isSteady(g.now.ch) && <div className="note">{changeFigure(g.now.ch)}</div>}</> : '–'}</td>
        <td>{g.yearAgo ? <>{metres(g.yearAgo.v)}{g.yearAgo.word && <div className="note">{g.yearAgo.word}</div>}</> : <span className="muted">–</span>}</td>
        <td><Spark g={g} pts={spark(g)} /></td>
      </tr>,
      ...(sel ? [<tr className="detail-row" key={`${g.ref}-detail`}><td colSpan={6}>{detail}</td></tr>] : []),
    ]
  })
  return (
    <div className="card river-group">
      {/* A band across the top, so each river reads as the start of a section (John, November 3rd, option C).
          Tapping it opens the first gauge below it, the most upstream (John, November 5th). */}
      <div className="river-head" ref={head} role="button" tabIndex={0} aria-label={`Show ${gr.items[0].g.name}`}
        onClick={openFirst}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFirst() } }}>
        <div className="card-kicker river-count">{capital(numberWord(gr.items.length))} nearby gauge{gr.items.length === 1 ? '' : 's'}</div>
        <h4>{gr.unnamed ? 'Unnamed watercourse' : gr.name}</h4>{notes.map((n) => <span className="note" key={n}>{n}</span>)}</div>
      {narrow ? <div className="b-rows">{rows}</div> : (
        <table className="table r-table">
          <colgroup><col className="c1" /><col className="c2" /><col className="c3" /><col className="c4" /><col className="c5" /><col className="c6" /></colgroup>
          <thead><tr><th>Gauge</th><th>For the time of year</th><th>Latest</th><th>Last 24 hours</th><th>A year ago</th><th>Two weeks</th></tr></thead>
          <tbody>{rows}</tbody>
        </table>
      )}
    </div>
  )
}


/** The chart and its key, from the part the period needs (keyed by it, so a new part
 *  starts afresh). */
function ChartBlock({ part, g, weeks, narrow }: { part: 'hours' | 'hours42' | 'daily'; g: PageGauge; weeks: Weeks; narrow: boolean }) {
  const loaded = useParts([part])
  if (loaded.state === 'loading') return <p className="muted chart-wait">Loading the chart…</p>
  if (loaded.state === 'failed') return <p className="muted chart-wait">The chart couldn't be loaded. Check your connection, then try again.</p>
  const p = loaded.value[part]
  const pts = points(g, weeks, meta.made, p)
  const bands = bandDays(g, weeks, meta.made, p)
  const latest = latestPoint(g)
  // "Copy chart" / "Share chart" (John, November 9th 2026, as in Refueller): the picture's heading is the gauge's name, with
  // its river and judgement, and the period, beneath (drafted for John).
  const share = () => {
    const about = chip(g, ctx).text.replace(/\.$/, '')
    const period = weeks === 52 ? 'year' : `${numberWord(weeks)} weeks`
    const made = new Date(meta.made)
    const canvas = makeImage({
      g, weeks, made: meta.made, pts, bands, latest, heading: g.name,
      sub: [g.river ? `${g.river} · ${about}` : about, `The level over the last ${period}, to ${clock(made)} on ${longDate(made)}.`],
    })
    // The words sent with it (John, November 17th 2026): "The River Thames at Caversham Lock over the last two weeks, from Riverwatcher."
    const river = !g.river || /^unnamed/i.test(g.river) ? '' : `${/^river /i.test(g.river) ? 'The ' : ''}${g.river} at `
    const text = `${river}${g.name} over the last ${period}, from Riverwatcher.`
    return deliver(canvas, imageName(Date.parse(meta.made)), shareWords(g.name, text.charAt(0).toUpperCase() + text.slice(1)))
  }
  return (
    <>
      <Chart g={g} weeks={weeks} made={meta.made} pts={pts} bands={bands} latest={latest} narrow={narrow} />
      <Key g={g} narrow={narrow} hasBands={bands.length > 0} topLine={topLineShown(g, pts, latest, bands.length > 0)} />
      {pts.length + (latest ? 1 : 0) > 0 && <div className="chart-share" data-noprint><ShareButton what="chart" make={share} /></div>}
    </>
  )
}

/** The chosen gauge in detail. `sub` is the line under its name (river and distance, or
 *  river and county in an area view). */
export function Detail({ g, sub, narrow, inline = false }: { g: PageGauge; sub: string; narrow: boolean; inline?: boolean }) {
  const [weeks, setWeeks] = useState<Weeks>(savedWeeks)
  const part = hourly(weeks) ? (weeks <= 2 ? 'hours' : 'hours42') : 'daily'
  const choose = (w: Weeks) => {
    setWeeks(w)
    try { localStorage.setItem(WEEKS_KEY, String(w)) } catch { /* kept for this visit only */ }
  }
  const fig = figureLine(g, ctx)
  const note = heldNote(g)
  const cmp = comparisons(g, ctx)
  return (
    <div className={`card b-detail${cmp.length ? '' : ' b-detail-one'}${inline ? ' b-detail-inline' : ''}`} id="detail">
      <div>
        {/* Under its own row (John, November 3rd), the name, line and label are already there. */}
        {!inline && <><h4 className="gname">{g.name}</h4><div className="gsub">{sub}</div></>}
        <div className="detail-head">
          {!inline && <p className="headline"><JChip g={g} /></p>}
          {fig && (() => { const m = /^\d+\.\d\d m/.exec(fig)?.[0]; return <p className="figure">{m ? <><b className="mono">{m}</b>{fig.slice(m.length)}</> : fig}</p> })()}
          {note && <p className="held-note">{note}</p>}
        </div>
        <div className="periods-row" data-noprint>
          <span className="muted periods-label">Show the last</span>
          <span className="periods" role="group" aria-label="Period shown">
            {PERIODS.map((w) => <button type="button" key={w} aria-pressed={w === weeks} onClick={() => choose(w)}>{w === 52 ? 'year' : `${w} weeks`}</button>)}
          </span>
        </div>
        <ChartBlock key={part} part={part} g={g} weeks={weeks} narrow={narrow} />
      </div>
      {cmp.length > 0 && <ul className="cmp">{cmp.map(([k, v]) => <li key={k}><span className="k">{k}</span>{v}</li>)}</ul>}
    </div>
  )
}

export function PostcodeView({ code }: { code: string }) {
  const place = district(code)
  const narrow = useIsNarrow(720)
  const loaded = useParts(['gauges', 'hours'])
  const [selected, setSelected] = useState<string | null>(null)
  // A gauge chosen from a flood card that isn't among the nearest: shown on its own, below the
  // flood warnings (John, December 3rd 2026).
  const [floodPick, setFloodPick] = useState<string | null>(null)
  useEffect(() => { if (place) saveChoice({ kind: 'postcode', code }) }, [place, code])
  const at: [number, number] | null = place ? [place.latitude, place.longitude] : null
  const gauges = loaded.state === 'ready' ? loaded.value.gauges : null
  const items = useMemo(() => (gauges && at ? nearestGauges(gauges, at) : []), [gauges, at?.[0], at?.[1]]) // eslint-disable-line
  const groups = useMemo(() => riverGroups(items), [items])

  if (!place || !at) {
    return (
      <div className="card not-found" role="alert">
        <p>{code} isn't a postcode district in England. Riverwatcher covers England only.</p>
        <a className="btn btn-secondary" href="#choose">Choose again</a>
      </div>
    )
  }
  const select = (ref: string) => {
    setSelected(ref)
    // The chosen row to the top, its details just below it (John, November 3rd).
    requestAnimationFrame(() => document.querySelector('[data-chosen]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  return (
    <>
      <div className="card strip">
        <h2>Near {code} ({place.name})</h2>
        <a className="btn btn-secondary" href="#choose" data-noprint>Change</a>
      </div>
      <div className="page-head">
        <div className="card-kicker">River levels nearby, with historical comparisons</div>
        <h2>{longDate(new Date(meta.made))}</h2>
        <CollectedLine />
      </div>
      <Floods at={at} gauges={gauges} shown={new Set(groups.flatMap((gr) => gr.items.map((i) => i.g.ref)))} onTap={select}
        onOther={(ref) => { setFloodPick(ref); requestAnimationFrame(() => document.querySelector('#flood-pick')?.scrollIntoView({ behavior: 'smooth', block: 'start' })) }} />
      <Waiting loaded={loaded}>
        {({ hours }) => {
          const picked = floodPick ? gauges?.find((g) => g.ref === floodPick) ?? null : null
          const pick = picked && (
            <section className="source" id="flood-pick">
              <Detail key={`${picked.ref}-flood`} g={picked} narrow={narrow}
                sub={capital([picked.river, picked.place && placeLine(picked.place, false), picked.county?.replace(/ ceremonial county$/, '')].filter(Boolean).join(' · '))} />
            </section>
          )
          const flat = groups.flatMap((gr) => gr.items)
          if (!flat.length) {
            return <>{pick}<div className="card roundup"><p>{summary(code, groups, ctx)}</p></div></>
          }
          const nearest = flat.reduce((a, b) => (b.miles < a.miles ? b : a))
          const chosen = flat.find((i) => i.g.ref === selected) ?? nearest
          const spark = (g: PageGauge) => points(g, 2, meta.made, hours)
          return (
            <>
              {pick}
              <section className="source">
                <div className="section-head"><h3>Summary</h3></div>
                <div className="card roundup"><p>{summary(code, groups, ctx)}</p></div>
              </section>
              <section className="source">
                <div className="section-head"><h3>The nearest gauges, river by river</h3><span className="note">{narrow ? 'Tap' : 'Choose'} one to see it in detail.</span></div>
                {groups.map((gr) => <GroupCard key={gr.unnamed ? gr.items[0].g.ref : gr.name} gr={gr} code={code} nearest={nearest} selected={chosen.g.ref} onSelect={select} narrow={narrow} spark={spark}
                  detail={<Detail key={chosen.g.ref} g={chosen.g} sub="" narrow={narrow} inline />} />)}
                <p className="data-credit">This uses Environment Agency flood and river level data from the real-time data API (Beta).</p>
              </section>
            </>
          )
        }}
      </Waiting>
    </>
  )
}
