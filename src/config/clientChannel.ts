// Client configuration and remote control (c123-server RULINGS R-26, ARCHITECTURE §8): ConfigPush, ClientState,
// ForceRefresh and `clientId` in today's shapes, on their own WebSocket path `/ws/client`, outside the contract.
// A ConfigPush is applied as today: layout parameters into the page URL, assets and clientId into localStorage,
// then the page loads the new URL. The socket, the page and the Clock are injected.
import type { Clock, TimerHandle } from '../clock/clock'
import type { SocketHandlers } from '../transport/transport'
import {
  NO_ASSET,
  clearAsset,
  isValidAssetUrl,
  loadAssets,
  saveAssets,
  shownAssets,
  type AssetConfig,
} from '../utils/assetStorage'

export type { SocketHandlers }

/** Pause before reconnecting after the socket closed. */
export const CLIENT_RECONNECT_DELAY_MS = 1_000

/** localStorage key of the clientId a ConfigPush assigned. */
const CLIENT_ID_KEY = 'c123-clientId'

const CAPABILITIES = ['configPush', 'forceRefresh', 'clientIdPush', 'scrollToFinished', 'browseAfterHighlight', 'assetManagement']

/** Opens a WebSocket to `url`, reporting to `on`. */
export type OpenClientSocket = (url: string, on: SocketHandlers) => { send(data: string): void; close(): void }

/** The page the board runs in. */
export type ClientPage = {
  href(): string
  /** Loads `href`, so the board starts with the configuration it names. */
  navigate(href: string): void
  /** Hard reload. */
  reload(): void
}

type AssetKey = keyof AssetConfig
const ASSET_KEYS: readonly AssetKey[] = ['logoUrl', 'partnerLogoUrl', 'footerImageUrl']

/** ConfigPush `data`; an asset is an image, "none" for nothing, or `null` for the default graphic. */
export type ConfigPushData = {
  clientId?: string
  type?: 'vertical' | 'ledwall'
  displayRows?: number
  customTitle?: string
  showClub?: boolean
  showNation?: boolean
  raceFilter?: string[]
  showOnCourse?: boolean
  showResults?: boolean
  scrollToFinished?: boolean
  browseAfterHighlight?: boolean
  assets?: Partial<Record<AssetKey, string | null>>
  label?: string
}

export type ClientChannelOptions = {
  /** The server's HTTP origin, e.g. `http://192.168.1.50:27123`. */
  serverUrl: string
  openSocket: OpenClientSocket
  clock: Clock
  page: ClientPage
  /** Reported in ClientState. */
  version: string
}

/** The browser WebSocket behind `OpenClientSocket`. */
export const browserClientSocket: OpenClientSocket = (url, on) => {
  const ws = new WebSocket(url)
  ws.onopen = () => on.open()
  ws.onmessage = (ev) => on.message(String(ev.data))
  ws.onclose = () => on.close()
  return { send: (data) => ws.send(data), close: () => ws.close() }
}

/** The browser page behind `ClientPage`. */
export const browserPage: ClientPage = {
  href: () => window.location.href,
  navigate: (href) => {
    window.location.href = href
  },
  reload: () => window.location.reload(),
}

function storedClientId(): string | null {
  try {
    return localStorage.getItem(CLIENT_ID_KEY)
  } catch {
    return null
  }
}

function saveClientId(id: string): void {
  try {
    localStorage.setItem(CLIENT_ID_KEY, id)
  } catch {
    // localStorage unavailable: the URL still carries it for this session
  }
}

/** Stores the pushed assets; true when what is stored changed. */
function applyAssets(pushed: ConfigPushData['assets'], clientId: string | null): boolean {
  const current = loadAssets(clientId) ?? {}
  const next: AssetConfig = { ...current }
  const cleared: AssetKey[] = []
  let changed = false
  for (const key of ASSET_KEYS) {
    const value = pushed?.[key]
    if (value === null) {
      if (current[key]) {
        cleared.push(key)
        delete next[key]
        changed = true
      }
    } else if (value && (value === NO_ASSET || isValidAssetUrl(value))) {
      // Stored trimmed, so the comparison uses the same form or a blank at the end would reload the page forever
      const stored = value.trim()
      next[key] = stored
      if (current[key] !== stored) changed = true
    }
  }
  if (changed) {
    for (const key of cleared) clearAsset(key, clientId)
    // A push the browser cannot store would come back unchanged after every reload: not a change
    if (Object.keys(next).length > 0 && !saveAssets(next, clientId)) return false
  }
  return changed
}

/** Same parameters, whatever the spelling of the address text (`:` against `%3A`). */
function sameParameters(a: URL, b: URL): boolean {
  const pairs = (u: URL) => [...u.searchParams].map(([k, v]) => `${k}=${v}`).join('&')
  return a.origin + a.pathname + a.hash === b.origin + b.pathname + b.hash && pairs(a) === pairs(b)
}

