# URL parameters

The board reads these parameters from the address, after the `?`. Example:

```
http://[web server]/?server=192.168.1.50:27123&type=ledwall&displayRows=5
```

`[web server]` is the machine that serves the board (see "Install at the venue" in the [README](../README.md)); during development it is `localhost:5173`.

## Overview

| Parameter | Values | Default | Meaning |
|-----------|--------|---------|---------|
| `server` | `host:port` | last server found, then the page's /24 | Address of C123 Server |
| `source`, `fixture` | `fixture`, a fixture id | - | Play a synthetic fixture instead of a server |
| `category` | class id | - | Show only this class |
| `type` | `vertical`, `ledwall` | by aspect ratio | Layout |
| `displayRows` | `3`-`20` | automatic | Number of result rows shown |
| `scrollToFinished` | `true`, `false` | `true` | Scroll to the competitor who finished |
| `browseAfterHighlight` | `true`, `false` | `false` | Browse the results after the highlight (LED wall) |
| `disableScroll` | `true` | off | Stop the paging through the results |
| `clientId` | text | - | Name of this display for the server |
| `customTitle` | text | - | Replaces the event name in the title |
| `showClub` | `true` | off | Club in the name cell of the results rows |
| `showNation` | `true` | off | Nation in the name cell of the results rows |
| `logoUrl` | URL or `none` | default graphic | Logo, top left |
| `partnerLogoUrl` | URL or `none` | default graphic | Logo, top right |
| `footerImageUrl` | URL or `none` | default graphic | Footer banner (vertical layout) |

A value other than the ones listed counts as the default, except `displayRows` (a number outside 3-20 is moved to the nearest end).

## Details

### server

```
?server=192.168.1.50:27123
```

The address of the laptop that runs C123 Server (`host:port`, default port 27123). A bare host gets port 27123 (an `https://` address gets none). With `?server=` the board does not search. Without it the board tries the server it found last, then scans the /24 network of its own page address (nothing when the page is opened by a host name; [troubleshooting](troubleshooting.md#the-board-does-not-find-the-server) lists what is scanned). Use `?server=` on every venue display.

### source, fixture

```
?source=fixture&fixture=slalom-populated-board
```

Plays a synthetic fixture from `tests/fixtures/synthetic/` (the id is the file name without `.json`) instead of connecting to a server. For development and tests. It wins over `server`.

### category

```
?category=K1M
```

Pins the board to one class. The value is the class id exactly as the server delivers it, with the same upper and lower case (`K1M` or `K1M-HO`; `k1m` matches nothing, and neither does `K1M` for a class `K1M-HO`). Only the Phases of that class are shown, and the on-course row shows only athletes of that class. Without it the board follows the race: one Phase at a time, no cycling between classes. Several displays can each show a class:

```
http://[web server]/?category=K1M&type=ledwall
http://[web server]/?category=C1W&type=ledwall
```

### type

```
?type=vertical    # portrait display
?type=ledwall     # wide LED wall
```

Without it the layout follows the aspect ratio of the window: width / height of 1.5 or more is `ledwall`, anything below is `vertical`.

### displayRows

```
?displayRows=5
```

Fixes the number of result rows and scales the board to fill the height, as an LED wall needs. Values below 3 or above 20 are moved to 3 or 20. Without it the board counts the rows that fit.

### scrollToFinished

```
?scrollToFinished=false
```

After a finish the board highlights the finisher's row and, by default, scrolls the results list to it. With `false` the row is highlighted and the list stays still during the highlight, then returns to the top.

### browseAfterHighlight

```
?browseAfterHighlight=true
```

LED wall only; the vertical layout ignores it. After the highlight the list scrolls slowly down (20 px per second) so that the spectators see the rows around the finisher, then returns to the top. If the top of the list has not been on show for more than 3 minutes, it jumps straight back to the top instead. A new finish interrupts the browsing. By default (`false`) the list returns to the top after the highlight.

### disableScroll

```
?disableScroll=true
```

Stops the paging through the results list, for screenshots. The list still scrolls to a finisher and back to the top after a finish; to keep it still during the highlight, add `scrollToFinished=false`. The highlight itself stays. With `browseAfterHighlight=true` the LED wall still browses after a highlight.

### clientId

```
?clientId=ledwall-01
```

The name under which the display is known to the server, so that its admin page can address this display. Without it the server tells displays apart by IP address, and displays behind one IP share a record. Order: the address, then the id a server push stored in the browser, then none.

### customTitle

```
?customTitle=Spring%20Slalom%202027
```

Replaces the event name in the title; the class and the run stay.

### showClub, showNation

```
?showClub=true&showNation=true
```

Show the club and/or the nation at the right end of the name cell of each results row, one cell for both (`club · nation`). A club longer than 10 characters is cut to 9 and an ellipsis. A row without a club or nation shows what it has. Both are off by default.

### logoUrl, partnerLogoUrl, footerImageUrl

```
?logoUrl=/event/logo.png
?partnerLogoUrl=https://example.com/sponsor.png
```

URLs of the images: relative, or absolute with `http://` or `https://`. `none` leaves that place empty (`?partnerLogoUrl=none`). A data URI is not accepted in the address, only from the server. An image that the server's admin page has set (it is kept in the browser) wins over the address; the address wins over a `none` set on the admin page, and both win over the default graphic. To use an address, return the image to "not set" on the admin page.

## What the server's push changes

A display that is connected to C123 Server receives its configuration from the admin page on `/ws/client` ([configuration.md](configuration.md)). The board applies it by writing the values into its own address and reloading, so a push overrides what was typed:

| Push field | Effect on the address |
|------------|-----------------------|
| `type`, `displayRows`, `scrollToFinished`, `browseAfterHighlight` | sets the parameter of the same name, if the push has it |
| `clientId` | sets `clientId` and stores it in the browser |
| `customTitle`, `showClub`, `showNation` | sets the parameter if the push has it, otherwise removes it from the address; a push that carries nothing but `assets` leaves them alone |
| `assets` | stored in the browser, not in the address (see `logoUrl`) |

So a `customTitle`, `showClub` or `showNation` typed by hand is removed by the next push that has other fields and leaves it out. The push a board without a record receives holds only the three image keys, and it keeps what was typed. `category`, `server`, `source` and `disableScroll` are never touched. A `ForceRefresh` message from the server only reloads the page.

## Examples

```
http://[web server]/                                                   board, finds the server on its own /24
http://[web server]/?server=192.168.1.50:27123&type=ledwall&displayRows=5
http://[web server]/?server=192.168.1.50:27123&clientId=ledwall-main
http://[web server]/?type=vertical&scrollToFinished=false
http://localhost:5173/?source=fixture&fixture=slalom-populated-board   development
```
