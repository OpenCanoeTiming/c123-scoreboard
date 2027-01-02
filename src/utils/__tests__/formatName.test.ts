import { describe, it, expect } from 'vitest'
import { crewSurnames, formatName } from '../formatName'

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

// A two-person crew is shown by its two surnames, always (the maintainer's ruling of 2027-01-02).
describe('crewSurnames', () => {
  const person = (familyName: string, givenName = 'X') => ({ familyName, givenName })

  it('gives the two surnames of the members, even when the full name would fit', () => {
    expect(crewSurnames('PAULŮ Erika/MERENUS Jan', [person('PAULŮ'), person('MERENUS')], false)).toBe('PAULŮ/MERENUS')
  })

  it('does not cut a long surname by letter count: the stylesheet ends it', () => {
    expect(crewSurnames('MICHAJLOVIČOVÁ Klára/KUBITA Jakub', [person('MICHAJLOVIČOVÁ'), person('KUBITA')], false)).toBe('MICHAJLOVIČOVÁ/KUBITA')
  })

  it('keeps a compound surname whole', () => {
    expect(crewSurnames('NOVÁK KOVÁŘ Eva/ČERNÝ Jan', [person('NOVÁK KOVÁŘ'), person('ČERNÝ')], false)).toBe('NOVÁK KOVÁŘ/ČERNÝ')
  })

  it('takes the surnames from the name split at "/" while the members are not known', () => {
    expect(crewSurnames('INDRUCHOVÁ Daniela/KUDĚJ Jan', null, false)).toBe('INDRUCHOVÁ/KUDĚJ')
    expect(crewSurnames('NOVÁK KOVÁŘ Eva/ČERNÝ Jan', null, null)).toBe('NOVÁK KOVÁŘ/ČERNÝ')
  })

  it('takes a half that has no given name whole', () => {
    expect(crewSurnames('NOVÁK/ČERNÝ Jan', null, false)).toBe('NOVÁK/ČERNÝ')
  })

  it('gives nothing when a member has no family name, so the whole name is shown', () => {
    expect(crewSurnames('PAULŮ Erika/MERENUS Jan', [person('PAULŮ'), person('')], false)).toBeNull()
  })

  it('gives nothing for a single boat or a name that does not split in two', () => {
    expect(crewSurnames('KREJČÍ Jakub', [person('KREJČÍ', 'Jakub')], false)).toBeNull()
    expect(crewSurnames('KREJČÍ Jakub', null, false)).toBeNull()
    expect(crewSurnames('A B/C D/E F', null, false)).toBeNull()
  })

  it('gives nothing for a team, whatever its name holds', () => {
    expect(crewSurnames('Team A/B', [person('A'), person('B')], true)).toBeNull()
  })

  it('gives nothing for an empty name', () => {
    expect(crewSurnames(null, null, null)).toBeNull()
  })
})
