# C123 Scoreboard

The scoreboard for canoe slalom races: the results board on big screens and LED walls at the venue, for spectators, athletes and coaches. It shows what [C123 Server](https://github.com/OpenCanoeTiming/c123-server) delivers: the competitor on course with gate penalties, the finish, rank, both runs and the results list. Rank, times and penalties come from the server; the board only presents them.

| Vertical layout | LED-wall layout |
|:---------------:|:--------------:|
| ![Vertical](docs/screenshots/vertical.png) | ![Ledwall](docs/screenshots/ledwall.png) |

> **Versions:** C123 Scoreboard 4.x works with [c123-server](https://github.com/OpenCanoeTiming/c123-server) 2.x (and c123-penalty-check 2.x, c123-live-mini 1.x); it speaks the on-site contract of the package `@opencanoetiming/c123-contract` 0.6.0 ([c123-server `docs/arch`](https://github.com/OpenCanoeTiming/c123-server/tree/main/docs/arch)). It does not work with the legacy c123-server 0.12.x. For that server use the legacy board, releases up to 3.5.x (tag [`legacy-2026`](https://github.com/OpenCanoeTiming/c123-scoreboard/tree/legacy-2026), branch [`legacy/2026`](https://github.com/OpenCanoeTiming/c123-scoreboard/tree/legacy/2026)).

## How it fits with the other projects

[OpenCanoeTiming](https://github.com/OpenCanoeTiming) is a set of open-source tools that work alongside Canoe123, the timing software used at canoe slalom races in Czechia.

```text
Canoe123 (timing software on the timing PC)
   │  live TCP feed + XML results file
   ▼
c123-server              venue laptop: the single source of truth for the clients
   ├──► c123-scoreboard      big screens and LED walls at the venue
   ├──► c123-penalty-check   tablets for checking and correcting gate penalties
   └──► c123-live-mini       public live results on the internet

timing-design-system     shared styles for the server's admin page, penalty-check and the XML tools
c123-xml-tools           standalone browser tools for Canoe123 XML files
```

## Features

- **Finds the server by itself** - tries the last server it found, then scans the /24 network of its own page address (nothing when the page is opened by a host name), or takes `?server=host:port` (see [troubleshooting](docs/troubleshooting.md#the-board-does-not-find-the-server) for the limits)
- **Two layouts** - vertical (portrait TV) and ledwall (wide LED panels), chosen by aspect ratio or `?type=`
- **Two runs** - the vertical layout shows both run times of a two-run class, as the server states them; the LED wall shows one time per athlete (the result time)
- **Finish highlight** - scrolls to and highlights the competitor who just finished
- **Remote configuration** - layout, title, club and nation, images and scroll behaviour set per display from the C123 Server admin page
- **Custom images** - event logo, partner logo and footer banner

## What the board shows

Vertical layout: the title (event, class, run), the competitor on course (bib, name, gate penalties, total penalty, running time), then the results list with rank, bib, name, time with penalty, the time behind the leader and, for a two-run class, both runs. The footer banner is at the bottom.

LED-wall layout: the same title and on-course row, and a results list with rank, bib, name and one time. It has no penalty column, no time-behind column, no second run and no footer.

### What the marks mean

| Mark | Meaning |
|------|---------|
| `Q` after a name | the competitor is qualified (the server says so) |
| rank, time and penalty pulse | the result is provisional, not final yet (the judges are still entering it); with the operating system's "reduce motion" on, it is shown at a fixed lower opacity instead |
| `*` before a time | the result is under review |
| `DNS`, `DNF`, `DSQ`, `DSQ-R`, `DQB`, `CAP`, `RAL`, `OTHER` | the server delivered this outcome instead of a time |
| `-` in a time cell | a run without a time yet; a row with no run at all has an empty cell |
| ► pulsing, yellow time | the competitor is on course; the time is shown as delivered, not counted locally |
| numbers beside the on-course name | gates with a penalty, coloured for a touch (2 s) or a miss (50 s); all of them are hidden together when they do not fit |
| rank between the on-course name and the gate marks | the athlete has just finished and stays on top; the rank is the one of his row in the results. After a second run it shows only when it stands on the result shown, that is, when the combined result delivered with the rank is the time of that second run (a worse second run shows none). It comes with the result row of the server, which on recordings arrives from about a second to about 20 s after the finish, so it is sometimes absent while the finisher is on top. It pulses while provisional |
| dot in the top right corner | connection: green live, yellow pulsing connecting or reconnecting |
| whole board dark | no data for about a minute: see [troubleshooting](docs/troubleshooting.md#the-board-is-dark) |

## Install at the venue

Each release has a ready build, so a venue needs no Node.js and no token.

1. Download `c123-scoreboard-vX.Y.Z.zip` from the [Releases](https://github.com/OpenCanoeTiming/c123-scoreboard/releases) page (use a 4.x release with c123-server 2.x).
2. Unpack it.
3. Serve the folder with any static web server on the venue network.
4. Open it with the address of the laptop that runs c123-server: `http://<web server>/?server=<laptop>:27123`. Without `?server=` the board tries the last server it found, then only the /24 network of the web server's address; a page opened by a host name searches nothing, so give `?server=` there.

The c123-server installer does not install the board; it is a separate download. The zip also holds `ledwall.html` (see below), `LICENSE` and `THIRD-PARTY-NOTICES.md`.

**Raspberry Pi (FullPageOS).** For dedicated displays, [FullPageOS](https://github.com/guysoft/FullPageOS) turns a Raspberry Pi into a kiosk that shows the board fullscreen. Step-by-step setup: [docs/fullpageos.md](docs/fullpageos.md).

**LED wall wrapper.** For LED walls whose controller crops part of the HDMI signal, `/ledwall.html` places the content in an iframe with the exact pixel size of the panel:

```
http://[web server]/ledwall.html?url=http://[web server]/?type=ledwall%26displayRows=8%26server=[c123-server]:27123&width=768&height=384
```

Without `url` it loads the board (and, without a `server` parameter, searches only the /24 network of its page address); with `url` it wraps other content (H2R Graphics and similar). Details: [docs/ledwall-wrapper.md](docs/ledwall-wrapper.md).

## Build from source

Needs Node.js 20.19 or newer 20.x, 22.13 or newer 22.x, or 24 and later. `npm install` needs `NODE_AUTH_TOKEN` (a token with `read:packages`) for the contract package on GitHub Packages.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # the folder to serve is dist/
```

Without `?server=` the board on `localhost` tries the last server it found, then only this machine. For a server on another machine:

```
http://localhost:5173/?server=192.168.1.50:27123
```

Without a server, `?source=fixture&fixture=slalom-populated-board` plays a synthetic fixture (ids are the file names in `tests/fixtures/synthetic/`).

To develop against a replayed recording, c123-server has `npm run dev:env`. It needs the recordings of the private c123-protocol-docs repository; without them use a fixture. Details: [docs/development.md](docs/development.md).

## URL parameters

| Parameter | Values | Default | Description |
|-----------|--------|---------|-------------|
| `server` | `host:port` | auto-discover | C123 Server address |
| `type` | `vertical`, `ledwall` | by aspect ratio (>= 1.5 is ledwall) | Layout |
| `displayRows` | `3`-`20` | auto | Number of result rows (ledwall scaling) |
| `category` | class id | - | Show only this class (exact id, upper case as the server states it) |
| `customTitle` | text | - | Replace the event name |
| `showClub` / `showNation` | `true` | off | Club and/or nation, right-aligned in the name cell of the results rows (the server can set them per board) |
| `logoUrl` | URL or `none` | default graphic | Top left logo |
| `partnerLogoUrl` | URL or `none` | default graphic | Top right logo |
| `footerImageUrl` | URL or `none` | default graphic | Footer banner (vertical) |
| `scrollToFinished` | `true`, `false` | `true` | Scroll to the competitor who finished |
| `browseAfterHighlight` | `true`, `false` | `false` | Browse the results after the highlight (ledwall) |
| `clientId` | text | - | Client id for remote configuration |
| `source`, `fixture` | `fixture`, a fixture id | - | Play a synthetic fixture instead of the server |
| `disableScroll` | `true` | - | Stops the paging through the results (screenshots); see the reference for what still scrolls |

Example, a ledwall with five large rows:

```
?type=ledwall&displayRows=5&server=192.168.1.50:27123
```

The full reference is [docs/url-parameters.md](docs/url-parameters.md).

## Remote configuration and images

The C123 Server admin page can set, per connected display, the layout and row count, the title, club and nation, the image URLs and the scroll behaviour, and can force a refresh. The configuration travels on the server's `/ws/client` channel; see [docs/configuration.md](docs/configuration.md).

Each of the three images is not set (a neutral default graphic from `public/assets/`: `default-logo.svg`, `default-partner.svg`, `default-footer.svg`), `none` (nothing is shown in that place, so an organiser without a logo can leave it empty) or an image. An image set from the server's admin page wins over a URL parameter, which wins over a `none` and the default graphic. The board no longer ships anyone's logos: upload yours on the admin page.

## Development

```bash
npm run dev          # development server
npm run build        # production build
npm test             # unit tests
npm run test:e2e:ci  # end-to-end tests on synthetic fixtures (once: npx playwright install chromium)
npm run check:race   # the built board against a c123-server replaying a recording (local)
```

## Documentation

- [docs/architecture.md](docs/architecture.md) - architecture and data flow
- [docs/timing.md](docs/timing.md) - display lifetimes
- [docs/development.md](docs/development.md) - development recipe
- [docs/testing.md](docs/testing.md) - tests and guards
- [docs/troubleshooting.md](docs/troubleshooting.md) - problem solving
- [docs/fullpageos.md](docs/fullpageos.md) - FullPageOS on a Raspberry Pi
- [docs/ledwall-wrapper.md](docs/ledwall-wrapper.md) - LED wall wrapper

## Scope

Kayak Cross boards are a later goal and not part of this line.

## License

[MIT](LICENSE)
