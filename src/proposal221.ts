/** PROPOSAL #221 only: `?variant=a1|a2|b1|b2|c1|c2` (a penalty sum, b rank, c both; 1 brightness, 2 colour); `&featuredPulse=false` leaves the featured row still. */
export type PulseTarget = 'penalty' | 'rank'
export interface PulseVariant { targets: PulseTarget[]; cls: string; featured: boolean }

let cached: PulseVariant | null | undefined
export function pulseVariant(): PulseVariant | null {
  if (cached !== undefined) return cached
  const q = new URLSearchParams(window.location.search)
  const m = /^([abc])([12])$/.exec(q.get('variant') ?? '')
  cached = m
    ? {
        targets: m[1] === 'a' ? ['penalty'] : m[1] === 'b' ? ['rank'] : ['penalty', 'rank'],
        cls: `p221-${m[2]}`,
        featured: q.get('featuredPulse') !== 'false' && m[1] !== 'b',
      }
    : null
  return cached
}
