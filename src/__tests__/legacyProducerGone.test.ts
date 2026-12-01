/**
 * Legacy producer guard (#168).
 *
 * The server delivers finishes, gates and runs (ADR-002); the board renders
 * them. This test fails when the legacy producer comes back:
 * - a source file under src/ (tests excluded) names a legacy race-id run
 *   marker, the finish timestamp or the finish/gate parsers;
 * - any file under src/ (tests included) imports from src/providers.
 *
 * Tests are excluded from the marker scan because contract fixtures use
 * opaque Phase ids such as `K1M_BR1_5`; nothing parses them.
 */
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

const SRC = resolve(__dirname, '..')
const SELF = relative(SRC, __filename).split(sep).join('/')

const MARKERS = ['_BR1_', '_BR2_', 'dtFinish', 'detectFinish', 'parseGates']

function listSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return listSourceFiles(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

function srcPath(file: string): string {
  return relative(SRC, file).split(sep).join('/')
}

function isTestFile(path: string): boolean {
  return /(^|\/)(__tests__|test)\//.test(path) || /\.(test|spec|bench)\.tsx?$/.test(path)
}

/** Module specifiers of static imports, re-exports and dynamic imports. */
function importSpecifiers(source: string): string[] {
  const patterns = [
    /\bfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\bvi\.mock\s*\(\s*['"]([^'"]+)['"]/g,
  ]
  return patterns.flatMap((re) => [...source.matchAll(re)].map((m) => m[1]))
}

/** Path of a specifier relative to src/, or null for packages. */
function resolveInSrc(file: string, specifier: string): string | null {
  let absolute: string
  if (specifier.startsWith('@/')) absolute = join(SRC, specifier.slice(2))
  else if (specifier.startsWith('.')) absolute = resolve(dirname(file), specifier)
  else if (specifier.startsWith('src/')) absolute = join(SRC, '..', specifier)
  else return null
  return srcPath(absolute)
}

const files = listSourceFiles(SRC).filter((file) => srcPath(file) !== SELF)

describe('legacy producer is gone', () => {
  it('no source file under src/ names a race-id run marker, dtFinish, detectFinish or parseGates', () => {
    const hits = files
      .filter((file) => !isTestFile(srcPath(file)))
      .flatMap((file) => {
        const source = readFileSync(file, 'utf8')
        return MARKERS.filter((marker) => source.includes(marker)).map((marker) => `${srcPath(file)}: ${marker}`)
      })
    expect(hits).toEqual([])
  })

  it('no file under src/ imports from src/providers', () => {
    const hits = files.flatMap((file) =>
      importSpecifiers(readFileSync(file, 'utf8'))
        .filter((specifier) => {
          const target = resolveInSrc(file, specifier)
          return target !== null && (target === 'providers' || target.startsWith('providers/'))
        })
        .map((specifier) => `${srcPath(file)}: ${specifier}`)
    )
    expect(hits).toEqual([])
  })
})
