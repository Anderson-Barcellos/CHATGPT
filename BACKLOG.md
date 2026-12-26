# BACKLOG

## Gemini 3.8 Flash TTS contínuo nos balões — publicado em 26/12/2026 às 16h51 BRT

Build `NJah0o7gewajN8rfi-Ggh`, origem `/root/worktrees/gaucho-tts-fronteira-20261226` (preservar, base `411bfb3` com o estado da publicação anterior, sem commit). Backup de `W-3hDQzE_lc4sp8dmtQLd`: `/root/.cache/gaucho-deploy/20261226T195103Z/next-before`.

Substitui a aproximação fonética abaixo por pedido de Anders. Nos balões, Partes (padrão) e Contínuo (MP3) agora usam a mesma síntese do SoundCase, com a voz escolhida em Configurações → Voz. Charon da fronteira é o padrão. Pulse e Descobrir mantêm o Live. Conferência em primeiro plano concluída; segundo plano e tela bloqueada não comprovados. Evidências no diário.

## Sotaque do Gemini Live nos balões — publicado em 26/12/2026

Build `W-3hDQzE_lc4sp8dmtQLd`, origem `/root/worktrees/gaucho-live-fronteira-20261226` (preservar, base `411bfb3`, sem commit). Backup de `ij31IPGztdm1RmT4VJand`: `/root/.cache/gaucho-deploy/20261226T182414Z/next-before`.

Com Charon da fronteira selecionado, o Gemini 4 Live dos balões recebe a descrição fonética do remix e a direção da escuta Gemini TTS do SoundCase. A voz do Live continua Charon normal. Sem mudanças no TTS, no perfil Charon normal, no SoundCase, no Pulse ou no Descobrir. A semelhança de sotaque e entonação depende do ouvido de Anders. Amostras do mesmo texto em `/mnt/data/gaucho-fronteira-26`. Validações no diário.

## Gemini 4 Neon no Descobrir e Pulse e Prosa Cognitiva no Deepsearch — fechada em 20/12/2026

Plano aprovado em `docs/plans/2026-12-20-neon.md`. Publicada às 15h27 BRT a build `ij31IPGztdm1RmT4VJand` de `/root/worktrees/gaucho-neon-20261220` (preservar), base 245db4f com alterações da build FjzTCrWPf1naFq2WAb8YS. Backup em `/root/.cache/gaucho-deploy/20261220T182724Z/next-before`. Anders confirmou o fechamento e solicitou integrar e enviar à main o código publicado. A organização das worktrees ficou para depois.

Descobrir pesquisa e redige com Neon. Em Rotinas, o modelo pode ser escolhido na criação ou alterado no cartão. Sol 6.1 assume em falha do Neon, sem trocar a preferência. Prosa Cognitiva somente no Deepsearch Medium (5.000 palavras) e High (10.000), se houver evidência. Pedidos inspecionados no navegador, sem gerar os ensaios. Neon real nos dois fluxos; 14 cenários independentes e cinco modos, 1.523 testes, tipos, lint, build, oito suítes Chrome e QA dedicada aprovados. A sonda extra de velocidade do Live repetiu o timeout da versão de 19/12. Áudio em segundo plano segue sem prova. Evidência no diário e em `/root/.cache/gaucho-neon-20261220`.

**Dívida separada — primeira abertura sem arquivo de conversas.** No ambiente sintético vazio, duas chamadas concorrentes de `readDataFile("conversations.json", [])` podem tentar renomear o mesmo `.tmp` e uma retorna ENOENT. Reprodução isolada também no código de 19/12, anterior ao Neon, com uma leitura concluída e outra recusada. `lib/server/jsonFileStore.ts` permanece igual. Evidência: `/root/.cache/gaucho-neon-20261220/empty-qa-server.log`. QA do fluxo com conversa sintética pré-criada, sem mexer no runtime vivo.

## Gemini 4 Live, capas fotográficas e Sunburst 4K — publicada e pronta para revisão em 19/12/2026

Plano aprovado em `docs/plans/2026-12-19-voz-live-capas-imagens-4k.md`. Publicada às 12h16 BRT a build `FjzTCrWPf1naFq2WAb8YS`, de `/root/worktrees/gaucho-voz-imagens-20261219` (**preservar**), base `245db4f`. A anterior `TB85EeSjZ5A4AkiLUCM-V` está em `/root/.cache/gaucho-deploy/20261219T151618Z/next-before`. TTS, histórico e WIP preservados; sem commit, merge ou push. Evidências em `/root/.cache/gaucho-voz-imagens-20261219/`.

Anders posteriormente autorizou publicar ao fim da validação (19/12), após informado da diferença de velocidade e da repetição observada no Live. A autorização é de deploy do Gaúcho Chat; não inclui commit, merge ou push.

- Candidata `FjzTCrWPf1naFq2WAb8YS`: 1.511 testes em 259 arquivos, typegen, TypeScript, lint e build de 51 páginas (`gates-finais.log`, saída 0).
- Sunburst real produziu PNG 3840 × 2160 com 15.212.706 bytes e duas prévias. O Next truncava o PUT do snapshot em 10 MiB, e o parse antigo podia retornar sucesso sem persistir. O detalhe da conversa autentica na rota, preserva a CSP e recebe JSON até 128 MiB; as demais rotas não mudaram. A sonda direta gravou 20.283.774 bytes e releu a mesma imagem. O Chrome baixou e reabriu o PNG byte por byte, comprovado pelo hash. A repetição local dos eventos grandes precisou de mais que os 30 s da primeira sonda; a reexecução instrumentada isolou o salvamento e os mocks de sugestões de memória.
- Flare real: capa Pulse 1672 × 941 e Descobrir 1536 × 1024, ambas conferidas nos cartões em 1440 e 390 px. Testes focados cobrem a direção fotográfica, inclusive na chamada principal do Pulse, fallback e aviso. As capas foram geradas uma vez cada; o reteste usou as mesmas respostas (`qa-capas-final.log`).
- Gemini 4 Live · Charon em pt-BR: controles reais aprovados no Chrome em 1440 e 390 px, incluindo pausa, geração durante a pausa, avanço/volta, download e descarte. A sonda dos dois parágrafos produziu 38,8 s em 40,6 s; o benchmark anterior de gerar 40 s em 30 s falhou (`live-first.log`). Na transcrição de conferência, a leitura desktop manteve o texto e a móvel repetiu quatro palavras finais, sem corte observado. Aceite do sotaque e da velocidade com Anders; tela bloqueada não verificada.
- Oito suítes Chrome de regressão com saída 0; a sonda de TTS em aba oculta/minimizada não comprovou áudio (0/2 em cada). Publicação e conferência pública com saída 0 (`operacao.log`): saúde 200 local/pública, anônimo 401 com CSP, rota pública recebeu 11 MiB de JSON válido sem gravação e recusou truncado com 400; Tuning 4K e marcador do Live conferidos em 1440/390 px com história sintética. Só `chatgpt.service` reiniciado; agendadores restaurados, ditado com mesmo PID e hashes dos JSONs de runtime iguais.

## Fluidez, integridade e recuperação da onda — publicada e pronta para revisão em 19/12/2026

Publicada em 19/12/2026 às 02h23 BRT a build `TB85EeSjZ5A4AkiLUCM-V` em `sonaris.us/chat`. Preservar a origem `/root/worktrees/gaucho-fluidez-20261219` (base `de43cbc`, ajustes sem commit) e o backup da anterior `zpseQd2tjy5FdL9X_v25n` em `/root/.cache/gaucho-deploy/20261219T052328Z/next-before`. Oito suítes Chrome aprovadas (`regression.log`). Saúde local e pública 200, conversas sem autenticação 401. Conferidos os arquivos públicos da onda, o fluxo em 1440 e 390 px e três perfis de configuração. Somente `chatgpt.service` reiniciado. Não houve chamada paga. Áudio em aba oculta ou janela minimizada não comprovado no Xvfb, com controles em primeiro plano aprovados. Fechamento com Anders.

Plano aprovado em `docs/plans/2026-12-19-fluidez-integridade-onda.md`. O envio aguarda o histórico confirmado; falha, cancelamento e troca preservam o rascunho. Recuperadas a onda de palavras, as ações rápidas e a identificação da voz e do perfil de leitura. Evidências em `/root/.cache/gaucho-fluidez-20261219`.

Versionamento autorizado após a publicação: a atualização da main parte de `de43cbc` e incorpora o código da build acima, sem novo deploy. A worktree que originou a build e o checkout servido foram preservados.

O aceite independente reproduziu na base o envio antes do histórico confirmado, a perda de rascunho em falha/troca, links literais e a ausência do perfil no player. Vermelhos em `red.log`, `actions-mounted-red.log`, `timing-red.log` e `aceite/base*.json`. A gravação de 16/12 foi medida novamente: 566,7 ms de mediana em 80 palavras. A primeira execução geral aplicou o prefixo da build aos testes; PDF e xAI esperam a raiz. Os dois passaram no ambiente de teste sem prefixo, sem editar seus contratos.

Na primeira candidata, o Chrome com capturas teve variação de quadros (até 867 ms sem amostra em uma execução). O controle sem captura intermediária passou no desktop; na VM, a conferência dos oito casos com `--disable-gpu` preservou capturas e asserções (64/64, prévia retomada após interrupções no login). O roteiro de ordem passou a medir o parágrafo de resposta, e não a mensagem do painel de raciocínio. O fluxo integrado revelou ainda que, após o conteúdo encolher, um evento de rolagem atrasado podia interromper o acompanhamento. Teste de regressão: esperava 760 px e ficou em 640 px; depois da correção 4/4 (`follow-red.log`, `follow-green.log`).

Comparação no Chrome com o mesmo roteiro sintético (`bench.cjs`, `comparison.log`). A leitura do histórico espera 250 ms, as duas buscas de memória 200 ms cada, a gravação 125 ms e o modelo 150 ms. Uma observação por versão em cada caminho, com amostragem do DOM a cada 20 ms. Não mede a latência do provedor real.

| Origem | Abrir sem cache / voltar com cache (ms) | Enviar: chamar modelo / texto no DOM (ms) | Refazer: chamar modelo / texto no DOM (ms) |
|---|---:|---:|---:|
| 16/12 | 350 / 351 | 600 / 819 | 410 / 602 |
| 18/12 | 263 / 24 | 328 / 509 | 207 / 396 |
| 19/12 | 285 / 23 | 206 / 388 | 211 / 404 |

O ganho no envio comum vem da sobreposição da primeira gravação às duas consultas. A volta com cache e o Refazer mantiveram tempos próximos aos de 18/12; a primeira abertura continua dependendo da leitura. Aceite de erro de atualização, cancelamento, nova tentativa manual, arquivo, modo e troca: `controle.log`, saída 0.

Na segunda candidata, o acompanhamento em rajadas de 25 parágrafos deixou uma linha legível 44 px abaixo da janela em um quadro. O passo de 28% deixava 165,6 px para trás ao crescer 230 px. Limitada a defasagem à faixa de acompanhamento já existente (80 px), sem mudar a leitura manual (`burst-red.log` e `burst-green.log`). O teste independente passou a ler a posição no evento da roda, pois o texto avançava durante a captura anterior. Mesmos limites e verificações. No Chrome sem janela, a distribuição das durações da onda ainda variava em desktop; controle com janela no Xvfb 12/12, mantendo medições e capturas.

Build candidata `TB85EeSjZ5A4AkiLUCM-V`: `gates6.log`, saída 0 (86 focados, typegen, tsc, lint, 1.499/1.499 em 259 arquivos e build com prefixo /chat, 51/51 páginas). Três avisos do Turbopack: `process.exit` no Edge e dois rastreamentos de arquivos pelo Studio. Aceite independente e repetição no Chrome 158 com janela Xvfb: 80/80 em cada (`aceite/release*.json` e `aceite/confere*.json`); mediana de 10% a 90% em desktop 517 ms nas duas, celular 566/567 ms. Sem inversões. Primeira à centésima em 3,85–4,02 s. Roda e retorno sem perda de posição. `qa-main.log` saída 0: anexos, modos, falha, repetição manual, fila curta e longa (última das 500 aos 5.321 ms), pausa, movimento reduzido, seleção, persistência SQLite antes do fim visual, cópia, reload, Refazer, Markdown, KaTeX e Mermaid. Histórico e APIs externas sintéticos nos cenários de interface, armazenamento real isolado no teste integrado.

## Performance no chat, Onda Orgânica O(1) e aba Tempo repaginada — publicada em 18/12/2026

Publicada às 16h35 BRT a build `zpseQd2tjy5FdL9X_v25n` (antes: `H02jCaAoCkyewy3ZFxVUf`) a partir da worktree isolada `/root/worktrees/gaucho-perf-onda-tempo` (**preservar** — a `.next` viva referencia este caminho), branch `feat/perf-onda-tempo` enviada à `origin/main`. Backup da anterior em `/root/.cache/gaucho-deploy/20261218T193459Z/next-before`. Drop-in `/etc/systemd/system/chatgpt.service.d/60-memory.conf` instalado (`NODE_OPTIONS=--max-old-space-size=4096`); somente `chatgpt.service` reiniciado.

- **Performance e fim do freeze no Refazer:** `sendMessage`/`editAndResend` estabilizados sem depender de `isLoading`/`isRecovering`; remoção de `editDisabled={isLoading}` e `layout="position"` dos balões históricos; `React.memo` + `useMemo` em `MessageContent`, `ChatMarkdown` e `CodeBlock`; buscas de memória (`memory/search` + `memory/personal`) em paralelo com `Promise.all` + `AbortSignal` + cache LRU compartilhado de embeddings (`lib/server/memory/embeddingCache.ts`) + singleton LanceDB; feedback imediato `"Refazendo resposta… histórico anterior protegido"` (177 ms no Chrome) mantendo rollback integral; `GET /api/conversations?summary=1` (redução >90–99%), cache RAM por `stat` em `jsonFileStore.ts` com escrita compacta e índice `O(1)` por ID + hidratação React Query na troca de conversas.
- **Onda Orgânica O(1) sem cursor:** `markdownBlockSplitter.ts` (blocos fechados memoizados + `remendInlineMarkdown` no bloco ativo) + `WaveStore` (`useSyncExternalStore` por intervalo `[start, end)` com zero re-renders em blocos já revelados) + streaming de código leve sem Prism por linha + fade sedoso (`opacity` + micro-blur `2.5px → 0`, `cubic-bezier(0.16, 1, 0.3, 1)`) e entrada suave em blocos estruturais + `QuickActionsBar` sincronizada ao fim visual + auto-scroll amortecido + `ReasoningPanel` com colapso animado.
- **Aba Tempo repaginada:** destravados todos os sensores homologados da Defesa Civil RS (sensação, umidade/tendência, pressão/tendência, vento/rajadas/direção, chuva acumulada 1h/24h/48h/7d, cota e alerta de inundação de rio); Open-Meteo enriquecido + IQA best-effort + `Leitura do Sol` contextualizada; paisagens `gpt-image-2.6-flare` em `quality: "high"` `1536x1024` com crop panorâmico `1440×640`, prompts curados por região do RS, fallback intra-região, atmosfera sutil e botão discreto de regeneração (`force: true`); layout bento responsivo com `@container gc-panel`, gráfico 24h multi-métrica (Temp/Chuva/Vento/UV), 7 dias com barra térmica expansível e cidades favoritas persistidas.
- **Validação:** 1.487/1.487 testes Vitest (259 arquivos), `tsc --noEmit`, `eslint` (0 erros/warnings), build Next.js `/chat` (51/51 páginas), QA Playwright dedicado e 17 viewports de `qa-chat-column.mjs` aprovados (`TEST_LOGS.md`). Saúde local e pública 200, acesso anônimo 401 e `data/*.json` intactos por SHA-256.

## Voz e perfil na caixinha do chat — pronta para revisão em 16/12/2026

Anders escolheu manter o Gemini Live à direita e identificar a voz e o perfil reais na caixinha sob a resposta. O botão circulado no SoundCase reproduz o MP3 final. Os metadados do exemplo coincidem com os ajustes padrão do Gemini TTS à esquerda, Charon da fronteira e Causo de roda de mate. O Live usa Charon normal. A experiência com outra direção de voz foi descartada após duas amostras autorizadas, sem publicação.

Publicada às 11h50 BRT em `srv1927271` a build `H02jCaAoCkyewy3ZFxVUf` da worktree isolada `/root/worktrees/gaucho-perfil-chat-20261216` (preservar), base `6eab5fe`. Backup em `/root/.cache/gaucho-deploy/20261216T145038Z/next-before`. A indicação acompanha as preferências antes de tocar e mantém os ajustes usados enquanto o áudio está disponível. A ajuda em Configurações → Voz explica o padrão e a voz do Live. Motores e comportamento do SoundCase preservados. Passaram 1.480 testes, oito suítes Chrome e a conferência pública. Áudio em segundo plano continua sem comprovação no ambiente de teste. Evidências no diário e em `/root/.cache/gaucho-perfil-chat-20261216`. Sem commit ou push desta mudança.

## Onda contínua no chat — fechada em 16/12/2026

Publicada às 11h09 BRT a build `PW7SrRk_R3M0T09aug6zp` da worktree isolada `/root/worktrees/gaucho-onda-20261216` (preservar), base `7ad4628`. Anterior `rZWLaJg_o8Ai-8bifqcI_` em `/root/.cache/gaucho-deploy/20261216T140903Z/next-before`. Plano em `docs/plans/2026-12-16-onda-continua.md`. O balão revela palavras com 220 ms de fade, desacelera nas oito últimas e respeita quem sobe para ler. O Studio mantém o cursor. O salvamento independe da apresentação.

Corrigidas as inversões de opacidade identificadas por Anders na prévia. Zero inversões em 148.307 comparações nas duas rodadas no Chrome. Passaram os 1.478 testes, tipos, lint, build, oito suítes Playwright e a conferência pública em 1440 e 390 px. Saúde local e pública 200. Conversas anônimas 401. Evidências em `/root/.cache/gaucho-onda-20261216` e detalhes no diário.

## Causo como padrão, versionamento e faxina de worktrees — 16/12/2026

Causo de roda de mate virou o jeito de ler padrão do Gemini TTS, do Live e do SoundCase (commit `179b22e`). Ajustes salvos passam para a chave `gaucho:gemini-tts:v2` e entram uma vez no causo, mantendo voz, ritmo e expressividade. A Fronteira Técnica continua selecionável. O pendente da main (cuia original, aba Tempo, revisão de 13/12) foi versionado por frente em `eb195d8`..`505a6ae` e enviado para `origin/main` junto com os quatro commits retidos desde 30/11. Build `rZWLaJg_o8Ai-8bifqcI_` publicada às 09h13 BRT por `scripts/deploy.sh`, com 1.463 testes, tsc, lint e build nos gates. Origem `/root/.cache/gaucho-deploy/20261216T121318Z/build` (não apagar), anterior em `next-before` no mesmo diretório. Saúde local e pública 200, conversas anônimas 401.

As 22 worktrees (`/root/worktrees/gaucho-*` e duas do Codex) e 17 branches locais saíram, todas com HEAD contido na main. Os diffs sem commit das 13 sujas, incluindo a cuia 3D nunca publicada, ficaram em `/root/backups/gaucho-worktrees-20261216` (`<nome>.diff`, `<nome>.untracked.tgz`, `<nome>.head`). As menções a "preservar" worktree no AGENTS.md e neste arquivo são histórico: os backups `next-before` anteriores que apontavam para elas já não servem para rollback.

## Revisão do chat — publicada e pronta para revisão em 13/12/2026

Anders escolheu corrigir os bugs e fazer ajustes pontuais de React e interface, mantendo o desenho atual. A edição e a regeneração preservam o histórico em caso de recusa ou interrupção do streaming. Rascunhos com modo e arquivos ficam na memória da página por conversa. Continuar e Encurtar enviam só o comando. A paleta usa os modelos visíveis, o trilho acompanha as fixadas e o painel ganhou espaço em paisagem. A busca global, as pastas e a proposta de uma nova geração ficaram fora desta rodada.

Build `vSZ7q33B4Npt1EhM8GLsT` publicada às 21h53 BRT. Passaram 1.460 testes, tipos, lint, build, oito suítes do projeto e oito cenários independentes repetidos pelo principal. Chrome e SQLite isolados confirmaram quatro mensagens após a tentativa recusada, novo envio e recarga. A altura acima do conteúdo do painel em 956 × 440 caiu de 174 para 57 px. Em 17 tamanhos a geometria do chat coincidiu com a anterior. Áudio em segundo plano continua sem comprovação. Evidências em `/root/.cache/gaucho-revisao-20261213`. Sem commit ou push.

## Aba Tempo regional — publicada e pronta para revisão em 10/12/2026

Plano aprovado em `docs/plans/2026-12-10-tempo-regional.md`. Base publicada `5dhofY4arkP8LSIvkxVTL`, candidata em `/root/worktrees/gaucho-tempo-regional`. Candidata `9yqcMB1neWEKZ1RPYIL2B` com 1.444 testes, tipos, lint e build aprovados. Aceite independente de 10 casos HTTP e seis cenários Chrome, reexecutado pelo principal. A estação em Lajeado, a arte real do Flare e o reuso no navegador passaram no preview. Oito suítes de regressão aprovadas. Publicada às 09h21 BRT com saúde local e pública 200. Chrome público mostrou 29,8 °C da estação Arroio do Meio/Lajeado às 09h15 e reutilizou a imagem de garoa na segunda abertura. A build anterior está em `/root/.cache/gaucho-deploy/20261210T122118Z/next-before`. Evidências em `/root/.cache/gaucho-tempo-regional/evidence`.

## Aba Tempo — publicada e pronta para revisão em 08/12/2026

Publicada em 08/12/2026 às 17h01 BRT a build `5dhofY4arkP8LSIvkxVTL`, da worktree `/root/worktrees/gaucho-tempo-localidade` (preservar). A aba Tempo mostra município e região da posição do GPS. A identificação é independente da previsão e da busca manual. Backup da anterior em `/root/.cache/gaucho-deploy/20261208T200132Z/next-before`. Chrome público confirmou **Uruguaiana, RS** com a posição emulada. Evidências em `/root/.cache/gaucho-tempo-localidade/evidence`.

Publicada em 08/12/2026 às 16h42 BRT a build `sHH6ky__HDvgsBqlwVCze`, da worktree `/root/worktrees/gaucho-tempo` (preservar). A aba Tempo, entre Descobrir e Notas, reúne previsão local do Open-Meteo/WeatherNext 3 e interpretação sob demanda pelo GPT-6.2 Sol. A navegação móvel inclui o atalho Tempo. Backup da anterior em `/root/.cache/gaucho-deploy/20261208T194243Z/next-before`.

Localização do navegador ou busca por cidade, 24 horas interativas, sete dias e faixa de temperatura do ensemble. Em Chrome, as consultas real e sintética passaram em 320, 390 e 1440 px. No fluxo público autenticado, GPS permitido, forecast com 24 horas e sete dias e leitura real do Sol. Plano em `docs/plans/2026-12-08-aba-tempo.md`; comandos e evidências em `/root/.cache/gaucho-tempo/evidence`.

## Cuia original sem quadradinho — publicada em 01/12/2026

Às 18h56 BRT, a build `fP9Q-4O0SvIOGs4L9xkKl` restaurou o desenho de `a52dd55` com o halo, as órbitas e a transparência originais. A splash e as boas-vindas continuam com a flutuação de seis segundos. O navegador e a PWA recebem a mesma arte. Fonte preservada em `/root/worktrees/gaucho-cuia-original` e evidências em `/root/.cache/gaucho-cuia-original/evidence`. A aparência no ícone instalado em aparelho físico segue sem verificação.

## Balões do chat com Gemini TTS e Gemini Live — publicada em 30/11/2026

Às 19h36 BRT, a build `yNOTuKmwJ6wI3o1AJR4pB` (commit `960c0e4`) publicou o seletor dos balões com Gemini TTS · Charon como padrão e Gemini Live · Charon como opção. Pulse e Descobrir continuam abrindo em Grok TTS · Orion. A cuia, já publicada no mesmo dia, entrou na `main` junto com o ajuste. O backup da cuia está em `/root/.cache/gaucho-deploy/20261130T223608Z/next-before`.

Às 19h43 BRT, a build `kbINlhQAI8jTJY96UUfO2` (commit `6bddc3a`) corrigiu a limpeza da fonte inicial de áudio que podia desarmar o Live no desktop. Preservar a origem `/root/.codex/worktrees/gaucho-audio-prime-guard/CHATGPT` e o backup da build das 19h36 em `/root/.cache/gaucho-deploy/20261130T224319Z/next-before`. Evidências em `/root/.cache/gaucho-chat-gemini-player`.

## Cuia como ícone do Gaúcho Chat — publicada em 30/11/2026

Às 18h44 BRT, com aprovação de Anders, a build `7iidP93gIkck5EyGKp8CG` entrou em produção por `scripts/deploy.sh --from /root/worktrees/gaucho-cuia`. Preservar a worktree de origem. O código da cuia foi versionado no commit `312e6f0`. A build anterior `IkbICbQAgkmxJMIAt18yF` está em `/root/.cache/gaucho-deploy/20261130T214415Z/next-before`.

O SVG da cuia aparece sem moldura no layout e na splash. A mesma arte gera o favicon ICO e os PNGs transparentes do manifesto e do Apple Touch Icon. O Chrome público confirmou login, autenticação, splash e conversas em 1440×900 e 390×844 com uma conversa sintética. Saúde local e pública 200, API de conversas anônima 401 e ícones públicos iguais à candidata. Evidências em `/root/.cache/gaucho-cuia/evidence`. O ícone da PWA instalada em aparelho físico segue por conferir.

## Gemini Live · leitura contínua no mini-player — publicada em 29/11/2026

**Publicada em 29/11/2026 às 00h43 BRT** com autorização de Anders, que ouviu as amostras e aprovou: commit `f8da5f0`, `scripts/deploy.sh --from /root/worktrees/gaucho-gemini-live-leitura` (origem a **preservar**), build `IkbICbQAgkmxJMIAt18yF`, backup da `PGChF5j-6SEcndi54jApD` em `/root/.cache/gaucho-deploy/20261129T034334Z/next-before`. 1.433 testes, tsc, lint e build refeitos antes do commit; saúde local e pública 200, rotas anônimas 401, chunk público com "Gemini Live · Charon". Em aberto: primeira escuta real pelo Apache público e com tela bloqueada (depende de Anders no aparelho), custo por minuto do Live, número lido errado sem aviso, e leituras em andamento caem num restart do serviço.

### 2026-11-28 15:30 - Gemini Live como terceiro motor do mini-player

Context: Anders perguntou em 28/11/2026 se o Live permitia leitura contínua e pediu para ter as duas opções, o Gemini TTS dedicado e o Live. Sondas com o Google real mostraram que dá: o Live lê ao pé da letra, começa em menos de 1 s e gera a fala umas cinco vezes mais rápido do que ela dura.
Details: DECISÃO: terceiro botão "Gemini Live · Charon" no mini-player (chat, Pulse e Descobrir), com os mesmos controles do Gemini TTS; SoundCase fica de fora. DECISÃO: o servidor segura a sessão e devolve MP3 em fluxo, tocado pelo elemento de áudio nativo, para manter a leitura com tela bloqueada; áudio cru no navegador começaria antes, mas o sistema suspende. DECISÃO: MP3 a 128 kbps constantes (cerca de 1 MB por minuto, o mesmo arquivo serve para tocar e salvar), porque o Chrome só começa a tocar depois de uns 27 KB. DECISÃO: um parágrafo por turno, com 0,28 s de respiro entre eles (o do Pampa), e retomada automática quando o Live encerra o turno antes do fim. A voz é sempre o Charon pronto: todos os modelos Live recusam a voz remixada. Jeito de ler, cadência e expressividade vêm da preferência do Gemini TTS. Rotas `POST /api/tts/gemini/live`, `GET|DELETE /api/tts/gemini/live/[id]` e `GET .../status`; estado em memória no `chatgpt.service`, no máximo duas leituras em andamento. Arquivos: `lib/server/geminiLiveReading.ts`, `hooks/useGeminiLiveSpeech.ts`, `components/chat/MiniAudioPlayer.tsx`, `scripts/qa-gemini-live.mjs`. Verificação no TEST_LOGS.md.
Notes: o Live é modelo de conversa, não leitor. Três comportamentos medidos que o código trata e que não devem ser "simplificados" depois: (1) com vários parágrafos num turno, lê o primeiro e para; (2) `turnComplete` só chega no tempo da fala, o sinal de fim é `generationComplete`; (3) a transcrição às vezes traz o raciocínio do modelo no lugar da fala, então só vale como prova quando bate com o texto. Número lido errado e palavra trocada passam sem aviso. Um restart do serviço interrompe leituras em andamento. Amostras do Live em `/root/.cache/gaucho-gemini-live-sonda/live-charon-*.mp3`.

