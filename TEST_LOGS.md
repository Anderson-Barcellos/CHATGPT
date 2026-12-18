# TEST_LOGS — Performance no Chat, Onda Orgânica O(1) e Repaginação da Aba Tempo

**Data:** 2026-12-18  
**Worktree:** `/root/worktrees/gaucho-perf-onda-tempo` (branch `feat/perf-onda-tempo`, base `6eab5fe`)

---

## 1. Testes focados — Frentes 1 e 2 (primeira execução)

**Comando:**
```bash
npx vitest --run hooks/useChat.test.ts components/chat/MessageContent.wave.test.tsx components/chat/ChatContainer.scroll.test.tsx lib/server/jsonFileStore.test.ts app/api/conversations/route.test.ts app/api/conversations/data.test.ts
```

**Output da 1ª execução:**
- `lib/server/jsonFileStore.test.ts`: 4/4 passed
- `app/api/conversations/route.test.ts`: 2/2 passed
- `app/api/conversations/data.test.ts`: 4/4 passed
- `components/chat/ChatContainer.scroll.test.tsx`: 1/1 passed
- `hooks/useChat.test.ts`: 13/13 passed
- `components/chat/MessageContent.wave.test.tsx`: 12/14 passed, 2 failed (`host.querySelector("pre")` retornou `undefined` em blocos cercados sem linguagem porque `waveComponents` havia sobrescrito `pre`)

**Correção e re-execução (`MessageContent.wave.test.tsx`):**
- Removido override de `pre` em `waveComponents` e limitado `<div className={styles.codeStream}>` a blocos com `language-*` durante streaming.
- Resultado: `14 passed (14)` em `920ms`.

---

## 2. Testes focados — Frente 3 (Tempo) + novos unitários (primeira execução)

**Comando:**
```bash
npx vitest --run lib/server/weather.test.ts lib/server/weatherStations.test.ts app/api/weather/interpret/route.test.ts app/api/weather/locality/route.test.ts lib/chat/markdownBlockSplitter.test.ts lib/server/jsonFileStore.test.ts app/api/conversations/route.test.ts
```

**Output da 1ª execução:**
- `lib/chat/markdownBlockSplitter.test.ts`: 5/5 passed (7ms)
- `lib/server/jsonFileStore.test.ts`: 5/5 passed (72ms) — inclui teste de cache RAM + `compact: true` + invalidação externa
- `lib/server/weatherStations.test.ts`: 2/2 passed (9ms) — inclui extração completa de sensores homologados + chuva acumulada + alerta de rio complementar
- `lib/server/weather.test.ts`: 5/5 passed (37ms) — inclui `resolveRegionalScene` (fallback intra-região) e `windDirectionLabel`
- `app/api/conversations/route.test.ts`: 3/3 passed (156ms) — inclui `?summary=1`
- `app/api/weather/locality/route.test.ts`: 3/3 passed (305ms)
- `app/api/weather/interpret/route.test.ts`: 1 failed (mock parcial de `@/lib/server/weather` não declarava o novo export `getWeatherSnapshotPoint`)

**Correção e re-execução (`app/api/weather/interpret/route.test.ts`):**
- Adicionado `getWeatherSnapshotPoint` no mock de `app/api/weather/interpret/route.test.ts`.
- Resultado: `1 passed (1)` em `66ms`.

---

## 3. Gates completos do projeto

### TypeScript (`next typegen && npx tsc --noEmit`)
- 1ª execução: **exit code 0** (0 erros).
- Re-execução após ajustes de lint: **exit code 0** (0 erros).

### ESLint (`npm run lint`)
- 1ª execução: **exit code 1** — `WordWaveMarkdown.tsx` (`react-hooks/refs` ao ler `storeRef.current` no render) e 1 warning em `WeatherPanel.tsx` (`currentFavoriteTarget` sem `useMemo`).
- Correção: `const [store] = useState(() => new WaveStore())` e `useMemo` em `currentFavoriteTarget`.
- Re-execução: **exit code 0** (0 erros, 0 warnings).

### Suíte Vitest completa (`npx vitest --run --maxWorkers=2`)
- 1ª execução: **exit code 0**
- `Test Files: 259 passed (259)`
- `Tests: 1487 passed (1487)`
- `Duration: 129.87s`

### Build de produção (`NEXT_PUBLIC_BASE_PATH=/chat npm run build`)
- Nota da 1ª execução: Turbopack recusou `node_modules` via symlink apontando fora da worktree (`Symlink [project]/node_modules is invalid`); substituído por hardlinks (`cp -al`). Build com `NEXT_PUBLIC_BASE_PATH=/chat` passou limpo.
- Resultado: **exit code 0** — `Compiled successfully in 37.8s`, `Finished TypeScript in 24.8s`, `Generating static pages (51/51)`.

---

## 4. Verificação no Chrome Headless (Playwright)

### QA dedicado (`qa-perf-onda-tempo.mjs`)
- Servidor isolado (`GAUCHO_ISOLATED_RUNTIME=true`, porta `3192`, base `/chat`, dados sintéticos):
```json
{
  "status": "OK",
  "summaryBytes": 532,
  "fullBytes": 5184,
  "reductionPct": 90,
  "regenerateFeedbackMs": 177,
  "pageErrors": 0,
  "screenshots": [
    "qa-desktop-tempo-dark.png",
    "qa-desktop-wide-tempo-dark.png",
    "qa-mobile-tempo-light.png"
  ]
}
```
- Validados: redução de payload de `?summary=1`, feedback visual de Refazer em 177 ms sem travar a thread, Onda Orgânica sem cursor (`[data-streaming-cursor]=0`), aba Tempo completa (Defesa Civil RS, chuva acumulada, Rio Taquari, grade bento 8 cards, gráfico 24h multi-métrica, 7 dias com barra térmica + expansão, favoritas) em desktop 1440×900, desktop ampliado 1680×1050 e mobile 390×844 claro.

### Regressão oficial de layout (`CHAT_COLUMN_QA_PORT=3191 node scripts/qa-chat-column.mjs`)
- Resultado: **exit code 0** — todos os 17 viewports (`390×844` até `3440×1440`) aprovados sem regressão.
