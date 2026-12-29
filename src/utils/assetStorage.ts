/**
 * Asset Storage - localStorage persistence for custom assets
 *
 * Stores custom logo and image URLs received via ConfigPush from C123 Server.
 * Supports relative URLs, absolute URLs, and data URIs.
 *
 * Each image has three states: not set (the default graphic), "none" (nothing is shown
 * in that place) and an image.
 */

const STORAGE_KEY = 'csb-assets'
const CLIENT_ID_KEY = 'c123-clientId'

/**
 * The clientId of the page: the URL parameter, else the one a push assigned. Boards of one browser profile share
 * localStorage, so each keeps its images under its own clientId; a board without one uses the plain key.
 */
function pageClientId(search?: string): string | null {
  try {
    const fromUrl = new URLSearchParams(search ?? window.location.search).get('clientId')
    return fromUrl || window.localStorage.getItem(CLIENT_ID_KEY)
  } catch {
    return null
  }
}

/** The storage key of a board; `clientId` undefined means the one of the page. */
function storageKey(clientId?: string | null, search?: string): string {
  const id = clientId === undefined ? pageClientId(search) : clientId
  return id ? `${STORAGE_KEY}:${id}` : STORAGE_KEY
}

/** The stored and pushed value for a place that shows nothing. */
export const NO_ASSET = 'none'

/**
 * Asset configuration
 */
export interface AssetConfig {
  /** Main logo URL (top-left corner) */
  logoUrl?: string
  /** Partner/sponsor logo URL (top-right corner) */
  partnerLogoUrl?: string
  /** Footer sponsor banner URL */
  footerImageUrl?: string
}

/**
 * Default asset URLs (used as fallback)
 */
export const DEFAULT_ASSETS: Required<AssetConfig> = {
  logoUrl: 'assets/default-logo.svg',
  partnerLogoUrl: 'assets/default-partner.svg',
  footerImageUrl: 'assets/default-footer.svg',
}

const ASSET_KEYS = ['logoUrl', 'partnerLogoUrl', 'footerImageUrl'] as const

/** An image, or "none" for a place that shows nothing. */
function isAssetValue(value: unknown): value is string {
  return typeof value === 'string' && (value.trim() === NO_ASSET || isValidAssetUrl(value))
}

/**
 * Blocked URL schemes that should be rejected
 */
const BLOCKED_SCHEMES = ['javascript:', 'vbscript:', 'ftp:', 'file:', 'mailto:', 'tel:']

/**
 * Validate asset URL format
 *
 * Valid formats:
 * - Relative URL: /assets/logo.png, assets/logo.png
 * - Absolute URL: http://example.com/logo.png, https://example.com/logo.png
 * - Data URI: data:image/png;base64,...
 *
 * Blocked formats:
 * - javascript:, vbscript:, ftp:, file:, mailto:, tel:
 *
 * @param url - URL to validate
 * @returns true if URL is valid format
 */
export function isValidAssetUrl(url: string): boolean {
  if (!url || typeof url !== 'string') {
    return false
  }

  // Trim whitespace
  const trimmed = url.trim()
  if (trimmed.length === 0) {
    return false
  }

  // Check for blocked schemes first
  const lowerUrl = trimmed.toLowerCase()
  for (const scheme of BLOCKED_SCHEMES) {
    if (lowerUrl.startsWith(scheme)) {
      return false
    }
  }

  // Absolute URL (http:// or https://)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return true
  }

  // Data URI (data:image/...)
  if (trimmed.startsWith('data:image/')) {
    return true
  }

  // Relative URL (starts with / or alphanumeric without scheme)
  // Already checked blocked schemes above
  if (trimmed.startsWith('/') || /^[a-zA-Z0-9]/.test(trimmed)) {
    // Make sure it's not some other URL scheme we missed
    // Valid relative URLs don't contain `:` before the first `/`
    const colonIndex = trimmed.indexOf(':')
    const slashIndex = trimmed.indexOf('/')
    if (colonIndex === -1 || (slashIndex !== -1 && slashIndex < colonIndex)) {
      return true
    }
  }

  return false
}

/**
 * Check if URL is a data URI (too large for URL params)
 *
 * @param url - URL to check
 * @returns true if URL is a data URI
 */
export function isDataUri(url: string): boolean {
  return typeof url === 'string' && url.trim().startsWith('data:')
}

