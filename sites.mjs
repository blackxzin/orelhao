// Dois sites fictícios, de propósito confusos, para treinar e testar o Orelhão.
import http from 'node:http'

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const corpo = async req => { let t = ''; for await (const p of req) { t += p; if (t.length > 1e5) throw Error('grande demais') } return t }

// ---------- 1. Posto de saúde: páginas prontas do servidor, menus fundos ----------
const casca = (titulo, miolo) => `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>${titulo}</title><style>
body{font:14px Verdana,sans-serif;margin:0;color:#333;background:#eee}header{background:#005a9c;color:#fff;padding:10px 20px}
nav{background:#dde6ee;padding:6px 20px}nav a{margin-right:14px;font-size:12px}main{background:#fff;margin:14px 20px;padding:16px 20px;min-height:380px}
a{color:#005a9c}li{margin:5px 0}label{display:block;margin:10px 0}input,select{font:inherit;padding:4px}fieldset{margin:10px 0}</style>
<header><b>Prefeitura Municipal de Vila Esperança</b><br>Secretaria Municipal de Saúde (site fictício)</header>
<nav><a href="/">Início</a><a href="/pagina/institucional">Institucional</a><a href="/servicos">Serviços ao Cidadão</a><a href="/pagina/transparencia">Transparência</a><a href="/pagina/licitacoes">Licitações</a><a href="/pagina/ouvidoria">Ouvidoria</a></nav><main><h2>${titulo}</h2>${miolo}</main></html>`
const lista = itens => `<ul>${itens.map(([u, t]) => `<li><a href="${u}">${t}</a></li>`).join('')}</ul>`
const UNIDADES = ['UBS Centro', 'UBS Jardim das Flores', 'UBS Vila Nova']
const ESPECIALIDADES = ['Clínica Médica (clínico geral)', 'Pediatria', 'Ginecologia', 'Odontologia']
const HORARIOS = ['12/01/2027 às 08:30', '12/01/2027 às 14:00', '15/01/2027 às 09:15']

export function criarPosto () {
  const registros = []
  const srv = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), q = u.searchParams
    const html = (t, m, s = 200) => { res.writeHead(s, { 'content-type': 'text/html; charset=utf-8' }); res.end(casca(t, m)) }
    if (req.method === 'POST' && u.pathname === '/agendamento/confirmar') {
      const d = Object.fromEntries(new URLSearchParams(await corpo(req)))
      if (!d.nome || !d.nascimento || (d.cartao ?? '').replace(/\D/g, '').length !== 15) return html('Erro no preenchimento', '<p>Cartão SUS deve ter 15 números, e nome e nascimento são obrigatórios. Volte e corrija.</p>', 422)
      registros.push(d)
      res.writeHead(303, { location: `/comprovante/${registros.length - 1}` }); return res.end()
    }
    if (u.pathname === '/') return html('Bem-vindo ao portal', '<p>Notícias: campanha de vacinação prorrogada. Edital 014/2026 publicado.</p>' + lista([['/pagina/noticias', 'Todas as notícias'], ['/servicos', 'Carta de serviços ao cidadão'], ['/pagina/legislacao', 'Legislação sanitária']]))
    if (u.pathname === '/servicos') return html('Carta de Serviços', lista([['/pagina/vigilancia', 'Vigilância em Saúde'], ['/atencao-basica', 'Atenção Primária à Saúde (APS)'], ['/pagina/regulacao', 'Regulação, Controle e Avaliação'], ['/pagina/farmacia', 'Assistência Farmacêutica']]))
    if (u.pathname === '/atencao-basica') return html('Atenção Primária à Saúde', lista([['/pagina/esf', 'Estratégia Saúde da Família'], ['/agendamento', 'Agendamento eletrônico de procedimentos ambulatoriais'], ['/pagina/pics', 'Práticas Integrativas']]))
    if (u.pathname === '/agendamento') return html('Agendamento eletrônico', `<form action="/agendamento/horarios"><label>Unidade de referência <select name="unidade"><option value="">Selecione</option>${UNIDADES.map(x => `<option>${x}</option>`).join('')}</select></label><label>Especialidade <select name="especialidade"><option value="">Selecione</option>${ESPECIALIDADES.map(x => `<option>${x}</option>`).join('')}</select></label><button>Prosseguir</button></form>`)
    if (u.pathname === '/agendamento/horarios') {
      if (!UNIDADES.includes(q.get('unidade')) || !ESPECIALIDADES.includes(q.get('especialidade'))) return html('Erro', '<p>Selecione a unidade e a especialidade.</p><a href="/agendamento">Voltar</a>', 422)
      const oculto = ['unidade', 'especialidade'].map(k => `<input type="hidden" name="${k}" value="${esc(q.get(k))}">`).join('')
      return html('Vagas e identificação', `<p>${esc(q.get('unidade'))}, ${esc(q.get('especialidade'))}</p><form method="post" action="/agendamento/confirmar">${oculto}<fieldset><legend>Data e horário</legend>${HORARIOS.map(h => `<label><input type="radio" name="horario" value="${h}" required> ${h}</label>`).join('')}</fieldset><label>Nome completo do usuário <input name="nome" required></label><label>Data de nascimento <input name="nascimento" placeholder="dd/mm/aaaa" required></label><label>Cartão SUS (CNS) <input name="cartao" required></label><button>Efetivar solicitação</button></form>`)
    }
    const c = u.pathname.match(/^\/comprovante\/(\d+)$/)
    if (c && registros[c[1]]) { const d = registros[c[1]]; return html('Solicitação efetivada', `<p>Protocolo ${1000 + +c[1]}. ${esc(d.unidade)}, ${esc(d.especialidade)}, ${esc(d.horario)}, em nome de ${esc(d.nome)}.</p><p>Chegue 20 minutos antes, com documento com foto e Cartão SUS.</p>`) }
    if (u.pathname.startsWith('/pagina/')) return html('Página em atualização', '<p>Conteúdo em atualização.</p>')
    html('Página não encontrada', '', 404)
  })
  return { srv, registros }
}

