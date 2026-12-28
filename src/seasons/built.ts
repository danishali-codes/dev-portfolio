import type { EffectId } from './calendar'

/** Effects that exist so far. A season whose effects aren't here yet shows nothing. */
export const BUILT: ReadonlySet<EffectId> = new Set(['snow', 'lights', 'fireworks', 'confetti', 'lanterns', 'prank', 'heat', 'cobwebs'])
