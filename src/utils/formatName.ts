/**
 * Maximum length for displayed name before truncation.
 * This ensures names fit within the UI layout.
 */
const MAX_NAME_LENGTH = 25

/**
 * Formats a competitor name for display.
 *
 * Input formats from data:
 * - Combined: "KREJČÍ Jakub", "NOVÁK Matyáš"
 * - Separate fields: familyName="KREJČÍ", givenName="Jakub"
 *
 * Output format: "KREJČÍ Jakub" (PŘÍJMENÍ Jméno)
 */
export function formatName(
  name: string | null | undefined,
  familyName?: string | null,
  givenName?: string | null
): string {
  // If we have separate family/given names, use them
  if (familyName && givenName) {
    const combined = `${familyName.trim()} ${givenName.trim()}`
    return truncateName(combined)
  }

  // If we have family name only
  if (familyName && !givenName) {
    return truncateName(familyName.trim())
  }

  // Use the combined name field
  if (!name) {
    return ''
  }

  const trimmed = name.trim()
  if (trimmed === '') {
    return ''
  }

  return truncateName(trimmed)
}

/**
 * Truncates a name if it exceeds MAX_NAME_LENGTH.
 * Tries to truncate at word boundary if possible.
 */
function truncateName(name: string): string {
  if (name.length <= MAX_NAME_LENGTH) {
    return name
  }

  // Try to find a word boundary before max length
  const truncateAt = name.lastIndexOf(' ', MAX_NAME_LENGTH - 1)

  if (truncateAt > MAX_NAME_LENGTH * 0.5) {
    // Found a reasonable word boundary
    return name.slice(0, truncateAt).trim()
  }

  // No good word boundary, just truncate
  return name.slice(0, MAX_NAME_LENGTH - 1).trim() + '…'
}

/** The surname of one half of a crew name, "FAMILY Given": its leading words in capitals, else the whole half. */
function surnameOf(half: string): string {
  const words = half.trim().split(/\s+/)
  const firstGiven = words.findIndex((w) => w !== w.toUpperCase())
  return firstGiven > 0 ? words.slice(0, firstGiven).join(' ') : words.join(' ')
}

/**
 * A two-person crew is drawn by its two surnames, "INDRUCHOVÁ/KUDĚJ", whatever the length: the stylesheet ends
 * what is still too wide. The surnames come from the members when there are two, otherwise from the name split
 * at "/". Nothing for a team, a single boat, a member without a family name or a name that does not split in two:
 * the caller then shows the whole name as `formatName` has it.
 */
export function crewSurnames(
  name: string | null | undefined,
  members: readonly { familyName?: string }[] | null | undefined,
  isTeam: boolean | null | undefined
): string | null {
  if (isTeam === true) return null
  let surnames: string[]
  if (members?.length === 2) {
    surnames = members.map((m) => m.familyName?.trim() ?? '')
  } else {
    const halves = name?.split('/') ?? []
    surnames = halves.length === 2 ? halves.map(surnameOf) : []
  }
  return surnames.length === 2 && surnames.every(Boolean) ? surnames.join('/') : null
}
