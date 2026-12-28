import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  normalizeServerUrl,
  getSubnetsToScan,
  getClientIdFromUrl,
  getStoredClientId,
  saveClientId,
  clearClientId,
  CLIENT_ID_STORAGE_KEY,
} from './discovery-client'

// =============================================================================
// Mock Setup
// =============================================================================

// Save original location
const originalLocation = window.location

// Mock localStorage
const mockLocalStorage = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      store = {}
    }),
    get _store() {
      return store
    },
  }
})()

// =============================================================================
// Tests
// =============================================================================

describe('clientId functions', () => {
  beforeEach(() => {
    // Reset localStorage mock
    mockLocalStorage.clear()
    vi.stubGlobal('localStorage', mockLocalStorage)

    // Reset URL
    Object.defineProperty(window, 'location', {
      value: {
        ...originalLocation,
        search: '',
      },
      writable: true,
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    })
  })

  // ===========================================================================
  // getStoredClientId
  // ===========================================================================

  describe('getStoredClientId', () => {
    it('returns null when no clientId is stored', () => {
      expect(getStoredClientId()).toBeNull()
    })

    it('returns stored clientId', () => {
      mockLocalStorage.setItem(CLIENT_ID_STORAGE_KEY, 'my-client-id')
      expect(getStoredClientId()).toBe('my-client-id')
    })

    it('handles localStorage errors gracefully', () => {
      mockLocalStorage.getItem.mockImplementationOnce(() => {
        throw new Error('localStorage unavailable')
      })
      expect(getStoredClientId()).toBeNull()
    })
  })

  // ===========================================================================
  // saveClientId
  // ===========================================================================

  describe('saveClientId', () => {
    it('saves clientId to localStorage', () => {
      saveClientId('new-client-id')
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        CLIENT_ID_STORAGE_KEY,
        'new-client-id'
      )
    })

    it('handles localStorage errors gracefully', () => {
      mockLocalStorage.setItem.mockImplementationOnce(() => {
        throw new Error('localStorage unavailable')
      })
      // Should not throw
      expect(() => saveClientId('test')).not.toThrow()
    })
  })

  // ===========================================================================
  // clearClientId
  // ===========================================================================

  describe('clearClientId', () => {
    it('removes clientId from localStorage', () => {
      mockLocalStorage.setItem(CLIENT_ID_STORAGE_KEY, 'to-be-cleared')
      clearClientId()
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(CLIENT_ID_STORAGE_KEY)
    })

    it('handles localStorage errors gracefully', () => {
      mockLocalStorage.removeItem.mockImplementationOnce(() => {
        throw new Error('localStorage unavailable')
      })
      // Should not throw
      expect(() => clearClientId()).not.toThrow()
    })
  })

  // ===========================================================================
  // getClientIdFromUrl - with fallback to localStorage
  // ===========================================================================

  describe('getClientIdFromUrl', () => {
    it('returns null when no clientId in URL or localStorage', () => {
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, search: '' },
        writable: true,
      })
      expect(getClientIdFromUrl()).toBeNull()
    })

    it('returns clientId from URL parameter', () => {
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, search: '?clientId=url-client-id' },
        writable: true,
      })
      expect(getClientIdFromUrl()).toBe('url-client-id')
    })

    it('returns clientId from localStorage when not in URL', () => {
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, search: '' },
        writable: true,
      })
      mockLocalStorage.setItem(CLIENT_ID_STORAGE_KEY, 'stored-client-id')
      expect(getClientIdFromUrl()).toBe('stored-client-id')
    })

    it('URL parameter takes priority over localStorage', () => {
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, search: '?clientId=url-priority' },
        writable: true,
      })
      mockLocalStorage.setItem(CLIENT_ID_STORAGE_KEY, 'stored-fallback')
      expect(getClientIdFromUrl()).toBe('url-priority')
    })

    it('returns clientId with other URL parameters present', () => {
      Object.defineProperty(window, 'location', {
        value: {
          ...originalLocation,
          search: '?server=192.168.1.50&clientId=my-id&type=ledwall',
        },
        writable: true,
      })
      expect(getClientIdFromUrl()).toBe('my-id')
    })

    it('handles URL-encoded clientId', () => {
      Object.defineProperty(window, 'location', {
        value: {
          ...originalLocation,
          search: '?clientId=my%20client%20id',
        },
        writable: true,
      })
      expect(getClientIdFromUrl()).toBe('my client id')
    })

    it('handles empty clientId in URL (falls back to localStorage)', () => {
      Object.defineProperty(window, 'location', {
        value: {
          ...originalLocation,
          search: '?clientId=',
        },
        writable: true,
      })
      mockLocalStorage.setItem(CLIENT_ID_STORAGE_KEY, 'stored-fallback')
      // Empty string from URL is falsy, should fall back to localStorage
      expect(getClientIdFromUrl()).toBe('stored-fallback')
    })
  })

  // ===========================================================================
  // Integration: Full clientId persistence flow
  // ===========================================================================

  describe('clientId persistence flow', () => {
    it('new clientId can be saved and retrieved', () => {
      // Initially no clientId
      expect(getStoredClientId()).toBeNull()

      // Server assigns clientId
      saveClientId('server-assigned-id')

      // Now it's available
      expect(getStoredClientId()).toBe('server-assigned-id')

      // And getClientIdFromUrl returns it
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, search: '' },
        writable: true,
      })
      expect(getClientIdFromUrl()).toBe('server-assigned-id')
    })

    it('clearClientId resets to IP-based identification', () => {
      saveClientId('to-be-cleared')
      expect(getStoredClientId()).toBe('to-be-cleared')

      clearClientId()

      expect(getStoredClientId()).toBeNull()
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, search: '' },
        writable: true,
      })
      expect(getClientIdFromUrl()).toBeNull()
    })

    it('URL clientId always overrides stored value', () => {
      // Store a clientId
      saveClientId('stored-id')

      // Access with URL override
      Object.defineProperty(window, 'location', {
        value: { ...originalLocation, search: '?clientId=override-id' },
        writable: true,
      })

      // URL wins
      expect(getClientIdFromUrl()).toBe('override-id')

      // But stored value is still there
      expect(getStoredClientId()).toBe('stored-id')
    })
  })
})

