import { useEffect, useState } from 'react'
import { t } from '../text'

const NEAR = 64 // px from an icon's middle that makes it flinch
const JUMP = 110
const DODGES = 3 // per icon, then it gives up
const HOME_AFTER = 2600

interface Shy {
  dodges: number
  x: number
  y: number
  timer?: ReturnType<typeof setTimeout>
}

/**
 * April Fools: desktop icons scoot away from the mouse. Each one only does it a few times,
 * so the site never stops working, and keyboard and touch users never see it.
 */
export default function Prank() {
  const [caught, setCaught] = useState(false)
  useEffect(() => {
    const shy = new WeakMap<HTMLElement, Shy>()
    const moved = new Set<HTMLElement>()
    let raf = 0
    let last: PointerEvent | null = null
    let gaveUp = false

    const place = (el: HTMLElement, s: Shy) => {
      el.style.transition = 'transform 0.22s cubic-bezier(.3,1.6,.5,1)'
      el.style.transform = s.x || s.y ? `translate(${s.x}px, ${s.y}px)` : ''
    }

    const check = () => {
      raf = 0
      const e = last
      if (!e) return
      for (const el of document.querySelectorAll<HTMLElement>('.desk-icon')) {
        const s = shy.get(el) ?? { dodges: 0, x: 0, y: 0 }
        shy.set(el, s)
        const r = el.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const dx = cx - e.clientX
        const dy = cy - e.clientY
        const d = Math.hypot(dx, dy)
        if (d > NEAR) continue
        if (s.dodges >= DODGES) {
          if (!gaveUp) {
            gaveUp = true
            setCaught(true)
          }
          continue
        }
        s.dodges++
        const ux = d ? dx / d : 1
        const uy = d ? dy / d : 0
        const home = { x: cx - s.x, y: cy - s.y }
        // Away from the cursor, but never off screen.
        const nx = Math.min(innerWidth - 60, Math.max(60, cx + ux * JUMP + (Math.random() - 0.5) * 40))
        const ny = Math.min(innerHeight - 110, Math.max(50, cy + uy * JUMP + (Math.random() - 0.5) * 40))
        s.x = nx - home.x
        s.y = ny - home.y
        place(el, s)
        moved.add(el)
        clearTimeout(s.timer)
        s.timer = setTimeout(() => {
          s.x = s.y = 0
          place(el, s)
        }, HOME_AFTER)
      }
    }

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons) return
      last = e
      if (!raf) raf = requestAnimationFrame(check)
    }
    window.addEventListener('pointermove', move)
    return () => {
      window.removeEventListener('pointermove', move)
      cancelAnimationFrame(raf)
      for (const el of moved) {
        clearTimeout(shy.get(el)?.timer)
        el.style.transform = ''
        el.style.transition = ''
      }
    }
  }, [])

  useEffect(() => {
    if (!caught) return
    const timer = setTimeout(() => setCaught(false), 5000)
    return () => clearTimeout(timer)
  }, [caught])

  return caught ? (
    <p className="season-note" role="status">
      {t('seasons.prank.gave-up')}
    </p>
  ) : null
}
