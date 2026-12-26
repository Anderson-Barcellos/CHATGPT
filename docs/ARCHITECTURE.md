# Arquitetura

## Aba Tempo

Observação, previsão e paisagem são consultas independentes. O servidor compartilha o boletim da Defesa Civil RS por cinco minutos. Considera apenas a temperatura homologada, estação em operação, distância até 20 km e bloco com idade até 20 minutos. A previsão fornece os horários, o céu e a temperatura alternativa. O painel revalida observação e previsão vencidas ao voltar a ficar visível.

GPS e busca manual resolvem a mesma coordenada aproximada pelo Nominatim. O nome do município e a UF identificam a região imediata no cadastro municipal do IBGE. Cada imagem tem chave estável de região, condição e dia/noite. A escrita temporária seguida de troca atômica publica o WebP completo; chamadas concorrentes à mesma chave compartilham a geração no processo. Horas selecionadas no gráfico consultam apenas o acervo existente.

Ao receber o GPS, o painel consulta em paralelo o nome do município e a previsão. A consulta de nome usa a chave das coordenadas e só fica ativa no modo GPS. A cidade escolhida manualmente já traz seu nome do resultado da busca.

O painel monta a consulta ao selecionar Tempo. A Geolocation API pede permissão para a própria origem. A busca manual usa o geocoder do Open-Meteo. A API do Gaúcho arredonda as coordenadas a duas casas e reúne a Forecast API e o ensemble WeatherNext 3 por timestamp em segundos. O navegador usa o fuso da localidade para exibição e descarta buscas antigas quando a cidade muda. O céu e o gráfico são renderizados localmente. O modelo recebe as horas locais e os valores do quadro em memória apenas ao solicitar a leitura. As consultas meteorológicas ficam fora da persistência do chat.

## Adaptador Anthropic do chat — 2026-10-15

`lib/server/anthropicChat.ts` adapta Messages API ao protocolo de eventos do Gaúcho. O chat continua orquestrado por `hooks/useChat.ts`; instruções e contexto já montados entram no adaptador, junto com histórico textual e imagens. Continuações de tools preservam os blocos completos da resposta Anthropic, inclusive assinaturas; thinking de outros modelos não é reconstruído nem reutilizado. Memória usa os executores existentes, sem armazenamento paralelo. O catálogo compartilhado preserva Astra para Studio/Pulse e oculta Astra/Gemini apenas no seletor de chat. Documento com Claude resolve Luna `medium` antes de iniciar o fluxo background.

**Última atualização:** 2026-10-15

## Visão Geral

Gaucho Chat é um app Next.js com App Router que roda como BFF local para providers de IA. O fluxo principal usa a OpenAI `Responses API`; DeepSeek V4.1 Flash e Gemini 3.8 Flash usam adapters server-side. O cliente React conversa com rotas do próprio app, que cuidam de auth, rate limit, persistência e chamadas aos modelos de texto. A voz Realtime usa conexão direta com token efêmero emitido pelo servidor.

```text
Browser/PWA
  -> Next.js UI em /chat
  -> proxy.ts: auth, rate limit e headers
  -> app/api/*: BFF server-side
  -> OpenAI/Anthropic/DeepSeek APIs (Gemini legado, xAI só para voz) e autoridade de persistência selecionada no servidor
```

## Entrada e Shell

### Troca de conversa, envio e regeneração — 19/12/2026

O trilho usa a lista leve `?summary=1`, sem mensagens. O detalhe vem de `GET /api/conversations/:id`. A seleção muda a versão no store do chat e revoga a permissão de gravar até confirmar o histórico daquela seleção. A prévia em cache permite leitura e digitação. Uma intenção de envio aguarda a confirmação com texto, modo e anexos, sem ativar o bloqueio de navegação do streaming. Nova seleção, cancelamento, aba encerrada ou falha cancelam a intenção; o rascunho permanece por conversa na memória da aba. Em erro com prévia, Tentar novamente repete só a leitura. A resposta de outra seleção é descartada mesmo na sequência A → B → A. O GET tem limite de 15 s. O salvamento de uma interrupção detectada precede a liberação do envio. Editar, regenerar, excluir e responder ao quiz exigem histórico confirmado.

A edição/regeneração mostra o estado de espera sem remover o histórico até a API aceitar. A memória pessoal e a busca de contexto rodam em paralelo com sinal de cancelamento e cache de embeddings. No envio comum, ambas começam junto com a primeira gravação. A chamada ao modelo aguarda o término da tentativa de salvar. Só há um salvamento parcial em voo; o primeiro aguarda cinco segundos de fluxo e o salvamento final cancela o temporizador e aguarda uma gravação já iniciada. O servidor usa cache por estatísticas do arquivo, índice por ID e JSON compacto. A lista leve reduz o tráfego; o custo da escrita ainda depende do tamanho do arquivo.

### Onda de palavras — 19/12/2026

A mensagem do assistente mantém a chave `message.id`. O salvamento trabalha com o texto recebido e não aguarda o relógio da apresentação. O chat segura a palavra incompleta até o delimitador ou o fim do fluxo. O Studio continua com o cursor de `StreamingMarkdown`.

Durante a onda, o acompanhamento da conversa usa a altura do conteúdo. Quando o conteúdo encolhe no fim da área de leitura, o navegador pode reduzir a posição de rolagem. `ChatContainer` registra o novo limite já no redimensionamento para que um evento de rolagem tardio não pare o acompanhamento por engano. Se vários parágrafos aparecem juntos, o passo amortecido deixa no máximo 80 px até o fim, o mesmo limite do acompanhamento. Quem sobe para ler conserva a posição e pode voltar pelo botão de mensagens mais recentes.

O índice de blocos reaproveita a parte fechada enquanto o prefixo normalizado se mantém. GFM, KaTeX e `rehypeWordWave` identificam palavras, linhas de código, linhas de tabela e fórmulas. `WaveStore` ativa assinaturas por posição e retira os intervalos já estabilizados. A normalização ainda percorre o texto, sem garantia de tempo constante. No fim a árvore Markdown integral resolve referências entre blocos e corresponde ao histórico. Apenas o balão que participa da onda precisa aguardar o fim visual para liberar as ações.

O vídeo de Anders apresentou 567 ms de mediana entre 10% e 90% de contraste. A prosa usa opacidade com `ease-out` de 830 ms, sem filtro. Se a primeira rajada já ultrapassaria seis segundos a 38 ms por unidade, a transição é de 700 ms para distribuir a fila sem encurtar uma animação em curso. A cadência começa com 45 ms, tende a 38 ms e desacelera nas últimas oito unidades até 80 ms, reservando no orçamento final de seis segundos o tempo de transição e da cauda.

Cada palavra guarda o tempo do quadro de origem e o deslocamento até o instante previsto. Antes da pintura, `WaveWord` ancora o início da animação nesse quadro. Assim, se o navegador pintar dois lotes juntos, cada palavra já aparece na fração correta do fade e as seguintes não passam à frente. Uma pausa de rede não acumula tempo para revelar palavras futuras.

Histórico, cancelamentos, interrupções e falhas exibem de imediato o conteúdo disponível. Ocultar a página ou ativar movimento reduzido interrompe a animação daquele balão. A fila não é serializada. Desmontar cancela o quadro pendente.

O acompanhamento do fim da conversa também observa a altura do balão durante a revelação. Subir além da tolerância de 80 px suspende o acompanhamento e cancela a rolagem agendada. Voltar ao fim ou usar o botão de mensagens recentes retoma o acompanhamento.

O mini-player de mensagens identifica a voz e o jeito de ler. Durante uma sessão acompanha o perfil enviado ao motor, até descartar o áudio. A origem `surface: "chat-message"` seleciona o Gemini 3.8 Flash TTS também no MP3 contínuo, preservando a voz escolhida. Pulse e Descobrir continuam com Gemini 3.8 Live para a leitura ao vivo. Mudar a preferência não altera a identificação de um áudio já gerado.

### Rascunhos e reenvio — 13/12/2026

