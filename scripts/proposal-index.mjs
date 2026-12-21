#!/usr/bin/env node
/** PROPOSAL #221 (this branch only): index.html over items.json that scripts/proposal-shots.mjs wrote. */
import fs from 'node:fs'
import path from 'node:path'

const out = process.argv[2] ?? '/workspace/_logs/proposals/c123-scoreboard-221'
const items = JSON.parse(fs.readFileSync(path.join(out, 'items.json'), 'utf8'))
const order = ['none', 'a1', 'b1', 'c1', 'c2', 'c2-nofeat']
const screens = ['ledwall-768x384', 'vertical-1080x1920']
const cell = (it) => `<figure><video src="${it.id}-${it.screen}.webm" autoplay loop muted playsinline controls></video>
<div class="st"><img src="${it.id}-${it.screen}-state1.jpg" alt=""><img src="${it.id}-${it.screen}-state2.jpg" alt=""></div><figcaption>${it.label}</figcaption></figure>`
const html = `<!doctype html><meta charset="utf-8"><title>Proposal: a pulse on a value that is not final (#221)</title>
<style>body{background:#222;color:#ddd;font:14px sans-serif;margin:16px}h2{margin-top:32px}.row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}figure{margin:0}video,img{display:block;border:1px solid #555;max-width:100%}.vertical-1080x1920 video{height:640px}.vertical-1080x1920 img{height:300px}.st{display:flex;gap:4px;margin-top:4px}figcaption{padding:4px 0;max-width:640px}</style>
<h1>Proposal: a pulse on a value that is not final (#221)</h1>
<p>Real NKZ 2026-09-19 replay (recording 2026-09-19-2026-nkz-19so, speed 1): K1M best-run 1 (phase K1M_BR1_19), bib 98 finishes at about 1 990 s of the recording (chunk 2, about 07:29 UTC) at 93.06 with penalty 4 and rank 2; within seconds the judges enter four gate penalties (the time becomes 145.06, penalty 56) and the rank falls to 13. The entry stays provisional for about 100 s, until the penalty reaches 106 and the rank 18. Each video is the board from about 25 s before the finish to about 12 s after it. Under each video are two stills of the pulse: the start of the 1.2 s period (the value's own colour or full brightness) and half a period later, taken within a few seconds of the finish (a row that is not provisional at that moment shows no pulse in the still; the video is the evidence).</p>
${screens.map((s) => `<h2>${s}</h2><div class="row ${s}">${order.flatMap((id) => items.filter((i) => i.screen === s && i.id === id)).map(cell).join('')}</div>`).join('\n')}`
fs.writeFileSync(path.join(out, 'index.html'), html)
console.log(`wrote index.html for ${items.length} videos`)
