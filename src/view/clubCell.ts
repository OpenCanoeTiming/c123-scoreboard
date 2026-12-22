/**
 * The club cell of a results row: the club and/or the nation as the board's two switches ask, in the one cell.
 * Real data only: without a nation in the data the cell shows the club alone, and the other way round.
 *
 * Width rule: the cell is sized for 10 characters; a longer club is cut to 9 characters and an ellipsis (no
 * wrapping, no smaller type). The nation is a short code and is shown whole.
 */

/** Characters the club cell is sized for. */
export const CLUB_CHARS = 10

export interface ClubSwitches {
  showClub: boolean
  showNation: boolean
}

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/** The characters a reader sees count: a letter with a combining mark is one, not two. */
function cut(club: string): string {
  const chars = Array.from(segmenter.segment(club), (s) => s.segment)
  return chars.length > CLUB_CHARS ? chars.slice(0, CLUB_CHARS - 1).join('') + '…' : club
}

export function clubCell(club: string, nation: string, switches: ClubSwitches): string {
  const parts: string[] = []
  if (switches.showClub && club.trim()) parts.push(cut(club.trim()))
  if (switches.showNation && nation.trim()) parts.push(nation.trim())
  return parts.join(' · ')
}
