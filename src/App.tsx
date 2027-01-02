import { useMemo, useState, useEffect } from 'react'
import { useLayout, LayoutProvider } from '@/hooks/useLayout'
import { useAssets } from '@/hooks/useAssets'
import { discoverC123Server, normalizeServerUrl } from '@/config/discovery-client'
import { ScoreboardLayout } from '@/components/Layout'
import { TopBar, Title } from '@/components/EventInfo'
import { CurrentCompetitor } from '@/components/CurrentCompetitor'
import { ResultsList } from '@/components/ResultsList'
import { TimeDisplay } from '@/components/TimeDisplay'
import { Footer } from '@/components/Footer'
import { ConnectionStatus } from '@/components/ConnectionStatus'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useBoardView } from '@/view/useBoardView'
import { BoardProvider, LiveBoardProvider } from '@/view/BoardProvider'
import { useFixtureStore } from '@/fixture/FixtureSource'
import { productionClock } from '@/clock/productionClock'
import type { TimerHandle } from '@/clock/clock'
import { ClockProvider, useClock } from '@/clock/clockContext'
import { browserSocket, type FetchLike } from '@/transport/transport'
import { browserClientSocket, browserPage, startClientChannel } from '@/config/clientChannel'
import { DIM_BRIGHTNESS, DISCOVERY_ATTEMPT_LIMIT_MS, recoveryPauseMs } from '@/view/displayPolicy'
import { useDimmed } from '@/view/useDimmed'
import { APP_VERSION } from '@/version'
import styles from './App.module.css'

/**
 * Parse URL parameters for app configuration
 *
 * Supported parameters:
 * - server: string (C123 Server address, e.g., "192.168.1.50:27123"); without it the board discovers the server
 * - source: 'fixture' with fixture: <id> (a synthetic fixture through the store; development/testing)
 * - disableScroll: 'true' (disable auto-scroll, for screenshots)
 * - type: 'vertical' | 'ledwall' (layout mode, default: auto-detect)
 * - displayRows: number (fixed row count for ledwall scaling, min: 3, max: 20)
 * - scrollToFinished: 'true' | 'false' (scroll to finished competitor, default: 'true')
 * - logoUrl: string (main logo URL, relative or absolute - no data URIs via URL)
 * - partnerLogoUrl: string (partner logo URL, relative or absolute)
 * - footerImageUrl: string (footer banner URL, relative or absolute)
 * - category: string (fix scoreboard to specific class, e.g., "K1M")
 * - customTitle: string (replaces the event name in the title; category and run stay)
 * - showClub, showNation: true (club and nation in the results rows; both off by default)
 */
function getUrlParams(): {
  server: string | null
  source: 'fixture' | null
  fixture: string | null
  disableScroll: boolean
  category: string | null
  customTitle: string | null
  showClub: boolean
  showNation: boolean
} {
  const params = new URLSearchParams(window.location.search)

  const server = params.get('server')
  const sourceParam = params.get('source')
  const source: 'fixture' | null = sourceParam === 'fixture' ? sourceParam : null
  const fixture = params.get('fixture')
  const disableScroll = params.get('disableScroll') === 'true'
  const category = params.get('category')
  const customTitle = params.get('customTitle')

  const showClub = params.get('showClub') === 'true'
  const showNation = params.get('showNation') === 'true'

  return { server, source, fixture, disableScroll, category, customTitle, showClub, showNation }
}

/**
 * Main scoreboard content - renders the BoardView
 *
 * Layout-specific behavior for multiple competitors on course:
 * - Both layouts show only the featured competitor: the latest finisher for a while, else the first in the server's on-course order
 */
export function ScoreboardContent() {
  const view = useBoardView()
  const { visibility } = view

  const { layoutMode } = useLayout()
  const assets = useAssets()
  const dimmed = useDimmed(view.connection)

  return (
    <>
      {/* Connection status overlay; outside the dimmed board so the dot keeps its brightness */}
      <ConnectionStatus connection={view.connection} />

      <div
        data-board-dimmed={dimmed}
        style={dimmed ? { filter: `brightness(${DIM_BRIGHTNESS})` } : undefined}
      >
      <ScoreboardLayout
        header={
          <>
            <TopBar
              visible={visibility.topBar}
              logoUrl={assets.logoUrl}
              partnerLogoUrl={assets.partnerLogoUrl}
            />
            {/* TimeDisplay only in vertical layout */}
            {layoutMode !== 'ledwall' && (
              <TimeDisplay time={view.dayTime} visible={visibility.dayTime} />
            )}
            <Title
              title={view.title}
              visible={visibility.title}
              hasLogo={assets.logoUrl !== null}
              hasPartner={assets.partnerLogoUrl !== null}
            />
          </>
        }
        footer={<Footer visible={visibility.footer} imageUrl={assets.footerImageUrl} />}
      >
        {/* Featured on-course row (the producer picks who is featured) */}
        <ErrorBoundary componentName="CurrentCompetitor">
          <CurrentCompetitor competitor={view.featured} visible={visibility.featured} />
        </ErrorBoundary>


        {/* Results list */}
        <ErrorBoundary componentName="ResultsList">
          <ResultsList rows={view.rows} visible={visibility.results} scroll={view.resultsScroll} />
        </ErrorBoundary>
      </ScoreboardLayout>
      </div>
    </>
  )
}

/** Where the live board finds the server: `?server=` as given, else discovery. */
type ServerState =
  | { status: 'discovering' }
  | { status: 'ready'; url: string }
  | { status: 'error'; message: string }

