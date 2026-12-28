/**
 * Which seasonal theme the site is in on a given day.
 *
 * Two layers, so overlapping dates don't fight:
 *  - a *base* season sets the weather for a stretch of weeks (December's snow, October's
 *    Halloween). At most one is active: the first match in BASES wins.
 *  - *events* are short days laid on top of whatever the base is (New Year's fireworks over
 *    the January snow, Ramadan lanterns in whichever month Ramadan falls). Any number
 *    can be active at once.
 *
 * Fixed dates use the visitor's own calendar day. Ramadan and the Eids move about 11 days
 * earlier every year, so they are read from the Umm al-Qura Hijri calendar (the one the UAE
 * uses) through Intl, with no table of dates to keep up to date.
 *
 * Adding a theme later is one entry below plus its effects in effects.ts.
 */

export type SeasonId =
  | 'christmas'
  | 'winter'
  | 'summer'
  | 'halloween'
  | 'new-year'
  | 'ramadan'
  | 'eid-al-fitr'
  | 'eid-al-adha'
  | 'april-fools'

/** A visual effect a season turns on. Only `snow` is built so far. */
export type EffectId = 'snow' | 'lights' | 'fireworks' | 'lanterns' | 'prank' | 'heat' | 'cobwebs' | 'confetti'

type MonthDay = readonly [month: number, day: number]

export type When =
  /** Gregorian days, inclusive. `to` before `from` wraps over New Year. */
  | { from: MonthDay; to: MonthDay }
  /** Days of a Hijri month (1 = Muharram … 9 = Ramadan … 12 = Dhu al-Hijjah), inclusive. */
  | { hijri: number; from?: number; to?: number }

export interface Season {
  id: SeasonId
  when: When
  effects: EffectId[]
}

/** Weather for weeks at a time. Order matters: the first match is the base. */
export const BASES: Season[] = [
  { id: 'christmas', when: { from: [12, 1], to: [12, 31] }, effects: ['snow', 'lights'] },
  { id: 'winter', when: { from: [1, 1], to: [1, 31] }, effects: ['snow'] },
  { id: 'summer', when: { from: [6, 1], to: [8, 31] }, effects: ['heat'] },
  { id: 'halloween', when: { from: [10, 1], to: [10, 31] }, effects: ['cobwebs'] },
]

/** Short days on top of the base. All that match are on. */
export const EVENTS: Season[] = [
  { id: 'new-year', when: { from: [12, 31], to: [1, 1] }, effects: ['fireworks'] },
  { id: 'ramadan', when: { hijri: 9 }, effects: ['lanterns'] },
  { id: 'eid-al-fitr', when: { hijri: 10, from: 1, to: 3 }, effects: ['lanterns', 'confetti'] },
  { id: 'eid-al-adha', when: { hijri: 12, from: 10, to: 13 }, effects: ['lanterns', 'confetti'] },
  { id: 'april-fools', when: { from: [4, 1], to: [4, 1] }, effects: ['prank'] },
]

export const SEASONS: Season[] = [...BASES, ...EVENTS]

export function findSeason(id: string): Season | undefined {
  return SEASONS.find((s) => s.id === id)
}

let hijriFormat: Intl.DateTimeFormat | null | undefined

/** The Hijri month and day for a date, or null where the browser has no Islamic calendar. */
export function hijriDate(d: Date): { month: number; day: number } | null {
  if (hijriFormat === undefined) {
    try {
      hijriFormat = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' })
      // Some engines fall back to the Gregorian calendar without saying so.
      if (hijriFormat.resolvedOptions().calendar !== 'islamic-umalqura') hijriFormat = null
    } catch {
      hijriFormat = null
    }
  }
  if (!hijriFormat) return null
  const parts = hijriFormat.formatToParts(d)
  const num = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const month = num('month')
  const day = num('day')
  return Number.isFinite(month) && Number.isFinite(day) ? { month, day } : null
}

function inRange(m: number, d: number, from: MonthDay, to: MonthDay) {
  const v = m * 100 + d
  const a = from[0] * 100 + from[1]
  const b = to[0] * 100 + to[1]
  return a <= b ? v >= a && v <= b : v >= a || v <= b
}

export function matches(when: When, date: Date): boolean {
  if ('hijri' in when) {
    const h = hijriDate(date)
    if (!h || h.month !== when.hijri) return false
    return h.day >= (when.from ?? 1) && h.day <= (when.to ?? 30)
  }
  return inRange(date.getMonth() + 1, date.getDate(), when.from, when.to)
}

export interface Active {
  base: Season | null
  events: Season[]
}

/** The base season and the events on for a day. */
export function activeOn(date: Date): Active {
  return {
    base: BASES.find((s) => matches(s.when, date)) ?? null,
    events: EVENTS.filter((s) => matches(s.when, date)),
  }
}

/** Every effect that should run: the base's and each event's, once each. */
export function effectsOf(active: Active): Set<EffectId> {
  return new Set([...(active.base?.effects ?? []), ...active.events.flatMap((e) => e.effects)])
}
