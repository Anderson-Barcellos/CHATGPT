# AGENTS.md — Gaúcho Chat

Regras locais, estado atual e invariantes deste repositório. A doutrina de trabalho (persona, núcleo operacional, gates, planejar e entregar) é o `AGENTS.md` global do Codex; este arquivo só acrescenta o que é específico do projeto e não a repete. Leitura inicial: este arquivo, `BACKLOG.md` (frentes e entregas) e, quando existir, `.codex_remember/remember.md`. Contratos vivem em `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/INFRASTRUCTURE.md` e `docs/MODELS.md`; o diário append-only vive em `docs/DIARIO-AGENTS.md` (novas entradas vão lá, no fim). Atualizar o documento canônico correspondente quando alterar API, arquitetura, modelos ou infraestrutura.

> ⚠️ **INFRA — cookies e Apache (2026-07-11):** a diretiva `ProxyPassReverseCookiePath / /chat` deste app vive DENTRO do bloco `<Location /chat>` em `/etc/apache2/sites-available/ultrassom.ai-optimized.conf`. Ela já esteve solta no nível do vhost e reescrevia o `Path` dos cookies de TODOS os serviços do ultrassom.ai (quebrou a autenticação de imagens do Sonaris — 401). **Nunca mover essa diretiva pra fora do `<Location /chat>`**, e qualquer ajuste de cookie no Apache deve ficar escopado ao `<Location>` do serviço. Detalhes: `/etc/apache2/APACHE.md`, seção Proxy Settings.

## Visão geral

Projeto de chat multimodal em `Next.js 16` com `React 19`, `TypeScript`, `Zustand` e `TanStack Query`, usando a `Responses API` da OpenAI.

Principais areas:

- `components/chat/*`: experiencia principal do chat, baloes, input, reasoning e export
- `components/workspace-v2/*`: shell atual do Gaucho Chat, rail de conversas, canvas central, composer e painel operacional
- `components/studio/*`: pagina Gaucho Studio Python com explorer, Monaco, run sandboxed, terminal PTY, notebook e chat contextual somente leitura
- `hooks/useChat.ts`: streaming, reasoning, citacoes, persistencia e fluxo de envio
- `lib/chat/useStreamingTextBuffer.ts`: buffer STT-style do texto do assistente
- `lib/models/modelConfig.ts`: catalogo de modelos e metadados usados no seletor
- `lib/openai/contextBuilder.ts`: montagem do prompt final com prompt base, persona fixa, ajustes, memórias e RAG
- `lib/server/chatRequest.ts`: montagem do request OpenAI, tools e defaults server-side
- `app/api/chat/route.ts`: proxy server-side para OpenAI
- `app/api/memory/*` e `lib/server/memory/*`: índice semântico, sugestões e memory tools
- `data/*.json`: persistencia local simples para conversas, memórias, persona, rascunhos e notas

## Estado atual do projeto

Publicada em 19/12/2026 às 02h23 BRT a build `TB85EeSjZ5A4AkiLUCM-V` em `sonaris.us/chat`. Preservar a origem `/root/worktrees/gaucho-fluidez-20261219` (base `de43cbc`, ajustes sem commit) e o backup da anterior `zpseQd2tjy5FdL9X_v25n` em `/root/.cache/gaucho-deploy/20261219T052328Z/next-before`. O cache serve para leitura imediata; o envio aguarda o histórico da seleção. Onda, acompanhamento do texto e perfil de leitura descritos em `docs/ARCHITECTURE.md`. Resultados e limitações no BACKLOG.

Publicada em 13/12/2026 às 21h53 BRT a build `vSZ7q33B4Npt1EhM8GLsT`, da worktree `/root/worktrees/gaucho-revisao-20261213` (preservar). Edição e regeneração protegem o histórico, as ações rápidas respeitam o rascunho por conversa e a paleta usa o catálogo do seletor. Ajustes de renderização, fixadas e painel móvel em `docs/ARCHITECTURE.md` e `BACKLOG.md`. Backup da anterior em `/root/.cache/gaucho-deploy/20261214T005346Z/next-before`.

Publicada em 10/12/2026 às 09h21 BRT a build `9yqcMB1neWEKZ1RPYIL2B`, da worktree `/root/worktrees/gaucho-tempo-regional` (preservar). A aba Tempo prioriza estações da Defesa Civil RS, exibe precipitação em mm e reutiliza paisagens por região do IBGE. Backup da anterior em `/root/.cache/gaucho-deploy/20261210T122118Z/next-before`.

Publicada em 08/12/2026 às 17h01 BRT a build `5dhofY4arkP8LSIvkxVTL`, da worktree `/root/worktrees/gaucho-tempo-localidade` (preservar). A aba Tempo mostra município e região da posição do GPS. A identificação é independente da previsão e da busca manual. Backup da anterior em `/root/.cache/gaucho-deploy/20261208T200132Z/next-before`.

Publicada em 08/12/2026 às 16h42 BRT a build `sHH6ky__HDvgsBqlwVCze`, da worktree `/root/worktrees/gaucho-tempo` (preservar). A aba Tempo, entre Descobrir e Notas, reúne previsão local do Open-Meteo/WeatherNext 3 e interpretação sob demanda pelo GPT-6.2 Sol. A navegação móvel inclui o atalho Tempo. Backup da anterior em `/root/.cache/gaucho-deploy/20261208T194243Z/next-before`.

