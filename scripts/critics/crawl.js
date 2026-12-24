// Every page at one size (part 1: screens, 2: every fault in Diagnose, 3: guides and parts): cut text, text out of the screen, holes, controls without a name for a screen reader.
// node crawl.js <lang> <w> <h> <scheme> <part 1|2|3> [big]
const H = require('./bench');
const { kit } = require('./kit');
const fs = require('fs');
const [, , lang, w, h, scheme, part, big] = process.argv;
const ROOT = require('path').join(__dirname, '../..');
const D = ROOT + '/data/';
const sym = JSON.parse(fs.readFileSync(D + 'symptoms.json')).symptoms.map((s) => s.id);
const learn = JSON.parse(fs.readFileSync(ROOT + '/content/learn.json')).guides?.map((g) => g.id) ?? [];
const parts = JSON.parse(fs.readFileSync(D + 'parts.json')).categories.map((c) => c.id);
(async () => {
  const tag = `crawl_${lang}${w}${scheme[0]}${part}${big ? 'b' : ''}`;
  const x = await H.start(tag, { lang, w: +w, h: +h, scheme, big: big ? 1.35 : 0 });
  const K = kit(x);
  const names = new Map();
  const a11y = async (where) => {
    const l = await x.page.evaluate(() => {
      const out = [];
      const vis = (e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0;
      for (const e of document.querySelectorAll(
        '[role=button],[role=radio],[role=tab],[role=switch],[role=checkbox],[role=link],input,textarea,[role=imagebutton]',
      )) {
        if (!vis(e)) continue;
        const n = (e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || '')
          .replace(/[\uE000-\uF8FF\u{F0000}-\u{FFFFF}]/gu, '')
          .trim();
        if (!n) out.push(['NONAME', e.outerHTML.slice(0, 160)]);
      }
      if (![...document.querySelectorAll('[role=heading]')].some(vis)) out.push(['NOHEADING', '']);
      const txt = document.body.innerText;
      if (/\b(undefined|NaN|\[object)/.test(txt)) out.push(['HOLE', txt.match(/.{0,40}(undefined|NaN|\[object).{0,30}/)[0]]);
      return out;
    });
    for (const [k, t] of l) if (!names.has(k + t)) names.set(k + t, `${k} ${where} ${t}`);
  };
  const see = async (u, n) => {
    await x.go(u, 250);
    await x.long(n, 9);
    await a11y(u);
  };
  await K.start();
  const L = lang === 'us';
  let c;
  if (part === '1') {
    c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.4|1\.6 TDI|1\.8/, 2015, L ? '7995' : '39500', L ? '71000' : '165000');
    await x.go(`/car/${c}/inspect`);
    await K.check(26, [2, 5, 9], [4]);
    for (const u of ['', '/inspect', '/verdict', '/price', '/money', '/sell', '/share']) await see(`/car/${c}${u}`, 'car' + u.slice(1));
    // The picture people post: everything on it must fit, the disclaimer and the app's name at the bottom above all.
    for (const [name, chip] of [
      ['story', /9:16/],
      ['post', /4:5/],
    ]) {
      await x.radio(chip);
      const cut = await x.page.evaluate(() => {
        const card = document.querySelector('[data-testid=share-card]');
        const end = card.getBoundingClientRect().bottom + 1;
        return [...card.querySelectorAll('div[dir]')].filter((e) => e.getBoundingClientRect().bottom > end).map((e) => e.innerText);
      });
      // (The large-text run blows up every text here; on the phone the card's texts have a fixed size.)
      if (cut.length && !big) console.log('  CUT OFF share card', name, JSON.stringify(cut));
      await x.S('share_' + name);
    }
    for (const u of [
      '/',
      '/check',
      '/diagnose',
      '/learn',
      '/settings',
      '/listing',
      '/paywall?placement=premium_feature',
      '/onboarding',
      '/add/vin',
      '/add/model',
      '/add/ymm',
      '/nope',
      '/car/nope',
      '/learn/nope',
      '/parts/nope',
      '/diagnose/code/P9999',
      '/diagnose/symptom/nope',
    ])
      await see(u, u.slice(1).replace(/\W/g, '_') || 'home');
  }
  if (part === '2')
    for (const s of sym) {
      await x.go('/diagnose/symptom/' + s, 200);
      for (let n = 0; n < 6; n++) {
        await x.S(s.slice(0, 8) + n);
        const r = x.page.getByRole('radio').locator('visible=true');
        const b = x.page.locator('[role=button]').locator('visible=true');
        const k = await r.count();
        if (k) {
          await r.nth((n + s.length) % k).click();
          await x.W(150);
          continue;
        }
        const nm = await b.evaluateAll((l) => l.map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim()));
        const o = nm
          .map((t, i) => [t, i])
          .filter(([t]) => t && !/^(Back|Înapoi|Start again|Ia-o|De la|Începe|Another|Look up|Caută|Alt|Go back)/i.test(t));
        if (!o.length) break;
        const before = x.page.url() + (await x.page.evaluate(() => document.body.innerText.length));
        await b
          .nth(o[(n + s.length) % o.length][1])
          .click()
          .catch(() => {});
        await x.W(150);
        if (before === x.page.url() + (await x.page.evaluate(() => document.body.innerText.length))) break;
        if (!/symptom/.test(x.page.url())) break;
      }
      await a11y(s);
    }
  if (part === '3') {
    for (const g of learn) await see('/learn/' + g, 'l_' + g);
    // With a car: without one a part only says "Not for this car".
    const car = await K.add('golf 2015', /^Volkswagen Golf/, /1\.4|1\.6 TDI|1\.8/, 2015, 7995, 71000);
    await see('/parts?carId=' + car, 'parts');
    for (const p of parts) await see(`/parts/${p}?carId=${car}`, 'p_' + p);
  }
  for (const v of names.values()) console.log('  A11Y', v);
  await x.end();
})().catch((e) => {
  console.log('STOP', e.message.slice(0, 300));
  process.exit(1);
});
