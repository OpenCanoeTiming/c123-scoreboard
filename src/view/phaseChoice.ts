/**
 * Which Phase the board shows (CLIENT-OBLIGATIONS L73; c123-scoreboard#170, choice 9). The server names no
 * current race. One Phase at a time, no cycling:
 * - the Phase of the first Attempt the board counts as on course (`onCourse.ts`: not at the start, of the
 *   pinned class), in the server's order;
 * - with nobody on course, the Phase last chosen from the on-course set, if the board remembers one (below);
 * - else the Phase of the most recently changed whole-class Standing (`asOf`); on a tie
 *   (every Standing of a class that does not race carries the snapshot's `asOf`) the later Phase, by `date`,
 *   then by `programmeOrder` (not known sorts before known);
 * - `?category=` pins a class: only its Phases are candidates.
 * Only held Phases are candidates: an on-course Attempt whose Phase is not held yet is passed over (L104).
 * One thing is remembered (RULINGS R-28; c123-scoreboard#192): the Phase last chosen from the on-course set.
 * While the board counts nobody on course (an Attempt at the start, or whose run has ended outside its
 * grace period, does not count, so the server's set may be non-empty) it keeps it, so a finished race stays
 * until the next race's first start.
 * The memory is the caller's (`BoardProvider`); a remembered Phase that is not held (deleted) or not of the
 * pinned class is no candidate, and a board with no memory (fresh, reloaded) falls back to the Standing rule.
 */
import type { Attempt, Phase, Standing } from '@opencanoetiming/c123-contract'
import type { StoreState } from '../store/store'

/** The Phase whose rows a Standing holds: a pair's are the second run's (CONTRACTS §5). */
function standingPhaseId(scope: Standing['scope']): string {
  return scope.kind === 'pair' ? scope.secondPhaseId : scope.phaseId
}

/** Positive when `a` is the later Phase: `date`, then `programmeOrder` (an unknown one sorts first). */
function comparePhases(a: Phase, b: Phase): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1
  const order = (p: Phase) =>
    p.programmeOrder.state === 'known' ? p.programmeOrder.value : -Infinity
  const [x, y] = [order(a), order(b)]
  return x === y ? 0 : x < y ? -1 : 1
}

function candidateOf(state: StoreState, category: string | null, phaseId: string): Phase | null {
  const phase = state.phases[phaseId]
  return phase && (category === null || phase.classId === category) ? phase : null
}

/** The Phase of the first Attempt counted on course whose Phase is a candidate, or null. */
export function onCoursePhase(state: StoreState, category: string | null, onCourse: readonly Attempt[]): Phase | null {
  for (const attempt of onCourse) {
    const phase = candidateOf(state, category, attempt.phaseId)
    if (phase) return phase
  }
  return null
}

export function choosePhase(
  state: StoreState,
  category: string | null,
  onCourse: readonly Attempt[],
  remembered: string | null = null
): Phase | null {
  const candidate = (phaseId: string) => candidateOf(state, category, phaseId)

  const racing = onCoursePhase(state, category, onCourse)
  if (racing) return racing
  const kept = onCourse.length === 0 && remembered !== null ? candidate(remembered) : null
  if (kept) return kept

  let latest: { phase: Phase; at: number } | null = null
  for (const standing of Object.values(state.standings)) {
    if (standing.ageCategoryId !== null || standing.scope.kind === 'classification') continue
    const phase = candidate(standingPhaseId(standing.scope))
    const at = Date.parse(standing.asOf)
    if (
      phase &&
      (latest === null ||
        at > latest.at ||
        (at === latest.at && comparePhases(phase, latest.phase) > 0))
    )
      latest = { phase, at }
  }
  return latest?.phase ?? null
}
