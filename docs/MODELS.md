# Modelos

No cenário regional da aba Tempo, a Responses API usa `gpt-6-luna` com esforço baixo e ferramenta obrigatória `gpt-image-2.6-flare`, qualidade baixa. O acervo reutiliza a imagem da condição corrente.

Na aba Tempo, o WeatherNext 3 do Google DeepMind fornece temperatura média horária e percentis por meio do Open-Meteo. A Forecast API fornece a previsão complementar e a alternativa de temperatura. A ação **Interpretar previsão** usa `gpt-6.2-sol` na Responses API, com esforço baixo, `store: false`, sem ferramentas e sem alterar o seletor de modelos do chat.

Síntese pessoal (2026-11-13): `gpt-6-luna`, reasoning `low`, Responses API, `store:false`, sem ferramentas, JSON Schema estrito; saída de até 4.000 caracteres, limite de 6.000 tokens incluindo reasoning, timeout 60 s. Geração somente quando as fontes mudam ou por regeneração manual. Recuperação pessoal reutiliza `text-embedding-3-small`; dados originais são preservados. Não altera o modelo escolhido para responder no chat.

**Última atualização:** 2026-11-18
**Fontes:** `lib/models/modelConfig.ts`, `lib/models/chatModelCatalog.ts`, `lib/server/chatModelCatalog.ts`, `lib/server/chatRequest.ts`, `lib/pulse/runner.ts`, `lib/discover/curator.ts`, `lib/server/soundcase/cover.ts` e `app/api/transcribe/route.ts`.

## Modelos configuráveis do chat

O editor permite trocar o ID e o rótulo de uma linha, excluir inclusive os modelos de fábrica e ordenar os cards por arraste ou pelas setas. O chat usa a subsequência visível dessa ordem. Ao trocar o ID selecionado na aba, o próximo envio usa o novo perfil. O ID nas respostas anteriores permanece associado ao modelo original.

“Sugerir rótulos” envia apenas metadados do catálogo visível ao Luna em esforço baixo. O servidor valida os termos propostos contra capacidades e preços conhecidos. A pessoa pode editar ou desmarcar termos antes de aplicar a seleção inteira em uma única revisão.

Em Configurações → Modelos, adicione um nome e um ID de texto da OpenAI, da Anthropic ou do Google (`gemini-*`). O app identifica o provedor pelo ID e consulta a conta configurada no servidor. A lista inclui os modelos iniciais e as edições salvas em `data/chat-model-catalog.json`. Renomear muda o seletor. Ocultar tira a opção do seletor, preserva a linha e permite mostrá-la novamente. Se o modelo selecionado for ocultado, o chat seleciona Luna quando ele estiver visível, ou o primeiro modelo visível. As respostas anteriores conservam os IDs que as geraram.