## Gemini TTS · voz da fronteira, MP3 e controles do player — publicada

**Voz da fronteira publicada em 28/11/2026 às 02h18 BRT** com autorização de Anders: commit `2098ce3`, `scripts/deploy.sh --from /root/worktrees/gaucho-gemini-voz` (origem a **preservar**), build `PGChF5j-6SEcndi54jApD`. **MP3 publicado às 02h04 BRT**: commit `4ba82c8`, build `wJtZUa50ElzO2uHHUjbfW`. Saúde local e pública 200, rotas anônimas 401, chunk público com "Charon da fronteira". Push feito por Anders em 28/11 (`origin/main` em `4ad0d03`). Em aberto: Anders ouvir leitura longa e trecho científico na voz nova; decidir se apaga as candidatas A, C e D.


**Publicada em 28/11/2026 às 00h13 BRT** com autorização de Anders: commit `2b30a9a` (fast-forward na `main`), `scripts/deploy.sh --from /root/worktrees/gaucho-gemini-player` (origem a **preservar**), build `bqYxQp7T8wGJ-NrUAgo3S`, backup da `-pYNHBig_t4TeO3qzHYP5` em `/root/.cache/gaucho-deploy/20261128T031307Z/next-before`. Saúde local e pública 200, rota anônima 401, chunk público com os controles. Anders confirmou no aparelho que a leitura Gemini segue com a tela desligada, o que fecha a pendência da entrega de 27/11. Segue aberto: voz remixada (depende de Anders liberar a chave do serviço) e salvar em MP3.

### 2026-11-28 02:25 - Voz da fronteira (candidata B) e jeitos de ler implementados

Context: Anders escolheu a B em 28/11 e autorizou publicar. A B (`voice_a6u4o3bndd47`) é remix do Charon, então os rótulos "Gemini TTS · Charon" seguem valendo.
Details: DECISÃO: a voz da fronteira é o padrão, inclusive para preferências já salvas sem o campo; o Charon normal fica como opção com voz e direção idênticas às de antes (texto fixado em teste). Dois jeitos de ler em Configurações → Voz: Fronteira Técnica e Causo de roda de mate. Na voz da fronteira a direção tem uma frase e cadência/expressividade só entram fora do padrão; no Charon normal o causo usa o preset "Campanha Narrativa" do Pampa. SoundCase: `geminiVoice` e `geminiPersona` no pedido e no snapshot; versão antiga sem os campos retoma no Charon normal e mantém o hash. 1.384 testes, tsc, lint, build `PGChF5j-6SEcndi54jApD`, sete sondas Chrome e prova real com o Google (TEST_LOGS.md).
Notes: as candidatas A, C e D seguem guardadas no projeto Google e vencem sozinhas em 28/11/2027; apagar só com o ok de Anders. Se a chave Gemini mudar de projeto, a voz precisa ser recriada e o ID trocado em `GEMINI_TTS_VOICES`. Em aberto: ouvir uma leitura longa para conferir se a voz se mantém entre as partes.

### 2026-11-28 01:55 - Salvar em MP3 pronto para revisão; voz normal fica como opção

Context: Anders respondeu em 28/11 que o arquivo salvo pode ser MP3 e pediu que a voz normal (o Charon de hoje) continue como opção ao lado da gaúcha.
Details: MP3 implementado na worktree `/root/worktrees/gaucho-gemini-voz` (branch `feat/gemini-voz-gaucha`, base `7796ffc`, sem commit, sem publicação), build candidata `wJtZUa50ElzO2uHHUjbfW`. Rota `POST /api/tts/gemini/mp3` (ffmpeg local, até 100 MB, sem chamar o Google); o player baixa `leitura-gemini.mp3`. 1.377 testes, tsc, lint, build e sete sondas Chrome aprovados (TEST_LOGS.md). DECISÃO: o seletor de voz em Configurações → Voz só será montado depois de Anders escolher a candidata, porque rótulos como "Gemini TTS · Charon" dependem de a vencedora ser remix do Charon (A, B, C) ou voz nova (D). A opção normal deve manter voz e instrução atuais sem mudança de som.
Notes: esta worktree carrega também a nota das vozes abaixo; a `main` não tem nenhuma das duas até o próximo commit.

### 2026-11-28 01:45 - Vozes candidatas criadas; aguardando o ouvido de Anders

Context: Anders liberou em 28/11 o uso da chave Gemini do serviço para a bancada de vozes. O catálogo do Google tem 107 vozes pt-BR, todas com sotaque "Brazilian Portuguese" e nenhuma regional, então a voz gaúcha só sai por remix ou desenho.
Details: quatro vozes guardadas no projeto Google (vencem em 28/11/2027 sem uso): A `voice_uguu3anb5qy3` (remix do Charon, só o lugar), B `voice_a6u4o3bndd47` (remix com descrição fonética: R vibrante, S sem chiado, E e O finais plenos, T e D dentais), C `voice_x5a3pmea1g13` (fonética mais contador de causo sessentão) e D `voice_sfxdcascqzzi` (desenhada do zero, homem de Alegrete). O mesmo causo foi sintetizado com o Charon atual (24,5 s) e com cada candidata usando estilo curto de uma frase (28,7 a 34,8 s). Amostras, prompts e utilitário em `/root/.cache/gaucho-gemini-voz`. Nada no código mudou ainda.
Notes: o agente não ouve áudio; a escolha é de Anders. Depois da escolha: trocar a voz em `GEMINI_TTS_PROFILE`, encurtar o estilo e oferecer as personas Causo e Fronteira Técnica em Configurações → Voz; apagar as candidatas rejeitadas com `DELETE /v1beta/voices/{id}`.

### 2026-11-28 00:10 - Controles do player prontos para revisão; sotaque aguarda decisão

Context: Anders pediu em 27/11/2026 (noite) três coisas para o Gemini TTS: afinar o sotaque (gaúcho dos lados do Alegrete, cadência de causo em roda de mate), trazer a persona de leitura científica do Pampa e dar ao player os mesmos controles do Grok, podendo gerar, escutar e seguir gerando.
Details: controles implementados na worktree `/root/worktrees/gaucho-gemini-player` (branch `feat/gemini-player-controles`, base `67f27a9`, sem commit, sem publicação), build candidata `bqYxQp7T8wGJ-NrUAgo3S`. O ■ para a escuta e mantém a geração (`stopPlayback`); fechar o player ou trocar de motor descarta (`stop`). Voltar e avançar 15 s andam só dentro do que já foi gerado. Salvar continua sendo WAV e só acende com a geração completa. 1.370 testes, tsc, lint, build e sete sondas Chrome aprovados (TEST_LOGS.md). Estudo do sotaque: a doc do `gemini-3.8-flash-tts` manda o sotaque morar na voz (Voice design ou remix de uma voz pronta, `POST /v1beta/voices`, ID `voice_...` em `speech_config`) e deixar em `speech_metadata.style` só a entrega do turno, curta; parágrafos longos de perfil são apontados como a causa mais comum de deriva de voz, e o estilo atual tem cerca de 600 caracteres repetidos a cada parte. A persona científica do Pampa é a própria Fronteira Técnica, já em uso.
Notes: a `GEMINI_API_KEY` do shell é do formato `AQ.` e a API pública do Gemini responde 401 para ela (`models.get` e `voices`); a chave que funciona é a do serviço, em `.env.production`, que não foi lida. Criar a voz remixada exige essa chave, projeto no Paid Tier e o ouvido de Anders para escolher entre candidatas. A voz guardada vence um ano depois do último uso. Em aberto: converter o arquivo salvo para MP3 (hoje WAV, cerca de 2,9 MB por minuto).

## Escuro Grafite — publicada

Anders pediu em 27/11/2026 trocar o escuro pelo conjunto de cores de um print de referência (grafite-azulado), por achar o índigo atual carregado. Worktree `/root/worktrees/gaucho-grafite`, branch `feat/dark-grafite`, base `9ab2c5b`, build candidata `-pYNHBig_t4TeO3qzHYP5`. Só `app/globals.css` e o contrato visual mudaram: o bloco `.dark` global (antes Abyssal Ocean, que alimenta menus, cartões e portals), o bloco escuro do shell (palco, orbe, disco, placas, composer e balões) e cinco regras soltas do escuro. Claro, geometria e theme-color inalterados.

DECISÃO: dois desvios do print. O balão ficou um degrau mais claro que a placa (1,15:1 → 1,25:1 ou mais) e o orbe e o disco continuam atrás do vidro, dessaturados, para o desfoque ter o que refratar. O nome Midnight Glass fica; Grafite é o nome da paleta. Como os tokens são globais, Studio, Descobrir, login e Configurações acompanham.

Passaram 1.360 testes, TypeScript, lint, build e sete suítes Chrome. Capturas em `/root/.cache/gaucho-grafite/evidence`. Anders aprovou pelas capturas. **Publicada em 27/11/2026 às 20h45 BRT**: commit `c93bd70` na `main`, `scripts/deploy.sh --from /root/worktrees/gaucho-grafite` (origem a preservar), backup da `NyLSM1egAAmEukkVNPmvo` em `/root/.cache/gaucho-deploy/20261127T234539Z/next-before`. Saúde local e pública 200, anônimo 401, CSS público sem as cores exclusivas do escuro antigo. Em aberto: a splash (`--gc-bg-splash`, compartilhada pelos dois temas) segue no gradiente azul-petróleo; decidir com Anders se entra na paleta. Não conferidos nesta rodada: Studio (Monaco e terminal têm cores próprias) e aparelho físico.

## Gemini TTS · Charon — publicada

**Correção publicada em 27/11/2026 às 19h45 BRT** (commit `1229650`, build `NyLSM1egAAmEukkVNPmvo` via `scripts/deploy.sh --from /root/worktrees/gaucho-gemini-live`, origem a preservar; backup da `CLM9RIb8kK1WpdkOZwrF3` em `/root/.cache/gaucho-deploy/20261127T224522Z/next-before`): leitura Gemini em partes (som em ~7 s), Charon como "TTS do arquivo" do SoundCase e Media Session. 1.357 testes e sete sondas Chrome aprovadas; saúde local e pública 200, rota anônima 401. Em aberto: leitura com celular bloqueado ou navegador minimizado nunca foi provada (sonda 0/2), depende de teste de Anders no aparelho; arquivo SoundCase completo com Gemini pela interface ainda sem prova de ponta a ponta. Detalhes no diário e no TEST_LOGS.md.

Anders aprovou em 27/11/2026 trocar a candidata Live por Gemini TTS dedicado e portar o perfil Fronteira Técnica do Pampa com cadência e expressividade. Chat, Pulse e Descobrir oferecem Grok TTS · Orion e Gemini TTS · Charon. SoundCase usa a mesma preferência do Gemini para escuta e conserva os dois motores Realtime e o pipeline de arquivo final.

Worktree `/root/worktrees/gaucho-gemini-live`, base `54f0043`, build `CLM9RIb8kK1WpdkOZwrF3` publicada em 27/11/2026 às 11h32 BRT. Passaram 1.337 testes, TypeScript, lint, build e oito cenários Chrome isolados. Saúde local e pública 200, escuta Gemini real confirmada no Chrome público. Reprodução com a janela minimizada segue inconclusiva no ambiente virtual. Backup em `/root/.cache/gaucho-deploy/20261127T143242Z/next-before` e evidências em `/root/.cache/gaucho-gemini-tts/publication-m8db07`. Preservar esta worktree enquanto a build a referenciar.

## Estado operacional

Publicada em 27/11/2026 às 11h32 BRT a integração Gemini TTS · Charon com o perfil Fronteira Técnica. Build `CLM9RIb8kK1WpdkOZwrF3`, origem `/root/worktrees/gaucho-gemini-live` (**preservar**), backup da build `zRmfUR8TtC9C-wYRAM7gf` em `/root/.cache/gaucho-deploy/20261127T143242Z/next-before`. Saúde local e pública 200, rota anônima 401 e escuta Gemini real autenticada verificada no Chrome público. Só `chatgpt.service` reiniciado. Evidências em `/root/.cache/gaucho-gemini-tts/publication-m8db07`.

Publicado em 24/11/2026 às 17h17 BRT (commit `15b34c1`, build `zRmfUR8TtC9C-wYRAM7gf` via `scripts/deploy.sh`, origem `/root/.cache/gaucho-deploy/20261124T201544Z/build` — não apagar; backup `next-before` no mesmo diretório): OpenAI Live 1.1 (`gpt-live-1.1`) como terceira caixinha do player de mensagens e Pulse, ao lado de Grok TTS e Grok Realtime, e no seletor de leitura ao vivo do SoundCase. Seção nova de voz (Marin, Bossa, Tempo) e ritmo (natural, calmo, ágil) em Configurações → Voz e no SoundCase, numa preferência única. Resgata a implementação do Codex que ficou só na worktree `/root/worktrees/gaucho-live-11`, sem a CSS antiga dela. Branch `feat/openai-live-voice` integrada por fast-forward. Health local/público 200, rota Live anônima 401, chunks públicos com a caixinha e a seção. Cada trecho de 240 caracteres leva ~8 s até tocar porque o servidor confere a fala inteira antes de liberar; acelerar exige streaming com conferência posterior (decisão de Anders). Gates no TEST_LOGS.md.

Publicada em 24/11/2026 às 15h31 BRT a Roboto variável local no lugar da Lexend, com placas flutuando com folga no desktop (margem 16–28 px, vão 14–20 px), vidro mais translúcido e linha de leitura de 697 px (balão de 14 a 15 px). Celular inalterado. Código commitado na `main` (`45103b2`), consolidando as publicações do dia que estavam sem commit. Build `C04WID3eIX2yfs43Et_sK` via `scripts/deploy.sh` a partir da `main`, origem `/root/.cache/gaucho-deploy/20261124T183131Z/build` (não apagar), anterior `qYzjpuWm0K0-Ja_nbb6ne` em `/root/.cache/gaucho-deploy/20261124T183131Z/next-before`. Passaram 1.321 testes (dois workers; com todos, o worker do SoundCase estoura 15 s), build e seis suítes Chrome. Saúde local e pública 200, anônimo 401, CSS público com Roboto e `data/*.json` intactos.

Publicada em 24/11/2026 às 13h48 BRT a moldura de ponta a ponta no celular em retrato e paisagem curta com toque. Tablets e desktops usam o espaçamento fluido. Build `qYzjpuWm0K0-Ja_nbb6ne`, origem `/root/.cache/gaucho-mobile-flush/release/source`, backup `/root/.cache/gaucho-mobile-flush/release/deploy/20261124T164835Z/next-before`. Chrome público mediu zero nas quatro bordas em 390×844 e 956×440. Os 1.321 testes passaram.

Publicada em 24/11/2026 às 13h41 BRT a Lexend Deca local, com fontes menores e espaçamento externo fluido nas quatro bordas. Build `NIALIa2a5xYSElDKVMTd2`, origem `/root/.cache/gaucho-chat-deca/release/source` (preservar), anterior `N0vF2tDzcE59ybWw1zigI` em `/root/.cache/gaucho-chat-deca/release/deploy/20261124T164100Z/next-before`. Passaram 1.321 testes, build e quatro cenários Chrome públicos. Em 390 px, as quatro bordas mediram 10 px. Saúde local e pública 200.

#### Tipografia responsiva e respiro do Gaúcho Chat (publicada em 2026-11-24 às 13h25 BRT)

O título do cabeçalho cabe numa linha e a busca alterna entre lupa e campo de acordo com a largura da coluna. A escala tipográfica acompanha o espaço do chat, da lateral, dos menus e do painel. A margem externa é de 8 px no desktop e a caixa de mensagem recua 10 px no celular em retrato. Os balões mantêm 14 px em telas de toque compactas e o campo editável mantém 16 px.

Build `N0vF2tDzcE59ybWw1zigI` publicada em `https://sonaris.us/chat`. Worktree `/root/worktrees/gaucho-chat-type-scale`, origem `/root/.cache/gaucho-chat-type-scale/release/source` (**preservar**), backup da build `G6M6n5TIM5GAntFr2sw8P` em `/root/.cache/gaucho-chat-type-scale/release/deploy/20261124T162500Z/next-before`. Passaram 1.321 testes, build 44/44 e 28 cenários Chrome da prévia, além de quatro cenários Chrome isolados e quatro públicos da build oficial. Saúde local e pública HTTP 200, acesso anônimo a conversas 401 e CSS e JavaScript públicos idênticos aos da candidata. Somente `chatgpt.service` reiniciou. Os 12 JSON de runtime monitorados conservaram os hashes. Evidências em `/root/.cache/gaucho-chat-type-scale/release`.

#### Vidro fosco e painéis flutuantes no Gaúcho Chat (publicada em 2026-11-24 às 10h24 BRT)

Abyssal Ocean e Polar Fjord com fundo de duas formas, placas independentes no desktop e geometria de leitura preservada no celular. Plano e código na worktree `/root/worktrees/gaucho-glassmorphism`. Comparativos em `/mnt/data/gaucho-glassmorphism`.

Build `G6M6n5TIM5GAntFr2sw8P` publicada em `https://sonaris.us/chat` a partir de `/root/.cache/gaucho-glassmorphism/release/source` (**preservar**). Backup `/root/.cache/gaucho-glassmorphism/release/deploy/20261124T132415Z/next-before`, build `x181rYVKuPICoBVw54RqS`. Typegen, tsc, lint, 1.321 testes em 237 arquivos, build 44/44 e 19 verificações Chrome isoladas aprovados. Chrome público autenticado conferiu ambos os temas e o painel em desktop e celular. Saúde local/pública 200, conversas anônimas 401 e assets novos idênticos à candidata. Só `chatgpt.service` reiniciou, os 12 JSON de runtime conservaram os hashes e os agendadores seguem ativos. Evidências em `/root/.cache/gaucho-glassmorphism/release`.

#### Repaginação visual Abyssal Ocean & Polar Fjord + layout reativo 1280px+ (publicada em 2026-11-23 às 16h08 BRT)

Anders aprovou o plano de repaginação do layout e paleta de 6 cores (`#EAFFFF`, `#C2E8FF`, `#7298AF`, `#365C73`, `#042A41`, `#004671` sobre base `#021826` no modo escuro **Abyssal Ocean**, espelhada no modo claro **Polar Fjord**). O corte de encaixe lateral (`docked`) do Painel Operacional passou a `1280px` (`1440px` ampliado), com Sidebar esquerda colapsável no desktop e auto-recolhimento inteligente para `52px` entre `1280px` e `1679px` quando o painel abre (3 colunas completas simultâneas a partir de `1680px`). Cabeçalho desktop unificado (sem a sub-barra redundante de chips), topo da Sidebar enxuto (sem cartões de contadores `Hoje/Fixadas`) e balões com cabeçalho interno sem `float`.

A build `x181rYVKuPICoBVw54RqS` em `/root/worktrees/gaucho-ocean-layout` (**preservar**, branch `feat/ocean-layout-redesign`, base `77cb98f`) passou em `1.321` testes de `237` arquivos, `next typegen`, `tsc --noEmit`, `eslint` e build `44/44`. As seis suítes Chrome (`qa-chat-column` 17/17, `qa-discover-panel` 14/14, `qa-message-longpress` 12/12, `qa-discover-controls` 7/7, `qa-discover-delete` 5/5 e `qa-security-runtime` 9/9) aprovaram com exit 0.

Publicado às 16h08 BRT via `scripts/deploy.sh --from /root/worktrees/gaucho-ocean-layout`, substituindo `03Aclu2dLUwJE0rr4-b4A`, com backup em `/root/.cache/gaucho-deploy/20261123T190820Z/next-before`. Só `chatgpt.service` reiniciou (`PID 982253`). Health local e público `200`, rota anônima `/api/conversations` `401`, todos os 12 arquivos em `data/*.json` idênticos por SHA-256, `apache2` (`PID 1067`), `chatgpt-transcription.service` (`PID 758`) e `chatgpt-pulse.timer` ativos.

#### Instruções unificadas do Gaúcho (fechada por Anders, publicada em 2026-11-23)

Anders aprovou a persona editável, inclusive com tom caricato, com a condição de preservar as instruções de chamadas de ferramentas. O código está no commit `b9cfb30`, base `7f60c3c`. O editor usa salvamento explícito com proteção contra versão obsoleta. O chat lê o texto salvo a cada envio. A prévia usa a montagem do chat e permite selecionar o modo. A base e a política das ferramentas de memória seguem copiáveis como regras do sistema. Os campos legados compõem o texto inicial e continuam disponíveis ao Pulse.

A build `03Aclu2dLUwJE0rr4-b4A` passou em 1.321 testes de 237 arquivos, typegen, TypeScript, lint, build 44/44 e diff. As seis regressões Chrome e os nove casos do aceite independente passaram, com reexecução pelo principal. O provedor sintético confirmou a troca de voz com as ferramentas de busca, imagem e memória preservadas. Campos legados inteiros iguais após trim entram uma vez. Campos distintos retêm o texto integral, inclusive trechos coincidentes.

Publicado às 00h21 BRT a partir de `/root/worktrees/gaucho-unified-instructions` (**preservar**). Backup da build anterior em `/root/.cache/gaucho-deploy/20261123T032153Z/next-before` e boot de rollback testado em cópia isolada. Saúde local/pública 200, Persona anônima 401 e autenticada 200, dois chunks públicos idênticos e Chrome autenticado 1440×1000 e 390×844 com prévia e regras verificadas. Só `chatgpt.service` reiniciou. Arquivos monitorados da Persona, conversas, memórias e notas, PIDs do Apache e ditado e estado dos agendadores conferidos. Evidências em `/root/.cache/gaucho-unified-instructions/release`.

#### Busca web em modelos OpenAI sem perfil completo (publicada 2026-11-21 às 19h19 BRT)

O `gpt-6.1-terra` recebe `web_search` por padrão, inclusive no cadastro existente. Para outros IDs OpenAI sem perfil completo, a opção **Busca na web** registra suporte declarado e funciona no primeiro envio após salvar. A permissão de busca independe das demais ferramentas e os esforços salvos são preservados.

Build `ZcV65Zq0C6w_RI6p7XBSP` em `/root/worktrees/gaucho-openai-web-search` (**preservar**), commit de código `92ed9c6`. Typegen, TypeScript, lint, 1.317 testes e build 44/44 concluídos. Chrome desktop/mobile validou cadastro, envio em streaming, edição, persistência e regressão do catálogo com provedor sintético. Produção confirmou health local e público 200, catálogo anônimo 401, catálogo autenticado 200 com busca habilitada para o Terra já salvo e asset público idêntico ao da candidata. Backup `/root/.cache/gaucho-deploy/20261121T221949Z/next-before`. Evidências em `/root/.cache/gaucho-openai-web-search-qa` e no diário.

A correção `92ed9c6` e o registro da publicação `7df9dec` foram enviados à `main` remota com a credencial de escrita carregada pelo Bash interativo.

#### Gemini como provedor do catálogo (publicada 2026-11-20 00h01)

Anders pediu Gemini 4 Neon e Hydrogen no chat, com `low|medium|high` (sem `xhigh`), teto de saída fixo e só no chat padrão. DECISÃO: sem entradas embutidas (preço desconhecido distorceria o rótulo Econômico, e o catálogo vivo é v2); o editor aceita qualquer `gemini-*` de texto, confirmado por `models.get`, e o adapter envia o ID escolhido. Worktree `/root/worktrees/gaucho-gemini4`, branch `feat/gemini-4-models`, sem commit. Gates verdes (1.314 testes). Na mesma branch, a fonte dos balões desktop caiu para 14,5–15,5px (mobile intacto), com `qa-chat-column` aprovado. Smoke real com o Google 2/2 (Neon e Hydrogen). Commit `275adf6`. Publicado em 20/11 às 00h01 BRT com `scripts/deploy.sh --from`: build `Mj7zxrfqGjoUiG5GImL_o`, anterior `QC5Ih-TAX9mHi3BHDGHPN`, backup `/root/.cache/gaucho-deploy/20261120T030102Z/next-before`, origem `/root/worktrees/gaucho-gemini4` (**preservar**). Health local/pública 200, catálogo anônimo 401, chunk público 200. Falta Anders cadastrar `gemini-4-neon`/`gemini-4-hydrogen` em Configurações → Modelos; aberto: reduzir também a fonte no mobile (14px).

#### Editor do catálogo na `main`, sem a Anil (publicada 2026-11-19 20h04)

Anders pediu para recuperar o editor (alças de arrastar, excluir, editar ID, sugestão de rótulos), que saiu do ar junto com a reversão da Anil. Portado para `/root/worktrees/gaucho-catalog-editor-main` (branch `feat/catalog-editor` sobre `f5fe8fe`). Gates completos e aceite 15/15 na build `QC5Ih-TAX9mHi3BHDGHPN`; detalhes no `TEST_LOGS.md`. Commit `2ffcb9e` enviado ao GitHub junto dos quatro retidos. Publicado às 20h04 BRT com `scripts/deploy.sh --from`; anterior `BQpqgs9UrXlwfM_QB2EU2`, backup `/root/.cache/gaucho-deploy/20261119T230418Z/next-before`, origem `/root/worktrees/gaucho-catalog-editor-main` (**preservar**). Health local/pública 200, catálogo anônimo 401, chunk público 200. Conferência visual autenticada fica com Anders.

#### Consolidação da fonte publicada e organização das worktrees (2026-11-19)

Fonte publicada `BQpqgs9UrXlwfM_QB2EU2` reunida com os registros atuais em `/root/worktrees/gaucho-catalog-consolidation-20261119`, base `2824f9d`. A candidata mantém o catálogo publicado, importa a medição histórica de rolagem para `TEST_LOGS.md` e ignora o catálogo runtime, a síntese pessoal e o backup da persona. `/root/worktrees/gaucho-chat-model-catalog` é a origem da build viva. `/root/worktrees/gaucho-catalog-editor` contém a candidata do editor.

Anders autorizou remover a worktree Anil e arquivar as cópias antigas. A editorial está em `/root/.cache/gaucho-archive-20261119/gaucho-editorial-20261118`. Container queries, modelos de mídia e síntese pessoal saíram do registro do Git e permanecem como snapshots nos caminhos originais, usados nos manifestos das builds de rollback. O artefato Anil em `next-rolled-back` é histórico após a remoção da origem. As container queries de layout já estão incorporadas à `main`. O experimento de `content-visibility` continua descartado, com as evidências no `TEST_LOGS.md`.

A comparação de 777 caminhos encontrou diferenças só nos registros e no `.gitignore`. Typegen, TypeScript, lint (um aviso preexistente), 1.291 testes em 233 arquivos e build isolada `j7QcdlwwWMHn_wMht_TGj` (44/44) concluíram com exit 0. O aceite do catálogo repetiu os 15 casos com Chrome desktop/mobile e provedores sintéticos. Logs em `/root/.cache/gaucho-archive-20261119/`. Anders autorizou o commit, a integração à `main` e o envio ao GitHub junto dos três commits de layout já locais. Produção segue na `BQpqgs9UrXlwfM_QB2EU2`.

#### Repaginação visual Anil + editor do catálogo (publicada 2026-11-18 22h18, REVERTIDA 22h25)

