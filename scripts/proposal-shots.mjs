#!/usr/bin/env node
/**
 * PROPOSAL #213 (this branch only): one PNG per variant and screen of the Q mark, plus index.html.
 *
 *   npm run build
 *   (c123-server) npm run dev:env -- --recording 2026-09-19-2026-nkz-19so --speed 10 --state-dir <dir>   # let it end
 *   node scripts/proposal-shots.mjs --server 127.0.0.1:<serverPort> [--out <folder>]
 *
 * Neither NKZ recording carries `qualified` (known true), so the script sets it through a fixture built
 * from the replayed rows: it rewrites the board's REST answers (`/api/phases/*\/attempts`) so the entries
 * ranked 1-4 of the shown Phase get `qualified` known and true; an under-review star is set on rank 3 and
 * the last-finisher highlight on rank 2 of the shown rows. Nothing in the board's code does this.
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
const out = opt('--out', '/workspace/_logs/proposals/c123-scoreboard-213')
if (!server) { console.error('usage: node scripts/proposal-shots.mjs --server host:port [--out dir]'); process.exit(2) }
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('run npm run build first'); process.exit(2) }
fs.mkdirSync(out, { recursive: true })

const CUT = 4, HIGHLIGHT_RANK = 2, STAR_RANK = 3
const base = `http://${server}`
const getJson = async (u) => (await fetch(u)).json()

// rank of every entry in the whole-class Standing of the Phase (a pair's second Phase: the pair Standing)
const rankByPhase = new Map()
const { classes } = await getJson(`${base}/api/events/current`)
for (const { classId } of classes) {
  const { standings } = await getJson(`${base}/api/classes/${classId}/standings`)
  const whole = standings.filter((s) => s.ageCategoryId === null)
  for (const s of whole) {
    const id = s.scope.kind === 'pair' ? s.scope.secondPhaseId : s.scope.phaseId
    if (s.scope.kind === 'phase' && rankByPhase.has(id)) continue
    rankByPhase.set(id, new Map(s.entries.map((e) => [e.entryId, e.rank])))
  }
}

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
const variants = [
  { id: 'none', label: 'today (no mark)', query: '' },
  { id: 'a', label: 'a: Q badge directly after the rank (own column)', query: '&variant=a' },
  { id: 'b', label: 'b: Q badge at the right end of the name cell', query: '&variant=b' },
  { id: 'c', label: 'c: the rank itself in a filled accent box', query: '&variant=c' },
]

const browser = await chromium.launch()
const measures = []
for (const v of variants) {
  for (const s of screens) {
    const page = await browser.newPage({ viewport: { width: s.width, height: s.height } })
    await page.route('**/api/phases/*/attempts', async (route) => {
      const res = await route.fetch()
      const body = await res.json()
      const ranks = rankByPhase.get(body.attempts[0]?.phaseId)
      for (const a of body.attempts) {
        const id = a.entry?.value?.entryId
        const rank = ranks?.get(id)
        a.qualified = rank !== undefined && rank <= CUT
          ? { state: 'known', value: true, observedAt: a.status.observedAt, source: 'tcp', confidence: 'authoritative', provisional: false }
          : { state: 'not-yet' }
      }
      await route.fulfill({ response: res, json: body })
    })
    await page.route('**/api/classes/*/standings', async (route) => {
      const res = await route.fetch()
      const body = await res.json()
      for (const st of body.standings) for (const e of st.entries) if (e.rank === STAR_RANK) e.underReview = true
      await route.fulfill({ response: res, json: body })
    })
    await page.goto(`${boardUrl}/?server=${server}&type=${s.type}&disableScroll=true${v.query}`)
    await page.waitForFunction(() => document.querySelectorAll('[data-bib]').length > 3, null, { timeout: 30000 })
    await page.waitForTimeout(1500)
    const m = await page.evaluate((hr) => {
      const rows = [...document.querySelectorAll('[data-bib]')]
      const rule = [...document.styleSheets].flatMap((sh) => [...sh.cssRules]).map((r) => r.selectorText ?? '').join(' ').match(/\._highlighted_[\w-]+/)
      if (rule && rows[hr - 1]) rows[hr - 1].classList.add(rule[0].slice(1))
      const names = rows.map((r) => {
        const q = r.querySelector('[class*="qNameText"]') ?? r.querySelector('[class*="_name_"]')
        return { text: q?.textContent ?? '', clipped: q ? q.scrollWidth > q.clientWidth : false, width: q ? Math.round(q.clientWidth) : 0 }
      })
      return { title: document.title, names }
    }, HIGHLIGHT_RANK)
    measures.push({ variant: v.id, screen: s.id, ...m })
    await page.screenshot({ path: path.join(out, `${v.id}-${s.id}.png`) })
    await page.close()
  }
}
await browser.close()
web.close()

fs.writeFileSync(path.join(out, 'measures.json'), JSON.stringify(measures, null, 1))
const cell = (v, s) => `<figure><img src="${v.id}-${s.id}.png" alt="${v.id} ${s.id}"><figcaption>${v.label} / ${s.id}</figcaption></figure>`
const html = `<!doctype html><meta charset="utf-8"><title>Proposal: where the Q mark sits (#213)</title>
<style>body{background:#222;color:#ddd;font:14px sans-serif;margin:16px}h2{margin-top:32px}.row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}figure{margin:0}img{display:block;border:1px solid #555;max-width:100%}figcaption{padding:4px 0}</style>
<h1>Proposal: where the Q mark sits (#213)</h1>
<p>Real NKZ 2026-09-19 replay rows. Neither NKZ recording carries <code>qualified</code>: the mark is set by a fixture on ranks 1-${CUT} of the shown Phase; the star (rank ${STAR_RANK}) and the last-finisher highlight (rank ${HIGHLIGHT_RANK}) are set by the script on those rows.</p>
${screens.map((s) => `<h2>${s.id}</h2><div class="row">${variants.map((v) => cell(v, s)).join('')}</div>`).join('\n')}`
fs.writeFileSync(path.join(out, 'index.html'), html)
console.log(`wrote ${variants.length * screens.length} PNGs and index.html to ${out}`)
