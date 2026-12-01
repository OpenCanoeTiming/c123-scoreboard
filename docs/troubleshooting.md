# Troubleshooting

---

## The board does not connect to the server

1. Check that the server runs: `curl http://host:port/api/discover`.
2. Open the board with `?server=host:port`; without it the board runs discovery and shows an error screen when it finds no server.
3. Check CORS on the server and that the WebSocket path `/ws` is reachable (Network tab).

---

## The board shows the connection as lost

The transport expects `sources.updated` at least every `HEARTBEAT_MS` (10 s) and treats two missed intervals (`LIVENESS_TIMEOUT_MS`, 20 s) as a dead connection. It then shows what it holds, marked stale, and repeats the whole handshake (REST hydration, then `/ws`) after `RECONNECT_DELAY_MS` (1 s). If it never recovers, look at the REST calls and the `/ws` upgrade in the Network tab.

---

## Results do not show

- The board shows one Phase, chosen from `Phase.status`, stage, programme order, the on-course set and `Standing.asOf` (`src/view/phaseChoice.ts`). `?category=` pins a class.
- Reproduce with a synthetic fixture (`?source=fixture&fixture=<id>`) to tell a display problem from a data problem.

---

## No highlight after a finish

The finish comes from the server (`status` becoming `finished`); the board detects none. The highlight lasts `HIGHLIGHT_DURATION` from the receipt of that status (see [timing.md](timing.md)). Check in the Network tab that the Attempt delta arrived.

---

## DNS/DNF/DSQ display

- Only the explicit mark delivered by the server is shown, never an inference.
- An empty time without a mark is shown as `---`.

---

## Duplicate WebSocket connections in development

React StrictMode mounts effects twice in development, so two connections may appear briefly; the first is closed on cleanup.
