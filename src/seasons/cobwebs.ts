/**
 * Halloween cobwebs: a window nobody has touched for a while gets webs in its corners, and
 * they grow the longer it is left. Click or type in the window and they're brushed away.
 */

const START_MS = 12_000 // idle before the first thread
const FULL_MS = 60_000 // idle until the web is full size
const SIZE = 96

export class Cobwebs {
  private ctx: CanvasRenderingContext2D
  private canvas: HTMLCanvasElement
  private touched = new Map<string, number>()
  private raf = 0
  private dpr = 1
  private frame = 0

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.resize()
    window.addEventListener('resize', this.resize)
    window.addEventListener('pointerdown', this.touch, true)
    window.addEventListener('keydown', this.touch, true)
    this.raf = requestAnimationFrame(this.tick)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointerdown', this.touch, true)
    window.removeEventListener('keydown', this.touch, true)
  }

  private resize = () => {
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(innerWidth * this.dpr)
    this.canvas.height = Math.round(innerHeight * this.dpr)
  }

  private touch = (e: Event) => {
    const id = (e.target as Element | null)?.closest?.('.win')?.getAttribute('data-win')
    if (id) this.touched.set(id, performance.now())
  }

  /** A web in a corner: spokes fanning out from it, threads sagging between them. */
  private web(x: number, y: number, sx: number, sy: number, size: number) {
    const c = this.ctx
    const spokes = 6
    const rings = Math.max(1, Math.round((size / SIZE) * 5))
    const pts: [number, number][][] = []
    c.beginPath()
    for (let i = 0; i < spokes; i++) {
      const a = (i / (spokes - 1)) * (Math.PI / 2)
      const len = size * (0.85 + ((i * 37) % 10) / 50)
      const ring: [number, number][] = []
      for (let k = 1; k <= rings; k++) {
        const d = (len * k) / 5
        ring.push([x + sx * Math.cos(a) * d, y + sy * Math.sin(a) * d])
      }
      pts.push(ring)
      c.moveTo(x, y)
      c.lineTo(x + sx * Math.cos(a) * len * (rings / 5), y + sy * Math.sin(a) * len * (rings / 5))
    }
    for (let k = 0; k < rings; k++) {
      for (let i = 0; i < spokes - 1; i++) {
        const [ax, ay] = pts[i][k]
        const [bx, by] = pts[i + 1][k]
        // Sag towards the corner.
        const mx = (ax + bx) / 2 - sx * 4
        const my = (ay + by) / 2 - sy * 4
        c.moveTo(ax, ay)
        c.quadraticCurveTo(mx, my, bx, by)
      }
    }
    c.strokeStyle = 'rgba(42, 38, 34, 0.55)'
    c.lineWidth = 1
    c.stroke()
    if (size > SIZE * 0.7) {
      // A small spider hangs from the longest spoke.
      const hx = x + sx * size * 0.55
      const hy = y + sy * size * 0.7
      c.beginPath()
      c.moveTo(hx, y + sy * size * 0.3)
      c.lineTo(hx, hy)
      c.stroke()
      c.fillStyle = '#2a2622'
      c.beginPath()
      c.arc(hx, hy + sy * 4, 4, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = 1.2
      c.strokeStyle = '#2a2622'
      c.beginPath()
      for (const s of [-1, 1]) for (const k of [-3, 0, 3]) {
        c.moveTo(hx, hy + sy * 4 + k * 0.6)
        c.lineTo(hx + s * 8, hy + sy * 4 + k)
      }
      c.stroke()
    }
  }

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick)
    // Webs grow slowly, so a few redraws a second is plenty.
    if (this.frame++ % 4) return
    const c = this.ctx
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, innerWidth, innerHeight)
    const wins = [...document.querySelectorAll<HTMLElement>('.win:not([hidden])')].map((el) => ({ el, r: el.getBoundingClientRect(), z: Number(el.style.zIndex) || 0 }))
    for (const w of wins) {
      const id = w.el.getAttribute('data-win') ?? ''
      if (!this.touched.has(id)) this.touched.set(id, t)
      const idle = t - this.touched.get(id)!
      if (idle < START_MS) continue
      const size = SIZE * Math.min(1, (idle - START_MS) / (FULL_MS - START_MS))
      const bar = w.el.querySelector('.win-bar')?.getBoundingClientRect().height ?? 36
      c.save()
      c.beginPath()
      c.rect(w.r.left, w.r.top + bar, w.r.width, w.r.height - bar)
      // Leave out whatever windows sit in front.
      for (const o of wins) if (o.z > w.z) c.rect(o.r.right, o.r.top, -o.r.width, o.r.height)
      c.clip('evenodd')
      this.web(w.r.right - 2, w.r.top + bar + 1, -1, 1, size)
      this.web(w.r.left + 2, w.r.bottom - 2, 1, -1, size * 0.8)
      c.restore()
    }
  }
}
