import { describe, expect, it } from 'vitest'
import { ESLint } from 'eslint'
import { readdirSync } from 'node:fs'

// TEST-ARCHITECTURE §5 / CLIENT-OBLIGATIONS L120: outside src/clock, time is read only through the
// injected Clock. The lint rule enforces it over all of src/, src/clock being the only exemption.

const eslint = new ESLint({ cwd: process.cwd() })
const TIMING_RULES = new Set(['no-restricted-globals', 'no-restricted-properties', 'no-restricted-syntax'])

const DIRECT_CALLS = [
  'Date.now()',
  'setTimeout(() => {}, 1)',
  'setInterval(() => {}, 1)',
  'requestAnimationFrame(() => {})',
  'performance.now()',
  'window.setTimeout(() => {}, 1)',
  'globalThis.requestAnimationFrame(() => {})',
  'new Date()',
  'AbortSignal.timeout(1)',
]

async function timingErrorsIn(filePath: string, call: string): Promise<number> {
  const [result] = await eslint.lintText(`export const probe = () => ${call}\n`, { filePath })
  return result.messages.filter((m) => m.severity === 2 && m.ruleId !== null && TIMING_RULES.has(m.ruleId)).length
}

const timingErrors = (folder: string, call: string) => timingErrorsIn(`src/${folder}/probe.ts`, call)

// `new Date()` reads the wall clock; `new Date(x)` only formats or parses a value it is given (a payload
// timestamp, `clock.now()`), so the rule flags the form with no argument and nothing else.
describe('lint rule: new Date() is flagged, new Date(x) is not', () => {
  it('fails on new Date() and allows a date built from a value', { timeout: 60_000 }, async () => {
    expect(await timingErrors('config', 'new Date()')).toBeGreaterThan(0)
    expect(await timingErrors('config', 'new Date("2026-09-15T10:00:00Z")')).toBe(0)
    expect(await timingErrors('config', 'new Date(0).toISOString()')).toBe(0)
  })
})

describe('lint rule: no direct timer calls outside src/clock', () => {
  // every folder of src/ except clock and the __tests__ folders (tests keep their exemption), so a new folder is covered without touching the rule
  const folders = readdirSync('src', { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'clock' && d.name !== '__tests__')
    .map((d) => d.name)

  it('covers the folders that exist today', () => {
    for (const folder of ['config', 'utils', 'store', 'view', 'transport', 'fixture', 'hooks', 'components'])
      expect(folders).toContain(folder)
  })

  for (const folder of folders) {
    it(`fails on every direct timer call in src/${folder}`, { timeout: 60_000 }, async () => {
      for (const call of DIRECT_CALLS) expect(await timingErrors(folder, call), call).toBeGreaterThan(0)
    })
  }

  it('fails on every direct timer call in src/main.tsx', { timeout: 60_000 }, async () => {
    for (const call of DIRECT_CALLS) expect(await timingErrorsIn('src/main.tsx', call), call).toBeGreaterThan(0)
  })

  it('fails on every direct timer call in src/App.tsx', { timeout: 60_000 }, async () => {
    for (const call of DIRECT_CALLS) expect(await timingErrorsIn('src/App.tsx', call), call).toBeGreaterThan(0)
  })

  it('allows them in src/clock', { timeout: 60_000 }, async () => {
    for (const call of DIRECT_CALLS) expect(await timingErrors('clock', call), call).toBe(0)
  })
})
