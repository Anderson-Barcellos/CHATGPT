# API

## Tempo

- `GET /api/weather/observation?lat=...&lon=...` devolve `{observation}` com estação, temperatura em °C, distância em km, instante Unix em segundos e todos os sensores homologados válidos já presentes no boletim da Defesa Civil RS (mín/máx e tendência de temperatura, sensação térmica, umidade + tendência, pressão + tendência, vento médio/rajadas/direção, radiação solar, chuva acumulada em 8 janelas e monitoramento fluvial `river` com cota, tendência e alarme de inundação, incluindo estação fluviométrica complementar até 25 km). `null` indica ausência de medição elegível e 502 indica falha da rede de estações.
- Na previsão, `hours[].precipitationMm` corresponde ao intervalo de uma hora encerrado em `time`, e `days[].precipitationMm` ao total previsto do dia local. `rain` mantém o significado de probabilidade. Volume e chance podem ser nulos independentemente. `current`, `hours` e `days` agora trazem também sensação térmica, umidade, ponto de orvalho, pressão, direção/rajadas de vento, nebulosidade, visibilidade, UV, nascer/pôr do sol e `airQuality` (US AQI, PM2.5, PM10) via consulta paralela best-effort.
- `GET /api/weather/scenes?lat=...&lon=...` lê a região, seu índice de imagens e versões (`mtimeMs`). `POST /api/weather/scenes` recebe `lat, lon`, `id` da previsão e opcionalmente `force: true` para regenerar a paisagem atual em `gpt-image-2.6-flare` (`quality: "high"`, `size: "1536x1024"`, crop WebP `1440×640`), devolvendo `{key, version}`. `GET /api/weather/scenes/[key]` entrega WebP autenticado com cache privado.
- `GET /api/conversations?summary=1` devolve listagem leve para o rail/boas-vindas com `messages: []`, `preview` (até 120 chars) e `messageCount`, reduzindo o payload em >90–99% mantendo o formato completo quando `summary` é omitido.

As rotas usam a sessão do chat e o prefixo configurado por `apiUrl()`. Datas são instantes Unix em segundos, com fuso IANA da localidade. Temperaturas usam °C, vento km/h e probabilidade de precipitação %. Um valor indisponível é `null`.

- `GET /api/weather/locality?lat=...&lon=...` resolve o nome do município da posição do GPS em paralelo à previsão. Devolve `{label}` com cidade e região ou `null` quando não há localidade identificada. A busca manual fornece seu próprio rótulo.

- `GET /api/weather/locations?q=...` busca de dois a cem caracteres e devolve `{places:[{label,lat,lon}]}`.
- `GET /api/weather/forecast?lat=...&lon=...` devolve `{id,timezone,current,hours,days,temperatureSource}`. A série horária começa na hora atual local. Quando o ensemble fica indisponível, a previsão de temperatura usa Open-Meteo e omite a faixa. HTTP 502 sinaliza que a previsão principal está indisponível.
- `POST /api/weather/interpret` recebe `{id}` e devolve `{text}`. O servidor interpreta o quadro consultado, guardado por até uma hora em memória. Referência expirada devolve 409. A rota aplica o limitador da aplicação.

## Anthropic no chat — 2026-10-15

`POST /api/chat` aceita os Claude iniciais e os IDs Anthropic cadastrados, em `responseMode="default"` com streaming. O adaptador usa a Messages API e traduz texto, atividade, citações e uso agregado para o SSE interno. Os Claude 5.5 iniciais aceitam `low|medium|high|xhigh|max` e começam em `medium`. Para novos IDs, o adaptador aplica os esforços retornados pela Models API.

Busca e leitura web usam ferramentas Anthropic. `remember_memory` e `search_memory` usam o executor e a persistência existentes do Gaúcho, limitados a duas rodadas. O cancelamento encerra a chamada upstream; falhas parciais não produzem conclusão falsa. Credencial ausente resulta em indisponibilidade explícita. Studio/Pulse e contratos OpenAI permanecem independentes.

**Última atualização:** 2026-10-15
**Base URL pública:** `https://sonaris.us/chat`
**Base path interno:** `NEXT_PUBLIC_BASE_PATH=/chat`

Todas as rotas abaixo são implementadas como Route Handlers do Next em `app/api/*`. Produção exige `AUTH_ENABLED=true`, usuário, senha e segredo JWT configurados; `proxy.ts` protege rotas privadas com cookie JWT `auth-token`. Configuração inválida impede boot e nunca abre acesso; rotas auth retornam 503 se chamadas nesse estado. Fora de produção, desativação exige `AUTH_ENABLED=false` explícito.

## Chat

### `/api/chat/model-catalog`

Catálogo autenticado de opções do seletor. `GET` responde `{ revision, rows: [{ model, visible }] }`. `POST` recebe `{ revision, id, name, openAIEfforts?, webSearchEnabled? }`, verifica o ID na conta do provedor (OpenAI, Anthropic ou Google para `gemini-*`) e devolve o catálogo atualizado com HTTP 201. `PATCH` recebe `{ revision, id, name, visible, openAIEfforts?, webSearchEnabled? }` e devolve o catálogo atualizado com HTTP 200. Os campos opcionais registram esforços documentados e suporte a busca web para IDs OpenAI sem perfil completo. `webSearchEnabled` preenche `model.supportsWebSearch`. Sem preferência explícita, o cadastro do `gpt-6.1-terra` tem busca habilitada. A capacidade adiciona `web_search` ao request de Responses nos modos que permitem ferramentas. A lista exige ao menos um modelo visível. Uma revisão obsoleta recebe HTTP 409.

Para substituir um ID em sua posição, o PATCH também aceita `newId` e `badge` (até 32 caracteres, string vazia limpa). DELETE recebe `{revision,id}`. PATCH com `action: "reorder"` recebe `ids` com todos os IDs em ordem, incluindo ocultos. PATCH com `action: "badges"` recebe `badges: [{id,badge}]` para os modelos visíveis selecionados. Toda mutação exige a revisão lida. POST com `action: "suggest"` e `revision` responde `{revision,suggestions:[{id,badge}]}` sem alterar a lista. O servidor grava a lista ordenada completa no formato v2 na primeira mutação, depois de incorporar os overrides do formato anterior.

### `POST /api/chat`

Proxy server-side para chat com streaming. Modelos OpenAI usam a `Responses API`; `deepseek-flash` usa o adapter DeepSeek e os modelos Google (`gemini-3.8-flash` e IDs `gemini-*` cadastrados) usam a Interactions API com o ID escolhido, ambos apenas no chat padrão streaming.