`stores/composerDrafts.ts` guarda texto, modo e anexos pelo ID da conversa durante a vida da página. Trocar de conversa preserva o rascunho. Enviar com sucesso, excluir a conversa ou recarregar a página o descarta. Continuar e Encurtar usam o chat padrão e enviam apenas o comando, sem consumir o rascunho.

Em edição ou regeneração, `useChat` valida o envio antes de montar o histórico substituto. Durante o streaming, o recorte é provisório e fica fora da gravação periódica e do `pagehide`. Recusa, cancelamento ou resposta incompleta preservam a versão anterior. Documento e Deepsearch precisam gravar o balão antes de pedir o início do trabalho ao servidor. Se o início falhar, o cliente tenta restaurar a versão anterior e avisa se a gravação de recuperação também falhar.

A lista de conversas monta a variante correspondente à largura. A lista compacta e a gaveta compartilham as fixadas por `useSyncExternalStore`, com um evento local e o evento `storage` entre abas. O campo do cabeçalho pesquisa comandos. A paleta e o seletor usam as linhas visíveis do mesmo catálogo de modelos.

### Interação mobile — 2026-10-21

O gesto de segurar aguarda 450 ms para feedback e 900 ms para abertura; o hook cancela ambos os timers ao arrastar/soltar/cancelar/desmontar. O evento `contextmenu` durante toque ou até 1.500 ms após seu início é suprimido para não antecipar/duplicar a abertura. Fora dessa janela, clique direito continua abrindo o menu; controles interativos e editor mantêm seus eventos nativos.

`useVisualViewport` distingue teclado de zoom usando escala, foco editável e redução de altura; mantém a transição de fechamento e acompanha `offsetTop + scrollY`, sem zerar o pan durante a digitação. Com o teclado fechado devolve a altura ao CSS; zoom manual não redimensiona o shell como teclado. A navegação secundária recolhe durante a digitação mobile.

`MessageBubble` mantém o editor e o texto quando o envio é recusado/indisponível; `ChatContainer` passa `editDisabled` e pausa o acompanhamento automático do fim da conversa enquanto existir `.gc-message-editor`. O editor revela sua região no scroll interno, limita altura conforme o espaço disponível e usa Enter para nova linha no celular. O composer principal fica oculto somente durante reedição mobile. `useMessageLongPress` mantém temporizador local por balão, tolera movimento de até 10 px, ignora controles interativos e cancela em fim/cancelamento do toque, rolagem ou desmontagem. O feedback visual preserva movimento reduzido e as ações continuam disponíveis pelo botão.

### Provider xAI e leitura experimental

Desde 2026-10-13 o Grok não é mais modelo de texto: saiu do chat, do Pulse e do Studio, e os IDs `grok-4.7`/`gpt-5.4-mini` resolvem para GPT-6 Luna pela OpenAI, sem migração em massa dos dados privados. A xAI continua só na voz (TTS Orion e Realtime).

Jobs background xAI criados antes da remoção continuam com metadados de provider persistidos. `lib/server/xaiBackground.ts` só os finaliza: cancel marca cancelado, e sync/reconcile marcam como interrompido, sem repetir a chamada cobrada. Jobs OpenAI mantêm retrieve/cancel originais.

SoundCase mantém TTS/worker/arquivos existentes. A engine de leitura Grok usa token efêmero obtido em rota autenticada, WebSocket direto do browser e PCM por Web Audio, sempre sobre o snapshot imutável da versão. Fechar o painel não desmonta a sessão; parar ou sair encerra áudio/conexão. Preferências de engine/voz/velocidade Grok são separadas da direção e formato dos arquivos. A chave permanente nunca entra no browser.

O boot Node valida autenticação e reserva os recursos de armazenamento por locks `flock`, resolvendo caminhos canônicos e symlinks. Uma segunda instância com recursos compartilhados falha antes de atender. Build não adquire locks. Perda inesperada da exclusividade encerra o servidor. Não há suporte a cluster ou dois escritores sobre JSON/Pulse.

QA isolado usa `GAUCHO_ISOLATED_RUNTIME=true`, dados sintéticos próprios e Studio real indisponível; a flag não desliga auth nem locks. Novas units Studio recebem `BindsTo`, `PartOf` e `After` do serviço proprietário, cuja unit, invocação e cgroup são verificados. A limpeza por wildcard foi removida; units legadas sem propriedade comprovada ficam para transição operacional explícita.

- `app/page.tsx` é a entrada autenticada e renderiza `GauchoChatShellV2`.
- `app/studio/page.tsx` é uma página autenticada independente e renderiza `GauchoStudioShell`.
- `components/workspace-v2/*` contém o shell ativo: rail de conversas, canvas central, composer, painel de atividade/notas e preview de artifacts.
- `components/studio/*` contém a experiência IDE Python: explorer, Monaco, console de execução, terminal PTY, notebook e chat contextual.
- `components/chat/*` concentra rendering de mensagens, markdown, reasoning, quick actions, TTS e export.
- `components/settings/*` concentra persona, prompt principal visível, memórias, sugestões/RAG, tuning e preferências de voz.

O shell legado foi removido. Novas mudanças de UI devem seguir `workspace-v2`, tokens `--gc-*` em `app/globals.css` e os padrões atuais de componentes Radix/lucide.

## Descobrir IA

Geometria publicada em 2026-10-24: até 1280 px inclusive, o painel operacional usa gaveta sobreposta de até 500 px/96vw para preservar a largura do chat; a lateral fixa entra em 1281 px com tokens de 500 px normais/640 px ampliados, sem crescimento em telas ultralargas. Mobile e paisagem curta com toque mantêm tela cheia. `contextPanelOpen` fornece a intenção única de abertura entre gaveta e lateral, preservando a aba ao redimensionar. Criar/trocar conversa fecha somente a gaveta nas telas menores, mantendo a lateral desktop como antes. A coluna central declara o container `gc-chat`: com menos de 640 px disponíveis no desktop, busca vira ícone e chips continuam acomodando-se; abaixo de 800 px o grid de boas-vindas empilha, e o composer permite quebra dos controles. Faixa mobile tem cinco ações, incluindo acesso direto à aba Descobrir, com altura mínima de 54 px e alvos de pelo menos 44 px. Abaixo de 375 px disponíveis, o texto visível Nova conversa encurta para Nova, com nome acessível integral.

No chat, Descobrir integra `ContextPanelV2`: abas Pulse, Descobrir, Notas e Rotinas. A lateral de conversas não oferece mais esse atalho; a paleta abre `openContextPanel("discover")`, revelando o painel inline no desktop e o Sheet nas telas menores. `ActivePanelTab` inclui `discover`; o estado é transitório, sem migração de dados. `DiscoverFeed` é carregado sob demanda, em uma coluna com rolagem própria e preferências recolhíveis. Os cartões incorporados seguem a densidade Pulse: capa compacta, faixa de assunto, título/data e resumo limitado a três linhas. A matéria expande no lugar, uma por vez, com fontes e áudio; ações de seleção/exclusão são independentes. Ampliar/reduzir usa a geometria do painel operacional e mantém a árvore de leitura/player; mudar de aba ou fechar o painel desmonta o feed e encerra áudio. Mobile, inclusive paisagem curta com toque, mantém tela cheia; tablet segue o Sheet existente. Foco, Escape e isolamento modal usam Radix. `/discover` e a navegação de produtos fora do chat continuam independentes. Nenhum contrato de API ou persistência muda.

`/discover` é uma página autenticada de leitura com contêiner vertical próprio, pois o shell global bloqueia a rolagem de `html`/`body`. `components/discover/DiscoverPage.tsx` mostra cards com capa, resumo e narrativa expandida; na página independente desktop o card aberto ocupa o destaque superior e os demais seguem abaixo, enquanto no mobile a expansão permanece no lugar. Interesses são salvos por `PUT /api/discover/topics` e passam a influenciar a próxima curadoria. Descobrir IA e Studio convivem na navegação de produtos e paleta; Studio também permanece no rail. `/studio`, suas APIs e o workspace Python permanecem preservados.

