// The gauge named on a flood card (John, December 2nd 2026).
import meta from 'virtual:riverwatcher/meta'
import type { Flood } from '../../scripts/lib/collect.ts'
import { floodGauge } from './area.ts'
import type { PageGauge } from './pageTypes.ts'
import { chip, type Ctx } from './view.ts'

const ctx: Ctx = { made: meta.made, date: meta.date }

/** The gauge named on a flood card: the gauge, its label ("Very high for early December", copied
 *  from the gauge's own) and its kind (for the stripe's colour), and what tapping its name does,
 *  where it can be shown in this view. */
export type FloodGaugeLine = { g: PageGauge; label: string; kind: string; tap?: () => void }


/** The gauge line for flood cards (John, December 2nd 2026): its label copied from the gauge's own
 *  ("Very high for early December"); its name taps through where `tap` can
 *  show it in this view. */
export function floodGaugeLine(all: PageGauge[], tap: (ref: string) => (() => void) | undefined) {
  return (f: Flood): FloodGaugeLine | null => {
    const g = floodGauge(f, all, meta.date)
    if (!g) return null
    const t = chip(g, ctx).text
    return { g, label: t, kind: chip(g, ctx).kind, tap: tap(g.ref) }
  }
}
