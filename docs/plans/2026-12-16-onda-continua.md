# Onda contínua nos balões do Gaúcho Chat

## 1. Objetivo

Suavizar a leitura de novas respostas de texto do assistente sem condicionar a recepção, o salvamento ou as ações da conversa à animação. Base de trabalho `7ad4628`, em `/root/worktrees/gaucho-onda-20261216`, no srv1927271.

### 1.1. Decisões confirmadas

Anders escolheu em 16/12/2026 a onda contínua sem cursor, aproximadamente quatro segundos para uma rajada de cem palavras, aceleração gradual para filas grandes e desaceleração nas últimas palavras. Pediu a execução do plano. Studio, ditado, raciocínio, APIs, modelos e controles de configuração ficam fora.

## 2. Apresentação e fila

Preservar o buffer antigo para o Studio. No chat, separar chegada e revelação, começando pela primeira palavra disponível, cadência normal de 38 a 45 ms, últimas oito palavras até 80 ms depois da confirmação e orçamento final de seis segundos incluindo a transição. Histórico, movimento reduzido, interrupção, falha e cancelamento entregam o conteúdo disponível de imediato. Limpar a fila ao desmontar. Testar com relógio controlado, fragmentos, pausas, correções e rajadas.

## 3. Markdown e integração

Usar a árvore do Markdown para animar só a prosa recente com 220 ms de opacidade, preservando a chave da mensagem e a formatação. Tratar código e tabelas em unidades estruturais e preservar fórmulas, citações e Mermaid. Sem reanimar o que já foi lido. Validar conteúdo final, seleção, rolagem, edição e regeneração.

## 4. Aceite

Testes focados, typegen, TypeScript, lint, suíte Vitest, build isolada, suítes Playwright e aceite independente com repetição. Verificar no Chrome em desktop e celular, temas claro e escuro, com dados sintéticos. Falha bloqueia a publicação. Antes da troca conferir serviço, origem e retorno, depois verificar saúde local, pública e interação. Evidências em `/root/.cache/gaucho-onda-20261216`, estado no BACKLOG e registro no diário.