O estado próprio em `data/discover.json` guarda assuntos, até 60 matérias recentes e status do job. As capas PNG ficam em `data/discover-images/`, fora de `public/`, e exigem autenticação para leitura. `lib/discover/curator.ts` pesquisa com Neon via Google Search e redige em outra interação sem ferramentas. O redator usa IDs das fontes anotadas pelo Google, nunca URLs livres. A reserva é o Sol 6.1 com web search e JSON estruturado. Uma pesquisa válida sem novidades não usa reserva. O fluxo exige narrativa de 6–9 parágrafos e ao menos 600 palavras, aceita apenas URLs presentes nas citações ou fontes consultadas, inclui links inline, rejeita datas fora da janela de 14 dias e gera uma capa conceitual por matéria quando possível. `lib/discover/store.ts` serializa claim e gravação com lock por arquivo para evitar duas rodadas simultâneas. A reescrita controlada gera o lote inteiro, preserva identidade/capas/fontes originais e grava backup 0600 em `data/discover-backups/` antes da troca. Atualização manual devolve 202 e é acompanhada por polling; o agendador diário usa endpoint Bearer separado. Falha de geração mantém o histórico anterior.

O feed oferece controle persistente `schedule.enabled`, com verificação de intervalo de dois dias antes do claim automático sob lock. A UI mostra previsão, não estado de systemd. O mini-player abre em Grok TTS · Orion, oferece os dois motores Gemini e só gera quando o usuário toca.

## Gaucho Studio

O Studio é uma mudança de página, não um modo interno da conversa. Chat e Studio compartilham auth, tema, configurações e o mesmo processo Next, mas mantêm estados e contratos separados:

- o Studio é Python-only desde 2026-08-12: o antigo modo Local (TS/JS transpilado no Monaco + Web Worker em `/api/studio/runner`) foi removido; a fonte de verdade dos arquivos é sempre o workspace no servidor;
- o `localStorage` sob `gaucho-studio:workspace:v1` guarda apenas preferências e histórico do assistente (snapshot `version: 2` — autocomplete on/off, modelo selecionado, mensagens); snapshots v1 antigos migram preservando esses campos e descartando os arquivos TS locais;
- `lib/studio/autocompleteProvider.ts` registra o inline completion provider nativo do Monaco em desktop, coordena debounce, cancelamento, deduplicação, descarte de respostas obsoletas e recuperação silenciosa; `/api/studio/autocomplete` limita e encaminha somente prefix/suffix ao endpoint FIM do provider ativo (Codestral via Mistral por padrão, DeepSeek como fallback legado — ver docs/API.md);
- `/api/studio/assist` recebe somente arquivo ativo, pergunta e histórico curto e usa `store=false`. Todos os modelos (Astra, 6.1 Sol, Luna, 5.6 Sol) usam reasoning `medium`. O painel lateral usa `web_search_preview` (`medium`, localização aproximada `BR`), com o redutor SSE comum para progresso/citações; a assistência por célula permanece com `tools: []`;
- a resposta do modelo permanece no painel lateral para cópia manual, sem edição automática, aplicação de patch ou modo agente; streams sem marcador terminal são preservados como interrompidos, não concluídos;
- o autocomplete insere ghost text apenas após aceitação explícita pelo usuário e não concede ao chat contextual autorização para editar; o toggle persiste nas prefs locais e o recurso não faz chamadas em viewport móvel ou ponteiro coarse;
- os painéis do shell (explorador, assistente e console) são redimensionáveis por splitters no layout largo de desktop (≥ 1121 px, ponteiro fino): `hooks/useStudioLayout.ts` aplica CSS variables no shell, restringe pelos limites de `lib/studio/layout.ts` (editor nunca abaixo de 460 px), persiste em `gaucho-studio:layout:v1` e reseta o eixo com duplo clique no divisor;
- arquivos `.md` ganham preview renderizado (2026-08-13): um seletor `Código / Dividido / Preview` aparece na linha de breadcrumbs quando o arquivo ativo é markdown (default Dividido, split em grid que empilha ≤ 860 px). `components/studio/StudioMarkdownPreview.tsx` reusa `chatMarkdownComponents` do chat (Mermaid, KaTeX, highlight, tabelas GFM) mas sem `normalizeChatMarkdown` nem `remarkBreaks` — heurísticas de saída de LLM que distorceriam um arquivo real; o preview atualiza ao vivo conforme se digita;
- o workbench tem uma view de terminal alternável (2026-08-13, botão no topbar + Ctrl+`): `components/studio/StudioTerminal.tsx` monta xterm.js (+addon-fit) sobre a área editor/console inteira, com header de status da sessão e ações Encerrar/Nova sessão. `lib/server/studioTerminal.ts` mantém uma única sessão bash via `node-pty` → `systemd-run --pty` na mesma jail do runner (uid `studio`, `/workspace`, venv no PATH — `pip install` funciona), com idle-kill de 30 min sem input e `RuntimeMaxSec=8h` de backstop; `lib/studio/terminalClient.ts` fala SSE (saída) + POST (teclas em batch de 16 ms, resize com debounce). Alternar a view solta só o stream: a sessão sobrevive e o reabrir reanexa com replay de ~200 KiB.
- abrir um `.ipynb` troca a superfície do editor pela view de notebook (2026-08-13): `components/studio/StudioNotebook.tsx` renderiza células code (Monaco python compacto com auto-altura, autocomplete FIM cujo prefixo concatena as células de código anteriores via `getLeadingContext` do provider, Ctrl+Enter executa a célula) e markdown (renderizadas por `StudioMarkdownPreview`, lápis/duplo clique edita), com outputs ricos estilo Colab (2026-08-20): prioridade `image/png` → `image/jpeg` → `image/svg+xml` (data URI, sem execução de script) → `text/html` (sanitizado por DOMPurify sem `<style>`, tabelas pandas estilizadas pelo CSS do Studio) → `text/latex`/`text/markdown` (via `StudioMarkdownPreview`/katex) → `text/plain`, com seleção pura em `lib/studio/notebookOutputView.ts`; stream (stderr em vermelho, ANSI removido) e traceback de erro seguem como antes. UX de células: Shift+Enter executa e avança (cria célula no fim), Alt+Enter executa e insere abaixo, botões de mover ↑/↓, divisores hover de inserção entre células, "Executar tudo"/"Executar acima" no header (dispatches serializados para preservar ordem), estado "na fila" (`[…]`) via evento `cell_started`, e duração da última execução no gutter. `input()` funciona: o bridge roda com `allow_stdin` e repassa `input_request` como evento SSE; a UI mostra campo inline na célula e responde via `POST notebook/input`. O arquivo vive em nbformat v4.5 (`lib/studio/notebookFormat.ts` faz parse/serialize tolerante + reducers puros de documento; outputs e execution_count persistem no `.ipynb` pelo autosave normal). A execução usa ipykernel real: `lib/server/studioNotebookKernel.ts` sobe a unit `gaucho-studio-kernel-*` na mesma jail do runner (`MemoryMax=2G`, `RuntimeMaxSec=8h`, connection file no workspace) e um helper `lib/server/studio-kernel-bridge.py` fora da jail (`jupyter_client`, JSON por stdin/stdout — o ZMQ atravessa pela loopback compartilhada, jail sem `PrivateNetwork`; cap de 2 MB por mime); idle-kill de 30 min sem execução, interrupt via SIGINT na unit, restart cria kernel zerado. `lib/studio/notebookClient.ts` fala SSE (eventos, com ping do servidor a cada 15 s para soltar streams de clientes mortos) + POST (execute/input/interrupt/shutdown); fechar a view solta só o stream e o kernel sobrevive para reanexo. O assistente por célula (botão ✦ no gutter) reusa a stack do assist com `cell: { intent, source, error }`: "Corrigir erro" envia código + traceback, prompt livre gera código, e a resposta (um bloco ```python, extraído por `lib/studio/notebookAssist.ts`) entra só após "Aplicar na célula".

A rota pública é `/chat/studio` por causa do `basePath=/chat`. O retorno ao chat usa navegação normal para `/chat`, preservando a separação visual escolhida para o produto.

