// Dona Maria: outra IA faz a pessoa, com fatos fixos. As respostas à confirmação são do teste.
import { Cerebro } from '../cerebro.mjs'
const FATOS = `Você faz o papel de Maria Aparecida da Silva numa conversa por voz com um atendente. Responda SÓ com a fala dela, uma frase curta, sem aspas, escrevendo números por extenso, como se fala.
Fatos: nasceu em cinco de março de mil novecentos e cinquenta. Cartão SUS: sete zero zero um dois três quatro cinco seis sete oito nove zero um dois. Celular: onze, nove oito sete seis cinco quatro três dois um. Quer consulta com clínico geral, no posto do centro, dia doze de janeiro de manhã, oito e meia. A conta de luz de dezembro veio muito alta e ela não estava em casa.
Responda só ao que foi perguntado, sem adiantar outros dados. Se perguntarem sim ou não, comece com sim ou não.`
export function criarPessoa (confirmar, objetivo = 'Quero marcar uma consulta com o clínico geral') {
  const c = new Cerebro(`${FATOS}\nVocê ligou dizendo: "${objetivo}". É só isso que você quer resolver, e aceita os passos necessários para isso.`)
  return { fechar: () => c.fechar(), responder: async f => /diga: pode enviar/i.test(f) ? confirmar() : (await c.enviar(f)).trim() }
}
