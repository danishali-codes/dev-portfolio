import { useEffect, useRef, useState } from 'react'
import { t } from '../text'
import { Sky, type Kind } from './fireworks'
import { Heat } from './heat'
import Halloween from './Halloween'
import Lights from './Lights'
import Prank from './Prank'
import { newYear } from './newYear'
import { useArrivalHint } from './hint'
import { Snow } from './snow'
import { currentEffects, getMode, useSeasonMode } from './store'

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Re-check the calendar now and then, so a tab left open over midnight changes season. */
function useToday() {
  const [day, setDay] = useState(() => new Date().toDateString())
  useEffect(() => {
    const id = setInterval(() => setDay(new Date().toDateString()), 60_000)
    return () => clearInterval(id)
  }, [])
  return day
}

function SnowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [note, setNote] = useState<string | null>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const snow = new Snow(ref.current!, {
      still: reducedMotion(),
      onSnowman: (height) => {
        setNote(height >= 3 ? t('seasons.snowman.full') : t('seasons.snowman.two'))
        clearTimeout(timer)
        timer = setTimeout(() => setNote(null), 4000)
      },
    })
    return () => {
      clearTimeout(timer)
      snow.destroy()
    }
  }, [])
  return (
    <>
      <canvas ref={ref} className="season-canvas" aria-hidden="true" />
      {note && (
        <p className="season-note" role="status">
          {note}
        </p>
      )}
    </>
  )
}

/** Fireworks or confetti, with a hint on arrival. Fireworks also go off by themselves at midnight. */
function SkyCanvas({ kind }: { kind: Kind }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const hint = useArrivalHint()
  const skyRef = useRef<Sky | null>(null)
  // Eid opens with a throw of confetti from both corners, once the visitor is there to see it.
  useEffect(() => {
    if (hint && kind === 'confetti' && !reducedMotion()) skyRef.current?.finale(6, 1200)
  }, [hint, kind])
  useEffect(() => {
    const sky = new Sky(ref.current!, kind)
    skyRef.current = sky
    const timers: ReturnType<typeof setTimeout>[] = []
    if (kind === 'fireworks') {
      const ny = newYear()
      const wait = ny ? ny.at - Date.now() : -1
      // Only a midnight still to come; one that has passed already had its show.
      if (ny && wait > 0 && wait < 2 ** 31 - 1) timers.push(setTimeout(() => sky.finale(), wait))
    }
    return () => {
      timers.forEach(clearTimeout)
      sky.destroy()
    }
  }, [kind])
  return (
    <>
      <canvas ref={ref} className="season-canvas" aria-hidden="true" />
      {hint && (
        <p className="season-note" role="status">
          {kind === 'confetti' ? t('seasons.eid.hint') : t('seasons.new-year.hint')}
        </p>
      )}
    </>
  )
}

/** Sweating windows and the odd sandstorm. */
function HeatCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [gust, setGust] = useState(false)
  useEffect(() => {
    if (reducedMotion()) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const heat = new Heat(ref.current!, {
      onGust: () => {
        setGust(true)
        clearTimeout(timer)
        timer = setTimeout(() => setGust(false), 6000)
      },
    })
    // Previewing summer shouldn't mean waiting for the weather.
    const preview = getMode() === 'summer' ? setTimeout(() => heat.gust(), 4500) : undefined
    return () => {
      clearTimeout(timer)
      clearTimeout(preview)
      heat.destroy()
    }
  }, [])
  return (
    <>
      <canvas ref={ref} className="season-canvas" aria-hidden="true" />
      {gust && (
        <p className="season-note" role="status">
          {t('seasons.heat.gust')}
        </p>
      )}
    </>
  )
}

/** Whatever the season (or the visitor's preview) calls for, drawn over the desktop. */
export default function SeasonLayer() {
  // Either changing re-renders, and the effects are worked out again.
  useSeasonMode()
  useToday()
  const fx = currentEffects()
  return (
    <>
      {fx.has('snow') && <SnowCanvas />}
      {fx.has('lights') && <Lights />}
      {fx.has('fireworks') && <SkyCanvas kind="fireworks" />}
      {fx.has('confetti') && <SkyCanvas kind="confetti" />}
      {fx.has('prank') && <Prank />}
      {fx.has('heat') && <HeatCanvas />}
      {fx.has('cobwebs') && <Halloween />}
    </>
  )
}
