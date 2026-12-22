import { describe, it, expect } from 'vitest'
import { formatName } from '../formatName'

describe('formatName', () => {
  it.each([
    [null, ''],
    [undefined, ''],
    ['', ''],
    ['   ', ''],
  ])('returns empty string for %p', (input, expected) => {
    expect(formatName(input)).toBe(expected)
  })

  describe('uses combined name field', () => {
    it('returns "KREJČÍ Jakub" unchanged', () => {
      expect(formatName('KREJČÍ Jakub')).toBe('KREJČÍ Jakub')
    })

    it('returns "NOVÁK Matyáš" unchanged', () => {
      expect(formatName('NOVÁK Matyáš')).toBe('NOVÁK Matyáš')
    })

    it('trims whitespace', () => {
      expect(formatName('  KREJČÍ Jakub  ')).toBe('KREJČÍ Jakub')
    })
  })

  describe('uses separate family/given names', () => {
    it('combines "KREJČÍ" and "Jakub"', () => {
      expect(formatName(null, 'KREJČÍ', 'Jakub')).toBe('KREJČÍ Jakub')
    })

    it('uses family name only if no given name', () => {
      expect(formatName(null, 'KREJČÍ', null)).toBe('KREJČÍ')
    })

    it('prefers separate names over combined', () => {
      expect(formatName('WRONG Name', 'KREJČÍ', 'Jakub')).toBe('KREJČÍ Jakub')
    })
  })

  describe('truncates long names', () => {
    it('truncates at word boundary if possible', () => {
      const longName = 'VELMI DLOUHÉ PŘÍJMENÍ Jméno'
      const result = formatName(longName)
      expect(result.length).toBeLessThanOrEqual(25)
    })

    it('adds ellipsis if no good word boundary', () => {
      const longName = 'VELKYDLOUHYPRIJMENIBEZMEZER'
      const result = formatName(longName)
      expect(result.endsWith('…')).toBe(true)
      expect(result.length).toBeLessThanOrEqual(25)
    })

    it('does not truncate names under 25 chars', () => {
      const name = 'KREJČÍ Jakub'
      expect(formatName(name)).toBe(name)
    })
  })
})
