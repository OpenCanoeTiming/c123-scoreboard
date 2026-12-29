import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFakeClock } from '../clock/fakeClock'
import { loadAssets, saveAssets } from '../utils/assetStorage'
import {
  CLIENT_RECONNECT_DELAY_MS,
  startClientChannel,
  type ClientPage,
  type OpenClientSocket,
  type SocketHandlers,
} from './clientChannel'

// Shapes pinned here are today's (c123-server RULINGS R-26, ARCHITECTURE §8): the ConfigPush, ClientState and
// ForceRefresh messages the on-site process sends and reads on `/ws/client`, and the ConfigPush handling the
// board has today (URL parameters read by the layout, assets and clientId in localStorage).

const SERVER = 'http://scoreboard-host:27123'
const START = Date.parse('2026-09-15T10:00:00.000Z')

type FakeSocket = { url: string; on: SocketHandlers; sent: unknown[]; closed: boolean }

function setup(href = 'http://board.local/?server=scoreboard-host') {
  const clock = createFakeClock(START)
  const sockets: FakeSocket[] = []
  const navigations: string[] = []
  let reloads = 0
  const current = href

  const openSocket: OpenClientSocket = (url, on) => {
    const socket: FakeSocket = { url, on, sent: [], closed: false }
    sockets.push(socket)
    return {
      send: (data) => socket.sent.push(JSON.parse(data)),
      close: () => {
        socket.closed = true
      },
    }
  }
  const page: ClientPage = {
    href: () => current,
    navigate: (to) => {
      navigations.push(to)
    },
    reload: () => {
      reloads++
    },
  }

  const stop = startClientChannel({ serverUrl: SERVER, openSocket, clock, page, version: '3.0.0' })
  return {
    clock,
    sockets,
    navigations,
    reloads: () => reloads,
    stop,
    last: () => sockets[sockets.length - 1]!,
    push: (data: unknown) =>
      sockets[sockets.length - 1]!.on.message(
        JSON.stringify({ type: 'ConfigPush', timestamp: '2026-09-15T10:00:00.000Z', data })
      ),
  }
}

const CAPABILITIES = ['configPush', 'forceRefresh', 'clientIdPush', 'scrollToFinished', 'browseAfterHighlight', 'assetManagement']

afterEach(() => {
  localStorage.clear()
})

describe('client channel: path and clientId', () => {
  it('opens its own WebSocket on /ws/client, never on /ws, without a clientId when none is known', () => {
    const t = setup()
    expect(t.sockets.map((s) => s.url)).toEqual(['ws://scoreboard-host:27123/ws/client'])
    t.stop()
  })

  it('names the clientId from the page URL, else the one stored from an earlier ConfigPush', () => {
    localStorage.setItem('c123-clientId', 'stored-id')
    const fromUrl = setup('http://board.local/?clientId=finish%20line')
    expect(fromUrl.last().url).toBe('ws://scoreboard-host:27123/ws/client?clientId=finish%20line')
    fromUrl.stop()
    const fromStorage = setup()
    expect(fromStorage.last().url).toBe('ws://scoreboard-host:27123/ws/client?clientId=stored-id')
    fromStorage.stop()
  })
})

describe('client channel: ClientState', () => {
  it('is sent after connecting, in today shape, describing the page as it is', () => {
    const t = setup('http://board.local/?clientId=a&type=ledwall&displayRows=6&customTitle=Finals&scrollToFinished=false')
    expect(t.last().sent).toEqual([])
    t.last().on.open()
    expect(t.last().sent).toEqual([
      {
        type: 'ClientState',
        timestamp: '2026-09-15T10:00:00.000Z',
        data: {
          current: {
            clientId: 'a',
            type: 'ledwall',
            displayRows: 6,
            customTitle: 'Finals',
            scrollToFinished: false,
            browseAfterHighlight: false,
            showClub: false,
            showNation: false,
          },
          version: '3.0.0',
          capabilities: CAPABILITIES,
        },
      },
    ])
    t.stop()
  })

  it('reports the defaults when the page names nothing', () => {
    const t = setup()
    t.last().on.open()
    expect((t.last().sent[0] as { data: { current: unknown } }).data.current).toEqual({
      type: 'vertical',
      displayRows: 10,
      scrollToFinished: true,
      browseAfterHighlight: false,
      showClub: false,
      showNation: false,
    })
    t.stop()
  })
})