A repaginação foi feita pelo Gemini (CLI `agy`) na antiga worktree `/root/worktrees/gaucho-indigo-2026`, em cima do editor do catálogo. A sessão do Gemini derivou pro projeto /gemini antes de publicar. O Claude Code revalidou do zero: typegen, tsc, lint (1 warning antigo), 1.295 testes em 234 arquivos e build. Seis suítes Chrome passaram (chat-column, discover-panel, discover-controls, discover-delete, longpress com 12 cenários, security-runtime). Anders aprovou as telas e autorizou o deploy. Build `7Llcuq9XNLlcZBIgFPfn1` (env oficial), backup `/root/.cache/gaucho-deploy/20261119T011801Z/next-before`. Sem commit/push. Anders reverteu ao ver ao vivo: ficou pior que nas imagens e só trocou cores, sem layout nem arquitetura. Produção voltou a `BQpqgs9UrXlwfM_QB2EU2`. Origem removida em 19/11 por decisão de Anders. Detalhes no diário.

#### Editor do catálogo de modelos (fechada por Anders em 2026-11-18, deploy pendente; esteve no ar de 22h18 a 22h25 junto com a Anil)

Build `YRSxWd7aogYP8TQQePGRZ` em `/root/worktrees/gaucho-catalog-editor`. 1.292 testes em 234 arquivos, tsc, lint, build e diff passaram. O aviso de lint e os avisos de build já constam nos logs da versão anterior. O teste SoundCase que excedeu 15s passou ao repetir a suíte com dois workers, sem alterar limites ou asserções. Seis suítes de regressão no Chrome passaram, incluindo Descobrir após repetir a asserção da linha 95 já reproduzida na baseline. A regressão do catálogo anterior passou nos sete grupos. Aceite independente e reexecução 15/15, com Chrome desktop/mobile, endpoints sintéticos de provedores, envio após troca e restart do Next de teste. Provas em `/root/.cache/gaucho-editor-qa/{final,retest,run-B55zq9,run-jvIRX6}`. Produção continua com `BQpqgs9UrXlwfM_QB2EU2`.

Plano aprovado e implementado em `/root/worktrees/gaucho-catalog-editor`, a partir da fonte publicada do catálogo. A build candidata `YRSxWd7aogYP8TQQePGRZ` permite substituir IDs, excluir, reordenar e revisar os rótulos sugeridos por Luna low. Aceite independente e evidências em `/root/.cache/gaucho-editor-qa`. Produção segue na entrega abaixo.

#### Catálogo configurável dos modelos do chat (pronta para revisão, publicada em 2026-11-18)

Em Configurações → Modelos, o cadastro por nome e ID alimenta o seletor. O servidor verifica o provedor e usa os esforços compatíveis. Renomear, ocultar e mostrar afetam o menu e preservam os IDs do histórico. O contrato atualizado está em `docs/MODELS.md`, `docs/API.md` e `docs/ARCHITECTURE.md` na fonte isolada.

Anders autorizou deploy e um testador independente. Aceite e reexecução com 15/15 casos aprovados na build `BQpqgs9UrXlwfM_QB2EU2`, após 1.291 testes, typegen, TypeScript, lint, build e regressões Chrome. Publicação às 09h53 BRT, origem `/root/worktrees/gaucho-chat-model-catalog` (**preservar**), backup `/root/.cache/gaucho-deploy/20261118T125344Z/next-before` com a build `Dx12sP2E5ro_FfMl7GuWv`. Apenas `chatgpt.service` reiniciado. Health local/pública 200, catálogo anônimo 401 e autenticado 200, Chrome público desktop/mobile aprovado, 23 assets idênticos. Dez caminhos de dados conferidos por SHA-256, com a ponte de ditado no mesmo PID e agendadores ativos. Evidências em `/root/.cache/gaucho-chat-model-catalog/deploy-evidence` e `independent-qa`.

#### Menu ao segurar balões longos (ajuste direto, 2026-11-15)

Anders relatou vibração sem opções visíveis. Reproduzido no Chrome público com conversa sintética interceptada: o menu existia, mas ficava em y=4159 numa tela de 844px, ancorado ao botão no fim do balão. `MessageBubble` detecta a âncora fora do viewport visual e usa posicionamento lateral com `sticky="always"` para permitir correção vertical pelo Radix; botão visível mantém posicionamento inferior. Tempos 450/900ms e cancelamentos do gesto preservados. Registro e validação no diário; regressão em `scripts/qa-message-longpress.mjs`.

Gates isolados: 1.290 testes/233 arquivos, typegen, TypeScript, lint e build exit 0; 12 cenários Chrome (390×844, 956×440 e 1440×1000; balão curto e início/meio/fim de longo), com menu visível após soltar, edição e cancelamento. Build publicada `Dx12sP2E5ro_FfMl7GuWv`; origem `/root/.cache/gaucho-longpress-20261115/source` (**preservar**), backup `/root/.cache/gaucho-deploy/20261115T042408Z/next-before`. Apenas chatgpt.service reiniciado; saúde local/pública 200. Os mesmos 12 cenários aprovados no endereço público, dados interceptados; evidências em `/root/.cache/gaucho-longpress-20261115/public`. Sem commit/push.

#### Síntese da memória pessoal (`pronta para revisão`, publicada em 2026-11-13)

Plano aprovado: `docs/plans/2026-11-13-sintese-memoria-pessoal.md`. Anders escolheu Luna low e resumo + busca. Worktree `/root/worktrees/gaucho-personal-synthesis`, base 2824f9d com WIP prévio preservado. Prompt fixo separa comportamento de biografia; migração preserva fonte editável e backup. Síntese até 4.000 caracteres com fontes/hash, invalidação imediata por revisão e fallback com originais atuais. Recuperação pessoal em tabela própria do índice existente; Settings expõe síntese/estado/tamanhos/regeneração. Sem compactação de conversas ou mudanças de contexto no Pulse/Studio/SoundCase.

Gates finais: 233 arquivos/1.290 testes, typegen/tsc/lint e build isolado 43/43 exit 0. Smoke Luna real com fontes sintéticas: 5.509 → 604 caracteres, 1.259 tokens de entrada, 283 saída (74 reasoning), preservando negação, datas, hipótese e divergência explícita. Seis suítes Chrome aprovadas: memória pessoal (1440/390, composer, recuperação, pausa, falha/regeneração e remember_memory com/sem streaming), chat-column, discover-panel, controls, delete e security-runtime. Evidências `/root/.cache/gaucho-personal-synthesis/evidence`. Sem commit/push.

Publicado às 23h09 BRT: build `CD4rlXjmJA8tQhzLgAIf_`, origem `/root/worktrees/gaucho-personal-synthesis` (**preservar**), backup `/root/.cache/gaucho-deploy/20261114T020936Z/next-before`. Só chatgpt.service reiniciado; saúde local/pública 200. Síntese real pronta: **17.643 → 2.327 caracteres** (86,8% de redução no bloco pessoal; não é estimativa de custo total). Uso da geração inicial: 5.524 tokens entrada, 1.010 saída. Chrome público 1440/390 confirmou cartão atualizado, zero pageerrors, endpoint autenticado em modo summary e anônimo 401. Hashes confirmaram conversas, memórias e notas intactas; campos anteriores de persona preservados; backup exato da persona em 0600; ditado com mesmo PID. Apenas biografia importada e derivados pessoais adicionados. Modelo de resposta e demais superfícies preservados.

#### Largura e leitura do chat desktop (`pronta para revisão`, publicada em 2026-11-11)

Anders pediu ampliar o limite do conteúdo central e reduzir um pouco a fonte dos balões. Baseline no Chrome público com dados sintéticos: thread 928px, resposta 736px, usuário 672px, composer 896px; corpo chega a 17px em 1920px. DECISÃO: tetos desktop de thread 1088px, resposta 896px, usuário 768px, composer 1056px; corpo fluido de 15–16px limitado aos balões. Mobile e paisagem curta com toque mantêm larguras e corpo de 14px. Tokens de geometria no Atmosphere, sem novos limitadores em JSX.

Para preservar os tetos ao abrir o painel, encaixe derivado passa a 1907px normal/2067px ampliado. Casca e harnesses acompanham esses limites. Fonte isolada `/root/.cache/gaucho-desktop-width-20261111/source` (**preservar**); baseline público em `before/`. WIP e publicação de imagens 2.6 preservados.

Gates: 44 testes focados, 1.264 testes completos em 229 arquivos, typegen, tsc, lint e build 43/43 aprovados. Avisos preexistentes de lint/CSS/Edge/tracing. Cinco suítes Chrome sequenciais aprovadas: qa-chat-column (17 cenários, até 3440px, tetos e fonte verificados), qa-discover-panel (14 cenários, até 6880px), qa-discover-controls, qa-discover-delete (5 cenários) e qa-security-runtime. Runtime sintético exclusivo, sem provedores pagos ou dados reais. Scripts antigos de Grok continuam fora da suíte ativa, conforme dívida já documentada.

Publicação às 23h51 BRT: `bE8tTNiqUx3rZ6z5LYssq`, anterior `SJuHAhDn5K8K76Cyqw_Q-`, backup `/root/.cache/gaucho-deploy/20261112T025143Z/next-before`. Saúde local/pública 200, anônimo 401, agendadores retomados; todos os arquivos runtime idênticos por SHA-256 e ditado com mesmo PID. Sem mudança de portas/proxy/credenciais ou commit/push. Logs, medidas e capturas em `/root/.cache/gaucho-desktop-width-20261111/`.

Pós-publicação: Chrome público aprovado em 1440/1920/2560/3440px e mobile 390×844/956×440 com APIs sintéticas. Tetos desktop medidos em 1088/768/896/1056px, fonte até 16px; as cinco medidas de largura e fonte mobile saíram idênticas ao baseline. Zero overflow/pageerror. Comparação e capturas em `before/` e `after/`; inspeção visual desktop aprovada. Nenhuma dependência instalada.

#### Capas Pulse e modelos de imagem 2.6 (`pronta para revisão`, publicada em 2026-11-11)

Anders autorizou corrigir a geração das capas e separar Flare 2.6 nas capas automáticas de Sunburst 2.6 nos pedidos do chat. Diagnóstico: sete runs de 04/11 às 21h até 10/11 às 16h50 BRT sem imagem, todos com fallback rejeitado por `Complexity 'medium' is not supported for this image model`; Descobrir também apresentou rejeição de `low`. Última capa Pulse salva em 03/11 às 21h BRT. Texto e imagens antigas preservados.

DECISÃO: manter Responses API, PNG, qualidade e tamanho existentes; forçar ferramenta nas chamadas exclusivas de capa Pulse/Descobrir e usar Luna `low` no fallback Pulse, sem herdar esforço do texto. Falha ou resposta sem imagem preserva o texto e grava aviso no `error` já exibido pelo cartão. SoundCase mantém fallback SVG. Fonte isolada `/root/.cache/gaucho-image-26-20261111/source` (**preservar**). Nenhuma regeneração de histórico ou reativação das rotinas pausadas.

Validação: 32 testes focados e 1.264 testes completos (229 arquivos), TypeScript, lint e build 43/43 aprovados. Primeiro teste completo recebeu indevidamente `NEXT_PUBLIC_BASE_PATH=/chat`, falhando três expectativas de URL; repetido sem a variável, passou. Build mantém `/chat`. Quatro gerações reais sintéticas via Responses (`store:false`) confirmaram PNG em Flare high/low e Sunburst normal/streaming; imagem descartada da memória, sem gravar no feed. Build `SJuHAhDn5K8K76Cyqw_Q-` publicada; backup `/root/.cache/gaucho-deploy/20261112T023130Z/next-before`. Saúde local/pública 200, Pulse anônimo 401, hashes dos dados privados e PID do ditado preservados. Evidências em `/root/.cache/gaucho-image-26-20261111/`. Sem commit/push nesta rodada.

Chrome público em 1933 e 390 px aprovado: capa sintética carregada, aviso de falha visível no cartão fechado/aberto e texto preservado, sem pageerror. Todas as APIs do browser interceptadas com fixtures sintéticas. Capturas e resultados em `evidence/`. Primeira tentativa do smoke procurou o título salvo, mas o cartão deriva o título do conteúdo; seletor corrigido para o artigo com aviso, sem alteração no app. Não houve mudança frontend; Playwright completo não repetido, apenas smoke focado.

#### Correções da revisão de layout (`publicada`, 2026-11-10)

Versionamento autorizado por Anders em 10/11 após a publicação: commit das correções na `main`. A branch `claude/container-queries-painel` já está integralmente incorporada; não há merge pendente. O envio inclui também os dois commits anteriores `e0717fb` e `62361b6`; confirmação específica desse conjunto pendente antes do push. As menções abaixo a ausência de autorização descrevem o momento da publicação.

Anders autorizou implementar e publicar os três achados da revisão. Fonte isolada: `/root/.cache/gaucho-layout-review-20261110/source`, baseada em `62361b6`; evidências em `../evidence`. Produção preservada durante os gates.

DECISÃO ELABORADA: a edição mobile deve usar a largura disponível; o seletor recebe o escopo Atmosphere para vencer o `fit-content` posterior sem `!important`. Evidência anterior: textarea 309,59 px em paisagem 956×440, contra 855,66 px com o seletor corrigido. O conflito antecede a rodada de container queries.

DECISÃO ELABORADA: manter a grade densa do Descobrir, mas acompanhar o cartão recém-aberto quando seu título sai da área visível, rolando somente o feed embutido. Evita que o cartão da direita desapareça abaixo da tela sem alterar a página independente nem a ordem dos dados.

DECISÃO ELABORADA: o encaixe considera a largura escolhida do painel: normal desde 1773 px, ampliado desde 1933 px (diferença dos tetos 760−600). O mesmo aside permanece montado; a classe de flutuação acompanha o estado calculado em JS, eliminando o bloqueio CSS fixo em 1772. Preservar leitura/player e balões ao ampliar, reduzir e redimensionar. TTS, dados privados, APIs e modelos fora do escopo. Build, suíte, tipos/lint e QA de publicação registrados ao concluir; sem commit/push autorizado.

Publicado às 19:01 BRT: build `O9dclP3abTxpSM7cm-uNL`, origem isolada acima (**preservar**), backup `/root/.cache/gaucho-deploy/20261110T220108Z/next-before`. 229 arquivos/1.259 testes, tsc, lint e build exit 0; cinco harnesses de navegador aprovados, incluindo 14 cenários do chat e 14 do painel. Chrome público com sessão efêmera e APIs sintéticas aprovou 956×440, 1773×900 e 1933×1000. Saúde local/pública 200, chat/conversas anônimos 401, agendadores ativos, ponte de ditado com PID 2775207 preservado. Somente chatgpt.service reiniciado; sem commit/push. Detalhes e ressalvas no diário desta data; validação em iPhone/Safari físico continua não realizada.

#### Painel e coluna do chat respondendo ao próprio espaço (`publicada; aguarda conferência no iPhone`, 2026-11-09)

Pedido de Anders: polimentos e modernização do layout, com a suspeita de que os componentes reativos ainda dependem do tamanho do dispositivo. Leitura confirmou com medida: 340 variants `md:` contra 3 regras `@container`; ~260 são densidade toque × mouse e ficam; o problema real é o miolo do painel operacional, que decide capa e arranjo pelo monitor. Plano aprovado em `docs/plans/2026-11-09-container-queries-painel.md`, cinco blocos com conferência de Anders entre eles; Studio e SoundCase congelados. Worktree `/root/worktrees/gaucho-container-queries` (preservar), branch `claude/container-queries-painel`, base `a572615`.

Bloco 1 implementado: `ContextPanelV2` vira container `gc-panel`; variants nomeados `panel-cozy` (30rem) e `panel-wide` (38.75rem, ver Bloco 2) em `app/globals.css`; capas do Pulse e do Descobrir embutido trocam `md:h-*` por `panel-cozy:h-*`. Desktop e celular em pé idênticos a antes; celular deitado ganha a capa de 96 px. DECISÃO: cortes só no CSS, sem constante em TS, porque nenhum JS precisa lê-los. DECISÃO: `scripts/qa-discover-delete.mjs` corrigido para o corte de 1773 (falha preexistente desde `ffb90c0`).

Bloco 1 conferido por Anders em 09/11 ("Podemos seguir"). Bloco 2 implementado: no painel ampliado (e no sheet do celular deitado), cartões do Pulse e do Descobrir embutido em duas colunas; o aberto ocupa as duas. DECISÃO: `grid-flow-row-dense`, então ao abrir o cartão da coluna direita ele desce para a linha seguinte e o próximo sobe para o lugar; a alternativa deixava um buraco na grade. DECISÃO: `panel-wide` em 38.75rem (620 px) e não 40rem, porque a borda do aside deixa o miolo do ampliado mínimo com 639 px; o teste de contrato deriva essa folga. A página `/discover` independente não mudou. Observação fora do escopo: o resumo recolhido do cartão Pulse mostra markdown cru quando a geração começa por título (`# …`).

Gates do Bloco 2: 1.251 testes, tsc, lint e build isolado `k2hhFH2cO5IwW4sct-9nc` exit 0; `qa-discover-panel` (14 cenários, agora com gerações Pulse sintéticas e checagem de colunas), `qa-discover-controls` e `qa-discover-delete` exit 0. Detalhes em `TEST_LOGS.md`.

Bloco 2 conferido por Anders em 09/11 ("Bora seguir"). Bloco 3 implementado: variant `chat-wide` (50rem) na coluna do chat; boas-vindas trocam `lg:` + override cru `@container gc-chat (width < 800px)` por uma regra só; classes de largura mortas removidas de `MessageBubble`, `ChatContainer` e do composer (o tema Atmosphere é o dono único: thread 58rem, balões `min(76%, 42rem)`/`min(88%, 46rem)`, composer 56rem). Novo harness `scripts/qa-chat-column.mjs` mede a coluna antes e depois: thread, balões e composer idênticos em 11 de 11 larguras. Mudança visível única: entre 816 e 1023 px de janela (trilha recolhida, coluna ≥ 800 px) as boas-vindas abrem em duas colunas, como já abriam em 1100 px com coluna menor. DECISÃO: quatro tokens `--gc-mobile-welcome-*` que só serviam às classes mortas do cartão desktop foram removidos.

Gates do Bloco 3: 1.254 testes, tsc, lint e build isolado `FRDGd_PNqrykr4LUFLvJ0` exit 0; `qa-chat-column` (11 cenários, antes/depois) e `qa-discover-panel` (14 cenários) exit 0.

Bloco 3 conferido por Anders em 09/11 ("Fechado! Bora pro próximo?"). Bloco 4 implementado: `text-wrap: balance` em `h1–h3` do shell, menos título com `line-clamp` (o Chrome ignora o equilíbrio ali, provado em página avulsa) e menos markdown em streaming (`data-streaming` novo em `StreamingMarkdown`); `text-wrap: pretty` em parágrafos do painel operacional e do Descobrir, nunca no balão do chat. O item `100dvh` do plano não pedia mudança: os dois `100vh` já são a linha de fallback de pares com `dvh`; ficou só um contrato de guarda.

Gates do Bloco 4, que valem como gate final dos blocos 1 a 4: 1.258 testes, tsc, lint e build isolado `AI1H1D_FOemEZxZr6ZbWA` exit 0; `qa-chat-column`, `qa-discover-panel`, `qa-discover-controls`, `qa-discover-delete` e `qa-security-runtime` exit 0. Dívida de QA encontrada: `qa-grok-catalog` e `qa-grok-soundcase` (21/09) parecem obsoletos, pois não autenticam e o de catálogo espera Grok no seletor de texto; não foram executados nem corrigidos (SoundCase congelado). Próxima candidata fora do plano: unificar o corte de encaixe de 1773 px, que hoje não considera o painel ampliado.

Bloco 5 medido e descartado em 09/11: `content-visibility: auto` em `.gc-message-row` **não entra**; nenhum arquivo do app mudou. Medição sobre o build `AI1H1D_FOemEZxZr6ZbWA`, com a regra injetada só no navegador de teste e thread sintética (60 e 300 mensagens). Abrir a conversa não ganha: faixas sobrepostas em três repetições (60 mensagens no desktop 2,1 a 5,4 s atual contra 2,2 a 3,0 s; celular com CPU freada 4x 7,7 a 8,7 s contra 7,4 a 7,8 s; 300 mensagens no desktop 4,2 a 4,7 s contra 4,1 a 4,6 s). Motivo: cerca de 70% do trabalho de carga é script (React montando markdown) e só ~8% é layout, que é a parte que a regra poupa. Rolar piora: como a altura das linhas fora da tela é estimada (16,5 mil px estimados contra 27,5 mil reais), subir até o topo levou 359 quadros em vez de 39 no desktop e 543 em vez de 47 no celular, com 5x mais trabalho na thread principal. Ressalva: os números de rolagem e de mudança de largura vêm de uma única execução com 60 mensagens; a rodada de três repetições foi interrompida por decisão conjunta com Anders ("precisamos de tanta coisa assim?"), porque descartar exige menos prova do que adotar. O único ganho visto, também em execução única, foi mudança de largura no celular (3,5 s para 1,2 s de trabalho); no desktop a mesma operação piorou (1,2 s para 3,9 s). Notes: se thread longa pesar de verdade, a alavanca é montar menos mensagens (janela ou paginação da thread), não CSS; medir de novo com `medir-thread-longa.mjs`, guardado com as evidências em `/root/.cache/gaucho-container-queries/qa/bloco5-medicao/`. Tempos por quadro deste servidor não valem como prova (Chrome sem GPU pinta o vidro por software); usar trabalho da thread principal.

Publicação em 09/11 às 22:15 BRT, autorizada por Anders ("Publica meu velho, bora ver no iPhone"): commit `e0717fb` na branch, `scripts/deploy.sh --from /root/worktrees/gaucho-container-queries` exit 0, build `AI1H1D_FOemEZxZr6ZbWA` no lugar de `gz-rfWQLxKyrhbFFQ7nHU`, backup `/root/.cache/gaucho-deploy/20261110T011540Z/next-before`. Saúde local/pública 200, anônimo 401, CSS público idêntico ao validado, agendadores e ditado ativos. A worktree é a origem da build viva: preservar. Pendente: conferência de Anders no iPhone/Safari (capa de 96 px e duas colunas com o aparelho deitado, títulos e parágrafos do painel) e a decisão sobre os harnesses Grok obsoletos.

#### Atualização dos modelos OpenAI de mídia (`publicada`, 2026-11-02)

Pedido de Anders: conferir os modelos atuais de áudio, transcrição e imagem e atualizar os slugs compatíveis. Trabalho solo em `/root/worktrees/gaucho-media-models-20261102`, base `ffb90c0`; publicação, commit e push autorizados depois da validação (“Bora fazer as três então”). Mudança: `gpt-transcribe` nos dois caminhos HTTP de transcrição e `gpt-image-2.5-sunburst` nas tools de imagem do chat, Pulse, Descobrir e capas SoundCase. Contratos externos, modelos de texto, preferências, arquivos gerados anteriormente e runtime privado preservados.

DECISÃO: usar Sunburst, opção atual de maior capacidade, com as qualidades existentes; Flare é alternativa de velocidade e não foi introduzido como novo seletor. `gpt-live-transcribe` e `gpt-realtime-2.1-mini` já são atuais e permanecem. O TTS OpenAI por arquivo continua em `gpt-4o-mini-tts`: a substituição documentada exige mudar de API e a semântica de geração/remux de arquivo, além do pedido de atualizar slugs. Migração separada necessária antes de 06/01/2027; nenhuma troca inválida no endpoint `/v1/audio/speech`. Evidências e comandos no diário append-only desta rodada.

Gates aprovados na candidata: 228 arquivos/1.242 testes, tipos, lint (zero erros/um warning) e build `gz-rfWQLxKyrhbFFQ7nHU` (43/43 páginas). Smoke HTTP com autenticação real da instância sintética, SDK OpenAI real e provedor local simulado: 3 cenários aprovados, zero chamadas externas; dados sintéticos removidos e processos encerrados. Logs em `/root/.cache/gaucho-media-models-20261102/evidence`. Anders confirmou durante a rodada que o áudio principal usa Grok e a migração do TTS OpenAI pode ficar para depois. Disponibilidade na conta e qualidade dos modelos não testadas.

Publicada com `bash scripts/deploy.sh --from /root/worktrees/gaucho-media-models-20261102` (preservar a origem); backup `/root/.cache/gaucho-deploy/20261102T040324Z/next-before`. Somente `chatgpt.service` reiniciado; local/público 200 healthy, chat/transcrição anônimos 401, 14 assets públicos e cinco entradas compiladas idênticos à candidata. Agendadores ativos; ponte de ditado com o mesmo PID. Sem chamadas pagas, mudança de áudio Grok, credenciais, dados ou Apache. Registro de commit/push nos logs Git desta entrega.

#### Painel operacional flutuante no desktop (`publicada, pronta para revisão`, 2026-10-28)

Pedido de Anders: a lógica estava invertida (gaveta modal até 1280 px, lateral espremendo o chat depois). Plano em `docs/plans/2026-10-28-painel-flutuante.md`. Agora, até 1772 px, o painel flutua sem véu, com o chat livre e fechamento por Esc. O encaixe vem a partir de 1773 px, corte derivado da largura máxima dos balões, que não diminuem. As larguras são fluidas (500→600 px, ampliado 640→760 px) e o mobile não mudou. Os gatilhos do cabeçalho foram corrigidos: o "Painel contextual" duplicado no encaixe e o ícone de busca duplicado desde 1281 px.

Gates: 1.236 testes, tsc, lint e `git diff --check` exit 0. Build isolado `MiO36uNvfauRgmXSemoNZ` em `/root/.cache/gaucho-typography/source`. Harness `qa-discover-panel.mjs` adaptado, com 13 cenários exit 0. QA dedicada com a varredura do corte 1773–1900 e capturas em `/root/.cache/gaucho-typography/qa/floating/`. Ficam três observações de desenho: ampliado e encaixado, o painel reduz os balões até ~1933 px; em 1024 px o flutuante cobre o centro do composer, que ainda aceita clique na borda e Esc; no encaixado, Esc não fecha. Publicada por autorização de Anders: build `MiO36uNvfauRgmXSemoNZ`, backup `/root/.cache/gaucho-deploy/20261028T142739Z/next-before`, health 200 e CSS público idêntico; commit e push para `origin/main` na mesma autorização.

#### Régua tipográfica fluida e painel operacional legível (`publicada, pronta para revisão`, 2026-10-28)

Pedido de Anders: fontes do painel operacional pequenas demais frente ao resto no desktop. `.gc-chat-ui` virou régua `clamp()` de 768→1920 px (nano 11,5→12,5 · micro 12→13,5 · caption 13→14,5 · body-sm 14→15,5 · body 15→17 · h3 16→18,5); `text-xs`/`text-sm` ligados à régua; `@theme` ganhou `text-body`/`h2`/`h1` (o `md:text-body` do balão era no-op); mobile fixo. Painel: conteúdo em caption, metadado em micro, seções em body-sm, rótulos em nano. `cn()` estendido: o tailwind-merge lia os tokens como cor e os apagava. DECISÃO: fora do painel, tokens que já eram apagados foram removidos para o render ficar idêntico. Títulos do markdown em `em`. Detalhe em `docs/ARCHITECTURE.md` (Régua tipográfica fluida) e `TEST_LOGS.md`.

Gates no checkout: 1.233 testes, tsc e lint exit 0; build isolado `jisCdWPw4ebvobz44r3xU` em `/root/.cache/gaucho-typography/source`; QA Playwright em 5 larguras, capturas em `/root/.cache/gaucho-typography/qa/shots`. Publicada por autorização de Anders: build `jisCdWPw4ebvobz44r3xU` (antes `v33VHEZLnntZ8uAp4lyOi`), origem `/root/.cache/gaucho-typography/source` (preservar), backup `/root/.cache/gaucho-deploy/20261028T133750Z/next-before`; health local/público 200 e CSS público idêntico. Commit `43ea2ed` empurrado para `origin/main` em 2026-10-28; Safari/iPhone físico não testados. Observação fora de escopo: pílula de status da execução Pulse mostra o valor cru `completed`.

