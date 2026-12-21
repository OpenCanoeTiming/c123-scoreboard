/**
 * PROPOSAL #224 (this branch only, never merged): the club and the nation on the board.
 * URL: ?showClub=true&showNation=true&variant=a|b|c  (&fixtureNation=true labels fixture nations).
 */
const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search)

export const showClub = params.get('showClub') === 'true'
export const showNation = params.get('showNation') === 'true'
export type Variant = 'a' | 'b' | 'c'
const v = params.get('variant')
export const variant: Variant = v === 'b' || v === 'c' ? v : 'a'
const fixtureNation = params.get('fixtureNation') === 'true'

/** Club cell width, sized for about 10 characters; anything longer is cut off, no wrapping, no smaller type. */
export const CLUB_CH = 10

/** Width of the tag cell in characters for the two switches. */
export const TAG_CH = showClub && showNation ? CLUB_CH + 6 : showClub ? CLUB_CH : 3

const FIXTURE_NATIONS = ['CZE', 'CZE', 'CZE', 'SVK', 'AUT', 'GER', 'CZE', 'POL']

/** Fixture only: the NKZ recordings carry no nation, so this derives one from the entry id. */
export function nationOf(entryId: string | undefined, real: string | null): string {
  if (real) return real
  if (!fixtureNation || !entryId) return ''
  let h = 0
  for (const c of entryId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return FIXTURE_NATIONS[h % FIXTURE_NATIONS.length]
}

/** What the club cell shows for the two switches: club, nation, or both as "club · nation". */
export function tagText(rawClub: string, nation: string): string {
  const club = rawClub.length > CLUB_CH ? rawClub.slice(0, CLUB_CH - 1) + '\u2026' : rawClub
  if (showClub && showNation) return [club, nation].filter(Boolean).join(' \u00b7 ')
  if (showClub) return club
  if (showNation) return nation
  return ''
}

if (typeof document !== 'undefined') document.documentElement.style.setProperty('--tag-ch', String(TAG_CH))