describe('client channel: ConfigPush', () => {
  it('declares no custom parameter map (removed); customTitle stays', () => {
    // Test files are not type-checked here, so the declaration is checked on the source text.
    const source = readFileSync('src/config/clientChannel.ts', 'utf8')
    expect(source).not.toMatch(/\bcustom\??:/)
    expect(source).toMatch(/\bcustomTitle\??:/)
  })

  it('applies every parameter the board supports today, then reports the applied configuration', () => {
    const t = setup('http://board.local/?server=scoreboard-host')
    t.last().on.open()
    t.push({
      type: 'ledwall',
      displayRows: 8,
      customTitle: 'Finals',
      scrollToFinished: false,
      browseAfterHighlight: true,
      clientId: 'finish-line',
      assets: {
        logoUrl: 'https://example.org/logo.png',
        partnerLogoUrl: '/assets/partner.png',
        footerImageUrl: 'data:image/png;base64,iVBORw0KGgo=',
      },
      raceFilter: ['K1M'],
      showOnCourse: false,
      showResults: true,
      custom: { theme: 'dark' },
      label: 'Finish line',
    })

    expect(t.navigations).toHaveLength(1)
    const url = new URL(t.navigations[0]!)
    expect(Object.fromEntries(url.searchParams)).toEqual({
      server: 'scoreboard-host',
      clientId: 'finish-line',
      type: 'ledwall',
      displayRows: '8',
      customTitle: 'Finals',
      scrollToFinished: 'false',
      browseAfterHighlight: 'true',
    })
    expect(localStorage.getItem('c123-clientId')).toBe('finish-line')
    expect(loadAssets()).toEqual({
      logoUrl: 'https://example.org/logo.png',
      partnerLogoUrl: '/assets/partner.png',
      footerImageUrl: 'data:image/png;base64,iVBORw0KGgo=',
    })

    expect(t.last().sent).toHaveLength(2)
    expect(t.last().sent[1]).toEqual({
      type: 'ClientState',
      timestamp: '2026-09-15T10:00:00.000Z',
      data: {
        current: {
          clientId: 'finish-line',
          type: 'ledwall',
          displayRows: 8,
          customTitle: 'Finals',
          scrollToFinished: false,
          browseAfterHighlight: true,
          showClub: false,
          showNation: false,
          assets: {
            logoUrl: 'https://example.org/logo.png',
            partnerLogoUrl: '/assets/partner.png',
            footerImageUrl: 'data:image/png;base64,iVBORw0KGgo=',
          },
        },
        version: '3.0.0',
        capabilities: CAPABILITIES,
      },
    })
    t.stop()
  })

  it('an address with blanks at its end is stored trimmed and does not reload the page again', () => {
    const t = setup('http://board.local/?type=vertical')
    t.last().on.open()
    const push = { assets: { logoUrl: '/logo.png  ', partnerLogoUrl: null, footerImageUrl: null } }
    t.push(push)
    expect(t.navigations).toHaveLength(1)
    t.push(push)
    expect(t.navigations).toHaveLength(1)
    t.stop()
  })

  it('a null asset resets it to the default and reloads the page', () => {
    saveAssets({ logoUrl: '/custom/logo.png', footerImageUrl: '/custom/footer.png' })
    const t = setup('http://board.local/?type=vertical')
    t.last().on.open()
    t.push({ assets: { logoUrl: null } })
    expect(loadAssets()).toEqual({ footerImageUrl: '/custom/footer.png' })
    expect(t.navigations).toEqual(['http://board.local/?type=vertical'])
    t.stop()
  })

  it('a pushed none empties the place, is kept for a reload and is reported as none', () => {
    const t = setup('http://board.local/?type=vertical')
    t.last().on.open()
    t.push({ assets: { logoUrl: 'none', partnerLogoUrl: null, footerImageUrl: '/f.png' } })
    expect(loadAssets()).toEqual({ logoUrl: 'none', footerImageUrl: '/f.png' })
    expect(t.navigations).toHaveLength(1)
    const current = (t.last().sent[1] as { data: { current: { assets: unknown } } }).data.current
    expect(current.assets).toEqual({ logoUrl: 'none', footerImageUrl: '/f.png' })
    t.stop()
  })

  it('does not reload for a push of all three keys that changes nothing', () => {
    saveAssets({ logoUrl: 'none', footerImageUrl: '/f.png' })
    const t = setup('http://board.local/?type=vertical')
    t.last().on.open()
    t.push({ assets: { logoUrl: 'none', partnerLogoUrl: null, footerImageUrl: '/f.png' } })
    expect(t.navigations).toEqual([])
    t.stop()
  })

  it('reloads when none returns to the default graphic, and drops the stored value', () => {
    saveAssets({ logoUrl: 'none' })
    const t = setup('http://board.local/?type=vertical')
    t.last().on.open()
    t.push({ assets: { logoUrl: null, partnerLogoUrl: null, footerImageUrl: null } })
    expect(loadAssets()).toBeNull()
    expect(t.navigations).toHaveLength(1)
    t.stop()
  })

  it('reports what the board shows on connect, leaving out the default graphic', () => {
    saveAssets({ partnerLogoUrl: 'none' })
    const t = setup('http://board.local/?type=vertical&logoUrl=/param.png')
    t.last().on.open()
    const current = (t.last().sent[0] as { data: { current: { assets: unknown } } }).data.current
    expect(current.assets).toEqual({ logoUrl: '/param.png', partnerLogoUrl: 'none' })
    t.stop()
  })

  it('two boards of one browser profile keep their own images and do not reload each other', () => {
    const all = { assets: { logoUrl: 'none', partnerLogoUrl: null, footerImageUrl: null } }
    const other = { assets: { logoUrl: '/y.png', partnerLogoUrl: null, footerImageUrl: null } }
    const x = setup('http://board.local/?type=vertical&clientId=x')
    x.last().on.open()
    x.push({ clientId: 'x', ...all })
    const y = setup('http://board.local/?type=vertical&clientId=y')
    y.last().on.open()
    y.push({ clientId: 'y', ...other })
    // each board already shows its own state: the same pushes again change nothing
    x.push({ clientId: 'x', ...all })
    y.push({ clientId: 'y', ...other })
    expect(x.navigations).toHaveLength(1)
    expect(y.navigations).toHaveLength(1)
    expect(loadAssets('x')).toEqual({ logoUrl: 'none' })
    expect(loadAssets('y')).toEqual({ logoUrl: '/y.png' })
    x.stop()
    y.stop()
  })

  it('does not reload when the browser refuses to store the pushed images, or the same push would loop', () => {
    const t = setup('http://board.local/?type=vertical&clientId=x')
    t.last().on.open()
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    t.push({ clientId: 'x', assets: { logoUrl: '/big.png', partnerLogoUrl: null, footerImageUrl: null } })
    setItem.mockRestore()
    warn.mockRestore()
    expect(t.navigations).toEqual([])
    t.stop()
  })

  it('drops the plain-key copy of the images when a board with a clientId stores its own', () => {
    saveAssets({ footerImageUrl: '/old.png' })
    const t = setup('http://board.local/?type=vertical&clientId=x')
    t.last().on.open()
    t.push({ clientId: 'x', assets: { logoUrl: '/x.png', partnerLogoUrl: null, footerImageUrl: null } })
    expect(localStorage.getItem('csb-assets')).toBeNull()
    expect(loadAssets('x')).toEqual({ logoUrl: '/x.png' })
    t.stop()
  })

  it('changes nothing and does not reload when the page already shows the pushed configuration', () => {
    localStorage.setItem('c123-clientId', 'a')
    const t = setup('http://board.local/?type=ledwall&displayRows=8')
    t.last().on.open()
    t.push({ type: 'ledwall', displayRows: 8, clientId: 'a' })
    expect(t.navigations).toEqual([])
    expect(t.last().sent.map((m) => (m as { type: string }).type)).toEqual(['ClientState', 'ClientState'])
    t.stop()
  })
})

