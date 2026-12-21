#!/usr/bin/env node
/**
 * PROPOSAL #222 (this branch only): stills of the board without a connection, per variant and screen:
 * live, stale (before the dimming) and dimmed, plus index.html.
 *
 *   npm run build
 *   (c123-server) npm run dev:env -- --recording 2026-09-19-2026-nkz-19so --speed 10 --state-dir <dir>
 *   node scripts/proposal-shots.mjs --server 127.0.0.1:<serverPort> --player 127.0.0.1:<controlPort> [--out <folder>] [--delay <ms>]
 *
 * The script pauses the replay with an athlete on course. For each shot the page is cut off from the server
 * (browser offline), so it goes stale after the real 20 s of silence; `?dimDelay` is shortened to --delay
 * (default 5000 ms) so the dimmed state comes quickly. The proposed real delay is PROPOSED_DIM_DELAY_MS.
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const args = process.argv.slice(2)
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const server = opt('--server')
const player = opt('--player')
const out = opt('--out', '/workspace/_logs/proposals/c123-scoreboard-222')
const delay = Number(opt('--delay', '5000'))
if (!server) { console.error('usage: node scripts/proposal-shots.mjs --server host:port [--player host:port] [--out dir] [--delay ms]'); process.exit(2) }
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('run npm run build first'); process.exit(2) }
fs.mkdirSync(out, { recursive: true })

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' }
const web = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let file = path.join(DIST, rel)
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((r) => web.listen(0, '127.0.0.1', r))
const boardUrl = `http://127.0.0.1:${web.address().port}`

const screens = [
  { id: 'ledwall-768x384', type: 'ledwall', width: 768, height: 384 },
  { id: 'vertical-1080x1920', type: 'vertical', width: 1080, height: 1920 },
]
const variants = [
  { id: 'a', label: 'a: the whole board dims' },
  { id: 'b', label: 'b: grey, brightness kept, big connection mark' },
  { id: 'c', label: 'c: dim + "Bez spojení od hh:mm:ss" line' },
]
const states = [
  ['live', 'live'],
  ['stale', 'stale, before the dimming (dot yellow only: today)'],
  ['dimmed', `dimmed (${delay / 1000} s after stale in these stills; proposed ${40} s)`],
]
const url = (s, v) => `${boardUrl}/?server=${server}&type=${s.type}&disableScroll=true&variant=${v}&dimDelay=${delay}`
const browser = await chromium.launch()

if (player) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  await page.goto(url(screens[1], 'a'))
  // results on the board and an athlete on course
  await page.waitForFunction(() => document.querySelectorAll('[data-bib]').length > 4 && document.querySelector('[data-testid="oncourse"]'), null, { timeout: 1500000, polling: 250 })
  await page.waitForTimeout(1500)
  await fetch(`http://${player}/pause`, { method: 'POST' })
  await page.close()
}

for (const v of variants) {
  for (const s of screens) {
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height } })
    const page = await ctx.newPage()
    await page.goto(url(s, v.id))
    await page.waitForFunction(() => document.querySelectorAll('[data-bib]').length > 3, null, { timeout: 60000 })
    await page.waitForTimeout(1500)
    await page.screenshot({ path: path.join(out, `${v.id}-${s.id}-live.png`) })
    await ctx.setOffline(true)
    await page.waitForSelector('[class*="reconnecting"]', { timeout: 60000 })
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(out, `${v.id}-${s.id}-stale.png`) })
    await page.waitForTimeout(delay + 1500)
    await page.screenshot({ path: path.join(out, `${v.id}-${s.id}-dimmed.png`) })
    // the return is immediate
    await ctx.setOffline(false)
    await page.waitForSelector('[class*="connected"]', { timeout: 60000 })
    await ctx.close()
    console.log('done', v.id, s.id)
  }
}
await browser.close()
web.close()

const cell = (v, s, st) => `<figure><img src="${v.id}-${s.id}-${st[0]}.png" alt="${v.id} ${s.id} ${st[0]}"><figcaption>${st[1]}</figcaption></figure>`
const html = `<!doctype html><meta charset="utf-8"><title>Proposal: the board without a connection (#222)</title>
<style>body{background:#222;color:#ddd;font:14px sans-serif;margin:16px}h2{margin-top:32px}.row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}figure{margin:0}img{display:block;border:1px solid #555;max-width:100%;max-height:640px}figcaption{padding:4px 0}</style>
<h1>Proposal: the board without a connection (#222)</h1>
<p>NKZ 2026-09-19 replay, paused with an athlete on course. Stale = 20 s of silence (transport); dimming follows after a further delay (shortened to ${delay / 1000} s here, proposed ${40} s).</p>
${variants.map((v) => screens.map((s) => `<h2>${v.label} / ${s.id}</h2><div class="row">${states.map((st) => cell(v, s, st)).join('')}</div>`).join('\n')).join('\n')}`
fs.writeFileSync(path.join(out, 'index.html'), html)
console.log(`wrote ${variants.length * screens.length * states.length} PNGs and index.html to ${out}`)