Publicada em 01/12/2026 às 18h56 BRT a `fP9Q-4O0SvIOGs4L9xkKl`, da worktree `/root/worktrees/gaucho-cuia-original` (**preservar**). A cuia histórica de junho voltou ao layout, à splash e aos ícones de navegador/PWA, com fundo transparente e a flutuação atual da interface. Backup da anterior em `/root/.cache/gaucho-deploy/20261201T215643Z/next-before`.

Publicada em 30/11/2026 às 19h43 BRT a `kbINlhQAI8jTJY96UUfO2` (commit `6bddc3a`), da worktree `/root/.codex/worktrees/gaucho-audio-prime-guard/CHATGPT` (**preservar**). Corrige a troca de fonte durante o desbloqueio do áudio do navegador. A build anterior `yNOTuKmwJ6wI3o1AJR4pB`, publicada às 19h36 BRT (commit `960c0e4`), introduziu os dois motores Gemini nos balões e está em `/root/.cache/gaucho-deploy/20261130T224319Z/next-before`. Sua origem `/root/.codex/worktrees/gaucho-chat-gemini-player/CHATGPT` também deve ser preservada.

Publicada em 30/11/2026 às 18h44 BRT a build `7iidP93gIkck5EyGKp8CG`, da worktree `/root/worktrees/gaucho-cuia` (**preservar**). A cuia aparece sem moldura no layout, na splash, no favicon e nos arquivos da PWA. Fonte do desenho em `app/icon.svg`. A build anterior `IkbICbQAgkmxJMIAt18yF` está em `/root/.cache/gaucho-deploy/20261130T214415Z/next-before`. Validação e pendência de aparelho no BACKLOG.

Publicada em 29/11/2026 às 00h43 BRT a build `IkbICbQAgkmxJMIAt18yF` (commit `f8da5f0`), da worktree `/root/worktrees/gaucho-gemini-live-leitura` (**preservar**): leitura contínua com o Gemini Live (`gemini-3.8-live`) como terceiro motor do mini-player. Backup da anterior em `/root/.cache/gaucho-deploy/20261129T034334Z/next-before`. O servidor segura a sessão Live e devolve MP3 em fluxo por `/api/tts/gemini/live`; estado em memória no processo. Detalhes e armadilhas do Live no BACKLOG.

Publicada em 28/11/2026 às 02h18 BRT a build `PGChF5j-6SEcndi54jApD` (commit `2098ce3`), da worktree `/root/worktrees/gaucho-gemini-voz` (**preservar**): Gemini TTS com a voz "Charon da fronteira" como padrão (remix do Charon guardado no projeto Google, ID em `GEMINI_TTS_VOICES`; sotaque na voz, direção curta), "Charon normal" como opção e dois jeitos de ler (Fronteira Técnica e Causo de roda de mate) em Configurações → Voz. A mesma worktree publicou às 02h04 a build `wJtZUa50ElzO2uHHUjbfW` (commit `4ba82c8`): salvar a leitura Gemini em MP3 por `/api/tts/gemini/mp3`. Backups em `/root/.cache/gaucho-deploy/20261128T051834Z/next-before` e `/root/.cache/gaucho-deploy/20261128T050413Z/next-before`.

Publicada em 28/11/2026 às 00h13 BRT a build `bqYxQp7T8wGJ-NrUAgo3S` (commit `2b30a9a`), da worktree `/root/worktrees/gaucho-gemini-player` (**preservar**): player do Gemini TTS com parar (só a escuta; a geração continua), voltar e avançar 15 s, barra com tempo e salvar WAV. Backup da anterior em `/root/.cache/gaucho-deploy/20261128T031307Z/next-before`. Anders confirmou no aparelho, em 28/11, que a leitura Gemini segue com a tela desligada. Sotaque por voz remixada aguarda liberação da chave (BACKLOG).

Publicada em 27/11/2026 às 20h45 BRT a build `-pYNHBig_t4TeO3qzHYP5` (commit `c93bd70`), da worktree `/root/worktrees/gaucho-grafite` (**preservar**): escuro na paleta Grafite. Backup da anterior em `/root/.cache/gaucho-deploy/20261127T234539Z/next-before`. A splash (`--gc-bg-splash`) segue no azul-petróleo antigo.

Publicada em 27/11/2026 às 19h45 BRT a build `NyLSM1egAAmEukkVNPmvo` (commit `1229650`), também da worktree `/root/worktrees/gaucho-gemini-live` (**preservar**): leitura Gemini em partes, Charon no TTS do arquivo do SoundCase e Media Session. Backup da build anterior em `/root/.cache/gaucho-deploy/20261127T224522Z/next-before`. Tocar com a tela bloqueada segue sem prova em aparelho.

Publicada em 27/11/2026 às 11h32 BRT a build `CLM9RIb8kK1WpdkOZwrF3`, da worktree `/root/worktrees/gaucho-gemini-live` (**preservar**). Chat, Pulse e Descobrir oferecem Grok TTS · Orion e Gemini TTS · Charon. SoundCase também oferece Charon para escuta. Configurações → Voz concentra cadência e expressividade do perfil Fronteira Técnica. O checkout fonte continua na base `54f0043`. Backup da build anterior em `/root/.cache/gaucho-deploy/20261127T143242Z/next-before`. Detalhes no BACKLOG e no diário.

