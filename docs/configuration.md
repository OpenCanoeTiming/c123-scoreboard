# Remote configuration

C123 Server can configure each display from its admin page. The configuration travels on its own WebSocket path, `/ws/client`, outside the on-site contract. The board works without it; everything here can also be set with [URL parameters](url-parameters.md).

The message shapes and the server routes are defined in c123-server [`docs/CLIENT-CONFIG.md`](https://github.com/OpenCanoeTiming/c123-server/blob/main/docs/CLIENT-CONFIG.md). This page describes what the board does with them.

## Connection

```
ws://<server>:27123/ws/client
ws://<server>:27123/ws/client?clientId=<id>
```

The `clientId` comes from the `?clientId=` parameter, else from the browser's `localStorage` (`c123-clientId`), where a server push stored it. Without one the server tells the board by its IP address. After the socket closes the board reconnects after 1 second. The channel starts once the server is known.

## ConfigPush

The server sends `ConfigPush` when the display connects and whenever the operator changes its record or the default images. `data` holds only the fields that are set:

| Field | Board's behaviour |
|-------|-------------------|
| `clientId` | stored in `localStorage`, set in the address |
| `type` | `vertical` or `ledwall`; set in the address |
| `displayRows` | set in the address; without it the board counts the rows that fit, but a push without it leaves an earlier value in the address |
| `customTitle` | replaces the event name; set in the address, or removed from it if the push lacks it (not when the push holds only `assets`) |
| `showClub`, `showNation` | club and nation in the results rows; set in the address, or removed from it if the push lacks them (off; not when the push holds only `assets`) |
| `scrollToFinished`, `browseAfterHighlight` | set in the address |
| `assets.logoUrl`, `assets.partnerLogoUrl`, `assets.footerImageUrl` | an `http(s)` URL, a relative path or a `data:image/` URI is an image; `"none"` means show nothing in that place; `null` means the default graphic. Images and `"none"` are stored in `localStorage` (key `csb-assets:<clientId>`, or `csb-assets` for a board without a clientId, so boards with different clientIds in one browser profile do not overwrite each other; when images are stored under a clientId, the `csb-assets` entry of a board without a clientId in the same browser profile is removed, and that board gets its images back with the next push; a push of three `null` images leaves it in place), `null` removes the stored value |
| `label`, `raceFilter`, `showOnCourse`, `showResults` | not used by the board |

The board applies a push by writing the layout values into its own address and loading it again; images and `clientId` go to `localStorage`. The server always sends all three image keys, so the page reloads only when the address or what is stored really changed. A rejected image URL (`javascript:`, `vbscript:`, `ftp:`, `file:`, `mailto:`, `tel:`, or a malformed one) is ignored without a message.

Because the push rewrites the address, a `customTitle`, `showClub` or `showNation` typed by hand is removed by the next push that has other fields and leaves it out. A push that holds only `assets`, which is all a board without a record receives, leaves them in the address.

## Image priority

For each of the three images, the first that exists wins:

1. an image stored from a server push (the admin page or the server's default images)
2. the URL parameter (`?logoUrl=`, `?partnerLogoUrl=`, `?footerImageUrl=`); `none` is accepted too
3. a stored `"none"`: nothing is shown in that place
4. the default graphic in `assets/` (`default-logo.svg`, `default-partner.svg`, `default-footer.svg`)

So an image set on the admin page hides one typed in the address. To use the address, return the image to "not set" on the admin page (a `null` push). A data URI is accepted only in a push, not in the address.

A place that shows nothing is left empty: without a logo the title starts at the left edge, without a partner logo it uses that room (LED wall), and without a footer image the strip is not drawn and its height goes to the result rows. An image that fails to load is replaced by the default graphic. The stored state, `"none"` included, survives a reload and a board without a server.

## ClientState

After the socket opens and after every push the board reports what it shows:

```json
{
  "type": "ClientState",
  "timestamp": "2026-12-03T10:30:01.000Z",
  "data": {
    "current": {
      "clientId": "ledwall-01",
      "type": "ledwall",
      "displayRows": 8,
      "customTitle": "Spring Slalom",
      "scrollToFinished": true,
      "browseAfterHighlight": false,
      "showClub": false,
      "showNation": false,
      "assets": { "logoUrl": "https://example.com/logo.png" }
    },
    "version": "<board version>",
    "capabilities": ["configPush", "forceRefresh", "clientIdPush", "scrollToFinished", "browseAfterHighlight", "assetManagement"]
  }
}
```

The address wins over the push in this report. `type` is `vertical` when neither names one (the board itself then follows the aspect ratio). `displayRows` is reported as 10 when neither names a number; the board itself counts the rows that fit. `clientId`, `customTitle` and `assets` are left out when unknown. `assets` names what the board really shows: an image URL, `"none"` where nothing is shown, and no key where the default graphic is shown.

## ForceRefresh

`ForceRefresh` reloads the page. The operator uses it to apply a new build or to clear a stuck display.

## localStorage keys

| Key | Holds |
|-----|-------|
| `c123-server-url` | the server found last, tried first next time |
| `c123-clientId` | the id a push assigned |
| `csb-assets:<clientId>` | the images from a push, one entry per board (`csb-assets` without a clientId) |

## Where it is in the code

| File | Role |
|------|------|
| `src/config/clientChannel.ts` | the channel: ConfigPush, ClientState, ForceRefresh |
| `src/config/discovery-client.ts` | finding the server |
| `src/utils/assetStorage.ts` | image storage and URL checks |
| `src/hooks/useAssets.ts` | image priority |

## When a push has no effect

1. In the browser's network tab check that `/ws/client` is open and that a `ConfigPush` arrives.
2. Check that the browser keeps `localStorage` (not a private window): a stored `clientId` or image needs it.
3. For images, look at the network tab: a blocked or unreachable URL shows the default image instead, and the browser console names the URL.

See also [url-parameters.md](url-parameters.md), [troubleshooting.md](troubleshooting.md) and [architecture.md](architecture.md).
