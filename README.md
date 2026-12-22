# C123 Scoreboard

The scoreboard for canoe slalom races: the results board on big screens and LED walls at the venue, for spectators, athletes and coaches. It shows what [C123 Server](https://github.com/OpenCanoeTiming/c123-server) delivers: the competitor on course with gate penalties, the finish, rank, both runs and the results list. Rank, times and penalties come from the server; the board only presents them.

| Vertical layout | LED-wall layout |
|:---------------:|:--------------:|
| ![Vertical](docs/screenshots/vertical.png) | ![Ledwall](docs/screenshots/ledwall.png) |

> **Status: work in progress.** `main` is the board rebuilt on the server's on-site contract and has not been released yet; it needs the server from c123-server `main`. Venues use the previous, race-proven line: the tagged releases up to v3.5.x (tag [`legacy-2026`](https://github.com/OpenCanoeTiming/c123-scoreboard/tree/legacy-2026), branch `legacy/2026`) until the new line is released for the spring 2027 season. Progress: [milestones](https://github.com/OpenCanoeTiming/c123-scoreboard/milestones). Contract: [c123-server `docs/arch`](https://github.com/OpenCanoeTiming/c123-server/tree/main/docs/arch).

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

- **Finds the server by itself** - scans the local network for C123 Server, or takes `?server=host:port`
- **Two layouts** - vertical (portrait TV) and ledwall (wide LED panels), chosen by aspect ratio or `?type=`
- **Two runs** - shows both run times of a two-run class, as the server states them
- **Finish highlight** - scrolls to and highlights the competitor who just finished
- **Remote configuration** - layout, title and images set per display from the C123 Server admin page
- **Custom images** - event logo, partner logos and footer banner

## Quick start

Needs Node.js 20 or newer. `npm install` needs `NODE_AUTH_TOKEN` (a token with `read:packages`) for the contract package on GitHub Packages.

```bash
npm install
npm run dev
```

Opens at http://localhost:5173 and looks for the server on the network. To point it at a server:

```
http://localhost:5173/?server=192.168.1.50:27123
```

Without a server, `?source=fixture&fixture=slalom-populated-board` plays a synthetic fixture (ids are the file names in `tests/fixtures/synthetic/`).

### Develop against a local server

In c123-server, `npm run dev:env -- --recording <id> --speed 10` starts a recording player and the on-site process on free ports (see its README); open the board with `?server=127.0.0.1:<serverPort>`. Details: [docs/development.md](docs/development.md).

## Deployment

```bash
npm run build
```

Serve the `dist/` folder from any web server.

**Raspberry Pi (FullPageOS).** For dedicated displays, [FullPageOS](https://github.com/guysoft/FullPageOS) turns a Raspberry Pi into a kiosk that shows the scoreboard fullscreen. Step-by-step setup: [docs/fullpageos.md](docs/fullpageos.md).

**LED wall wrapper.** For LED walls whose controller crops part of the HDMI signal, `/ledwall.html` places the content in an iframe with the exact pixel size of the panel:

```
http://[server]/ledwall.html?width=768&height=384
```

Without `url` it loads the scoreboard; with `url` it wraps other content (H2R Graphics and similar). Details: [docs/ledwall-wrapper.md](docs/ledwall-wrapper.md).

## URL parameters

| Parameter | Values | Default | Description |
|-----------|--------|---------|-------------|
| `server` | `host:port` | auto-discover | C123 Server address |
| `type` | `vertical`, `ledwall` | by aspect ratio (>= 1.5 is ledwall) | Layout |
| `displayRows` | `3`-`20` | auto | Number of result rows (ledwall scaling) |
| `category` | class id | - | Show only this class |
| `customTitle` | text | - | Replace the event name |
| `showClub` / `showNation` | `true` | off | Club and/or nation, right-aligned in the name cell of the results rows (set per board by the server) |
| `logoUrl` | URL | `assets/logo.svg` | Top left logo |
| `partnerLogoUrl` | URL | `assets/partners.png` | Top right logo |
| `footerImageUrl` | URL | `assets/footer.png` | Footer banner (vertical) |
| `scrollToFinished` | `true`, `false` | `true` | Scroll to the competitor who finished |
| `browseAfterHighlight` | `true`, `false` | `false` | Browse the results after the highlight (ledwall) |
| `clientId` | text | - | Client id for remote configuration |
| `source` | `fixture` | - | Synthetic fixture (with `fixture=<id>`) instead of the server |
| `disableScroll` | `true` | - | No automatic scrolling (screenshots) |

Example, a ledwall with five large rows:

```
?type=ledwall&displayRows=5&server=192.168.1.50:27123
```

The full reference is [docs/url-parameters.md](docs/url-parameters.md).

## Remote configuration and images

The C123 Server admin page can set, per connected display, the layout and row count, the title, the image URLs and the scroll behaviour, and can force a refresh. The configuration travels on the server's `/ws/client` channel; see [docs/configuration.md](docs/configuration.md).

Default images live in `public/assets/` (`logo.svg`, `partners.png`, `footer.png`). An image set from the server's admin page wins over a URL parameter, which wins over the default.

## Development

```bash
npm run dev          # development server
npm run build        # production build
npm test             # unit tests
npm run test:e2e:ci  # end-to-end tests on synthetic fixtures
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

## Where this is going

The first release of the new line is meant for the spring 2027 season; venues then move from the legacy releases to it. Kayak Cross boards are a later goal and not part of the current rebuild.

## License

[MIT](LICENSE)
