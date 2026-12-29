/**
 * C123 Server Discovery Client
 *
 * Reference implementation for discovering C123 Server on a local network.
 * Kept in this repository; the server only answers `/api/discover`.
 *
 * Usage:
 *   const serverUrl = await discoverC123Server();
 *   if (serverUrl) {
 *     const ws = new WebSocket(`${serverUrl.replace('http', 'ws')}/ws`);
 *   }
 */

import type { Clock } from '../clock/clock'
import { productionClock } from '../clock/productionClock'

// =============================================================================
// Configuration
// =============================================================================

/** Default C123 Server port */
export const C123_PORT = 27123

/** Timeout for discovery probe requests (ms) - subnet scan */
export const DISCOVERY_TIMEOUT = 200

/** Timeout for cached/explicit server probe (ms) - longer for reliability */
export const PROBE_TIMEOUT = 3000

/** LocalStorage key for caching discovered server */
export const STORAGE_KEY = 'c123-server-url'

/** LocalStorage key for storing server-assigned clientId */
export const CLIENT_ID_STORAGE_KEY = 'c123-clientId'

// =============================================================================
// Types
// =============================================================================

/** Response from /api/discover endpoint */
export interface DiscoverResponse {
  service: 'c123-server'
  version: string
  port: number
  eventName?: string
}

/** Options for discovery */
export interface DiscoveryOptions {
  /** Override default port (27123) */
  port?: number
  /** Override probe timeout (200ms) */
  timeout?: number
  /** Disable localStorage caching */
  noCache?: boolean
  /** Skip URL parameter check */
  ignoreUrlParam?: boolean
  /** Custom subnets to scan (e.g., ['192.168.1', '10.0.0']) */
  subnets?: string[]
  /** The Clock the probe timeouts run on (default: the production Clock) */
  clock?: Clock
}

/**
 * A fetch whose response is read by `read`, all within `timeout` ms: the Clock's `setTimeout` aborts the
 * request, headers and body alike, in place of `AbortSignal.timeout`. The timer is cleared once `read` settles.
 */
async function fetchWithin<T>(
  url: string,
  timeout: number,
  clock: Clock,
  read: (response: Response) => Promise<T>
): Promise<T> {
  const controller = new AbortController()
  const handle = clock.setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      // Prevent CORS preflight for faster probing
      mode: 'cors',
      credentials: 'omit',
    })
    return await read(response)
  } finally {
    clock.clearTimeout(handle)
  }
}

// =============================================================================
// Main Discovery Function
// =============================================================================

/**
 * Discover C123 Server on the local network.
 *
 * Discovery priority:
 * 1. URL parameter `?server=host:port` - explicit configuration
 * 2. Cached server from localStorage - verify if still alive
 * 3. Subnet scan - starting from hosting server IP
 *
 * @param options - Discovery configuration options
 * @returns Server URL (e.g., "http://192.168.1.50:27123") or null if not found
 *
 * @example
 * const server = await discoverC123Server();
 * if (server) {
 *   console.log('Found server:', server);
 * } else {
 *   console.log('No server found, show manual config UI');
 * }
 */
export async function discoverC123Server(
  options: DiscoveryOptions = {}
): Promise<string | null> {
  const port = options.port ?? C123_PORT
  const scanTimeout = options.timeout ?? DISCOVERY_TIMEOUT
  const probeTimeout = PROBE_TIMEOUT // Longer timeout for explicit/cached servers
  const clock = options.clock ?? productionClock

  // 1. Check URL parameter (with longer timeout)
  if (!options.ignoreUrlParam) {
    const urlParam = new URLSearchParams(location.search).get('server')
    if (urlParam) {
      const url = normalizeServerUrl(urlParam, port)
      if (await isServerAlive(url, probeTimeout, clock)) {
        if (!options.noCache) saveToCache(url)
        return url
      }
    }
  }

  // 2. Check cached server (with longer timeout)
  // If cache fails, fall through to subnet scan (autodiscover)
  if (!options.noCache) {
    const cached = getFromCache()
    if (cached) {
      if (await isServerAlive(cached, probeTimeout, clock)) {
        return cached
      }
      // Cache server not responding - clear cache and continue to autodiscover
      clearCache()
    }
  }

  // 3. Scan subnets (autodiscover with short timeout for speed)
  const subnets = options.subnets ?? getSubnetsToScan()
  for (const subnet of subnets) {
    const discovered = await scanSubnet(subnet, port, scanTimeout, clock)
    if (discovered) {
      if (!options.noCache) saveToCache(discovered)
      return discovered
    }
  }

  return null
}

// =============================================================================
// IP Detection
// =============================================================================

