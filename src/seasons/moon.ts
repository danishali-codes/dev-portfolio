/**
 * The lit part of the moon for a day of the Hijri month: day 1 is a thin crescent, the
 * middle of the month is full, and it wanes again towards the end. Lit on the right while
 * waxing, as it looks from the UAE.
 */
export function moonPath(day: number, r: number) {
  const p = (((day - 0.5) / 29.53) % 1 + 1) % 1 // 0 new, 0.5 full
  const waxing = p < 0.5
  const rx = r * Math.abs(Math.cos(p * 2 * Math.PI))
  const outer = waxing ? 1 : 0 // the lit limb: right side while waxing
  // The terminator bulges towards the lit side for a crescent, away from it past half.
  const crescent = p < 0.25 || p > 0.75
  const inner = crescent === waxing ? 0 : 1
  return `M0 ${-r} A${r} ${r} 0 0 ${outer} 0 ${r} A${rx} ${r} 0 0 ${inner} 0 ${-r}Z`
}
