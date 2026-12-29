import { useMemo } from 'react'
import { shownAssets, DEFAULT_ASSETS, NO_ASSET, type AssetConfig } from '@/utils/assetStorage'

/**
 * Resolved asset URLs; null where nothing is shown in that place
 */
export interface ResolvedAssets {
  /** Main logo URL (top-left corner) */
  logoUrl: string | null
  /** Partner/sponsor logo URL (top-right corner) */
  partnerLogoUrl: string | null
  /** Footer sponsor banner URL */
  footerImageUrl: string | null
}

/** The image of one place: its URL, null for nothing, the default graphic when not set. */
function resolve(shown: AssetConfig, key: keyof AssetConfig): string | null {
  const value = shown[key]
  if (value === NO_ASSET) return null
  return value ?? DEFAULT_ASSETS[key]
}

/**
 * Resolves the images, per place, in this priority:
 * 1. an image pushed by the server (localStorage)
 * 2. the URL parameter (no data URIs)
 * 3. "none" pushed by the server or named in the URL: nothing is shown
 * 4. the default graphic
 *
 * @example
 * ```tsx
 * const assets = useAssets()
 * <TopBar logoUrl={assets.logoUrl} partnerLogoUrl={assets.partnerLogoUrl} />
 * <Footer imageUrl={assets.footerImageUrl} />
 * ```
 */
export function useAssets(): ResolvedAssets {
  return useMemo(() => {
    const shown = shownAssets()
    return {
      logoUrl: resolve(shown, 'logoUrl'),
      partnerLogoUrl: resolve(shown, 'partnerLogoUrl'),
      footerImageUrl: resolve(shown, 'footerImageUrl'),
    }
  }, [])
}

export default useAssets