### Workspace Python (servidor)

O editor funciona sobre o workspace do servidor quando `STUDIO_WORKSPACE_PASSWORD` está definida no serviço; sem a env, a página exibe estado desabilitado (não há mais fallback local). Os arquivos vivem em `/root/studio-projects/active/` no host, atrás de step-up auth (modal de senha → token efêmero de 60 min, guardado em `sessionStorage` — sobrevive a reload na mesma aba, morre ao fechá-la; restart do serviço invalida; cancelar o modal deixa o editor bloqueado com ação de reabrir). Ctrl/Cmd+Enter executa o arquivo ativo, dentro e fora do Monaco.

- O núcleo server-side vive em `lib/server/studioWorkspace{Auth,Fs,Zip,Runner}.ts`, com rotas finas em `/api/studio/workspace/*` (contratos em `docs/API.md`).
- O cliente segue o padrão de lógica pura testável: `lib/studio/serverWorkspace.ts` concentra parser SSE, árvore, autosave com debounce, máquina unlock/replay e o controller; `hooks/useStudioServerWorkspace.ts` é só a ponte React (`useSyncExternalStore`). `StudioServerExplorer` renderiza a árvore real, permite recolher/expandir e selecionar pastas, criar arquivo ou pasta no destino selecionado, excluir arquivos/pastas com confirmação e executar o ciclo de vida do projeto (salvar/restaurar/importar/resetar). A árvore re-sincroniza no fim de cada run, no focus da janela, a cada 8 s com o terminal aberto (arquivos criados no bash não geram evento no cliente) e por botão manual de refresh; o servidor oculta o runtime que a jail semeia no HOME (`.cache`, `.config`, `.ipython`, históricos de shell, connection files de kernel — lista em `studioWorkspaceFs.ts`, também aplicada ao zip de save). Em larguras ≤ 1120 px o sidebar colapsa em trilho e o explorador abre como drawer overlay (botão no trilho; ≤ 860 px também pelo item "Arquivos" da navegação móvel). A rota de rename existe no backend, mas ainda não possui ação na UI.
- O run é server-side: unit transient do systemd (`User=studio`, `BindPaths` do ativo → `/workspace`, `ProtectSystem=strict`, `MemoryMax=1G`, `CPUQuota=100%`, `RuntimeMaxSec` de backstop), com stdout/stderr convertidos em eventos SSE e Stop via `systemctl stop`.
- O console é interativo: durante um run, `POST /api/studio/workspace/run/stdin` escreve no stdin do processo (o campo de entrada aparece no console enquanto executa); o eco do que foi digitado volta pelo próprio stream SSE como evento `console` nível `command`, e linhas parciais de stdout/stderr (ex.: prompt de `input()` sem `\n`) são emitidas após 150 ms de inatividade para o usuário ver a pergunta.
- Rollback operacional: remover a env e reiniciar; sem ela a página do Studio fica desabilitada.

### Atmosphere Glass

`WorkspaceFrameV2` aplica `.gc-atmosphere-shell` e
`data-visual-theme="atmosphere-glass"`. Esse é o sistema visual padrão do app:
**Midnight Glass** no dark e **Daybreak** no light. A mudança é estritamente de
apresentação; contratos de chat, providers, streaming, persistência, auth e
ferramentas permanecem independentes do tema.

Há duas camadas de tokens em `app/globals.css`:

- cores Shadcn e superfícies `--gc-*` compartilhadas vivem no `:root` e em
  `.dark`;
- composição, geometria, ambientação, rail, balões e composer permanecem
  escopados por `.gc-atmosphere-shell`.

Essa separação é um contrato arquitetural. Componentes Radix como `Sheet` e
`DropdownMenu` usam portals montados diretamente sob `body`, portanto não
herdam variáveis definidas somente dentro do shell. Ao criar uma nova
superfície em portal, reutilize os tokens globais e não introduza uma paleta
local. Verde deve continuar semântico — online, salvo e sucesso — enquanto
seleção e foco visual usam o azul-frio do Atmosphere.

### Largura e leitura no desktop

No desktop (mesma condição negada de `MOBILE_MEDIA_QUERY`), os tokens `--gc-thread-max`, `--gc-user-bubble-max`, `--gc-assistant-bubble-max` e `--gc-composer-max` definem tetos de 68/48/56/66rem. Os balões mantêm também os limites relativos de 76%/88%. O corpo fluido dos balões vai de 15 a 16px por override local de `--gc-text-body` em `.gc-message-card`; controles e painel preservam a régua global. Mobile/paisagem curta não recebem esses overrides, mantendo os tetos anteriores de thread/composer e o corpo de 14px. Revisão desktop de 11/11/2026.

### Densidade visual mobile

A compactação mobile atual foi implementada como uma passada paralela ao fluxo Codex de refinamentos. Abaixo de `md`, o app usa tokens `--gc-mobile-*` em `app/globals.css` para reduzir em torno de 15% o sistema espacial do shell: frame, header, subheader, composer, área do chat, empty state, painel contextual, rail e settings. A regra é compactar espaçamento, altura, raio e agrupamento; não usar `zoom`, viewport artificial ou `transform: scale()` global, e não escalar tipografia de leitura por viewport.

Na harmonização mais recente, o contrato mobile ficou ainda mais explícito no composer: header, footer e textarea usam tokens semânticos (`--gc-mobile-header-*`, `--gc-mobile-composer-*`, `--gc-mobile-textarea-*`), e a linha principal concentra anexos, modelo, reasoning, pesquisa, `Rec` e envio. Em vez de uma segunda faixa fixa de anexos, o mobile agora usa um menu único de paperclip com `Arquivo` e `Imagem`, liberando mais área útil para a sessão do chat.

No refinamento de 2026-09-12, os controles do composer medem 33 px, o envio 36 px e o seletor de modelo tem teto de 7,25 rem no mobile. O grupo quebra linha quando necessário, sem rolagem horizontal nem opções escondidas. Os balões usam largura conforme o conteúdo com limite de 100% e padding de 8 × 10 px; menus de modelo/raciocínio recebem a classe própria `gc-composer-menu` para compactação em portal, com margem lateral de 12 px. Tipografia de leitura, textarea de 16 px e layout desktop permanecem preservados.

### Régua tipográfica fluida do shell (2026-10-28)

No desktop, a tipografia do `.gc-chat-ui` é uma régua única em `clamp()` que interpola de 768 a 1920 px de viewport: nano 11,5→12,5 px, micro 12→13,5, caption 13→14,5, body-sm 14→15,5, body 15→17 e h3 16→18,5. Dentro do shell, `text-xs` e `text-sm` do Tailwind apontam para micro e body-sm, e `@theme` registra `text-body`, `text-h2` e `text-h1`. Esta é a exceção, pedida por Anders, à regra de não escalar tipografia por viewport; abaixo de `md` os valores continuam fixos (inclusive `--text-xs: 0.75rem` e `--text-sm: 0.875rem`). Semântica no painel operacional: `text-nano` só em rótulo uppercase, conteúdo em `text-caption`, metadado em `text-micro`, título de seção em `text-body-sm`; botões `h-7` herdam o `text-xs` do Button. Títulos de seção do painel usam `text-xs md:text-body-sm` (12 px no mobile, sem passar o título do painel) e o markdown expandido de Pulse/Descobrir fica no degrau do título do cartão (`text-caption md:text-caption`). Os títulos do markdown do chat (`chatMarkdownRenderer.tsx`) usam `em` relativo ao corpo: 18/16/14/12 px com corpo de 14 e proporcionais no desktop. `cn()` (`lib/utils.ts`) estende o tailwind-merge com esses degraus; sem isso eles eram lidos como cor e descartados ao lado de `text-muted-foreground`.

### Painel operacional flutuante (2026-10-28)

