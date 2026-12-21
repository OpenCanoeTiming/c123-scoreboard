import { useEffect, useState } from 'react'
import { useClock } from '@/clock/clockContext'
import type { ConnectionView } from './boardView'
import { DIM_DELAY_MS } from './displayPolicy'

/**
 * True once the connection has been stale for `DIM_DELAY_MS` on the board's Clock; false again in the same render
 * as any other connection state.
 */
export function useDimmed(connection: ConnectionView): boolean {
  const clock = useClock()
  const [dimmed, setDimmed] = useState(false)
  const stale = connection === 'reconnecting'
  useEffect(() => {
    if (!stale) return
    const handle = clock.setTimeout(() => setDimmed(true), DIM_DELAY_MS)
    return () => {
      clock.clearTimeout(handle)
      setDimmed(false)
    }
  }, [stale, clock])
  return dimmed && stale
}
