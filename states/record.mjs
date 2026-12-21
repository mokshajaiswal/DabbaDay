// Films each flow in states/videos.js into states/videos/<id>.mp4, plus <id>.jpg as its poster.
// Needs the board's server running (BASE, default http://127.0.0.1:8081), Chrome and ffmpeg.
// Run: node --experimental-websocket states/record.mjs [id…]
import {spawn, execFileSync} from 'node:child_process'
import {mkdirSync, writeFileSync, readFileSync, rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname, join} from 'node:path'
import {tmpdir} from 'node:os'

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, 'videos'), BASE = process.env.BASE || 'http://127.0.0.1:8081'
const ids = process.argv.slice(2).length ? process.argv.slice(2) : [...readFileSync(join(here, 'videos.js'), 'utf8').matchAll(/^\s*\['([a-z-]+)', '/gm)].map(m => m[1])
const work = join(tmpdir(), 'dabba-record'), PORT = 9333
mkdirSync(out, {recursive:true})
const sleep = ms => new Promise(done => setTimeout(done, ms))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(work, 'profile')}`,
  '--window-size=394,852', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'], {stdio:'ignore'})
try{
  let list
  for(let i = 0; i < 50 && !list; i++){ await sleep(200); list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then(r => r.json()).catch(() => null) }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise(done => ws.onopen = done)
  let seq = 0
  const waiting = new Map(), handlers = []
  ws.onmessage = e => { const m = JSON.parse(e.data); if(m.id) waiting.get(m.id)?.(m.result); else handlers.forEach(h => h(m)) }
  const send = (method, params = {}) => new Promise(done => { const id = ++seq; waiting.set(id, done); ws.send(JSON.stringify({id, method, params})) })
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', {width:394, height:852, deviceScaleFactor:2, mobile:false})
  for(const id of ids){
    const dir = join(work, id); rmSync(dir, {recursive:true, force:true}); mkdirSync(dir, {recursive:true})
    const frames = []
    const onFrame = m => {
      if(m.method !== 'Page.screencastFrame') return
      const file = join(dir, String(frames.length).padStart(5, '0') + '.jpg')
      writeFileSync(file, Buffer.from(m.params.data, 'base64'))
      frames.push({file, t:m.params.metadata.timestamp})
      send('Page.screencastFrameAck', {sessionId:m.params.sessionId})
    }
    handlers.push(onFrame)
    await send('Page.navigate', {url:`${BASE}/states/record.html?flow=${id}`})
    await sleep(300)
    await send('Page.startScreencast', {format:'jpeg', quality:92, maxWidth:788, maxHeight:1704})
    let title = ''
    for(let i = 0; i < 240 && title !== 'done'; i++){ await sleep(500); title = (await send('Runtime.evaluate', {expression:'document.title', returnByValue:true})).result.value }
    await sleep(400)
    await send('Page.stopScreencast')
    handlers.splice(handlers.indexOf(onFrame), 1)
    const log = (await send('Runtime.evaluate', {expression:'document.body.dataset.log', returnByValue:true})).result.value
    // Each frame lasts until the next one; ffmpeg turns that into a steady 30 fps film.
    const lines = frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(1 / 60, ((frames[i + 1]?.t ?? f.t + .5) - f.t)).toFixed(4)}`)
    writeFileSync(join(dir, 'list.txt'), lines.join('\n') + `\nfile '${frames.at(-1).file}'\n`)
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'fps=30,scale=788:1704', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', join(out, id + '.mp4')])
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.3', '-i', join(out, id + '.mp4'), '-frames:v', '1', '-q:v', '3', join(out, id + '.jpg')])
    const secs = frames.length ? (frames.at(-1).t - frames[0].t).toFixed(1) : 0
    console.log(id, frames.length + ' frames', secs + 's', log ? 'MISSING: ' + log : '')
  }
  ws.close()
} finally { chrome.kill() }