No desktop, o painel normal encaixa ao lado do chat desde `CONTEXT_SIDEBAR_BREAKPOINT` (1907 px); o ampliado, desde `CONTEXT_EXPANDED_SIDEBAR_BREAKPOINT` (2067 px). Os valores derivam em `lib/layout/breakpoints.ts` da trilha, do teto do painel (600 ou 760 px), da maior área útil requerida pelos dois balões, do padding e do chrome. Sem espaço suficiente, o mesmo `<aside data-context-mode="floating">` recebe `.gc-context-floating` e flutua sobre a borda direita, sem véu nem foco preso. A classe é controlada pelo estado de encaixe, sem uma segunda media query CSS para contrariá-lo. O painel fecha por Esc enquanto flutua (salvo com outro diálogo aberto) ou por "Recolher painel". A gaveta `Sheet` fica só no mobile. Larguras: `clamp(500px, 40vw, 600px)` e `clamp(640px, 50vw, 760px)`, limitadas a `100% − 3rem` no flutuante. Trilho recolhido e gatilhos do cabeçalho mantêm o corte 1907 px. A transição preserva o aside e seus consumidores; QA cobre leitura/player, largura dos balões e os dois cortes.

No Descobrir embutido, abrir um cartão em duas colunas pode movê-lo para outra linha. Após atualizar o layout, se o título aberto ficar fora da área de leitura, ajusta-se somente `scrollTop` do feed até o início desse cartão. A página independente mantém sua rolagem existente. Na edição mobile de mensagem, o seletor `.gc-atmosphere-shell .gc-user-bubble:has(.gc-message-editor)` prevalece sobre o balão ajustado ao conteúdo, mantendo o editor largo sem alterar mensagens em leitura.

### Reatividade no iPhone (2026-09-13)

Três mecanismos garantem fluência no iPhone 17 Pro Max (440 × 956 pt, Dynamic Island, Safari 26). **Teclado:** o Safari do iOS não encolhe o layout viewport quando o teclado abre; `hooks/useVisualViewport.ts` acompanha `window.visualViewport`, grava `--gc-visual-viewport-height` e `data-keyboard-open` no `<html>` e devolve o scroll da janela a zero; `.gc-device-frame` usa essa altura no mobile e o `gc-composer-dock` dispensa a safe-area inferior enquanto o teclado está aberto. **Paisagem:** a definição de mobile (`MOBILE_MEDIA_QUERY` em `lib/layout/breakpoints.ts`) inclui paisagem curta com toque (altura ≤ 500 px e `pointer: coarse`); o variant `md` do Tailwind é redefinido em `app/globals.css` com a mesma condição negada e os blocos `@media` crus usam a lista equivalente, de modo que o celular deitado nunca recebe o layout de tablet. **Safe-area lateral:** utilitários `gc-safe-x`, `gc-safe-left` e `gc-safe-right` aplicam `env(safe-area-inset-left/right)` no shell e nos sheets. Em mobile os balões do assistente dispensam `backdrop-filter` e a animação `layout` do framer-motion, o viewport de rolagem usa `overscroll-behavior: contain` e os controles do chat recebem `touch-action: manipulation` sob `pointer: coarse`.

## Fluxo de Chat

1. O composer chama `useChat`.
2. `useChat` monta payload com mensagens, anexos, persona, modelo e opções.
3. `POST /api/chat` valida autenticação, payload e ID no catálogo de chat.
4. O provedor do modelo seleciona a Responses API da OpenAI ou o adaptador Anthropic, DeepSeek ou Gemini.
5. Eventos SSE passam pelo reducer em `lib/chat/streamMachine.ts`.
6. A mensagem do assistente é atualizada incrementalmente e persistida durante o stream.

Detalhes importantes:

- O body do chat é limitado a aproximadamente 10 MB.
- Desconexões do cliente abortam também a chamada upstream.
- Respostas interrompidas são preservadas e voltam como `streamStatus="interrupted"`.
- Anexos persistidos mantêm conteúdo real para reload/edit/resend.

### DeepSeek V4.1 Flash

`deepseek-flash` (V4.1 Flash; `deepseek-v4-pro` salvo resolve para ele) é um provider separado para chat padrão streaming, só com texto. Ele passa por `lib/server/deepseekChat.ts`, exige `DEEPSEEK_API_KEY`, força reasoning `low` no payload DeepSeek (o `thinking` segue habilitado), não suporta `code_interpreter` e rejeita modos `document`, `deepsearch_*` e `quiz`.

O adapter expõe uma tool local `fresh_web_context`. Quando o DeepSeek chama essa tool, o servidor faz uma chamada OpenAI curta com `web_search_preview` usando `DEEPSEEK_WEB_CONTEXT_MODEL` ou `gpt-6-luna`, injeta o resultado como mensagem de tool e continua um segundo turno DeepSeek sem expor chaves ao browser.

### Gemini 3.8 Flash

`gemini-3.8-flash` é um provider separado para chat padrão streaming. `lib/server/geminiChat.ts` converte o histórico e imagens para turns da Interactions API, envia `store=false`, Google Search, URL Context e summaries de pensamento, e traduz o stream Gemini para o mesmo contrato SSE usado pelo reducer do chat.

O adapter exige `GEMINI_API_KEY`, aceita thinking `low`, `medium` e `high`, não envia os parâmetros depreciados `temperature`, `top_p` ou `top_k` e rejeita Documento, Deepsearch e Quiz. Esses modos usam seus presets próprios: Luna para Documento e OpenAI para Deepsearch (Luna/6.1 Sol) e Quiz.

## Reasoning

O reasoning é montado em `lib/chat/reasoningConfig.ts` e usado por `hooks/useChat.ts`.
O catálogo decide quais níveis aparecem no composer e passam pelo clamp do store. A seleção `none` é enviada explicitamente quando o modelo do chat a aceita. Perfis Responses completos preservam a preferência `reasoningSummary` para esforços ativos. Com `off`, o campo `summary` é omitido. Claude recebe o esforço em `output_config.effort`.

Na UI, `ReasoningPanel` aparece quando há summary/texto de reasoning ou quando
`response.completed.usage.output_tokens_details.reasoning_tokens` confirma que houve
raciocínio sem summary textual. Isso evita esconder reasoning usado e cobrado quando a API
não emite eventos `reasoning_summary_*`.

Eventos de stream reconhecidos para reasoning:

- `response.reasoning_summary_text.delta`
- `response.reasoning_summary_text.done`
- `response.reasoning_summary_part.done`
- `response.reasoning_text.done`

## Auth e Proxy

`proxy.ts` é o middleware do Next 16. Ele:

- remove o `basePath` antes de comparar rotas;
- deixa públicos `/login`, `/api/auth/*`, `/api/health`, `_next` e assets;
- aplica rate limit em `/api/chat`, `/api/transcribe`, `/api/auth/login`, início de OAuth Google, agenda e notas locais;
- retorna `401` JSON para APIs privadas sem sessão;
- redireciona páginas privadas para `/login`.

`app/page.tsx` faz uma segunda checagem server-side antes de renderizar o shell.

Produção exige `AUTH_ENABLED=true` e as três credenciais abaixo não vazias. Fora de produção, apenas `false` explícito desliga auth. Configuração inválida impede boot e nunca permite bypass nos helpers/rotas. Build não depende de credenciais. Auth é controlada por:

- `AUTH_ENABLED`
- `AUTH_USERNAME`
- `AUTH_PASSWORD`
- `JWT_SECRET`

O cookie de sessão é `auth-token`, assinado com JWT HS256, `HttpOnly`, `SameSite=Lax`, TTL de 7 dias e `Path=/` emitido pelo Next. O Apache reescreve para `/chat` somente dentro do `<Location /chat>`.

`/api/health` verifica prontidão com leitura estrita da autoridade de storage (JSON ou conversas SQLite readonly), sem criar/recuperar arquivos; erro retorna 503. `/api/health/live` só indica processo respondendo, sem ler dados ou consultar providers. Nenhum deles comprova restauração integral de backup ou autenticação junto ao provider.

## Persistência

Persistência server-side simples:

- `data/conversations.json`
- `data/chat-background-jobs.json` (metadados pendentes/terminais de Documento/Deepsearch em background)
- `data/chat-model-catalog.json` guarda revisão e linhas com perfil, nome, rótulo e visibilidade. No formato v2, a posição no array define a ordem e a ausência representa exclusão. O servidor lê o formato anterior de overrides e grava v2 na primeira alteração, sob o lock do catálogo. A sugestão de rótulos é calculada em memória e requer aplicação explícita na mesma revisão.
- `data/memories.json`
- `data/persona.json`
- `data/memory-index` como índice vetorial local LanceDB para memória/RAG
- `data/pulse-tasks.json` e `data/pulse-runs.json` (runtime privado do Pulse)
- `data/calendar-event-drafts.json` (runtime privado, ignorado pelo Git)
- `data/workspace-notes.json` (runtime privado, ignorado pelo Git)
- `data/google-calendar-token.json` (runtime privado, criptografado e ignorado pelo Git)

Camadas principais:

- `lib/storage/conversations.ts`: CRUD e beacon para conversas.
- `lib/server/chatBackgroundJobStore.ts`: metadados de jobs `document`/`deepsearch_*` para reconciliação após reload ou suspensão mobile.
- `lib/storage/memories.ts`: CRUD de memórias.
- `app/api/persona/route.ts`: persona, instruções customizadas e `ttsPreferences`.
- `app/api/memory/*` e `lib/server/memory/*`: indexação semântica com `text-embedding-3-small`, busca RAG, sugestões e execução das memory tools.
- `lib/storage/conversationPersistence.ts`: retry/normalização de writes.

O cliente também usa stores Zustand e cache local. Em produção, `MEMORY_V2_ENABLED` permanece desligada e o estado canônico continua no servidor JSON. O `settingsStore` persiste no `localStorage` (`gaucho-chat:settings:v1`) apenas modelo, prompt de sistema e parâmetros por modelo. A reidratação acontece no cliente depois do primeiro paint (`SettingsHydrator` em `components/providers/query-provider.tsx`) e passa pelo mesmo clamp do runtime, então modelo removido cai no suportado mais próximo. Memórias e instruções da persona ficam fora do `localStorage`.

### Fundação Memory V2 E1/E2

A fundação SQLite está integrada em `lib/server/memory-v2/*` e ligada às rotas de conversas por `app/api/conversations/data.ts`. A seleção de autoridade é exclusiva: com `MEMORY_V2_ENABLED=true`, o CRUD de conversas usa somente `data/memory-v2.sqlite` (ou `MEMORY_V2_DATABASE_PATH`); sem a flag, usa somente os arquivos JSON atuais. Não há dual-write nem fallback silencioso entre autoridades.

O CLI `npm run memory:migrate -- --source <diretório> --database <arquivo>` importa e reconcilia conversas, anexos, memórias e sugestões. Ele usa banco em memória por padrão e só grava o destino com `--apply`. A integração de E1/E2 foi validada apenas com fixtures; nenhum dado real foi migrado e o cutover de produção continua fora do escopo atual.

## SoundCase

SoundCase é uma terceira superfície em `/soundcase`, ao lado de Chat e Studio. `hooks/useSoundCase.ts` mantém draft, autosave serializado com CAS, polling terminal e reconciliação de conflitos; `components/soundcase/*` compõe a folha editorial, direção, acervo e players responsivos.

O layout é híbrido. `components/soundcase/SoundCaseWorkspace.tsx` concentra estado e composição, e recebe `variant`: `"page"` mantém o grid de três colunas com dock e sheets da rota; `"panel"` monta coluna única rolante com Direção e Acervo como `Collapsible` inline (nunca Sheet aninhado) e a ação de gerar num rodapé acima da safe-area. `SoundCaseShell` é o invólucro da rota — header com voltar ao Chat sempre visível no mobile — e `SoundCasePanel` é o Sheet lateral direito montado em `GauchoChatShellV2`, no mesmo padrão de Configurações e do painel contextual. No mobile o botão do `ConversationRailV2` abre o painel em vez de navegar (o `href` continua valendo para acesso direto e nova aba); no desktop navega para a rota. A paleta `--sc-*` é mapeada nos tokens `gc-*`, de modo que a superfície acompanha light/dark — o "papel" bege do editor é identidade preservada. Enquanto uma edição ainda não foi confirmada pelo servidor, uma cópia de recuperação fica no `localStorage` do mesmo navegador e é removida após o CAS, descarte remoto ou exclusão; beacon/keepalive na saída é apenas uma tentativa adicional, não a fonte de durabilidade.

A sessão Realtime vive fora do painel. `components/soundcase/SoundCaseRealtimeProvider.tsx` chama `useSoundCaseRealtime()` uma única vez e publica a sessão por contexto; a rota monta o provider dentro de `SoundCaseShell`, e o chat monta em `GauchoChatShellV2` como irmão de `SoundCasePanel`. Sem isso a conexão WebRTC morreria junto com o Sheet, que o Radix desmonta ao fechar. `SoundCaseWorkspace` consome `useSoundCaseRealtimeSession()` — que lança se não houver provider acima — e `components/soundcase/SoundCaseRealtimeBar.tsx` dá o controle persistente (status, reabrir o painel, parar) enquanto a leitura toca com o painel fechado. Fechar o painel preserva o áudio, mas desmonta `useSoundCase`: o draft e a versão selecionada são refeitos por fetch ao reabrir.

O estado de cada geração chega à interface por um contrato único: `describeSoundCaseVersion()` em `lib/soundcase/progress.ts` converte `status`, `progress` e `audio` em `{ tone, label, ratio, playable }` — `audio_ready` é tone `partial` (arquivo tocável, capa em curso) e o status cru nunca vaza para a tela. O acervo (`SoundCaseLibrary`) renderiza cada versão como cartão com capa desde o início da geração (placeholder "Criando capa" até a capa existir); o cartão selecionado expande resumo e metadados, então não existe cartão de resultado separado. O acervo também sabe o que está soando: `useSoundCaseRealtime` expõe a `versionId` da sessão e `SoundCasePlayer` reporta `onPlaybackChange`, e o workspace deriva `playback: { versionId, source: "realtime" | "file" }` para marcar "Tocando · Realtime" ou "Tocando · arquivo". Enquanto alguma versão não selecionada estiver ativa, `useSoundCase` recarrega só o projeto a cada 4 s (`getSoundCaseProjectPollInterval`) sem tocar na seleção do usuário.

No servidor, `lib/server/soundcase/store.ts` mantém projetos/drafts privados e `jobs.ts` mantém fila, leases e manifesto. O worker chama Luna uma vez para metadados de direção e sintetiza segmentos exatos com concorrência dois. Versões OpenAI recebem FLAC do `gpt-4o-mini-tts`; versões Grok recebem WAV da xAI e o convertem localmente em FLAC. O worker monta MP3/FLAC/WAV por FFmpeg e gera capa separadamente. Provedor e voz TTS ficam congelados em `requestedSettings` da versão; versões antigas sem provedor usam OpenAI. Publicação de arquivos e transições de versão são cercadas pelo lease; retomada reaproveita chunks já validados. A leitura Realtime é independente do TTS do arquivo.

Dados ficam sob `SOUNDCASE_DATA_DIR` (default `data/soundcase`) com modo privado, escrita atômica, `O_NOFOLLOW`, validação de ancestrais e assets autenticados. `systemd/chatgpt-soundcase.path` acorda o worker quando `jobs.json` muda e o timer faz recuperação periódica.

## Prompt, Persona e Memória

O prompt efetivo segue esta ordem na montagem de `lib/openai/contextBuilder.ts` e `useChat.ts`.