#### Largura estável do painel direito e atalho mobile (`pronta para revisão`, 2026-10-24)

Plano `docs/plans/2026-10-24-largura-painel-direito.md` aprovado por Anders; publicação autorizada depois da implementação para conferência. Worktree solo `/root/worktrees/gaucho-panel-width`, branch `codex/panel-width`, com WIP da entrega publicada preservado como base. Após a primeira conferência pública, Anders corrigiu o corte: a gaveta de até 500 px continua até 1280 px inclusive, para não comprimir o chat; a lateral fixa de 500/640 px entra em 1281 px, sem aumento em 1536 px. Mobile/paisagem permanecem em tela cheia. Faixa mobile Nova conversa · Pulse · Descobrir · Notas · Rotinas.

DECISÃO: uma única intenção de abertura para modal/lateral mantém o painel aberto ao redimensionar; busca responde ao espaço da coluna do chat. Em 320 px, o botão acessível Nova conversa mostra “Nova” para acomodar cinco alvos de pelo menos 44 px. Boas-vindas empilham abaixo de 800 px disponíveis no chat; criar/trocar conversa preserva a lateral desktop. Candidata preserva DeepSeek max publicado; o código low da main permanece intacto. Gates completos aprovados: 1.213 testes, tipos/lint/build e 24 verificações Playwright, incluindo 3440/6880 px. Build `fdfE39mrwBScCEFiMLnzA`; evidências em `/root/.cache/gaucho-panel-width/evidence`. Sem commit/push.

Primeira publicação por autorização de Anders: `https://sonaris.us/chat`, fonte `/root/worktrees/gaucho-panel-width` (preservar), backup `/root/.cache/gaucho-deploy/20261024T164558Z/next-before`. Somente chatgpt.service reiniciado; saúde local/pública 200 healthy, ponte de ditado com o mesmo PID e agendadores retomados. Chrome público aprovado em seis cenários (1280, 1289, 3440, 6880, 390 e 320 px), com APIs sintéticas; 27 assets + PCM idênticos. WIP e dados privados preservados.

Correção 1280/1281 validada e publicada na mesma worktree: 1.213 testes, tipos, lint e build aprovados. Após Anders detectar a animação residual, a gaveta e seu overlay passaram a ocultar imediatamente e desmontar ao entrar na lateral, sem a segunda abertura visual. Build viva `3J21jZ5MCLYeOKGSR5bqL`; matriz principal de 15 cenários e seis cenários públicos aprovados, incluindo a transição instantânea 1280→1281, preservação de aba/áudio/leitura/rascunho e 27 assets idênticos. Backup `/root/.cache/gaucho-deploy/20261024T172502Z/next-before`; somente `chatgpt.service` reiniciado. Agendadores ativos, ponte com o mesmo PID, dados privados/WIP/DeepSeek preservados. Sem commit/push; Safari/iPhone físico não testados. Anders confere e decide o fechamento.

#### Descobrir IA no painel operacional (`pronta para revisão`, 2026-10-24)

Plano aprovado: `docs/plans/2026-10-24-descobrir-no-painel-operacional.md`. Anders escolheu somente a nova aba, sem atalho na lateral nem botão novo na faixa principal mobile. Implementação solo em `/root/worktrees/gaucho-discover-context`, branch `codex/discover-context-panel`, base `992b68d`. Abas Pulse · Descobrir · Notas · Rotinas; cartões incorporados no estilo Pulse, mantendo funções do feed e página independente. Validação inicial isolada: 223 arquivos/1.213 testes, tipos, lint, build 43/43 e 18 verificações Playwright, todos exit 0. Build inicial `iiPplOHavquW_4ChQHFYC`; evidências em `/root/.cache/gaucho-discover-context/evidence`.

DECISÃO: remover a sobreposição exclusiva e usar o ciclo do painel operacional; ampliar/reduzir preserva a árvore, trocar de aba encerra áudio. QA usa runtime sintético e Playwright (Browser plugin indisponível). DeepSeek low da base versionada é preservado somente na candidata; a produção mantém max. Registro e evidências desta entrega no diário append-only.

O smoke identificou a lateral de desktop ocupando a largura em paisagem curta com toque; o shell agora respeita a condição mobile também ao montar os rails. Ponto de leitura, player e rascunho preservados nos cenários integrados; Safari/iPhone físico e provedores reais não foram usados nesta validação. Anders revisa e decide o fechamento.

Publicada por autorização de Anders em 2026-10-24: build `b4ktfW70_c06rmYJTV40E`, origem `/root/.cache/gaucho-discover-context-deploy/source` (preservar), backup `/root/.cache/gaucho-deploy/20261024T161910Z/next-before`. DECISÃO: candidata de deploy preserva os seis arquivos DeepSeek `max` da versão anterior, mantendo o `low` versionado no checkout; esta publicação muda somente o Descobrir. Revalidação completa dessa combinação: 1.213 testes, tipos/lint/build e 18 verificações Chrome, todos exit 0. `chatgpt.service` reiniciado; saúde local/pública 200 healthy, interface pública em 1440/390 px aprovada com APIs sintéticas, 27 assets + PCM idênticos à candidata. Agendadores retomados; ponte de ditado com o mesmo PID. Fontes da entrega promovidas sem commit/push. Evidências em `/root/.cache/gaucho-discover-context-deploy/evidence` e diário append-only.

#### Consolidação Git (`sincronizada`, 2026-10-27)

Anders pediu organizar e sincronizar o checkout com o GitHub após conferir as 124 pendências e o commit anterior `c59ea2d`, ainda não enviado. Conjunto local preservado integralmente e validado em `/root/.cache/gaucho-git-sync-20261024T151752Z/source`, sem dados privados. Consolidação em um commit: configuração sonaris.us, modelos/Anthropic, mobile, ditado e exclusão Descobrir. As entradas históricas abaixo continuam descrevendo cada publicação; seus “sem commit/push” correspondem àquelas rodadas.

DECISÃO: versionar o código existente sem alterar comportamento ou publicar. DeepSeek `low` fica preservado no código; a build publicada `lC8e60dlN4-pot2IHPGo4` mantém `max`. Comparação integral com a fonte dessa build encontrou somente os seis arquivos desse ajuste antes da atualização documental. A tabela de `docs/MODELS.md` foi conciliada com o código e explicita a diferença para produção.

Gates aprovados: instalação limpa pelo lockfile, 223 arquivos/1.213 testes, tipos, lint, build isolada e 18 verificações de navegador Descobrir. Registro técnico e logs em `docs/DIARIO-AGENTS.md`, entrada de 2026-10-24. Dados, build publicada e serviços preservados. As dívidas da auditoria abaixo, incluindo instalação Anthropic e dependências, não foram resolvidas por esta consolidação.

Bloqueio externo: o ensaio de push com a credencial existente autenticou como `Anderson-Barcellos`, mas o GitHub recusou escrita com HTTP 403; SSH recusou a chave disponível. A consulta REST confirma acesso de leitura e a conta correta, mas não comprova permissão efetiva da credencial para Git push. Após liberar escrita da credencial para `Anderson-Barcellos/CHATGPT`, reconferir o remoto e enviar a consolidação junto do único commit anterior `c59ea2d`, já apresentado a Anders. Sem force push ou deploy.

Nova conferência em 2026-10-24 após Anders informar atualização do token: Bash principal autentica como `Anderson-Barcellos`; API do repositório informa `push: true` para a conta, mas o envio Git dos dois commits já autorizados (`c59ea2d`, `992b68d`) continua recusado com HTTP 403/exit 128. Sem credencial alternativa configurada no `gh`. Nenhum token exposto ou configuração global alterada; log em `/root/.cache/gaucho-discover-context-deploy/evidence/github-push.log`. A entrega nova do Descobrir ainda não tem commit e não entrou nessa tentativa.

Fechamento em 2026-10-27: o 403 vinha do `GH_TOKEN` só leitura que o `gh` prioriza; o `GITHUB_TOKEN` do `.bashrc` tem escrita (`env -u GH_TOKEN` + helper `gh auth git-credential` por chamada, sem alterar config global). Anders escolheu versionar o DeepSeek `low` do checkout; a build viva `NA3hXvWqxXMoGrvOjAOKz` ainda roda `max` até o próximo deploy a partir da main. Commit único com Descobrir no painel, largura do painel direito e avatares por provider, enviado junto de `c59ea2d` e `992b68d` em fast-forward. Gates: 223 arquivos/1.213 testes, tipos, lint (1 warning preexistente) e build isolada `HhhX-d4wUktJ5p6Si2U9G`. Faxina autorizada (worktrees, cópias de candidata, backups de deploy e `.next-before-sc2-*`) preparada em script e executada por Anders; os caminhos “(preservar)” citados acima e no `APACHE.md` passam a ser históricos, e o git main é a fonte de verdade.

Publicação em 2026-10-27 à noite: logos SVG de Claude/DeepSeek nos avatares e DeepSeek `low`, build `v33VHEZLnntZ8uAp4lyOi`. A fonte `/root/.cache/gaucho-git-sync-20261027/source` sustenta a `.next` viva e fica fora da faxina; produção e git voltam a coincidir.

#### Ditado ao vivo no chat e nas notas (`publicada`, 2026-10-23)

Anders autorizou implementar o transplante do STT para o Gaúcho. Candidata isolada em `/root/worktrees/gaucho-ditado-realtime`; `useSpeechToText` transmite pelo worklet e ponte autenticada, preserva gravação em memória para fallback HTTP e cancela callbacks antigos. Chat mantém o rascunho e não envia ao parar; notas exibem prévia e salvam uma única captura. Falha ao salvar conserva texto copiável. Sem seletor de modelo nem mudança no TTS.

DECISÃO: candidata preserva os defaults DeepSeek `max` da release atual, sem sobrescrever o WIP `low` no checkout vivo. Nova unit `chatgpt-transcription.service` e rota específica no snippet instaladas com autorização de Anders. Validação: 221 arquivos/1.193 testes, tipos/lint/build exit 0; oito cenários Chrome desktop/mobile com áudio/provedor sintéticos, incluindo recuperação e falha ao salvar. Build `BDr0Qzt70HLiGVp34_yrF`. Registro técnico e promoção dirigida em `docs/DITADO-REALTIME.md`. Publicado com autorização: saúde local/pública 200, Realtime e fallback com OpenAI real, Chrome público desktop/mobile com dados sintéticos e 23 assets/worklet conferidos. WIP/dados preservados; sem commit/push. Microfone real e Safari pendentes. Backups e evidências no registro técnico.

#### Intervalo do gesto de segurar (`publicada`, 2026-10-21)

Anders relatou feedback imediato ao começar a rolar. DECISÃO: aguardar 450 ms antes do feedback e 900 ms antes do menu; impedir que `contextmenu` originado por toque antecipe o temporizador. Movimento acima de 10 px, fim/cancelamento e desmontagem cancelam ambos os timers; clique direito e controles internos preservados. Candidata isolada derivada da build mobile publicada em `/root/.cache/gaucho-press-20261021/source`, preservando o DeepSeek vivo e o WIP alheio. Continuação da correção mobile com publicação já autorizada.

Publicada build `VpqUQkfWDgyJNn4Tx8i-w`, serviço reiniciado e health local/público 200. Validação: 215 arquivos/1.141 testes, lint, TypeScript e build exit 0; Chrome mobile/desktop passou toque curto, arrasto, espera, contextmenu, abertura/edição/cancelamento e clique direito. Browser plugin indisponível; Playwright com dados sintéticos. Safari nativo permanece sem validação em aparelho. Evidências em `/root/.cache/gaucho-press-20261021/evidence`; backup `/root/.cache/gaucho-deploy/20261021T172749Z/next-before`. Preservar fonte da build; sem commit/push.

#### Experiência mobile: teclado, zoom, edição e gesto (`publicada`, 2026-10-21)

Anders autorizou implementar e publicar após o review, confirmando o destino sonaris.us e o restart. Build `6dxYdQfcARJRrT0-1qEkK` publicada em `sonaris.us/chat`; `chatgpt.service` reiniciado, health local/público 200 healthy, JS/CSS públicos idênticos aos validados e agendadores restaurados. Origem que deve ser preservada: `/root/.cache/gaucho-mobile-20261021/source`; backup anterior: `/root/.cache/gaucho-deploy/20261021T163104Z/next-before`.

Implementados: fonte de 16 px nos campos mobile; separação de zoom/teclado; acompanhamento do pan sem disputa de scroll; editor limitado ao espaço disponível, com rolagem interna e ações acessíveis; pausa do auto-scroll durante edição; Enter insere nova linha no celular; envio bloqueado durante geração preserva o texto; gesto de segurar com tolerância, cancelamento e feedback compatível com movimento reduzido. Desktop preservado.

DECISÃO: a auditoria paralela abaixo revelou seis arquivos DeepSeek que diferiam da build viva. A candidata conserva esses seis arquivos da origem publicada em 15/10 (`max`); o WIP `low` foi preservado no checkout, sem entrar na publicação mobile. Sua reconciliação continua sendo outra frente. O registro de auditoria abaixo descreve o estado anterior a esta publicação e permanece preservado.

Validação: 215 arquivos/1.139 testes, TypeScript, lint e build isolado, todos exit 0; 4 cenários de chat (320/390/paisagem/desktop), 6 de sidebar e 7 de Descobrir. Teclado foi simulado; comportamento nativo Safari/PWA depende da conferência no iPhone. Evidências e histórico de tentativas em `/root/.cache/gaucho-mobile-20261021/evidence`; comandos e detalhes em `TEST_LOGS.md`. Sem commit ou push nesta rodada. Dívida de QA: o smoke de sidebar precisa aguardar a redução visual antes de medir a largura; nesta rodada isso foi aplicado somente à cópia temporária do harness, preservando a asserção original.

#### Auditoria do checkout de produção em sonaris.us (`proposta`, 2026-10-21)

Auditoria somente-leitura iniciada a pedido de Anders a partir do servidor antigo, com SSH para o host principal `179.199.129.144`. O erro local antigo de chave `deepseek-v4.1-Flash` com capitalização divergente **não existe no Sonaris**: o destino usa o ID canônico `deepseek-flash`, aliases coerentes e `isDeepSeekModel()` atualizado. Nenhuma correção, publicação, restart, commit ou push foi feita nesta rodada.

Estado a preservar antes de qualquer integração: `main` está em `c59ea2d`, um commit à frente de `origin/main` (`b8cc7b9`), com 76 arquivos rastreados modificados e 11 não rastreados. Esse WIP reúne migração de modelos, Claude/Anthropic e infraestrutura; a branch `codex/claude-chat-20261015` contém o histórico sintético da entrega publicada. A build viva `s8Q5n0uSF_K2_bQfWeKMa` veio de `/root/.cache/gaucho-claude-20261015/source`; serviço, timers/path e health local/público estão ativos/HTTP 200. **Preservar** WIP, dados, `.env*`, build de origem e backup `/root/.cache/gaucho-deploy/20261015T110653Z/next-before`.

Achados para a próxima sessão, em ordem:

- **P1 — fonte e produção divergem no DeepSeek:** seis arquivos de fonte/teste mudaram depois da origem da build publicada. O checkout atual fixa `reasoning_effort: "low"`; a build viva ainda contém o comportamento anterior `max`. Um restart não resolve; rebuild publicaria também todo o WIP atual. Primeiro reconciliar e versionar exatamente o conjunto pretendido, depois validar/publicar como uma unidade.
- **P1 — instalação não reproduz Claude:** o serviço vivo carrega `/etc/chatgpt/anthropic.env` por `50-anthropic.conf`, mas esse drop-in segue não rastreado e `deploy/install.sh` instala apenas `20-xai`, `30-discover` e `40-host`. Uma instalação/recuperação nova perderia Anthropic, apesar de código e documentação oferecerem Claude. Versionar o drop-in sem segredo, exigir/verificar a fonte privada e cobrir o instalador com teste.
- **P1 — dependências de produção exigem triagem:** `npm audit --omit=dev` encontrou 12 vulnerabilidades (8 low, 3 high, 1 critical), incluindo Next 16.2.12, além de `adm-zip`, `sharp`, `source-map-js`, DOMPurify/KaTeX transitivos. Avaliar explorabilidade no uso real e atualizar em cópia isolada; não executar `npm audit fix --force` cegamente, pois as correções propostas incluem versões fora da faixa e quebra de KaTeX.
- **P2 — gates e higiene:** a suíte completa terminou com 1 arquivo falho, 212 aprovados; 1.124/1.126 testes passaram. Dois casos de `lib/server/soundcase/jobs.test.ts` estouraram o timeout de 5 s sob a suíte concorrente, mas o arquivo isolado passou 20/20 em 11,15 s. Tratar como flakiness/pressão concorrente até reprodução controlada. Lint: 0 erros e 1 warning; TypeScript: exit 0; build isolado: exit 0, 43/43, com três avisos antigos de tracing/Edge em `instrumentation.ts` e `next.config.ts`; `git diff --check`: exit 0.
- **P2/P3 — contratos auxiliares desatualizados:** `docs/MODELS.md` diz “máximo fixo” na tabela e `low` no texto; `scripts/smoke-studio-autocomplete-real.mjs` ainda chama `deepseek-v4-pro`; `scripts/smoke-grok-real.mjs` ainda chama `grok-4.7` como modelo de texto removido. Atualizar documentação e smokes para não produzir falso diagnóstico nem chamada paga indevida.

Retomada recomendada: (1) inventariar o WIP contra `codex/claude-chat-20261015`, `c59ea2d` e a origem da build, criando preservação recuperável sem dados privados; (2) estabilizar o gate SoundCase e corrigir os contratos de deploy/docs/smokes; (3) atualizar dependências com testes de regressão focados nas superfícies afetadas; (4) rodar os gates completos em checkout isolado; (5) só então propor commit/push e publicação, cada qual com autorização explícita. Evidência da auditoria isolada: `/root/.cache/gaucho-sonaris-audit-20261021.ZNH3Qu/source`.

#### Claude no chat (`pronta para revisão`, 2026-10-15)

Plano aprovado em `docs/plans/2026-10-15-claude-no-chat.md`: Sonnet 5.5 e Opus 5.5 no chat padrão com esforço até high, ferramentas web/memória e imagens de entrada; Gemini/Astra fora das novas escolhas do chat. Studio/Pulse e histórico preservados. Implementação em snapshot isolado `/root/.cache/gaucho-claude-20261015/source`, baseline e473f31 do estado local atual (inclui WIP anterior como base, sem modificá-lo na produção). Evidências em `/root/.cache/gaucho-claude-20261015/evidence`.

Credencial do STT retornou 401; Anders indicou então `CLAUDE_KEY` no shell do servidor antigo. Transferência protegida concluída para `/etc/chatgpt/anthropic.env` 0600; referência adicionada ao `.bashrc`, com backup privado. STT e antigo intactos. Models API confirmou os dois modelos com HTTP 200. Após autorização explícita de Anders para publicar e comitar, drop-in instalado e serviço reiniciado; health local/público e chat público com ambos os modelos retornaram 200. Sem push.

Validação integrada: 213 arquivos/1.126 testes, tipos, lint, build isolado 43/43 e oito checks Chrome desktop/mobile, todos exit 0. Texto/imagem reais com ambos; web search/fetch, citações e memória com Sonnet. Fixtures removidas e QA encerrado. Relatório: `docs/plans/2026-10-15-claude-no-chat-report.md`. Publicado em sonaris.us/chat: build s8Q5n0uSF_K2_bQfWeKMa, backup /root/.cache/gaucho-deploy/20261015T110653Z/next-before. Diff contra e473f31 aplicado preservando WIP; commits registrados na branch codex/claude-chat-20261015, também importada no repositório principal. A main mantém seu WIP; não houve merge do histórico sintético.

#### Equalização do Gaúcho Chat em sonaris.us (`pronta para revisão`, 2026-10-11)

Anders autorizou usar o servidor antigo como referência e equalizar o Gaúcho Chat e suas dependências no novo, com domínio definitivo `sonaris.us/chat`; desativação do servidor antigo fica para depois. Infraestrutura preparada e publicada: configuração xAI e autenticação interna Discover provisionadas com arquivos privados 0600, drop-ins 20/30/40, runner e units Discover instalados; domínio/callback alinhados por configuração pública carregada por último. Instalador atualizado para reproduzir esse provisionamento, com ativação explícita do timer. Build `iBusu7Tfp4qfNU5z-P428`, origem `/root/.cache/chatgpt-equalize-20261011/source` (preservar), backup `/root/.cache/gaucho-deploy/20261011T220824Z/next-before`. Serviço reiniciado, health local/público healthy 200, 28 vozes Grok pela API real local/pública e catálogo OpenAI 200. Google legado permanece sem configuração/conexão, como no antigo.

Validação: 21 testes focados, 212 arquivos/1.085 testes completos, TypeScript/lint/build 43/43, formato das units, 6 cenários de browser, 5 checks de ownership Studio e 4 cenários de login/health publicados; todos exit 0. Um aviso antigo de lint e três avisos antigos de build preservados. Após a cópia, health local/público, Grok/OpenAI, autenticação interna Discover e disponibilidade protegida do Studio conferidos novamente. Kernel Python real executou fixture sintética na sandbox (NumPy/Pandas/Matplotlib/ipykernel), exit 0. Sem geração paga de smoke nem dados privados como fixture. Registro técnico: `/root/.cache/chatgpt-equalize-20261011/RELATORIO.md`.

Anders aprovou explicitamente usar os dados do antigo como referência, guardar backup completo do novo e deixar somente o novo executando as rotinas (“Perfeito! Podemos fazer assim sim!”). Transferência concluída com os dois chats parados e workers drenados: `data/`, `/root/studio-projects/` e configurações privadas copiadas sem emitir conteúdo; igualdade conferida por rsync checksum dry-run antes da promoção. Backup integral anterior em `/var/backups/chatgpt-equalize-20261011/cutover-20261011T221614Z/new-before`. Health confirmou 46 conversas, 18 memórias e persona nos dois hosts. Proprietário Studio remapeado corretamente para o usuário local. Novo com Pulse/SoundCase/Discover e path SoundCase enabled/active; antigos disabled/inactive, com chat antigo restaurado e saudável. O timer Discover verifica às 08h BRT e respeita a preferência copiada do app. Servidor antigo não desativado; commit/push não realizados. Desativação definitiva do antigo fica para decisão posterior.

#### Descobrir IA na lateral esquerda (`fechada`, 2026-10-10)

Plano aprovado em `docs/plans/2026-10-10-descobrir-sidebar.md`, com confirmação posterior de sobreposição: Descobrir abre à esquerda por cima do chat, sem dividir espaço, rola pela altura disponível e amplia para toda a área do aplicativo, mantendo conversa/rascunho, Pulse e leitura. Worktree `/root/.cache/gaucho-discover-sidebar-20261010`, branch `codex/discover-sidebar-20261010`, código `a1e078c`, base `9a177d9`. Validação: 212 arquivos/1.084 testes, tipos, lint e build isolada 43/43; browser final 6/6 cenários e página independente 7/7. APIs, dados privados, Studio e SoundCase preservados. Registro técnico em `docs/plans/2026-10-10-descobrir-sidebar-report.md`. Deploy e restart autorizados e concluídos: build `6fdxaKpSv_W__7S18fxZa`, backup `/root/.cache/gaucho-deploy/20261010T183015Z/next-before`, health local/público 200 healthy, JS/CSS públicos idênticos à build validada e agendadores retomados. Preservar worktree de origem. Anders conferiu e fechou: “Show de bola! Fechadinho meu velho!”, autorizando commit, integração na main e push. Fetch confirmou main local/remota em `9a177d9`, sem commits anteriores pendentes; sincronização abrange somente esta entrega e seu fechamento.

#### Descobrir IA: agendamento, TTS e acesso ao Studio (`pronta para revisão`, 2026-10-07)

Plano aprovado por Anders em `docs/plans/2026-10-07-descobrir-controles-tts-studio.md`; código em `8f154de`. Atualização automática a cada dois dias às 08h de São Paulo, interruptor persistente e previsão; pausa impede novos claims automáticos sem cancelar job já iniciado, manual preservado. Cada matéria abre TTS Grok/Orion sob demanda, sem Realtime; player único. Studio restaurado na navegação/rail/paleta, mantendo Descobrir e SoundCase.

Conjunto validado: 211 arquivos/1.075 testes, tipos, lint sem erros, build isolada `/chat` 43/43 e 7 cenários Playwright (1440/390/320 claro/escuro, API real sintética, TTS/Studio simulados). Aviso antigo de lint e avisos de build em código inalterado registrados. Capturas inspecionadas. Registro: `docs/plans/2026-10-07-descobrir-controles-tts-studio-report.md`.

Integração local na main inclui o feed publicado e o WIP web de viewport/deploy, preservado primeiro em `c3318b7`. Desktop Windows (aceitação pendente) e candidata de migração para sonaris.us permanecem separados. Publicação autorizada e concluída em 2026-10-07: build `6_32NVLtusWBg1p8kSENn`, backup `/root/.cache/gaucho-deploy/20261007T161559Z/next-before`, restart de chatgpt.service e health local/público 200. Agendadores retomados; nova frequência em vigor. Asset público da interface conferido byte a byte. Sem mudanças em dados pessoais ou proxy. Push pendente: a main inclui sete commits anteriores da fundação/refinamento Descobrir; AGENTS §6 exige confirmar sua inclusão junto da rodada atual.

#### Descobrir IA no lugar do atalho Studio (`pronta para revisão`, 2026-10-04)

Página `/discover` com cards de notícias recentes de IA, capa privada, narrativa expandida com fontes e assuntos preferidos. Curadoria própria até cinco matérias por rodada, atualização manual e timer diário às 08h BRT ativo; Studio e workspace Python preservados por URL direta. Refinamento publicado em 2026-10-04: Sol `medium`/verbosity `high`, narrativas de 6–9 parágrafos, rolagem própria e card aberto promovido ao destaque no desktop. Os três artigos iniciais foram reescritos atomicamente, preservando identidade e capas, com backup 0600. Build combinada `NJoCo5uxmVkV2ZNtMhzPJ`; 206 arquivos/1.053 testes, tipos, lint, build `/chat`, smoke sintético e público 1440/390/320, health local/público 200. Branch `codex/ia-discover-20261004`; plano e relatório em `docs/plans/`. Anders analisa o conteúdo e a interface; merge e push seguem pendentes.

#### iOS 27 na PWA: blur no topo e sobra embaixo (`estacionada por Anders`, 2026-09-27)

Context: pelo ícone da tela inicial (PWA, `black-translucent` + `viewport-fit=cover`), o iOS 27 pinta um blur sobre o topo e o header fica borrado; embaixo o app termina em 894 de 956 px (o WebKit desconta os 62 px da status bar). Na aba do Safari não acontece. Anders decidiu esperar a Apple ("deixemos assim um tempo").
Details: plano aprovado em `/root/.claude/plans/oi-claude-meu-velho-effervescent-swing.md` (folga `--gc-standalone-top-blur` via `--gc-safe-top` e frame esticado em standalone; fallback `statusBarStyle: "default"`, que exige reinstalar o ícone). Bloco 1 publicado: sonda em `/chat/viewport-probe`, link "Diagnóstico de tela (temporário)" na aba Ajuste (`611023b`).
Notes: retomar com o print da sonda aberta pelo ícone. Padding sozinho resolve o topo, não a base. Remover sonda e link quando fechar, ou se a Apple corrigir.
Achado de Anders (13:20): com a flag experimental **Fullscreen API** ligada no Safari (Ajustes → Apps → Safari → Avançado → Recursos Experimentais), a PWA abre em tela cheia, sem a sobra de baixo; o blur do topo continua. Depois de abrir e fechar o teclado a sobra volta: `useVisualViewport` grava em `--gc-visual-viewport-height` a altura curta que o WebKit informa após o teclado. Correção proposta: o hook só controla a altura com o teclado aberto e devolve ao CSS ao fechar; o dock em standalone ganha `env(safe-area-inset-bottom)` (o "Rec" encosta no indicador de home). A flag é contorno do aparelho e pode voltar ao padrão numa atualização do iOS.
Bloco 2a implementado em 27/09 14:55 (hook só controla a altura com teclado aberto; `data-standalone` + `--gc-standalone-bottom-gap`; dock com safe area descontada; campo de texto na sonda). Build `dCx1O7ggY_iV14A1BR53I` pronta para `npm run deploy -- --from /root/.cache/chat-ios27-probe`; falta validar no iPhone e commitar.