Os identificadores legados `grok-4.7` e `gpt-5.4-mini` resolvem para `gpt-6-luna` (OpenAI); `gpt-6-sol` e `gpt-5.6-terra` para `gpt-6.1-sol`; `deepseek-v4-pro` para `deepseek-flash`. `gpt-5.6-sol` é modelo próprio, com modo `pro`.

**Arquivo:** `app/api/chat/route.ts`

```json
{
  "input": [
    { "role": "user", "content": "Explique neurite vestibular em tópicos." }
  ],
  "model": "gpt-6-luna",
  "instructions": "You are a helpful assistant.",
  "maxOutputTokens": 4096,
  "verbosity": "medium",
  "codeInterpreterEnabled": false,
  "responseMode": "default",
  "stream": true,
  "imageQuality": "high",
  "imageSize": "auto",
  "reasoning": {
    "effort": "medium",
    "summary": "concise"
  }
}
```

| Campo | Tipo | Padrão | Observação |
|---|---|---|---|
| `input` | array | obrigatório | Payload compatível com Responses API |
| `model` | string | `gpt-6-luna` | Modelo inicial com capacidade de chat ou ID cadastrado. Os aliases legados seguem as regras acima. |
| `instructions` | string | nenhum | Instruções de sistema |
| `maxOutputTokens` | number | máximo do modelo | Sempre limitado ao `maxOutput` do modelo |
| `temperature` | number | nenhum | Só enviado se o modelo suportar temperatura |
| `topP` | number | nenhum | Só enviado se o modelo suportar temperatura |
| `verbosity` | string | nenhum | Só enviado se o modelo suportar verbosity |
| `codeInterpreterEnabled` | boolean | `false` | Adiciona `code_interpreter` quando o modelo suporta |
| `responseMode` | `default`, `document`, `deepsearch_medium`, `deepsearch_high`, `quiz` | `default` | `quiz` usa fluxo forçado sem streaming; `document` e `deepsearch_*` são presets orquestrados pelo app, enquanto a rota só faz enforcement rígido para `quiz` |
| `stream` | boolean | `true` | Ignorado em `quiz`, que é sempre não-streaming |
| `reasoning` | object | nenhum | Só usado por modelos de reasoning |
| `imageQuality` | `low`, `medium`, `high`, `auto` | `high` | Repassado para `image_generation` |
| `imageSize` | `1024x1024`, `1024x1536`, `1536x1024`, `auto` | `auto` | Repassado para `image_generation` |

### Ferramentas injetadas

Ferramentas injetadas pelo backend:

- `image_generation` com `gpt-image-2.6-sunburst`, `partial_images: 2` no streaming, `output_format: png`, apenas em `responseMode="default"`. Sem `imageSize`, usa `3840x2160`; valores explícitos (incluindo `"auto"`, `"2160x3840"` e `"2880x2880"`) são encaminhados à ferramenta. `imageQuality` continua com padrão `high`.
- `web_search_preview` com localização aproximada `BR` e contexto `medium`, em modos não-quiz.
- `remember_memory` e `search_memory` apenas em `responseMode="default"`, com até duas rodadas de function-call/output para salvar memórias explícitas ou recuperar contexto histórico quando o usuário pedir.
- `code_interpreter` apenas quando `codeInterpreterEnabled=true` e o modelo suporta.

Quando `model="deepseek-flash"`, a rota aceita somente `responseMode="default"` com `stream=true`, exige `DEEPSEEK_API_KEY` e usa `fresh_web_context` como tool local. Essa tool consulta a OpenAI com `web_search_preview` quando o DeepSeek pede contexto fresco, mas Documento, Deepsearch e Quiz não usam o provider DeepSeek.

Quando `model="gpt-6-astra"`, a rota força `reasoning.effort="medium"` e `verbosity="medium"`, inclusive quando o cliente tenta enviar outro valor ou omite os campos.

Quando `model="gemini-3.8-flash"`, a rota aceita somente `responseMode="default"` com `stream=true`, exige `GEMINI_API_KEY` e chama a Interactions API com `store=false`, Google Search, URL Context e `thinking_summaries="auto"`. Os níveis aceitos são `low`, `medium` e `high`; Documento, Deepsearch e Quiz permanecem nos fluxos OpenAI.

Em `responseMode="quiz"`, as tools são removidas e o backend força:

- modelo `gpt-5.4`;
- reasoning `high`;
- schema JSON estrito de quiz;
- `stream=false`.

Em `responseMode="deepsearch_medium"` e `responseMode="deepsearch_high"`:

- no shell atual, `hooks/useChat.ts` envia o mesmo fluxo de documento/canvas;
- no shell atual, `hooks/useChat.ts` envia `gpt-6-luna` + reasoning `high` em `deepsearch_medium`;
- no shell atual, `hooks/useChat.ts` envia `gpt-6.1-sol` + reasoning `high` em `deepsearch_high`.

### Streaming

Resposta streaming usa `Content-Type: text/event-stream`.

```text
data: {"type":"response.output_text.delta","delta":"..."}
data: {"type":"response.reasoning_summary_text.delta","delta":"..."}
data: {"type":"response.reasoning_summary_text.done","text":"..."}
data: [DONE]
```

O cliente tambem tolera eventos `response.reasoning_summary_part.added`,
`response.reasoning_summary_part.done` e `response.reasoning_text.done` para nao
perder summaries que cheguem apenas como evento final.
Quando a API retorna `reasoning_tokens` em `response.completed`, mas nao emite
summary textual, a UI preserva um estado visivel de reasoning aplicado sem
inventar resumo.

Desconexão do cliente é propagada para o provider upstream via `request.signal`; abortos retornam HTTP `499`.
Esse comportamento vale para o fluxo streaming normal.

### Background para respostas longas

Os modos `document`, `deepsearch_medium` e `deepsearch_high` usam rotas curtas
de background para sobreviver a troca de aba, reload ou suspensão do navegador.
No provider OpenAI, o app cria a resposta com `background: true`, persiste o `response_id` na
mensagem do assistente e sincroniza quando a aba volta ou durante polling leve.

| Método | Rota | Função |
|---|---|---|
| `POST` | `/api/chat/background` | Inicia uma Response em background e vincula `response_id` à mensagem |
| `POST` | `/api/chat/background/sync` | Recupera a Response por `response_id` e persiste resultado final |
| `POST` | `/api/chat/background/cancel` | Cancela a Response em background e sincroniza o estado terminal da mensagem |
| `POST` | `/api/chat/background/reconcile` | Reprocessa jobs pendentes salvos e mensagens antigas com `response_id` pendente |