/**
 * Get IP address of the server hosting the scoreboard.
 *
 * If the scoreboard is served from an IP address (common in local networks),
 * that IP is returned directly. Otherwise, falls back to common LAN patterns.
 *
 * @returns IP address string (e.g., "192.168.1.50")
 */
export function getHostingServerIP(): string {
  const hostname = location.hostname

  // If already an IP address, use it
  if (isIPAddress(hostname)) {
    return hostname
  }

  // Localhost - likely development
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return '127.0.0.1'
  }

  // Fallback: common local network gateway
  return '192.168.1.1'
}

/**
 * Get the subnets to scan: the page's own /24 only.
 *
 * A connect that nobody answers stays open in the browser until the system gives up, and enough
 * of them stop every other HTTP request of the browser, the board's own reads included. Guessed
 * subnets are routed away and dropped silently, so they are not scanned; a page opened by a
 * host name has no subnet to scan. Such a server is given by `?server=`.
 */
export function getSubnetsToScan(): string[] {
  const hostname = location.hostname
  if (hostname !== 'localhost' && !isIPAddress(hostname)) return []
  return [getHostingServerIP().split('.').slice(0, 3).join('.')]
}

// =============================================================================
// Subnet Scanning
// =============================================================================

/**
 * Scan a subnet for C123 Server.
 *
 * Scans in an optimized order: starts from IP ending in .1 (common for servers),
 * then .2, .10, .100, etc., followed by remaining addresses.
 *
 * @param subnet - Subnet prefix (e.g., "192.168.1")
 * @param port - Port to probe (default: 27123)
 * @param timeout - Probe timeout in ms (default: 200)
 * @param clock - The Clock the probe timeouts run on
 * @returns Server URL or null if not found
 */
export async function scanSubnet(
  subnet: string,
  port: number = C123_PORT,
  timeout: number = DISCOVERY_TIMEOUT,
  clock: Clock = productionClock
): Promise<string | null> {
  // Generate IPs in optimized order
  const priorityHosts = [1, 2, 10, 100, 50, 150, 200, 254]
  const ipsToScan: string[] = []

  // Add priority hosts first
  for (const host of priorityHosts) {
    ipsToScan.push(`${subnet}.${host}`)
  }

  // Add remaining hosts
  for (let host = 3; host <= 254; host++) {
    if (!priorityHosts.includes(host)) {
      ipsToScan.push(`${subnet}.${host}`)
    }
  }

  // Scan in batches for performance
  const BATCH_SIZE = 20
  for (let i = 0; i < ipsToScan.length; i += BATCH_SIZE) {
    const batch = ipsToScan.slice(i, i + BATCH_SIZE)
    const results = await Promise.all(
      batch.map((ip) => probeServer(ip, port, timeout, clock).catch(() => null))
    )

    const found = results.find((r) => r !== null)
    if (found) return found
  }

  return null
}

/**
 * Probe a single IP for C123 Server.
 *
 * @param ip - IP address to probe
 * @param port - Port to probe
 * @param timeout - Request timeout in ms
 * @returns Server URL if found, null otherwise
 */
export async function probeServer(
  ip: string,
  port: number = C123_PORT,
  timeout: number = DISCOVERY_TIMEOUT,
  clock: Clock = productionClock
): Promise<string | null> {
  const url = `http://${ip}:${port}`
  try {
    const found = await fetchWithin(`${url}/api/discover`, timeout, clock, async (response) => {
      if (!response.ok) return false
      const data: DiscoverResponse = await response.json()
      return data.service === 'c123-server'
    })
    if (found) return url
  } catch {
    // Timeout or network error - server not found at this IP
  }

  return null
}

// =============================================================================
// Server Verification
// =============================================================================

/**
 * Check if a server URL is responding.
 *
 * @param url - Server URL to check (e.g., "http://192.168.1.50:27123")
 * @param timeout - Request timeout in ms
 * @param clock - The Clock the timeout runs on
 * @returns true if server responds correctly
 */
export async function isServerAlive(
  url: string,
  timeout: number = DISCOVERY_TIMEOUT,
  clock: Clock = productionClock
): Promise<boolean> {
  try {
    return await fetchWithin(`${url}/api/discover`, timeout, clock, async (response) => {
      if (!response.ok) return false
      const data: DiscoverResponse = await response.json()
      return data.service === 'c123-server'
    })
  } catch {
    return false
  }
}

/**
 * Check if a URL is a C123 Server.
 * Alias for isServerAlive for clarity in fallback logic.
 */
export const isC123Server = isServerAlive

/**
 * Get server information.
 *
 * @param url - Server URL
 * @param timeout - Request timeout in ms
 * @returns Server info or null if not reachable
 */
