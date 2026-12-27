import test from 'node:test'
import assert from 'node:assert/strict'
import { autorizou, digitosFalados, numeroInventado, paraFalar, prometeu } from '../agente.mjs'

test('só "pode enviar" sem ressalva autoriza', () => {
  for (const x of ['Pode enviar.', 'Sim, pode enviar', 'Confirmo', 'pode mandar']) assert.equal(autorizou(x), true, x)
  for (const x of ['Não', 'Não pode enviar', 'Pode enviar, mas troca o horário', 'Espera, tá errado']) assert.equal(autorizou(x), false, x)
  for (const x of ['', 'Sim.', 'assim', 'Obrigado.']) assert.equal(autorizou(x), null, x)
})
test('número longo precisa ter sido falado', () => {
  assert.equal(digitosFalados('onze, nove oito meia'), '11986')
  assert.equal(digitosFalados('Onze, noventa e oito, setenta, vinte e um'), '11987021')
  assert.equal(numeroInventado('11987654321', 'meu número é 11 98765-4321'), false)
  assert.equal(numeroInventado('11987654321', 'não sei meu número'), true)
  assert.equal(numeroInventado('05/03/1950', 'cinco de março de 1950'), false)
})
test('documento é lido dígito por dígito, data não', () => {
  assert.equal(paraFalar('123456789'), '1 2 3, 4 5 6, 7 8 9')
  assert.equal(paraFalar('05/03/1950'), '05/03/1950')
})
test('não promete antes da hora', () => {
  assert.equal(prometeu('Horário marcado. Qual o seu nome?'), true)
  assert.equal(prometeu('Anotei o dia doze. Qual o seu nome?'), false)
  assert.equal(prometeu('Ainda não foi marcada. Qual o seu nome?'), false)
})
