// Fetching from the Environment Agency's two open APIs (Open Government Licence, no key):
// the real-time flood-monitoring API and the Hydrology archive. Both reply with JSON (or
// CSV for bulk readings). A failed request is tried again, a little later each time.

export const FM = 'https://environment.data.gov.uk/flood-monitoring'
export const HY = 'https://environment.data.gov.uk/hydrology'

/** A value the APIs give as one item or a list (or leave out) as a list. */
export const list = <T>(x: T | T[] | null | undefined): T[] => (Array.isArray(x) ? x : x == null ? [] : [x])

/** The last part of an "@id" address: ".../id/measures/2201TH-level-stage-i-15_min-mASD"
 *  gives "2201TH-level-stage-i-15_min-mASD". */
export const lastPart = (id: unknown): string => String(id).split('/').pop() ?? ''

export const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

/** How long to wait before try `i + 1` (in ms). Usually 5, 10, 15 seconds …; but when the
 *  server says "too many requests" (HTTP 429, November 23rd 2026) a minute, then two, or as
 *  long as it asks for in Retry-After (seconds or a date), never more than `slowCapMs`. */
export function retryWait(i: number, status: number | null, retryAfter: string | null, slowCapMs = 120_000, now = Date.now()): number {
  if (status !== 429) return 5000 * i
  let ms = 60_000 * i
  if (retryAfter) {
    const secs = Number(retryAfter)
    const asked = Number.isFinite(secs) ? secs * 1000 : Date.parse(retryAfter) - now
    if (Number.isFinite(asked) && asked > 0) ms = asked
  }
  return Math.min(Math.max(ms, 5000), slowCapMs)
}

/** The body of a GET request, tried up to `tries` times (see retryWait for the waits).
 *  A 404 isn't tried again: it gives null. */
export async function getText(url: string, tries = 4, timeoutMs = 120_000, slowCapMs = 120_000): Promise<string | null> {
  for (let i = 1; ; i++) {
    let status: number | null = null
    let retryAfter: string | null = null
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) })
      if (r.status === 404) return null
      if (!r.ok) {
        status = r.status
        retryAfter = r.headers.get('retry-after')
        throw new Error(`HTTP ${r.status}`)
      }
      return await r.text()
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${(e as Error).message}`)
      const wait = retryWait(i, status, retryAfter, slowCapMs)
      if (status === 429) console.log(`::warning::The Environment Agency asked us to slow down (HTTP 429); trying again in ${Math.round(wait / 1000)} seconds.`)
      await sleep(wait)
    }
  }
}

export async function getJson<T = unknown>(url: string, tries?: number, timeoutMs?: number): Promise<T | null> {
  const t = await getText(url, tries, timeoutMs)
  return t === null ? null : (JSON.parse(t) as T)
}

/** The rows of a CSV reply, as objects keyed by the header row. The EA quotes every cell;
 *  none of the cells used here contains a comma inside quotes, but quoted commas are kept. */
export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter(Boolean)
  const cells = (line: string) => {
    const out: string[] = []
    let cur = '', q = false
    for (const ch of line) {
      if (ch === '"') q = !q
      else if (ch === ',' && !q) { out.push(cur); cur = '' }
      else cur += ch
    }
    out.push(cur)
    return out
  }
  const head = cells(lines[0] ?? '')
  return lines.slice(1).map((l) => Object.fromEntries(cells(l).map((c, i) => [head[i], c])))
}