- `BASE_SYSTEM_PROMPT`, vindo de `lib/prompts/systemPrompt.ts`.
- Instruções editáveis do chat, lidas a cada envio em `/api/memory/personal`. `lib/prompts/personaPrompt.ts` reúne a persona padrão e as preferências/regras legadas quando ainda não há texto salvo.
- Prompt extra do seletor (`parameters.systemPrompt`), quando houver.
- Política de `remember_memory` e `search_memory` no modo Chat.
- Síntese pessoal persistida de `contextAboutUser`, `importedBiography` e memórias ativas, ou originais atuais quando não existir síntese válida.
- Até três trechos pessoais recuperados antes do envio, separados dos trechos históricos.
- Contexto recuperado do RAG local quando `useChat.ts` chama `searchMemoryContext`.
- Instruções de Documento, Deepsearch ou Quiz, acrescentadas por `lib/chat/chatModeInstructions.ts`.
- Só Deepsearch Medium/High recebem o ensaio em Prosa Cognitiva: 5.000/10.000 palavras no corpo quando há evidência suficiente. A meta exclui referências e nota de cobertura. Saturação justificada permite texto menor. O prompt não impõe contagem automática nem sobrepõe o limite de saída configurado.

Na aba Persona, `ChatInstructionsSettings` usa a mesma montagem para a prévia das instruções por modo. Contexto pessoal e resultados de busca de memória entram durante o envio. Regras do sistema ficam disponíveis para leitura e cópia. O botão **Salvar instruções** atualiza só o bloco editável por meio de `/api/persona`, com verificação de concorrência. O backend continua selecionando ferramentas conforme modo e modelo. Pulse continua lendo os campos legados e Biografia/Sobre você mantêm o autosave.

Síntese pessoal (2026-11-13): `personalSources`, `personalSynthesis` e `personalIndex` em `lib/server/memory/` mantêm a fonte JSON e os derivados separados. A primeira leitura importa a biografia antiga para `importedBiography`, preservando o arquivo anterior em `persona.json.before-personal-synthesis`; não importa biografia real em runtime isolado. Campo vazio explícito nunca é repopulado. Perfil e memórias originais não são reescritos pelo sintetizador.

`personal-synthesis.json` contém hash das fontes, versão, estado, itens com IDs de origem, modelo, data e uso. Luna low gera até 4.000 caracteres via Responses/store:false, com timeout de 60 s e até duas tentativas automáticas por revisão (intervalo mínimo de 60 s após falha). Regeneração manual reinicia tentativas. `after()` agrupa gravações por 800 ms; uma geração roda por vez e descarta revisões antigas. O hash em disco invalida o cache mesmo após restart; acessos reconciliam trabalho pendente. Alterações apenas de TTS não invalidam o hash. Falha usa originais atuais e não bloqueia a resposta por indisponibilidade do sintetizador.

A tabela LanceDB `personal_chunks` é derivada, separada de `conversation_chunks`, com embeddings `text-embedding-3-small`. A recuperação combina similaridade cosseno (distância máxima 0,55) e busca lexical, até três trechos de 1.200 caracteres; cada trecho precisa corresponder à fonte atual. Falha de embeddings mantém busca lexical. Desativar/excluir impede a recuperação pessoal, mas não apaga menções já salvas em conversas. `useChat` consulta o servidor por envio, aplica apenas campos pessoais localmente sujos como fallback e usa o mesmo contexto nos modos background. `search_memory` também consulta fontes pessoais quando detalhes forem necessários; as permissões de salvar memória continuam explícitas. Pulse/Studio/SoundCase mantêm seus contextos próprios.

A consulta pessoal anterior ao envio usa os primeiros 6.000 caracteres da mensagem; o texto completo continua intacto no input do modelo. Isso impede que um documento longo ultrapasse o limite do endpoint auxiliar ou vire uma consulta de embedding excessiva. O salvamento de uma memória por ferramenta também agenda a atualização; a confirmação da ferramenta continua vinculada à gravação da fonte original.

Em `responseMode="default"`, `lib/server/chatRequest.ts` também expõe `remember_memory` e `search_memory` como function tools. `lib/server/chatToolOrchestrator.ts` executa até duas rodadas de function-call/output para salvar memória explícita ou buscar histórico quando o modelo usar essas tools sob a policy injetada pelo `contextBuilder`.

## Pulse Nativo

A aba Rotinas substitui a superfície visível de Agenda. Ela cria rotinas recorrentes próprias do Gaucho Chat, sem depender de Google Calendar/Gmail/OAuth. As gerações resultantes aparecem na aba Pulse, que é a aba principal do painel operacional.

- `POST /api/pulse/tasks/propose` usa Responses API com JSON schema para transformar linguagem natural em proposta de rotina.
- `POST /api/pulse/tasks` persiste rotinas `daily`, `weekly` ou `monthly` em `data/pulse-tasks.json`.
- `POST /api/pulse/run-due` é chamado pelo `chatgpt-pulse.timer` e executa tarefas vencidas.
- Cada rotina Pulse escolhe GPT-6.1 Sol (padrão), Astra, Luna, GPT-5.6 Sol ou Gemini 4 Neon. OpenAI usa `web_search_preview` e geração de imagem. Neon recebe o mesmo contexto personalizado via Interactions (`store: false`) com `google_search`; em falha, o Sol 6.1 assume uma vez, na mesma execução, sem trocar a preferência. A capa Flare do texto Neon é gerada separadamente. Modelo/effort efetivos ficam gravados no run; rotinas salvas com 6 Sol/Terra rodam no 6.1 Sol e com Grok/mini no Luna. O orçamento padrão é `PULSE_MAX_OUTPUT_TOKENS=25000`, com clamp do runner entre 8k e 32k.
- O prompt de execução do Pulse usa um contexto enxuto proprio: instruções da rotina, preferencias uteis de `persona.json`, ate 5 memorias ativas compactadas e 3 trechos relevantes do histórico via `searchMemoryContext`. Ele evita injetar o prompt global completo do chat para reduzir latencia e tokens.
- Se a resposta principal não trouxer `image_generation`, o runner tenta uma segunda chamada curta para gerar a imagem conceitual de abertura do card.
- Pulse abre `MiniAudioPlayer` com Grok TTS · Orion selecionado (`useAssistantTts`, `/api/tts/xai`, MP3). Os balões do chat oferecem TTS 3.8 · Partes como padrão e TTS 3.8 · Contínuo como opção. A geração começa ao tocar.
- O mini-player também é usado no Descobrir e oferece Gemini TTS com Charon (`/api/tts/gemini`). Trocar de motor interrompe a reprodução anterior. No Gemini, parar (■) interrompe só a escuta: as partes seguem sendo geradas e a leitura completa fica disponível para salvar em MP3 (o navegador envia o WAV que já tem a `/api/tts/gemini/mp3`, que só converte); fechar o player ou trocar de motor descarta a geração. Voltar e avançar 15 s andam dentro do trecho já gerado.

## Agenda Google e Notas Locais Legadas

A V1 de agenda Google segue no backend como legado operacional, mas sua antiga aba visual foi removida quando Pulse assumiu o painel. As rotas ainda usam Google Calendar API diretamente no Next, sem connector externo e sem expor tokens ao browser.

- OAuth começa em `/api/integrations/google/auth/start` e volta por `/api/integrations/google/auth/callback`.
- O callback valida cookie `google-oauth-state` HttpOnly antes de trocar `code` por tokens.
- `lib/google/tokenStore.ts` salva tokens criptografados com AES-256-GCM e exige `GOOGLE_TOKEN_ENCRYPTION_KEY`.
- `GET /api/calendar/events` lista eventos usando o token conectado.
- `POST /api/calendar/events/draft` cria apenas rascunho local.
- `POST /api/calendar/events/draft-from-text` extrai um rascunho local a partir de linguagem natural do chat ou STT.
- `PATCH /api/calendar/events/drafts/[id]` e `POST /api/calendar/events/drafts/[id]/discard` revisam ou descartam rascunhos locais pendentes sem tocar no Google.
- `POST /api/calendar/events/confirm` é o único caminho que escreve no Google Calendar.

Notas locais globais ficam em `/api/workspace-notes` e não substituem `workspace.notes` por conversa. A camada local serve para capturas manuais, trechos do chat, ditado ao vivo e vínculos opcionais com evento/conversa.