Essas rotas exigem `conversationId`, `assistantMessageId` e, exceto na criação,
`responseId`. O fluxo não introduz fila externa: a OpenAI mantém a Response e o
servidor local sincroniza o estado em `data/conversations.json`. Para sobreviver
melhor à suspensão agressiva de navegador mobile, o app também mantém metadados
de jobs pendentes em `data/chat-background-jobs.json` e chama `/reconcile` ao
abrir, ao voltar para aba visível e ao carregar conversas com job pendente.

Novos jobs são sempre OpenAI. Jobs `xai-*` criados antes de 2026-10-13 só são finalizados: cancel marca cancelado; sync e reconcile marcam um job ainda em andamento como interrompido, sem reenviar a chamada. Jobs legados sem provider continuam sendo OpenAI.

## Descobrir IA

Na atualização manual e na automática, `job.modelUsed` identifica a última tentativa de curadoria (`gemini-4-neon` ou `gpt-6.1-sol`). A troca para Sol preserva `job.fallbackFrom: "gemini-4-neon"`. Ambos são opcionais; não se infere o autor de matérias antigas pelo último job.

Página autenticada `/discover`, sob o base path `/chat`. O feed fica em `data/discover.json`; imagens geradas ficam em `data/discover-images/<id>.png`, servidas somente por rota autenticada. Os dados do Studio e do Pulse permanecem separados.

| Rota | Contrato |
|---|---|
| `GET /api/discover` | Auth do app; retorna `{ topics, suggestedTopics, articles, job, lastDailyDate, schedule, nextScheduledAt }`, sem cache. `schedule.enabled` indica a preferência automática; `nextScheduledAt` é previsão ISO ou `null` quando pausado. Cada artigo contém título, resumo, Markdown narrativo, data, tema, fontes HTTP(S), identificador e `image` opcional (ID da capa). |
| `DELETE /api/discover` | Auth do app; recebe `{ ids: string[] }` (1–60 IDs, corpo até 16 KiB), retorna `{ deletedIds }` sem cache. Idempotente; 400 para seleção inválida, 413 para corpo grande, 409 durante curadoria ativa. Remove somente as notícias selecionadas e suas capas não compartilhadas após persistir; preferências preservadas. Uma curadoria futura pode encontrar a mesma fonte. |
| `PUT /api/discover/settings` | Auth do app; recebe `{ enabled: boolean }` e retorna `{ schedule, nextScheduledAt }`. Entrada inválida retorna 400. Persiste sob o mesmo lock do claim, sem gerar conteúdo; campos do feed são preservados. |
| `PUT /api/discover/topics` | Auth do app; recebe `{ topics: string[] }`. Até 12 assuntos de 2 a 60 caracteres; normaliza espaços e duplicatas. Retorna `{ topics }`; entrada inválida retorna 400. |
| `POST /api/discover/refresh` | Auth do app; reivindica atualização manual e retorna `{ status: "started" | "running" }`. `started` usa HTTP 202; a UI consulta `GET` para acompanhar. |
| `GET /api/discover/images/[id]` | Auth do app; serve PNG de um artigo ainda presente no feed ou 404. |
| `POST /api/discover/run-due` | Bearer `DISCOVER_RUNNER_TOKEN`; verifica diariamente uma rodada a cada dois dias civis, às 08h de São Paulo; retorna `{ status: "started" | "running" | "not_due" | "paused" }`. Execução síncrona quando devida. Sem token configurado, 503; token incorreto, 401. |

O job expõe `idle`, `running` ou `failed`; erro preserva os artigos anteriores. A curadoria exige ao menos uma fonte citada ou consultada pela busca para cada notícia publicada nos últimos 14 dias e inclui links inline no texto. Matérias sem fonte válida não entram; falha na capa mantém o card com imagem substituta.

Estados antigos sem preferência mantêm automação ativa. `lastDailyDate` é a data da última tentativa automática, inclusive se falhar; manual não altera esse marco. Pausar bloqueia novas reservas automáticas e permite concluir a já iniciada. Reativar não chama o provider; a previsão aguarda a próxima passagem das 08h quando estiver vencida. O estado exibido é preferência do aplicativo, não saúde do timer.

“Ouvir matéria” abre um mini-player por vez, com Grok TTS · Orion selecionado e os dois motores Gemini disponíveis. A geração começa ao tocar. O texto contém título e conteúdo, sem resumo duplicado/lista de fontes.

## Gaucho Studio

O seletor oferece Astra, 6.1 Sol, Luna e 5.6 Sol. Preferências antigas do mini e do Grok resolvem para Luna, e as de 6 Sol/Terra para 6.1 Sol. Todos preservam assistência somente leitura, pesquisa apenas no painel lateral e células sem tools.

### `POST /api/studio/assist`

Assistente contextual do editor em `/studio`. A rota usa a Responses API da OpenAI, com streaming SSE, `store=false`, reasoning `medium` e `web_search_preview` com contexto `medium` e localização aproximada `BR`. Status de busca e citações acompanham o stream e ficam no histórico local. O modo de assistência por célula continua com `tools: []`. Nenhum dos modos recebe autorização para editar arquivos automaticamente, executar código, consultar memórias, usar terminal/filesystem ou acionar o fluxo agente.

```json
{
  "model": "gpt-6-luna",
  "prompt": "Sugira uma forma mais segura de validar estes parâmetros.",
  "file": {
    "path": "main.py",
    "language": "python",
    "content": "def calcular(a, b):\n    return a + b"
  },
  "history": []
}
```

Os modelos aceitos ficam em `lib/studio/models.ts`. O body é limitado a 512 KiB, o prompt a 12 mil caracteres e o arquivo a 160 mil caracteres. O cliente apresenta a resposta no chat lateral para cópia manual; nenhuma resposta é aplicada automaticamente ao Monaco.

### `POST /api/studio/autocomplete`

Autocomplete FIM não streaming do Monaco, restrito a TypeScript, JavaScript e Python em desktop. A rota exige a mesma sessão do app e resolve o provider apenas no servidor, na ordem `CODESTRAL_API_KEY` (codestral.mistral.ai) → `MISTRAL_API_KEY` (api.mistral.ai) → `DEEPSEEK_API_KEY` (fallback legado). Aceita somente estes quatro campos:

```json
{
  "filePath": "src/index.ts",
  "language": "typescript",
  "prefix": "function soma(a: number, b: number) {\n  return ",
  "suffix": ";\n}"
}
```

`prefix + suffix` aceita no máximo 32 mil caracteres e `filePath`, 320. Quando o arquivo inteiro cabe, o cliente o envia; acima disso, preserva até 24 mil caracteres antes e 8 mil depois do cursor. O body HTTP é limitado a 256 KiB. Os providers Mistral usam `codestral-latest` via `POST /v1/fim/completions` (resposta em formato chat, `choices[0].message.content`; `model_length` normaliza para `length`); o fallback DeepSeek usa `deepseek-flash` via Completions clássico. Em todos: até 256 tokens, `temperature=0.1`, timeout de 8 segundos, sem retries automáticos do SDK, e sem histórico, reasoning ou tools.

