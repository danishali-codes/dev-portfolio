import { useEffect, useState } from 'react'

const SPAN = 64 // px between hooks
const COLORS = ['#ff4f00', '#f6c445', '#5fbf8f', '#6f95ec', '#e98bb6']

function useWidth() {
  const [w, setW] = useState(() => window.innerWidth)
  useEffect(() => {
    const on = () => setW(window.innerWidth)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return w
}

/** A string of fairy lights laid along the top of the taskbar, bulbs poking up through the snow. */
export default function Lights() {
  const width = useWidth()
  const n = Math.ceil(width / SPAN)
  let wire = 'M0 25'
  const bulbs: { x: number; y: number; c: string; i: number }[] = []
  for (let i = 0; i < n; i++) {
    const x0 = i * SPAN
    wire += ` Q${x0 + SPAN / 2} 19 ${x0 + SPAN} 25`
    // On a quadratic curve the middle sits halfway to the control point.
    bulbs.push({ x: x0 + SPAN / 2, y: 22, c: COLORS[i % COLORS.length], i })
  }
  return (
    <svg className="season-lights" width={width} height={28} viewBox={`0 0 ${width} 28`} aria-hidden="true">
      <path d={wire} fill="none" stroke="var(--ink)" strokeWidth="1.6" />
      {bulbs.map((b) => (
        <g key={b.i} className={`bulb bulb-${b.i % 3}`} transform={`translate(${b.x} ${b.y}) rotate(${b.i % 2 ? 8 : -8})`} style={{ ['--bulb' as string]: b.c }}>
          <rect x={-3} y={-5} width={6} height={5} rx={1.5} fill="var(--ink)" />
          <ellipse className="bulb-glass" cx={0} cy={-11} rx={4.5} ry={6.5} fill={b.c} stroke="var(--ink)" strokeWidth="1.4" />
        </g>
      ))}
    </svg>
  )
}