`useSpeechToText` compartilha o microfone entre MediaRecorder (cópia em memória para fallback) e AudioWorklet (PCM16 mono, 24 kHz). `lib/transcription/realtimeClient.ts` entrega a prévia incremental e espera a cauda/finalização ao parar; `lib/server/realtimeTranscription.ts` autentica o WebSocket e reconcilia os itens OpenAI fora de ordem. A ponte roda separadamente do Next, sem chave no navegador. O hook mantém seu contrato, cancela ao ocultar/desmontar e ignora eventos de capturas antigas. Falha do Realtime recorre a `/api/transcribe`; falha dos dois caminhos conserva o parcial visível, sem salvar nota incompleta. O composer preserva o rascunho anterior e fica somente leitura durante o ditado, liberando edição ao parar. Notas mostram prévia e salvam uma única vez.

## Artifacts e Export

Artifacts são gerados a partir das respostas e exibidos pelo `ArtifactPreviewSheet`.

Fluxos relevantes:

- Documentos e quizzes têm preview; documentos expõem download de fonte e exportação PDF.
- A opção de imprimir não faz parte do painel A4 atual.
- PDF de documento usa `/api/artifacts/pdf` com Playwright/Chrome server-side.
- O template PDF usa fonte Lexend embutida, JavaScript desativado, links HTTP impressos no corpo e cabeçalho compacto com ícone OpenAI + título. O bloco antigo de metadados (`Gaucho Chat`, exportado em, formato PDF A4) não deve voltar sem decisão explícita.
- Preview HTML no cliente permanece aceito para uso pessoal do app.

## Voz

O TTS padrão do Chat/Pulse usa `/api/tts/xai` com voz Orion e MP3 24 kHz/128 kbps. `/api/tts` com `gpt-4o-mini-tts` permanece como rota legada; o SoundCase continua a gerar seus arquivos com OpenAI.

- Texto é sanitizado e dividido em chunks em `lib/tts/speechText.ts`.
- `hooks/useAssistantTts.ts` faz cache em memória, fila turbo e controle de playback.
- Cada trecho é gerado com as mesmas configurações MP3; o hook preserva a ordem na reprodução. Para baixar o áudio completo, envia os trechos já gerados a `/api/tts/xai/merge`, que usa `ffmpeg` para remuxar um único `.mp3` decodificável sem nova geração paga. Um trecho único é baixado diretamente. `ttsPreferences.mode` e `speed` afetam o TTS xAI; os campos legados `voice`, `format` e `instructions` permanecem persistidos para compatibilidade e não são enviados à xAI.
- `/api/tts/gemini` usa a Interactions API do Google. Voz e direção saem de `lib/tts/geminiTts.ts`: na voz da fronteira (remix do Charon, padrão) o sotaque mora na voz e `speech_metadata.style` leva só a entrega do turno, curta; no Charon normal segue a direção longa do Pampa. O SoundCase grava voz e jeito de ler no snapshot da versão (`geminiVoice`, `geminiPersona`); versões anteriores sem esses campos retomam no Charon normal. O servidor preserva pausas entre parágrafos, valida o formato e entrega um WAV por pedido. A leitura é progressiva: `useGeminiTtsSpeech` fatia o texto no navegador (`splitGeminiSpeechText`: partes de até 320, 800 e depois 1.200 caracteres, em parágrafo ou fim de frase), pede cada parte à rota com duas gerações em paralelo e toca a primeira assim que chega, num único elemento de áudio destravado no toque. O Gemini gera cerca de 19 ms por caractere e quatro vezes mais rápido do que fala, então gerar a mensagem inteira antes de tocar deixava minutos de silêncio. O mini-player mostra a parte atual, pausa e retoma; o download do WAV completo (`joinGeminiWavs`) aparece quando a última parte chega. Falha numa parte adiante só interrompe quando a reprodução chega nela. A rota OpenAI `/api/realtime/tts-call` permanece como legado.
- `/api/tts/gemini/live` entrega o MP3 contínuo (`lib/server/geminiLiveReading.ts`). Nos balões, `runChatTts` usa o mesmo `splitGeminiSpeechText` e o mesmo `synthesizeGeminiTts` da escuta Gemini do SoundCase. Até duas partes ficam em geração. O servidor retira o cabeçalho WAV canônico de 44 bytes e envia o PCM na ordem do texto a um único ffmpeg. Descartar a leitura aborta as chamadas pendentes. Falhas não liberam download parcial. O estado das duas modalidades fica em `globalThis.__gauchoGeminiLiveReadings`, em memória; o navegador toca o MP3 de 128 kbps por `HTMLAudioElement` (`hooks/useGeminiLiveSpeech.ts`).
- No Pulse e no Descobrir, a leitura contínua mantém a sessão Gemini Live. O trecho seguinte é enviado no `generationComplete` do Google (o `turnComplete` só chega depois do tempo que a fala levaria tocando). Cada parágrafo é um turno e a transcrição da fala decide se o turno saiu inteiro: com vários parágrafos num turno só, o Live lia o primeiro e encerrava em cerca de 1 a cada 6 leituras. Quadros de 384 bytes e 24 ms fazem um instante virar um byte exato: o avanço fora do que o navegador baixou recarrega o áudio com `?from=<segundos>` e o hook soma esse começo ao relógio. O Chrome só começa a tocar um MP3 em fluxo depois de uns 27 KB, por isso 128 kbps (1,7 s) e não 64 kbps (4,3 s).
- Configurações → Voz e os players Gemini compartilham `useGeminiTtsSettings` (localStorage `gaucho:gemini-tts:v2`). Sem v2, as preferências antigas de voz, cadência e expressividade são aproveitadas com o perfil padrão Causo de roda de mate. No SoundCase, o player Gemini vive no provedor acima do painel e a síntese de arquivo final segue suas próprias preferências.
- Nos balões do chat, `MiniAudioPlayer` mostra a voz e o perfil do motor selecionado. As duas modalidades usam a voz escolhida (padrão Charon da fronteira). Antes de tocar, a indicação acompanha as preferências atuais. Cada hook guarda em `readingSettings` os ajustes enviados ao iniciar a leitura, de modo que mudar as preferências não renomeia o áudio já gerado. Descartar a sessão ou trocar de motor libera esses ajustes.

## Modelos

O catálogo do seletor combina as opções iniciais com as linhas salvas no servidor. O Settings Drawer lê e edita o catálogo autenticado, o Zustand aplica os metadados à seleção local e o servidor consulta o registro ao resolver IDs. A preferência local mantém o ID enquanto espera a lista carregada. Edições usam revisão otimista, lock e escrita atômica.

O catálogo vive em `lib/models/modelConfig.ts`. O default do chat é Luna (`medium/standard`); o mini e o Grok resolvem para Luna, preservando os registros históricos. 6.1 Sol (sem `none`) e Luna aceitam effort até `max`, sem modo `pro`; o GPT-5.6 Sol voltou com modo `pro`. Documento segue o chat (fallback Luna/`medium` para DeepSeek/Gemini); Deepsearch Medium usa Luna/`medium` e High 6.1 Sol/`high`; Pulse nasce em 6.1 Sol/`medium`; extrações internas de agenda e rotina usam Luna/`low`; Studio e SoundCase usam Luna/`medium`; Quiz continua `gpt-5.4/high`. O contexto web auxiliar do DeepSeek mantém Luna/low. Capacidades, parâmetros e preços ficam documentados em `docs/MODELS.md`.

Tools padrão:

- `responseMode="default"`: `image_generation`, `web_search_preview`, `remember_memory`, `search_memory` e `code_interpreter` opcional.
- `document` e `deepsearch_*`: `web_search_preview` e `code_interpreter` opcional, sem `image_generation`; o fluxo principal usa background sync.
- `quiz`: sem tools, com schema JSON estrito.

## Regras Quebráveis

- Não trocar `Responses API` por `chat.completions`.
- Não adicionar rewrite com barra final para `/chat`.
- Não mudar `NEXT_PUBLIC_BASE_PATH=/chat` sem atualizar Apache, systemd e helpers.
- Não colocar `artifact.id` na key dos balões; a key estável é `message.id`.
- Não documentar valores reais de `.env.production` ou `.env.local`.
