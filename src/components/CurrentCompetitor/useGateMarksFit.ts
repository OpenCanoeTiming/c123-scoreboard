import { useLayoutEffect, useRef, type RefObject } from 'react'

/** Attribute of the row the stylesheet reads: `hidden` takes every gate mark out of the row, anything else leaves them. */
export const GATE_MARKS_ATTRIBUTE = 'data-gate-marks'

/**
 * Decides whether the gate marks fit in the on-course row and hides all of them or none.
 *
 * The row is one grid line and the marks do not wrap, so when the marks, the sum and the time do not fit
 * beside the name's minimum column the grid is wider than its box: `scrollWidth > clientWidth`. That is the
 * only thing that says whether they fit at the size the board is really drawn in, so it is measured, never
 * estimated from a count of marks.
 *
 * The measurement always starts with the marks shown, so the answer depends on the content and the width
 * only, never on the previous answer: a row at the boundary gives the same answer every time and cannot
 * flicker. It runs in a layout effect, before paint, so a new finisher never has a frame with a broken row,
 * and again when the row changes its width (a resize, a new fit scale) or a font finishes loading.
 * The observer lives as long as the row; a content change only measures again.
 * Hidden marks stay in the document so the next measurement can read their width.
 *
 * @param rowRef the on-course row, null while nobody is shown
 * @param content changes whenever the row's content does (the gate marks, the sum, the time)
 */
export function useGateMarksFit(rowRef: RefObject<HTMLElement | null>, content: string): void {
  const decideRef = useRef<(() => void) | null>(null)
  // No content means no row; the observer belongs to the row, not to what it shows
  const present = content !== ''

  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row) return

    const decide = () => {
      row.removeAttribute(GATE_MARKS_ATTRIBUTE)
      if (row.scrollWidth > row.clientWidth) row.setAttribute(GATE_MARKS_ATTRIBUTE, 'hidden')
    }
    decideRef.current = decide

    const observer = new ResizeObserver(decide)
    observer.observe(row)
    // Font metrics change the width the marks need; text drawn before its face arrives was measured wrong
    document.fonts?.addEventListener('loadingdone', decide)
    return () => {
      decideRef.current = null
      observer.disconnect()
      document.fonts?.removeEventListener('loadingdone', decide)
    }
  }, [rowRef, present])

  // The running time ticks many times a second: measure again without building the observer again
  useLayoutEffect(() => {
    decideRef.current?.()
  }, [content])
}
