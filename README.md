# Orelhão

A internet por voz, para quem não lê bem ou não enxerga. A pessoa fala, a IA usa o site e lê tudo de volta antes de enviar.

> **Projeto experimental, ainda em possível desenvolvimento.** É um protótipo para testar a ideia, não um produto. Hoje ele resolve tarefas em dois sites fictícios que vêm junto, foi testado só com vozes sintéticas e pode mudar ou parar a qualquer momento. Não use com dados reais.

![Tela inicial, com um orelhão laranja em 3D](docs/inicio.webp)

![Conversa ao lado do site, com a ficha de confirmação](docs/conversa.webp)

## Instalar

Feito e testado só em Linux. Precisa de Node 22 ou mais novo, `uv`, `ffmpeg`, `whisper-cli` (whisper.cpp) e o Claude Code logado (`claude`).

```bash
npm install
uv venv -p 3.12 .venv
uv pip install -p .venv piper-tts
mkdir -p vozes
.venv/bin/python -m piper.download_voices pt_BR-faber-medium pt_BR-jeff-medium pt_BR-cadu-medium --data-dir vozes
```

As vozes `jeff` e `cadu` só servem para os testes. O modelo de escuta é o `ggml-base.bin` do whisper.cpp, em `~/.local/share/whisper.cpp/`. Para usar outro, defina `ORELHAO_WHISPER=caminho`.

## Rodar

```bash
npm start
```

Abra http://localhost:4100, toque no telefone e fale: "quero marcar uma consulta com o clínico geral". Tocar no telefone durante a fala pula a fala. Também dá para escrever.

## Como funciona

- `sites.mjs`: posto de saúde e companhia de luz fictícios (portas 4101 e 4102).
- `agente.mjs`: lê a página como lista numerada, pede ações à IA e executa no navegador.
- `cerebro.mjs`: conversa com o Claude pela CLI. O texto falado e o texto das páginas vão para o Claude; o áudio não sai da máquina.
- `voz.mjs`, `voz.py`: fala (Piper) e escuta (whisper.cpp), locais.
- `servidor.mjs`, `tela.html`: a tela. `cabine.js`: o orelhão em 3D (three.js), que reage ao volume da voz.

## Travas, feitas em código e não só no pedido à IA

- Nenhum envio (POST, PUT, DELETE) sai do navegador sem a pessoa dizer "pode enviar". Só "sim" não basta, porque a escuta já confundiu "não" com "sim". O que é lido em voz alta vem dos campos da página.
- Número longo que a pessoa não falou é recusado.
- Campo de senha ou cartão de pagamento nunca é preenchido.
- A IA não consegue dizer que enviou se o site não aceitou.
- Só abre os sites da lista.

## Limites conhecidos

- Cada tarefa usa a conta do Claude de quem está rodando. Para publicar como serviço, seria preciso trocar a CLI pela API.
- Sites que alteram dados por GET escapam da trava de envio.
- No gov.br de verdade, só leitura, ele navegou mas não achou a resposta.
- Nomes e datas falados ainda são mal entendidos pelo modelo pequeno de escuta; ele contorna com perguntas de sim ou não.

## Testes

```bash
npm test
```

Usam o Claude de verdade e levam cerca de um minuto.

## Possíveis próximos passos

- Escuta melhor para nomes e datas.
- Funcionar em sites reais.
- Testar com pessoas que não leem bem ou não enxergam.