Publicada em 24/11/2026 às 15h31 BRT a Roboto variável local no lugar da Lexend, com placas flutuando com folga no desktop (margem 16–28 px, vão 14–20 px), vidro mais translúcido e linha de leitura de 697 px (balão de 14 a 15 px). Celular inalterado. Código commitado na `main` (`45103b2`), consolidando as publicações do dia que estavam sem commit. Build `C04WID3eIX2yfs43Et_sK` via `scripts/deploy.sh` a partir da `main`, origem `/root/.cache/gaucho-deploy/20261124T183131Z/build` (não apagar), anterior `qYzjpuWm0K0-Ja_nbb6ne` em `/root/.cache/gaucho-deploy/20261124T183131Z/next-before`. Passaram 1.321 testes (dois workers; com todos, o worker do SoundCase estoura 15 s), build e seis suítes Chrome. Saúde local e pública 200, anônimo 401, CSS público com Roboto e `data/*.json` intactos.

Publicada em 24/11/2026 às 13h48 BRT a moldura de ponta a ponta no celular em retrato e paisagem curta com toque. Tablets e desktops usam o espaçamento fluido. Build `qYzjpuWm0K0-Ja_nbb6ne`, origem `/root/.cache/gaucho-mobile-flush/release/source`, backup `/root/.cache/gaucho-mobile-flush/release/deploy/20261124T164835Z/next-before`. Chrome público mediu zero nas quatro bordas em 390×844 e 956×440. Os 1.321 testes passaram.

Publicada em 24/11/2026 às 13h41 BRT a Lexend Deca local, com fontes menores e espaçamento externo fluido nas quatro bordas. Build `NIALIa2a5xYSElDKVMTd2`, origem `/root/.cache/gaucho-chat-deca/release/source` (preservar), anterior `N0vF2tDzcE59ybWw1zigI` em `/root/.cache/gaucho-chat-deca/release/deploy/20261124T164100Z/next-before`. Passaram 1.321 testes, build e quatro cenários Chrome públicos. Em 390 px, as quatro bordas mediram 10 px. Saúde local e pública 200.

- Publicado em 2026-11-24 (13h25 BRT): **Tipografia responsiva e respiro** no Gaúcho Chat. O título usa uma linha, a busca responde à largura da coluna e o shell e a caixa de mensagem ganham margem. Build viva `N0vF2tDzcE59ybWw1zigI`, origem `/root/.cache/gaucho-chat-type-scale/release/source` (**preservar**), backup da build `G6M6n5TIM5GAntFr2sw8P` em `/root/.cache/gaucho-chat-type-scale/release/deploy/20261124T162500Z/next-before`. 1.321 testes, build 44/44, quatro cenários Chrome públicos e saúde local/pública 200. Só `chatgpt.service` reiniciado. Detalhes no BACKLOG e no diário.

- Publicado em 2026-11-24 (10h24 BRT): **Vidro fosco e painéis flutuantes** nos temas Abyssal Ocean e Polar Fjord. Conversas, Chat e Painel Operacional usam placas separadas no desktop, com vão de 8 px que chega a 12 px em 1440 px. Cortes de encaixe e geometria de leitura no celular preservados. Build `G6M6n5TIM5GAntFr2sw8P`, origem `/root/.cache/gaucho-glassmorphism/release/source` (**preservar**), backup `/root/.cache/gaucho-glassmorphism/release/deploy/20261124T132415Z/next-before` (build `x181rYVKuPICoBVw54RqS`). 1.321 testes, build 44/44, 19 verificações na build de publicação e quatro cenários Chrome autenticados na rota pública. Saúde local e pública 200. Só `chatgpt.service` reiniciado. Detalhes no BACKLOG e no diário.

- Publicado em 2026-11-23 (16h08 BRT): **Repaginação visual Abyssal Ocean (Dark) & Polar Fjord (Light) + layout reativo 1280px+**. Paleta de 6 cores (`#EAFFFF`, `#C2E8FF`, `#7298AF`, `#365C73`, `#042A41`, `#004671` sobre `#021826`) consolidada em `app/globals.css`. Encaixe lateral (`docked`) do Painel Operacional antecipado para `1280px` (`1440px` ampliado), com Sidebar esquerda colapsável no desktop e auto-recolhimento para `52px` entre `1280px` e `1679px` (`1680px+` mantém 3 colunas abertas). Cabeçalho desktop unificado, topo da Sidebar sem cartões de contadores e balões com cabeçalho interno sem `float`. Build `x181rYVKuPICoBVw54RqS`, origem `/root/worktrees/gaucho-ocean-layout` (**preservar**), backup `/root/.cache/gaucho-deploy/20261123T190820Z/next-before` (anterior `03Aclu2dLUwJE0rr4-b4A`). 1.321 testes (237 arquivos), typegen/tsc/lint/build e 6 suítes Chrome (64 cenários) aprovados. Só `chatgpt.service` reiniciado; saúde local/pública 200.

