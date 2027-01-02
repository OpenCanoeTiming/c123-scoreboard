# Troubleshooting

## The board does not find the server

The start screen says "Hledám výsledkový systém..." (looking for the results system) while the board searches, and an error card with "No C123 Server found" when it fails. A failed search repeats by itself, after 5 seconds, then 10, 20, 40 and every minute; nobody has to reload the display.

Without `?server=` the board looks, in this order:

1. at the server it found last (kept in the browser);
2. in the local network, address by address on port **27123** only: only the /24 network of the address the board was loaded from. A board loaded from a host name searches nothing. A board loaded from `localhost` searches only its own machine. A probe waits 200 ms.

A server in any other network, or on another port, is never found. For a venue display always give the address: `?server=<laptop>:27123`.

To check the server from the display's network: `curl http://<laptop>:27123/api/discover` must answer with JSON that names `c123-server`.

## The board is dark

With no data for about a minute the whole board drops to 35 % brightness, so that a frozen board is not taken for a current one. It returns to full brightness as soon as data arrives. Nothing is cleared meanwhile: the board keeps showing what it held. A board that has not received any data yet does not dim; it shows the yellow dot and an empty board.

The dot in the top right corner shows the connection:

| Dot | State |
|-----|-------|
| green | connected, data arrives |
| yellow, pulsing | connecting, or connection lost and repeating the handshake |

The board expects a message from the server every 10 seconds and counts 20 seconds of silence as a lost connection. It then shows what it holds (the yellow dot), repeats the whole handshake (`/ws` first, then REST hydration) after 1 second, and dims after 40 more seconds. If it never recovers, look at the REST calls and the `/ws` upgrade in the browser's network tab, and at the server's own log.

## Results do not show

- The board shows one Phase (`src/view/phaseChoice.ts`), chosen in this order: the Phase of the first athlete on course; with nobody on course, the Phase last chosen from the course (the board remembers it, so a finished race stays until the next race's first start; a reload clears the memory); otherwise the Phase of the newest whole-class standing, a tie going to the later date and then the later programme order. `Phase.status` and the stage are not read. `?category=` pins a class (only its Phases are candidates); the value is the exact class id, upper case as the server states it.
- Reproduce with a synthetic fixture (`?source=fixture&fixture=<id>`) to tell a display problem from a data problem.

## The results do not scroll

- `?disableScroll=true` is in the address.
- The operating system's "reduce motion" setting is on (kiosk and remote-desktop setups can turn it on): the board then does not page through the results at all, so rows below the screen are shown only around a finish highlight.
- On the LED wall the list stands still while an athlete is on course.

## No highlight after a finish

The finish comes from the server (its `status` becoming `finished`); the board detects none. The highlight lasts 5 seconds from the receipt of that status (see [timing.md](timing.md)). Check in the network tab that the update arrived.

## DNS/DNF/DSQ display

- Only the mark delivered by the server is shown, never an inference.
- A run without a time yet is shown as `-`; a row with no run at all has an empty cell.

## A configuration set on the admin page does not apply

See [configuration.md](configuration.md#when-a-push-has-no-effect).

## A logo or banner is missing

A place with no image on the board is empty on purpose: the operator set it to "none" on the admin page (or `?logoUrl=none` is in the address). Return it to "not set" on the admin page to show the default graphic, or upload an image. A `none` kept in the browser survives a reload; reset it from the admin page, or clear the site data of the board.

## Duplicate WebSocket connections in development

React StrictMode mounts effects twice in development, so two connections may appear briefly; the first is closed on cleanup.
