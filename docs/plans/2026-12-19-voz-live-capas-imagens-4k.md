# Voz ao vivo, capas fotográficas e imagens 4K

## Objetivo e decisões confirmadas

Anders aprovou a implementação em 19/12/2026: manter o Gemini TTS como está, usar Gemini 4 Live com Charon nos balões e adotar 4K horizontal como padrão do chat. As capas novas do Pulse e do Descobrir continuam no Flare 2.6, com direção de fotografia editorial. Sem push ou deploy neste escopo.

## Entregas e aceite

1. **Leitura dos balões:** marcar a origem na abertura da leitura e usar Gemini 4 Live com Charon e `pt-BR`. Preservar o estilo selecionado, controles, texto, MP3 e o Live existente fora dos balões. Conferir o contrato com testes e reprodução real em Chrome móvel e desktop. Entregar um trecho sintético para Anders avaliar o sotaque de ouvido.
2. **Capas novas:** aplicar a direção de fotografia editorial na chamada principal e no fallback do Pulse e na geração de capa do Descobrir. Preservar a ferramenta, tamanho, qualidade, históricos e o comportamento sem capa. Gerar uma capa sintética de cada fluxo e conferir o recorte nos cartões.
3. **Chat:** usar Sunburst 2.6 em `3840x2160` quando não houver seleção explícita. Expor o seletor já existente no Tuning, com `2160x3840`, `2880x2880` e as opções anteriores. Preservar qualidade alta, PNG e prévias do streaming. Gerar de verdade, conferir o PNG baixado e reabrir a conversa com a mesma imagem.

**Ajuste necessário revelado pelo aceite:** a geração real produziu um PNG de cerca de 15 MB, que aparece no balão, mas o Proxy do Next trunca o snapshot da conversa em 10 MiB. O detalhe da conversa passa a receber o corpo sem a cópia do Proxy, mantendo a autenticação na rota e a CSP no Next. JSON truncado retorna erro em vez de sucesso sem gravar. O restante do app mantém o limite do Proxy.

Executar os gates em worktree isolada de `245db4f`: testes focados e completos, typegen, TypeScript, lint, build `/chat` e QA no Chrome local. Usar somente dados sintéticos; registrar evidência em `/root/.cache/gaucho-voz-imagens-20261219/` e estado em `BACKLOG.md`.

## Publicação autorizada posteriormente

Anders autorizou publicar o Gaúcho Chat no final, depois de informado da diferença de velocidade e da repetição curta observada no Gemini 4 Live. Com a regressão concluída, promover a build isolada via `scripts/deploy.sh --from`, preservar a build anterior e reiniciar só `chatgpt.service`. Conferir saúde local/pública, autenticação, o caminho de salvamento público sem gravar dados reais e o Tuning/player no Chrome com conversa sintética. Sem commit, merge ou push.
