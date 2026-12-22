import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ResultRow } from '../ResultRow'
import { CurrentCompetitor } from '@/components/CurrentCompetitor/CurrentCompetitor'
import { featuredRow, penalty, resultRow, timeCell } from '@/test/views'

// A value that is not final pulses in brightness: the rank, the penalty sum and the time of a provisional entry,
// in the result rows and in the featured row once it shows a finished outcome.

const PULSE = 'provisional-pulse'
const pulsing = (text: string) => screen.getByText(text).classList.contains(PULSE)

describe('result rows: a provisional entry pulses its rank, penalty and time', () => {
  it('vertical, one run', () => {
    render(
      <ResultRow
        row={resultRow({ rank: '2.', result: timeCell('94.50', 4), provisional: true })}
        layoutMode="vertical"
      />
    )
    expect(pulsing('2.')).toBe(true)
    expect(pulsing('94.50')).toBe(true)
    expect(pulsing('4')).toBe(true)
  })

  it('ledwall with a penalty column: rank, penalty and time', () => {
    render(
      <ResultRow
        row={resultRow({ rank: '2.', result: timeCell('94.50', 4), provisional: true })}
        layoutMode="ledwall"
        showPenalty
      />
    )
    expect(pulsing('2.')).toBe(true)
    expect(pulsing('4')).toBe(true)
    expect(pulsing('94.50')).toBe(true)
  })

  it('ledwall without a penalty column: rank and time', () => {
    render(
      <ResultRow
        row={resultRow({ rank: '2.', result: timeCell('94.50', 4), provisional: true })}
        layoutMode="ledwall"
        showPenalty={false}
      />
    )
    expect(pulsing('2.')).toBe(true)
    expect(pulsing('94.50')).toBe(true)
  })

  it('a final entry stands still, on both layouts', () => {
    const row = resultRow({ rank: '2.', result: timeCell('94.50', 4), provisional: false })
    render(<ResultRow row={row} layoutMode="vertical" />)
    render(<ResultRow row={row} layoutMode="ledwall" />)
    expect(document.body.querySelectorAll(`.${PULSE}`)).toHaveLength(0)
  })

  it('two run columns: the rank and the values of the second (active) run pulse, the first run stands still', () => {
    const runs = { first: timeCell('88.00', 2), second: timeCell('94.50', 4), better: 1 as const }
    render(
      <ResultRow row={resultRow({ rank: '2.', runs, provisional: true })} layoutMode="vertical" />
    )
    expect(pulsing('2.')).toBe(true)
    expect(pulsing('94.50')).toBe(true)
    expect(pulsing('4')).toBe(true)
    expect(pulsing('88.00')).toBe(false)
    expect(pulsing('2')).toBe(false)
  })

  it('the pulse sits on the values, not on the cell: a dimmed worse run keeps its own opacity', () => {
    const runs = { first: timeCell('88.00', 2), second: timeCell('94.50', 4), better: 1 as const }
    render(<ResultRow row={resultRow({ runs, provisional: true })} layoutMode="vertical" />)
    expect(screen.getByText('94.50').parentElement?.classList.contains(PULSE)).toBe(false)
  })
})

describe('featured row', () => {
  it('a finished provisional outcome pulses the penalty and the time', () => {
    render(
      <CurrentCompetitor
        competitor={featuredRow({ racing: false, time: '94.50', ...penalty(4), provisional: true })}
      />
    )
    expect(pulsing('94.50')).toBe(true)
    expect(pulsing('4')).toBe(true)
  })

  it('a row that is not provisional stands still', () => {
    render(
      <CurrentCompetitor
        competitor={featuredRow({
          racing: false,
          time: '94.50',
          ...penalty(4),
          provisional: false,
        })}
      />
    )
    expect(pulsing('94.50')).toBe(false)
    expect(pulsing('4')).toBe(false)
  })
})

describe('the pulse style', () => {
  const css = () => readFileSync(resolve(process.cwd(), 'src/styles/provisionalPulse.css'), 'utf8')

  it('changes opacity only, between full and half, over 1.2 s: nothing moves or resizes', () => {
    expect(css()).toMatch(/\.provisional-pulse\s*{[^}]*animation:[^;]*1\.2s/)
    const keyframes = css().match(/@keyframes[^{]*{([\s\S]*?)}\s*(?=\.|$)/)?.[0] ?? ''
    expect(keyframes).toMatch(/opacity:\s*1/)
    expect(keyframes).toMatch(/opacity:\s*0\.5/)
    expect(keyframes).not.toMatch(/transform|width|height|margin|padding|filter|color/)
  })

  it('leaves the filter to the board: a dimmed board and a pulsing value are two brightness effects on different elements and multiply', () => {
    expect(css()).not.toMatch(/filter/)
  })

  it('under reduced motion the provisional values keep a fixed lower opacity, since the reset switches the animation off', () => {
    const block = css().match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*{([\s\S]*)}\s*$/)?.[1] ?? ''
    expect(block).toMatch(/\.provisional-pulse\s*{[^}]*opacity:\s*0\.7/)
    expect(block).not.toMatch(/animation:\s*[^n]/)
  })
})