/**
 * Save asset configuration to localStorage
 *
 * @param assets - Asset configuration to save
 * @returns true when the state was stored
 */
export function saveAssets(assets: AssetConfig, clientId?: string | null): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false
  }

  try {
    // Validate each asset before saving
    const validated: AssetConfig = {}
    for (const key of ASSET_KEYS) {
      const value = assets[key]
      if (isAssetValue(value)) validated[key] = value.trim()
    }

    // Only save if we have at least one valid asset
    if (Object.keys(validated).length > 0) {
      const key = storageKey(clientId)
      window.localStorage.setItem(key, JSON.stringify(validated))
      // A board with its own clientId no longer reads the plain key; keeping it only fills the quota
      if (key !== STORAGE_KEY) window.localStorage.removeItem(STORAGE_KEY)
      return true
    }
  } catch (err) {
    console.warn('assetStorage: Failed to save assets to localStorage:', err)
  }
  return false
}

/**
 * Load asset configuration from localStorage
 *
 * @returns Asset configuration or null if not found/invalid
 */
export function loadAssets(clientId?: string | null, search?: string): AssetConfig | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null
  }

  try {
    const stored = window.localStorage.getItem(storageKey(clientId, search))
    if (!stored) {
      return null
    }

    const parsed = JSON.parse(stored) as AssetConfig

    // Validate each value after loading
    const validated: AssetConfig = {}
    for (const key of ASSET_KEYS) {
      const value = parsed[key]
      if (isAssetValue(value)) validated[key] = value
    }

    return Object.keys(validated).length > 0 ? validated : null
  } catch (err) {
    console.warn('assetStorage: Failed to load assets from localStorage:', err)
    return null
  }
}

/**
 * Clear asset configuration from localStorage
 *
 * Used to reset to default assets
 */
export function clearAssets(clientId?: string | null): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }

  try {
    window.localStorage.removeItem(storageKey(clientId))
  } catch (err) {
    console.warn('assetStorage: Failed to clear assets from localStorage:', err)
  }
}

/**
 * Clear a specific asset from localStorage
 *
 * Used when server sends null for an asset (reset to default)
 *
 * @param key - Asset key to clear ('logoUrl', 'partnerLogoUrl', or 'footerImageUrl')
 */
export function clearAsset(key: keyof AssetConfig, clientId?: string | null): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }

  try {
    const current = loadAssets(clientId)
    if (!current) {
      return // Nothing to clear
    }

    delete current[key]

    // If no assets left, remove the entire storage
    if (Object.keys(current).length === 0) {
      window.localStorage.removeItem(storageKey(clientId))
    } else {
      window.localStorage.setItem(storageKey(clientId), JSON.stringify(current))
    }
  } catch (err) {
    console.warn(`assetStorage: Failed to clear asset ${key} from localStorage:`, err)
  }
}

/**
 * Parse asset URLs from URL parameters
 *
 * Only accepts relative and absolute URLs (not data URIs - too large for URL params) and "none"
 *
 * @returns Asset configuration from URL params (data URIs filtered out)
 */
export function getAssetsFromUrlParams(search?: string): AssetConfig {
  if (search === undefined && typeof window === 'undefined') {
    return {}
  }

  const params = new URLSearchParams(search ?? window.location.search)
  const assets: AssetConfig = {}

  for (const key of ASSET_KEYS) {
    const value = params.get(key)
    if (!value) continue
    if (value === NO_ASSET || (isValidAssetUrl(value) && !isDataUri(value))) {
      assets[key] = value
    } else if (isDataUri(value)) {
      console.warn(`assetStorage: Data URI not allowed in URL params for ${key} (use ConfigPush instead)`)
    }
  }

  return assets
}

/**
 * What the board shows in each place: an image URL, "none" for nothing, and the key left out where the
 * default graphic shows. Priority: a pushed image, then the URL parameter, then a pushed none.
 *
 * @param search - the page's query string; the current page when omitted
 */
export function shownAssets(search?: string): AssetConfig {
  const stored = loadAssets(undefined, search) ?? {}
  const fromUrl = getAssetsFromUrlParams(search)
  const shown: AssetConfig = {}
  for (const key of ASSET_KEYS) {
    const pushed = stored[key]
    const param = fromUrl[key]
    if (pushed && pushed !== NO_ASSET) shown[key] = pushed
    else if (param) shown[key] = param
    else if (pushed === NO_ASSET) shown[key] = NO_ASSET
  }
  return shown
}
