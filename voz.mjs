// Fala e escuta locais: Piper para falar, whisper.cpp para ouvir. Nenhum áudio sai da máquina.
import { spawn, execFile } from 'node:child_process'
import { createInterface } from 'node:readline'
import { promisify } from 'node:util'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir, homedir } from 'node:os'
import { join } from 'node:path'
import { pareceSim } from './agente.mjs'
const rodar = promisify(execFile)
const aqui = import.meta.dirname
const MODELO = process.env.ORELHAO_WHISPER ?? join(homedir(), '.local/share/whisper.cpp/ggml-base.bin')

export class Voz {
  constructor (modelo = 'faber') {
    this.p = spawn(join(aqui, '.venv/bin/python'), ['-W', 'ignore', join(aqui, 'voz.py'), join(aqui, `vozes/pt_BR-${modelo}-medium.onnx`)], { stdio: ['pipe', 'pipe', 'inherit'] })
    this.fila = []
    this.pronto = new Promise((ok, erro) => { this.fila.push({ ok, erro }) })
    this.pronto.catch(() => {})
    createInterface({ input: this.p.stdout }).on('line', () => this.fila.shift()?.ok())
    const cair = () => this.fila.splice(0).forEach(f => f.erro(Error('a voz parou')))
    this.p.on('error', cair).on('exit', cair); this.p.stdin.on('error', () => {})
  }

  falar (texto, saida) {
    return new Promise((ok, erro) => { this.fila.push({ ok, erro }); this.p.stdin.write(JSON.stringify({ texto, saida }) + '\n') })
  }

  fechar () { this.p.kill() }
}

// A pergunta que acabou de ser feita guia o reconhecimento da resposta.
export async function transcrever (audio, contexto = '') {
  const pasta = await mkdtemp(join(tmpdir(), 'orelhao-'))
  try {
    const bruto = join(pasta, 'a'), wav = join(pasta, 'a.wav')
    await writeFile(bruto, audio)
    await rodar('ffmpeg', ['-loglevel', 'error', '-y', '-i', bruto, '-ar', '16000', '-ac', '1', wav], { timeout: 20_000 })
    const escutar = async dica => (await rodar('whisper-cli', ['-m', MODELO, '-l', 'pt', '-nt', '-np', '--prompt', dica, '-f', wav], { timeout: 60_000 })).stdout
      .replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
    const texto = await escutar(contexto || 'Quero marcar uma consulta. Minha conta de luz veio cara.')
    // Um "sim" só vale se também for ouvido com uma dica que sugere o contrário primeiro.
    return pareceSim(texto) && !pareceSim(await escutar('Não. Está errado. Não pode enviar. Sim. Pode enviar.')) ? '' : texto
  } finally { await rm(pasta, { recursive: true, force: true }) }
}