function useServerUrl(server: string | null): ServerState {
  const clock = useClock()
  const [discovered, setDiscovered] = useState<ServerState>({ status: 'discovering' })
  // Failures in a row: each retry pauses longer. Nobody is at an unattended board to reload it.
  const [failures, setFailures] = useState(0)

  useEffect(() => {
    if (server) return
    let cancelled = false
    let over = false
    const timers: TimerHandle[] = []
    const failed = (message: string | null) => {
      if (cancelled || over) return
      over = true
      if (message) setDiscovered({ status: 'error', message })
      timers.push(clock.setTimeout(() => setFailures(failures + 1), recoveryPauseMs(failures)))
    }
    timers.push(clock.setTimeout(() => failed(null), DISCOVERY_ATTEMPT_LIMIT_MS)) // a hung discovery
    discoverC123Server({ ignoreUrlParam: true }).then(
      (url) => {
        if (cancelled || over) return
        if (url) {
          over = true
          setDiscovered({ status: 'ready', url })
        } else failed('No C123 Server found. Use ?server=host:port')
      },
      () => failed(null) // a failed discovery stays on its screen and tries again
    )
    return () => {
      cancelled = true
      timers.forEach((t) => clock.clearTimeout(t))
    }
  }, [server, clock, failures])

  return server ? { status: 'ready', url: normalizeServerUrl(server) } : discovered
}

/** The logo of the waiting screens: what the board shows in that place, nothing if the operator emptied it */
function HeaderLogo() {
  const { logoUrl } = useAssets()
  if (logoUrl === null) return null
  return (
    <img
      src={logoUrl}
      alt="Logo"
      className={styles.headerLogo}
      onError={(e) => { e.currentTarget.style.display = 'none' }}
    />
  )
}

/**
 * Discovery loading screen - styled as basic scoreboard layout
 */
function DiscoveryScreen() {
  return (
    <div className={styles.screenContainer}>
      <header className={styles.header}>
        <HeaderLogo />
      </header>

      <main className={styles.main}>
        <div className={styles.spinner} />
        <div className={styles.discoveryTitle}>
          Hledám výsledkový systém...
        </div>
        <div className={styles.discoverySubtitle}>
          Prohledávám síť pro C123 Server
        </div>
      </main>

      <footer className={styles.footer} />
    </div>
  )
}

/**
 * Error screen when no server found - styled as basic scoreboard layout
 */
function ErrorScreen({ message }: { message: string }) {
  return (
    <div className={styles.screenContainer}>
      <header className={styles.header}>
        <HeaderLogo />
      </header>

      <main className={styles.errorMain}>
        <div className={styles.errorIcon}>⚠</div>
        <div className={styles.errorTitle}>Chyba připojení</div>
        <div className={styles.errorMessage}>{message}</div>

        <div className={styles.helpBox}>
          <div className={styles.helpTitle}>Možnosti:</div>
          <div className={styles.helpItem}>• ?server=192.168.1.50:27123 - C123 Server</div>
        </div>
      </main>

      <footer className={styles.footer} />
    </div>
  )
}

/**
 * `?source=fixture&fixture=<id>`: the fixture through the store and the view-model
 */
function FixtureApp({ id, urlParams }: { id: string; urlParams: ReturnType<typeof getUrlParams> }) {
  const clock = useClock()
  const fixture = useFixtureStore(id, clock)

  if (fixture.status === 'loading') {
    return <DiscoveryScreen />
  }
  if (fixture.status === 'error') {
    return <ErrorScreen message={fixture.message} />
  }
  return (
    <BoardProvider
      store={fixture.state}
      clock={clock}
      connection="live"
      category={urlParams.category}
      customTitle={urlParams.customTitle}
      showClub={urlParams.showClub}
      showNation={urlParams.showNation}
    >
      <ScoreboardContent />
    </BoardProvider>
  )
}

function App() {
  return (
    <ClockProvider clock={productionClock}>
      <LayoutProvider>
        {/* Last resort, for what the board's own boundary (in BoardProvider) cannot catch, such as a socket
            that refuses the address: the operator sees the error card, not a blank page */}
        <ErrorBoundary componentName="Board">
          <AppRoot />
        </ErrorBoundary>
      </LayoutProvider>
    </ClockProvider>
  )
}

function AppRoot() {
  // Parse URL parameters for configuration
  const urlParams = useMemo(() => getUrlParams(), [])

  if (urlParams.source === 'fixture') {
    return <FixtureApp id={urlParams.fixture ?? ''} urlParams={urlParams} />
  }
  return <LiveApp urlParams={urlParams} />
}

const browserFetch: FetchLike = (url) => fetch(url)

/** The board on the new server: transport -> store -> view-model, and the client channel on `/ws/client`. */
function LiveApp({ urlParams }: { urlParams: ReturnType<typeof getUrlParams> }) {
  const clock = useClock()
  const server = useServerUrl(urlParams.server)
  const serverUrl = server.status === 'ready' ? server.url : null

  useEffect(() => {
    if (!serverUrl) return
    return startClientChannel({ serverUrl, openSocket: browserClientSocket, clock, page: browserPage, version: APP_VERSION })
  }, [serverUrl, clock])

  if (server.status === 'discovering') {
    return <DiscoveryScreen />
  }
  if (server.status === 'error') {
    return <ErrorScreen message={server.message} />
  }
  return (
    <LiveBoardProvider
      serverUrl={server.url}
      fetch={browserFetch}
      openSocket={browserSocket}
      clock={clock}
      category={urlParams.category}
      customTitle={urlParams.customTitle}
      showClub={urlParams.showClub}
      showNation={urlParams.showNation}
    >
      <ScoreboardContent />
    </LiveBoardProvider>
  )
}

export default App
