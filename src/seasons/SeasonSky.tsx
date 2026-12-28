import { t } from '../text'
import { hijriDate } from './calendar'
import { useArrivalHint } from './hint'
import { moonPath } from './moon'
import { useSeasonMode, currentEffects } from './store'
import { useToday } from './today'

function Moon({ day }: { day: number }) {
  const r = 30
  return (
    <svg className="season-moon" width="84" height="84" viewBox="-42 -42 84 84" aria-hidden="true">
      <circle r={r} fill="rgb(42 38 34 / 0.12)" stroke="var(--ink)" strokeWidth="1.6" />
      <path d={moonPath(day, r)} fill="#fff4c9" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

const LANTERNS = [
  { left: '34%', drop: 70, color: '#f6c445', delay: 0 },
  { left: '47%', drop: 120, color: '#ff4f00', delay: -1.2 },
  { left: '61%', drop: 54, color: '#5fbf8f', delay: -2.1 },
  { left: '74%', drop: 100, color: '#6f95ec', delay: -0.6 },
]

/** A fanous: domed cap, glass body with a glowing flame, little finial. */
function Lantern({ color }: { color: string }) {
  return (
    <svg width="48" height="79" viewBox="-17 0 34 56" aria-hidden="true">
      <circle cy="3" r="2.5" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <path d="M-9 14 Q0 2 9 14Z" fill={color} stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M-11 14 H11 L8 42 H-8Z" fill="#fff4c9" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <ellipse className="lantern-flame" cy="31" rx="3.5" ry="6" fill={color} />
      <path d="M-3.5 14 L-2.5 42 M3.5 14 L2.5 42" stroke="var(--ink)" strokeWidth="1" opacity="0.5" />
      <path d="M-8 42 H8 L5 48 H-5Z" fill={color} stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M0 48 V54" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Seasonal things that belong to the wallpaper: they sit behind the icons and windows.
 * Ramadan and the Eids get the moon as it really is tonight, and lanterns on strings.
 */
export default function SeasonSky() {
  useSeasonMode()
  useToday()
  const fx = currentEffects()
  const hint = useArrivalHint()
  if (!fx.has('lanterns')) return null
  const h = hijriDate(new Date())
  const day = h?.day ?? 3
  return (
    <div className="season-sky" aria-hidden="true">
      <Moon day={day} />
      {LANTERNS.map((l) => (
        <div key={l.left} className="lantern" style={{ left: l.left, ['--drop' as string]: `${l.drop}px`, ['--sway-delay' as string]: `${l.delay}s`, ['--glow' as string]: l.color }}>
          <Lantern color={l.color} />
        </div>
      ))}
      {hint && h?.month === 9 && (
        <p className="season-note" role="status">
          {t('seasons.ramadan.hint', { day })}
        </p>
      )}
    </div>
  )
}