/** Starts the channel; returns stop. */
export function startClientChannel(o: ClientChannelOptions): () => void {
  const base = o.serverUrl.replace(/\/+$/, '').replace(/^http/, 'ws')

  let generation = 0
  let socket: ReturnType<OpenClientSocket> | null = null
  let retry: TimerHandle | null = null

  const sendState = (applied: ConfigPushData) => {
    const params = new URL(o.page.href()).searchParams
    const scroll = params.get('scrollToFinished')
    // What the board really shows: "none" where nothing, an image, left out where the default graphic
    const shown = shownAssets(new URL(o.page.href()).search)
    const reportedAssets = Object.keys(shown).length > 0 ? shown : undefined
    const message = {
      type: 'ClientState',
      timestamp: new Date(o.clock.now()).toISOString(),
      data: {
        current: {
          clientId: params.get('clientId') || applied.clientId || undefined,
          type: params.get('type') || applied.type || 'vertical',
          displayRows: parseInt(params.get('displayRows') || '', 10) || applied.displayRows || 10,
          customTitle: params.get('customTitle') || applied.customTitle || undefined,
          scrollToFinished: scroll !== null ? scroll !== 'false' : (applied.scrollToFinished ?? true),
          browseAfterHighlight: params.get('browseAfterHighlight') === 'true' || (applied.browseAfterHighlight ?? false),
          showClub: params.get('showClub') === 'true' || (applied.showClub ?? false),
          showNation: params.get('showNation') === 'true' || (applied.showNation ?? false),
          assets: reportedAssets,
        },
        version: o.version,
        capabilities: CAPABILITIES,
      },
    }
    socket?.send(JSON.stringify(message))
  }

  const applyConfig = (data: ConfigPushData) => {
    const url = new URL(o.page.href())
    // The images belong to the clientId the board will have after this push
    const assetsChanged = applyAssets(data.assets, data.clientId ?? (url.searchParams.get('clientId') || storedClientId()))
    if (data.clientId !== undefined && data.clientId !== (url.searchParams.get('clientId') || storedClientId())) {
      saveClientId(data.clientId)
      url.searchParams.set('clientId', data.clientId)
    }
    if (data.type !== undefined) url.searchParams.set('type', data.type)
    if (data.displayRows !== undefined) url.searchParams.set('displayRows', String(data.displayRows))
    // A push of nothing but images (what a board without a record gets) says nothing about these three, so the
    // values typed into the address stay. Otherwise the server leaves unset fields out of the push, so no
    // customTitle means none is wanted, and unset club and nation switches mean the board's default, both off.
    const imagesOnly = Object.keys(data).every((key) => key === 'assets')
    if (!imagesOnly) {
      if (data.customTitle) url.searchParams.set('customTitle', data.customTitle)
      else url.searchParams.delete('customTitle')
      for (const key of ['showClub', 'showNation'] as const) {
        if (data[key] !== undefined) url.searchParams.set(key, String(data[key]))
        else url.searchParams.delete(key)
      }
    }
    if (data.scrollToFinished !== undefined) url.searchParams.set('scrollToFinished', String(data.scrollToFinished))
    if (data.browseAfterHighlight !== undefined)
      url.searchParams.set('browseAfterHighlight', String(data.browseAfterHighlight))
    if (!sameParameters(url, new URL(o.page.href())) || assetsChanged) o.page.navigate(url.href)
    sendState(data)
  }

  function connect() {
    const gen = ++generation
    const current = () => gen === generation
    const clientId = new URL(o.page.href()).searchParams.get('clientId') || storedClientId()
    const url = `${base}/ws/client${clientId ? `?clientId=${encodeURIComponent(clientId)}` : ''}`
    socket = o.openSocket(url, {
      open() {
        if (current()) sendState({})
      },
      message(data) {
        if (!current()) return
        let msg: { type?: unknown; data?: unknown }
        try {
          msg = JSON.parse(data) as { type?: unknown; data?: unknown }
        } catch {
          return
        }
        if (msg.type === 'ForceRefresh') o.page.reload()
        else if (msg.type === 'ConfigPush') applyConfig((msg.data ?? {}) as ConfigPushData)
      },
      close() {
        if (!current()) return
        generation++
        socket = null
        retry = o.clock.setTimeout(() => {
          retry = null
          connect()
        }, CLIENT_RECONNECT_DELAY_MS)
      },
    })
  }

  connect()

  return () => {
    generation++
    socket?.close()
    socket = null
    if (retry !== null) o.clock.clearTimeout(retry)
    retry = null
  }
}
