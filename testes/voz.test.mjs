// Ponta a ponta só por áudio: outra voz sintética faz a pessoa e fala com o servidor.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Voz } from '../voz.mjs'
import { criarPessoa } from './pessoa.mjs'

describe('por áudio', { concurrency: true }, () => { for (const [i, nome] of ['jeff', 'cadu'].entries()) test(`marca a consulta só por voz (${nome})`, { timeout: 180_000 }, async t => {
  const PORT = 4210 + i * 10, base = `http://127.0.0.1:${PORT}`
  const srv = spawn(process.execPath, [join(import.meta.dirname, '../servidor.mjs')], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] })
  const pasta = await mkdtemp(join(tmpdir(), 'orelhao-teste-')), pessoa = new Voz(nome), log = []
  t.after(async () => { srv.kill(); pessoa.fechar(); await rm(pasta, { recursive: true, force: true }) })
  await Promise.all([once(srv.stdout, 'data'), pessoa.pronto])

  assert.equal((await fetch(base + '/escrever', { method: 'POST', body: 'oi', headers: { origin: 'http://malicioso.test' } })).status, 403)

  let n = 0
  const dizer = async texto => {
    const f = join(pasta, `${n++}.wav`); await pessoa.falar(texto, f)
    // Vazio é "não consegui ouvir": a pessoa repete, como na tela.
    for (let i = 0, ouvido = ''; !ouvido && i < 4; i++) {
      if (i) await pessoa.falar(texto, f)
      ouvido = await (await fetch(base + '/ouvir', { method: 'POST', body: await readFile(f), headers: { origin: base } })).text()
      log.push(`PESSOA: ${texto}\n   ouvido: ${ouvido}`)
    }
  }
  const maria = criarPessoa(() => 'Sim, pode enviar.')
  t.after(() => maria.fechar())

  const t0 = Date.now(); let fala = '', final
  const fluxo = (await fetch(base + '/eventos')).body.pipeThrough(new TextDecoderStream())
  await dizer('Quero marcar uma consulta com o clínico geral.')
  let resto = ''
  for await (const p of fluxo) {
    resto += p; const partes = resto.split('\n\n'); resto = partes.pop()
    for (const x of partes) {
      const e = JSON.parse(x.slice(6))
      if (e.tipo === 'fala') { fala = e.texto; log.push('ORELHÃO: ' + fala) }
      if (e.tipo === 'estado' && e.estado === 'ouvindo') await dizer(await maria.responder(fala))
      if (e.tipo === 'estado' && e.estado === 'livre') final = fala
      if (e.tipo === 'confirmar') log.itens = Object.fromEntries(e.itens)
    }
    if (final) break
  }
  console.log(log.join('\n') + `\n${((Date.now() - t0) / 1000).toFixed(1)}s`)
  assert.match(final, /protocolo/i)
  assert.equal(log.itens['Unidade de referência'], 'UBS Centro')
  assert.equal(log.itens['Data de nascimento'], '05/03/1950')
  assert.equal(log.itens['Cartão SUS (CNS)'].replace(/\D/g, ''), '700123456789012')
}) })