#### Modelos padrão por seção e `npm run deploy` (`publicada; script sem commit`, 2026-09-27)

Context: Anders pediu Luna `medium` como padrão e refinou: Deepsearch High em Sol `high`, Deepsearch Medium em Luna `medium`, Pulse em Sol `medium`; chat, Documento (fallback), Studio e SoundCase em Luna `medium` (`6919551`, push feito). Depois pediu um script de deploy.
Details: publicado por Anders às 12:53 com `npm run deploy -- --from /root/.cache/chat-ios27-probe` (build `uZstdqKc_MmvSHgrwQ8sT`; anterior `dsqMLjfxIWTvd7rQ7-JGu` em `/root/.cache/gaucho-deploy/20260927T155302Z/next-before`). Às 12:54 um `npm run build` acidental (autocomplete) no checkout vivo gerou `7DMbXZZvo_tF_boXyuW6o`, do mesmo código; é preciso um `systemctl restart chatgpt.service` para servidor e disco baterem, se ainda não foi feito.
Notes: `scripts/deploy.sh`, `scripts/deploy.test.ts`, `package.json#scripts.deploy` e docs estão sem commit, aguardando Anders. Proposta aberta: `prebuild` que recusa `npm run build` no checkout vivo. `/root/.cache/chat-ios27-probe` não pode ser apagado enquanto a build dele estiver no ar (a atual veio do checkout).

#### Deepsearch com prompt de agente único e modelos novos (`pronta para revisão`, 2026-09-26)

Publicação autorizada por Anders em 2026-09-26 ("Bora fazer deploy e push"), incluindo os 7 commits retidos (GPT-6 do Codex, TTS Grok/OpenAI do SoundCase, faixa com anexos, prompt de Deep Research): `origin/main` avançou `b73b2a3..b33aa05`; build isolada `/chat` `dsqMLjfxIWTvd7rQ7-JGu` instalada, build anterior `g3jqXnah4B4NI5lBaGERb` em `/root/.cache/gaucho-gpt6-deploy-20260926/next-before` e assets antigos retidos. Timers Pulse/SoundCase pausados na troca e religados; sem sessões Studio ativas. `chatgpt.service` ativo; health local/público 200 `healthy`, `/chat` anônimo 307, API anônima 401, CSS da cápsula servido publicamente. Sem alteração de Apache ou dados privados.

Desbloqueada em 2026-09-26: Anders confirmou que os IDs corretos são GPT-6. A migração do Codex (`codex/gpt6-usage-audit-20260924`, fechada em 24/09 mas nunca integrada) entrou no `main` por merge; Deepsearch Medium passou a `gpt-6-luna` e High a `gpt-6-sol`, ambos em `high`, e o composer lê o modelo exibido do mesmo `resolveDeepsearchProfile`. Quiz segue em `gpt-5.4` até decisão de Anders. A dívida do toggle Pro vazando no Deepsearch perdeu efeito: GPT-6 não oferece modo `pro`.

Anders pediu adaptar a skill deep-prose-research para um agente só, sem subagentes nem scripts, e trocar os modelos fixos: Medium → `gpt-6-luna` em high e High → `gpt-6-sol` em high. Feito na mesma worktree `claude/composer-capsule-20260925`: `lib/chat/deepResearchPrompt.ts` com apuração em rodadas R1–R4, registro interno de fontes e claims, planta, oito regras da prosa encadeada, Referências e Nota de cobertura; os pisos são Medium 3.500 palavras/20 buscas/15 fontes e High 8.000/40/35. `useChat` passa a usar esse prompt nos dois Deepsearch; o modo Documento segue com o prompt antigo. Bloqueio: `gpt-6-luna` e `gpt-6-sol` não estão em `lib/models/modelConfig.ts` e a conferência na API foi negada pela proteção de credenciais. Faltam confirmar os IDs, o contexto, a saída máxima e os preços antes de catalogar e trocar `lib/chat/deepsearchConfig.ts`. Dívida vista: o toggle Pro do usuário (`parameters.reasoningMode`) vaza para o perfil fixo do Deepsearch.

#### Composer mobile em cápsula e anexo de volta (`pronta para revisão`, 2026-09-25)

Anders pediu devolver o botão de anexos e redesenhar a faixa mobile, que tinha ficado apertada (controles de 30 px). Plano em `/root/.claude/plans/e-a-claude-como-adaptive-tome.md`; implementação isolada na branch `claude/composer-capsule-20260925` (worktree `/root/.cache/gaucho-composer-capsule-20260925`, base `b73b2a3`). Faixa única: `+` (Arquivo/Imagem), lupa de modos (Documento, Deepsearch Medium/High e Quiz — escolha de Anders), cápsula com modelo/raciocínio/Pro sob uma borda com divisórias, Rec com duração `mm:ss` durante a gravação e envio. Controles de 36 px (32 px abaixo de 360 px) com alvo de toque vertical de 44 px por pseudo-elemento; só o modelo cede espaço e trunca. DECISÃO: layout em cápsula, a opção recomendada, porque a pergunta de layout ficou sem resposta. Bugs corrigidos: Quiz inalcançável no mobile; menu Documento do desktop sem o item Documento; Rec sem duração; "Parar geração" exibido durante a transcrição (agora envio desabilitado com spinner). Continua aberto: o tooltip de modelo bloqueado no Deepsearch nunca aparece porque o botão fica `disabled`/`pointer-events-none`; o conserto pede um wrapper e ficou fora desta entrega.

Validação: 194 arquivos/992 testes, TypeScript, lint (0 erros, 1 warning anterior), build `/chat` isolado e `git diff --check` aprovados; QA Chrome 16/16 cenários mobile e desktop sem overflow nem `pageerror`. Detalhes em `TEST_LOGS.md`; capturas em `/root/.cache/gaucho-composer-capsule-evidence`. Sem commit, push, publicação, restart ou dados privados.

#### TTS OpenAI ou Grok para arquivo SoundCase (`fechada`, 2026-09-25)

SoundCase escolhe Grok ou OpenAI para o TTS do arquivo final independentemente da leitura Realtime; novas preferências iniciam em Grok/Orion, preferências e versões antigas sem provedor continuam OpenAI. Provedor e voz xAI ficam no snapshot da versão e na projeção do acervo. O worker usa WAV da xAI, converte os chunks localmente para FLAC retomável e monta MP3/FLAC/WAV; falhas não trocam o provedor silenciosamente. Luna continua com direção e capa; instruções de voz OpenAI ficam ocultas no modo Grok. Contratos em `docs/API.md`, `docs/ARCHITECTURE.md` e `docs/MODELS.md`.

Gates: 195 arquivos/996 testes completos, TypeScript, lint do fonte (0 erros, 1 warning anterior), build `/chat` isolado (42 páginas) e `git diff --check` aprovados. Testes de UI renderizada e worker com xAI simulada passaram; não há suíte Playwright configurada. Sem chamada real paga, dados persistidos de teste ou publicação do novo código. Durante a validação, um build foi iniciado por engano no checkout produtivo e interrompido; a `.next` anterior foi restaurada da cópia isolada exata `g3jqXnah4B4NI5lBaGERb`, com health local/público e asset público 200, serviço ativo e sem restart. Registro técnico no fim de `docs/DIARIO-AGENTS.md`.

Anders fechou a entrega em 2026-09-25 (“Fechado meu velho!”). Fechamento somente documental; código novo segue local, ainda não publicado.

#### Composer mobile com folga e ondinha no STT (`fechada`, 2026-09-25)

Plano e correções de Anders em `docs/plans/2026-09-24-composer-mobile-stt.md`; implementação isolada na branch `codex/composer-mobile-stt-20260924`, base `2e0e37b`. A barra mobile ficou numa linha, com a lupa da Pesquisa à esquerda, modelo/raciocínio/Pro, voz e envio. Anders pediu retirar o botão “+” de anexos; colar imagem e arrastar arquivo continuam. O botão “Rec” mostra ondinha apenas durante a gravação real; movimento reduzido é estático. `overflow: clip` no frame impede o deslocamento horizontal observado ao escolher modelo. APIs e dados privados permanecem preservados.

Validação final: 194 arquivos/990 testes, TypeScript e build isolado aprovados; lint sem erros e com um warning anterior. Chrome/Playwright confirmou a faixa única sem recorte/overflow em 320, 390, 430 px, paisagem curta e desktop; Sol/Pro e menu Pesquisa funcionaram, sem `pageerror`. A ondinha e o movimento reduzido foram validados na rodada inicial; Anders aprovou visualmente a correção (“Bah ficou trrrrri”). Registro e capturas em `docs/plans/2026-09-24-composer-mobile-stt-report.md`.

Publicação autorizada em 2026-09-25: `main` avançou por fast-forward até `f5888ba`; build isolada `/chat` `g3jqXnah4B4NI5lBaGERb` instalada, build anterior preservada em `/root/.cache/gaucho-composer-deploy-20260925/next-before` e assets antigos retidos. `chatgpt.service` reiniciado e ativo; health local/público 200 `healthy`, login 200, acesso anônimo ao chat 307 para login, manifests novo e anterior 200. Sem alteração de Apache ou dados privados. Commit do registro `f9feb97` enviado com a entrega a `origin/main`. Anders declarou a entrega fechada em 2026-09-25.

#### GPT-6 Sol/Luna e apuração do gasto de 16/09 (`fechada` por Anders, 2026-09-24)

Plano aprovado por Anders em `docs/plans/2026-09-24-gpt6-e-auditoria-de-uso.md`; implementação isolada em `codex/gpt6-usage-audit-20260924`, base `2e0e37b`. Astra, Sol e Luna formam as escolhas OpenAI em chat, Studio e Pulse; Luna segue default, Terra sai das novas escolhas e IDs GPT-5.6 salvos resolvem para GPT-6 sem reescrever históricos. O botão `pro` da família 5.6 não aparece nos novos modelos. Preços locais e documentação foram atualizados. Gates: 194 arquivos/996 testes, TypeScript, lint sem erros (um warning anterior), build `/chat` isolado 42/42 e smoke Chrome desktop/mobile passaram. Anders fechou a entrega e autorizou commit/push da branch em 2026-09-24; publicação em produção não foi autorizada.

Auditoria local de 16/09: 1 `POST /chat/api/chat`, 2 `POST /chat/api/studio/assist`, nenhum novo job background e nenhum run Pulse; 32 reconciliações de job são consultas, não 32 gerações. Metadados do snapshot atual não mostram mensagem salva nesse dia. Anders identificou o Playground da OpenAI como origem provável, o que é compatível com cobrança via API, mas chave e valor não podem ser atribuídos sem CSV Usage/Costs. Evidência e limites em `docs/plans/2026-09-24-gpt6-e-auditoria-de-uso-report.md`.

#### Orion Realtime + TTS MP3 no mini-player (`fechada`, 2026-09-23)

Chat e Pulse compartilham TTS xAI MP3 com Orion como opção inicial e Grok Realtime Orion como opção manual. O TTS usa trechos progressivos, cache, seek e remux server-side do download completo; o Realtime usa token efêmero, turnos e PCM. Abrir o player não inicia áudio. SoundCase e as rotas OpenAI legadas conservam seus contratos. `ttsPreferences.mode` e velocidade seguem ativos; campos antigos de voz, formato e instruções continuam persistidos, mas não são enviados à xAI. Gates locais: 194 arquivos/989 testes, TypeScript, lint do fonte (0 erros, 1 warning anterior), remux de MP3 real sem erro de decoder e build `/chat` isolada (42 páginas) aprovados.

Publicação autorizada por Anders em 2026-09-23: build `KhPboi2KcAMFtcuOOMWiJ` instalada, anterior `aJPIu6zJdyljl43INV-L_` preservada em `/root/.cache/chat-orion-deploy-20260923/next-before`, assets antigos retidos e `chatgpt.service` reiniciado. Health local/público 200 `healthy`; timers ativos; três novas rotas anônimas 401. Smoke real autenticado público: dois trechos TTS Orion, MP3 remuxado e decodificado, Realtime com 183.840 bytes PCM e primeiro áudio em 2.087 ms. Chrome desktop/mobile com conversa sintética mostrou os dois motores e zero pageerrors/escritas. Amostras e capturas no diretório de deploy. Anders aprovou o resultado e fechou a entrega em 2026-09-23; sem alteração de dados privados, Apache, commit ou push.

#### Segurança e operação — sete achados do review (`pronta para revisão`, 2026-09-22)

Plano aprovado por Anders em `docs/plans/2026-09-22-review-seguranca-operacao.md`; implementação isolada em `codex/review-seguranca-operacao`, base `0adcfe3`. Inclui auth obrigatória em produção, readiness sem mutações/liveness separado, exclusividade de runtime, propriedade de sessões Studio, scripts seguros, remoção de fuser da unit e token Pulse por stdin. Domínio `sonaris.us`, migração, merge, push e publicação ficam fora. Registro técnico em `docs/plans/2026-09-22-review-seguranca-operacao-report.md`.

Validação integrada: 189 arquivos/976 testes; TypeScript e lint exit 0 (um warning anterior), build isolada 42/42 exit 0. Nove verificações de build/HTTP/login desktop-mobile e cinco de processos/systemd sintéticos passaram; capturas conferidas com shell/composer carregados. Revisão independente aprovada. O smoke revelou que Next absorvia falhas do hook sem encerrar: corrigido com fail-stop explícito, testado na build. Units Studio legadas não são paradas automaticamente; transição de sessões e versões antigas sem locks exige drenagem no futuro deploy autorizado. Sem publicação, push, dados privados ou alteração do domínio.

Publicação autorizada posteriormente por Anders em 2026-09-22 (“Podemos publicar e eu reviso?”): main avançou por fast-forward até `2584921`; build validada `fQ5aGOE2G9BIiCdmil9-L` instalada com 20 assets antigos preservados e backup em `/root/.cache/gaucho-security-deploy-20260922/next-before`. Unit sem fuser instalada, daemon-reload/restart concluídos; sem sessões Studio ou workers ativos no corte. Agendadores pausados durante a troca e restaurados. Readiness/liveness local e público 200, acesso anônimo 401, sessão autenticada e Studio habilitado confirmados. UI pública 1440/390 px com dados sintéticos passou sem pageerrors; capturas conferidas. Sem push, mudança de domínio/proxy ou geração paga. Estado segue pronta para revisão, agora publicada para Anders.

#### Grok 4.7 e Realtime experimental no SoundCase (`pronta para revisão`, 2026-09-21)

Anders aprovou substituir todos os usos ativos do GPT-5.4 mini por Grok 4.7 com reasoning `medium`, mantendo Luna como default do chat, e experimentar texto → voz Grok Realtime somente no SoundCase. O TTS/arquivo OpenAI permanece preservado. Execução isolada na branch `codex/grok-chat-soundcase`; plano em `docs/plans/2026-09-21-grok-chat-soundcase.md`, evidências em `docs/plans/2026-09-21-grok-chat-soundcase-report.md`. Publicação não autorizada por esta implementação.

Implementação `d452d83`: provider xAI, compatibilidade de IDs mini, stream/nonstream e ferramentas, background local com cancelamento/recovery sem repetição cobrada, Pulse/Studio/extrações e leitura Grok por token efêmero. Gates: 183 arquivos/928 testes, TypeScript, lint sem erros (um warning anterior), build isolada 41/41 e 34 verificações Playwright desktop/mobile. Voz real: 28 vozes disponíveis, primeiro áudio em 2029 ms e transcrição fiel do trecho sintético; WAV nas evidências. Ressalva: duas chamadas reais de texto retornaram 200, mas recusaram a instrução artificial `PRONTO`; smoke de obediência textual falhou e não deve ser apresentado como aprovado. Revisão local pronta; qualidade da voz e essa limitação upstream ficam explícitas para aceitação. Produção e dados privados preservados.

Publicação autorizada por Anders em 2026-09-21 (“Bora então que vou revisar pra nós!”): `main` avançou por fast-forward a `bc8dd1d`; publicada a build isolada já validada `raY9v6DYHbbAxp2R0PApb`, com 17 assets antigos retidos para abas abertas e backup em `/root/.cache/grok-deploy-20260922/next-before`. `chatgpt.service` reiniciado; health local/público 200/healthy, novas rotas anônimas 401, catálogo real autenticado 200 com 28 vozes e no-store. As 34 verificações de UI também passaram pela URL pública com dados/áudio simulados. Chave provisionada no env protegido do serviço via drop-in, sem alterar `.env.production` ou expor valores. Sem push, modificação de dados privados, vhost ou reload Apache. Estado segue pronta para revisão, agora publicada para Anders.

#### Barra de ações do assistente contida no mobile (`pronta para revisão`, 2026-09-17)

Context: após os retratos entrarem nos balões e a resposta do assistente ocupar 100% da largura mobile, a barra de oito ações continuava aplicando `margin-left: -2.31rem`, compensação da antiga coluna externa do avatar. O primeiro botão ficava cortado à esquerda no celular.

Details: o commit local `f446849` remove o modificador `gc-message-quick-actions-wide` do markup e a regra CSS que expandia/deslocava a barra. `width: fit-content`, `max-width: 100%`, quebra natural, sete ações fixas mais `Regenerar` condicional e alvos táteis de 40 px foram preservados. `app/globals.visual.test.ts` fixa a ausência da compensação negativa. `DECISÃO:` o QA de browser usou Chrome/Playwright com `page.setContent()`, DOM sintético e o CSS real da build isolada, sem subir outra instância Next, porque `instrumentation.ts` executaria o cleanup por wildcard das units Studio vivas.

Notes: 172 arquivos/861 testes passaram; TypeScript exit 0. O lint bruto confirmou a contaminação conhecida do snapshot `.next-before-sc2-20260906T170822Z` (4.446 erros/88.384 warnings, exit 1); excluindo somente esse caminho, terminou com zero erros, um warning anterior de `_content` e exit 0. Build `/chat` em cópia isolada com hardlinks passou, 41/41 páginas, com o warning conhecido de NFT tracing do Studio. QA Chrome/Playwright: 10/10 cenários em 320/390/430/767 e 956×440, claro/escuro; 320 quebra em duas linhas, 390/430 mantêm oito ações em uma, primeiro/último botão inteiros, 40×40 px, zero overflow em documento/thread/balão/barra e zero pageerror/console error. Evidências em `/root/.cache/chat-mobile-actions-qa-uiiYST`; produção, serviços, `.next` viva, provider e dados privados não foram tocados.

#### Web search no assistente do Studio (`fechada` por Anders, 2026-09-16)

Context: Anders percebeu que a chamada OpenAI do assistente contextual do Studio não declarava web search. A auditoria confirmou uma proibição intencional em quatro camadas: `tools: []`, prompts sem web, testes que fixavam o modo tool-free e consumidor SSE que ignorava progresso/citações. Anders aprovou web search automático no painel lateral, mantendo a assistência de células sem tools, e pediu para não sobrescrever reasoning nem verbosity (defaults `medium` do modelo).

Details: `lib/server/webSearchTool.ts` centraliza a mesma configuração usada pelo chat (`web_search_preview`, contexto `medium`, localização aproximada `BR`). `lib/server/studioAssistant.ts` a expõe somente quando não há `cell`, preserva `store=false` e não envia `reasoning`/`text.verbosity`. O stream do Studio passou a reutilizar o redutor do chat para `web_search_call` e `url_citation`; mensagens persistem citações HTTP(S), limpam o estado transitório de busca ao restaurar e o painel mostra `Pesquisando na web…` mais uma superfície de Referências. Notebook continua retornando/aplicando somente o bloco Python e `tools: []`. Contratos atualizados em `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/API.md`, `docs/ARCHITECTURE.md` e `/etc/apache2/APACHE.md`.

Notes: 36/36 testes focados e 860/860 testes completos passaram; TypeScript exit 0; lint em worktree limpa, 0 erros e um warning anterior de `_content`; build `/chat` isolada aprovada com o warning conhecido de NFT tracing do Studio. Smoke Playwright desktop com workspace e SSE simulados confirmou status de busca, texto final com marcador `[1]`, link HTTPS clicável e zero pageerror/console error; evidência em `/root/.cache/studio-websearch-validation-b7lb6e/studio-websearch-final.png`. Produção não recebeu build/restart. Dívida descoberta: qualquer segundo `next start` executa `stopOrphanedStudioUnits()` por wildcard e pode encerrar uma sessão viva da produção; aconteceu com `gaucho-studio-term-b05b8e43.service` durante o primeiro smoke isolado (Anders confirmou que não havia nada importante). Próxima frente proposta, separada desta entrega: marcar units com o `INVOCATION_ID` dono de `chatgpt.service` e proteger o boot por lock/role explícito, limpando somente units da invocação anterior.

Fechamento: Anders revisou o resultado e declarou a entrega fechada. Informou também degradação de performance corrente na OpenAI, separando eventual latência upstream do comportamento validado localmente. O fechamento não autoriza deploy, restart, commit ou push.

#### Sessões Codex via `exec` — Hammer Codex e Gaze (`ativa`, 2026-09-14 15:20)

Context: a Entrega 2 do Gaze (migração do histórico V1 + Série unificada) foi feita pelo fluxo em dois passos: o `gpt-5.6-sol` em `codex exec -s read-only` escreveu o plano no estilo do §4 a partir de um pedido vago na voz de Anders (entrevista virou a primeira seção; 10/10 no gabarito cego); Anders respondeu quatro temas; o `gpt-6-astra` em `xhigh` executou os cinco grupamentos numa rodada (72 min, 918 k tokens, zero intervenções) com o supervisor (Claude) commitando por grupamento. Resultado na branch `codex/run-entrega2-migracao-20260914` (worktree `/root/Gaze/.worktrees/run-entrega2-migracao`, 5 commits sobre `ab7c0cb`), verificação independente idêntica ao relatório: `test:v2` 820/820, raiz 1334/1334, smoke 516/516, lint e boundaries 0, builds 144954/150000 e 109874/180000 gzip. À tarde, sessão de leitura das injeções e do catálogo de modelos.

Details: os runs usam só o Codex padrão (`~/.codex/config.toml` + `/root/.codex/AGENTS.md`); por sessão entram apenas `-m`, `-c model_reasoning_effort`, `-s` e o `env -u` das chaves mortas. A chave de injeção developer é `developer_instructions` (linha 148, núcleo v5.0). Em 0.153.3 um profile é o arquivo `~/.codex/<nome>.config.toml` ativado por `--profile <nome>`; ele substitui `developer_instructions` (não soma) e, se só trouxer `model`, herda o global; `-c developer_instructions=` também substitui. Proposta aberta, aguardando sinal de Anders: bullet **Modo delegado (`codex exec` sem TTY)** no §4 do AGENTS.md global ou no fim de `developer_instructions`, com: entrevista vira a primeira seção do plano; `.git` somente leitura, supervisor commita por grupamento a partir do relatório; gates pesados sequenciais; nunca push, merge, deploy, `.env*` ou `data/`; mensagem final nos quatro blocos. Opcional `delegado.config.toml` só com modelo, effort e sandbox. O `prompt.md` fica com worktree, branch e base, caminhos do plano e do relatório, portas e o pedido. `models_cache.json` é o catálogo servido pelo backend com o prompt base por modelo (`model_messages.instructions_template`); o do Astra (21.261 chars) é byte a byte o `base_instructions` gravado no `session_meta` do rollout. Fixar a versão do CLI não fixa esse prompt: os próximos `verify.sh` devem registrar o SHA-256 do template e o ETag. `persistent_instructions` (só Astra) manda executar follow-ups além do pedido, contra o escopo negativo: nunca ligar. `gpt-5.3-codex-spark` proíbe testes e verificação e manda ASCII: nunca usar em projeto de Anders. Kits: `/root/.cache/gaze-plan-20260914/` (prompt.md, launch.sh, plano.md, gabarito-claude.md) e `/root/.cache/gaze-run-20260914-astra/` (prompt.md, launch.sh, exec.log, verify.sh, verify.log, NEXT.md); rollout do Astra em `/root/.codex/sessions/2026/09/14/rollout-2026-09-14T11-03-29-01a0a03a-e5e7-7ec2-8e3f-a6bd00f281b0.jsonl`.

Notes: pendências que só Anders decide: merge `--no-ff` da branch na main do Gaze, deploy (`npm run build:v2:web` em `/root/Gaze`), `systemctl restart linhafixa.service`, prova real no browser dele (baixar pacote, reconciliar contagens, migrar, abrir a Série) e fechamento da Entrega 2 e do BUNDLE Bancada; `/gaze` na 3060 ainda serve a build antiga. Entrega 3 (captura livre, arquivo, ajustes, recall, aposentadoria de `/gaze-v1`) entra pelo mesmo fluxo: pedido vago de Anders, plano pelo sol em read-only numa worktree nova cortada da main depois do merge, entrevista respondida, Astra `xhigh` com supervisor. Rotina de lançamento: `env -u CODEX_API_KEY -u OPENAI_API_KEY -u OPENAI_api_key`, `echo 1 > /proc/sys/vm/drop_caches` antes, `setsid nohup … & disown`, pgrep com `[c]odex-linux-x64.*<marca>`; nunca rodar no checkout `/root/Gaze` que serve a 3060; Chrome no sandbox precisa de `XDG_CONFIG_HOME`/`XDG_CACHE_HOME` em `/tmp`; smokes longos morreram com SIGTERM três vezes dentro do sandbox do Astra e passaram repetidos em TTY. A worktree `plan-migracao-serie` e as 14 worktrees antigas podem ser removidas. Primeiro passo da próxima sessão: Anders decide o merge e o deploy da Entrega 2; depois montar o kit da Entrega 3.

#### Reatividade mobile para iPhone 17 Pro Max — teclado, paisagem e safe-area (`fechada` por Anders, 2026-09-13)

Context: Anders pediu que o layout mobile seguisse boas práticas de reatividade e fluência no iPhone 17 Pro Max, suspeitando de redundâncias nos polimentos anteriores. Auditoria confirmou: nenhum tratamento de `visualViewport` (o Safari empurra a página ao abrir o teclado), paisagem de 956 × 440 pt caindo no layout de tablet, `viewportFit: cover` sem safe-area lateral, `backdrop-filter` e animação `layout` por balão, e sujeira (classe `gc-mobile-density` sem CSS, `lg:hidden md:hidden`, tokens `--gc-shell-*` mobile duplicados e mortos em `:root`, fallbacks triplos em `gc-device-frame`). Bloco aprovado por Anders sem alterar densidade, cores ou desktop.

Details: `lib/layout/breakpoints.ts` ganha `SHORT_LANDSCAPE_MAX_HEIGHT` e `MOBILE_MEDIA_QUERY`; `hooks/useIsMobile.ts` passa a usá-la; `hooks/useVisualViewport.ts` (novo) grava `--gc-visual-viewport-height` e `data-keyboard-open` no `<html>` e é montado em `WorkspaceFrameV2`. `app/globals.css`: `@custom-variant md` negando a paisagem curta com toque, blocos mobile com a lista equivalente, `gc-device-frame` seguindo o visual viewport, dock sem safe-area inferior com teclado aberto, utilitários `gc-safe-x/left/right`, balão do assistente sem blur no mobile, `overscroll-behavior: contain` no viewport de rolagem, `touch-action: manipulation` sob `pointer: coarse`, remoção dos tokens `--gc-shell-*` do `:root` mobile e do fallback triplo. `WorkspaceLayoutV2.tsx`: hook montado, `gc-safe-x` no shell, `gc-safe-left/right` nos sheets, `w-full` no painel, limpeza de `gc-mobile-density` e `lg:hidden md:hidden`. `MessageBubble.tsx`: `layout` desligado no mobile. DECISÃO: paisagem curta recebe o layout mobile inteiro (rail e painel em sheet, composer mobile) em vez de um layout intermediário; SoundCase (`SoundCase.module.css`) e Studio não foram tocados. Alvo tátil de 40 px mantido por decisão anterior de Anders. `-webkit-tap-highlight-color` e `text-size-adjust` já vêm do preflight do Tailwind.

