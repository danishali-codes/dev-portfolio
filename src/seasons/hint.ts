import { useEffect, useState } from 'react'

/**
 * A short note for a season, shown once the visitor first moves or types (so it isn't spent
 * behind the boot screen), then gone after a few seconds.
 */
export function useArrivalHint(ms = 7000) {
  const [state, setState] = useState<'waiting' | 'shown' | 'done'>('waiting')
  useEffect(() => {
    if (state !== 'waiting') return
    const show = () => setState('shown')
    window.addEventListener('pointermove', show, { once: true })
    window.addEventListener('keydown', show, { once: true })
    return () => {
      window.removeEventListener('pointermove', show)
      window.removeEventListener('keydown', show)
    }
  }, [state])
  useEffect(() => {
    if (state !== 'shown') return
    const t = setTimeout(() => setState('done'), ms)
    return () => clearTimeout(t)
  }, [state, ms])
  return state === 'shown'
}
