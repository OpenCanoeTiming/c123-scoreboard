# Architecture

The board consumes the on-site contract of c123-server (`docs/arch/CONTRACTS.md` there, section 7) and nothing else. It shows what the contract delivers; it detects no finish, parses no gate string and merges nothing.

## Data flow

```
c123-server  ──REST hydration + /ws deltas──▶  transport  ──▶  store  ──▶  selectBoardView  ──▶  BoardView  ──▶  components
 (or a fixture file, ?source=fixture)                                         (display policy)
c123-server  ◀──── /ws/client (config, ClientState) ────▶  config/clientChannel
```

| Folder | Role |
|--------|------|
| `src/transport` | REST hydration, the `/ws` handshake, reconnection and the liveness watch |
| `src/store` | Domain state and one pure function per input (hydration, per-field deltas, removals) |
| `src/view` | `selectBoardView` turns the store into a `BoardView`; `displayPolicy.ts` holds the board's own display choices; `BoardProvider` and `useBoardView` hand it to React |
| `src/components` | Render a `BoardView` and nothing else (an import rule keeps contract and store types out) |
| `src/hooks` | Layout, auto-scroll, fit-to-viewport and asset hooks |
| `src/config` | Server discovery and the client channel (`/ws/client`: ConfigPush, ClientState, ForceRefresh) |
| `src/fixture` | Synthetic fixtures through the store, and the tier-3 harness |
| `src/clock` | The `Clock`: the only place that calls real timers |
| `src/contract` | Guards on the pinned contract package |

## Time

Everything that depends on time reads it through the injected `Clock` (`src/clock`). A lint rule fails on `setTimeout`, `setInterval`, `requestAnimationFrame`, `Date.now` and `performance.now` anywhere in `src/` except `src/clock/` and tests. Tests use the fake Clock. The display lifetimes are listed in [timing.md](timing.md).

## Phase choice

The contract names no current race. The board chooses the Phase to show (`src/view/phaseChoice.ts`): the Phase of the first athlete on course; with nobody on course, the Phase last chosen from the course (kept in memory by `BoardProvider`, cleared by a reload); otherwise the Phase of the newest whole-class standing (`Standing.asOf`), a tie going to the later date and then the later programme order. `Phase.status` and the stage are not read. `?category=` pins a class.

## Client configuration

ConfigPush, ClientState and ForceRefresh travel on their own WebSocket path `/ws/client`, outside the contract. See [configuration.md](configuration.md).
