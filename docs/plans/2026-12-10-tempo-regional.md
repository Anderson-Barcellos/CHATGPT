# Aba Tempo — temperatura local, precipitação e paisagens

## §1.1 Decisões aprovadas por Anders em 10/12/2026

Priorizar a estação válida mais próxima até 20 km e 20 minutos. Sem cobertura, exibir a estimativa Open-Meteo com hora e origem. A estação atualiza a cada cinco minutos, a previsão a cada quinze e ambas ao voltar com dados vencidos. Com falha de rede, manter a leitura anterior identificada e avisar.

Exibir chance e milímetros por intervalo encerrando na hora indicada e total diário. Preservar zero, decimais, ausência e fuso na interface e na interpretação do Sol.

Compartilhar paisagens por região imediata do IBGE, condição e dia/noite. Gerar a condição atual ausente com Flare low em segundo plano. Consultas simultâneas compartilham a geração. O gráfico só lê imagens já disponíveis. Fallback visual imediato para região incerta ou falha do provedor.

## Execução e aceite

Base viva 5dhofY4arkP8LSIvkxVTL em srv1927271. Worktree isolada /root/worktrees/gaucho-tempo-regional. Verificar fontes ao vivo, gates de tipos, lint, testes e build, suítes Chrome completas e aceite independente em mobile e desktop. Cobrir dados vencidos, sensores inválidos, troca de local, falhas, reuso concorrente e após restart. Evidências em /root/.cache/gaucho-tempo-regional/evidence e estado no BACKLOG.md.
