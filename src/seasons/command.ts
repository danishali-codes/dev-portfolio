import type { Command, Seg } from '../terminal/commands'
import { say, txt } from '../terminal/lines'
import { raw, t, type StringKey } from '../text'
import { SEASONS, findSeason, type Season } from './calendar'
import { BUILT } from './built'
import { currentActive, getMode, setMode } from './store'

export const seasonName = (s: Season) => raw(`seasons.names.${s.id}` as StringKey)

const built = (s: Season) => s.effects.some((e) => BUILT.has(e))

/** `season` says what's on; `season halloween` previews; `season off` / `season auto`. */
export const SEASON_COMMAND: Command = {
  desc: t('seasons.terminal.desc'),
  usage: 'season [name|auto|off]',
  run: (args, { print }) => {
    const arg = args.join(' ').trim().toLowerCase()
    if (!arg) {
      const mode = getMode()
      const active = currentActive()
      const on = [active.base, ...active.events].filter((s): s is Season => !!s)
      if (mode === 'off') print(say('seasons.terminal.off', 'dim'))
      else if (on.length) print(say(mode === 'auto' ? 'seasons.terminal.now' : 'seasons.terminal.previewing', 'dim', { name: on.map(seasonName).join(' + ') }))
      else print(say('seasons.terminal.none', 'dim'))
      const segs: Seg[] = [txt(t('seasons.terminal.list'), 'dim')]
      SEASONS.forEach((s, i) => {
        if (i) segs.push(txt('  '))
        segs.push({ t: s.id, cls: 'accent', run: `season ${s.id}` })
      })
      segs.push(txt('  '), { t: 'auto', cls: 'accent', run: 'season auto' }, txt('  '), { t: 'off', cls: 'accent', run: 'season off' })
      return print(segs)
    }
    if (arg === 'auto') {
      setMode('auto')
      return print(say('seasons.terminal.auto', 'dim'))
    }
    if (arg === 'off') {
      setMode('off')
      return print(say('seasons.terminal.off', 'dim'))
    }
    const s = findSeason(arg)
    if (!s) return print(say('seasons.terminal.missing', 'err', { name: arg }))
    setMode(s.id)
    print(say('seasons.terminal.previewing', 'dim', { name: seasonName(s) }))
    if (!built(s)) print(say('seasons.terminal.not-built', 'dim', { name: seasonName(s) }))
  },
}
