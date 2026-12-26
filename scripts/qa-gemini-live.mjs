// QA isolado da leitura contínua com o Gemini 3.8 Flash TTS, de ponta a ponta com o Google real.
// Uso: GEMINI_API_KEY=... xvfb-run -a node scripts/qa-gemini-live.mjs
// O navegador não consegue simular o fluxo de áudio do servidor; por isso a sonda exige a chave
// e faz uma leitura paga pequena (cerca de 1.700 caracteres por viewport, em partes).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { access, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
assert.notEqual(repo, '/root/CHATGPT', 'QA exige cópia isolada');
assert.ok(process.env.GEMINI_API_KEY?.trim(), 'A sonda do Gemini TTS contínuo exige a chave no ambiente');
const data = path.join(repo, 'data');
try { await access(data); throw new Error('QA exige data inexistente'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const out = process.env.GEMINI_QA_OUTPUT || '/root/.cache/gaucho-gemini-live/browser';
const port = process.env.GEMINI_QA_PORT || '3193';
const base = `http://127.0.0.1:${port}/chat`;
const env = { PATH: '/usr/bin:/bin', NODE_ENV: 'production', NEXT_PUBLIC_BASE_PATH: '/chat',
  AUTH_ENABLED: 'true', AUTH_USERNAME: 'synthetic-user', AUTH_PASSWORD: 'synthetic-password',
  JWT_SECRET: 'synthetic-live-reading-secret-not-production', GAUCHO_ISOLATED_RUNTIME: 'true', RATE_LIMIT_ENABLED: 'false',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY };
const now = '2026-11-09T12:00:00Z';
const paragraphs = [
  'A fibrilação atrial é a arritmia sustentada mais comum na prática clínica, com prevalência estimada entre 2% e 4% da população adulta. O risco de acidente vascular cerebral isquêmico aumenta cerca de cinco vezes nesses pacientes, e o escore CHA2DS2-VASc segue como a principal ferramenta de estratificação.',
  'No ensaio randomizado, 1.284 participantes foram alocados para anticoagulação com apixabana 5 mg duas vezes ao dia ou varfarina com alvo de RNI entre 2,0 e 3,0. Após seguimento mediano de 1,8 ano, o desfecho primário ocorreu em 1,27% ao ano no grupo apixabana contra 1,60% ao ano no grupo varfarina.',
  'A anticoagulação oral reduz o risco de eventos tromboembólicos em cerca de dois terços, mas exige avaliação cuidadosa do risco de sangramento. O escore HAS-BLED ajuda a identificar fatores modificáveis, como hipertensão não controlada e uso concomitante de anti-inflamatórios.',
  'Entre os anticoagulantes orais diretos, a escolha depende da função renal, das interações medicamentosas e da preferência do paciente. Em idosos com mais de 80 anos, peso abaixo de 60 kg ou creatinina sérica acima de 1,5 mg/dL, a dose de apixabana deve ser reduzida.',
  'O controle de ritmo precoce mostrou benefício, com redução de 21% no desfecho composto de morte cardiovascular, acidente vascular cerebral e hospitalização por insuficiência cardíaca. A ablação por cateter é hoje opção de primeira linha em pacientes selecionados.',
  'Por fim, o manejo dos fatores de risco, como obesidade, apneia do sono e consumo de álcool, é parte central do tratamento. Programas estruturados de perda de peso reduziram a carga de arritmia em mais da metade dos participantes ao longo de cinco anos de seguimento.',
];
const conversations = [{ id: 'qa-live', title: 'Leitura sintética', lifecycle: 'active', createdAt: now, updatedAt: now, messages: [
  { id: 'm-user-1', role: 'user', content: 'Lê isso pra mim, tchê.', timestamp: now },
  { id: 'm-assistant-1', role: 'assistant', modelId: 'gpt-6-luna', content: paragraphs.join('\n\n'), timestamp: now },
] }];

let server, browser; let ownsData = false; let log = '';
async function until(fn, what, tries = 150) { for (let i = 0; i < tries; i++) { if (await Promise.resolve(fn()).catch(() => false)) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(`Timeout: ${what}`); }
const results = [];
try {
  await mkdir(out, { recursive: true }); await mkdir(data); ownsData = true;
  await writeFile(path.join(data, 'conversations.json'), JSON.stringify(conversations));
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', port], { cwd: repo, env });
  server.stdout.on('data', b => log += b); server.stderr.on('data', b => log += b);
  await until(() => fetch(`${base}/login`).then(r => r.ok), 'boot');
  const anonymous = await fetch(`${base}/api/tts/gemini/live`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"text":"Teste."}' });
  assert.equal(anonymous.status, 401);
  assert.equal((await fetch(`${base}/api/tts/gemini/live/0b0e6d1c-6f0a-4f0e-9d51-3c2f4a6b7c8d`)).status, 401);
  browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: false,
    env: { PATH: env.PATH, DISPLAY: process.env.DISPLAY, XAUTHORITY: process.env.XAUTHORITY },
  });
  for (const [width, height, touch, theme] of [[1440, 900, false, 'dark'], [390, 844, true, 'light']].filter(([w]) => !process.env.GEMINI_QA_ONLY || String(w) === process.env.GEMINI_QA_ONLY)) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, colorScheme: theme, reducedMotion: 'reduce', acceptDownloads: true });
    await context.addInitScript(t => { sessionStorage.setItem('gpt-splash-shown', '1'); localStorage.setItem('theme', t); }, theme);
    assert.equal((await context.request.post(`${base}/api/auth/login`, { data: { username: env.AUTH_USERNAME, password: env.AUTH_PASSWORD } })).status(), 200);
    const page = await context.newPage(); page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(`${message.location().url}: ${message.text()}`); });
    const requests = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.pathname.includes('/api/tts/gemini/live')) requests.push({ method: request.method(), path: url.pathname.replace('/chat', '') + url.search, body: request.postData() });
    });
    await page.addInitScript(() => {
      const nativePlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function play() {
        if (this.src.includes('/api/tts/gemini/live/')) window.liveQaAudio = this;
        return nativePlay.call(this);
      };
      // Posição na leitura inteira: o áudio carregado pode começar num ponto adiante (?from=).
      window.liveQaPosition = () => (Number(new URL(window.liveQaAudio.src).searchParams.get('from')) || 0) + window.liveQaAudio.currentTime;
    });
    await page.goto(base, { waitUntil: 'load' });
    assert.equal(page.url().replace(/\/$/, ''), base);
    assert.ok(await page.title());
    const bubble = page.locator('.gc-assistant-bubble').first();
    await bubble.waitFor();
    if (touch) await bubble.click(); else await bubble.hover();
    await page.getByRole('button', { name: 'Abrir player de áudio' }).first().click();
    await page.getByRole('button', { name: 'Escolher Gemini TTS 3.8 contínuo' }).click();
    const player = page.locator('[data-audio-engine="gemini-live"]');
    await player.getByText('Pronto para leitura contínua').waitFor();
    await page.waitForTimeout(300);
    assert.equal(requests.length, 0, 'escolher o motor não pode iniciar leitura');
    await player.screenshot({ path: path.join(out, `live-pronto-${width}.png`) });

    // Tocar: o servidor começa a sintetizar as partes e entrega um único fluxo MP3.
    const clicked = Date.now();
    await player.getByRole('button', { name: 'Tocar', exact: true }).click();
    await player.getByText('Charon está lendo').waitFor();
    const firstSoundMs = Date.now() - clicked;
    const created = requests.find(request => request.method === 'POST');
    assert.equal(created.path, '/api/tts/gemini/live');
    const body = JSON.parse(created.body);
    assert.deepEqual(Object.keys(body).sort(), ['expressiveness', 'pace', 'persona', 'surface', 'text', 'voice']);
    assert.equal(body.surface, 'chat-message');
    assert.equal(body.persona, 'causo');
    assert.equal(body.voice, 'fronteira');
    assert.equal(await player.locator('[data-slot="reading-profile"]').textContent(), 'Charon da fronteira · Causo de roda de mate');
    await page.waitForFunction(() => window.liveQaAudio?.currentTime > 1, undefined, { polling: 100, timeout: 10000 });
    await player.screenshot({ path: path.join(out, `live-lendo-${width}.png`) });

    // A geração corre adiantada à escuta: dá para avançar bem antes de a fala chegar lá,
    // mesmo quando o navegador só baixou uns segundos à frente (caso do celular).
    await until(async () => (await (await context.request.get(`${base}${requests.find(request => request.method === 'GET' && /live\/[0-9a-f-]{36}$/.test(request.path)).path}/status`)).json()).seconds > 40, 'fala adiantada', 300);
    await page.waitForTimeout(1600);
    const before = await page.evaluate(() => window.liveQaPosition());
    assert.ok(before < 20, `a escuta ainda está no começo (${before})`);
    await player.getByRole('button', { name: 'Avançar 15s', exact: true }).click();
    await page.waitForFunction(previous => window.liveQaPosition() > previous + 14 && !window.liveQaAudio.paused && window.liveQaAudio.readyState > 2, before, { polling: 100, timeout: 8000 });
    await player.getByRole('button', { name: 'Avançar 15s', exact: true }).click();
    await page.waitForFunction(previous => window.liveQaPosition() > previous + 28 && !window.liveQaAudio.paused && window.liveQaAudio.readyState > 2, before, { polling: 100, timeout: 8000 });
    const ahead = await page.evaluate(() => window.liveQaAudio.currentTime);
    await page.waitForFunction(previous => window.liveQaAudio.currentTime > previous + 0.5, ahead, { polling: 100, timeout: 5000 });
    await player.getByRole('button', { name: 'Voltar 15s', exact: true }).click();
    await page.waitForFunction(previous => window.liveQaPosition() < previous + 22 && window.liveQaPosition() > previous + 8, before, { polling: 100, timeout: 8000 });
    assert.equal(await page.evaluate(() => window.liveQaAudio.paused), false, 'avançar e voltar não param a escuta');

    // Pausa e retomada usam o mesmo fluxo.
    await player.getByRole('button', { name: 'Pausar', exact: true }).click();
    await player.getByText('Leitura pausada').waitFor();
    await player.getByRole('button', { name: 'Tocar', exact: true }).click();
    await player.getByText('Charon está lendo').waitFor();

    // Parar volta ao início sem descartar: a geração termina sozinha e o arquivo fica para salvar.
    await player.getByRole('button', { name: 'Parar', exact: true }).click();
    await player.getByText('Leitura pausada').waitFor();
    assert.equal(await page.evaluate(() => window.liveQaAudio.paused), true);
    assert.equal(requests.filter(request => request.method === 'DELETE').length, 0, 'parar a escuta não descarta a leitura');
    const save = player.getByRole('button', { name: 'Baixar áudio Gemini MP3', exact: true });
    await save.waitFor({ timeout: 90000 });
    const generatedMs = Date.now() - clicked;
    assert.equal(await player.getByText('gerando').count(), 0);
    assert.equal(await player.getByText('diferente do texto').count(), 0, 'a leitura do texto sintético não pode acusar desvio');
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), save.click()]);
    assert.equal(download.suggestedFilename(), 'leitura-gemini-live.mp3');
    const mp3 = await readFile(await download.path());
    assert.ok(mp3.length > 600_000, `MP3 pequeno demais: ${mp3.length}`);
    assert.equal(mp3[0], 0xff);
    assert.equal(mp3[1] & 0xe0, 0xe0);
    await writeFile(path.join(out, `leitura-${width}.mp3`), mp3);
    const seconds = mp3.length / 16000;

    // Tocar de novo recomeça do início, agora de um arquivo pronto, e avança além do que já tinha sido ouvido.
    await player.getByRole('button', { name: 'Tocar', exact: true }).click();
    await player.getByText('Charon está lendo').waitFor();
    await page.waitForFunction(() => window.liveQaPosition() > 0.5 && window.liveQaPosition() < 8, undefined, { polling: 100, timeout: 8000 });
    for (let step = 0; step < 4; step += 1) await player.getByRole('button', { name: 'Avançar 15s', exact: true }).click();
    await page.waitForFunction(() => window.liveQaPosition() > 58 && !window.liveQaAudio.paused && window.liveQaAudio.readyState > 2, undefined, { polling: 100, timeout: 8000 });
    const late = await page.evaluate(() => window.liveQaAudio.currentTime);
    await page.waitForFunction(previous => window.liveQaAudio.currentTime > previous + 0.5, late, { polling: 100, timeout: 5000 });
    await player.screenshot({ path: path.join(out, `live-pronta-${width}.png`) });

    // Fechar descarta a leitura no servidor.
    const reading = requests.find(request => request.method === 'GET' && /live\/[0-9a-f-]{36}$/.test(request.path)).path;
    await page.getByRole('button', { name: 'Fechar player de áudio' }).click();
    await until(() => requests.some(request => request.method === 'DELETE'), 'descarte');
    await until(async () => (await context.request.get(`${base}${reading}/status`)).status() === 404, 'leitura descartada');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, 'sem rolagem horizontal');
    assert.deepEqual(errors, []);
    assert.equal(await page.locator('nextjs-portal').count(), 0);
    results.push({ width, theme, firstSoundMs, generatedMs, mp3Bytes: mp3.length, mp3Seconds: Math.round(seconds), overflow });
    console.log(`${width}px: primeiro som em ${firstSoundMs} ms; ${Math.round(seconds)} s de fala prontos em ${generatedMs} ms; MP3 de ${mp3.length} bytes.`);
    await context.close();
  }
  await writeFile(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
  console.log(`${results.length} cenários aprovados: leitura ao vivo, avanço no que já foi gerado, pausa, parar sem descartar, salvar MP3 e descarte.`);
} finally {
  await browser?.close().catch(() => {});
  if (server) { server.kill('SIGTERM'); await new Promise(r => setTimeout(r, 500)); }
  if (ownsData) await rm(data, { recursive: true, force: true });
  if (process.env.GEMINI_QA_LOG) console.error(log.slice(-3000));
}
