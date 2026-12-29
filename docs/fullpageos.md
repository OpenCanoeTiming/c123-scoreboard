# Deployment with FullPageOS

[FullPageOS](https://github.com/guysoft/FullPageOS) is a lightweight Raspberry Pi OS image that boots straight into a fullscreen Chromium browser — perfect for driving scoreboards, LED walls, and other dedicated displays.

Tested with Raspberry Pi 3 A+ and Raspberry Pi 5 (2 GB RAM).

## Setup

### 1. Serve the scoreboard

Download `c123-scoreboard-vX.Y.Z.zip` from the [Releases](https://github.com/OpenCanoeTiming/c123-scoreboard/releases) page (a 4.x release for c123-server 2.x), unpack it and serve the folder with any static web server that the Pi's network can reach. Building it yourself (`npm run build`, then serve `dist/`) gives the same files; it needs Node.js and a GitHub token (see the [README](../README.md#build-from-source)).

### 2. Install FullPageOS

Flash [FullPageOS](https://github.com/guysoft/FullPageOS) to an SD card using [Raspberry Pi Imager](https://www.raspberrypi.com/software/) or another tool. Configure Wi-Fi and SSH access during flashing if needed.

### 3. Set the scoreboard URL

Connect to the Pi via SSH:

```bash
ssh pi@[raspberry-pi-ip]
```

Edit the FullPageOS URL file:

```bash
sudo nano /boot/firmware/fullpageos.txt
```

Replace the sample URL with your scoreboard address. Always include `server`, because without it the board searches only the /24 network of its own page address, and nothing at all when the page is opened by a host name (see [troubleshooting](troubleshooting.md#the-board-does-not-find-the-server)):

```
http://[web server]/scoreboard/?server=[c123-server]:27123
```

The other [URL parameters](url-parameters.md) go in the same address.

> **Tip:** This file can also be edited directly on the SD card from your computer, without SSH.

### 4. Reboot

```bash
sudo reboot
```

The scoreboard should now appear on the Pi's HDMI output.

## Optional configuration

### Vertical display orientation

For portrait-mounted displays, on an image that has a `start_gui` script, set the `DISPLAY_ORIENTATION` value in it:

```bash
sudo nano /opt/custompios/scripts/start_gui     # older images: ~/scripts/start_gui
```

```
DISPLAY_ORIENTATION=left
```

The FullPageOS scripts are in `/opt/custompios/scripts/` on current images and in the home folder of the image's user (`~/scripts/`) on older ones. If your image has no `start_gui`, rotate the screen with the means of its Raspberry Pi OS version.

### Reduce motion

Keep the operating system's "reduce motion" setting off on a display computer (kiosk and remote-desktop setups can turn it on). With it on, the board switches off all animation, a value that is not final yet is shown at a fixed lower opacity instead of pulsing, and the results list does not page at all: rows below the screen are shown only around a finish highlight.

### Low-memory optimization

On RPis with limited RAM (e.g. Pi 3 A+ with 512 MB), Chromium's memory check may prevent the browser from starting. Current FullPageOS images already start Chromium with `--no-memcheck`; on an older image add it among the flags:

```bash
sudo nano /opt/custompios/scripts/start_chromium_browser     # older images: ~/scripts/start_chromium_browser
```

### Custom splash screen

Replace the default FullPageOS splash screen with your own branding:

1. Place your splash image (PNG) on the SD card's boot partition
2. Edit `/opt/custompios/scripts/run_onepageos` on the Pi (older images: `~/scripts/run_onepageos`) and point its `feh` line at your image:
   ```
   feh --bg-center /boot/firmware/your-splash.png
   ```

## LED wall setup

For LED walls driven via a Raspberry Pi, use the [LED wall wrapper](ledwall-wrapper.md) with FullPageOS. Set the URL in `fullpageos.txt` to:

```
http://[web server]/ledwall.html?url=http://[web server]/?type=ledwall%26displayRows=8%26server=[c123-server]:27123&width=768&height=384
```

The wrapper renders the scoreboard at the exact pixel dimensions of your LED panel. See [ledwall-wrapper.md](ledwall-wrapper.md) for details on parameters and panel sizes.
