/**
 * Dubai summer. The windows sweat: beads form along their title bars and slide down the
 * glass. Every so often a sandstorm blows through and leaves the screen dusty; move the mouse
 * over it to wipe it clean.
 */

const FIRST_GUST = 12_000
const GUST_EVERY = 75_000
const GUST_MS = 5500
const SAND = ['#d8b47a', '#c99d5e', '#e9cf9c', '#b98a4e']
const WIPE = 46
const MAX_DROPS = 26

interface Drop {
  el: Element
  x: number // from the window's left
  y: number // from the window's top
  r: number
  vy: number
  /** Beads pause and lurch, like real ones. */
  wait: number
  trail: number
}

interface Streak {
  x: number
  y: number
  v: number
  len: number
}

export interface HeatOptions {
  onGust?: () => void
}

export class Heat {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private sand = document.createElement('canvas')
  private sandCtx: CanvasRenderingContext2D
  private drops: Drop[] = []
  private streaks: Streak[] = []
  private gustUntil = 0
  private nextGust = performance.now() + FIRST_GUST
  private raf = 0
  private last = 0
  private dpr = 1
  private wipeFrom: { x: number; y: number } | null = null
  private opts: HeatOptions

  constructor(canvas: HTMLCanvasElement, opts: HeatOptions = {}) {
    this.canvas = canvas
    this.opts = opts
    this.ctx = canvas.getContext('2d')!
    this.sandCtx = this.sand.getContext('2d')!
    this.resize()
    window.addEventListener('resize', this.resize)
    window.addEventListener('pointermove', this.wipe, true)
    this.raf = requestAnimationFrame(this.tick)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointermove', this.wipe, true)
  }

  /** Start a sandstorm now (the preview does this so you don't have to wait). */
  gust() {
    this.nextGust = 0
  }

  private resize = () => {
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(innerWidth * this.dpr)
    this.canvas.height = Math.round(innerHeight * this.dpr)
    // The dust is soft, so half resolution is plenty.
    const old = this.sand.width ? this.sand : null
    const copy = old && document.createElement('canvas')
    if (old && copy) {
      copy.width = old.width
      copy.height = old.height
      copy.getContext('2d')!.drawImage(old, 0, 0)
    }
    this.sand.width = Math.ceil(innerWidth / 2)
    this.sand.height = Math.ceil(innerHeight / 2)
    if (copy) this.sandCtx.drawImage(copy, 0, 0)
  }

