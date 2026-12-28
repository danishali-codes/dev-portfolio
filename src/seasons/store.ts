import { useSyncExternalStore } from 'react'
import { activeOn, effectsOf, EVENTS, findSeason, type Active, type EffectId, type SeasonId } from './calendar'

/**
 * The visitor's choice: follow the calendar (`auto`), no effects (`off`), or preview one
 * season whatever the date. Remembered on this device. `?season=halloween` in the address
 * previews a season for that visit only, which is handy for sharing a look.
 */
export type Mode = 'auto' | 'off' | SeasonId

const KEY = 'devportfolio.season'

function fromUrl(): Mode | null {
  try {
    const v = new URLSearchParams(location.search).get('season')
    if (v === 'off' || v === 'auto') return v
    return v && findSeason(v) ? (v as SeasonId) : null
  } catch {
    return null
  }
}

function stored(): Mode {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'off') return 'off'
    if (v && findSeason(v)) return v as SeasonId
  } catch {
    /* private mode */
  }
  return 'auto'
}

let mode: Mode = fromUrl() ?? stored()
const listeners = new Set<() => void>()

export function getMode(): Mode {
  return mode
}

export function setMode(value: Mode) {
  mode = value
  try {
    if (value === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, value)
  } catch {
    /* the choice lasts for this visit */
  }
  listeners.forEach((l) => l())
}

/** What is on right now, after the visitor's choice. */
export function currentActive(now = new Date()): Active {
  if (mode === 'off') return { base: null, events: [] }
  if (mode === 'auto') return activeOn(now)
  const s = findSeason(mode)!
  // Previewing a one-day event shows it over today's weather, the way it would really look.
  return EVENTS.includes(s) ? { base: activeOn(now).base, events: [s] } : { base: s, events: [] }
}

export function currentEffects(now = new Date()): Set<EffectId> {
  return effectsOf(currentActive(now))
}

export function useSeasonMode(): Mode {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => mode,
  )
}
