import http from 'node:http'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { criarPosto, criarLuz, abrirPorta } from './sites.mjs'
import { Agente } from './agente.mjs'
import { Voz, transcrever } from './voz.mjs'

const ARQUIVOS = {
  '/cabine.js': 'cabine.js',
  '/orelhao-longe.webp': 'orelhao-longe.webp',
  '/orelhao-perto.webp': 'orelhao-perto.webp',
  '/fonte/titulo.woff2': 'node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2',
  '/fonte/texto.woff2': 'node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2'
}
const TIPOS = { js: 'text/javascript', woff2: 'font/woff2', webp: 'image/webp' }
const PORTA = Number(process.env.PORT ?? 4100)
const posto = criarPosto(), luz = criarLuz()
const sites = [
  { nome: 'posto de saúde', sobre: 'marcar consulta e serviços de saúde', url: await abrirPorta(posto.srv, PORTA + 1) },
  { nome: 'companhia de luz', sobre: 'conta de luz', url: await abrirPorta(luz.srv, PORTA + 2) }
]
const pasta = await mkdtemp(join(tmpdir(), 'orelhao-fala-'))
const voz = new Voz(); await voz.pronto

const telas = new Set(); let ultima = {}, esperando = null, ocupado = false, contador = 0
const evento = e => { if (e.tipo === 'tela' || e.tipo === 'estado') ultima[e.tipo] = e; for (const r of telas) r.write(`data: ${JSON.stringify(e)}\n\n`) }
let ultimaFala = ''
const falar = async texto => { ultimaFala = texto; const f = `${++contador}.wav`; await voz.falar(texto, join(pasta, f)); evento({ tipo: 'fala', texto, audio: `/fala/${f}` }) }
const ouvir = () => new Promise(ok => { esperando = ok; evento({ tipo: 'estado', estado: 'ouvindo' }) })
const agente = new Agente({ sites, falar, ouvir, evento })
await agente.iniciar()

function chegou (texto) {
  evento({ tipo: 'pessoa', texto })
  if (esperando) { const f = esperando; esperando = null; evento({ tipo: 'estado', estado: 'pensando' }); f(texto); return }
  if (ocupado) return
  ocupado = true
  agente.atender(texto).then(r => { if (r.erro) console.error('tarefa:', r.erro) }).catch(e => console.error(e)).finally(() => { ocupado = false; evento({ tipo: 'estado', estado: 'livre' }) })
}

async function ler (req, limite) { const p = []; let n = 0; for await (const b of req) { n += b.length; if (n > limite) throw Error('grande demais'); p.push(b) } return Buffer.concat(p) }

const srv = http.createServer(async (req, res) => {
  const fim = (s, t = '', tipo = 'text/plain; charset=utf-8') => { res.writeHead(s, { 'content-type': tipo, 'cache-control': 'no-store' }); res.end(t) }
  try {
    // Só a própria tela fala com o servidor: barra outros sites e troca de DNS.
    if (![`127.0.0.1:${PORTA}`, `localhost:${PORTA}`].includes(req.headers.host)) return fim(403)
    if (req.method === 'POST') {
      if (req.headers.origin !== `http://${req.headers.host}`) return fim(403)
      if (ocupado && !esperando) return fim(409, 'ainda estou trabalhando')
      const dados = await ler(req, 10e6)
      const texto = req.url === '/ouvir' ? await transcrever(dados, esperando ? ultimaFala : '') : req.url === '/escrever' ? dados.toString().slice(0, 500).trim() : null
      if (texto === null) return fim(404)
      if (texto) chegou(texto)
      return fim(200, texto)
    }
    if (req.url === '/') return fim(200, await readFile(join(import.meta.dirname, 'tela.html')), 'text/html; charset=utf-8')
    if (req.url === '/eventos') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
      telas.add(res); req.on('close', () => telas.delete(res))
      for (const e of Object.values(ultima)) res.write(`data: ${JSON.stringify(e)}\n\n`)
      return
    }
    const arq = ARQUIVOS[req.url] ?? (/^\/lib\/three\/(build|examples\/jsm)\/[\w/.-]+\.js$/.test(req.url) && !req.url.includes('..') ? 'node_modules' + req.url.slice(4) : null)
    if (arq) return fim(200, await readFile(join(import.meta.dirname, arq)), TIPOS[arq.split('.').at(-1)])
    const f = req.url.match(/^\/fala\/(\d+\.wav)$/)
    if (f) return fim(200, await readFile(join(pasta, f[1])), 'audio/wav')
    fim(404)
  } catch (e) { console.error(e.message); if (!res.headersSent) fim(500, 'erro') }
})
srv.listen(PORTA, '127.0.0.1', () => console.log(`Orelhão em http://localhost:${PORTA}`))
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { voz.fechar(); await agente.fechar().catch(() => {}); await rm(pasta, { recursive: true, force: true }); process.exit() })
