#!/usr/bin/env node
/**
 * PROPOSAL #221 (this branch only): one short video per variant and screen, two stills (the two states of the pulse), index.html.
 *
 *   npm run build
 *   (c123-server) npm run dev:env (at --speed 10 until a few seconds before the finish, hold it there with /pause) -- --recording 2026-09-19-2026-nkz-19so --speed 1 --state-dir <dir>
 *   node scripts/proposal-shots.mjs --server 127.0.0.1:<serverPort> --player 127.0.0.1:<controlPort> [--out <folder>]
 *        [--bib 98] [--class K1M] [--phase K1M_BR1_19] [--only a1,c1]
 *
 * One take per screen (--screen ledwall|vertical): the replay is held a few seconds before the finish of --bib, every variant
 * is opened as its own page on it, then the replay plays at speed 1 through the finish (1.5 s after the entry turns provisional) and 9 s more, then pauses. The script does NOT force reduced motion.
 * Stills: the animations of the pulse are paused at 0 ms and at 600 ms of their 1200 ms period, so they show the two states.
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
const out = opt('--out', '/workspace/_logs/proposals/c123-scoreboard-221')
const bib = opt('--bib', '98')
const cls = opt('--class', 'K1M')
const phaseId = opt('--phase', 'K1M_BR1_19')
const screenArg = opt('--screen', '')
const only = opt('--only', null)?.split(',')
if (!server || !player) { console.error('usage: node scripts/proposal-shots.mjs --server host:port --player host:port [--out dir]'); process.exit(2) }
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
// id, label, query
const variants = [
  ['none', 'today: no pulse', ''],
  ['a1', 'a1: penalty sum (ledwall: the time), brightness', 'variant=a1'],
  ['b1', 'b1: rank, brightness', 'variant=b1'],
  ['c1', 'c1: penalty sum (ledwall: the time) and rank, brightness', 'variant=c1'],
  ['c2', 'c2: penalty sum (ledwall: the time) and rank, colour', 'variant=c2'],
  ['c2-nofeat', 'c2 with the featured row left still (the pulse on the list rows only)', 'variant=c2&featuredPulse=false'],
].filter(([id]) => !only || only.includes(id))

const post = (p, body) => fetch(`http://${player}${p}`, { method: 'POST', body: body ? JSON.stringify(body) : undefined })
const getStatus = async () => (await fetch(`http://${player}/status`)).json()
const browser = await chromium.launch() // no reducedMotion: the pulse must run
const manifest = path.join(out, 'items.json')
const items = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')) : []
const s = screens.find((x) => x.id.startsWith(screenArg))
if (!s) { console.error('--screen ledwall|vertical'); process.exit(2) }

// One take per screen: every variant is its own page and context on the same live replay, so all videos show the same finish.
// Arm: from the held position the replay runs fast until the bib has been on course for 60 s, well before its finish, then holds.
await post('/speed', { speed: 10 })
await post('/play')
for (;;) {
  const d = await (await fetch(`http://${server}/api/oncourse`)).json()
  const a = d.attempts.find((x) => x.bib === bib)
  if (a?.outcome?.state === 'known' && a.outcome.value.kind === 'running' && a.outcome.value.elapsedSeconds >= 60) break
  await new Promise((r) => setTimeout(r, 100))
}
await post('/pause')
const take = []
for (const [id, label, q] of variants) {
  const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, recordVideo: { dir: path.join(out, '.tmp'), size: { width: s.width, height: s.height } } })
  const page = await ctx.newPage()
  await page.goto(`${boardUrl}/?server=${server}&type=${s.type}${q ? `&${q}` : ''}`)
  await page.waitForFunction(() => document.querySelectorAll('[data-bib]').length > 2, null, { timeout: 60000 })
  take.push({ id, label, ctx, page })
}
await post('/speed', { speed: 1 })
await new Promise((r) => setTimeout(r, 2000))
await post('/play')
// the finish, as the server sees it: the Standing entry of the bib turns provisional (a result that may still move)
for (;;) {
  const d = await (await fetch(`http://${server}/api/classes/${cls}/standings`)).json()
  const e = d.standings.find((x) => x.ageCategoryId === null && x.scope.phaseId === phaseId)?.entries.find((x) => x.bib === bib)
  if (e?.provisional && e.result?.kind === 'duration') break
  await new Promise((r) => setTimeout(r, 100))
}
// A style rule holds every pulse at a fixed point of its period, also on elements the board mounts later (the rows move when a rank changes).
const phase = (page, t) => page.evaluate((ms) => {
  let el = document.getElementById('p221-freeze')
  if (!el) { el = document.createElement('style'); el.id = 'p221-freeze'; document.head.appendChild(el) }
  el.textContent = `.p221-1,.p221-2{animation-play-state:paused !important;animation-delay:-${ms}ms !important}`
}, t)
const t0 = Date.now()
for (const [state, t] of [['state1', 0], ['state2', 600]]) {
  await Promise.all(take.map((v) => phase(v.page, t)))
  await Promise.all(take.map((v) => v.page.screenshot({ path: path.join(out, `${v.id}-${s.id}-${state}.jpg`), type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: s.width, height: Math.min(s.height, 900) } })))
  console.log(state, 'shots took', Date.now() - t0, 'ms since the finish was seen')
}
await Promise.all(take.map((v) => v.page.evaluate(() => document.getElementById('p221-freeze')?.remove())))
await new Promise((r) => setTimeout(r, 4500))
for (const v of take) await v.page.screenshot({ path: path.join(out, `${v.id}-${s.id}-later.jpg`), type: "jpeg", quality: 92 })
await new Promise((r) => setTimeout(r, 4500))
await post('/pause')
for (const v of take) {
  await v.page.close()
  const vid = await v.page.video().path()
  await v.ctx.close()
  fs.renameSync(vid, path.join(out, `${v.id}-${s.id}.webm`))
  const i = items.findIndex((x) => x.id === v.id && x.screen === s.id)
  if (i >= 0) items.splice(i, 1)
  items.push({ id: v.id, label: v.label, screen: s.id })
  console.log('done', v.id, s.id)
}
fs.writeFileSync(manifest, JSON.stringify(items, null, 1))
await browser.close()
web.close()
try { fs.rmdirSync(path.join(out, '.tmp')) } catch {}

console.log(`took ${take.length} videos for ${s.id}; run node scripts/proposal-index.mjs to write index.html`)
