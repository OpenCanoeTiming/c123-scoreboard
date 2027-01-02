/**
 * BoardView - what the scoreboard shows, as display strings and flags.
 *
 * Components render only this type. The selector over the contract store
 * (`selectBoardView.ts`) fills it.
 * Nothing here is a copy of a wire or reducer type; every field is something
 * a component puts on screen or a flag that picks how it is put there.
 */

/** State of the connection dot. */
export type ConnectionView = 'live' | 'connecting' | 'reconnecting' | 'error' | 'disconnected'

/** Title line: `<event> <category>/<run>.` */
export interface TitleView {
  /** Event name */
  event: string
  /** Class label as shown, e.g. "K1M"; empty when unknown */
  category: string
  /** Run label without decoration, e.g. "1"; null when not shown */
  run: string | null
}

/** Penalty weight, picks the colour of a penalty value. */
export type PenaltyKind = 'clear' | 'touch' | 'miss'

/** A gate where the athlete took a penalty. */
export interface GatePenaltyView {
  /** Gate number as shown */
  gate: number
  /** touch = 2 s, miss = 50 s */
  kind: 'touch' | 'miss'
}

/**
 * A time cell of a result row.
 * - time: a time with its penalty
 * - status: a no-result mark (DNS, DNF, DSQ) in `text`
 * - missing: a run without a time yet, shown as "-"
 * - none: nothing to show
 */
export interface TimeCellView {
  kind: 'time' | 'status' | 'missing' | 'none'
  /** Time, status mark, "-" or empty */
  text: string
  /** Penalty seconds as shown, e.g. "0", "52" */
  penalty: string
  penaltyKind: PenaltyKind
  /** Penalty needs three digits (100 s and more) */
  penaltyLarge: boolean
  /** Under review: shown with a star */
  underReview: boolean
}

/** One row of the results table. */
export interface ResultRowView {
  bib: string
  /** Rank as shown, e.g. "1."; empty for a row without a result */
  rank: string
  name: string
  /** The club cell as shown (`clubCell`): club and/or nation per the board's switches; empty when off or nothing known */
  club: string
  /** The row's Attempt in the shown Phase has `qualified` known and true (CONTRACTS 2.6); nothing else sets it */
  qualified: boolean
  /** The result: kind time, status or none */
  result: TimeCellView
  /** Gap to the leader as shown, e.g. "+1.23"; empty when none */
  behind: string
  /** Both runs of a best-run race; null when the race shows one result */
  runs: { first: TimeCellView; second: TimeCellView; better: 1 | 2 | null; combined: number | null } | null
  /** The row of the athlete who just finished */
  highlighted: boolean
  /** The run has finished and judges are still entering its result: the rank, the penalty and the time pulse. */
  provisional: boolean
}

/** An athlete on course. */
export interface OnCourseRowView {
  bib: string
  name: string
  gatePenalties: GatePenaltyView[]
  /** Total penalty seconds as shown */
  penalty: string
  hasPenalty: boolean
  /** Running or final time as shown */
  time: string
  /** Started and has a running time */
  racing: boolean
}

/** The featured on-course row above the results. */
export interface FeaturedRowView extends OnCourseRowView {
  /** The athlete has just finished or left the course */
  departing: boolean
  /** A finished outcome that is not final yet: its penalty and time pulse. Never true while the athlete runs. */
  provisional: boolean
  /** The finisher's rank exactly as its row in the shown results has it, e.g. "10."; empty while the athlete runs, before the rank of this run has arrived, and when the finisher's race is not the one shown */
  rank: string
  /** That rank is not final yet: it pulses, as in the results row */
  rankProvisional: boolean
}

/** Which parts of the board are shown. */
export interface BoardVisibility {
  topBar: boolean
  title: boolean
  dayTime: boolean
  featured: boolean
  results: boolean
  footer: boolean
}

/** What paces the results auto-scroll. */
export interface ResultsScrollView {
  /** Bib of the active finish highlight, or null; the list holds and scrolls to its row */
  highlightBib: string | null
  /** Someone on course has started and not finished; on the ledwall the list rests at the top */
  someoneRacing: boolean
}

export interface BoardView {
  connection: ConnectionView
  title: TitleView
  /** Time of day as shown */
  dayTime: string
  visibility: BoardVisibility
  /** The featured on-course row, or null */
  featured: FeaturedRowView | null
  rows: ResultRowView[]
  resultsScroll: ResultsScrollView
}