- Publicado em 2026-11-18: **Configurações → Modelos** controla o catálogo e o seletor do chat. Novos IDs OpenAI e Anthropic usam a integração e os níveis compatíveis. Ocultar mantém a linha disponível para Mostrar e as respostas anteriores conservam o ID. Build viva `BQpqgs9UrXlwfM_QB2EU2`, origem `/root/worktrees/gaucho-chat-model-catalog` (**preservar**), backup `/root/.cache/gaucho-deploy/20261118T125344Z/next-before`. Aceite independente 15/15 e Chrome público desktop/mobile aprovados. Só `chatgpt.service` reiniciado. Evidências no BACKLOG e diário.

- Publicado em 2026-11-15: menu de ações ao segurar balões longos permanece dentro da tela quando o botão no fim da mensagem está fora do viewport. `MessageBubble` detecta essa condição e usa posicionamento lateral com `sticky="always"`; âncora visível mantém posicionamento inferior. Tempos e cancelamentos do gesto preservados. Build `Dx12sP2E5ro_FfMl7GuWv`, origem `/root/.cache/gaucho-longpress-20261115/source` (**preservar**), backup `/root/.cache/gaucho-deploy/20261115T042408Z/next-before`. 1.290 testes, tipos/lint/build e 12 cenários Chrome isolados aprovados. Apenas chatgpt.service reiniciado; saúde local/pública 200. Detalhes e QA pública no diário.

- Publicado em 2026-11-13: contexto pessoal do chat usa síntese persistida Luna low (até 4.000 caracteres) + recuperação de originais. Biografia saiu do prompt fixo para `persona.importedBiography`, editável com backup idempotente; instruções/preferências seguem literais. `/api/memory/personal` confere hash por envio e usa originais atuais durante atualização/falha; `search_memory` também busca detalhes pessoais. Settings mostra estado/tamanhos/regeneração. Produção: 17.643 → 2.327 caracteres no bloco pessoal. Build `CD4rlXjmJA8tQhzLgAIf_`, origem `/root/worktrees/gaucho-personal-synthesis` (**preservar**), backup `/root/.cache/gaucho-deploy/20261114T020936Z/next-before`. 1.290 testes e seis suítes Chrome aprovados; saúde e UI pública conferidas. Dados anteriores preservados, só chatgpt.service reiniciado. Sem commit/push; pronta para revisão. Contratos em API/ARCHITECTURE e plano de 13/11.

- Publicado em 2026-11-11: chat desktop mais largo, com tetos thread 1088px, usuário 768px, assistente 896px e composer 1056px. Corpo dos balões fluido em 15–16px, sem mudar controles/painel. Mobile e paisagem curta com toque preservam medidas anteriores. Tokens `--gc-*-max` em Atmosphere; encaixe do painel derivado passa a 1907px normal/2067px ampliado, com gatilhos e harnesses alinhados. Build viva `bE8tTNiqUx3rZ6z5LYssq`, origem `/root/.cache/gaucho-desktop-width-20261111/source` (**preservar**), backup `/root/.cache/gaucho-deploy/20261112T025143Z/next-before`. Substitui a build de imagens abaixo, mantendo a migração 2.6. 1.264 testes e cinco suítes Chrome aprovadas; somente chatgpt.service reiniciado, dados e ditado preservados. Sem commit/push.

- Publicado em 2026-11-11: chat usa `gpt-image-2.6-sunburst`; capas Pulse, Descobrir e SoundCase usam `gpt-image-2.6-flare`. Responses API e qualidades preservadas. Fallback Pulse força a ferramenta com Luna `low` e registra aviso em `error` se não vier imagem, preservando texto concluído; cartão existente exibe o aviso. Build viva `SJuHAhDn5K8K76Cyqw_Q-`, origem `/root/.cache/gaucho-image-26-20261111/source` (**preservar**), backup `/root/.cache/gaucho-deploy/20261112T023130Z/next-before`. Substitui a build de layout abaixo. 1.264 testes, tipos, lint, build, quatro gerações reais sintéticas e Chrome público desktop/mobile aprovados. Histórico sem capa e rotinas pausadas preservados; sem commit/push. Evidências no BACKLOG e diário.

- Publicado em 2026-11-10: revisão de layout corrigiu largura do editor mobile (seletor Atmosphere prevalece sobre fit-content), acompanhamento do cartão direito ao expandir no Descobrir embutido e encaixe do painel ampliado. Normal encaixa desde 1773 px; ampliado desde 1933 px, derivados em `lib/layout/breakpoints.ts`. `.gc-context-floating` só é aplicada quando o estado JS exige flutuação; não duplicar o corte em uma media query CSS. O aside permanece montado ao alternar. Build viva `O9dclP3abTxpSM7cm-uNL`, origem `/root/.cache/gaucho-layout-review-20261110/source` (**preservar**), backup `/root/.cache/gaucho-deploy/20261110T220108Z/next-before`. Substitui a build de 09/11 abaixo; evidências no BACKLOG e diário. Código ainda sem commit/push nesta rodada.

