/**
 * Snow for the desktop, drawn on one canvas above the windows.
 *
 * Flakes fall and settle on the top edge of whatever they hit first: windows, the taskbar,
 * desktop icons and notes. Each of those keeps a pile, a row of column heights that moves
 * with it; drag a window hard and the snow slides off. Press on a pile to scoop a snowball,
 * roll it along any snowy edge to grow it, then drop it on another ball to stack them. Two
 * or more balls, each smaller than the one below, become a snowman.
 *
 * Everything is plain canvas and DOM rectangles, so nothing in the windows has to know.
 */

const COL = 3 // px of edge per pile column
const MAX_PILE = 26 // tallest a pile gets
const FLAKE_AREA = 30 // px² of snow one flake leaves behind
const FLAKES_PER_SEC = 22 // per 1000 px of screen width
const MAX_PARTICLES = 700
const GRAVITY = 1500
const MAX_BALL = 64
const START_BALL = 7
const INK = '#2a2622'

/** What snow can settle on. Maximised windows reach the top of the screen, so they shed instead. */
/** Things drawn above the snow: a press on these is theirs, even where snow lies underneath. */
const ABOVE = '.taskbar, .ctx-menu, .start-menu, .calendar, .screensaver, .spotlight-scrim, [role="dialog"], [role="menu"], .season-note, .ghost'

export const SURFACES = '.win:not([hidden]):not(.max), .taskbar, .desk-icon > :first-child, .now-note, .guest-note'

interface Pile {
  el: Element
  h: Float32Array
  left: number
  top: number
  width: number
  right: number
  bottom: number
  z: number
  seen: number
}

interface Flake {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
}

type Rest = { pile: Pile; off: number } | { ball: Ball; off: number }

interface Ball {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  angle: number
  held: boolean
  rest: Rest | null
  /** Speckles, so rolling shows. */
  dots: number[]
}

export interface SnowOptions {
  /** prefers-reduced-motion: no falling, the piles are simply there. */
  still?: boolean
  /** Called the first time a stack becomes a snowman. */
  onSnowman?: (height: number) => void
}

/** An element's box ignoring any tilt (the notes lean a little), so snow sits on its real top edge. */
function unrotated(el: Element) {
  const r = el.getBoundingClientRect()
  const w = (el as HTMLElement).offsetWidth || r.width
  const h = (el as HTMLElement).offsetHeight || r.height
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  return { left: cx - w / 2, top: cy - h / 2, right: cx + w / 2, bottom: cy + h / 2, width: w, height: h }
}