export async function getServerInfo(
  url: string,
  timeout: number = DISCOVERY_TIMEOUT * 5,
  clock: Clock = productionClock
): Promise<DiscoverResponse | null> {
  try {
    return await fetchWithin(`${url}/api/discover`, timeout, clock, async (response) =>
      response.ok ? ((await response.json()) as DiscoverResponse) : null
    )
  } catch {
    return null
  }
}

// =============================================================================
// URL Utilities
// =============================================================================

/**
 * Normalize server URL (add protocol and port if missing).
 *
 * @param input - User input (e.g., "192.168.1.50", "server.local:8080")
 * @param defaultPort - Port to use if not specified. Ignored when the resolved
 *   scheme is https (the TLS proxy owns the port).
 * @returns Normalized URL (e.g., "http://192.168.1.50:27123")
 */
export function normalizeServerUrl(
  input: string,
  defaultPort: number = C123_PORT
): string {
  let url = input.trim()

  // Add protocol if missing. Follow the page protocol: a bare host on an HTTPS
  // page must not downgrade to http:// and get blocked as mixed content.
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    const protocol =
      typeof window !== 'undefined' && window.location.protocol === 'https:'
        ? 'https://'
        : 'http://'
    url = `${protocol}${url}`
  }

  // Add port if missing. Not for https: the server itself speaks plain HTTP,
  // so https means a TLS reverse proxy in front of it, which listens on the
  // standard port; appending the default port would point past the proxy.
  const protocolEnd = url.indexOf('//') + 2
  const pathStart = url.indexOf('/', protocolEnd)
  const hostPart =
    pathStart === -1 ? url.slice(protocolEnd) : url.slice(protocolEnd, pathStart)

  if (!url.startsWith('https://') && !hostPart.includes(':')) {
    if (pathStart === -1) {
      url = `${url}:${defaultPort}`
    } else {
      url = `${url.slice(0, pathStart)}:${defaultPort}${url.slice(pathStart)}`
    }
  }

  return url
}

/**
 * Extract WebSocket URL from HTTP server URL.
 *
 * @param httpUrl - HTTP server URL (e.g., "http://192.168.1.50:27123")
 * @param clientId - Optional client ID for identification (used when multiple clients on same machine)
 * @returns WebSocket URL (e.g., "ws://192.168.1.50:27123/ws" or "ws://192.168.1.50:27123/ws?clientId=xxx")
 */
export function getWebSocketUrl(httpUrl: string, clientId?: string): string {
  const wsUrl = httpUrl.replace(/^http/, 'ws') + '/ws'
  if (clientId) {
    return `${wsUrl}?clientId=${encodeURIComponent(clientId)}`
  }
  return wsUrl
}

/**
 * Get clientId with fallback chain: URL param → localStorage → null
 *
 * Priority:
 * 1. URL parameter `?clientId=xxx` - explicit per-session configuration
 * 2. localStorage (server-assigned) - persisted from ConfigPush
 * 3. null - let server identify by IP
 *
 * The clientId is used to identify this scoreboard instance to the C123 Server.
 * This is useful when running multiple scoreboards on the same machine.
 *
 * @returns Client ID or null if not specified
 */
export function getClientIdFromUrl(): string | null {
  // 1. URL parameter has highest priority
  const params = new URLSearchParams(window.location.search)
  const urlClientId = params.get('clientId')
  if (urlClientId) {
    return urlClientId
  }

  // 2. Check localStorage (server-assigned clientId)
  return getStoredClientId()
}

/**
 * Get clientId from localStorage.
 *
 * @returns Stored clientId or null
 */
export function getStoredClientId(): string | null {
  try {
    return localStorage.getItem(CLIENT_ID_STORAGE_KEY)
  } catch {
    // localStorage might be unavailable
    return null
  }
}

/**
 * Save server-assigned clientId to localStorage.
 *
 * Called when server sends a new clientId via ConfigPush.
 *
 * @param clientId - Client ID assigned by server
 */
export function saveClientId(clientId: string): void {
  try {
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, clientId)
  } catch {
    // localStorage might be unavailable
  }
}

/**
 * Clear stored clientId.
 *
 * Use when resetting to IP-based identification.
 */
export function clearClientId(): void {
  try {
    localStorage.removeItem(CLIENT_ID_STORAGE_KEY)
  } catch {
    // Ignore errors
  }
}

// =============================================================================
// Cache Management
// =============================================================================

/**
 * Save server URL to localStorage cache.
 */
export function saveToCache(url: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, url)
  } catch {
    // localStorage might be unavailable (private browsing, etc.)
  }
}

/**
 * Get cached server URL.
 */
export function getFromCache(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * Clear cached server URL.
 */
export function clearCache(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore errors
  }
}

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Check if a string is a valid IPv4 address.
 */
function isIPAddress(str: string): boolean {
  return /^\d+\.\d+\.\d+\.\d+$/.test(str)
}