describe('normalizeServerUrl', () => {
  const stubLocation = (href: string) => {
    const url = new URL(href)
    Object.defineProperty(window, 'location', {
      value: { ...originalLocation, protocol: url.protocol, search: '' },
      writable: true,
    })
  }

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    })
  })

  it('does not append the default port to an https URL', () => {
    expect(normalizeServerUrl('https://c123-server.timing')).toBe(
      'https://c123-server.timing'
    )
  })

  it('keeps an explicit port on an https URL', () => {
    expect(normalizeServerUrl('https://server.example.com:8443')).toBe(
      'https://server.example.com:8443'
    )
  })

  it('makes a bare host https on an HTTPS page, without the default port', () => {
    stubLocation('https://c123-server.timing/')
    expect(normalizeServerUrl('other-server.timing')).toBe(
      'https://other-server.timing'
    )
    expect(normalizeServerUrl('other-server.timing', 9999)).toBe(
      'https://other-server.timing'
    )
  })

  it('keeps an explicit port on a bare host on an HTTPS page', () => {
    stubLocation('https://c123-server.timing/')
    expect(normalizeServerUrl('other-server.timing:8443')).toBe(
      'https://other-server.timing:8443'
    )
  })

  it('normalises a bare host on an http page as before', () => {
    stubLocation('http://192.168.1.50:8080/')
    expect(normalizeServerUrl('192.168.1.60')).toBe('http://192.168.1.60:27123')
    expect(normalizeServerUrl('192.168.1.60:8080')).toBe(
      'http://192.168.1.60:8080'
    )
  })

  it('adds the default port to an http URL without one, keeping the path', () => {
    expect(normalizeServerUrl('http://192.168.1.50/api')).toBe(
      'http://192.168.1.50:27123/api'
    )
  })
})

// A connect that nobody answers stays open in the browser until the system gives up, and about
// 256 of them stop every other HTTP request of the browser, so one scan may leave only the
// page's own subnet behind.
describe('getSubnetsToScan', () => {
  const stubHostname = (hostname: string) => {
    Object.defineProperty(window, 'location', {
      value: { ...originalLocation, hostname },
      writable: true,
    })
  }

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    })
  })

  it('scans the own /24 of a page opened by IP address, nothing guessed', () => {
    stubHostname('10.20.30.40')
    expect(getSubnetsToScan()).toEqual(['10.20.30'])
  })

  it('scans 127.0.0 for a page on localhost', () => {
    stubHostname('localhost')
    expect(getSubnetsToScan()).toEqual(['127.0.0'])
  })

  it('scans nothing when the page is opened by a host name', () => {
    stubHostname('timing.example.org')
    expect(getSubnetsToScan()).toEqual([])
  })
})
