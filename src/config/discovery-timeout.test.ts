import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFakeClock } from '../clock/fakeClock'
import { discoverC123Server, getServerInfo, isServerAlive, probeServer } from './discovery-client'

// The discovery probes time out on the injected Clock, never on AbortSignal.timeout (TEST-ARCHITECTURE §5;
// CLIENT-OBLIGATIONS L120; c123-scoreboard#201). The probe values are unchanged: 200 ms for a scan, 3 s for
// a cached or explicit server (the callers pass them), and 1 s for getServerInfo.

/** A fetch that never answers and rejects when its signal aborts, as the browser's does. */
function hangingFetch() {
  let signal: AbortSignal | undefined
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    signal = init?.signal ?? undefined
    return new Promise<Response>((_resolve, reject) => {
      signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return { fetchMock, aborted: () => signal?.aborted ?? null }
}

afterEach(() => vi.unstubAllGlobals())

const probes = [
  ['probeServer', 200, (clock: ReturnType<typeof createFakeClock>) => probeServer('10.0.0.1', 27123, 200, clock), null],
  ['isServerAlive', 3000, (clock: ReturnType<typeof createFakeClock>) => isServerAlive('http://10.0.0.1:27123', 3000, clock), false],
  ['getServerInfo', 1000, (clock: ReturnType<typeof createFakeClock>) => getServerInfo('http://10.0.0.1:27123', 1000, clock), null],
] as const

describe('discovery probes time out on the injected Clock', () => {
  for (const [name, timeout, run, expected] of probes) {
    it(`${name}: aborted when the Clock reaches ${timeout} ms, not before, with no AbortSignal.timeout`, async () => {
      const signalTimeout = vi.spyOn(AbortSignal, 'timeout')
      const { aborted } = hangingFetch()
      const clock = createFakeClock(1_000_000)
      const result = run(clock)

      clock.advance(timeout - 1)
      expect(aborted()).toBe(false)
      clock.advance(1)
      expect(aborted()).toBe(true)
      expect(await result).toBe(expected)
      expect(signalTimeout).not.toHaveBeenCalled()
    })
  }

  // AbortSignal.timeout covered the body as well: the probe stays bounded while `json()` is read.
  for (const [name, timeout, run, expected] of probes) {
    it(`${name}: headers answered, body never finished: aborted at ${timeout} ms`, async () => {
      let signal: AbortSignal | undefined
      vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: string, init?: RequestInit) => {
          signal = init?.signal ?? undefined
          return {
            ok: true,
            json: () =>
              new Promise((_resolve, reject) => {
                signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
              }),
          } as unknown as Response
        })
      )
      const clock = createFakeClock(1_000_000)
      const result = run(clock)

      await Promise.resolve()
      await Promise.resolve()
      clock.advance(timeout - 1)
      expect(signal?.aborted).toBe(false)
      clock.advance(1)
      expect(signal?.aborted).toBe(true)
      expect(await result).toBe(expected)
    })
  }
})

// c123-scoreboard#209: a localStorage that throws must not reject discovery; the cache is skipped, as in every other access.
describe('discoverC123Server with a localStorage that throws', () => {
  it('skips the cache and goes on to the scan', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    })
    await expect(discoverC123Server({ ignoreUrlParam: true, subnets: [] })).resolves.toBeNull()
  })
})