Notes: testes novos `hooks/useIsMobile.test.ts` e `hooks/useVisualViewport.test.ts`; contratos em `app/globals.visual.test.ts` e `WorkspaceLayoutV2.test.tsx`. QA Chrome/Playwright emulando iPhone (440 × 956 e 956 × 440, claro/escuro, welcome, rail, painel, foco no composer): antes/depois em `/root/.cache/chat-mobile-iphone-evidence` (harness no scratchpad da sessão, cópia em `/root/.cache/chat-mobile-iphone-qa.mjs`). Depois: paisagem sem rail de tablet, thread visível 244 px (antes 210), balão sem blur, `overscroll-behavior: contain`, `touch-action: manipulation`, zero overflow e zero pageerror; retrato pixel-idêntico. O teclado do iOS não é emulável no harness: conferir no aparelho após deploy. Gates completos registrados em `TEST_LOGS.md`. Sem commit ou push.

Publicação 2026-09-13: após autorização de Anders, build do checkout gerada (`8ndcAnvQfhPrcaqYHYT8V1`) e `chatgpt.service` reiniciado; build anterior `d4RKONEnNLmGGtDQDtGUA` preservada por hardlinks em `/root/.cache/chatgpt-next-before-iphone-20260913T2112Z`. Health local e público `healthy`; o chunk CSS publicado contém `--gc-visual-viewport-height`, `max-height:500px` e `touch-action:manipulation`. Apache, dados privados, commit e push intactos. Anders validou no aparelho e fechou a entrega. Commit `607539a` em `main` (inclui, por decisão de Anders, o trabalho não versionado do Codex: P8, densidade 92%, SoundCase source, Pulse, Studio) e push para `origin/main` feito com a credencial gravada do `gh` (o `GITHUB_TOKEN` do ambiente da sessão não tem escrita neste repositório).

#### Refinamento mobile da P8 — densidade responsiva de 92% (`pronta para revisão`, 2026-09-12)

Context: após a compactação de mensagens e seletores, Anders mostrou a superfície real no celular e observou que o conjunto ainda ficava grande em 100%; o zoom manual de 92% dava a proporção desejada. Aprovou reproduzir esse resultado por componentes responsivos, nunca por `zoom` ou `transform: scale`, em todo o Chat mobile e com uma linha no composer a partir de 390 px.

Details: `app/globals.css` concentra a nova régua mobile: header, navegação, welcome, thread, balões, metadados, menus e controles usam dimensões aproximadamente 8% menores; tipografia respeita pisos de leitura, textarea permanece em 16 px e alvos coarse-pointer ficam em 40 px. `WorkspaceLayoutV2` e `CommandComposerContainerV2` deixam Anexo/Modelo/Raciocínio/Pro/Rec/Pesquisa/Enviar em uma linha a partir de 390 px, sem scroll; abaixo disso o grupo quebra em duas linhas. O modelo trunca somente o rótulo visual, e o chevron de Pesquisa aparece a partir de 430 px. A barra com oito quick actions ocupa também a coluna do avatar no mobile para caber numa linha em 390 px sem reduzir o alvo tátil; a barra de sete ações mantém o alinhamento original. Desktop, SoundCase, Studio, stores, APIs, dados e funções foram preservados.

Notes: 170 arquivos/843 testes aprovados; TypeScript e `git diff --check` sem erros; build `/chat` em cópia isolada aprovada com o warning anterior de NFT tracing do Studio. Chrome/Playwright com touch/coarse pointer: 12/12 cenários em 320/390/430/767/768/1280 px, Daybreak/Midnight, zero overflow e zero pageerror; composer e quick actions ficam em uma linha em 390 px ou mais e quebram em duas em 320 px. O `npm run lint` completo entrou no snapshot não versionado `.next-before-sc2-20260906T170822Z` e retornou 4.446 erros/88.384 warnings no JavaScript compilado; repetido com somente esse artefato ignorado, o fonte teve zero erros e o único warning anterior de `_content`. Evidências enxutas (6 pares JPEG + métricas) em `/root/.cache/chat-mobile-density-92-evidence`, 572 KB; cópia de build removida após validação. Sem commit, push, publicação, restart, provider ou dados privados.

Publicação 2026-09-12: após autorização de Anders, a build do checkout atual foi gerada no diretório de produção e `chatgpt.service` foi reiniciado. Build publicada: `d4RKONEnNLmGGtDQDtGUA`; build anterior `PULk1bmsSMh4DkcifsDMz` preservada por hardlinks em `/root/.cache/chatgpt-next-before-density92-20260912T2148Z`. Serviço ativo, health local e público `healthy`; o CSS publicado respondeu 200 nas duas rotas e contém `--gc-mobile-touch-target:2.5rem`. A primeira consulta, feita imediatamente após o restart, encontrou a janela transitória de subida (conexão recusada local/503 público); cerca de dois segundos depois ambos os health checks estabilizaram. Sem alteração no Apache, dados privados, commit ou push.

#### Refinamento mobile da P8 — mensagens e seletores (`pronta para revisão`, 2026-09-12)

Context: Anders aprovou compactar espaços e caixas no celular, preservando letras. Durante a execução, esclareceu que a rolagem horizontal indesejada era da faixa de seleção de modelo e pediu redução de aproximadamente 10%.

Details: `app/globals.css`, `CommandComposerContainerV2.tsx` e `WorkspaceLayoutV2.tsx` ajustam balões ao conteúdo (padding 8 × 10 px), menus de modelo/raciocínio, controles de 33 px, envio de 36 px e seletor de até 7,25 rem. DECISÃO: retirar a rolagem lateral do grupo de controles e permitir quebra de linha quando necessário, mantendo todas as opções. Testes visuais/de markup atualizados para o novo contrato; letras, descrições, badges, funções e desktop preservados.

Notes: validação final na cópia `/root/.cache/chat-mobile-density-20260912`: 170 arquivos/842 testes aprovados, TypeScript sem erros, lint com zero erros e um warning anterior, build aprovada com warning anterior de tracing do Studio. Chrome/Playwright: 8/8 cenários em 320/390/430/1280 px e light/dark; 48 capturas antes/depois em `/root/.cache/chat-mobile-density-20260912-evidence`, fontes/entrelinhas idênticas, balões desktop com geometria idêntica, zero overflow da página ou do grupo de controles. Seleção de modelo, bloqueio do Astra, Pesquisa, anexos e fechamento por Escape conferidos. Harness em `/root/.cache/chat-mobile-density-qa.mjs`; não há suíte Playwright versionada neste checkout. Sem dados privados ou providers; a cópia omite somente o boot `instrumentation.ts` que encerraria units do Studio no host. Sem commit/push/publicação/restart de produção. O contrato de `nowrap` da P8 abaixo é histórico e foi substituído por este pedido.

#### ENTREGA P8 — Polimento geral do Gaucho Chat (`pronta para revisão`, 2026-09-11)

Contrato aprovado por Anders: polir somente o Chat e seus painéis sem alterar a estrutura funcional; harmonizar tipografia, suavizar transições, reduzir levemente a barra mobile e evitar renderizações amplas. No desktop, SoundCase e Studio permanecem apenas na rail esquerda. SoundCase, Studio e Login ficaram congelados. Sem commit, push ou alteração no Apache; o restart/publicação local foi autorizado depois por Anders.

Implementado: Lexend 400/500/600 e escala tipográfica escopadas por `.gc-chat-ui`, inclusive portals; transição de conteúdo em 200 ms com `prefers-reduced-motion`; faixa mobile obrigatoriamente em uma linha, com 41 px totais, controles de 36 px, enviar de 40 px e contraste próprio mais claro. Assinaturas Zustand ficaram seletivas e `MessageBubble` foi memoizado. A build deixou de indexar o snapshot `.next-before-sc2-*` como fonte Tailwind. Durante o QA, a rail mobile passou a fechar também ao tocar na conversa já ativa, com teste de regressão.

Validação: suíte completa 170 arquivos/842 testes, `npx tsc --noEmit`, lint sem erros (um warning preexistente em `CommandComposerContainerV2.test.tsx`), build de produção e `git diff --check`. A build mantém apenas o warning preexistente de NFT tracing do Studio. Chrome/Playwright com dados sintéticos: 1490×900 e 390×844 em Daybreak/Midnight; Settings, command palette, rail e navegação entre painéis; 320/375/768/1024 sem overflow; Lexend computada; zero link de produto duplicado no header; animação 200 ms e 0,01 ms em reduced motion; rail desmontada após selecionar a conversa ativa; nenhum erro de console. Revisão final em 390×844 e 320×844 confirmou `nowrap`, 41 px, dropdown real, zero overflow e zero erro de console.

Artefatos: capturas em `/root/.cache/gaucho-chat-polish-{desktop-day,desktop-dark,desktop-settings,desktop-command,mobile-day,mobile-dark,mobile-sidebar,mobile-settings}.png`. Snapshot recuperável do diff anterior à implementação em `/root/.cache/gaucho-chat-polish-pre-implementation-20260911.diff` (`sha256 a940f1fe94c75c149014bf6cc57d8465fd69681156f513ee86b889ad3886d35b`). Servidor temporário encerrado; nenhum dado privado ou provider foi acionado.

Checklist: [x] contrato aprovado; [x] implementação conservadora; [x] testes completos e build; [x] QA visual comparado aos conceitos; [x] pronta para revisão.

Publicação 2026-09-11: Anders pediu primeiro o reset dos serviços; `chatgpt.service`, `chatgpt-pulse.timer`, `chatgpt-soundcase.path` e `chatgpt-soundcase.timer` foram reiniciados e estabilizaram. Após a revisão visual da barra mobile, a build atual foi instalada por `npm run build` e `chatgpt.service` reiniciado novamente; health local e público responderam 200 healthy. Apache, dados privados, commit e push permaneceram intactos.

#### ENTREGA SC3 — Configurações e início de Realtime no player (`fechada` por Anders, 2026-09-07)

Contrato aprovado por Anders: configurações próprias do SoundCase acessíveis pelo acervo e antes da geração, preferências salvas, Luna automática por padrão e formato independente da direção. Player com início explícito de Realtime sobre o texto/direção da versão escolhida, sem criar outra geração TTS; troca de fonte interrompe a anterior.

Escopo: página e painel mobile, controles existentes, persistência local de preferências e leitura autenticada do snapshot imutável para Realtime. Limites: preservar autosave/CAS, provider/worker, dados privados e WIP B2–B6; configurações novas valem para próximas gerações. Sem commit/push/publicação nesta aprovação. DECISÃO: preferências neste navegador, compartilhadas pela página e painel, sem alterar persona global.

Implementado: configurações acessíveis no acervo/editor, layout em duas colunas no desktop e uma no mobile; preferências normalizadas e persistidas; formato independente da Luna e retorno ao automático limpa overrides. Player inicia Realtime pela versão escolhida e mostra erros recuperáveis, interrompendo o arquivo; a nova rota privada `/source` fornece o snapshot imutável e participa do cancelamento da sessão. Nenhuma nova versão/job é criada ao reler pelo player.

Validação: suíte completa 168 arquivos/836 testes; 15 arquivos/46 testes focados passaram também no snapshot de HEAD + SC3; TypeScript, lint dos arquivos alterados e `git diff --check` limpos. Build final `/chat` `ZvnMJP226jtiS-Y0va9fo` terminou com saída 0; warning preexistente de NFT tracing do Studio. Chrome 1440×1000 e 390×844, página/painel e light/dark: persistência após reload, payload de geração, snapshot original apesar de draft editado, Realtime sem novo job, parar/trocar fonte/seek, erro/retry e ausência de overflow/erros de console. `/source` e áudio WAV/Range foram exercitados pela API real em fixtures isoladas; requisição anônima à fonte retornou 401. WebRTC/provider simulados; nenhuma geração paga ou escrita em dados privados.

Artefatos: `/root/.cache/soundcase-sc3-review-rd4pjy52` contém a build isolada, com 12 arquivos de código/teste idênticos ao checkout e sem `instrumentation.ts`/WIP B2–B6. Evidência `/root/.cache/sc3-browser-result.json`; capturas `/root/.cache/sc3-settings-desktop.png`, `sc3-settings-mobile.png`, `sc3-player-mobile.png` e `sc3-panel-dark.png`. Logs em `/root/.cache/soundcase-sc3-{tests,build-final}.log`. Servidor temporário encerrado após QA; produção preservada e health público 200. Sem commit/push/publicação.

Checklist: [x] inspeção e contrato; [x] implementação; [x] testes e build; [x] QA visual e pronta para revisão.

Fechamento: Anders aprovou o resultado apresentado em 2026-09-07 ("Bah muito bom! Valeu mesmo guri!"). SC3 fechada quanto à implementação/revisão; naquele aceite, publicação, commit e push ficaram pendentes. Nenhuma outra entrega foi ativada.

Publicação 2026-09-09: Anders retomou com "Bora seguir?" após a indicação de build pronta para publicação. Publicada a build aprovada `ZvnMJP226jtiS-Y0va9fo`, sem rebuild do checkout com WIP B2–B6. Os 12 arquivos da SC3 continuavam idênticos ao snapshot; 1.512 arquivos compilados do servidor publicados foram conferidos byte a byte. A `.next` SC2 foi preservada em `/root/.cache/chatgpt-next-before-sc3-20260909T042041Z`; 450 assets estáticos antigos foram mantidos para abas abertas. `chatgpt.service` foi parado/iniciado na troca e voltou saudável; health local/público 200 e `/source` anônimo 401. Chrome autenticado no domínio público, 390×844 e 1440×1000: configurações, persistência após reload, formato preservando Luna automática, botão Realtime no cartão e snapshot privado 200/no-store; sem erro de console ou overflow. Nenhuma geração paga ou escrita em dados privados. Evidências `/root/.cache/sc3-deploy-result.json` e `/root/.cache/sc3-production-result.json`. Publicação concluída; commit/push seguem pendentes. Checklist da retomada: [x] reconciliar código/build/runtime; [x] preservar retorno e publicar; [x] health/Chrome público; [x] documentação.

#### ENTREGA SC2 — Polimento do acervo SoundCase (`fechada` por Anders, 2026-09-06)

Contrato aprovado por Anders nesta conversa: acervo de narrações como entrada, texto/importação/direção somente ao criar ou reabrir um texto salvo, player expansível por cartão com tempo/seek/download. Uma expansão por vez; recolher preserva a reprodução. Cartões abrangem todos os projetos via rotas existentes; textos/rascunhos ficam recolhidos.

Limites: polimento do SoundCase na página e painel do chat; preservar autosave/CAS, Realtime, TTS, dados privados e WIP de B2–B6. Sem ativar outras candidatas do MAPA. Evidência prevista: testes focados, suíte, TypeScript/lint/build prefixada e Chrome desktop/mobile com fixtures sem geração paga. Publicação deve distinguir este ajuste do WIP já presente.

Implementado: `SoundCaseWorkspace` abre no acervo, editor somente sob demanda e recolhe após geração aceita. `useSoundCaseLibrary` reúne resumos de todas as narrações nas rotas existentes, com polling das ativas e erro/retry; textos salvos ficam em details. `SoundCaseLibrary` mantém o player selecionado montado ao recolher; `SoundCasePlayer` tem seek/tempo/download. Seleção entre projetos preserva flush/CAS e atualização ao reconectar não troca a versão escolhida.

Validação: suíte completa 167 arquivos/825 testes; teste final de interação 4/4 (inclui reconexão adicionada após a suíte); tsc e lint dos arquivos alterados limpos; build `/chat` com Turbopack passou em snapshot de HEAD + SC2. Chrome 1440×1000 e 390×844: acervo, reprodução real de WAV sintético, recolher sem pausa, seek, troca de projeto, download concluído, criação/salvamento mockados, painel no chat e tema escuro; sem erros de console ou overflow horizontal. Browser plugin indisponível; usado Playwright/Chrome instalado. Não houve geração paga ou escrita em dados privados.

Publicado em 2026-09-06 após Anders pedir build/restart: build validada `1TZe6JKGfGAom45Q6MzGh` (HEAD + SC2) instalada em `.next`, build anterior preservada em `.next-before-sc2-*`, assets antigos mantidos para abas abertas e `chatgpt.service` reiniciado. Health local/público 200 healthy. Chrome autenticado em `https://ultrassom.ai/chat/soundcase`, 390×844: novo acervo, editor ausente, expansão do player real, zero pageerrors/overflow; sem geração paga. Resultado `/tmp/sc2-production-result.json`; caminhos exatos de rollback em `/tmp/sc2-deploy-paths`.

O checkout continua contendo WIP B2–B6, inclusive `instrumentation.ts`; esse lote não foi incluído na build publicada. Snapshot de revisão: `/tmp/soundcase-sc2-review-0sk_16iy` (somente config temporária de raiz do Turbopack ajustada para resolver node_modules compartilhado; webpack alternativo falhou no loader legado do Monaco). Capturas `/tmp/sc2-desktop-player.png`, `/tmp/sc2-panel.png`, `/tmp/sc2-panel-dark.png`; QA `/tmp/sc2-browser-result.json`. Checklist concluído: inspeção, implementação, testes, QA, publicação e health. Anders aprovou o resultado em produção ("Ficou show de bola") e autorizou commit/push somente desta entrega em 2026-09-06; SC2 fechada, sem ativar outra entrega.

### FRENTE ativa: B — Bugs funcionais (B1 fechada; B2–B6 prontas para revisão)

O fechamento do repositório e a ENTREGA L1 integrada foram fechados por Anders em 2026-09-03. As candidatas abaixo não estão automaticamente autorizadas; uma nova FRENTE só começa por decisão dele. A FRENTE H (Hardening) foi fechada em 2026-09-05; A FRENTE P (Layout e performance) foi pausada em 2026-09-05 após P5 (P1–P4 seguem candidatas); a FRENTE B (Bugs funcionais) está ativa com a ENTREGA B1.

#### ENTREGA L1 — Layout confiável, acessível e consistente (`fechada`)

Resultado esperado: preservar o Atmosphere Glass enquanto a home mobile passa a usar conversas reais, os atalhos abrem a aba correta, o Canvas funciona como modal acessível e os estados visuais deixam de prometer informações sem fonte real.

Escopo incluído: home e navegação mobile, painel contextual centralizado, contraste e nomes acessíveis, hit areas touch, Canvas Radix, welcome determinístico, movimento reduzido e animação de mensagens durante streaming.

Limites explícitos cumpridos na implementação: não alterou rotas, providers, dados persistidos, bundle splitting amplo, dependências, Studio/Pulse ou runtime público. O lote isolado em `codex/layout-homogenization` foi auditado e integrado ao `main` em `ad285eb` durante o fechamento autorizado de 2026-09-03.

Evidência de conclusão: 113 arquivos/574 testes, TypeScript, lint, build prefixada em `/chat` e `git diff --check` limpos. QA autenticado no Google Chrome passou 32/32 em 320/375/430/768/1024/1490 px, Daybreak/Midnight, ausência de overflow/erros de console, navegação real, painel/abas, alvo de envio 44×44, Settings, Canvas com foco inicial/Escape e movimento reduzido; uma sonda adicional confirmou o retorno explícito do foco ao gatilho. A integração repetiu 18 testes focados e TypeScript com sucesso. A build mantém o warning preexistente de NFT tracing do Studio.

#### Fundação Memory V2 E1/E2 — integrada e desativada

SQLite, schema, repositório de conversas, ciclo arquivar/restaurar/excluir permanentemente e CLI de migração estão integrados em `ea9eda7`. `MEMORY_V2_ENABLED` permanece desligada em produção, JSON e SQLite nunca operam como autoridades simultâneas, e nenhum dado real foi migrado. O dry-run em fixtures reconciliou contagens e hashes sem criar o banco de destino. Ativação/cutover é uma futura ENTREGA, não uma frente ativa.

Próxima candidata prioritária, sem ativação automática: blindagem do symlink final do Studio e autenticação/claim/recovery do Pulse descobertos na auditoria de 2026-08-22.

### MAPA candidato — Auditoria geral de 2026-09-04

Cinco varreduras somente-leitura (backend, frontend, layout/perf, docs, superfícies Studio/Pulse/SoundCase). Gates no momento da auditoria: 745/745 testes, tsc, lint, `npm audit` e journal de 7 dias limpos. Nenhuma FRENTE abaixo está ativa; Anders decide a ordem.

#### FRENTE H — Hardening (`fechada` em 2026-09-05: H1–H5 e B7 fechadas por Anders)

- ✅ **H1 fechada em 2026-09-04**: `/api/pulse/run-due` estava público (sem `PULSE_RUNNER_TOKEN` o fallback por hostname passava tudo, confirmado ao vivo com POST externo → 200). Agora exige bearer com `timingSafeEqual`, 503 se não configurado, rate limit no proxy; token gerado em `.env.production`; `run-next` do SoundCase também entrou no rate limit. Teste: `app/api/pulse/run-due/route.test.ts`.
- ✅ **H2 fechada em 2026-09-04** (Anders): `resolveWorkspacePath` rejeita symlink no último componente (`lstat`), e `readWorkspaceFile`/`writeWorkspaceFile`/tree abrem com `O_NOFOLLOW` (fecha TOCTOU). 4 testes novos em `studioWorkspaceFs.test.ts`; smoke real na jail: symlink criado como `studio` apontando pra `/root` → GET/PUT 400, canário intacto, arquivo normal 200/200.
- ✅ **H3 fechada em 2026-09-05** (decisão de Anders: chave com limite de gasto): novo `lib/server/studioJailEnv.ts` (`buildJailParentEnv` troca `OPENAI_API_KEY` pela `STUDIO_OPENAI_API_KEY` e apaga a principal; `hasJailOpenAIKey`). Runner, terminal e kernel só emitem `--setenv=OPENAI_API_KEY` quando a chave de escopo existe, e o spawn recebe o env trocado. `.env.production` ganhou `STUDIO_OPENAI_API_KEY` (a chave universal do fish, validada com `GET /v1/models`). Testes: `studioJailEnv.test.ts` + 5 ajustes/novos nos três builders. Docs: INFRASTRUCTURE.md, API.md.
- ✅ **H4 fechada em 2026-09-05** (Anders): `extractWorkspaceArchive` soma `entry.header.size` na passada de validação e recusa `zip_too_large` antes de inflar ou escrever qualquer entrada (antes o primeiro arquivo já ia pro disco e a memória pagava a inflação); segunda barreira pelo tamanho real mantida. Teste novo em `studioWorkspaceZip.test.ts` (staging vazio após rejeição). adm-zip 0.6.0 já limita a inflação ao tamanho declarado.
- ✅ **H5 fechada em 2026-09-05** (Anders): `PUT /api/memories/[id]` valida `content` (string não vazia, trim), `isActive` (boolean) e `priority` (número finito) com 400 antes de tocar o storage (teste novo `app/api/memories/[id]/route.test.ts`); `run/stdin` ganhou balde próprio `studioWorkspaceStdin` de 240/min (`RATE_LIMIT_STUDIO_WORKSPACE_STDIN_RPM`) em vez de cair no `studio` de 20/min (teste em `rateLimit.test.ts`). Docs: API.md e INFRASTRUCTURE.md.

#### FRENTE B — Bugs funcionais (`ativa` desde 2026-09-05; B1 é a primeira ENTREGA)

- ✅ **B1 fechada em 2026-09-05** (Anders, que autorizou tocar B2–B6 em sequência sem parar por revisão a cada ENTREGA) (implementada em `useChat.ts`: controller local por envio, `finally` só mexe em `isLoading`/`isStreaming`/`abortControllerRef` se ainda for o envio corrente, e `readOwnedConversationMessages` cerca o auto-save throttled e o snapshot final para só gravar quando o store ainda pertence à conversa do envio; teste novo `hooks/useChat.test.ts` com o hook real em jsdom, `fetch` mockado com rejeição tardia do abort — vermelho no código antigo, verde agora; 775/775, tsc, lint, build, restart, health local/público 200). Relato original: Parar + reenviar em <1 s — `useChat.ts:1042-1048` anula `abortControllerRef` incondicionalmente no `finally` do stream antigo; `stopGeneration` zera `isLoading` antes do `catch` terminar; auto-save grava mensagens da conversa B no id da A.
  Contrato: (1) resultado — um envio encerrado (abort, erro ou conclusão) nunca mexe no controller nem nas flags `isLoading`/`isStreaming` de um envio mais novo, e nunca persiste sob o seu `conversationId` um snapshot do store que já pertence a outra conversa; (2) escopo — `hooks/useChat.ts` (`sendMessage`, `persistConversationSnapshot`, auto-save throttled) e teste novo `hooks/useChat.test.ts` com o hook real em jsdom e `fetch` mockado; (3) limites — não toca B2 (`reconcileBackgroundJobs`), B3 (quick actions/paleta) nem o fluxo background/document; a conversa abandonada no meio do abort continua sendo normalizada pelo recovery de `interrupted` ao ser reaberta; (4) evidência — teste vermelho→verde, suíte completa, tsc, lint, build, restart e health.
- **B2 `pronta para revisão` em 2026-09-05**: `reconcileBackgroundJobs` só recalcula `isLoading`/`isStreaming` levando em conta o stream vivo (`abortControllerRef`), então um reconcile disparado por job de outra conversa não apaga mais o loading do stream em curso. Teste: caso novo em `hooks/useChat.test.ts` (visibilitychange com resultado de outra conversa). Relato original: `reconcileBackgroundJobs` (`useChat.ts:384-392`) zera `isStreaming` com stream normal ativo quando há job pendente de outra conversa (troca de aba do navegador).
- **B3 `pronta para revisão` em 2026-09-05**: o composer ganhou `submitMessage(text)` e o listener de `gaucho:send-message` envia o texto direto (antes `setInput` + `handleSubmit` num `setTimeout` chamava a closure velha com input vazio); novo `hooks/useStartNewConversation.ts` cria a conversa no servidor e ativa o id, com a mesma trava de stream do rail, usado pela paleta. Testes: `CommandComposerContainerV2.test.tsx` (jsdom) e `useStartNewConversation.test.ts`. Relato original: quick actions "Continuar/Encurtar" mudas (`CommandComposerContainerV2.tsx:323-330`, `handleSubmit` stale); "Nova conversa" na paleta (`CommandPalette.tsx:68-70`) só zera o id e cai na tela de recovery.
- **B4 `pronta para revisão` em 2026-09-05**: `createPulseRun` checa "já rodando" dentro do lock e devolve `null` (claim atômico); `recoverOrphanedPulseRuns` marca `failed` todo run `running` que o processo não reconhece (roda no tick do runner e no disparo manual); `POST tasks/[id]/run` virou `202` com o run `running` e `startPulseTaskNow` completa em background, e o painel acompanha com `waitForPulseRunCompletion` (poll de 4 s, 30 min) — fim do 502 falso do `ProxyTimeout 300`. Testes: `storeRuns.test.ts`, `runnerStart.test.ts`, `pulseApi.test.ts`. Docs: API.md. Relato original: Pulse sem recovery de run `running` após restart (`lib/pulse/store.ts:201-225`, `runner.ts:480/501`) e sem claim atômico (timer + manual = run duplo). `ProxyTimeout 300` do Apache corta `tasks/[id]/run` síncrono acima de 5 min com 502 falso.
- **B5 `pronta para revisão` em 2026-09-05**: `instrumentation.ts` + `lib/server/studioOrphanUnits.ts` param e limpam `gaucho-studio-run-*`/`term-*`/`kernel-*` no boot do Next; o bridge do kernel ganhou leitor de stdin próprio (fd 0 + `select`, sem perder linhas coalescidas) e `wait_for_input_reply` sai quando a célula termina sem resposta (Interromper → `KeyboardInterrupt` dentro do `input()`), com `unittest` em `studio_kernel_bridge_test.py` rodado pelo vitest com o Python do venv; `studioWorkspaceRunner.stop(unitId)` e a rota de `run` passam o `unitId` da própria request. Smoke real com ipykernel no venv: célula em `input()` interrompida encerra com erro, célula enfileirada roda, novo `input()` responde. Docs: INFRASTRUCTURE.md. Relato original: restart do serviço deixa units `gaucho-studio-term-*`/`kernel-*` órfãs até `RuntimeMaxSec=8h`; `input()` pendente + Interromper trava a célula (`studio-kernel-bridge.py:99-123`); abort do SSE de `run` mata o run atual e não o da request (`run/route.ts:413-415`).
- **B6 `pronta para revisão` em 2026-09-05**: o lock do SoundCase marca `isLost()` e loga `[soundcase] queue lock lost` em vez de `process.exit(1)`, e `withQueueLock` falha a operação com `soundcase_queue_lock_lost` (503); novo `patchConversationMessages` em `app/api/conversations/data.ts` faz o read-modify-write dentro do lock e `applyBackgroundResponseToConversation` passou a usá-lo; `settingsStore` persiste modelo, prompt de sistema e parâmetros por modelo no `localStorage` (`gaucho-chat:settings:v1`, `skipHydration` + `SettingsHydrator`), com merge que reclampa e descarta modelo inexistente — REVISÃO SUGERIDA: Anders confirmar se quer mesmo a persistência. Testes: `jobs.test.ts`, `data.test.ts`, `settingsStorePersistence.test.ts`. Docs: ARCHITECTURE.md. Relato original: `process.exit(1)` no lock do SoundCase (`jobs.ts:144-147`) derruba o Next inteiro; TOCTOU entre `chatBackgroundJob.ts:681/721` e autosave do cliente pode perder mensagem; `settingsStore` não persiste (modelo/reasoning voltam ao default a cada reload — confirmar se era intenção).
- Cobertura zero: 23 rotas `app/api/studio/workspace/**`, `studio/assist`, 7 rotas `app/api/pulse/**`, `useRealtimeTtsLab`, `useStudioServerWorkspace`.