// ---------- 2. Companhia de luz: tudo montado por JavaScript, envio por fetch ----------
const LUZ = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Luz do Vale</title><style>
body{font:16px system-ui;margin:0;background:#fff8e1;color:#222}#topo{background:#2e7d32;color:#fff;padding:18px 24px;font-size:22px}#app{padding:24px;max-width:760px}
.bt{display:inline-block;background:#2e7d32;color:#fff;border:0;padding:12px 18px;margin:6px 6px 6px 0;font:inherit;cursor:pointer}.cartao{background:#fff;padding:14px;margin:10px 0}textarea,input{display:block;font:inherit;width:90%;padding:8px;margin:4px 0 12px}</style>
<div id="topo">Luz do Vale (empresa fictícia)</div><div id="app"></div><script>
const app=document.getElementById('app')
const telas={
 inicio:()=>'<h1>Olá! O que você precisa?</h1><div class="bt" role="button" tabindex="0" data-ir="faturas">Minhas faturas</div><div class="bt" role="button" tabindex="0" data-ir="vazio">Mudança de titularidade</div><div class="bt" role="button" tabindex="0" data-ir="vazio">Microgeração</div>',
 vazio:()=>'<h1>Atendimento somente presencial</h1><div class="bt" role="button" tabindex="0" data-ir="inicio">Voltar ao início</div>',
 faturas:()=>'<h1>Faturas</h1><div class="cartao">Novembro de 2026: R$ 142,10. Paga.</div><div class="cartao">Dezembro de 2026: R$ 689,55. Em aberto.<br><div class="bt" role="button" tabindex="0" data-ir="contestar">Solicitar análise de consumo</div></div>',
 contestar:()=>'<h1>Análise de consumo, dezembro de 2026</h1><span id="r1">O que aconteceu?</span><textarea aria-labelledby="r1" id="relato"></textarea><input id="fone" placeholder="Celular com DDD"><button class="bt" id="env">Registrar</button><p id="msg"></p>'}
function ir(t){app.innerHTML=telas[t]()}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ir]');if(b)return ir(b.dataset.ir)
 if(e.target.id!=='env')return
 msg.textContent='Enviando...'
 try{const r=await fetch('/api/analise',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({relato:relato.value,fone:fone.value})});const j=await r.json()
 if(r.ok)app.innerHTML='<h1>Pedido registrado</h1><p>Protocolo '+j.protocolo+'. Resposta em até 5 dias úteis.</p>';else msg.textContent=j.erro}catch{msg.textContent='Não foi enviado.'}})
ir('inicio')</script></html>`

export function criarLuz () {
  const registros = []
  const srv = http.createServer(async (req, res) => {
    const json = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)) }
    if (req.method === 'POST' && req.url === '/api/analise') {
      let d; try { d = JSON.parse(await corpo(req)) } catch { return json({ erro: 'Pedido inválido.' }, 400) }
      if (!d.relato || String(d.fone ?? '').replace(/\D/g, '').length !== 11) return json({ erro: 'Conte o que aconteceu e informe o celular com DDD, 11 números.' }, 422)
      registros.push(d); return json({ protocolo: 7000 + registros.length })
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(LUZ)
  })
  return { srv, registros }
}

export const abrirPorta = (srv, porta = 0) => new Promise((ok, erro) => srv.once('error', erro).listen(porta, '127.0.0.1', () => ok(`http://127.0.0.1:${srv.address().port}`)))