describe('client channel: ForceRefresh', () => {
  it('reloads the page, with or without a reason', () => {
    const t = setup()
    t.last().on.open()
    t.last().on.message(JSON.stringify({ type: 'ForceRefresh', timestamp: 'x', data: { reason: 'new layout' } }))
    t.last().on.message(JSON.stringify({ type: 'ForceRefresh', timestamp: 'x', data: {} }))
    expect(t.reloads()).toBe(2)
    expect(t.navigations).toEqual([])
    t.stop()
  })
})

describe('client channel: reconnection on the Clock', () => {
  it('reconnects after the delay once the socket closes, and sends ClientState again', () => {
    const t = setup('http://board.local/?clientId=a')
    t.last().on.open()
    t.last().on.close()
    t.clock.advance(CLIENT_RECONNECT_DELAY_MS - 1)
    expect(t.sockets).toHaveLength(1)
    t.clock.advance(1)
    expect(t.sockets).toHaveLength(2)
    expect(t.last().url).toBe('ws://scoreboard-host:27123/ws/client?clientId=a')
    t.last().on.open()
    expect(t.last().sent.map((m) => (m as { type: string }).type)).toEqual(['ClientState'])
    t.stop()
  })

  it('stop closes the socket and cancels a pending reconnection', () => {
    const t = setup()
    t.last().on.close()
    t.stop()
    t.clock.advance(10 * CLIENT_RECONNECT_DELAY_MS)
    expect(t.sockets).toHaveLength(1)
    const u = setup()
    u.stop()
    expect(u.last().closed).toBe(true)
  })

  it('ignores a late event from a socket it has replaced', () => {
    const t = setup()
    const first = t.last()
    first.on.close()
    t.clock.advance(CLIENT_RECONNECT_DELAY_MS)
    first.on.message(JSON.stringify({ type: 'ForceRefresh', timestamp: 'x', data: {} }))
    first.on.close()
    t.clock.advance(10 * CLIENT_RECONNECT_DELAY_MS)
    expect(t.reloads()).toBe(0)
    expect(t.sockets).toHaveLength(2)
    t.stop()
  })
})