  private wipe = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const to = { x: e.clientX / 2, y: e.clientY / 2 }
    const from = this.wipeFrom ?? to
    this.wipeFrom = to
    const c = this.sandCtx
    c.save()
    c.globalCompositeOperation = 'destination-out'
    c.lineCap = 'round'
    c.lineWidth = WIPE
    c.strokeStyle = 'rgba(0,0,0,0.9)'
    c.beginPath()
    c.moveTo(from.x, from.y)
    c.lineTo(to.x, to.y)
    c.stroke()
    c.restore()
  }

  private deposit(n: number) {
    const c = this.sandCtx
    const w = this.sand.width
    const h = this.sand.height
    for (let i = 0; i < n; i++) {
      // Heavier towards the bottom, where sand would pile up.
      const y = h * (1 - Math.random() ** 1.6)
      c.globalAlpha = 0.22 + Math.random() * 0.35
      c.fillStyle = SAND[i % SAND.length]
      c.beginPath()
      c.arc(Math.random() * w, y, 0.5 + Math.random() * 1.1, 0, Math.PI * 2)
      c.fill()
    }
    c.globalAlpha = 1
  }

  private windows() {
    return [...document.querySelectorAll<HTMLElement>('.win:not([hidden])')].map((el) => ({ el, r: el.getBoundingClientRect(), z: Number(el.style.zIndex) || 0 }))
  }

  private stepDrops(dt: number, wins: ReturnType<Heat['windows']>) {
    if (this.drops.length < MAX_DROPS && wins.length && Math.random() < dt * 1.4) {
      const w = wins[Math.floor(Math.random() * wins.length)]
      this.drops.push({ el: w.el, x: 10 + Math.random() * (w.r.width - 20), y: 34 + Math.random() * 6, r: 2 + Math.random() * 2.5, vy: 0, wait: 1 + Math.random() * 3, trail: 0 })
    }
    const c = this.ctx
    this.drops = this.drops.filter((d) => {
      const w = wins.find((o) => o.el === d.el)
      if (!w) return false
      d.wait -= dt
      if (d.wait <= 0) {
        d.vy = Math.min(d.vy + 120 * dt, 90)
        if (Math.random() < dt * 0.8) {
          d.wait = 0.4 + Math.random() * 1.5
          d.vy = 0
        }
      }
      const dy = d.vy * dt
      d.y += dy
      d.trail = Math.min(60, d.trail + dy)
      if (d.y > w.r.height) return false
      const x = w.r.left + d.x
      const y = w.r.top + d.y
      // Hidden behind a window in front.
      if (wins.some((o) => o.z > w.z && x >= o.r.left && x <= o.r.right && y >= o.r.top && y <= o.r.bottom)) return true
      if (d.trail > 2) {
        c.strokeStyle = 'rgba(120, 170, 220, 0.22)'
        c.lineWidth = d.r * 0.9
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(x, y - d.trail)
        c.lineTo(x, y)
        c.stroke()
      }
      c.beginPath()
      c.moveTo(x, y - d.r * 2.1)
      c.bezierCurveTo(x + d.r * 1.1, y - d.r, x + d.r, y + d.r, x, y + d.r)
      c.bezierCurveTo(x - d.r, y + d.r, x - d.r * 1.1, y - d.r, x, y - d.r * 2.1)
      c.fillStyle = 'rgba(170, 210, 245, 0.75)'
      c.fill()
      c.strokeStyle = 'rgba(42, 38, 34, 0.55)'
      c.lineWidth = 1
      c.stroke()
      c.fillStyle = 'rgba(255,255,255,0.9)'
      c.beginPath()
      c.arc(x - d.r * 0.35, y - d.r * 0.2, d.r * 0.28, 0, Math.PI * 2)
      c.fill()
      return true
    })
  }

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick)
    const dt = Math.min(0.05, this.last ? (t - this.last) / 1000 : 0.016)
    this.last = t
    if (t >= this.nextGust) {
      this.gustUntil = t + GUST_MS
      this.nextGust = t + GUST_MS + GUST_EVERY
      this.opts.onGust?.()
    }
    const gusting = t < this.gustUntil
    if (gusting) {
      this.deposit(Math.round(3200 * dt))
      for (let i = 0; i < 6; i++) this.streaks.push({ x: -80, y: Math.random() * innerHeight, v: 700 + Math.random() * 600, len: 30 + Math.random() * 70 })
    }

    const c = this.ctx
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, innerWidth, innerHeight)
    this.stepDrops(dt, this.windows())

    // A warm haze while the wind blows, fading out after.
    const haze = gusting ? Math.min(1, (this.gustUntil - t) / 800, (t - (this.gustUntil - GUST_MS)) / 800) : 0
    if (haze > 0) {
      c.fillStyle = `rgba(216, 170, 105, ${0.22 * haze})`
      c.fillRect(0, 0, innerWidth, innerHeight)
    }
    c.drawImage(this.sand, 0, 0, innerWidth, innerHeight)
    c.strokeStyle = 'rgba(190, 140, 80, 0.55)'
    c.lineWidth = 1.4
    c.lineCap = 'round'
    this.streaks = this.streaks.filter((s) => {
      s.x += s.v * dt
      s.y += Math.sin(s.x / 90) * 0.6
      c.beginPath()
      c.moveTo(s.x - s.len, s.y)
      c.lineTo(s.x, s.y)
      c.stroke()
      return s.x - s.len < innerWidth
    })
  }
}