export class Snow {
  private ctx: CanvasRenderingContext2D
  private piles = new Map<Element, Pile>()
  /** Open windows, maximised ones too, which hide the snow behind them. */
  private occluders: { left: number; top: number; right: number; bottom: number; z: number }[] = []
  private flakes: Flake[] = []
  private balls: Ball[] = []
  private held: Ball | null = null
  private pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0 }
  private frame = 0
  private last = 0
  private raf = 0
  private spawnDebt = 0
  private dpr = 1
  private built = new WeakSet<Ball>()
  private suppressClick = false
  private hover = false

  private canvas: HTMLCanvasElement
  private opts: SnowOptions

  constructor(canvas: HTMLCanvasElement, opts: SnowOptions = {}) {
    this.canvas = canvas
    this.opts = opts
    this.ctx = canvas.getContext('2d')!
    this.resize()
    window.addEventListener('resize', this.resize)
    window.addEventListener('pointerdown', this.down, true)
    window.addEventListener('pointermove', this.move, true)
    window.addEventListener('pointerup', this.up, true)
    window.addEventListener('pointercancel', this.up, true)
    window.addEventListener('click', this.click, true)
    window.addEventListener('dblclick', this.click, true)
    this.raf = requestAnimationFrame(this.tick)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointerdown', this.down, true)
    window.removeEventListener('pointermove', this.move, true)
    window.removeEventListener('pointerup', this.up, true)
    window.removeEventListener('pointercancel', this.up, true)
    window.removeEventListener('click', this.click, true)
    window.removeEventListener('dblclick', this.click, true)
    this.setCursor(null)
  }

  private resize = () => {
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(innerWidth * this.dpr)
    this.canvas.height = Math.round(innerHeight * this.dpr)
  }

  // ---------- surfaces ----------

  private refreshPiles() {
    const frame = ++this.frame
    this.occluders = [...document.querySelectorAll<HTMLElement>('.win:not([hidden])')].map((el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, z: Number(el.style.zIndex) || 0 }
    })
    for (const el of document.querySelectorAll(SURFACES)) {
      const r = unrotated(el)
      if (r.width < 24 || r.top < 8 || r.top > innerHeight) continue
      const z = el.classList.contains('taskbar') ? 1e9 : Number((el as HTMLElement).style.zIndex) || 0
      const cols = Math.max(1, Math.floor(r.width / COL))
      let p = this.piles.get(el)
      if (!p) {
        p = { el, h: new Float32Array(cols), left: r.left, top: r.top, width: r.width, right: r.right, bottom: r.bottom, z, seen: frame }
        // It has been snowing for a while before you arrived: whatever is on screen at the start
        // gets a light cover. Windows opened later start bare.
        const seed = this.opts.still ? 0.45 : frame < 30 ? 0.22 : 0
        for (let i = 0; seed && i < cols; i++) p.h[i] = this.cap(p, i) * seed * (0.8 + 0.4 * Math.sin(i / 7 + r.left))
        this.piles.set(el, p)
      } else {
        // A hard yank throws the snow off; a gentle move carries it along.
        const jolt = Math.hypot(r.left - p.left, r.top - p.top)
        if (jolt > 28) this.shed(p, Math.min(0.8, (jolt - 28) / 60 + 0.25), r.left - p.left)
        if (p.h.length !== cols) {
          const h = new Float32Array(cols)
          h.set(p.h.subarray(0, cols))
          p.h = h
        }
        p.left = r.left
        p.top = r.top
        p.width = r.width
        p.right = r.right
        p.bottom = r.bottom
        p.z = z
        p.seen = frame
      }
    }
    // Closed, minimised or maximised: whatever was on it falls.
    for (const [el, p] of this.piles) {
      if (p.seen === frame) continue
      this.shed(p, 1, 0)
      this.piles.delete(el)
    }
  }

  /** Is (x, y) behind a window that sits above surface z? */
  private covered(x: number, y: number, z: number) {
    for (const o of this.occluders) {
      if (o.z > z && x >= o.left && x <= o.right && y >= o.top && y <= o.bottom) return true
    }
    return false
  }

  /** Piles taper at the ends, like snow on a real ledge. */
  private cap(p: Pile, i: number) {
    const edge = Math.min(i, p.h.length - 1 - i)
    return Math.min(MAX_PILE, 1.5 + edge * 2.4)
  }

  private heightAt(p: Pile, x: number) {
    const i = Math.floor((x - p.left) / COL)
    return i >= 0 && i < p.h.length ? p.h[i] : 0
  }

  /** The surface under x whose snow top is first at or below y. */
  private surfaceBelow(x: number, y: number): { pile: Pile; top: number } | null {
    let best: { pile: Pile; top: number } | null = null
    for (const p of this.piles.values()) {
      if (x < p.left || x > p.left + p.width) continue
      const top = p.top - this.heightAt(p, x)
      if (top < y - 2) continue
      if (best && top >= best.top) continue
      if (this.covered(x, top - 1, p.z)) continue
      best = { pile: p, top }
    }
    return best
  }

  private deposit(p: Pile, x: number, area: number) {
    const i = Math.floor((x - p.left) / COL)
    const add = area / COL
    for (const [d, w] of [[-1, 0.25], [0, 0.5], [1, 0.25]] as const) {
      const j = i + d
      if (j >= 0 && j < p.h.length) p.h[j] = Math.min(this.cap(p, j), p.h[j] + add * w)
    }
  }

  /** Let tall spikes slump into their neighbours. */
  private relax(p: Pile) {
    const h = p.h
    // A little smoothing every frame, so the surface settles into soft drifts.
    for (let i = 1; i < h.length - 1; i++) h[i] += 0.12 * (h[i - 1] + h[i + 1] - 2 * h[i])
    for (let i = 0; i < h.length - 1; i++) {
      const diff = h[i] - h[i + 1]
      if (Math.abs(diff) > 2.2) {
        const move = (Math.abs(diff) - 2.2) * 0.25 * Math.sign(diff)
        h[i] -= move
        h[i + 1] += move
      }
    }
    for (let i = 0; i < h.length; i++) h[i] = Math.min(h[i], this.cap(p, i))
  }

  /** Knock a share of a pile loose as falling clumps. */
  private shed(p: Pile, share: number, dx: number) {
    let budget = MAX_PARTICLES - this.flakes.length
    for (let i = 0; i < p.h.length && budget > 0; i += 2) {
      const take = p.h[i] * share
      if (take < 0.5) continue
      p.h[i] -= take
      if (i + 1 < p.h.length) p.h[i + 1] -= p.h[i + 1] * share
      if (Math.random() < 0.5) continue
      budget--
      this.flakes.push({
        x: p.left + i * COL,
        y: p.top - take,
        vx: -dx * 2 + (Math.random() - 0.5) * 40,
        vy: -Math.random() * 60,
        r: 1.5 + Math.min(3, take / 4),
        phase: Math.random() * 6.28,
      })
    }
  }

  // ---------- flakes ----------

  private spawn(dt: number) {
    if (this.opts.still) return
    this.spawnDebt += (FLAKES_PER_SEC * innerWidth * dt) / 1000
    while (this.spawnDebt >= 1 && this.flakes.length < MAX_PARTICLES) {
      this.spawnDebt--
      const r = 1.2 + Math.random() * 2.2
      this.flakes.push({ x: Math.random() * (innerWidth + 120) - 60, y: -6, vx: 0, vy: 35 + r * 14, r, phase: Math.random() * 6.28 })
    }
    this.spawnDebt = Math.min(this.spawnDebt, 1)
  }

  private stepFlakes(dt: number, t: number) {
    const keep: Flake[] = []
    for (const f of this.flakes) {
      const y0 = f.y
      f.vy = Math.min(f.vy + (f.vy < 30 ? GRAVITY * 0.3 * dt : 0), 140)
      f.vx *= 0.96
      f.x += (f.vx + Math.sin(t / 900 + f.phase) * 14) * dt
      f.y += f.vy * dt
      const s = this.surfaceBelow(f.x, y0)
      if (s && f.y >= s.top) {
        this.deposit(s.pile, f.x, FLAKE_AREA * (f.r / 2.3) ** 2)
        continue
      }
      if (f.y < innerHeight + 10) keep.push(f)
    }
    this.flakes = keep
  }

  // ---------- snowballs ----------

  private newBall(x: number, y: number, r: number): Ball {
    const b: Ball = { x, y, r, vx: 0, vy: 0, angle: 0, held: false, rest: null, dots: [0, 2.1, 4.2, 1, 3.3].map((a) => a + Math.random()) }
    this.balls.push(b)
    return b
  }

  private childOf(b: Ball) {
    return this.balls.find((o) => o.rest && 'ball' in o.rest && o.rest.ball === b)
  }

  private release(b: Ball) {
    b.rest = null
    const c = this.childOf(b)
    if (c) this.release(c)
  }

  private ballAt(x: number, y: number) {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b
    }
    return null
  }

  private snowAt(x: number, y: number) {
    for (const p of this.piles.values()) {
      if (x < p.left || x > p.left + p.width) continue
      const h = this.heightAt(p, x)
      if (h < 3) continue
      if (y < p.top - h - 6 || y > p.top + 3) continue
      if (this.covered(x, y, p.z)) continue
      return p
    }
    return null
  }

  /** Scoop snow from the pile around x into a ball. Returns px² taken. */
  private gather(b: Ball, p: Pile) {
    let taken = 0
    const from = Math.max(0, Math.floor((b.x - b.r - p.left) / COL))
    const to = Math.min(p.h.length - 1, Math.floor((b.x + b.r - p.left) / COL))
    for (let i = from; i <= to; i++) {
      const cx = p.left + i * COL + COL / 2
      const dx = cx - b.x
      if (Math.abs(dx) >= b.r) continue
      const bottom = b.y + Math.sqrt(b.r * b.r - dx * dx)
      const overlap = bottom - (p.top - p.h[i])
      if (overlap <= 0) continue
      const take = Math.min(p.h[i], overlap)
      p.h[i] -= take
      taken += take * COL
    }
    return taken
  }

  private stepHeld(b: Ball) {
    const px = this.pointer.x
    let py = this.pointer.y
    // Pressed against an edge, the ball rides along its top and picks up the snow there.
    let on: Pile | null = null
    for (const p of this.piles.values()) {
      if (px < p.left - b.r * 0.5 || px > p.left + p.width + b.r * 0.5) continue
      if (py + b.r <= p.top || py > p.top + b.r * 0.6) continue
      if (this.covered(px, p.top - 1, p.z)) continue
      py = p.top - b.r
      on = p
      break
    }
    const dx = px - b.x
    b.angle += dx / b.r
    b.x = px
    b.y = py
    if (on) {
      const taken = this.gather(b, on)
      if (taken > 0) b.r = Math.min(MAX_BALL, Math.sqrt(b.r * b.r + (taken * 1.2) / Math.PI))
    }
  }

  private stepBall(b: Ball, dt: number) {
    if (b.held) return this.stepHeld(b)
    const rest = b.rest
    if (rest && 'pile' in rest) {
      if (![...this.piles.values()].includes(rest.pile) || rest.off < 0 || rest.off > rest.pile.width) {
        b.rest = null
      } else {
        b.x = rest.pile.left + rest.off
        b.y = rest.pile.top - this.heightAt(rest.pile, b.x) * 0.5 - b.r
        return
      }
    } else if (rest && 'ball' in rest) {
      if (!this.balls.includes(rest.ball) || rest.ball.held) {
        b.rest = null
      } else {
        const below = rest.ball
        b.x = below.x + rest.off
        b.y = below.y - below.r - b.r + Math.min(b.r, below.r) * 0.28
        return
      }
    }
    // Falling.
    const bottom0 = b.y + b.r
    b.vy += GRAVITY * dt
    b.vx *= 0.985
    b.x += b.vx * dt
    b.y += b.vy * dt
    // Land on another ball near its middle to stack; glance off its side otherwise.
    for (const o of this.balls) {
      if (o === b || o.held || !o.rest || this.childOf(o)) continue
      const dx = b.x - o.x
      const dy = o.y - b.y
      const reach = o.r + b.r
      if (Math.abs(dx) > reach || dy <= 0 || Math.hypot(dx, dy) > reach * 0.9) continue
      if (Math.abs(dx) < o.r * 0.75) {
        b.rest = { ball: o, off: 0 }
        b.vx = b.vy = 0
        return
      }
      b.vx += Math.sign(dx) * 160
    }
    const s = this.surfaceBelow(b.x, bottom0 - 4)
    if (s && b.y + b.r >= s.top) {
      b.rest = { pile: s.pile, off: b.x - s.pile.left }
      b.vx = b.vy = 0
      this.stepBall(b, 0)
      return
    }
    if (b.y - b.r > innerHeight) this.balls.splice(this.balls.indexOf(b), 1)
  }

  /** Bottom-up stacks of two or more, each ball no bigger than the one under it. */
  private snowmen(): Ball[][] {
    const out: Ball[][] = []
    for (const b of this.balls) {
      if (!b.rest || !('pile' in b.rest)) continue
      const stack = [b]
      let c = this.childOf(b)
      while (c) {
        stack.push(c)
        c = this.childOf(c)
      }
      if (stack.length < 2) continue
      if (stack.every((s, i) => i === 0 || s.r <= stack[i - 1].r * 1.1)) out.push(stack)
    }
    return out
  }

  // ---------- pointer ----------

  private setCursor(kind: 'grab' | 'grabbing' | null) {
    const root = document.documentElement
    root.classList.toggle('snow-grab', kind === 'grab')
    root.classList.toggle('snow-grabbing', kind === 'grabbing')
  }

  private down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return
    if ((e.target as Element | null)?.closest?.(ABOVE)) return
    const x = e.clientX
    const y = e.clientY
    let b = this.ballAt(x, y)
    if (!b) {
      const p = this.snowAt(x, y)
      if (!p) return
      b = this.newBall(x, p.top - START_BALL, START_BALL)
      this.gather(b, p)
    }
    e.preventDefault()
    e.stopImmediatePropagation()
    this.release(b)
    b.held = true
    this.held = b
    this.suppressClick = true
    this.pointer = { x, y, vx: 0, vy: 0, t: performance.now() }
    this.setCursor('grabbing')
  }

  private move = (e: PointerEvent) => {
    const now = performance.now()
    if (this.held) {
      e.preventDefault()
      e.stopImmediatePropagation()
      const dt = Math.max(1, now - this.pointer.t) / 1000
      this.pointer = {
        x: e.clientX,
        y: e.clientY,
        vx: (e.clientX - this.pointer.x) / dt,
        vy: (e.clientY - this.pointer.y) / dt,
        t: now,
      }
      return
    }
    if (e.pointerType !== 'mouse' || (e.target as Element | null)?.closest?.('.taskbar button, .win-buttons, input, textarea')) {
      if (this.hover) {
        this.hover = false
        this.setCursor(null)
      }
      return
    }
    if ((e.target as Element | null)?.closest?.(ABOVE)) {
      if (this.hover) {
        this.hover = false
        this.setCursor(null)
      }
      return
    }
    const over = !!(this.ballAt(e.clientX, e.clientY) || this.snowAt(e.clientX, e.clientY))
    if (over !== this.hover) {
      this.hover = over
      this.setCursor(over ? 'grab' : null)
    }
  }

  private up = (e: PointerEvent) => {
    const b = this.held
    if (!b) return
    e.preventDefault()
    e.stopImmediatePropagation()
    b.held = false
    this.held = null
    // A flick throws it, gently.
    const stale = performance.now() - this.pointer.t > 80
    b.vx = stale ? 0 : Math.max(-900, Math.min(900, this.pointer.vx * 0.6))
    b.vy = stale ? 0 : Math.max(-900, Math.min(600, this.pointer.vy * 0.4))
    this.setCursor(null)
    // The click that follows this release belongs to the snow, not to whatever is under it.
    setTimeout(() => (this.suppressClick = false), 0)
  }

  private click = (e: MouseEvent) => {
    if (!this.suppressClick) return
    e.preventDefault()
    e.stopImmediatePropagation()
  }

  // ---------- drawing ----------

  private drawPiles() {
    const c = this.ctx
    c.lineJoin = 'round'
    c.lineCap = 'round'
    for (const p of this.piles.values()) {
      // One shape per run of columns that are visible and have snow.
      let run: [number, number][] = []
      const flush = () => {
        if (run.length > 1) {
          c.beginPath()
          c.moveTo(run[0][0], p.top + 1)
          c.lineTo(run[0][0], run[0][1])
          for (let k = 1; k < run.length - 1; k++) {
            const mx = (run[k][0] + run[k + 1][0]) / 2
            const my = (run[k][1] + run[k + 1][1]) / 2
            c.quadraticCurveTo(run[k][0], run[k][1], mx, my)
          }
          const end = run[run.length - 1]
          c.lineTo(end[0], end[1])
          c.lineTo(end[0], p.top + 1)
          c.closePath()
          const g = c.createLinearGradient(0, p.top - MAX_PILE, 0, p.top)
          g.addColorStop(0, '#ffffff')
          g.addColorStop(1, '#dfe8f3')
          c.fillStyle = g
          c.fill()
          // Outline only the top, in the site's ink, like the windows' own borders.
          c.beginPath()
          c.moveTo(run[0][0], p.top)
          for (let k = 0; k < run.length - 1; k++) {
            const mx = (run[k][0] + run[k + 1][0]) / 2
            const my = (run[k][1] + run[k + 1][1]) / 2
            c.quadraticCurveTo(run[k][0], run[k][1], mx, my)
          }
          c.lineTo(end[0], end[1])
          c.lineTo(end[0], p.top)
          c.strokeStyle = INK
          c.lineWidth = 1.6
          c.stroke()
        }
        run = []
      }
      for (let i = 0; i < p.h.length; i++) {
        const x = p.left + i * COL + COL / 2
        const top = p.top - p.h[i]
        if (p.h[i] < 0.6 || this.covered(x, p.top - 1, p.z)) {
          flush()
          continue
        }
        if (!run.length) run.push([p.left + i * COL, p.top])
        run.push([x, top])
      }
      if (run.length) run.push([p.left + p.h.length * COL, p.top])
      flush()
    }
  }

  private drawFlakes() {
    const c = this.ctx
    c.fillStyle = '#ffffff'
    c.strokeStyle = 'rgba(42, 38, 34, 0.35)'
    c.lineWidth = 1
    for (const f of this.flakes) {
      c.beginPath()
      c.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      c.fill()
      if (f.r > 1.8) c.stroke()
    }
  }

  private drawBall(b: Ball) {
    const c = this.ctx
    c.beginPath()
    c.arc(b.x, b.y, b.r, 0, Math.PI * 2)
    c.fillStyle = '#ffffff'
    c.fill()
    // A soft blue shade on the underside.
    c.save()
    c.clip()
    c.fillStyle = '#dbe6f2'
    c.fill()
    c.beginPath()
    c.arc(b.x - b.r * 0.12, b.y - b.r * 0.14, b.r * 0.94, 0, Math.PI * 2)
    c.fillStyle = '#ffffff'
    c.fill()
    c.restore()
    c.beginPath()
    c.arc(b.x, b.y, b.r, 0, Math.PI * 2)
    c.strokeStyle = INK
    c.lineWidth = 2
    c.stroke()
    if (b.r > 10) {
      c.fillStyle = 'rgba(42, 38, 34, 0.18)'
      for (const a of b.dots) {
        const ang = a + b.angle
        const d = b.r * (0.35 + (a % 1) * 0.4)
        c.beginPath()
        c.arc(b.x + Math.cos(ang) * d, b.y + Math.sin(ang) * d, Math.max(1, b.r * 0.05), 0, Math.PI * 2)
        c.fill()
      }
    }
  }

  private drawSnowman(stack: Ball[]) {
    const c = this.ctx
    const head = stack[stack.length - 1]
    const { x, y, r } = head
    c.fillStyle = INK
    for (const s of [-1, 1]) {
      c.beginPath()
      c.arc(x + s * r * 0.32, y - r * 0.18, Math.max(1.5, r * 0.1), 0, Math.PI * 2)
      c.fill()
    }
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (0.25 + k * 0.125)
      c.beginPath()
      c.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.45, Math.max(1, r * 0.055), 0, Math.PI * 2)
      c.fill()
    }
    // Carrot.
    c.beginPath()
    c.moveTo(x - r * 0.04, y - r * 0.06)
    c.lineTo(x + r * 0.62, y + r * 0.08)
    c.lineTo(x - r * 0.02, y + r * 0.14)
    c.closePath()
    c.fillStyle = '#ff7a2f'
    c.fill()
    c.strokeStyle = INK
    c.lineWidth = 1.4
    c.stroke()
    if (stack.length < 3) return
    const body = stack[stack.length - 2]
    // Stick arms.
    c.strokeStyle = '#7a5134'
    c.lineWidth = Math.max(2, body.r * 0.07)
    for (const s of [-1, 1]) {
      const sx = body.x + s * body.r * 0.85
      const sy = body.y - body.r * 0.2
      const ex = sx + s * body.r * 0.9
      const ey = sy - body.r * 0.55
      c.beginPath()
      c.moveTo(sx, sy)
      c.lineTo(ex, ey)
      c.moveTo(sx + (ex - sx) * 0.65, sy + (ey - sy) * 0.65)
      c.lineTo(sx + (ex - sx) * 0.65 + s * body.r * 0.2, sy + (ey - sy) * 0.65 + body.r * 0.05)
      c.moveTo(sx + (ex - sx) * 0.75, sy + (ey - sy) * 0.75)
      c.lineTo(sx + (ex - sx) * 0.75, sy + (ey - sy) * 0.75 - body.r * 0.25)
      c.stroke()
    }
    c.fillStyle = INK
    for (const k of [-0.35, 0, 0.35]) {
      c.beginPath()
      c.arc(body.x, body.y + k * body.r, Math.max(1.5, body.r * 0.08), 0, Math.PI * 2)
      c.fill()
    }
    // Hat, with a band in the Soft Paper orange.
    const hw = r * 0.62
    const hh = r * 0.7
    const top = y - r * 0.82
    c.fillStyle = INK
    c.fillRect(x - hw * 1.45, top - r * 0.1, hw * 2.9, r * 0.14)
    c.beginPath()
    c.roundRect(x - hw, top - hh, hw * 2, hh, [r * 0.12, r * 0.12, 0, 0])
    c.fill()
    c.fillStyle = '#ff4f00'
    c.fillRect(x - hw, top - hh * 0.35, hw * 2, hh * 0.18)
  }

  // ---------- loop ----------

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick)
    const dt = Math.min(0.05, this.last ? (t - this.last) / 1000 : 0.016)
    this.last = t
    this.refreshPiles()
    this.spawn(dt)
    this.stepFlakes(dt, t)
    for (const p of this.piles.values()) this.relax(p)
    for (const b of [...this.balls]) this.stepBall(b, dt)

    const c = this.ctx
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, innerWidth, innerHeight)
    this.drawPiles()
    // Lower balls first, so a stack draws bottom to top.
    for (const b of [...this.balls].sort((a, z) => z.y - a.y)) this.drawBall(b)
    for (const stack of this.snowmen()) {
      this.drawSnowman(stack)
      const head = stack[stack.length - 1]
      if (!this.built.has(head)) {
        this.built.add(head)
        this.opts.onSnowman?.(stack.length)
      }
    }
    this.drawFlakes()
  }
}