```json
{
  "completion": "a + b",
  "finishReason": "stop"
}
```

Somente `finishReason="stop"` produz ghost text; respostas vazias, cercas Markdown ou finais truncados são descartados. A rota retorna `401` sem sessão, `400/413` para corpo inválido, `503` sem credencial, `504` em timeout e `429` com `Retry-After` quando o provider limita o tráfego. Falhas upstream são sanitizadas: o log do SDK fica forçado em `off`, e a rota registra apenas classe/status do erro, nunca prefixo, suffix ou completion.

### Workspace Python (`/api/studio/workspace/*`)

Modo servidor do Studio: um projeto Python contínuo em `/root/studio-projects/active/`, executado num sandbox systemd (`User=studio`, `BindPaths` → `/workspace`, `ProtectSystem=strict`, rede liberada e `OPENAI_API_KEY` herdada do env do serviço). O recurso só existe quando `STUDIO_WORKSPACE_PASSWORD` está definida; sem ela, `status` responde `enabled: false` e as demais rotas respondem `503 studio_workspace_disabled`.

Todas as rotas exigem a sessão do app **e** (exceto `status`/`unlock`) o token de step-up no header `X-Studio-Workspace-Token`, emitido por `unlock` (jose HS256, 60 min, secret derivado da senha + salt de processo — restart invalida tokens). Contratos compartilhados em `lib/studio/workspaceServerProtocol.ts`.

| Rota | Método | Função |
|---|---|---|
| `status` | GET | `{ enabled, unlocked }` (só sessão do app) |
| `unlock` | POST | `{ password }` → `{ token }`; rate limit próprio 10 RPM |
| `tree` | GET | Árvore do workspace (até 2 000 entries; `editable` ≤ 1 MB e texto; oculta runtime da jail — `__pycache__`, `.venv`, `.git`, `.cache`, `.config`, `.ipython`, `.jupyter`, `.local`, históricos de shell e `.gaucho-kernel-*.json` — mesma exclusão vale para o zip de `save`) |
| `file` | GET/PUT/DELETE | Ler (`?path=`), gravar `{ path, content }` (cria pais), apagar (`?path=`; pasta remove recursivo) |
| `folder` | POST | `{ path }` → cria pasta vazia (pais incluídos); `409 studio_workspace_already_exists` se ocupado |
| `rename` | POST | `{ from, to }` dentro da raiz |
| `run` | POST | `{ filePath }` → stream SSE de `StudioWorkspaceRunEvent`; evento terminal `status` sempre presente; um run por vez (`409 studio_workspace_run_busy`); rate limit 30 RPM |
| `run/stdin` | POST | `{ data }` (texto ≤ 8 KiB, com `\n` final) → escreve no stdin do run ativo; eco volta no SSE como `console` nível `command`; `409 studio_workspace_run_not_active` sem run; rate limit próprio de 240/min (`RATE_LIMIT_STUDIO_WORKSPACE_STDIN_RPM`), separado do balde `studio` de 20/min |
| `stop` | POST | `systemctl stop` da unit transient do run ativo |
| `save` | POST | `{ name }` → grava `archive/<slug>.zip` e responde o zip como download |
| `archive` | GET | Lista `{ slug, savedAt, sizeBytes }` |
| `restore` / `reset` | POST | Substitui o ativo pelo zip salvo / template (swap atômico via temp dir) |
| `import` | POST | Upload multipart de zip ≤ 50 MB |
| `terminal/stream` | GET | `?cols=&rows=` → SSE de `StudioTerminalEvent` (`data`/`exit`); abre a sessão PTY (bash na jail via `systemd-run --pty`) se não existe, ou reanexa com replay (~200 KiB); um stream por vez (`409 studio_terminal_stream_busy`); abort do SSE solta o stream sem matar a sessão |
| `terminal/input` | POST | `{ data }` (teclas cruas ≤ 16 KiB) → escreve no PTY; reseta o relógio de inatividade; `409 studio_terminal_not_active` sem sessão |
| `terminal/resize` | POST | `{ cols, rows }` (inteiros 2–500) → SIGWINCH no PTY |
| `terminal/close` | POST | Mata a sessão PTY (idempotente; `{ closed }`) |
| `notebook/stream` | GET | SSE de `StudioNotebookEvent` (`kernel_status`/`cell_started`/`cell_output`/`cell_done`/`input_request`/`kernel_exit`); abre o kernel ipykernel na jail (via helper `jupyter_client` fora dela) se não existe, ou reanexa informando o status atual; um stream por vez (`409 studio_notebook_stream_busy`); abort do SSE solta o stream sem matar o kernel, com ping periódico (15 s) para detectar cliente morto |
| `notebook/execute` | POST | `{ cellId, code }` (código ≤ 256 KiB) → executa a célula no kernel; execuções enfileiram em ordem (o cliente serializa os POSTs do "Executar tudo"); reseta o relógio de inatividade; `409 studio_notebook_not_active` sem kernel |
| `notebook/input` | POST | `{ value }` → responde o `input_request` pendente da célula (`input()` via canal stdin do protocolo Jupyter); `409 studio_notebook_not_active` sem kernel |
| `notebook/interrupt` | POST | SIGINT na unit do kernel (KeyboardInterrupt na célula em curso) |
| `notebook/shutdown` | POST | Encerra o kernel via protocolo Jupyter, com stop forçado da unit após 5 s (idempotente; `{ closed }`) |

