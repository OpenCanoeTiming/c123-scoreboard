/**
 * BoardView builders for component tests: the props a producer would fill.
 */
import type {
  FeaturedRowView,
  GatePenaltyView,
  OnCourseRowView,
  ResultRowView,
  TimeCellView,
} from '@/view/boardView'
import { classifyPenalty } from '@/view/displayPolicy'

export function touch(gate: number): GatePenaltyView {
  return { gate, kind: 'touch' }
}

export function miss(gate: number): GatePenaltyView {
  return { gate, kind: 'miss' }
}

/** Total penalty of an on-course row as shown. */
export function penalty(seconds: number): Pick<OnCourseRowView, 'penalty' | 'hasPenalty'> {
  return { penalty: String(seconds), hasPenalty: seconds > 0 }
}

export function onCourseRow(overrides: Partial<OnCourseRowView> = {}): OnCourseRowView {
  return {
    bib: '42',
    name: 'NOVAK Jiri',
    gatePenalties: [],
    ...penalty(0),
    time: '97.50',
    racing: true,
    ...overrides,
  }
}

export function featuredRow(overrides: Partial<FeaturedRowView> = {}): FeaturedRowView {
  return { ...onCourseRow(), departing: false, provisional: false, rank: '', rankProvisional: false, ...overrides }
}

/** A time cell with its penalty. */
export function timeCell(text: string, pen = 0, underReview = false): TimeCellView {
  return { kind: 'time', text, penalty: String(pen), ...classifyPenalty(pen), underReview }
}

export function resultRow(overrides: Partial<ResultRowView> = {}): ResultRowView {
  return {
    bib: '42',
    rank: '1.',
    name: 'NOVAK Jiri',
    club: '',
    qualified: false,
    result: timeCell('90.50'),
    behind: '',
    runs: null,
    highlighted: false,
    provisional: false,
    ...overrides,
  }
}
