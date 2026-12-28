import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getNode, TRASH_DIR } from '../fs'
import type { DirNode } from '../fs/types'
import { openNode } from '../shell/opener'
import { t } from '../text'
import { Cobwebs } from './cobwebs'
import { useArrivalHint } from './hint'

const PUMPKIN_KEY = 'devportfolio.pumpkin'
const MAX_CUTS = 14

type Cut = [x: number, y: number, up: 0 | 1]

function loadCuts(): Cut[] {
  try {
    const v = JSON.parse(localStorage.getItem(PUMPKIN_KEY) ?? '[]')
    return Array.isArray(v) ? v.slice(0, MAX_CUTS) : []
  } catch {
    return []
  }
}

/**
 * A pumpkin on the desktop. Every click cuts a triangle where you clicked; once it has a
 * face, a candle lights up inside. The carving is kept on this device for the month.
 */
function Pumpkin() {
  const [cuts, setCuts] = useState<Cut[]>(loadCuts)
  const [host, setHost] = useState<Element | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => setHost(document.querySelector('.workspace')), [])
  useEffect(() => {
    try {
      localStorage.setItem(PUMPKIN_KEY, JSON.stringify(cuts))
    } catch {
      /* fine, it just won't be kept */
    }
  }, [cuts])
  if (!host) return null

  const carve = (e: React.MouseEvent) => {
    const box = svg.current!.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 120
    const y = ((e.clientY - box.top) / box.height) * 110
    // Only the face of the pumpkin, not the stalk.
    if (Math.hypot((x - 60) / 52, (y - 64) / 40) > 0.92 || cuts.length >= MAX_CUTS) return
    setCuts([...cuts, [Math.round(x), Math.round(y), y < 62 ? 1 : 0]])
  }
  const lit = cuts.length > 0
  return createPortal(
    <button type="button" className={`pumpkin${lit ? ' lit' : ''}`} onClick={carve} aria-label={t('seasons.halloween.pumpkin')} title={t('seasons.halloween.pumpkin')}>
      <svg ref={svg} viewBox="0 0 120 110" width="120" height="110" aria-hidden="true">
        <path d="M58 26 C56 16 60 8 68 4" fill="none" stroke="#5b7a3a" strokeWidth="6" strokeLinecap="round" />
        <ellipse cx="36" cy="64" rx="30" ry="38" fill="#f08a24" stroke="var(--ink)" strokeWidth="2" />
        <ellipse cx="84" cy="64" rx="30" ry="38" fill="#f08a24" stroke="var(--ink)" strokeWidth="2" />
        <ellipse cx="60" cy="64" rx="30" ry="41" fill="#f59a35" stroke="var(--ink)" strokeWidth="2" />
        {cuts.map(([x, y, up], i) => (
          <path
            key={i}
            className="pumpkin-cut"
            d={up ? `M${x - 8} ${y + 6} L${x} ${y - 8} L${x + 8} ${y + 6}Z` : `M${x - 8} ${y - 5} L${x + 8} ${y - 5} L${x} ${y + 7}Z`}
            fill="#ffd45c"
            stroke="var(--ink)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </button>,
    host,
  )
}

interface Ghost {
  id: number
  name: string
  path: string
  x: number
  y: number
  drift: number
}

/** Now and then, one of the abandoned projects in the trash floats up as a ghost. */
function Ghosts() {
  const [ghosts, setGhosts] = useState<Ghost[]>([])
  useEffect(() => {
    const trash = getNode(TRASH_DIR)
    const items = trash?.type === 'dir' ? (trash as DirNode).children.filter((c) => c.type === 'dir') : []
    if (!items.length) return
    let n = 0
    const rise = () => {
      const label = [...document.querySelectorAll('.desk-icon')].find((el) => el.querySelector('.desk-label')?.textContent === 'trash')
      const r = label?.getBoundingClientRect()
      if (!r) return
      const item = items[n % items.length]
      const name = (item.type === 'dir' && item.meta?.name) || item.name
      const id = ++n
      setGhosts((g) => [...g, { id, name, path: item.path, x: r.left + r.width / 2, y: r.top, drift: (Math.random() - 0.3) * 320 }])
      setTimeout(() => setGhosts((g) => g.filter((o) => o.id !== id)), 14_000)
    }
    const first = setTimeout(rise, 8000)
    const every = setInterval(rise, 30_000)
    return () => {
      clearTimeout(first)
      clearInterval(every)
    }
  }, [])
  return (
    <>
      {ghosts.map((g) => (
        <button
          key={g.id}
          type="button"
          className="ghost"
          style={{ left: g.x, top: g.y, ['--drift' as string]: `${g.drift}px`, ['--rise' as string]: `${-g.y - 80}px` }}
          onClick={() => {
            const node = getNode(g.path)
            if (node) openNode(node)
            setGhosts((all) => all.filter((o) => o.id !== g.id))
          }}
          aria-label={t('seasons.halloween.ghost', { name: g.name })}
          title={t('seasons.halloween.ghost', { name: g.name })}
        >
          <svg viewBox="0 0 48 56" width="48" height="56" aria-hidden="true">
            <path d="M4 52 V22 A20 20 0 0 1 44 22 V52 L37 46 L30 52 L24 46 L18 52 L11 46Z" fill="#fffdf8" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="17" cy="23" rx="3" ry="4.5" fill="var(--ink)" />
            <ellipse cx="31" cy="23" rx="3" ry="4.5" fill="var(--ink)" />
            <ellipse cx="24" cy="34" rx="4" ry="3" fill="var(--ink)" />
          </svg>
          <span className="ghost-name">{g.name}</span>
        </button>
      ))}
    </>
  )
}

function Webs() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const webs = new Cobwebs(ref.current!)
    return () => webs.destroy()
  }, [])
  return <canvas ref={ref} className="season-canvas" aria-hidden="true" />
}

export default function Halloween() {
  const hint = useArrivalHint()
  return (
    <>
      <Webs />
      <Pumpkin />
      <Ghosts />
      {hint && (
        <p className="season-note" role="status">
          {t('seasons.halloween.hint')}
        </p>
      )}
    </>
  )
}
