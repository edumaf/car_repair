// The bench every critic uses: serves the browser version of the app on PORT, opens it like a phone, taps, takes pictures
// and looks for cut-off text, holes and words of the wrong country. See README.md.
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const { chromium } = require('playwright');
// Builds, pictures and logs go outside the project.
const DIR = process.env.CRITICS_DIR || path.join(require('os').tmpdir(), 'critics');
const ROOT = path.join(DIR, process.env.OUT || 'web');
fs.mkdirSync(path.join(DIR, 'pictures'), { recursive: true });
const PORT = +(process.env.PORT || 8101);
const T = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.css': 'text/css',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
};
const isFile = (f) => fs.existsSync(f) && fs.statSync(f).isFile();
const dyn = (parts, dir = ROOT) => {
  if (!parts.length) return isFile(path.join(dir, 'index.html')) ? path.join(dir, 'index.html') : null;
  const [h, ...r] = parts;
  if (!r.length && isFile(path.join(dir, h + '.html'))) return path.join(dir, h + '.html');
  if (fs.existsSync(path.join(dir, h)) && fs.statSync(path.join(dir, h)).isDirectory()) {
    const x = dyn(r, path.join(dir, h));
    if (x) return x;
  }
  for (const e of fs.readdirSync(dir)) {
    if (!e.startsWith('[')) continue;
    if (e.endsWith('.html') && !r.length) return path.join(dir, e);
    if (!e.endsWith('.html') && r.length) {
      const x = dyn(r, path.join(dir, e));
      if (x) return x;
    }
    if (!e.endsWith('.html') && !r.length && isFile(path.join(dir, e, 'index.html'))) return path.join(dir, e, 'index.html');
  }
  return null;
};
const server = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  let f = path.join(ROOT, u);
  if (!f.startsWith(ROOT)) {
    s.writeHead(403);
    return s.end();
  }
  if (!isFile(f)) f = path.extname(u) && !u.startsWith('/car') ? null : dyn(u.split('/').filter(Boolean));
  if (!f) {
    s.writeHead(404);
    return s.end();
  }
  s.writeHead(200, {
    'Content-Type': T[path.extname(f)] || 'application/octet-stream',
    'Cross-Origin-Embedder-Policy': 'credentialless',
    'Cross-Origin-Opener-Policy': 'same-origin',
  });
  fs.createReadStream(f).pipe(s);
});
async function start(
  tag,
  { lang = 'en', w = 390, h = 844, scheme = 'light', scale = 1, fresh = true, loc = null, big = 0, date = null, slow = 0 } = {},
) {
  await new Promise((r) => server.listen(PORT, r));
  const dir = path.join(DIR, 'profiles', tag);
  if (fresh) fs.rmSync(dir, { recursive: true, force: true });
  const ro = lang === 'ro';
  const ctx = await chromium.launchPersistentContext(dir, {
    viewport: { width: w, height: h },
    locale: loc || { us: 'en-US', ro: 'ro-RO', en: 'en-GB', de: 'de-DE' }[lang],
    colorScheme: scheme,
    deviceScaleFactor: scale,
    timezoneId: { us: 'America/New_York', ro: 'Europe/Bucharest', en: 'Europe/London', de: 'Europe/Berlin' }[lang],
  });
  const page = ctx.pages()[0];
  page.setDefaultTimeout(4000);
  if (date) await page.clock.setSystemTime(new Date(date));
  if (slow) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  }
  const errs = [];
  const bad = new Map();
  page.on('pageerror', (e) => errs.push('PAGE ' + e.message.slice(0, 300) + ' @' + page.url()));
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && errs.push(m.text().slice(0, 250) + ' @' + page.url()));
  ctx.on('page', (p) => p !== page && p.close().catch(() => {}));
  const X = { ctx, page, errs, bad, ro, T: (e, r) => (ro ? r : e), W: (n) => page.waitForTimeout(n), k: 0 };
  X.go = async (u, t = 500) => {
    await page.goto(`http://localhost:${PORT}${u}`, { waitUntil: 'load' });
    await page
      .waitForFunction(
        () =>
          document.body.innerText.replace(/\s+/g, ' ').length > 60 &&
          !document.querySelector('[role=progressbar]:not([aria-valuenow]):not([aria-label])'),
        null,
        { timeout: 6000 },
      )
      .catch(() => console.log('not ready', u));
    await X.W(t);
  };
  X.S = async (n) => {
    await X.W(200);
    if (big)
      await page
        .evaluate((k) => {
          const els = [...document.querySelectorAll('div,span,input,textarea')].filter(
            (e) =>
              !e.dataset.big &&
              (/INPUT|TEXTAREA/.test(e.tagName) || [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())),
          );
          const v = els.map((e) => {
            const s = getComputedStyle(e);
            return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight), s.fontFamily];
          });
          v.forEach(([e, f, l, ff]) => {
            if (/ionicon|material/i.test(ff)) return;
            e.dataset.big = 1;
            e.style.setProperty('font-size', f * k + 'px', 'important');
            if (l) e.style.setProperty('line-height', l * k + 'px', 'important');
          });
        }, big)
        .then(() => X.W(150))
        .catch(() => {});
    await page.screenshot({ path: `${DIR}/pictures/${tag}_${String(++X.k).padStart(2, '0')}_${n}.png` });
    await X.scan(n);
  };
  X.btn = (n) => page.getByRole('button', { name: n }).locator('visible=true').last();
  X.press = async (n, t = 450) => {
    await X.btn(n).click();
    await X.W(t);
  };
  X.radio = async (n, t = 200) => {
    await page.getByRole('radio', { name: n }).locator('visible=true').last().click();
    await X.W(t);
  };
  X.tab = async (n, t = 500) => {
    await page.getByRole('tab', { name: n }).locator('visible=true').first().click();
    await X.W(t);
  };
  X.boxes = () => page.getByRole('textbox').locator('visible=true');
  X.fill = async (i, v) => {
    const b = X.boxes();
    await b.nth(i < 0 ? (await b.count()) + i : i).fill(v);
    await X.W(80);
  };
  X.long = async (n, max = 8) => {
    const H = await page.evaluate(() => {
      const s = [...document.querySelectorAll('div')]
        .filter((x) => x.offsetParent !== null && x.scrollHeight > x.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(x).overflowY))
        .pop();
      window.__s = s;
      return s ? [s.scrollHeight, s.clientHeight] : [0, 0];
    });
    await X.S(n);
    for (let y = H[1] - 90, i = 2; y < H[0] - H[1] + (H[1] - 90) && i < max; y += H[1] - 90, i++) {
      await page.evaluate((v) => (window.__s.scrollTop = v), y);
      await X.S(n + '_' + i);
    }
    await page.evaluate(() => window.__s && (window.__s.scrollTop = 0));
  };
  // Text cut off, out of the screen, or with a hole in it.
  X.scan = async (where) => {
    const list = await page
      .evaluate(
        (L) => {
          const out = [];
          const W = innerWidth;
          const inStrip = (e) => {
            for (let p = e.parentElement; p; p = p.parentElement) {
              const c = getComputedStyle(p);
              if (/auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 2) return true;
            }
            return false;
          };
          for (const e of document.querySelectorAll('div[dir],span,input,textarea')) {
            if (e.offsetParent === null) continue;
            const r = e.getBoundingClientRect();
            if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
            const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            if (!own && !/INPUT|TEXTAREA/.test(e.tagName)) continue;
            const txt = (e.value ?? e.innerText ?? '').trim().slice(0, 70);
            const c = getComputedStyle(e);
            if (/[\uE000-\uF8FF]|[\u{F0000}-\u{FFFFF}]/u.test(txt)) continue; // icons
            const top = document.elementFromPoint(
              Math.min(W - 1, Math.max(0, r.left + r.width / 2)),
              Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)),
            );
            if (top && !e.contains(top) && !top.contains(e)) continue; // under another screen
            if (/undefined|NaN|\[object|\{[a-z]+\}|null/.test(txt)) out.push(['HOLE', txt]);
            if (
              c.overflow !== 'visible' &&
              (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 3) &&
              e.tagName !== 'TEXTAREA'
            )
              out.push(['CUT', txt]);
            if ((r.right > W + 1 || r.left < -1) && !inStrip(e)) out.push(['OUT', txt]);
            if (/^[·,.)]/.test(txt)) out.push(['DOT', txt]);
            if (
              L.ro &&
              !/^Used Car Check/.test(txt) &&
              !/INPUT|TEXTAREA/.test(e.tagName) &&
              /\b(the|and|your|with|from|this|for|check|not|you)\b/i.test(txt)
            )
              out.push(['ENG', txt]);
            if (L.uk && /\b(tires?|hood|trunk|gasoline|color|center|title|odometer|windshield|license|DMV|muffler|\$\d)/i.test(txt))
              out.push(['USW', txt]);
            if (L.us && /\b(tyres?|bonnet|boot|petrol|colour|centre|MOT|V5C|DVLA|windscreen|licence|£|€|km)\b/.test(txt))
              out.push(['UKW', txt]);
          }
          return out;
        },
        { ro, uk: !ro && ['en'].includes(lang) && (!loc || loc === 'en-GB'), us: lang === 'us' },
      )
      .catch(() => []);
    for (const [k, t] of list) if (!bad.has(k + '|' + t)) bad.set(k + '|' + t, where + ' ' + page.url().replace(/^.*?\d\//, '/'));
  };
  X.end = async () => {
    console.log(tag, X.k, 'shots | errors', errs.length);
    [...new Set(errs)].slice(0, 6).forEach((e) => console.log('  ERR', e));
    for (const [k, v] of [...bad].slice(0, 40)) console.log('  ', k, '   <', v.slice(0, 90));
    await ctx.close();
    server.close();
    server.closeAllConnections();
  };
  return X;
}
module.exports = { start };