#### FRENTE P — Layout e performance (`pausada` em 2026-09-05 após P5; P1–P4 seguem candidatas)

- P1: nenhuma fonte é carregada (Space Grotesk/JetBrains Mono no chat, Lexend no Studio declaradas em CSS; sem `next/font`, sem `@fontsource` no cliente). Cada SO cai num fallback diferente.
- P2: zero `React.memo` em `components/` (balões re-renderizam e re-parseiam markdown a cada frame do stream); `CodeBlock.tsx` importa `Prism` com 594 gramáticas no chunk inicial (`PrismLight` + ~10 linguagens resolve); jsPDF estático via `useExport`; `prefetchOnIdle(SettingsDrawer)` é no-op.
- P3: ~300 linhas de tokens oklch mortos em `globals.css:133-518` sobrescritas pelo bloco Atmosphere; Studio com paleta e breakpoints próprios (1120/860/600 vs 768/1024); SoundCase sempre escuro com 121 cores hardcoded e fontes de 8-10px; `CodeBlock` sempre zinc/oneDark inclusive no Daybreak; overrides por seletor estrutural (`> div:first-child`, `.size-10`).
- ✅ **P5 fechada em 2026-09-05** (Anders): relato de Anders (mobile) — SoundCase aparecia três vezes no topo do chat. Causa: `.gc-product-nav { display: flex }` em CSS sem layer vence o `hidden` do Tailwind, então os dois `ProductNav` (compacto e completo) renderizavam no mobile, mais a aba "Som" da barra. Correção: removidos os dois `ProductNav` e a aba "Som" de `WorkspaceLayoutV2.tsx` (grade mobile passou a `repeat(3,…)`); `ConversationRailV2.tsx` ganhou "Abrir SoundCase" acima de "Abrir Studio" no rodapé e o ícone equivalente no rail compacto. Paleta (`CommandPalette.tsx`) mantida. Testes: novo `ConversationRailV2.test.tsx` (ordem e unicidade do link) + 1 caso em `WorkspaceLayoutV2.test.tsx`. Evidência: 773/773, tsc, lint, build, restart, health 200; screenshot 390x844 via Playwright com o Chrome do host confirma topo limpo e rail com o botão.
- P4: arquivos de 900-1200 linhas — `StudioNotebook.tsx`, `useChat.ts`, `SettingsDrawer.tsx`, `PulsePanelV2.tsx`, `GauchoStudioShell.tsx`, `WorkspaceLayoutV2.tsx`.
- ✅ **B7 fechada em 2026-09-04** (Anders) (puxada como exceção durante a FRENTE H): `probeSoundCaseAudio` faz fallback por packets (`packet=pts_time,duration_time`, csv) quando o container devolve `N/A`; `ChunkPermanentError` carrega `cause`; `safeError` loga `[soundcase] generation failed` com `diagnosticId`, `code`, erro e causa. Testes: 2 em `audio.test.ts`, 1 em `worker.test.ts`. Validação real: chunk FLAC de 3.000 s do `gpt-4o-mini-tts` (container N/A → fallback = decode do ffmpeg); resume da versão `791709a7` avançou pelos chunks após restart. A versão `63e1bbbf` (mesmo texto) segue `failed` para Anders decidir (resume ou excluir). Correção: existe rota `resume` por versão, e a geração já é tarefa de servidor (`chatgpt-soundcase.path` + `.timer`), então das lacunas de produto restam capa por conteúdo e visual do chat. Histórico do relato:  "geração silenciosa" falha na aba de gerações; o realtime funciona. Evidência: duas versões `failed` com `soundcase_chunk_permanent_failure`, `progress 0/65`, chunk 0 morre na 1ª tentativa com erro não-retryable (4xx do provider ou validação flac/ffprobe). **Causa raiz confirmada em 2026-09-04 (reprodução real do chunk 0, 100% determinística):** a API responde 200 e o magic `fLaC` passa, mas o FLAC do `gpt-4o-mini-tts` vem sem `total_samples` no STREAMINFO, então o `ffprobe` de `audio.ts:82-111` (`stream=codec_name,duration:format=duration`) devolve `duration=N/A` → `soundcase_audio_probe_mismatch` → classificado como não-retryable → falha permanente em todo chunk, em toda versão. O teste unitário mascarou porque o mock devolve `duration: "1.5"` (`audio.test.ts:51`). Duração real é obtível por último packet (`-show_entries packet=pts_time,duration_time` → 2.208+0.010), por `-count_frames`, ou remuxando lossless com `ffmpeg -c:a flac` (STREAMINFO passa a ter 2.218). Correção sugerida: fallback no probe via packets (ou remux do chunk antes do probe) + `console.error` com `diagnosticId` e erro original em `worker.ts:154-162` (`safeError` hoje não loga nada). Não há rota de resume por versão em `app/api/soundcase/versions/*`. Voz `cedar` é aceita pelo modelo (descartado).
- Lacunas de produto no SoundCase (Anders, 2026-09-04): cada cartão deveria ter cabeçalho com imagem gerada a partir do conteúdo do áudio ("um Pulse de áudio"; `cover.ts` existe mas fica `pending`); a geração deveria ser tarefa agendada no servidor nos moldes do Pulse; visual deveria se aproximar do chat (hoje paleta própria sempre escura).

#### FRENTE candidata D — Drift de documentação (uma passada)

- SoundCase ausente de CLAUDE.md, AGENTS.md ("Visão Geral"/"Estado Atual") e README; Codestral primário não documentado (README, INFRASTRUCTURE.md, envs `CODESTRAL_API_KEY`/`MISTRAL_API_KEY`).
- AGENTS.md: três "Próximos Pontos" já resolvidos (rehypeRaw, auto-scroll, normalização de quebras); entradas de 20/08 e 03/09 prependadas acima do título; Notebook ainda descrito como "texto+PNG".
- API.md/ARCHITECTURE.md: Pulse aceita Sol além de Mini/Terra; listas de rate limit e rotas públicas do proxy incompletas; modelo forçado do modo Documento (`gpt-5.4-mini`) sem doc; Terra suporta modo `pro`.
- MODELS.md: marcar os 4 ocultos do seletor; 6 helpers exportados sem doc. INFRASTRUCTURE.md: envs `CALENDAR_DRAFT_MODEL`, `NEXT_PUBLIC_APP_VERSION`, `OPENAI_LOG`, `CHROME_PATH` e agora `PULSE_RUNNER_TOKEN` obrigatório.
- `apache-config/chat.conf` com allowlist que omite `studio/pulse/soundcase/memory` (vhost vivo usa ProxyPass genérico); `design-qa.md` descreve Studio TS/JS aposentado; `docs/superpowers*` guardam planos concluídos; `components/farol`, `lib/farol`, `app/api/farol/propose` são pastas vazias não rastreadas.

### PACK HISTÓRICO — Notebook modo Colab (2026-08-20)

Aprovado e concluído em 2026-08-20, quatro frentes num dia (plano em `/root/.claude/plans/pois-eu-tva-valiant-lovelace.md`):