- GPT‑6.2 Sol (`gpt-6.2-sol`) pode ser adicionado pelo formulário. O perfil do chat oferece `low`, `medium`, `high`, `xhigh` e `max`. [OpenAI Docs](https://developers.openai.com/api/docs/models/gpt-6.2-sol)
- Para novos Claude, o catálogo lê os níveis e os limites da Models API da Anthropic. Claude Sonnet 5.5 e Opus 5.5 oferecem os cinco esforços `low`, `medium`, `high`, `xhigh` e `max`. [Anthropic](https://platform.claude.com/docs/en/build-with-claude/effort)
- Para novos Gemini, o catálogo confirma o ID com `models.get` na conta de `GEMINI_API_KEY`. Modelos com thinking recebem `low`, `medium` e `high` (sem `xhigh`, por decisão de 2026-11-19), teto de saída fixo de 65.536 tokens e badge Gemini. Transcribe, TTS, imagem/Nano Banana, Live, robótica, computer use e customtools não são aceitos. Gemini 4 Neon e Hydrogen entram por esse cadastro, sem preço conhecido.
- IDs OpenAI sem perfil cadastrado entram como modelos de texto pela Responses API, com teto local de 4.096 tokens. Ao adicionar ou editar, informe os esforços documentados e ative **Busca na web** quando o modelo suportar `web_search`. O GPT-6.1 Terra tem busca ativa por padrão, inclusive em cadastros anteriores. A opção é independente das demais ferramentas e do modo Documento. [Metadados de modelos](https://developers.openai.com/api/reference/resources/models/methods/retrieve) · [GPT‑6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra)

## Catálogo Atual

Sonnet 5.5 (`claude-sonnet-5-5`) e Opus 5.5 (`claude-opus-5-5`) entram no chat padrão e começam em `medium`. Contexto de 1M e saída máxima de 128K. Os preços por milhão de tokens (entrada/cache read/saída) são US$ 2/0,10/10 no Sonnet e US$ 4/0,20/20 no Opus. A estimativa local cobre tokens. [Sonnet](https://platform.claude.com/docs/en/models/sonnet-5-5/overview) · [Opus](https://platform.claude.com/docs/en/models/opus-5-5/overview)

Astra e Gemini permanecem no catálogo para compatibilidade, mas deixam as novas escolhas do chat. Preferências antigas desses modelos no chat passam a Luna `medium`, sem reescrever históricos. Astra permanece no Studio e no Pulse. Claude suporta imagens de entrada, web search/fetch e as ferramentas de memória do Gaúcho; não oferece geração de imagens, code interpreter ou modo Pro. Documento com Claude usa Luna `medium`; Deepsearch e Quiz mantêm seus presets.

### Chat e Reasoning

| ID | Nome | Família | Reasoning | Contexto | Max output | Badge |
|---|---|---|---|---|---|---|
| `gpt-6-astra` | GPT-6 Astra | `gpt-6` | `medium` fixo | 1.05M | 128K | Mais potente |
| `gpt-6.1-sol` | GPT-6.1 Sol | `gpt-6` | Sim (`low` a `max`, sem `none`) | 1.05M | 128K | Equilibrado |
| `gpt-6-luna` | GPT-6 Luna | `gpt-6` | Sim (`standard`, até `max`) | 1.05M | 128K | Default |
| `gpt-5.6-sol` | GPT-5.6 Sol | `gpt-5` | Sim (`standard` e `pro`, até `max`) | 1.05M | 128K | Pro |
| `chat-latest` | GPT-5.5 Instant | `gpt-5` | Sim | 400K | 128K | Instant |
| `gpt-5.5` | GPT-5.5 | `gpt-5` | Sim | 1.05M | 128K | Frontier |
| `gpt-5.4` | GPT-5.4 | `gpt-5` | Sim | 1.05M | 128K | Frontier |
| `gpt-5.2` | GPT-5.2 | `gpt-5` | Sim | 400K | 128K | Reasoning |
| `deepseek-flash` | DeepSeek V4.1 Flash | `deepseek` | Sim (`low` fixo no código) | 1M | 384K | DeepSeek |
| `gemini-3.8-flash` | Gemini 3.8 Flash | `gemini` | Sim (`low` a `high`) | 1.048M | 65.536 | Gemini |

### Imagem

| ID | Nome | Família | Uso |
|---|---|---|---|
| `gpt-image-2.6-sunburst` | GPT Image 2.6 Sunburst | `gpt-image` | Tool de geração de imagem nos pedidos do chat |
| `gpt-image-2.6-flare` | GPT Image 2.6 Flare | `gpt-image` | Capas automáticas do Pulse, Descobrir e SoundCase |
| `gpt-image-2` | GPT Image 2 | `gpt-image` | Entrada de compatibilidade no catálogo; nenhum gerador ativo usa este default |
| `dall-e-3` | DALL-E 3 | `dall-e` | Modelo legado/listado no catálogo |

## Defaults

- Modelo padrão do chat: `gpt-6-luna`, reasoning `medium`, modo `standard`. A preferência persistida (`gaucho-chat:settings`, v2) migrou uma vez o `low` antigo do Luna para `medium`; um `low` escolhido depois é respeitado.
- `gpt-6-astra` usa reasoning `medium` e verbosity `medium` fixos; store e backend rejeitam overrides desses dois campos.
- `gpt-6.1-sol` e `gpt-6-luna` iniciam com reasoning `medium`, modo `standard`. O 6.1 Sol recusa `none` na API (400); um `none` salvo volta para `medium`.
- Sol e Luna oferecem effort `max`; o modo `pro` só existe no `gpt-5.6-sol` e não é enviado aos modelos GPT-6.
- `gpt-5.6-sol` voltou em 2026-10-13 como modelo próprio (chat, Pulse e Studio), com modo `pro`. IDs `gpt-6-sol` e `gpt-5.6-terra` salvos resolvem para `gpt-6.1-sol`, e `gpt-5.6-luna` para `gpt-6-luna`, antes de uma nova chamada. Históricos não são reescritos.
- Preços locais estimados do 6.1 Sol: US$ 2 entrada, US$ 0,10 cache e US$ 10 saída por milhão de tokens; acima de 272 mil tokens de entrada, US$ 4/0,20/15 para o request inteiro. Luna: US$ 0,10/0,01/0,50. GPT-5.6 Sol: US$ 5/0,50/30. DeepSeek V4.1 Flash: US$ 0,30/0,006/1,20 na tarifa de pico (fora do pico a DeepSeek cobra metade). A estimativa local não cobre cache writes, tools ou tiers de processamento; usar Costs da OpenAI para conciliação financeira. [Tabela oficial](https://developers.openai.com/api/docs/pricing).
- `gpt-5.4-mini` e `grok-4.7` são identificadores legados: preferências, rotinas e novas execuções resolvem para `gpt-6-luna`, sem reescrever mensagens/runs históricos. O Grok saiu do chat, do Pulse e do Studio em 2026-10-13; jobs background xAI já persistidos só são finalizados (cancelamento ou recuperação), nunca reexecutados.
- `deepseek-v4-pro` é identificador legado e resolve para `deepseek-flash`.
- `gpt-chat-latest` e `gpt-5-chat-latest` são aceitos como aliases locais e resolvem para `chat-latest`.
- `gpt-5.2` inicia com reasoning `medium` + summary `detailed`.
- Modelos mini iniciam com reasoning `none` + summary `detailed`; como o effort começa em `none`, esse summary não é enviado ao backend até o usuário ativar reasoning.
- Tools de imagem: `gpt-image-2.6-sunburst` no chat e `gpt-image-2.6-flare` nas capas do Pulse/Descobrir/SoundCase. Qualidade padrão: `high` no chat/Pulse/SoundCase e `low` no Descobrir. No chat, `3840x2160` é o padrão; em Configurações → Tuning, o seletor oferece também `2160x3840`, `2880x2880`, Auto e os tamanhos menores. O chat respeita tamanho e qualidade explícitos, com PNG e até duas imagens parciais no streaming. Pulse e Descobrir pedem fotografia editorial nas novas capas, sem mudar os parâmetros do Flare. As chamadas exclusivas de capa forçam `tool_choice: image_generation`; o fallback Pulse usa Luna `low`, independente do esforço do texto.
- Quiz força `gpt-5.4` com reasoning `high`.
- Documento segue o modelo do chat; com DeepSeek ou Gemini selecionados cai para `gpt-6-luna` + `medium` (`lib/chat/documentConfig.ts`). Deepsearch Medium usa `gpt-6-luna` + `medium` e Deepsearch High usa `gpt-6.1-sol` + `high` (`lib/chat/deepsearchConfig.ts`). Quiz continua em `gpt-5.4` com reasoning `high`.
- O Pulse usa `gpt-6.1-sol` + `medium` por padrão em rotinas novas e oferece Astra, Luna, GPT-5.6 Sol e Gemini 4 Neon. Rotinas salvas com 6 Sol/Terra rodam no 6.1 Sol e as com Grok/mini no Luna. Astra mantém reasoning/verbosity `medium`; os demais OpenAI usam verbosity `high`.
- Descobrir (manual e automático) e Pulse (por opção na rotina) usam `gemini-4-neon` com thinking `medium` inicial via Interactions + Google Search, independentemente do catálogo do chat. Reserva única com `gpt-6.1-sol` pela Responses API. As capas permanecem na OpenAI com Flare. O comando de reescrita de arquivo segue no Sol.
- As extrações internas (rascunho de agenda em linguagem natural e criação de rotina Pulse por texto) usam `gpt-6-luna` + `low` via OpenAI; `CALENDAR_DRAFT_MODEL` e `PULSE_EXTRACT_MODEL` aceitam vazio, `gpt-6-luna` ou os legados `gpt-5.4-mini`/`grok-4.7`.
- O `fresh_web_context` do DeepSeek usa `gpt-6-luna` + `low`; o código do adaptador fixa a resposta final do DeepSeek V4.1 Flash em `low`. Desde a publicação de 2026-10-27 (build `v33VHEZLnntZ8uAp4lyOi`), produção e git usam o mesmo `low`; a divergência `max` das publicações anteriores terminou. O Flash está habilitado só para texto neste chat (imagem anexada retorna erro).
- `deepseek-flash` é permitido apenas no chat padrão streaming, não usa `code_interpreter` e depende de `DEEPSEEK_API_KEY`.
- `gemini-3.8-flash` inicia em thinking `high`, permite `low`, `medium` e `high`, e depende de `GEMINI_API_KEY`.
- Gemini usa Interactions API stateless (`store=false`) com Google Search e URL Context nativos; os modos especiais usam seus presets, independentemente do seletor do chat.
- O assistente do Studio usa `gpt-6-luna` por padrão, com reasoning `medium` em qualquer modelo (Astra, 6.1 Sol, Luna ou 5.6 Sol), no painel e no modo célula.
- Autocomplete FIM do Studio usa `codestral-latest` (Codestral 25.08, Mistral) via `/v1/fim/completions`; a key vem de `CODESTRAL_API_KEY` ou `MISTRAL_API_KEY`, com `deepseek-flash` como fallback legado via `DEEPSEEK_API_KEY`.
- TTS do Chat/Pulse usa a API xAI `/v1/tts` com Orion e MP3; `gpt-4o-mini-tts` em `lib/tts/speechText.ts` permanece como opção do SoundCase e rota legada.
- Realtime opcional do Chat/Pulse usa `grok-voice-latest` com voz Orion; `gpt-realtime-2.1-mini` permanece no SoundCase e na rota legada OpenAI.
- Ditado ao vivo usa `gpt-live-transcribe`, português, delay `low`, PCM16 mono a 24 kHz e commits explícitos por pausa. O fallback HTTP após a gravação usa `gpt-transcribe`, tanto em NDJSON quanto em JSON. Sem seletor novo; TTS preservado.
- Mensagens, Pulse e SoundCase oferecem `gpt-live-1.1` para leitura ao vivo pela API GPT-Live, com voz Marin (padrão), Bossa ou Tempo (brasileiras) e ritmo natural, calmo ou ágil pedido nas instruções.
- O mini-player oferece Grok TTS · Orion e Gemini TTS · Charon (`gemini-3.8-flash-tts`, Interactions API, `GEMINI_API_KEY`). O Gemini usa o perfil Fronteira Técnica do Pampa com cadência e expressividade configuráveis. Desde 28/11/2026 há duas vozes em Configurações → Voz: Charon da fronteira (padrão; remix do Charon guardado no projeto Google da `GEMINI_API_KEY`, ID em `GEMINI_TTS_VOICES`, com o sotaque na própria voz e direção curta) e Charon normal (voz pronta com a direção longa de antes). Dois jeitos de ler: Causo de roda de mate (padrão do TTS, do Live e do SoundCase desde 16/12/2026; ajustes salvos antes disso migram uma vez para ele pela chave `gaucho:gemini-tts:v2`) e Fronteira Técnica (selecionável). A voz guardada vence um ano depois do último uso e não existe em outro projeto: trocar a chave de projeto exige recriar a voz por `POST /v1beta/voices` e atualizar o ID.
- **Mensagens:** as duas modalidades usam `gemini-3.8-flash-tts` e o mesmo perfil da escuta Gemini do SoundCase, inclusive o remix Charon da fronteira. Em **Partes**, o navegador toca WAVs; em **Contínuo**, o servidor reúne as partes em um só fluxo MP3. Essa escolha substitui o Gemini 4 Live, que recusou a voz remixada (`1007 Prompted voices are not supported by this model.`).
- **Gemini Live · Charon** no Pulse e no Descobrir continua com `gemini-3.8-live` via WebSocket, Charon normal e direção longa.
- SoundCase usa `gpt-6-luna` com reasoning `medium` para direção estruturada, xAI `/v1/tts` (Grok TTS, Orion inicial), `gemini-3.8-flash-tts` (Charon, perfil Fronteira Técnica) ou `gpt-4o-mini-tts` para chunks do arquivo final, e `gpt-image-2.6-flare` para capa. Texto narrado nunca é reescrito pela etapa de direção. A escuta tem escolha independente entre OpenAI Realtime (`gpt-realtime-2.1-mini`), Grok Realtime e Gemini TTS.
- O arquivo SoundCase usa MP3 por padrão, com FLAC/WAV por override; o Realtime é transitório e não substitui a versão durável para download.
- SoundCase também oferece `grok-voice-latest` experimental: texto → áudio, sem microfone, com vozes xAI e velocidade entre 0.7x e 1.5x. Preferências da leitura ao vivo são independentes da geração de arquivo; engine OpenAI permanece default para Realtime.

Referência do provider de voz: [Realtime](https://docs.x.ai/developers/model-capabilities/audio/speech-to-speech). Voz: US$ 0.08 por minuto de áudio enviado/recebido e US$ 0.004 por mensagem de texto de entrada. A chave xAI (`XAI_API_KEY` ou `GROK_API_KEY`) segue em uso só para TTS e Realtime.

### Revisão de imagem — 2026-11-11

Anders escolheu Flare para as capas automáticas e Sunburst para pedidos de imagem no chat. Ambos os IDs 2.6 foram confirmados pela Models API. A documentação 2.6 aceita complexidade low/medium/high; não adicionamos `complexity` ao contrato da tool nem mudamos endpoint. Referências: [Flare](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare), [Sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst), [complexidade](https://developers.openai.com/api/docs/guides/image-generation#gpt-image-26). Não há estimativa nova de preço por imagem no app.

### Histórico: revisão de mídia OpenAI — 2026-11-02

Em 02/11/2026 foi publicado GPT Image 2.5 Sunburst, build `gz-rfWQLxKyrhbFFQ7nHU`; esse default de imagem foi substituído pela revisão 2.6 acima. Ver [guia de imagem](https://developers.openai.com/api/docs/guides/image-generation).

`gpt-transcribe` é o sucessor recomendado para arquivo e mantém streaming de texto. `gpt-4o-transcribe` está descontinuado, com desligamento previsto em 26/02/2027. O ditado incremental continua em `gpt-live-transcribe`, modelo atual para baixa latência. Ver [transcrição de arquivo](https://developers.openai.com/api/docs/guides/speech-to-text) e [ditado ao vivo](https://developers.openai.com/api/docs/models/gpt-live-transcribe).

O `gpt-4o-mini-tts` está descontinuado, com desligamento em 06/01/2027. A migração recomendada é para `gpt-realtime-2.1-mini` via Realtime; esse slug **não é aceito em `/v1/audio/speech`**. Preservamos a geração atual de arquivos até uma migração específica, mantendo a escuta Realtime já atualizada. Ver [guia TTS](https://developers.openai.com/api/docs/guides/text-to-speech). A revisão e os testes locais não comprovam disponibilidade dos modelos na conta nem qualidade perceptual de áudio/imagem.

## Regras de Runtime

`app/api/chat/route.ts`:

- aceita apenas modelos com capacidade `chat` ou `reasoning`;
- limita `maxOutputTokens` ao `maxOutput` do modelo;
- só envia `temperature` e `top_p` quando `modelSupportsTemperature()` permite;
- só envia `verbosity` quando `modelSupportsVerbosity()` permite;
- só adiciona `code_interpreter` quando o usuário habilita e o modelo suporta.
- faz enforcement rígido apenas para `responseMode="quiz"`; presets `document` e `deepsearch_*` são montados no app por `hooks/useChat.ts`.
- força reasoning e verbosity `medium` para `gpt-6-astra`, mesmo se o cliente enviar outros valores;
- roteia modelos do provedor Google (`gemini-3.8-flash` e os `gemini-*` cadastrados) para o adapter Interactions API, que envia o ID escolhido, apenas em chat padrão streaming.

`lib/chat/reasoningConfig.ts`:

- não envia reasoning quando o modelo não tem capacidade `reasoning`;
- não envia reasoning quando o effort é `none`;
- repassa `minimal`, `low`, `medium`, `high` e `xhigh` como `reasoning.effort` quando o modelo selecionado suporta o nível;
- repassa também `max` nos modelos compatíveis, embora o Astra permaneça travado em `medium` neste app;
- não envia `reasoning.mode="pro"` a GPT-6 Sol/Luna; `standard` é omitido por ser o default da API;
- repassa `auto`, `concise` e `detailed` como `reasoning.summary`;
- converte a preferência local `summary=off` em omissão do campo, evitando valor inválido na Responses API.

Observação de UI: reasoning pode ser aplicado sem summary textual no stream. Quando
`response.completed` traz `reasoning_tokens`, o balão mantém um estado visível de
"raciocínio aplicado" mesmo se não houver eventos `reasoning_summary_*`.

Tools padrão por modo:

- `image_generation` apenas em `responseMode="default"`
- `remember_memory` e `search_memory` apenas em `responseMode="default"`
- `web_search_preview` em modos não-quiz
- `code_interpreter` opcional

## Helpers Exportados

`lib/models/modelConfig.ts` exporta:

- `isReasoningModel`
- `getReasoningLabel`
- `modelSupportsTemperature`
- `modelSupportsVerbosity`
- `modelSupportsCodeInterpreter`
- `calculateCost`
- `estimateCost`
- `fitsInContextWindow`
- `getModelsByCapability`
- `getModelsByFamily`
- `getChatModels`
- `formatCost`
- `formatTokenCount`

## Checklist Para Alterar Modelos

1. Atualizar `MODELS` em `lib/models/modelConfig.ts`.
2. Atualizar `types/index.ts` se entrar uma nova família.
3. Revisar defaults em `stores/settingsStore.ts` e `app/api/chat/route.ts`.
4. Atualizar este documento.
5. Rodar `npm test`, `npx tsc --noEmit` e `npm run build`.
