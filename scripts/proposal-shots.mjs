#!/usr/bin/env node
/**
 * PROPOSAL #224 (this branch only): one PNG per variant and screen of the club and nation, plus index.html.
 *
 *   npm run build
 *   (c123-server) npm run dev:env -- --recording 2026-09-19-2026-nkz-19so --speed 10 --state-dir <dir>
 *   node scripts/proposal-shots.mjs --server 127.0.0.1:<serverPort> --player 127.0.0.1:<controlPort> [--out <folder>]
 *
 * Waits until an athlete is on course (the featured row shows), pauses the replay there so that every PNG
 * shows the same moment, then loads the board once per shot. The NKZ data carries no nation: `fixtureNation=true`
 * derives one from the entry id in the board code of this branch, and every nation shot is labelled as fixture.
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
const out = opt('--out', '/workspace/_logs/proposals/c123-scoreboard-2')
if (!server) { console.error('usage: node scripts/proposal-shots.mjs --server host:port [--player host:port] [--out dir]'); process.exit(2) }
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
  { id: 'ledwall-1920x480', type: 'ledwall', width: 1920, height: 480 },
  { id: 'vertical-1080x1920', type: 'vertical', width: 1080, height: 1920 },
]
const url = (s, q) => `${boardUrl}/?server=${server}&type=${s.type}&disableScroll=true${q}`
const browser = await chromium.launch()

// 1. wait for an athlete on course, then pause the replay there
if (player) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  await page.goto(url(screens[2], '&showClub=true'))
  await page.waitForSelector('[data-testid="oncourse"]', { timeout: 600000 })
  await page.waitForTimeout(1500)
  await fetch(`http://${player}/pause`, { method: 'POST' })
  await page.close()
}

// 2. variants: a shot is (variant, screen, switches, scroll target)
const club = '&showClub=true'
const both = '&showClub=true&showNation=true&fixtureNation=true'
const nat = '&showNation=true&fixtureNation=true'
const shots = []
const add = (id, label, q, screenIds, scroll = 'top') => shots.push({ id, label, q, screenIds, scroll })
const L = ['ledwall-768x384', 'ledwall-1920x480'], V = ['vertical-1080x1920'], ALL = [...L, ...V]
add('none', 'today: no club, no nation (both switches off)', '', ALL)
add('a-club', 'a, club only', `${club}&variant=a`, ALL)
add('b-club', 'b, club only', `${club}&variant=b`, ALL)
add('c-club', 'c, club only (vertical); on the ledwall c = a', `${club}&variant=c`, ALL)
add('a-club-cut', 'a, club only, row with the 20-character club cut off', `${club}&variant=a`, ALL, 'club20')
add('b-club-cut', 'b, club only, the 20-character club', `${club}&variant=b`, ALL, 'club20')
add('c-club-cut', 'c, club only, the 20-character club', `${club}&variant=c`, ALL, 'club20')
add('a-longname', 'a, club only, the longest athlete name of the class', `${club}&variant=a`, ALL, 'longname')
add('b-longname', 'b, club only, the longest athlete name', `${club}&variant=b`, ALL, 'longname')
add('c-longname', 'c, club only, the longest athlete name', `${club}&variant=c`, ALL, 'longname')
add('a-nation', 'a, nation only (FIXTURE nations: NKZ data has none)', `${nat}&variant=a`, ALL)
add('a-both', 'a, club and nation as "club · nation" (FIXTURE nations)', `${both}&variant=a`, ALL)
add('b-both', 'b, club and nation as "club · nation" (FIXTURE nations)', `${both}&variant=b`, ALL)
add('c-both', 'c, club and nation as "club · nation" (FIXTURE nations)', `${both}&variant=c`, ALL)
add('a-both-cut', 'a, club and nation, the 20-character club (FIXTURE nations)', `${both}&variant=a`, ALL, 'club20')

const measures = []
let n = 0
for (const sh of shots) {
  for (const sid of sh.screenIds) {
    const s = screens.find((x) => x.id === sid)
    const page = await browser.newPage({ viewport: { width: s.width, height: s.height } })
    await page.goto(url(s, sh.q))
    await page.waitForFunction(() => document.querySelectorAll('[data-bib]').length > 3, null, { timeout: 60000 })
    await page.waitForTimeout(1500)
    const m = await page.evaluate((scroll) => {
      const list = document.querySelector('[data-testid="results-list"]')
      const rows = [...document.querySelectorAll('[data-bib]')]
      const nameOf = (r) => r.textContent ?? ''
      let target = null
      if (scroll === 'club20') target = rows.find((r) => /Kanoe Pa/.test(nameOf(r))) ?? null
      if (scroll === 'longname') target = rows.reduce((b, r) => ((r.querySelector('[class*="nameText"]') ?? r.querySelector('[class*="_name_"]'))?.textContent.length > (b ? (b.querySelector('[class*="nameText"]') ?? b.querySelector('[class*="_name_"]')).textContent.length : 0) ? r : b), null)
      if (list) { list.style.scrollBehavior = 'auto'; list.scrollTop = target ? Math.max(0, target.offsetTop - 2 * target.offsetHeight) : 0 }
      return { found: scroll === 'top' || !!target, rows: rows.length, oncourse: !!document.querySelector('[data-testid="oncourse"]') }
    }, sh.scroll)
    await page.waitForTimeout(300)
    measures.push({ shot: sh.id, screen: sid, ...m })
    await page.screenshot({ path: path.join(out, `${sh.id}-${sid}.png`) })
    await page.close()
    n++
  }
}
await browser.close()
web.close()

fs.writeFileSync(path.join(out, 'measures.json'), JSON.stringify(measures, null, 1))
const cell = (sh, s) => `<figure><img src="${sh.id}-${s}.png" alt="${sh.id} ${s}"><figcaption>${sh.label} / ${s}</figcaption></figure>`
const html = `<!doctype html><meta charset="utf-8"><title>Proposal: club and nation on the board (#224)</title>
<style>body{background:#222;color:#ddd;font:14px sans-serif;margin:16px}h2{margin-top:32px}.row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}figure{margin:0}img{display:block;border:1px solid #555;max-width:100%}figcaption{padding:4px 0}</style>
<h1>Proposal: club and nation on the board (#224)</h1>
<p>Real NKZ 2026-09-19 replay (class C1M, best-run 2, athlete on course). Club names are the shortened ones of the data; a club of more than 10 characters is cut to 10 (9 + an ellipsis). The NKZ data carries no nation: every shot marked FIXTURE shows nations derived from the entry id, not real data. On the ledwall, variant b has no club whatever the switch says (shown as the "none" shot).</p>
${screens.map((s) => `<h2>${s.id}</h2><div class="row">${shots.filter((sh) => sh.screenIds.includes(s.id)).map((sh) => cell(sh, s.id)).join('')}</div>`).join('\n')}`
fs.writeFileSync(path.join(out, 'index.html'), html)
console.log(`wrote ${n} PNGs and index.html to ${out}`)
