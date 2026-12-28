/**
 * Fireworks (New Year) and confetti (Eid), on one canvas above the windows.
 *
 * Click any empty part of the desktop to launch one where you clicked. `finale()` sets off
 * a burst of them, which the New Year countdown calls at midnight.
 */

const PALETTE = ['#ff4f00', '#f6c445', '#5fbf8f', '#6f95ec', '#e98bb6', '#ffffff']
const GRAVITY = 260
const MAX = 2400

/** Clicks on these belong to the site, not the sky. */
const BUSY = '.win, .desk-icon, .taskbar, button, a, input, textarea, .now-note, .guest-note, .ctx-menu, .start-menu, .calendar, [role="dialog"]'

interface Rocket {
  x: number
  y: number
  tx: number
  ty: number
  vy: number
  color: string
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  color: string
  /** Confetti: a little card that tumbles. */
  paper: boolean
  spin: number
  size: number
}

export type Kind = 'fireworks' | 'confetti'

export class Sky {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private kind: Kind
  private rockets: Rocket[] = []
  private sparks: Spark[] = []
  private raf = 0
  private last = 0
  private dpr = 1
  private timers: ReturnType<typeof setTimeout>[] = []

  constructor(canvas: HTMLCanvasElement, kind: Kind) {
    this.canvas = canvas
    this.kind = kind
    this.ctx = canvas.getContext('2d')!
    this.resize()
    window.addEventListener('resize', this.resize)
    window.addEventListener('pointerdown', this.down)
    this.raf = requestAnimationFrame(this.tick)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.timers.forEach(clearTimeout)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointerdown', this.down)
  }

  private resize = () => {
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(innerWidth * this.dpr)
    this.canvas.height = Math.round(innerHeight * this.dpr)
  }

  private down = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element | null)?.closest?.(BUSY)) return
    this.launch(e.clientX, e.clientY)
  }

  /** A firework that bursts at (x, y), or a handful of confetti thrown from there. */
  launch(x: number, y: number, color = PALETTE[Math.floor(Math.random() * PALETTE.length)]) {
    if (this.kind === 'confetti') return this.throwConfetti(x, y, 70)
    this.rockets.push({ x: x + (Math.random() - 0.5) * 40, y: innerHeight - 40, tx: x, ty: y, vy: -Math.max(520, (innerHeight - y) * 1.6), color })
  }

  /** Lots at once, spread over a few seconds. */
  finale(count = 24, over = 7000) {
    for (let i = 0; i < count; i++) {
      this.timers.push(
        setTimeout(() => {
          if (this.kind === 'confetti') {
            const left = i % 2 === 0
            return this.throwConfetti(left ? 0 : innerWidth, innerHeight * 0.75, 60, left ? 1 : -1)
          }
          this.launch(innerWidth * (0.1 + Math.random() * 0.8), innerHeight * (0.12 + Math.random() * 0.35))
        }, (i / count) * over + Math.random() * 300),
      )
    }
  }

  private burst(x: number, y: number, color: string) {
    const n = 70
    const second = PALETTE[Math.floor(Math.random() * PALETTE.length)]
    for (let i = 0; i < n && this.sparks.length < MAX; i++) {
      const a = (i / n) * Math.PI * 2
      const v = 120 + Math.random() * 140
      const max = 1.1 + Math.random() * 0.7
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color: i % 3 ? color : second, paper: false, spin: 0, size: 2.2 })
    }
  }

  private throwConfetti(x: number, y: number, n: number, dir = 0) {
    for (let i = 0; i < n && this.sparks.length < MAX; i++) {
      const a = dir ? -Math.PI / 2 + dir * (0.35 + Math.random() * 0.6) : Math.random() * Math.PI * 2
      const v = dir ? 500 + Math.random() * 450 : 140 + Math.random() * 260
      const max = 3 + Math.random() * 2
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (dir ? 0 : 160),
        life: max,
        max,
        color: PALETTE[Math.floor(Math.random() * (PALETTE.length - 1))],
        paper: true,
        spin: Math.random() * 6.28,
        size: 5 + Math.random() * 4,
      })
    }
  }

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick)
    const dt = Math.min(0.05, this.last ? (t - this.last) / 1000 : 0.016)
    this.last = t
    const c = this.ctx
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, innerWidth, innerHeight)

    this.rockets = this.rockets.filter((r) => {
      r.y += r.vy * dt
      r.x += (r.tx - r.x) * Math.min(1, dt * 3)
      c.strokeStyle = r.color
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(r.x, r.y)
      c.lineTo(r.x, r.y + 14)
      c.stroke()
      if (r.y <= r.ty) {
        this.burst(r.x, r.y, r.color)
        return false
      }
      return true
    })

    this.sparks = this.sparks.filter((s) => {
      s.life -= dt
      if (s.life <= 0 || s.y > innerHeight + 20) return false
      if (s.paper) {
        s.vx *= 0.97
        s.vy = Math.min(s.vy + GRAVITY * 1.4 * dt, 90)
        s.x += (s.vx + Math.sin(t / 300 + s.spin) * 30) * dt
        s.y += s.vy * dt
        s.spin += dt * 6
        c.save()
        c.translate(s.x, s.y)
        c.rotate(s.spin)
        c.scale(1, Math.cos(s.spin * 1.7))
        c.globalAlpha = Math.min(1, s.life)
        c.fillStyle = s.color
        c.fillRect(-s.size / 2, -s.size / 4, s.size, s.size / 2)
        c.restore()
        return true
      }
      s.vx *= 0.985
      s.vy = s.vy * 0.985 + GRAVITY * dt * 0.5
      s.x += s.vx * dt
      s.y += s.vy * dt
      c.globalAlpha = Math.max(0, s.life / s.max)
      c.fillStyle = s.color
      c.beginPath()
      c.arc(s.x, s.y, s.size, 0, Math.PI * 2)
      c.fill()
      c.globalAlpha = 1
      return true
    })
  }
}
