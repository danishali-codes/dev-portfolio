import { getMode } from './store'

/** How long the preview (`season new-year`) counts down before its pretend midnight. */
const PREVIEW_MS = 15_000

let previewAt: number | null = null

/**
 * The midnight the New Year countdown is aiming for, and the year it starts. On 31 December
 * that's tonight; on 1 January it's the midnight just gone, so the clock can say Happy New Year.
 * While previewing it is a pretend midnight a few seconds away. Null on any other day.
 */
export function newYear(now = new Date()): { at: number; year: number } | null {
  const mode = getMode()
  if (mode !== 'new-year') previewAt = null
  if (mode === 'off') return null
  if (mode === 'new-year') {
    previewAt ??= now.getTime() + PREVIEW_MS
    return { at: previewAt, year: now.getFullYear() + 1 }
  }
  if (mode !== 'auto') return null
  const m = now.getMonth()
  const d = now.getDate()
  if (m === 11 && d === 31) return { at: new Date(now.getFullYear() + 1, 0, 1).getTime(), year: now.getFullYear() + 1 }
  if (m === 0 && d === 1) return { at: new Date(now.getFullYear(), 0, 1).getTime(), year: now.getFullYear() }
  return null
}

/** "5h 12m", "12m", or "42s" in the last minute. */
export function timeLeft(ms: number): string {
  const s = Math.ceil(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.ceil(s / 60)
  const h = Math.floor(m / 60)
  return h ? `${h}h ${m % 60}m` : `${m}m`
}
