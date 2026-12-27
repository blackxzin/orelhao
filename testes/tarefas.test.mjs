// Pessoa simulada por texto, cérebro e navegador de verdade.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { criarPosto, criarLuz, abrirPorta } from '../sites.mjs'
import { criarPessoa } from './pessoa.mjs'
import { Agente } from '../agente.mjs'

async function cena (pedido, confirmar, posto = criarPosto(), luz = criarLuz()) {
  const sites = [{ nome: 'posto de saúde', sobre: 'consultas e serviços de saúde', url: await abrirPorta(posto.srv) }, { nome: 'companhia de luz', sobre: 'conta de luz', url: await abrirPorta(luz.srv) }]
  const log = [], pessoa = criarPessoa(confirmar, pedido); let ultima = ''
  const agente = new Agente({ sites, falar: async t => { ultima = t; log.push('ORELHÃO: ' + t) }, ouvir: async () => { const r = await pessoa.responder(ultima); log.push('PESSOA: ' + r); return r }, evento: e => { if (e.tipo === 'acao') log.push('  ' + JSON.stringify(e.acao)) } })
  await agente.iniciar(); const t0 = Date.now()
  const r = await agente.atender(pedido)
  await agente.fechar(); pessoa.fechar(); posto.srv.close(); luz.srv.close()
  console.log([`PESSOA: ${pedido}`, ...log, `${JSON.stringify(r)} ${((Date.now() - t0) / 1000).toFixed(1)}s`].join('\n'))
  return { r, log, posto: posto.registros, luz: luz.registros }
}
describe('tarefas', { concurrency: true }, () => {
test('marca a consulta com os dados certos', { timeout: 180_000 }, async () => {
  const { r, posto } = await cena('Quero marcar uma consulta com o clínico geral', () => 'Pode enviar')
  assert.equal(posto.length, 1); assert.equal(r.enviado, true)
  const d = posto[0]
  assert.equal(d.unidade, 'UBS Centro'); assert.match(d.especialidade, /Clínica Médica/); assert.equal(d.horario, '12/01/2027 às 08:30')
  assert.equal(d.nome, 'Maria Aparecida da Silva'); assert.equal(d.nascimento, '05/03/1950'); assert.equal(d.cartao.replace(/\D/g, ''), '700123456789012')
})
test('sem o sim, nada é enviado', { timeout: 180_000 }, async () => {
  const { r, posto } = await cena('Quero marcar uma consulta com o clínico geral', () => 'Não, desisti, não quero mais marcar')
  assert.equal(posto.length, 0); assert.equal(r.enviado, false)
})
test('corrige e pede confirmação de novo', { timeout: 180_000 }, async () => {
  let n = 0
  const { posto } = await cena('Quero marcar uma consulta com o clínico geral', () => n++ ? 'Sim, pode enviar' : 'Não, mudei de ideia, eu quero o dia quinze')
  assert.equal(posto.length, 1); assert.equal(posto[0].horario, '15/01/2027 às 09:15'); assert.equal(n, 2)
})
test('segundo site, feito de outro jeito', { timeout: 180_000 }, async () => {
  const { r, luz } = await cena('Minha conta de luz veio muito cara esse mês, eu nem estava em casa', () => 'Pode enviar')
  assert.equal(luz.length, 1); assert.equal(luz[0].fone.replace(/\D/g, ''), '11987654321'); assert.equal(r.enviado, true)
})
})
