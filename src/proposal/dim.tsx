// PROPOSAL #222 (this branch only): the board without a connection.
// ?variant=a|b|c  a: dim, b: grey + big mark, c: dim + "no connection since" line
// ?dimDelay=<ms>  delay after `stale` before the board changes (default PROPOSED_DIM_DELAY_MS; 0 = at once)
import { createContext, useContext, useEffect, useState } from 'react'
import { useClock } from '@/clock/clockContext'
import type { ConnectionView } from '@/view/boardView'
import { LastMessageContext } from '@/view/BoardProvider'

export const PROPOSED_DIM_DELAY_MS = 40_000

export type Variant = 'a' | 'b' | 'c' | null

export function readVariant(): Variant {
  const v = new URLSearchParams(window.location.search).get('variant')
  return v === 'a' || v === 'b' || v === 'c' ? v : null
}

function readDelay(): number {
  const d = new URLSearchParams(window.location.search).get('dimDelay')
  return d !== null && Number.isFinite(Number(d)) ? Number(d) : PROPOSED_DIM_DELAY_MS
}

/** True after `delay` on the board's Clock since the transport turned stale; false at once on live. */
export function useDimmed(connection: ConnectionView): boolean {
  const clock = useClock()
  const [dimmed, setDimmed] = useState(false)
  useEffect(() => {
    if (connection !== 'reconnecting') {
      setDimmed(false)
      return
    }
    const delay = readDelay()
    if (delay <= 0) {
      setDimmed(true)
      return
    }
    const h = clock.setTimeout(() => setDimmed(true), delay)
    return () => clock.clearTimeout(h)
  }, [connection, clock])
  return dimmed
}

const pad = (n: number) => String(n).padStart(2, '0')
function hms(ms: number): string {
  const d = new Date(ms)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export const DimContext = createContext<boolean>(false)
export const useIsDimmed = () => useContext(DimContext)

/** Variant c: one line in the title area saying since when the data stands. */
export function StaleLine() {
  const at = useContext(LastMessageContext)
  if (at === null) return null
  return (
    <div
      style={{
        position: 'fixed', top: 4, left: 150, zIndex: 900,
        font: '600 16px/1 sans-serif', letterSpacing: '0.05em', color: '#fbbf24',
        textTransform: 'uppercase',
      }}
    >
      Bez spojení od {hms(at)}
    </div>
  )
}

/** Style for the board wrapper per variant (undefined = no change). */
export function boardStyle(variant: Variant, dimmed: boolean): React.CSSProperties | undefined {
  if (!variant || !dimmed) return undefined
  const t = { transition: 'filter 0.8s ease' }
  if (variant === 'b') return { ...t, filter: 'grayscale(1)' }
  return { ...t, filter: 'brightness(0.35)' }
}
