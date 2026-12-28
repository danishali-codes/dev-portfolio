import { describe, expect, it } from 'vitest'
import { activeOn, effectsOf, hijriDate } from './calendar'

const on = (iso: string) => {
  const a = activeOn(new Date(`${iso}T12:00:00`))
  return { base: a.base?.id ?? null, events: a.events.map((e) => e.id) }
}

describe('season calendar', () => {
  it('runs Christmas all December and winter through January', () => {
    expect(on('2026-12-01').base).toBe('christmas')
    expect(on('2026-12-28').base).toBe('christmas')
    expect(on('2027-01-15').base).toBe('winter')
    expect(on('2027-02-01').base).toBe(null)
  })

  it('lays New Year over the snow on 31 December and 1 January', () => {
    expect(on('2026-12-31')).toEqual({ base: 'christmas', events: ['new-year'] })
    expect(on('2027-01-01')).toEqual({ base: 'winter', events: ['new-year'] })
    expect(on('2027-01-02').events).toEqual([])
  })

  it('has summer, Halloween and April Fools on their days', () => {
    expect(on('2027-07-10').base).toBe('summer')
    expect(on('2027-10-31').base).toBe('halloween')
    expect(on('2027-04-01').events).toEqual(['april-fools'])
    expect(on('2027-04-02').events).toEqual([])
  })

  it('finds Ramadan and the Eids from the Hijri calendar, whatever the year', () => {
    // Umm al-Qura: 1 Ramadan 1448 is 8 Feb 2027; 1 Shawwal is 10 Mar 2027.
    expect(hijriDate(new Date('2027-02-10T12:00:00'))).toEqual({ month: 9, day: 3 })
    expect(on('2027-02-20').events).toEqual(['ramadan'])
    expect(on('2027-03-10').events).toEqual(['eid-al-fitr'])
    expect(on('2027-03-14').events).toEqual([])
    // Ramadan reaches January in 2031 (and gets snow with it).
    const jan2031 = on('2031-01-10')
    expect(jan2031.base).toBe('winter')
    expect(jan2031.events).toContain('ramadan')
  })

  it('collects each effect once', () => {
    const fx = effectsOf(activeOn(new Date('2026-12-31T12:00:00')))
    expect([...fx].sort()).toEqual(['fireworks', 'lights', 'snow'])
  })
})
