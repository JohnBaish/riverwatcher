// A day's figures from a gauge's readings, for the day files (SPEC §6.2). Days and hours
// are UTC.

/** Each UTC hour's average reading, per UTC date: 24 values a day, null for an hour with
 *  no reading. `readings` as [time, value]. */
export function hourlyAverages(readings: [string, number][]): Map<string, (number | null)[]> {
  const sums = new Map<string, [number, number][]>()
  for (const [t, v] of readings) {
    const iso = new Date(t).toISOString()
    const date = iso.slice(0, 10), hour = Number(iso.slice(11, 13))
    const day = sums.get(date) ?? Array.from({ length: 24 }, () => [0, 0] as [number, number])
    day[hour][0] += v
    day[hour][1]++
    sums.set(date, day)
  }
  return new Map([...sums].map(([date, day]) => [date, day.map(([s, n]) => (n ? s / n : null))]))
}

/** At least half a day of 15-minute readings to give a day's usual level. */
export const MIN_DAY_READINGS = 48

/** The day's usual level from its readings: the middle of its highest and lowest, as the
 *  archive's (SPEC §4.1), or null with fewer than MIN_DAY_READINGS readings. */
export function usualOfReadings(readings: [string, number][], date: string): number | null {
  const v = readings.filter(([t]) => new Date(t).toISOString().slice(0, 10) === date).map(([, x]) => x)
  if (v.length < MIN_DAY_READINGS) return null
  return (Math.max(...v) + Math.min(...v)) / 2
}

/** A UTC day's highest reading (John, December 2nd 2026: for "Last 12 months", which compares
 *  the latest reading with the highest of the past year, so it needs readings, not each day's
 *  middle). Null with fewer than MIN_DAY_READINGS readings that day. */
export function highestOfReadings(readings: [string, number][], date: string): number | null {
  const v = readings.filter(([t]) => new Date(t).toISOString().slice(0, 10) === date).map(([, x]) => x)
  return v.length < MIN_DAY_READINGS ? null : Math.max(...v)
}

/** Each UTC day's highest and lowest from the archive's 15-minute readings (CSV rows with
 *  dateTime, value and quality), for days with at least MIN_DAY_READINGS good readings.
 *  Readings marked Suspect or Missing are left out, as for the daily figures. */
export function daysFromReadings(rows: Record<string, string>[]): Map<string, { high: number; low: number }> {
  const per = new Map<string, number[]>()
  for (const r of rows) {
    if (r.quality === 'Suspect' || r.quality === 'Missing' || r.value === '' || r.value === undefined) continue
    const v = Number(r.value)
    const t = Date.parse(/Z|[+-]\d\d:?\d\d$/.test(r.dateTime ?? '') ? r.dateTime : `${r.dateTime}Z`)
    if (!Number.isFinite(v) || Number.isNaN(t)) continue
    const date = new Date(t).toISOString().slice(0, 10)
    per.set(date, [...(per.get(date) ?? []), v])
  }
  const out = new Map<string, { high: number; low: number }>()
  for (const [date, v] of per) if (v.length >= MIN_DAY_READINGS) out.set(date, { high: Math.max(...v), low: Math.min(...v) })
  return out
}

/** The smallest jump, in metres, that can make a reading a spike (John, December 1st 2026). */
export const SPIKE_MIN = 0.2

/** Which values in a series are single faulty readings: a value that drops below both its
 *  neighbours by more than the threshold, while the neighbours agree with each other to
 *  within half of it. Only drops: a river can jump up and straight back down within an hour
 *  (the Severn bore at Epney and Gloucester, flashy town brooks), but not the other way
 *  round. Reading's gauge on November 24th 2026: one hour at 5.88 m between 6.79 m and
 *  6.78 m. The threshold is six times the series' typical step, and never less than `min`
 *  (in the series' own units). Nulls are skipped. */
export function spikes(xs: (number | null)[], min: number): Set<number> {
  const idx = xs.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0)
  const steps = idx.slice(1).map((i, k) => Math.abs((xs[i] as number) - (xs[idx[k]] as number))).sort((a, b) => a - b)
  const typical = steps.length ? steps[Math.floor(steps.length / 2)] : 0
  const t = Math.max(min, 6 * typical)
  const out = new Set<number>()
  for (let k = 1; k + 1 < idx.length; k++) {
    const a = xs[idx[k - 1]] as number, x = xs[idx[k]] as number, b = xs[idx[k + 1]] as number
    if (Math.abs(a - b) < t / 2 && a - x > t && b - x > t) out.add(idx[k])
  }
  return out
}

/** A series with its spikes set to null. */
export function withoutSpikes(xs: (number | null)[], min: number): (number | null)[] {
  const s = spikes(xs, min)
  return s.size ? xs.map((x, i) => (s.has(i) ? null : x)) : xs
}

/** A gauge's readings ([time, value] in metres) in time order, with single faulty drops left
 *  out (`spikes`), before the hourly figures and the day's usual level are worked out. */
export function cleanReadings(readings: [string, number][]): [string, number][] {
  const sorted = [...readings].sort((a, b) => Date.parse(a[0]) - Date.parse(b[0]))
  const s = spikes(sorted.map(([, v]) => v), SPIKE_MIN)
  return s.size ? sorted.filter((_, i) => !s.has(i)) : sorted
}
