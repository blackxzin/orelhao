// Conversa com o Claude pela CLI já logada nesta máquina. Um processo por tarefa.
// shortcut: uso pessoal e local; para publicar, trocar por @anthropic-ai/sdk com chave própria.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { tmpdir } from 'node:os'

export class Cerebro {
  constructor (sistema, modelo = process.env.ORELHAO_MODELO ?? 'haiku') {
    this.p = spawn('claude', ['-p', '--model', modelo, '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence',
      '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--system-prompt', sistema], { cwd: tmpdir(), stdio: ['pipe', 'pipe', 'ignore'] })
    this.p.stdin.on('error', () => {})
    const cair = () => { this.morto = true; this.falhar?.(Error('o cérebro parou')) }
    this.p.on('error', cair).on('exit', cair)
    createInterface({ input: this.p.stdout }).on('line', l => {
      let m; try { m = JSON.parse(l) } catch { return }
      if (m.type === 'result') m.is_error ? this.falhar?.(Error(String(m.result))) : this.resolver?.(m.result)
    })
  }

  async enviar (texto) {
    if (this.morto) throw Error('o cérebro parou')
    let relogio
    try {
      return await new Promise((ok, erro) => {
        this.resolver = ok; this.falhar = erro
        relogio = setTimeout(() => erro(Error('o cérebro demorou demais')), 60_000)
        this.p.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: texto }] } }) + '\n')
      })
    } finally { clearTimeout(relogio) }
  }

  async pensar (texto) {
    for (let i = 0; i < 3; i++) {
      const r = await this.enviar(texto)
      try {
        const j = JSON.parse(r.slice(r.indexOf('{'), r.lastIndexOf('}') + 1))
        if (Array.isArray(j.acoes) && j.acoes.length) return j.acoes
      } catch {}
      texto = 'Responda somente com o JSON {"acoes":[...]}, sem mais nada.'
    }
    throw Error('resposta fora do formato')
  }

  fechar () { this.p.kill() }
}
