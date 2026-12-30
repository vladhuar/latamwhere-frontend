// Utilidad de desarrollo (no forma parte del build ni de Cloudflare Pages).
// Regenera los iconos/favicons con sharp y la imagen Open Graph con Chromium.
//
// Uso: node scripts/generate-brand-assets.mjs
// Requisitos: `sharp` (dependencia de Astro) y `playwright-core` en
// ../backend/tools/browser/node_modules (o en node_modules del frontend) más un
// Chrome/Chromium local (CHROME_PATH o la ruta por defecto del sistema).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const require = createRequire(import.meta.url);

// Monograma LW: cuadrado con degradado cian→aqua→mint y trazo #121b2e.
const mark = (rounded) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#20bbd8"/>
      <stop offset="0.5" stop-color="#20dad9"/>
      <stop offset="1" stop-color="#8be9e7"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64"${rounded ? ' rx="14"' : ''} fill="url(#g)"/>
  <g fill="none" stroke="#121b2e" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 16.5V46h15.5"/>
    <path d="M31 16.5 36.7 46l5.9-18.5L48.5 46l5.7-29.5"/>
  </g>
</svg>`;

const roundedSvg = mark(true);
const squareSvg = mark(false);
fs.writeFileSync(path.join(pub, 'favicon.svg'), roundedSvg + '\n');

async function png(svg, size) {
  return sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toBuffer();
}

function buildIco(entries) {
  const header = Buffer.alloc(6 + entries.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  let offset = header.length;
  entries.forEach(({ size, data }, index) => {
    const base = 6 + index * 16;
    header.writeUInt8(size >= 256 ? 0 : size, base);
    header.writeUInt8(size >= 256 ? 0 : size, base + 1);
    header.writeUInt8(0, base + 2);
    header.writeUInt8(0, base + 3);
    header.writeUInt16LE(1, base + 4);
    header.writeUInt16LE(32, base + 6);
    header.writeUInt32LE(data.length, base + 8);
    header.writeUInt32LE(offset, base + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...entries.map((entry) => entry.data)]);
}

const icoEntries = [];
for (const size of [16, 32, 48]) {
  const data = await png(roundedSvg, size);
  icoEntries.push({ size, data });
  fs.writeFileSync(path.join(pub, `favicon-${size}x${size}.png`), data);
}
fs.writeFileSync(path.join(pub, 'favicon.ico'), buildIco(icoEntries));

for (const [name, size] of [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]) {
  fs.writeFileSync(path.join(pub, name), await png(squareSvg, size));
}

fs.writeFileSync(
  path.join(pub, 'site.webmanifest'),
  JSON.stringify(
    {
      name: 'LatamWhere — Conciertos en LATAM',
      short_name: 'LatamWhere',
      description: 'Conciertos en LATAM: fechas, recintos y precios referenciales de música en vivo.',
      lang: 'es',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#121b2e',
      theme_color: '#121b2e',
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      ],
    },
    null,
    2,
  ) + '\n',
);

// og-image.png (1200x630) renderizada con Chromium usando las fuentes autoalojadas.
const fontFile = (name) => 'file:///' + path.join(pub, 'fonts', name).replace(/\\/g, '/');
const logoMark = `<svg width="132" height="132" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#20bbd8"/><stop offset="0.5" stop-color="#20dad9"/><stop offset="1" stop-color="#8be9e7"/></linearGradient></defs>
  <rect width="64" height="64" rx="15" fill="url(#g)"/>
  <g fill="none" stroke="#121b2e" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 16.5V46h15.5"/><path d="M31 16.5 36.7 46l5.9-18.5L48.5 46l5.7-29.5"/></g>
</svg>`;
const ogHtml = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@font-face{font-family:'Bricolage Grotesque';font-weight:800;src:url('${fontFile('bricolage-grotesque-latin.woff2')}') format('woff2');}
@font-face{font-family:'Figtree';font-weight:500;src:url('${fontFile('figtree-latin.woff2')}') format('woff2');}
@font-face{font-family:'Figtree';font-weight:800;src:url('${fontFile('figtree-latin.woff2')}') format('woff2');}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#121b2e;color:#fff;font-family:'Figtree',sans-serif;position:relative}
.bg{position:absolute;inset:0;background:linear-gradient(125deg,#14457f 0%,#121b2e 52%,#0d2c4f 100%)}
.glow1{position:absolute;width:620px;height:620px;border-radius:999px;right:-160px;top:-240px;background:rgba(32,187,216,.28);filter:blur(90px)}
.glow2{position:absolute;width:520px;height:520px;border-radius:999px;left:-200px;bottom:-300px;background:rgba(32,218,217,.16);filter:blur(90px)}
.dots{position:absolute;inset:0;background-image:radial-gradient(circle at 1px 1px,rgba(139,233,231,.12) 1px,transparent 0);background-size:30px 30px;-webkit-mask-image:linear-gradient(to bottom,black,transparent 88%)}
.content{position:relative;height:100%;padding:64px 76px;display:flex;flex-direction:column;justify-content:space-between}
.brand{display:flex;align-items:center;gap:26px}
.word{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:92px;letter-spacing:-0.03em;line-height:1}
.word span{background:linear-gradient(90deg,#20dad9,#8be9e7);-webkit-background-clip:text;background-clip:text;color:transparent}
.kicker{display:inline-flex;align-items:center;gap:12px;font-weight:800;font-size:22px;letter-spacing:.16em;text-transform:uppercase;color:#8be9e7;margin-bottom:22px}
.kicker:before{content:'';width:34px;height:3px;border-radius:2px;background:#20dad9}
h1{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:62px;line-height:1.04;letter-spacing:-0.02em;max-width:900px}
h1 em{font-style:normal;background:linear-gradient(90deg,#20bbd8,#20dad9,#8be9e7);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{margin-top:18px;font-size:27px;color:rgba(226,232,240,.88);font-weight:500}
.foot{display:flex;justify-content:space-between;align-items:center;font-size:24px;color:rgba(203,213,225,.8);font-weight:500}
.pill{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);border-radius:999px;padding:10px 22px;font-size:21px;color:#e2e8f0;font-weight:800;letter-spacing:.02em}
.dot{color:#20dad9}
</style></head><body>
<div class="bg"></div><div class="glow1"></div><div class="glow2"></div><div class="dots"></div>
<div class="content">
  <div class="brand">${logoMark}<div class="word">Latam<span>Where</span></div></div>
  <div>
    <div class="kicker">Conciertos en LATAM</div>
    <h1>Fechas, recintos y precios de <em>música en vivo</em> en Latinoamérica</h1>
    <div class="sub">Próximos conciertos por artista, ciudad y país · Cartelera actualizada</div>
  </div>
  <div class="foot"><span class="pill">animwhere.top</span><span>México <span class="dot">·</span> Colombia <span class="dot">·</span> Argentina <span class="dot">·</span> Chile <span class="dot">·</span> Bolivia <span class="dot">·</span> Perú</span></div>
</div></body></html>`;

function loadPlaywright() {
  for (const candidate of ['playwright-core', path.resolve(root, '..', 'backend', 'tools', 'browser', 'node_modules', 'playwright-core')]) {
    try {
      return require(candidate);
    } catch {
      // Siguiente candidato.
    }
  }
  throw new Error('No se encontró playwright-core (instala backend/tools/browser o playwright-core).');
}

function findChrome() {
  const fromEnv = String(process.env.CHROME_PATH || '').trim();
  if (fromEnv) return fromEnv;
  const candidates = [];
  if (process.platform === 'win32') {
    for (const base of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]) {
      if (base) {
        candidates.push(path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'));
        candidates.push(path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
      }
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    candidates.push('/Applications/Chromium.app/Contents/MacOS/Chromium');
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser');
  }
  return candidates.find((candidate) => fs.existsSync(candidate));
}

const executablePath = findChrome();
if (!executablePath) throw new Error('No se encontró Chrome/Chromium; define CHROME_PATH.');

const { chromium } = loadPlaywright();
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--force-device-scale-factor=1'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(ogHtml, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(pub, 'og-image.png'), type: 'png' });
} finally {
  await browser.close();
}

console.log('Recursos de marca generados en public/:', fs.readdirSync(pub).filter((name) => name !== 'fonts').join(', '));