describe('client channel: club and nation switches', () => {
  it('writes showClub and showNation into the page URL, as the board reads its other parameters', () => {
    const t = setup('http://board.local/?server=scoreboard-host')
    t.push({ showClub: true, showNation: false })
    const url = new URL(t.navigations[0]!)
    expect(url.searchParams.get('showClub')).toBe('true')
    expect(url.searchParams.get('showNation')).toBe('false')
    t.stop()
  })

  it('a push without them (unset on the server) leaves the board on its default, both off', () => {
    const t = setup('http://board.local/?server=scoreboard-host&showClub=true&showNation=true')
    t.push({ type: 'vertical' })
    const url = new URL(t.navigations[0]!)
    expect(url.searchParams.has('showClub')).toBe(false)
    expect(url.searchParams.has('showNation')).toBe(false)
    t.stop()
  })
})

describe('client channel: a push that carries only images', () => {
  const IMAGES = { assets: { logoUrl: null, partnerLogoUrl: null, footerImageUrl: null } }

  it('leaves a hand-typed title, club and nation switch in the address, as the server sends nothing else to a board without a record', () => {
    const t = setup('http://board.local/?server=scoreboard-host%3A27123&type=ledwall&customTitle=Finals&showClub=true&showNation=true')
    t.last().on.open()
    t.push(IMAGES)
    expect(t.navigations).toEqual([])
    t.stop()
  })

  it('does not reload a board opened with server=host:port when nothing changed', () => {
    const t = setup('http://board.local/?server=scoreboard-host:27123')
    t.last().on.open()
    t.push(IMAGES)
    expect(t.navigations).toEqual([])
    t.stop()
  })

  it('keeps the hand-typed values when the images change and the board reloads', () => {
    const t = setup('http://board.local/?customTitle=Finals&showClub=true')
    t.push({ assets: { logoUrl: 'none', partnerLogoUrl: null, footerImageUrl: null } })
    const url = new URL(t.navigations[0]!)
    expect(url.searchParams.get('customTitle')).toBe('Finals')
    expect(url.searchParams.get('showClub')).toBe('true')
    t.stop()
  })
})

describe('client channel: ClientState reports the club and nation switches', () => {
  it('from the page URL', () => {
    const t = setup('http://board.local/?showClub=true&showNation=true')
    t.last().on.open()
    const current = (t.last().sent[0] as { data: { current: Record<string, unknown> } }).data.current
    expect(current.showClub).toBe(true)
    expect(current.showNation).toBe(true)
    t.stop()
  })

  it('from the push just applied, as the other configuration values', () => {
    const t = setup('http://board.local/?server=scoreboard-host')
    t.last().on.open()
    t.push({ showClub: true, showNation: false })
    const current = (t.last().sent[1] as { data: { current: Record<string, unknown> } }).data.current
    expect(current.showClub).toBe(true)
    expect(current.showNation).toBe(false)
    t.stop()
  })
})
