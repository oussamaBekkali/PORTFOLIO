/**
 * Regenerates the pre-rendered static fallback inside index.html's mount points
 * so the page shows complete, styled content with JavaScript disabled (and before
 * scripts run), while app.js replaces it with interactive components on load.
 *
 * Zero npm dependencies: uses Node's built-in HTTP server, WebSocket, and a local
 * Chromium/Brave binary over the Chrome DevTools Protocol.
 *
 * Usage: node scripts/sync-static-html.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const rel = urlPath === '/' ? '/index.html' : urlPath;
  const filePath = path.resolve(root, '.' + rel);
  if (!filePath.startsWith(root + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
  res.end(fs.readFileSync(filePath));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const debugPort = 9400 + Math.floor(Math.random() * 400);
const browserBin = process.env.BROWSER_BIN || 'brave-browser';
const proc = spawn(browserBin, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--no-first-run',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  `--remote-debugging-port=${debugPort}`,
  '--window-size=1440,1000',
  'about:blank',
], { stdio: 'ignore', detached: true });

function killBrowserTree() {
  try { process.kill(-proc.pid, 'SIGKILL'); } catch {}
  try { proc.kill('SIGKILL'); } catch {}
}

async function getWsUrl() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Browser not reachable (${browserBin}). Set BROWSER_BIN to your browser binary.`);
}

let exitCode = 0;
try {
  const ws = new WebSocket(await getWsUrl());
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
  await new Promise((r) => setTimeout(r, 800));

  const evalJs = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;

  const stripSentinels = (markup) => markup
    .replace(/^\s*<!--\s*fallback:start:[a-z]+\s*-->\s*/, '')
    .replace(/\s*<!--\s*fallback:end:[a-z]+\s*-->\s*$/, '')
    .trim();

  const boot = stripSentinels(await evalJs(`document.getElementById('boot-log-mount').innerHTML`));
  const notes = stripSentinels(await evalJs(`document.getElementById('notifications-mount').innerHTML`));
  let characterHtml = stripSentinels(await evalJs(`document.getElementById('character-mount').innerHTML`));
  let attributesHtml = stripSentinels(await evalJs(`document.getElementById('attributes-mount').innerHTML`));

  ws.close();

  // Character fallback: real anchor link to the archive instead of a dead button.
  characterHtml = characterHtml.replace(
    '<button type="button" class="system-button" id="open-status-window">',
    '<a class="system-button" href="#attributes">',
  );
  const lastBtnClose = characterHtml.lastIndexOf('</button>');
  characterHtml = characterHtml.slice(0, lastBtnClose) + '</a>' + characterHtml.slice(lastBtnClose + '</button>'.length);

  // Attribute fallback: non-interactive div rows with descriptions expanded.
  attributesHtml = attributesHtml
    .replace(/<button type="button" class="skill-trigger" aria-controls="[^"]+" aria-expanded="false">/g, '<div class="skill-trigger">')
    .replaceAll('</button>', '</div>')
    .replaceAll(' hidden=""', '')
    .replace(/ style="--panel-index:\s*\d+;?"/g, '');

  const pretty = (markup) => markup
    .replace(/<section /g, '\n  <section ')
    .replace(/<\/section>/g, '</section>\n')
    .replace(/<li class="skill/g, '\n    <li class="skill')
    .replace(/<\/li>/g, '</li>\n')
    .replace(/<div class="float-note/g, '\n  <div class="float-note')
    .replace(/<span class="boot-line/g, '\n    <span class="boot-line')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  characterHtml = pretty(characterHtml);
  attributesHtml = pretty(attributesHtml);

  if (!characterHtml.includes('</a>') || attributesHtml.includes('<button')) {
    throw new Error('Fallback transformation failed sanity check.');
  }

  const indexPath = path.join(root, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  const blocks = [
    ['boot', boot],
    ['notes', notes],
    ['character', characterHtml],
    ['attributes', attributesHtml],
  ];
  for (const [key, content] of blocks) {
    const re = new RegExp(`(<!-- fallback:start:${key} -->)[\\s\\S]*?(<!-- fallback:end:${key} -->)`);
    if (!re.test(html)) throw new Error(`Missing fallback sentinels for ${key} in index.html`);
    const isListLike = key === 'attributes' || key === 'character';
    html = html.replace(re, (_match, start) => isListLike ? `${start}\n  ${content}\n  <!-- fallback:end:${key} -->` : `${start}\n    ${content.trim()}\n    <!-- fallback:end:${key} -->`);
  }
  // Remove any orphaned duplicate end markers left by earlier versions of this script.
  html = html.replace(/(<!-- fallback:end:[a-z]+ -->)(\s*<!-- fallback:end:[a-z]+ -->)+/g, '$1');
  fs.writeFileSync(indexPath, html);
  console.log('Updated static fallback in index.html');
} catch (err) {
  exitCode = 1;
  console.error(err);
} finally {
  killBrowserTree();
  server.close();
  process.exit(exitCode);
}