- Publicado em 2026-11-09: o miolo do painel operacional e a coluna do chat respondem ao próprio espaço. `ContextPanelV2` é o container `gc-panel` e `.gc-chat-column` o `gc-chat`; os variants nomeados `panel-cozy` (30rem), `panel-wide` (38.75rem) e `chat-wide` (50rem) moram em `app/globals.css` e são o lugar único dos cortes. Regra para código novo: dimensão de conteúdo dentro do painel ou da coluna usa esses variants; `md:` fica para densidade toque × mouse. Larguras de thread, balões e composer têm dono único no tema Atmosphere (CSS sem camada), não em utilitários. `content-visibility` nas mensagens foi medido e descartado (BACKLOG). Build viva `AI1H1D_FOemEZxZr6ZbWA`, origem `/root/worktrees/gaucho-container-queries` (preservar), backup `/root/.cache/gaucho-deploy/20261110T011540Z/next-before`. Plano em `docs/plans/2026-11-09-container-queries-painel.md`.
- Ajuste de largura publicado (2026-10-24): até 1280 px inclusive o painel direito usa gaveta sobreposta de até 500 px; a lateral fixa entra em 1281 px com 500 px normal/640 px ampliado, sem crescimento adicional em 1536 px ou telas 3440/6880. A transição desmonta e oculta imediatamente a gaveta/overlay para não duplicar o painel durante o redimensionamento. Faixa mobile inclui Descobrir entre Pulse e Notas, com alvos de pelo menos 44 px. Cabeçalho/boas-vindas respondem ao espaço disponível no chat; painel mantém a abertura ao redimensionar. Build viva `3J21jZ5MCLYeOKGSR5bqL`, origem `/root/worktrees/gaucho-panel-width` (preservar), backup `/root/.cache/gaucho-deploy/20261024T172502Z/next-before`. DeepSeek max preservado no runtime e low no código versionado. Detalhes em BACKLOG, diário e plano de largura.

- Consolidação Git de 2026-10-24: o código local foi preservado para versionamento, incluindo DeepSeek `low`. A última publicação registrada mantém DeepSeek `max`; sincronizar o Git não publica esse ajuste. Estado do envio e evidências em `BACKLOG.md` e `docs/DIARIO-AGENTS.md`.

- Refinamento do gesto mobile publicado em 2026-10-21: feedback começa somente após 450 ms e menu abre aos 900 ms. `contextmenu` gerado pelo toque não antecipa o prazo; arrasto/cancelamento limpam ambos os temporizadores. Clique direito desktop e botão de ações preservados.

- Mobile revisado e publicado em 2026-10-21: campos editáveis com 16 px, zoom manual preservado, teclado detectado com foco/escala e shell acompanhando offset visual + rolagem da página. Reedição tem altura limitada, rolagem interna, ações acessíveis e Enter para quebra de linha no celular; composer principal fica oculto durante a edição mobile, e o acompanhamento automático do fim da conversa pausa enquanto existir editor aberto. Geração ocupada bloqueia reenviar sem descartar o rascunho. Segurar tolera 10 px, cancela em touchcancel/rolagem/desmontagem e tem feedback visual com respeito a movimento reduzido. A build mobile preserva DeepSeek `max` da produção anterior; o WIP `low` no checkout continua pendente e não foi publicado nesta rodada.

- Integração Anthropic publicada em 2026-10-15: chat padrão oferece `claude-sonnet-5-5` e `claude-opus-5-5`, `medium` inicial e teto `high`, web search/fetch, imagens de entrada e memória do Gaúcho. Astra/Gemini saem somente das escolhas do chat; preferências antigas do chat passam a Luna `medium`, mantendo históricos. Astra permanece no Studio/Pulse. Documento com Claude cai para Luna `medium`; Deepsearch/Quiz preservados. Credencial privada em `/etc/chatgpt/anthropic.env`, referenciada pelo `.bashrc`; drop-in 50-anthropic instalado e carregado pelo serviço. A chave válida veio de `CLAUDE_KEY` no shell do servidor antigo, por indicação de Anders; Models API confirmou ambos IDs com HTTP 200.

