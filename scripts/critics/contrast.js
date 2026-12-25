// Contrast (WCAG) and touch size on every page: node contrast.js light|dark
const H = require('./bench');
const { kit } = require('./kit');
const scheme = process.argv[2];
(async () => {
  const x = await H.start('contrast_' + scheme, { scheme, lang: 'us' });
  const K = kit(x);
  await K.start();
  const c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.8|1\.4|2\.0/, 2015, '7995', '71000');
  const pages = [
    '/',
    '/check',
    '/diagnose',
    '/learn',
    '/settings',
    '/listing',
    '/onboarding',
    '/paywall',
    '/add/model',
    '/add/vin',
    '/add/ymm',
    `/car/${c}`,
    `/car/${c}/inspect`,
    `/car/${c}/verdict`,
    `/car/${c}/price`,
    `/car/${c}/money`,
    `/car/${c}/share`,
    `/car/${c}/sell`,
    '/diagnose/code/P0301',
    '/diagnose/symptom/brake_pedal',
    '/parts',
    `/parts?carId=${c}`,
    `/parts/tires?carId=${c}`,
    '/learn/title_brands',
    '/compare',
  ];
  const seen = new Map();
  for (const p of pages) {
    await x.go(p, 500);
    for (let s = 0; s < 6; s++) {
      const r = await x.page.evaluate(() => {
        const lum = ([r, g, b]) => {
          const f = (v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const P = (s) => {
          const m = s.match(/rgba?\(([^)]+)\)/);
          if (!m) return null;
          const a = m[1].split(/[ ,/]+/).map(Number);
          return [a[0], a[1], a[2], a[3] === undefined ? 1 : a[3]];
        };
        const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3]));
        const bg = (e) => {
          const st = [];
          let op = 1;
          for (let p = e; p; p = p.parentElement) {
            const s = getComputedStyle(p);
            if (s.backgroundImage !== 'none') return null;
            const c = P(s.backgroundColor);
            if (c && c[3] > 0) st.push(c);
            if (c && c[3] === 1) break;
          }
          let b = [255, 255, 255];
          for (const c of st.reverse()) b = over(c, b);
          return b;
        };
        const out = [];
        const vis = (e) => {
          const r = e.getBoundingClientRect();
          if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || e.offsetParent === null) return null;
          const t = document.elementFromPoint(
            Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)),
            Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)),
          );
          if (t && !e.contains(t) && !t.contains(e)) return null;
          return r;
        };
        for (const e of document.querySelectorAll('div[dir],span')) {
          const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own) continue;
          const r = vis(e);
          if (!r) continue;
          const s = getComputedStyle(e);
          const icon = /ionicon|material/i.test(s.fontFamily);
          let op = 1,
            dis = false;
          for (let p = e; p; p = p.parentElement) {
            op *= +getComputedStyle(p).opacity;
            if (p.getAttribute('aria-disabled') === 'true') dis = true;
          }
          if (dis) continue;
          const b = bg(e);
          const c = P(s.color);
          if (!b || !c) continue;
          const fg = over([c[0], c[1], c[2], c[3] * op], b);
          const [a, z] = [lum(fg), lum(b)].sort((m, n) => n - m);
          const cr = (a + 0.05) / (z + 0.05);
          const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700);
          const need = icon || big ? 3 : 4.5;
          if (cr < need - 0.05)
            out.push([
              'CONTRAST ' + cr.toFixed(2) + '<' + need,
              icon ? 'icon' : e.innerText.trim().slice(0, 50),
              s.color + ' on ' + b.map(Math.round),
            ]);
        }
        for (const e of document.querySelectorAll('[role=button],[role=radio],[role=tab],[role=switch],[role=checkbox],a,input')) {
          const r = vis(e);
          if (!r) continue;
          if (r.height < 43.5 || r.width < 43.5)
            out.push([
              'SMALL ' + Math.round(r.width) + 'x' + Math.round(r.height),
              (e.getAttribute('aria-label') || e.innerText || e.tagName).slice(0, 50),
              '',
            ]);
        }
        const sc = [...document.querySelectorAll('div')]
          .filter(
            (x) => x.offsetParent !== null && x.scrollHeight > x.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(x).overflowY),
          )
          .pop();
        let more = false;
        if (sc) {
          const b = sc.scrollTop;
          sc.scrollTop += sc.clientHeight - 80;
          more = sc.scrollTop > b + 5;
        }
        return { out, more };
      });
      for (const [k, t, z] of r.out) {
        const key = k + ' | ' + t + ' | ' + z;
        if (!seen.has(key)) seen.set(key, p);
      }
      if (!r.more) break;
      await x.W(120);
    }
  }
  for (const [k, p] of seen) console.log(k, ' <', p.replace(c, 'ID'));
  await x.end();
})();
