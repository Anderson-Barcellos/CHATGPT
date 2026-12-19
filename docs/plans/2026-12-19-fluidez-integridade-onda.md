# Gaúcho Chat — fluidez, integridade e recuperação da onda

Plano aprovado em 19/12/2026. Execução em srv1927271, /root/worktrees/gaucho-fluidez-20261219, base de43cbc. Preservar a origem de zpseQd2tjy5FdL9X_v25n, checkout com WIP, dados e aba Tempo.

## 1.1 Decisões de Anders
Manter o cache e a memória paralela. Na volta à conversa, aceitar uma intenção de envio, aguardar o histórico confirmado e enviar uma vez; falha, troca ou cancelamento preservam texto, modo e anexos. Seguir o vídeo (mediana 567 ms de contraste, fade ease-out de aproximadamente 830 ms), cerca de 4 s para entrar a centésima palavra.

## Execução e aceite
1. Reproduzir A → B → A com GET retido. Vincular a leitura e o envio ao histórico da seleção, impedir gravação prematura inclusive em edição, exclusão e artefatos. Confirmar atualização, falha, cancelamento, troca e persistência.
2. Medir cache, preparação, chamada e primeira palavra em cenários sintéticos comparáveis a 16 e 18/12. Eliminar trabalho redundante sem sacrificar o histórico. Distinguir tempo do provedor.
3. Recuperar a onda sem cursor ou blur, cadência de 38–45 ms, desaceleração nas oito finais, rajada de 500 encerrada em 6 s. Sem reanimação, inversões ou captura da rolagem. Histórico, cancelamento, redução de movimento, aba oculta e falha imediatos. Preservar Markdown inclusive referências, fórmulas, tabelas e código.
4. Recuperar ações rápidas de Documento, Deepsearch e Quiz, voz/perfil do player de 16/12. Preservar ditado, Studio, modelos, API pública e infraestrutura.
5. Testes vermelhos e verdes, aceite independente e repetição, typegen, tsc, lint, Vitest, build isolada /chat, Playwright completo aplicável em Chrome desktop/celular/paisagem, claro/escuro. Evidências em /root/.cache/gaucho-fluidez-20261219. Falha impede publicação.
6. Publicar com scripts/deploy.sh --from, preservar backup e origem, reiniciar só chatgpt.service, conferir saúde local/pública, auth, assets e interação. Reverter em falha. Sem commit ou push. Estado em BACKLOG, arquitetura e diário.