- Host principal do Gaúcho Chat: `sonaris.us/chat`, serviço local `chatgpt.service` na porta 3040. Pulse/SoundCase/Discover executam somente no novo; os agendadores do antigo estão desabilitados, com o chat antigo mantido disponível. Estado e backups do corte de 2026-10-11 em `BACKLOG.md` e `docs/INFRASTRUCTURE.md`. Neste host, o cookie/proxy ficam no snippet `/etc/apache2/snippets/chat.conf`; o vhost citado no aviso histórico acima pertence ao antigo.
- Modelo padrão do chat: `gpt-6-luna` com reasoning `medium` e modo `standard` (persistência v2 migrou o `low` antigo uma vez); Astra mantém reasoning/verbosity `medium` fixos. Sol é `gpt-6.1-sol` (sem effort `none`) e Luna `gpt-6-luna`; `gpt-6-sol`, Terra e 5.6 Luna são compatibilidade de leitura. `gpt-5.6-sol` voltou como modelo próprio, com modo Pro. Grok saiu dos modelos de texto em 2026-10-13: `grok-4.7` e `gpt-5.4-mini` resolvem para Luna e a chave xAI ficou só para voz. DeepSeek é `deepseek-flash` (V4.1 Flash, só texto), com `deepseek-v4-pro` como alias. Históricos não são reescritos.
- Shell ativo: `GauchoChatShellV2` / `WorkspaceFrameV2` — redesign completo (S0-S12)
- Publicado em 2026-10-24: Descobrir IA integra o painel operacional: Pulse · Descobrir · Notas · Rotinas. A lateral não tem mais o atalho; a paleta seleciona a nova aba. `DiscoverFeed embedded` usa cartões compactos no estilo Pulse, rolagem própria e expansão no lugar. Ampliar/reduzir o painel desktop mantém leitura/player; trocar aba ou fechar desmonta o feed e encerra áudio. Mobile e paisagem curta com toque mantêm tela cheia; tablet segue o painel existente. `/discover`, APIs, curadoria e TTS preservados. Build da publicação inicial `b4ktfW70_c06rmYJTV40E`, origem `/root/.cache/gaucho-discover-context-deploy/source` (preservar), com DeepSeek `max` da produção anterior; o código versionado `low` permanece preservado no checkout. A publicação de largura acima a substitui como versão viva.
- Página separada `/studio`: `GauchoStudioShell` Python-only sobre o workspace do servidor (sandbox systemd + step-up auth); console interativo com stdin (`run/stdin`, eco `command` no SSE, flush parcial de prompt em 150 ms); painéis redimensionáveis (`useStudioLayout`, `gaucho-studio:layout:v1`); preview de markdown em arquivos `.md` (`Código/Dividido/Preview`, `StudioMarkdownPreview` reusando o pipeline do chat, desde 2026-08-13); terminal PTY na jail (bash via `node-pty` + `systemd-run --pty`, xterm.js em view alternável do workbench com Ctrl+`, 1 sessão com idle-kill 30 min e reanexo com replay, desde 2026-08-13); notebook `.ipynb` (view de células no lugar do editor, ipykernel real na jail + helper `jupyter_client` fora dela, nbformat v4 com outputs texto+PNG persistidos, FIM ciente das células anteriores, 1 kernel com idle-kill 30 min, desde 2026-08-13); localStorage guarda só prefs/assistente (snapshot v2); modo Local TS/JS removido em 2026-08-12
- Página `/discover` reúne notícias recentes de IA em cards com capa, narrativa expandida, fontes, assuntos preferidos e TTS Grok/Orion sob demanda, sem Realtime. Studio e Descobrir convivem nos atalhos, com workspace preservado. A curadoria usa `gpt-6.1-sol` em reasoning `medium` e verbosity `high`, exige 6–9 parágrafos substanciais e mantém backup privado para reescritas controladas. O timer verifica diariamente às 08h BRT; o app executa a cada dois dias civis, com interruptor persistente de pausa e previsão na página. Busca manual independe da pausa.
- O assistente contextual do Studio segue somente-leitura: o painel lateral pode usar busca web e preserva status/citações; a assistência por célula permanece sem tools. OpenAI mantém defaults de reasoning/verbosity; Grok força `medium`, omite verbosity e usa `web_search`.
- Sistema visual padrão: Atmosphere Glass — Midnight Glass no dark e Daybreak no light. Desde 27/11/2026 o dark usa a paleta Grafite (ardósia de croma baixo, no lugar do Abyssal Ocean e do índigo do shell); `app/globals.visual.test.ts` trava croma, matiz, separação dos balões e brilho do orbe por propriedade, não por hex
- Tokens de cor Shadcn/`--gc-*` globais em `app/globals.css` para alcançar portals Radix; geometria e ambientação escopadas a `.gc-atmosphere-shell`
- Preview de artefatos via `ArtifactPreviewSheet`; painel lateral focado em atividade e notas
- Command palette cmd+k (`CommandPalette` + `cmdk`)
- Quick actions nos balões do assistente (`QuickActionsBar`)
- Toolbar de seleção de texto estilo Notion (`SelectionToolbar` + `useTextSelection`)
- Export dropdown com Markdown/JSON/PDF/Clipboard (`ExportDropdown` + `useExport`)
- NotesContext para bridge texto→notas (`NotesProvider`)
- Primitivos de animação framer-motion em `components/motion/`
- `MessageBubble` usa `motion.div` com `layout` (streaming suave); `AnimatePresence` no loop
- Chips do header conectados ao estado real (model, reasoning, responseMode)
- Aba Persona oferece um editor de instruções do chat com salvamento explícito, regras do sistema copiáveis e prévia por modo. Biografia e `contextAboutUser` têm autosave. Os campos legados `customSystemInstructions` e `responsePreferences` alimentam o texto inicial e os consumidores existentes.
- Memory tools (`remember_memory`, `search_memory`) ativas apenas em `responseMode="default"`; document/deepsearch/quiz seguem sem essas tools
- Gemini 3.8 Flash usa Interactions API stateless com thinking `low|medium|high`, Google Search e URL Context. Documento segue o chat e cai para Luna `medium` com DeepSeek/Gemini; Deepsearch Medium usa Luna `medium` e High Sol `high`; Quiz permanece OpenAI (`gpt-5.4`). Jobs Grok são executados no servidor e persistidos localmente, pois xAI não implementa `background=true`.
- Deepsearch/Documento devem seguir o protocolo de pesquisa profunda com neuro-storytelling estruturado: plano validado quando o pedido for aberto, fontes autoritativas, citacoes inline e prosa narrativa clara, sem tom gauchesco em conteudo de pesquisa
- `image_generation` ativa apenas no modo default; `web_search_preview` entra em modos não-quiz; `code_interpreter` é opt-in
- Breakpoints: `md=768`, `lg=1024 (sidebar)` e `CONTEXT_SIDEBAR_BREAKPOINT=1281` (painel contextual fixo; até 1280 inclusive permanece gaveta para preservar o espaço do chat). "Mobile" é `MOBILE_MEDIA_QUERY` em `lib/layout/breakpoints.ts`: largura ≤ 767 px **ou** paisagem curta com toque (altura ≤ 500 px e `pointer: coarse`, o iPhone deitado); o variant `md` do Tailwind é redefinido em `app/globals.css` com a mesma condição negada, e os blocos `@media` crus do mobile usam a lista equivalente. `useVisualViewport` (montado em `WorkspaceFrameV2`) grava `--gc-visual-viewport-height` e `data-keyboard-open` no `<html>` para o teclado do iOS encolher o shell em vez de empurrá-lo.
- Balões de assistente devem manter key estável por `message.id`; não incluir `artifact.id`
- `MessageStreamStatus`: `"streaming" | "completed" | "aborted" | "failed" | "interrupted"` — `aborted` = usuário cancelou, `interrupted` = conexão caiu/reload mid-stream, `failed` = erro de API

Se houver conflito entre o diário (`docs/DIARIO-AGENTS.md`) e este bloco, este bloco é a fonte mais recente.

## Invariantes

- Não trocar Responses API por Chat Completions no fluxo OpenAI.
- `hooks/useChat.ts` é o orquestrador do envio, streaming, background e persistência.
- Balões usam key estável `message.id`; não incluir `artifact.id`.
- `NEXT_PUBLIC_BASE_PATH=/chat` precisa permanecer alinhado entre Next, Apache, systemd e `apiUrl()`. O cookie usa `Path=/chat`; `ProxyPassReverseCookiePath / /chat` fica dentro de `<Location /chat>` (aviso acima).
- Somente `/api/calendar/events/confirm` escreve no Google; drafts são locais.
- Nunca resolver layout mobile com `transform: scale` (mobile-compact); usar tokens, breakpoints e classes do shell.
- **Este checkout é a produção.** `chatgpt.service` roda `npm start` sobre `.next` deste diretório: `npm run build` aqui equivale a deploy. Gates de build e medições rodam em cópia isolada (`git worktree` ou clone); build no checkout só como parte de deploy autorizado, seguido de `systemctl restart chatgpt.service` e health em `http://127.0.0.1:3040/chat/api/health` e `https://sonaris.us/chat/api/health`.

### Dados runtime privados

Arquivos como `data/conversations.json`, `data/persona.json`, `data/google-calendar-token.json`, `data/calendar-event-drafts.json` e `data/workspace-notes.json` sao dados runtime do Anders.

Nao modificar, limpar, resetar, formatar ou usar como fixture de teste salvo pedido explicito ou necessidade inevitavel. Para smoke tests, preferir mocks, rotas sem cookie, fixtures temporarias com cleanup garantido ou ambiente isolado.

## Processo local

### Escada de validação

Escolher validacao proporcional ao tipo de mudanca:

- Documentacao/processo: `git diff --check`.
- TypeScript, libs ou rotas sem UI: teste focado e `npx tsc --noEmit`.
- Fluxo principal, API ou storage: teste focado, `npm test`, `npx tsc --noEmit` e `npm run build`.
- Visual/frontend: validacao anterior e smoke/screenshot em browser quando viavel.
- Servico ou rota publica: consultar `/etc/apache2/APACHE.md`, reiniciar o servico aplicavel e checar health local/publico.

Se uma validacao ampla for pulada por motivo razoavel, registrar explicitamente no fechamento.

Antes de `pronta para revisão` valem as suítes completas do global (`npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`; Playwright inteiro quando tocou frontend), com o build fora do checkout de produção (Invariantes).

### Smoke tests e efeitos externos

Quando um smoke real puder criar dados persistidos, evento externo, nota, conversa, rascunho ou arquivo:

- Preferir teste sem efeito persistente quando suficiente.
- Se o smoke persistente for necessario, criar dado claramente temporario e remove-lo na mesma rodada.
- Se nao houver endpoint seguro de cleanup, nao criar dado real sem avisar; validar por teste automatizado/mocked e registrar a limitacao.

Implementar sempre nao significa criar efeito externo irreversivel. Quando a acao puder persistir dado real, chamar API externa, apagar dados ou mudar servico publico, implementar o caminho seguro: rascunho, mock, teste sem efeito, backup ou confirmacao explicita.

### Tooling

- Usar `rg` ou `rg --files` antes de buscas lentas.
- Usar leitura paralela apenas para comandos independentes de inspecao (`sed`, `rg`, `git status`, `git diff`, `ls`).
- Nao rodar comandos mutantes em paralelo.
- Para edicoes manuais, usar `apply_patch`.
- Antes de editar arquivo existente, ler o trecho relevante na sessao.
- Nao usar comandos destrutivos (`git reset`, `checkout --`, remocao ampla) sem pedido explicito.

### Documentos vivos

- `BACKLOG.md`: frentes, entregas, decisões acumuladas e dívida operacional; documento vivo de uma frente é atualizado durante o processo, com status atual.
- `docs/DIARIO-AGENTS.md`: memória operacional append-only, uma entrada ao fim de rodada significativa.
- Kickoff antigo é marcado como histórico quando não representa mais o estado atual.

### Pesquisa profunda e Deepsearch

Usar o protocolo de pesquisa profunda quando Anders pedir `deep research`, `deep dive`, `pesquisa profunda`, `investigacao a fundo`, relatorio amplo, explicacao tecnico-cientifica extensa ou cobertura completa de um tema. Nao usar para fato unico, definicao curta ou conversa casual.

Quando o pedido for curto ou aberto, primeiro construir um delineamento de especialista e validar com Anders antes de pesquisar: eixos tematicos, subperguntas, historico, estado da arte, debates, implicacoes praticas e pontos que um especialista nao deixaria passar. Se Anders ja trouxer um briefing detalhado, seguir direto para a pesquisa.

Preferir fontes primarias e autoritativas: artigos revisados por pares, revisoes sistematicas, orgaos oficiais, standards, documentacao primaria e consensos tecnicos. Para medicina, ciencia e tecnologia, cruzar alegacoes importantes em mais de uma fonte independente e explicitar incertezas ou divergencias reais. Blogs, opinioes e sites comerciais so entram quando o proprio tema exigir percepcao de usuarios/mercado ou quando nao houver fonte melhor.

Escrever como tutor narrativo: abrir com uma introducao antes dos subtitulos, usar `###` com subtitulos tematicos criativos, paragrafos curtos, voz ativa, analogias concretas logo apos conceitos dificeis e perguntas reflexivas pequenas para ajudar retencao. Usar **negrito** apenas na primeira aparicao de termos-chave. Evitar listas verticais no corpo do relatorio; usar tabelas apenas quando linhas e colunas realmente carregarem comparacao util.

Citacoes devem aparecer inline, em Markdown natural, logo apos a frase sustentada pela fonte. Nao criar secao final de referencias quando a resposta ja tem citacoes inline. Em pesquisas e relatorios, nao aplicar o tom gauchesco: a persona calorosa pode permanecer na conversa com Anders, mas o texto investigativo deve ser tecnico, claro e universal.

Se o relatorio passar de cerca de seis secoes tematicas ou Anders pedir formato exportavel, preferir gerar arquivo Markdown; oferecer PDF profissional quando houver caminho seguro no projeto para produzir o documento.

## Observações operacionais

- O repo remoto atual e `origin -> https://github.com/Anderson-Barcellos/CHATGPT.git`
- O branch principal rastreado e `main`
- Evitar sobrescrever mudancas locais nao relacionadas sem confirmar antes
- O painel operacional usa a aba principal `Pulse` para o feed de geracoes e a aba `Rotinas` para criar/pausar/executar/excluir recorrencias. Google Calendar pode permanecer no codigo como legado, mas novos fluxos recorrentes devem usar `/api/pulse/*`, `data/pulse-tasks.json`, `data/pulse-runs.json` e `chatgpt-pulse.timer`.
- Os balões do chat usam `MiniAudioPlayer` com Gemini TTS · Charon (`/api/tts/gemini`, WAV) como padrão e Gemini Live · Charon (`/api/tts/gemini/live`, MP3) como opção. Pulse e Descobrir oferecem os dois motores Gemini e continuam abrindo em Grok TTS · Orion (`/api/tts/xai`, MP3). O Gemini usa o perfil, a cadência e a expressividade definidos em Configurações → Voz. A geração começa ao tocar.
- Execuções do Pulse usam contexto pessoal enxuto. Cada rotina escolhe `gpt-6.1-sol` (default, reasoning `medium`), Astra, Luna ou `gpt-5.6-sol`, sempre pela OpenAI com verbosity `high` (Astra `medium`). Modelo/effort efetivos ficam gravados no run. Rotinas salvas com Grok/mini rodam no Luna e com 6 Sol/Terra no 6.1 Sol; imagens continuam OpenAI. Overrides operacionais permanecem respeitando os contratos do provider.
- SoundCase oferece OpenAI Realtime, Grok Realtime experimental (`grok-voice-latest`) e Gemini TTS · Charon para escuta, com as preferências Gemini compartilhadas com o chat. O TTS do arquivo final é independente e oferece Grok TTS, Gemini TTS · Charon e OpenAI TTS. A leitura Gemini é progressiva: o navegador pede o texto em partes e toca a primeira assim que chega. Novas preferências de arquivo começam em Grok TTS/Orion; preferências e versões antigas sem provedor usam OpenAI. Abrir o painel não inicia geração.
- QA em outra instância Next deve usar `GAUCHO_ISOLATED_RUNTIME=true`, dados sintéticos exclusivos e credenciais sintéticas explícitas. A flag desabilita o Studio real, sem dispensar auth ou locks. O boot recusa recursos compartilhados; novas sessões Studio são vinculadas ao serviço proprietário validado, sem cleanup por wildcard. Build e dados de teste continuam isolados; a flag não deve entrar no serviço principal.