A jail (runner, terminal e kernel) só recebe `STUDIO_OPENAI_API_KEY` como `OPENAI_API_KEY`, nunca a chave principal do serviço; sem a variável, nenhuma chave é injetada. Limites e códigos: paths ≤ 320 chars com allowlist de caracteres, validação por `realpath` dos ancestrais e rejeição de symlink no último componente, com leitura/escrita via `O_NOFOLLOW` (`400 studio_workspace_invalid_path`); extração rejeita zip-slip, symlinks, > 2 000 entries ou > 200 MB — o orçamento é conferido pelos tamanhos declarados nos cabeçalhos antes de inflar qualquer entrada, e de novo pelo tamanho real durante a escrita (`400 studio_workspace_zip_invalid`, `413 studio_workspace_too_large`); token ausente/expirado responde `401 studio_workspace_locked` — o cliente reabre o modal de senha e repete a ação pendente após novo unlock. Console do run com orçamento de 2 000 eventos / 512 KiB (entry ≤ 16 KiB) e truncamento avisado; timeout do run em `STUDIO_RUN_TIMEOUT_MS` (default 120 s) com `RuntimeMaxSec` de backstop na unit. Terminal: uma sessão bash por vez na mesma jail do runner (unit `gaucho-studio-term-*`), idle-kill após 30 min sem input do usuário e `RuntimeMaxSec=8h` de backstop; `exit` no SSE informa `reason` (`exited`/`closed`/`idle`). Notebook: um kernel ipykernel por vez na mesma jail (unit `gaucho-studio-kernel-*`, `MemoryMax=2G`, connection file `.gaucho-kernel-*.json` no workspace, órfãos varridos no próximo spawn), idle-kill após 30 min sem execução e `RuntimeMaxSec=8h`; `kernel_exit` informa `reason` (`closed`/`idle`/`died`); mimes de saída em ordem de preferência `image/png`, `image/jpeg`, `image/svg+xml`, `text/html`, `text/latex`, `text/markdown`, `text/plain`, com cap de 2 MB por mime (texto truncado com aviso, imagem descartada) — HTML/SVG são sanitizados no client (DOMPurify, sem `<style>`) antes do render. O assist (`POST /api/studio/assist`) aceita `cell: { intent: "fix"|"generate", source, error }` para o modo célula do notebook: instrução dedicada que responde um único bloco ```python com o conteúdo completo da célula.

## Auth

### `GET /api/auth/check`

Retorna se a auth está ligada e se o request atual está autenticado.

```json
{
  "authEnabled": true,
  "authenticated": false
}
```

### `POST /api/auth/login`

Valida credenciais e emite cookie JWT `auth-token`.

```json
{
  "username": "seu-usuario",
  "password": "sua-senha"
}
```

O login usa `AUTH_USERNAME`, `AUTH_PASSWORD` e `JWT_SECRET`. O cookie é `HttpOnly`, `SameSite=Lax`, expira em 7 dias e precisa sair com `Path=/chat` em produção.

### `POST /api/auth/logout`

Limpa o cookie de autenticação.

**Arquivos:** `app/api/auth/*`, `lib/server/auth.ts`, `proxy.ts`

## Conversas

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/conversations?lifecycle=active|archived` | Lista conversas; `active` é o padrão |
| `POST` | `/api/conversations` | Cria conversa |
| `GET` | `/api/conversations/[id]` | Lê conversa |
| `PUT` | `/api/conversations/[id]` | Atualiza conversa |
| `POST` | `/api/conversations/[id]` | Alias de update para `navigator.sendBeacon` |
| `DELETE` | `/api/conversations/[id]` | Arquiva a conversa por padrão |
| `DELETE` | `/api/conversations/[id]?permanent=true` | Exclui permanentemente e retorna relatório de remoção |
| `POST` | `/api/conversations/[id]/restore` | Restaura uma conversa arquivada |

O detalhe da conversa autentica diretamente na rota, com os mesmos cabeçalhos de segurança, para que o buffer de 10 MiB do Proxy do Next não trunque snapshots com imagens 4K. Atualizações aceitam até 128 MiB de JSON; corpo inválido recebe `400` e acima do limite recebe `413`, sem gravação. A listagem e as demais rotas continuam passando pelo Proxy.

**Arquivos:** `app/api/conversations/*`, `lib/storage/conversations.ts`, `lib/server/memory-v2/*`

As semânticas de ciclo de vida valem nas duas autoridades. Por padrão, produção continua usando JSON. Se `MEMORY_V2_ENABLED=true`, as mesmas rotas usam exclusivamente SQLite em `data/memory-v2.sqlite` ou `MEMORY_V2_DATABASE_PATH`; não há dual-write. A fundação E1/E2 está integrada, mas a flag segue desligada e nenhum dado real foi migrado. O CLI `npm run memory:migrate` é dry-run por padrão e só persiste com `--apply`.

## Memórias

Memórias explícitas continuam em `/api/memories/*`. O índice semântico/RAG e sugestões de memória ficam em `/api/memory/*`.

`GET /api/memory/personal` (autenticado, no-store) devolve `status: pending|ready|failed`, `summary`, `items` com `sourceIds`, `generatedAt`, `originalChars`, `summaryChars` e erro sanitizado. Reconcilia geração pendente depois da resposta, sem aguardar o provedor.

`POST /api/memory/personal` aceita `{query?, draft?: {contextAboutUser?, importedBiography?}}` e devolve `revision`, `mode: summary|originals`, `personalText`, `details`, preferências/regras legadas e `chatInstructions` salvas (`null` quando ainda não definidas). Limite de corpo de 256.000 bytes. O draft pessoal é transitório e substitui somente seus campos no contexto completo. Sem draft, o hash atual decide síntese versus originais. Detalhes são filtrados novamente contra fontes atuais. `{regenerate:true}` solicita regeneração manual e responde 202. O endpoint não envia texto pessoal a logs.

`search_memory` mantém `results` históricos e acrescenta `personalSources`; quando apenas uma busca falha, retorna os resultados disponíveis com `warning`. A política permite recuperar detalhes pessoais omitidos da síntese sem exigir que o usuário formule um pedido explícito de busca. `remember_memory` continua restrita a pedido explícito.

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/memories` | Lista memórias |
| `POST` | `/api/memories` | Cria memória |
| `PUT` | `/api/memories/[id]` | Atualiza memória |
| `DELETE` | `/api/memories/[id]` | Remove memória |
| `POST` | `/api/memory/index` | Indexa conversas no store vetorial local para busca semântica |
| `POST` | `/api/memory/search` | Busca chunks históricos por query, com `topK` opcional |
| `GET` | `/api/memory/suggestions` | Lista sugestões de memória, opcionalmente por `status` |
| `POST` | `/api/memory/suggestions` | Gera sugestões para uma conversa específica |
| `PATCH` | `/api/memory/suggestions/[id]` | Aceita/rejeita sugestão; aceitar cria memória ativa |

**Arquivos:** `app/api/memories/*`, `app/api/memory/*`, `lib/storage/memories.ts`, `lib/server/memory/*`

## Persona

### `GET /api/persona`

Lê persona persistida.

O painel de Persona exibe as regras do sistema somente para leitura e uma prévia das instruções por modo. O editor reúne a persona e as preferências do chat.

### `PUT /api/persona` / `POST /api/persona`

Atualiza:

- `contextAboutUser`
- `importedBiography`: biografia anterior preservada como fonte pessoal editável; omissão preserva o valor existente e string vazia remove seu conteúdo ativo.
- `responsePreferences`
- `customSystemInstructions`
- `chatInstructions` é o texto unificado para as próximas respostas do chat. Omissão preserva o valor existente e string vazia desativa o bloco editável. Sem valor salvo, o chat usa a persona padrão e os campos legados.
- `previousChatInstructions` permite salvar com verificação de concorrência. O editor envia o texto salvo que leu, ou `null` na primeira edição. Uma versão divergente retorna HTTP 409 e preserva o valor persistido.
- `ttsPreferences`

`POST` é aceito como alias para autosave forte/flush de saída do navegador
(`sendBeacon`/`keepalive`). `ttsPreferences` persiste `voice`, `mode`,
`speed`, `instructions` e `format` em `data/persona.json`; os campos legados
`voice`, `instructions` e `format` permanecem armazenados, mas o mini-player
usa Orion/MP3 e aplica apenas `mode` e `speed`.

**Arquivo:** `app/api/persona/route.ts`

## Artefatos, Voz e Transcrição

| Método | Rota | Função |
|---|---|---|
| `POST` | `/api/artifacts/pdf` | Renderiza artifact de documento como PDF A4 server-side, com fonte Lexend embutida e cabeçalho compacto OpenAI + título |
| `POST` | `/api/tts` | Gera áudio clássico com `gpt-4o-mini-tts`; aceita `format` `flac`, `mp3` ou `wav` |
| `POST` | `/api/tts/xai` | Gera trecho MP3 com Orion, `pt-BR` e velocidade entre 0,7 e 1,5; autenticação obrigatória quando habilitada, chave server-side |
| `POST` | `/api/tts/xai/merge` | Recebe dois ou mais trechos MP3 autenticados e remuxa o arquivo completo para download, sem chamar a xAI |
| `POST` | `/api/realtime/tts-call` | Cria sessão SDP/WebRTC experimental com `gpt-realtime-2.1-mini` |
| `POST` | `/api/tts/gemini` | Gera WAV PCM16 mono de 24 kHz com a voz e o jeito de ler pedidos (`voice`: `fronteira` ou `charon`; `persona`: `tecnica` ou `causo`; `pace`; `expressiveness`), com autenticação do app e chave server-side. Sem `voice`, usa a voz da fronteira; sem `persona`, conta causo |
| `POST` | `/api/tts/gemini/mp3` | Recebe o WAV completo da leitura (corpo `audio/wav`, até 100 MB) e devolve MP3 mono convertido pelo ffmpeg local para salvar, com autenticação do app e sem chamar o Google |
| `POST` | `/api/tts/gemini/live` | Abre uma leitura contínua (`{ text, surface?, voice?, persona?, pace?, expressiveness? }`, até 20.000 caracteres) e responde `{ id, parts, estimatedSeconds }`. Com `surface: "chat-message"`, usa Gemini 3.8 Flash TTS e a voz escolhida; sem esse marcador mantém 3.8 Live. `429` com duas leituras em andamento, `503` sem `GEMINI_API_KEY` |
| `GET` | `/api/tts/gemini/live/[id]` | MP3 da leitura (128 kbps, mono, 24 kHz). Em andamento sai em fluxo, sem `Content-Length`; pronta, é arquivo com `Accept-Ranges: bytes`. `?from=<segundos>` começa a entrega naquele instante; `?download=1` devolve o arquivo inteiro com `Content-Disposition` (`409` antes do fim) |
| `GET` | `/api/tts/gemini/live/[id]/status` | `{ state: "reading" \| "done" \| "error", error, seconds, estimatedSeconds, part, parts, drift }` |
| `DELETE` | `/api/tts/gemini/live/[id]` | Descarta a leitura: cancela a síntese ou fecha a sessão no Google e solta o áudio guardado; responde `204` |
| `POST` | `/api/realtime/grok-session` | Legado autenticado que emite token efêmero de leitura Grok Realtime |
| `POST` | `/api/realtime/openai-live-speech` | Legado autenticado que devolve PCM16 mono de 24 kHz de `gpt-live-1.1` após conferir a transcrição |
| `POST` | `/api/realtime/tts-call/log` | Recebe telemetria sanitizada do cliente Realtime para diagnóstico local |
| `POST` | `/api/transcribe` | Transcreve áudio com `gpt-transcribe`; streaming NDJSON ativo por padrão e desativável com `TRANSCRIPTION_STREAMING_ENABLED=false` |
| `WebSocket` | `/api/transcribe/realtime` | Ditado incremental com `gpt-live-transcribe`; ponte separada, mesmo cookie `auth-token`, origem conferida contra Host preservado |

O WebSocket recebe PCM16 mono a 24 kHz em frames binários (até 64 KiB) e comandos JSON `commit`/`stop`. Devolve `ready`, `transcript` com texto completo reconciliado, `done` com texto final ou `error` sanitizado. O prefixo público é `/chat`. Limites: duas conexões simultâneas, 15 minutos por sessão, 15 segundos para conexão upstream, 20 segundos para fechamento e 1 MiB de pressão de envio. Autenticação desabilitada/inválida fecha o acesso à ponte; expiração é reconferida durante a sessão. Modelo, URL upstream e chave são exclusivos do servidor.

O cliente guarda a gravação em memória enquanto transmite; indisponibilidade do Realtime usa `POST /api/transcribe` ao parar. O resultado HTTP substitui a prévia inteira. Resposta NDJSON sem `done` é falha, não uma nota completa. Chat nunca envia ao parar; notas persistem uma única captura após o resultado completo.

Notas do PDF:

- A rota exige auth quando `AUTH_ENABLED=true`, aceita apenas artifacts `kind: "document"` e limita o body a 5 MB.
- O renderer usa Playwright/Chrome em modo server-side com JavaScript desativado.
- O painel A4 não oferece ação de imprimir; o caminho suportado é exportar PDF ou baixar o arquivo fonte.

## SoundCase

`/soundcase` reutiliza o mesmo cookie JWT do Chat. O texto e os assets ficam privados no servidor; o browser recebe apenas projeções autenticadas e URLs protegidas. A escuta oferece OpenAI Realtime, Grok Realtime e Gemini TTS · Charon, independentemente do TTS do arquivo final. O pipeline durável usa Luna para direção, OpenAI `gpt-4o-mini-tts`, xAI `/v1/tts` ou Gemini TTS · Charon (`ttsProvider: "gemini"`, com `geminiPace` e `geminiExpressiveness` opcionais) para áudio, e `gpt-image-2.6-flare` para capa. `ttsProvider` e `grokVoice` ficam no snapshot de cada versão; versões legadas sem provedor usam OpenAI.

| Método | Rota | Função |
|---|---|---|
| `GET/POST` | `/api/soundcase/projects` | Lista ou cria projetos |
| `GET/PATCH/POST/DELETE` | `/api/soundcase/projects/[projectId]` | Lê, salva draft com revisão CAS (PATCH/POST de saída) ou exclui projeto |
| `POST` | `/api/soundcase/projects/[projectId]/import` | Importa `.txt`/`.md` até 1 MB |
| `GET/POST` | `/api/soundcase/projects/[projectId]/versions` | Lista ou cria uma geração idempotente |
| `GET/DELETE` | `/api/soundcase/projects/[projectId]/versions/[versionId]` | Lê projeção pública ou exclui versão |
| `POST` | `.../[versionId]/cancel` / `resume` | Cancela ou retoma geração durável |
| `GET` | `.../[versionId]/audio` / `cover` | Serve asset privado; áudio aceita Range |
| `GET` | `.../[versionId]/source` | Retorna `{ text }` do snapshot imutável autenticado, com `Cache-Control: private, no-store`, para reiniciar Realtime |
| `POST` | `/api/soundcase/realtime-call` | Handshake SDP autenticado com voz/direção persistidas |
| `GET` | `/api/soundcase/grok-realtime/voices` | Lista vozes xAI normalizadas em `{ voices: [{ id, name }] }`; autenticado, `no-store` |
| `POST` | `/api/soundcase/grok-realtime/session?projectId=…&versionId=…` | Valida projeto/versão/direção e retorna `{ token }` efêmero de 300 s; autenticado, `private, no-store` |
| `POST` | `/api/soundcase/worker/run-next` | Runner interno protegido por bearer dedicado |

O limite editorial inicial é 90 minutos estimados. O default de saída é MP3; FLAC e WAV são overrides. Cada chunk FLAC é validado por magic `fLaC` + `ffprobe`; como o FLAC do `gpt-4o-mini-tts` vem sem `total_samples` no STREAMINFO (container devolve `N/A`), a duração cai para o último packet (`pts_time + duration_time`) antes de qualquer rejeição. Erros do worker chegam ao cliente só como `code` + `diagnosticId`; o erro real (e a `cause` do chunk) fica no journal/log do serviço com o mesmo `diagnosticId`. O worker é disparado por `chatgpt-soundcase.path` (mudança em `data/soundcase/jobs.json`) e `chatgpt-soundcase.timer` (recovery a cada 1 min). A chegada do arquivo final não interrompe Realtime: a troca de fonte é sempre explícita no player.

As configurações próprias do SoundCase ficam em `gaucho-soundcase:settings:v1` no navegador, compartilhadas pela página e painel. Valem para próximas gerações; preferências antigas sem provedor continuam OpenAI, enquanto uma instalação nova inicia com Grok TTS e Orion. Formato não altera a direção automática. No caminho Grok, WAV da xAI vira chunk FLAC local para retomada e montagem em MP3/FLAC/WAV. O player inicia Realtime sobre `/source` da versão selecionada e reutiliza sua direção persistida, sem criar outra versão/job TTS. A busca do snapshot participa do cancelamento da sessão.

Grok Realtime é uma opção experimental independente: `grok-voice-latest`, texto → áudio sem microfone. O browser usa exclusivamente o token temporário no subprotocolo `xai-client-secret.*`; a credencial permanente permanece no servidor. Preferências próprias de engine/voz/velocidade não alteram configurações de geração do arquivo. Abrir/configurar o painel não inicia sessão de voz; parada e retry são explícitos.

## Google Calendar e Notas Locais

Nota atual: a aba visível do produto usa **Pulse nativo** para rotinas recorrentes. As rotas Google/Calendar abaixo ficam como legado operacional até limpeza futura.

Todas as rotas abaixo são privadas quando `AUTH_ENABLED=true`. O browser nunca recebe `client_secret`, `refresh_token`, `access_token` ou token bruto do Google.

## Pulse

Capas usam `gpt-image-2.6-flare` pela Responses API. As novas capas do Pulse e do Descobrir recebem instruções de fotografia editorial. No Pulse, se a resposta principal não traz imagem, uma chamada exclusiva força a ferramenta de imagem com Luna `low`. Resposta incompleta, vazia ou rejeitada nessa chamada preserva o texto (`status: completed`) e grava `error` com aviso de que a capa falhou, exibido pelo cartão existente. Não há regeneração automática dos históricos sem capa.

Todas as rotas de Pulse são privadas quando `AUTH_ENABLED=true`, exceto o runner interno `/api/pulse/run-due`, que exige `Authorization: Bearer <PULSE_RUNNER_TOKEN>` (comparação em tempo constante), responde `503` se o token não estiver configurado, passa pelo rate limit do proxy e é usado pelo timer local do servidor. Não há fallback por hostname. A reivindicação de execução é atômica dentro do lock de `pulse-runs.json` (timer e disparo manual nunca abrem dois runs da mesma rotina), e todo run `running` que nenhum processo vivo reconhece (sobra de restart) é marcado `failed` com aviso no próximo tick do runner ou disparo manual; a rotina segue vencida e roda de novo no tick seguinte.

Nos balões do chat, o mini-player abre em **TTS 3.8 · Partes** e também oferece **TTS 3.8 · Contínuo**. Pulse e Descobrir oferecem Gemini TTS e Gemini Live e abrem em **Grok TTS · Orion** via `/api/tts/xai` (trechos MP3 e download completo). A geração começa ao tocar.

O navegador chama o POST do Gemini TTS uma vez por parte da leitura (até 1.200 caracteres cada, duas em paralelo) e toca a primeira assim que chega; a rota continua aceitando textos maiores e os fatia no servidor. O POST do Gemini TTS aceita JSON `{ "text": "...", "pace": "calmo|natural|dinamico", "expressiveness": "suave|equilibrada|alta" }`. Após preparar o texto para leitura, o limite é 20.000 caracteres. Os padrões são cadência natural e expressividade equilibrada. O servidor envia texto e instruções de entonação em campos separados ao Google e reúne os trechos em `audio/wav` com `private, no-store`. Texto inválido retorna 400, limite ou saturação retorna 429, falha de geração retorna 502 e timeout retorna 504. O SoundCase busca o snapshot autenticado em `/source` e usa a mesma rota.

No **TTS 3.8 · Contínuo** dos balões, o servidor gera as partes com `gemini-3.8-flash-tts` e a voz escolhida (`fronteira` por padrão ou `charon`). Entrega um só MP3 progressivo. Pausar ou parar a escuta não cancela a geração. Não há transcrição de conferência no TTS: `drift` é falso e falhas aparecem em `state` e `error`.

No Pulse e no Descobrir, **Gemini Live · Charon** mantém `gemini-3.8-live` com Charon normal e direção longa. O servidor manda um parágrafo por turno (acima de 1.500 caracteres, divide em frases; troca de conexão a cada 6 minutos). Como o Live é um modelo de conversa, o servidor confere cada turno. Quando a transcrição da fala é confiável (pelo menos 80% das palavras transcritas são do trecho) e mostra que o Live encerrou o turno antes do fim (menos de 85% das palavras do trecho, em ordem), o resto é enviado como novo turno a partir de onde a fala parou, até três vezes. Sem transcrição confiável, vale a duração: menos de 0,05 s de áudio por caractere é trecho encurtado. `drift` liga quando um trecho fica incompleto ou não pôde ser conferido. Palavra trocada e número lido errado não são detectados. Todas as rotas exigem a autenticação do app e respondem `private, no-store`. A leitura é descartada ao fechar o player, depois de 3 minutos sem consulta enquanto gera, ou 30 minutos depois de pronta; o estado mora só na memória do `chatgpt.service`, então um restart interrompe leituras em andamento.

As execuções do Pulse usam `gpt-6.1-sol` + reasoning `medium` por padrão em rotinas novas e oferecem Astra, Luna, GPT-5.6 Sol e Gemini 4 Neon. Rotinas salvas com 6 Sol/Terra rodam no 6.1 Sol e com mini/Grok no Luna; execuções históricas preservam o modelo gravado. O modelo e effort efetivos ficam registrados em cada execução. Astra fica em verbosity `medium`; os demais OpenAI em `high`. A criação de rotina por texto usa Luna `low`. O prompt continua enxuto e a imagem continua OpenAI em chamada separada quando necessário. Overrides operacionais permanecem; identificadores incompatíveis com o provider devem falhar explicitamente.

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/pulse/tasks` | Lista rotinas recorrentes |
| `POST` | `/api/pulse/tasks/propose` | Interpreta prompt livre e devolve proposta editável de rotina |
| `POST` | `/api/pulse/tasks` | Cria rotina recorrente diária, semanal ou mensal |
| `PATCH` | `/api/pulse/tasks/[id]` | Altera somente `{ status: "paused" ou "active" }` ou somente `{ model }`. Campos simultâneos ou modelo inválido: 400. Retorna `{ task }`, preserva agenda e execuções anteriores. |
| `DELETE` | `/api/pulse/tasks/[id]` | Remove rotina |
| `GET` | `/api/pulse/runs` | Lista execuções e aceita filtro `taskId` |
| `DELETE` | `/api/pulse/runs/[id]` | Remove uma geração/execução do feed Pulse |
| `POST` | `/api/pulse/tasks/[id]/run` | Reivindica uma execução manual e responde `202` com o run ainda `running`; o trabalho segue no servidor e o cliente acompanha por `GET /api/pulse/runs`. `409` se a rotina já está em execução |
| `POST` | `/api/pulse/run-due` | Runner interno que executa rotinas vencidas |

Criação e troca de modelo aceitam também `gemini-4-neon`. No resultado, `modelUsed` registra o modelo efetivo e `fallbackFrom` opcional informa a substituição do Neon por `gpt-6.1-sol`. A reserva não muda a escolha da rotina. Um aviso de capa pode coexistir com `completed`.

Arquivos runtime privados ignorados pelo Git: `data/pulse-tasks.json` e `data/pulse-runs.json`.

### Integração Google

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/integrations/google/status` | Retorna estado operacional da conexão, sem expor tokens |
| `GET` | `/api/integrations/google/auth/start` | Inicia OAuth Google com `access_type=offline`, scope `calendar.events` e cookie `state` HttpOnly |
| `GET` | `/api/integrations/google/auth/callback` | Valida `state`, troca `code` por tokens e persiste token criptografado server-side |
| `POST` | `/api/integrations/google/disconnect` | Remove o token local da integração |

### Agenda

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/calendar/events` | Lista eventos do Google Calendar conectado |
| `POST` | `/api/calendar/events/draft` | Cria rascunho local de `create`, `update` ou `cancel`; não chama o Google |
| `POST` | `/api/calendar/events/draft-from-text` | Transforma linguagem natural em rascunho local `pending`; não chama o Google |
| `GET` | `/api/calendar/events/drafts` | Lista rascunhos locais, com filtro opcional `status` |
| `PATCH` | `/api/calendar/events/drafts/[id]` | Edita rascunho local `pending`; não chama o Google |
| `POST` | `/api/calendar/events/drafts/[id]/discard` | Marca rascunho local `pending` como `discarded`; não chama o Google |
| `POST` | `/api/calendar/events/confirm` | Confirma rascunho `pending` e só então cria/altera/cancela evento no Google |

`/api/calendar/events/draft-from-text` aceita texto vindo do chat ou STT (`source: "chat" | "stt"`), usa extração server-side com saída JSON e retorna `422` quando faltam campos como título, data ou horário.

`PATCH /api/calendar/events/drafts/[id]` aceita edição de `summary`, `start`, `end`, `durationMinutes`, `location` e `description`. A edição é recusada se o rascunho já foi confirmado, descartado ou falhou.

`/api/calendar/events/confirm` aceita `{ "draftId": "...", "sendUpdates": "none" }`; `sendUpdates` pode ser `none`, `externalOnly` ou `all`.

### Notas Locais

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/workspace-notes` | Lista capturas locais com filtros opcionais `source`, `conversationId`, `calendarEventId` |
| `POST` | `/api/workspace-notes` | Cria nota local (`manual`, `chat`, `stt` ou `calendar`) |
| `PUT` | `/api/workspace-notes/[id]` | Atualiza nota local |
| `DELETE` | `/api/workspace-notes/[id]` | Remove nota local |

Arquivos runtime privados ignorados pelo Git: `data/google-calendar-token.json`, `data/calendar-event-drafts.json` e `data/workspace-notes.json`.

## Health

### `GET /api/health`

Readiness: checa autenticação configurada, storage local, presença de chave OpenAI e memória. Retorna `healthy`/200, `degraded`/200 para aviso de memória ou `unhealthy`/503 para falha de configuração/storage. Leitura não cria arquivos nem recupera JSON inválido. Conversas seguem JSON ou SQLite readonly conforme `MEMORY_V2_ENABLED`; memórias/persona seguem JSON. A estrutura anterior de checks e metadata permanece, com check de autenticação. Não chama providers nem comprova completude de restauração.

### `GET /api/health/live`

Liveness pública: confirma somente que o processo responde, sem acesso a storage ou providers e sem mutações. HTTP 200, `Cache-Control: no-store`.

## Erros comuns

| Status | Significado |
|---|---|
| `400` | Payload inválido, input ausente ou modelo não permitido |
| `401` | Auth ligada e request não autenticado |
| `429` | Rate limit |
| `499` | Cliente desconectou durante stream |
| `500` | Erro interno ou erro vindo do provider upstream |