1. **Rich outputs** ✅ — bridge amplia mimes para png/jpeg/svg/html/latex/markdown/plain com cap de 2 MB por mime (texto trunca com aviso, imagem descarta); seleção de view pura em `notebookOutputView.ts`; HTML/SVG sanitizados (DOMPurify direto como dep, `<style>` proibido) com CSS próprio para tabelas pandas; latex/markdown via `StudioMarkdownPreview`.
2. **UX de células** ✅ — Shift+Enter (executa e avança/cria), Alt+Enter (executa e insere abaixo), `moveNotebookCell` com botões ↑/↓, divisores hover de inserção, "Executar tudo"/"Executar acima" (dispatches serializados — POSTs paralelos chegavam fora de ordem, bug pego na validação), duração da última execução no gutter.
3. **Kernel robusto** ✅ — `input()` de ponta a ponta (`allow_stdin` + canal stdin do jupyter_client → evento `input_request` → campo inline → `POST notebook/input`; executes que chegam durante o input ficam em `pending_ops`); fila visível via evento `cell_started` (`[…]` → `[*]`); `MemoryMax` 1G→2G; ping SSE de 15 s solta stream de aba morta.
4. **Assistente nas células** ✅ — `POST /api/studio/assist` aceita `cell {intent fix|generate, source, error}` com instrução dedicada (responde um único bloco ```python); botão ✦ no gutter abre prompt inline com "Corrigir erro" quando há traceback; resposta streamada em preview e aplicada só com "Aplicar na célula" (`extractPythonCodeBlock`).

Evidência: 568 testes/112 arquivos (27 novos, red→green por frente), tsc/lint/build limpos, deploy com restart e health local/público 200, validação Playwright em produção 12/12 (tabela pandas HTML, PNG matplotlib, katex, traceback, input() respondido, fila, duração, mover célula, assistente corrigiu SyntaxError real). pandas+matplotlib instalados no venv da jail.

### PACK HISTÓRICO — Gaucho Studio v2: evolução do IDE

Contexto: em 2026-08-12/13 o Studio virou Python-only (modo Local TS/JS removido), ganhou splitters, console interativo com stdin (+ flush de prompt), token do workspace em sessionStorage e Ctrl+Enter — tudo entregue, validado e no ar (ver diário do AGENTS.md). Anders aprovou a fila seguinte, executada pelo trilho essential-workflows um bundle por vez:

1. **Terminal Fase 2 — PTY restrito** ✅ CONCLUÍDO 2026-08-13 (desenho fechado com Anders no mesmo dia): bash real na mesma jail systemd via `node-pty` → `systemd-run --pty` (spike validou 6/6 checks antes do plano: uid studio, /workspace, pip do venv, ProtectHome, TTY real, SIGWINCH). Entregue conforme o desenho: SSE p/ saída + POST p/ teclas (batch 16 ms) e resize (debounce); 1 sessão com idle-kill de 30 min + `RuntimeMaxSec=8h`; view alternável do workbench (botão topbar + Ctrl+`) com header de status e Encerrar/Nova sessão. Extensão útil além do desenho: alternar a view solta só o stream — a sessão sobrevive e o reabrir reanexa com replay de ~200 KiB (evita perder um `pip install` em andamento por um toggle acidental). TDD: 24 testes novos (manager, client controller, labels) — 495 total; smoke Playwright ao vivo em build de produção (id, pip, replay, encerrar, Ctrl+`); deploy + health local/público 200. Dependências fixadas: `node-pty@1.1.0`, `@xterm/xterm@6.0.0`, `@xterm/addon-fit@0.11.0`.
2. **Markdown preview** — ✅ CONCLUÍDO 2026-08-13: seletor `Código / Dividido / Preview` na linha de breadcrumbs quando o arquivo ativo é `.md` (default Dividido); `StudioMarkdownPreview.tsx` reusa `chatMarkdownComponents` (Mermaid/KaTeX/GFM) sem as heurísticas de chat; live-update; validado via TDD + smoke Playwright em prod e deployado (detalhes no diário do AGENTS.md).
3. **Aba Notebook (estilo Jupyter)** — ✅ CONCLUÍDO 2026-08-13: entregue conforme o desenho fechado. Abrir `.ipynb` troca a superfície do editor pela view de células (`StudioNotebook.tsx`): células code em Monaco python compacto (auto-altura, Ctrl+Enter executa, FIM com prefixo concatenando as células de código anteriores via `getLeadingContext` novo no autocompleteProvider) e markdown renderizadas com toggle de edição; outputs texto/stream/traceback/PNG inline; add/remover célula; header com status do kernel + Interromper/Reiniciar. Server: `studio-kernel-bridge.py` (helper `jupyter_client` fora da jail, JSON por stdin/stdout, validado vivo 8/8) + `studioNotebookKernel.ts` (unit `gaucho-studio-kernel-*` na jail, idle-kill 30 min, RuntimeMaxSec=8h, interrupt via SIGINT, varredura de connection files órfãos) + 4 rotas gated (`notebook/stream|execute|interrupt|shutdown`). Persistência nbformat v4.5 (`notebookFormat.ts`, parse/serialize + reducers). TDD: 41 testes novos (530 total); smoke Playwright em build de produção (estado entre células, PNG do matplotlib, outputs persistidos no arquivo, restart → NameError); deploy + health local/público 200. Decisões confirmadas: ipykernel real, `.ipynb` nbformat v4 e saída rica v1 limitada a texto + PNG.

Ordem: 2 (feita) → 1 (feita) → 3 (feita). PACK CONCLUÍDO em 2026-08-13 — sem bundle pendente; próxima frente a definir com Anders.

Quando uma frente complexa for ativada, registrar aqui somente o pack ativo e seus bundles aprovados. As entradas abaixo são histórico de implementação, não fila atual.

### 2026-09-05 17:45 - SoundCase: acervo em cartões com capa e contrato de estado implementado (fechada por Anders em 2026-09-05)

Context:
Anders aprovou o contrato da entrada anterior e pediu que o cartão com figura fosse o elemento de referência desde o início, no lugar das linhas simples do acervo que repetiam a mesma informação.

Details:
`describeSoundCaseVersion()` e `getSoundCaseProjectPollInterval()` novos em `lib/soundcase/progress.ts` (a lógica de ratio virou `ratioFor` compartilhada). `SoundCaseLibrary` reescrita: cada versão é `<article data-slot="soundcase-version-card">` com capa (ou placeholder), título, badge "Tocando · Realtime/arquivo", label do contrato, barra de progresso quando ativa e, no selecionado, resumo + duração/voz/criado; props novas `playback` e `selectedVoice`. `SoundCaseResult.tsx` removido — o cartão selecionado assume o papel. `useSoundCaseRealtime` expõe `versionId`; `SoundCasePlayer` ganhou `onPlaybackChange` e recebe `key={version.id}` no workspace; o workspace guarda `playingFinalVersionId` (não um booleano) para que trocar de versão invalide sem `useEffect` — o React Compiler lint proíbe setState síncrono em effect. `useSoundCase` recarrega o projeto a cada 4 s via `applyProject(next, true)` quando outra versão está ativa, sem tocar em `selectedVersion`. CSS: `.resultCard/.resultCopy/.versionRow` deram lugar a `.versionCard*`.

Notes:
Testes novos: 5 em `progress.test.ts`, `SoundCaseLibrary.test.tsx` reescrito (5), `SoundCasePlayer.playback.test.tsx` (jsdom) e `useSoundCaseRealtime.versionId.test.tsx` (jsdom com `RTCPeerConnection` falso) — 12 RED → 822/822 GREEN. Dois fixtures do RED estavam errados (mesmo `id` nas duas versões; `audio_ready` com áudio `pending`, estado que o backend não produz) e foram corrigidos, não o código. `apiUrl` sem `NEXT_PUBLIC_BASE_PATH` no vitest devolve caminho sem `/chat`: asserções de URL usam regex. Validação: tsc, lint (warning preexistente), build, restart, health 200 local/público, screenshots 390×844 (painel, acervo aberto) e 1600×1000 (rota) sem erro de console.

### 2026-09-05 17:20 - SoundCase: contrato UI↔backend do estado de versão (proposta aprovada por Anders; implementada na entrada de 17:45)

Context:
Com o layout aprovado, Anders pediu para definir melhor os contratos entre interface e backend e deixar claro no acervo o que está em geração e o que está tocando. Validação "por desencargo" feita ao vivo: a geração `9fb16c27` (65 chunks, modo silent) atravessou `synthesizing` → `assembling` → `audio_ready` durante a sessão; o Realtime foi testado de ponta a ponta com WebRTC real no Chrome headless (`scratchpad/realtime-e2e.mjs`: `realtime-call` 201 em 464 ms, data channel em 1,1 s, `response.done completed` em 1,9 s, RTP de áudio > 0). Os dois caminhos funcionam.

Details:
O backend já expõe tudo que a UI precisa por versão: `status` (9 estados), `progress {phase, ratio, completedChunks, totalChunks}`, `audio.status`, `cover.status`, `error {code, diagnosticId}`. As lacunas são todas do lado da interface. (1) `SoundCaseLibrary` mostra o status cru em inglês para fases ativas (`58% · synthesizing`) e trata `audio_ready` como "não pronto" — mas nesse estado o arquivo já é tocável e só a capa falta; `canceled` não tem label. `labelFor` em `lib/soundcase/progress.ts` já tem as frases certas e não é usado ali. (2) O acervo não sabe o que está tocando: `useSoundCaseRealtime` não guarda a `versionId` da sessão e `playingFinal` é estado local do `SoundCasePlayer`. (3) `useSoundCase` só faz polling da versão selecionada (1,5 s); outra versão do mesmo projeto em geração fica congelada no acervo até visibilitychange/online ou até a selecionada terminar.

Contrato proposto (só UI, backend intocado): uma função única `describeSoundCaseVersion(summary)` em `progress.ts` devolvendo `{ tone: active | ready | partial | stopped | failed, label, ratio }`, fonte de verdade para acervo, editor e player — `audio_ready` vira tone `partial` ("Áudio pronto · capa em curso", tocável). `useSoundCaseRealtime` passa a expor `versionId` da sessão ativa; `SoundCasePlayer` ganha `onPlaybackChange`; o workspace deriva `playback: { versionId, source: realtime | file } | null` e o acervo mostra "Tocando · Realtime" ou "Tocando · arquivo" na linha certa. `useSoundCase` faz polling do projeto (4 s) enquanto qualquer versão não selecionada estiver ativa.

Notes:
Nada implementado ainda: Anders deve confrontar o contrato antes. TDD red→green como sempre. O E2E de Realtime custa uma frase de áudio por rodada — liberado para diagnóstico.

### 2026-09-05 14:30 - SoundCase: sessão Realtime sobrevive ao fechar o painel (fechada por Anders em 2026-09-05)

Context:
A entrega do painel híbrido deixou uma consequência conhecida: `useSoundCaseRealtime()` era chamado dentro de `SoundCaseWorkspace`, que vive no `SheetContent`; como o Radix desmonta o conteúdo ao fechar, as refs do hook (`peerRef`, `channelRef`, `audioRef`, `sourceRef`) morriam e a leitura parava. Anders escolheu subir o hook em vez de gravar o Realtime como fonte de arquivo — o worker de TTS batch continua sendo quem dá arquivo baixável, retomada por chunk e independência da aba.

Details:
`components/soundcase/SoundCaseRealtimeProvider.tsx` (novo) chama o hook uma vez e publica por contexto; `useSoundCaseRealtimeSession()` lança se não houver provider acima, o que força a montagem correta. A rota monta o provider dentro de `SoundCaseShell`; o chat monta em `GauchoChatShellV2` envolvendo `SoundCasePanel` e o novo `components/soundcase/SoundCaseRealtimeBar.tsx` — barra flutuante que só aparece com `isActive` e painel fechado, com status, "Abrir SoundCase" e "Parar leitura". `SoundCaseWorkspace` passou a consumir o contexto.

Notes:
Fechar o painel preserva o áudio mas desmonta `useSoundCase` — draft e versão selecionada voltam por fetch ao reabrir; isso é aceito, não esquecido. O hook não expõe pause, só stop, então a barra não tem botão de pausar. A barra usa `background-color` sólido antes do `background-image` do gradiente `--gc-clinical-card-bg`, mesma armadilha da entrega anterior. QA de browser cobriu abrir/fechar o painel no mobile sem erro de console; a persistência do áudio em si depende de uma sessão Realtime paga e interativa, validada pelos testes unitários e pendente de conferência de Anders no aparelho. Validação: 810/810 testes (2 arquivos novos, TDD red→green), `npx tsc --noEmit`, lint (só o warning preexistente), build, restart, health local e público 200.

### 2026-09-05 12:35 - SoundCase híbrido: painel direito no mobile e reskin Atmosphere Glass (fechada por Anders em 2026-09-05)

Context:
No mobile o SoundCase não tinha caminho de volta para o Chat (`.header nav { display: none }`), o X padrão do Radix caía sob o notch nos sheets full-screen e o header de altura fixa espremia o brand. A paleta `--sc-*` era dark hardcoded, fora do tema.

Details:
`components/soundcase/SoundCaseWorkspace.tsx` (novo) concentra o estado e recebe `variant`: `"page"` mantém o grid de três colunas com dock e sheets; `"panel"` monta coluna única rolante com Direção/Acervo como `Collapsible` inline e a ação de gerar num rodapé acima da safe-area. `SoundCaseShell` virou invólucro da rota, com botão de voltar ao Chat visível no mobile; `SoundCasePanel` (novo) é o Sheet lateral direito montado em `GauchoChatShellV2`, no padrão de `WorkspaceLayoutV2.tsx:496-508`. `uiStore` ganhou `soundCasePanelOpen`/`openSoundCasePanel`/`closeSoundCasePanel`/`setSoundCasePanelOpen`; o botão do `ConversationRailV2` chama `preventDefault()` e abre o painel quando `useIsMobile()`, preservando o `href` para acesso direto e nova aba. `DirectionSidebar` ganhou `showActions`. `SoundCase.module.css` mapeou `--sc-*` nos tokens `gc-*`, trocou `calc(100dvh - Npx)` por flex no shell, deu `min-height` ao header mobile e safe-area aos sheets internos.

Notes:
`--gc-clinical-card-bg` resolve para um **gradiente com alpha**, não uma cor: aplicá-lo sozinho deixou o player flutuante translúcido sobre o papel. A correção é `background-color: var(--background)` como base sólida mais `background-image: var(--gc-clinical-card-bg)`. Dialog dentro de dialog foi evitado de propósito na variante painel. O papel bege do editor é identidade e fica claro nos dois temas. Validação: 804/804 testes (4 arquivos novos, TDD red→green), `npx tsc --noEmit`, lint (só o warning preexistente em `CommandComposerContainerV2.test.tsx`), build, restart e health local/público; QA Playwright em 390×844 e 1600×1000, light e dark.

### 2026-06-24 12:45 - Capturas locais mostram texto completo apos gravar

Context:
Anders percebeu que as janelas/cards das capturas locais de notas ficavam truncadas depois de gravar, sem mostrar todo o conteudo salvo.

Details:
`components/workspace-v2/WorkspaceCapturesPanelV2.tsx` agora expande automaticamente a nota criada por gravacao de voz e permite expandir qualquer nota local longa, nao apenas `source: "stt"`. O corpo tambem ganhou `break-words` para evitar corte visual em textos sem espacos longos.

Notes:
Validacao executada: `git diff --check`, `npx tsc --noEmit`, `npm run build`, `systemctl restart chatgpt.service`, health local e publico em `/chat/api/health`.

### 2026-06-24 12:20 - Centro mais solto em desktop acima de 1490px

Context:
Anders pediu apenas uma folga extra no layout desktop largo, preservando a densidade atual até `1490px` e sem reabrir os painéis laterais.

Details:
`components/chat/ChatContainer.tsx` passou a expandir o trilho central de mensagens para `60rem` apenas em `min-[1490px]`. `components/chat/MessageBubble.tsx` abriu os baloes nesse mesmo breakpoint (`54rem` no assistente e `78%` no usuario), e `components/workspace-v2/WorkspaceLayoutV2.tsx` alinhou o composer para `58rem`. No `WelcomeScreen`, o grid de sugestoes deixou de alternar para `2xl:grid-cols-3`, mantendo o arranjo `2x3` para evitar cards estreitos no desktop largo.

Notes:
Validação desta rodada: `git diff --check`, `npx tsc --noEmit`, `npm run build`, `systemctl restart chatgpt.service`, health local e publico em `/chat/api/health`. Se ainda faltar sensação de respiro, o próximo passo natural é abrir também o `WelcomeScreen` desktop no mesmo breakpoint, sem mexer no mobile.

### 2026-06-24 02:22 - Cards mobile levemente menores e CTA Nova conversa focando composer

Context:
Anders aprovou a compactação geral, mas pediu uma passada ainda mais leve nos cards do mobile e deixou explícito que o botão `Nova conversa` do topo deve levar ao input da conversa atual, sem abrir outra conversa.

Details:
`components/chat/ChatContainer.tsx` reduziu discretamente os cards da faixa `Conversas`, o CTA `Painel contextual`, o hero `Olá, Anders`, os atalhos rápidos e o balão introdutório inferior. `components/workspace-v2/WorkspaceLayoutV2.tsx` manteve o `Nova conversa` no fluxo atual e endureceu o comportamento de UX: agora o handler faz `scrollIntoView` do composer antes de focar o `textarea`, reforçando o salto para o input da mesma conversa.

Notes:
Validação executada: `git diff --check`, `npx tsc --noEmit`, `npm run build`, `systemctl restart chatgpt.service`, health local/público `200` e smoke Playwright mobile confirmando `focusedTag: TEXTAREA` após clique em `Nova conversa`.

### 2026-06-24 02:05 - Compactacao visual do shell em zoom 100%

Context:
O layout novo estava visualmente bonito, mas com densidade grande demais em 100% de zoom, especialmente no mobile/narrow viewport e no composer inferior.

Details:
`app/globals.css` recebeu um ajuste fino dos tokens de densidade para reduzir alturas, gutters, larguras laterais e medidas do welcome/composer sem escalar a tipografia por viewport. `components/workspace-v2/WorkspaceLayoutV2.tsx` compactou header, subheader mobile, chips, busca, painel operacional e composer, incluindo textarea, botões de controle e barra inferior. `components/chat/ChatContainer.tsx` compactou os cards de conversas, o CTA do painel contextual, o hero `Olá, Anders` e os atalhos mobile para caber mais conteúdo útil na primeira dobra.

Notes:
Validacao desta rodada deve conferir desktop e viewport estreito, porque a intenção foi reduzir peso visual sem voltar a deixar touch targets desconfortáveis.

### 2026-06-22 16:30 - Deepsearch e Documento com reconciliacao resiliente

Context:
Anders queria reduzir perda de pesquisas longas em celular quando o navegador minimiza ou mata a aba, focando em Deepsearch/Documento e sem mexer em TTS/imagem.

Details:
Foi adicionada persistencia local de metadados de jobs em `data/chat-background-jobs.json`, com store server-side para upsert, sync, status terminal e poda. As rotas `/api/chat/background`, `/sync` e `/cancel` atualizam esse registro, e a nova `/api/chat/background/reconcile` recupera jobs pendentes por `response_id`, incluindo conversas antigas que ja tinham `backgroundJob.responseId` mas ainda nao tinham registro no store. `hooks/useChat.ts` chama a reconciliação ao abrir, ao voltar para aba visivel e ao carregar conversa com job pendente.

Notes:
Escopo deliberado: `document`, `deepsearch_medium`, `deepsearch_high`; sem timer novo, push notification ou background para chat default/imagem/TTS. O arquivo `data/chat-background-jobs.json` e runtime privado e fica ignorado pelo Git. Validar com testes focados, `npm test`, `npx tsc --noEmit`, `npm run build`, restart do `chatgpt.service` e health local/publico.

### 2026-06-20 17:50 - Pulse nativo substitui Agenda visivel

Context:
Anders decidiu abandonar a frente visivel de integracao Google Agenda/Gmail e criar um Pulse proprio do Gaucho Chat: rotinas recorrentes criadas por prompt, executadas automaticamente pelo servidor e exibidas em painel proprio.

Details:
Criados backend/API/storage do Pulse (`/api/pulse/*`, `data/pulse-tasks.json`, `data/pulse-runs.json`), interpretacao de prompt por Responses API com schema JSON, runner de tarefas vencidas e painel `PulsePanelV2` no lugar da aba Agenda. O runner versionado usa `systemd/chatgpt-pulse.service` + `systemd/chatgpt-pulse.timer` chamando `scripts/run-pulse-due.sh`; `/etc/apache2/APACHE.md`, `docs/API.md`, `docs/ARCHITECTURE.md` e `docs/INFRASTRUCTURE.md` foram atualizados.

Notes:
Google Calendar permanece no codigo como legado operacional, mas nao deve ser tratado como caminho ativo da experiencia. O Pulse visivel nao cria mensagens automaticas na conversa principal; resultados ficam em `Ultimas geracoes` no painel e reutilizam o TTS estavel `/api/tts` com `gpt-4o-mini-tts`. Realtime mini segue laboratorio separado e nao e o player padrao do Pulse.

### 2026-06-20 18:25 - Pulse usa modelo forte e contexto pessoal

Context:
Anders apontou que as execucoes Pulse precisam receber historico/preferencias como base para escrita e recomendacoes, e preferiu usar um modelo mais forte aproveitando o limite diario de tokens.

Details:
`lib/pulse/runner.ts` passou de `gpt-5.4-mini` para `gpt-5.4` como default, com reasoning `medium` e verbosity `high`. `lib/pulse/context.ts` monta o prompt de execucao com `buildSystemPrompt`, lendo `persona.json`, memorias ativas e trechos historicos via `searchMemoryContext` usando titulo/prompt da rotina.

Notes:
Manter `PULSE_RUN_MODEL` como override operacional, mas o default esperado para qualidade do Pulse e `gpt-5.4`. Nao remover o contexto pessoal do Pulse sem avisar Anders, porque ele impacta diretamente a curadoria e o tom das rotinas.

### 2026-06-14 00:41 - Citacoes inline redundantes limpas do texto

Context:
As respostas com web search podiam chegar com dominio/fonte escrito por extenso no corpo do texto e, ao mesmo tempo, com a bandeja oficial de `Referencias` no `MessageBubble`, criando redundancia visual.

Details:
`lib/artifacts/messageArtifacts.ts` ganhou limpeza defensiva de citacoes inline redundantes quando elas batem com `message.citations` (ex.: `(example.com)`, `[Fonte: example.com]` e linha isolada so com hostname conhecido). `components/chat/MessageContent.tsx`, `lib/chat/streamMachine.ts`, `lib/chat/responseToMessagePatch.ts`, `hooks/useChat.ts` e `lib/server/chatBackgroundJob.ts` passaram a aplicar esse saneamento no streaming, nas respostas completas e nos artefatos/documentos derivados. `lib/prompts/systemPrompt.ts` agora instrui o modelo a nao repetir dominio/URL cru no corpo quando as citacoes estruturadas ja existirem.

Notes:
Validacao executada: `npm test -- lib/artifacts/messageArtifacts.test.ts lib/chat/streamMachine.test.ts lib/chat/responseToMessagePatch.test.ts lib/formatting/chatMarkdown.test.ts`, `npx tsc --noEmit` e `npm run build`. Se a redundancia voltar em outra forma, revisar primeiro `cleanCitationMarkers(...)` antes de mexer no layout da bandeja de referencias.

### 2026-06-14 00:51 - Citacoes inline com indices numericos

Context:
Depois de remover dominios inline redundantes, Anders pediu um formato mais elegante: indices de referencia no corpo (`[1]`, `[2]`) em vez de parenteses vazios ou hostnames por extenso no final de cada paragrafo.

Details:
`lib/artifacts/messageArtifacts.ts` passou a converter marcadores OpenAI (`【1†...】`) e fontes inline redundantes em indices numericos no corpo, preservando a ordem das `message.citations`; fontes repetidas do mesmo host agora avancam conforme a ordem das URLs recebidas. Wrappers vazios como `()`, `([])` e `([1])` tambem foram tratados. `components/chat/MessageBubble.tsx` agora mostra o mesmo indice `[n]` em cada item da bandeja `Referencias`, alinhando corpo e lista. Testes ampliados em `lib/artifacts/messageArtifacts.test.ts`, com ajustes em `lib/chat/streamMachine.test.ts` e `lib/chat/responseToMessagePatch.test.ts`.

Notes:
Validacao executada: `npm test -- lib/artifacts/messageArtifacts.test.ts lib/chat/streamMachine.test.ts lib/chat/responseToMessagePatch.test.ts lib/formatting/chatMarkdown.test.ts`, `npx tsc --noEmit`, `npm run build`, `systemctl restart chatgpt.service` e health local/publico `healthy`. O primeiro `curl` pos-restart ainda pode falhar por janela curta antes da porta `3040` aceitar conexoes; revalidar apos `systemctl is-active`.

### 2026-06-11 17:46 - Shell mobile mais expansivo

Context:
Rodada focada em aproximar a sensação de app full-screen do workspace mobile sem redesenhar o produto nem mexer na lógica de PWA.

Details:
`components/workspace-v2/WorkspaceLayoutV2.tsx` foi ajustado para reduzir a moldura visual no mobile, afinar header/subheader, compactar controles do topo e deixar o sheet contextual direito full-bleed em telas pequenas. `app/globals.css` recebeu novos tokens mobile para diminuir padding externo, raio do shell e altura ocupada por header/composer.

Notes:
Validação executada: `git diff --check`, `npx tsc --noEmit`, `npm run build`, `systemctl restart chatgpt.service`, `curl http://127.0.0.1:3040/chat/api/health`. Se ainda faltar sensação de app, o próximo passo mais promissor é QA visual real em iPhone/Safari para micro-ajustar header e composer, não a camada PWA.

### 2026-06-11 18:02 - Settings full-screen no mobile

Context:
A foto do iPhone mostrou que, mesmo após o shell mobile ficar mais expansivo, o painel de Configurações ainda abria como drawer lateral estreito e deixava uma faixa do chat visível atrás.

Details:
`components/settings/SettingsDrawer.tsx` agora usa largura full-screen no mobile, sem borda lateral e sem sombra de drawer, mantendo o painel lateral compacto em `sm+`. O topo do painel foi afinado para ocupar menos altura e combinar com o shell mobile.

Notes:
Validação executada: `git diff --check`, `npx tsc --noEmit`, `npm run build`, `systemctl restart chatgpt.service`, health local `healthy` e health público HTTP 200. A barra/pílula do domínio no Safari ainda pertence ao navegador; esta rodada corrige a parte interna do app.

### 2026-06-17 17:12 - Memory tools visiveis ao modelo

Context:
Anders pediu duas tools para complementar a camada de memoria: uma para salvar memoria especifica quando ele pedir para lembrar, e outra para buscar mais dados no RAG quando ele pedir recuperacao de contexto.

Details:
`lib/server/chatRequest.ts` agora expoe `remember_memory` e `search_memory` como function tools apenas no `responseMode="default"`. `lib/openai/contextBuilder.ts` injeta a policy de uso das tools so no chat normal. `lib/server/memory/toolExecutor.ts` executa busca no indice LanceDB e cria memorias ativas em `memories.json`; `lib/server/chatToolOrchestrator.ts` roda ate duas rodadas de function calls antes de entregar a resposta final no fluxo streaming ou nao-streaming. `/etc/apache2/APACHE.md` documenta `/chat/api/memory/*`.

Notes:
Validacao desta rodada: testes focados das memory tools, `npx tsc --noEmit`, `npm test`, `npm run build`, ESLint focado nos arquivos tocados, `git diff --check`, `systemctl restart chatgpt.service` e health local/publico `healthy`. O primeiro health logo apos restart ainda pode falhar pela janela curta antes do Next reassumir a porta; rebater depois de alguns segundos.

### 2026-06-18 01:11 - Prompt principal visivel na Persona

Context:
Anders pediu para a area Persona mostrar tambem o conteudo do prompt principal usado no chat.

Details:
`components/settings/SettingsDrawer.tsx` passou a exibir uma previa somente leitura do `BASE_SYSTEM_PROMPT` junto com `FIXED_PERSONA_PROMPT` na aba Persona. A mesma aba ganhou o campo editavel `Regras customizadas`, conectado ao `customSystemInstructions` que ja era aceito por `/api/persona` e injetado em `lib/openai/contextBuilder.ts`. `hooks/useCustomInstructions.ts` ganhou `updateCustomSystemInstructions` para persistir esse campo pelo autosave existente.

Notes:
Validacao executada: `npx tsc --noEmit`, `npm test`, `git diff --check`, `npm run build`, `systemctl restart chatgpt.service` e health local/publico `healthy`. Nao houve alteracao em `/etc/apache2/APACHE.md`, pois a rota/proxy `/chat` ja estava documentada e nenhuma porta ou endpoint mudou.

### 2026-06-18 01:15 - Drifts de documentacao reduzidos

Context:
Anders pediu uma arrumada nos drifts dos docs depois das mudancas recentes de Persona, prompt principal e memory tools.

Details:
`README.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/MODELS.md`, `docs/README.md`, `CLAUDE.md` e o topo de `AGENTS.md` foram alinhados ao runtime atual: default `gpt-5.4-mini`, prompt principal visivel na Persona, `/api/memory/*`, RAG local em `data/memory-index`, memory tools `remember_memory`/`search_memory` apenas no modo default, `image_generation` apenas no modo default, `web_search_preview` em modos nao-quiz e `code_interpreter` opt-in.

Notes:
Validacao executada: buscas focadas de termos propensos a drift e `git diff --check` nos docs tocados. Nao houve mudanca de codigo nem de infra; `npm test`/build nao foram rerodados nesta rodada de documentacao, pois ja tinham passado na rodada imediatamente anterior e os arquivos tocados foram apenas markdown.

### 2026-06-20 22:31 - Cards Pulse expansíveis e exclusão rápida

Context:
Anders pediu para as rotinas criadas no Pulse ficarem em formato de card expansivel ao toque, com opcao clara de apagar cards.

Details:
`components/workspace-v2/PulsePanelV2.tsx` passou a renderizar cada rotina como card compacto clicavel/teclavel (`Enter`/espaco), com detalhe expandido contendo prompt e acoes de pausar/ativar e rodar agora. A exclusao ficou como icone no topo do card, com confirmacao nativa antes de chamar o delete existente da API.

Notes:
Validacao executada: `npx eslint components/workspace-v2/PulsePanelV2.tsx`, `npx tsc --noEmit`, `npm run build`, `git diff --check`, `systemctl restart chatgpt.service`, health local `healthy` e health publico HTTP 200. Nao houve mudanca de rota/API; `/etc/apache2/APACHE.md` foi apenas consultado para confirmar `/chat` em `3040`.

### 2026-06-20 22:38 - Pulse separado entre Atividade e Rotinas

Context:
Anders percebeu que os cards expansíveis tinham sido aplicados apenas às rotinas, mas as últimas gerações ainda ficavam misturadas na mesma aba Pulse.

Details:
`components/workspace-v2/PulsePanelV2.tsx` agora exporta também `PulseActivityPanelV2`, com feed de últimas gerações Pulse em cards expansíveis/recolhidos. `components/workspace-v2/ContextPanelV2.tsx` coloca esse feed no topo da aba Atividade e renomeia a aba Pulse para Rotinas, deixando a aba Rotinas focada em criação, pausa, execução manual e exclusão de rotinas. `components/command/CommandPalette.tsx` foi alinhado para "Ver Atividade" e "Ver Rotinas".

Notes:
Validacao executada: `npx eslint components/workspace-v2/PulsePanelV2.tsx components/workspace-v2/ContextPanelV2.tsx components/command/CommandPalette.tsx`, `npx tsc --noEmit`, `npm run build`, `git diff --check`, `systemctl restart chatgpt.service`, health local `healthy` e health publico HTTP 200. Nao houve mudanca de endpoint; `/etc/apache2/APACHE.md` foi consultado e ja documenta `/chat` na porta `3040` e `/chat/api/pulse/*`.

### 2026-06-21 14:37 - Exclusão de gerações Pulse

Context:
Anders apontou que, depois de mover as últimas gerações Pulse para a aba Atividade, faltava também um botão para apagar cada geração.

Details:
`lib/pulse/store.ts` ganhou `deletePulseRun`, `app/api/pulse/runs/[id]/route.ts` expõe `DELETE` autenticado para remover uma geração específica de `data/pulse-runs.json`, e `lib/pulse/pulseApi.ts` ganhou o client correspondente. `components/workspace-v2/PulsePanelV2.tsx` agora mostra lixeira nos cards de geração da aba Atividade, com confirmação antes de apagar. `docs/API.md` documenta a rota nova e `docs/ARCHITECTURE.md` foi alinhado ao split Atividade/Rotinas.

Notes:
Validacao executada: ESLint focado nos arquivos tocados, `npx tsc --noEmit`, `npm run build`, `git diff --check`, `systemctl restart chatgpt.service`, health local `healthy` e health publico HTTP 200. Smoke sem apagar dado real: UI da aba Atividade renderizou; como nao havia gerações reais no feed, a rota nova foi testada com ID inexistente autenticado e retornou `404 pulse_run_not_found`.

### 2026-06-21 14:47 - Pulse vira aba principal e Notas da rodada removida

Context:
Anders pediu para remover a secao antiga "Notas da rodada", ja substituida pela aba Notas com STT/capturas locais, e para renomear a aba principal Atividade para Pulse.

Details:
`components/workspace-v2/ContextPanelV2.tsx` removeu o editor "Notas da rodada" e deixou a aba principal mostrando apenas `PulseActivityPanelV2`. `stores/uiStore.ts` agora inicia o painel em `activity`, que visualmente aparece como `Pulse`. `components/workspace-v2/NotesProvider.tsx` passou a salvar textos enviados para notas diretamente em `/api/workspace-notes` quando o editor antigo nao existe, e `WorkspaceCapturesPanelV2` recarrega ao receber `gaucho:workspace-note-created`. Quick actions, toolbar de selecao e command palette agora mandam notas para a aba `Notas`.

Notes:
Validacao executada: busca focada por sobras visiveis de "Notas da rodada"/"Atividade", ESLint focado, `npx tsc --noEmit`, `npm run build`, `git diff --check`, `systemctl restart chatgpt.service`, health local `healthy` e health publico HTTP 200. Smoke Playwright confirmou `Pulse` selecionada por padrao, `Notas` e `Rotinas` presentes, `Notas da rodada` ausente e feed `Ultimas geracoes Pulse` renderizado.

### 2026-06-21 15:09 - TTS em FLAC como padrao experimental

Context:
Anders suspeitou que parte da aspereza do TTS vinha do codec MP3, nao do modelo, e preferiu priorizar qualidade de playback mesmo que o download completo ficasse secundario.

Details:
`lib/tts/speechText.ts` passou a normalizar `format` em `ttsPreferences`, com formatos permitidos `flac`, `mp3` e `wav`, e default `flac`. `app/api/tts/route.ts` agora repassa `response_format` conforme a preferencia e devolve o `Content-Type` correto. `hooks/useAssistantTts.ts` inclui o formato na cache key, envia `format` para `/api/tts` e permite download completo apenas em `mp3`, evitando concatenar chunks `wav`/`flac` como se fossem um unico arquivo valido. `components/settings/SettingsDrawer.tsx` ganhou seletor de formato na secao Voz.

Notes:
Validacao executada: testes focados de TTS/persona, `npm test`, `npx tsc --noEmit` e `npm run build` passaram. Proximo refinamento natural e fazer smoke auditivo A/B no navegador real; se `flac` nao melhorar ou der incompatibilidade em algum browser, testar `wav` no mesmo seletor.

### 2026-06-21 15:20 - Lembrete de push remoto pendente

Context:
Depois de limpar a worktree e comitar Pulse + TTS FLAC, Anders pediu deixar um lembrete para enviar ao remoto na proxima rodada.

Details:
Commit local criado: `b7cbb1a Add Pulse workflows and FLAC TTS`. `main` ficou a frente de `origin/main` e ainda nao foi enviado para GitHub.

Notes:
Proxima sessao deve comecar conferindo `git status --short --branch` e, se nada novo bloquear, rodar `git push origin main`.

### 2026-06-23 02:55 - Pulse incompleto por orçamento de tokens

Context:
Uma execução Pulse de "Resumo diário de IA e saúde" terminou como `incomplete` antes de produzir texto final.

Details:
Consulta read-only ao `response_id` salvo mostrou `incomplete_details.reason=max_output_tokens`, `output_tokens=4500`, `reasoning_tokens=4500` e `output_text_len=0`. O default do Pulse foi elevado de `4500` para `PULSE_MAX_OUTPUT_TOKENS=25000`, com clamp operacional por env, e o prompt agora pede curadoria de fontes/eixos para reduzir busca excessiva. `responseToMessagePatch` passou a preservar texto/imagem/citações parciais quando a API retorna `incomplete`, e a mensagem de erro agora diferencia esgotamento de tokens.

Notes:
Se voltar a acontecer, verificar `response.usage.output_tokens_details.reasoning_tokens` e considerar reduzir `reasoning.effort` do Pulse para `low` ou dividir rotinas muito amplas em duas rotinas menores. O runner agora imprime newline após cada JSON no log para facilitar auditoria.

### 2026-06-23 03:10 - Pulse rapido com prompt enxuto e fallback de imagem

Context:
No teste real, a rotina completou com texto e citacoes, mas sem imagem. Anders tambem preferiu testar `gpt-5.4` com reasoning mais baixo e mandar apenas instrucoes realmente uteis para reduzir latencia.

Details:
`lib/pulse/context.ts` deixou de reutilizar o prompt global completo do chat e passou a montar um prompt Pulse enxuto: regras da rotina, preferencias uteis, ate 5 memorias ativas compactadas e 3 trechos historicos compactos. `lib/pulse/runner.ts` ganhou `PULSE_REASONING_EFFORT`, com default `low`, sem `summary: detailed`, e fallback de imagem: quando a resposta principal completa sem `imageBase64`, o runner faz uma segunda chamada curta com `image_generation` para criar a capa do card.

Notes:
No primeiro teste, `minimal` falhou com `400 The following tools cannot be used with reasoning.effort 'minimal': image_gen, web_search.` Por isso, `none`/`minimal` sao coeridos para `low` no Pulse com tools. Se a imagem ainda falhar, investigar `image_generation_call` da resposta fallback antes de trocar para outro endpoint de imagem.

### 2026-06-23 03:32 - Pulse volta para 5.4 mini por latencia

Context:
O teste com `gpt-5.4`, prompt enxuto e reasoning `low` trouxe imagem e texto completos, mas ainda levou cerca de 186 s para a rotina diaria.

Details:
O default do Pulse voltou para `gpt-5.4-mini`, mantendo `PULSE_RUN_MODEL` como override operacional. O fluxo rapido atual permanece com reasoning `low`, prompt enxuto e fallback de imagem.

Notes:
Se Anders quiser comparar qualidade, usar `PULSE_RUN_MODEL=gpt-5.4` temporariamente no ambiente e comparar tempo/conteudo com a mesma rotina; o default operacional deve favorecer `gpt-5.4-mini`.

### 2026-06-23 14:17 - Push remoto pendente fechado

Context:
O backlog registrava que `main` estava a frente de `origin/main` e que a proxima rodada deveria conferir e enviar os commits ao GitHub.

Details:
`git status --short --branch` mostrou `main...origin/main [ahead 14]` com worktree limpa. O push foi executado para `origin main`, publicando ate o commit `c59bc9a Persist and reconcile background jobs`.

Notes:
Pendencia de push do commit `b7cbb1a Add Pulse workflows and FLAC TTS` e commits posteriores esta resolvida. Proxima frente deve partir de `main` sincronizado, salvo novas mudancas locais.

### 2026-06-23 14:38 - Correção do lint completo pós-push

Context:
O push acusou quebra no lint completo. A validação local inicial tinha coberto testes, typecheck e build, mas o `npm run lint` completo ainda tinha um erro em componente de Agenda.

Details:
`components/workspace-v2/AgendaPanelV2.tsx` deixou de sincronizar formulário com `setState` direto dentro de `useEffect`; o card agora reinicia pelo `key` com `draft.updatedAt`. O callback de descarte também recebeu `loadAgenda` nas dependências. `lib/server/chatBackgroundJobStore.test.ts` estabilizou o relógio do teste de ordenação de jobs pendentes para evitar empate no mesmo milissegundo.

Notes:
Validação executada: `npm run lint` passou com warnings antigos, `npx vitest run lib/server/chatBackgroundJobStore.test.ts`, `npm test`, `npx tsc --noEmit` e `npm run build` passaram.

### 2026-06-25 01:33 - Realtime mini promovido a motor principal local de leitura

Context:
Anders decidiu promover o Realtime a engine principal de leitura no app local/pessoal, sem remover o TTS clássico. A meta era trocar o papel do Realtime de experimento para motor padrão, manter o clássico como escape hatch manual e alinhar chat + Pulse pela mesma preferência global.

Details:
`types/index.ts` e `lib/tts/speechText.ts` passaram a persistir `ttsPreferences.engine` e `ttsPreferences.realtimeModel`, com defaults `realtime` e `gpt-realtime-mini`. `app/api/realtime/tts-call/route.ts` agora aceita seleção de modelo via query e mantém o shape GA atual da sessão (`type`, `output_modalities`, `audio.output.voice`). Foi criada a camada compartilhada `hooks/useMessageTts.ts`, combinando `useAssistantTts` e o novo `hooks/useRealtimeMessageTts.ts`; este último usa WebRTC por chunk, fila sequencial, seek aproximado por chunk e sem fallback automático para `/api/tts`. `components/chat/QuickActionsBar.tsx`, `components/chat/MessageTtsPlayer.tsx`, `components/workspace-v2/PulsePanelV2.tsx` e `components/settings/SettingsDrawer.tsx` foram alinhados para usar a mesma engine principal, com botão manual "Ouvir no clássico" quando o Realtime estiver como primário.

Notes:
Escopo deliberado: local/pessoal, sem voice agent full-duplex, sem microfone/VAD e sem migração imediata para `gpt-realtime-2`. O clássico continua sendo o único caminho de download consolidado. Próxima validação ideal é smoke auditivo real em `/chat` cobrindo resposta curta, longa e Pulse, para medir truncamento perceptível e estabilidade do autoplay no navegador do Anders.

### 2026-06-25 08:17 - Reversão para TTS clássico principal e Realtime opcional

Context:
Depois da tentativa de promover o Realtime a base de leitura, Anders preferiu voltar ao desenho anterior: TTS clássico como padrão, `Realtime mini` apenas como opção paralela no chat, e Pulse usando só o TTS normal.

Details:
`components/chat/QuickActionsBar.tsx` voltou para `useAssistantTts` como ação principal e `useRealtimeTtsLab` como botão opcional separado. `components/workspace-v2/PulsePanelV2.tsx` voltou a usar somente `useAssistantTts`. Foram removidas as preferências e abstrações criadas apenas para o Realtime principal (`ttsPreferences.engine`, `ttsPreferences.realtimeModel`, `useMessageTts`, `useRealtimeMessageTts`, `MessageTtsPlayer`) e a rota `/api/realtime/tts-call` voltou a fixar `gpt-realtime-mini` sem seleção de modelo por query. `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/MODELS.md` e `AGENTS.md` foram alinhados ao retorno desse comportamento.

Notes:
O recuo deixa o app de volta na separação que o Anders considera mais coerente hoje: Realtime para testes curtos e comparação; Speech API para leitura estável, longa e para o Pulse. Se houver uma nova investida no futuro, tratar Pulse como escopo separado desde o início deve reduzir retrabalho.

### 2026-06-25 08:39 - Realtime visivel como botao separado na barra

Context:
Após a reversão, o app ainda parecia mostrar só o botão único de alto-falante, deixando o Realtime pouco descobrível.

Details:
`components/chat/QuickActionsBar.tsx` passou a exibir o Realtime como botão/pill textual `Realtime` ao lado do alto-falante. A fileira de ações agora permite quebra de linha (`flex-wrap`) para o botão não desaparecer em superfícies estreitas. O botão principal continua usando `/api/tts`, e o Realtime segue como `useRealtimeTtsLab` opcional/experimental.

Notes:
Validação executada: `git diff --check`, `npx tsc --noEmit`, `npm run build`, `npm test`, `systemctl restart chatgpt.service`, health local e público em `/chat/api/health`.

### 2026-07-22 - Mini-player de audio unificado no chat e Pulse

Context:
Os controles de voz estavam duplicados entre a barra das mensagens, o player TTS expandido e os cards Pulse. O Realtime tambem aparecia como acao separada, aumentando a densidade visual.

Details:
`components/chat/MiniAudioPlayer.tsx` centraliza TTS padrao e Realtime 2.1 atras de um unico alto-falante, abre sem iniciar audio e interrompe a engine anterior ao trocar. `QuickActionsBar` e `PulsePanelV2` reutilizam o componente; configuracoes de voz esclarecem quais preferencias afetam cada engine. A sessao Realtime ganhou instrucoes de cadencia continua, e as vozes compartilhadas foram reconciliadas entre os dois caminhos.

Notes:
O TTS padrao continua selecionado ao abrir, preserva seek/progresso/download e o Realtime continua manual/experimental. Validacao: 80 arquivos/270 testes, TypeScript, build, `git diff --check`, restart, health local/publico e smoke Playwright desktop/mobile; abrir o player gerou zero requests de audio. O lint completo manteve uma falha pre-existente em `CommandComposerContainerV2.tsx:228`, fora deste diff.

### 2026-10-23 — Exclusão individual e em lote no Descobrir IA (pronta para revisão)

Anders confirmou as duas modalidades. Candidata isolada em /root/worktrees/gaucho-discover-delete: Apagar por matéria, selecionar/desmarcar todas e exclusão das selecionadas, com confirmação de títulos e manutenção da seleção em falhas. API autenticada, lock compartilhado e limpeza de capas após persistir. Confirmação integrada ao foco do painel fullscreen. Registro técnico em docs/DESCOBRIR-EXCLUSAO.md. Publicação desta rodada depende de autorização própria; produção permanece intacta.

Validação concluída: 1.213 testes, tipos/lint/build e Chrome isolado (5 cenários de exclusão + 6 controles + 6 painel), exit 0. Build lC8e60dlN4-pot2IHPGo4. Evidências em /root/.cache/gaucho-discover-delete/.

Exclusão Descobrir publicada em 23/10/2026 por autorização de Anders: lC8e60dlN4-pot2IHPGo4, health local/público 200, UI pública 1440/390 validada com fixtures interceptadas. Registro docs/DESCOBRIR-EXCLUSAO.md.
