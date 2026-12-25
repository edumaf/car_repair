// Random taps for about 50 s, as one role: node tapper.js <buyer|seller|dealer|owner> <lang> <w> <h> <scheme> <seed>
const H = require('./bench');
const [role, lang, w, h, scheme, seed] = process.argv.slice(2);
let s = +seed;
const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
(async () => {
  const x = await H.start(`tap_${role}${seed}`, { lang, w: +w, h: +h, scheme, scale: 1 });
  const { page, T, go, press, radio, fill, W, scan, errs } = x;
  const log = [];
  const seen = new Map();
  try {
    await go('/');
    await press(T('Get started', 'Începe'), 900);
    if (role === 'seller') await x.tab(T(/^Selling/, /^Vând/));
    if (role === 'owner') await go('/diagnose', 400);
    const cars = [
      ['golf 7', /^Volkswagen Golf/, /1\.6 TDI/, '2015'],
      ['bmw e46', /^BMW 3 Series/, /./, '2002'],
      ['fiesta 2014', /^Ford Fiesta/, /1\.0 EcoBoost/, '2014'],
      ['model 3', /^Tesla Model 3/, /./, '2021'],
    ];
    for (const [q, row, eng, y] of [cars[+seed % 4], cars[(+seed + 1) % 4]]) {
      await go('/add/model', 200);
      await fill(0, q);
      await W(350);
      await press(row, 400);
      const list = page.getByRole('button', { name: eng }).locator('visible=true');
      if (await list.count()) {
        await list.first().click();
        await W(300);
      }
      const yr = page.getByText(y, { exact: true }).locator('visible=true').first();
      if (await yr.count()) {
        await yr.click();
        await W(350);
      }
      await press(T(/^Save/, /^Salvează/), 900).catch(() => {});
    }
  } catch (e) {
    console.log('setup', e.message.slice(0, 200), page.url());
    await x.S('setup');
  }
  const end = Date.now() + 42000;
  let taps = 0;
  const before = () => errs.length;
  while (Date.now() < end) {
    const els = page.locator('[role=button],[role=radio],[role=tab],[role=switch],[role=checkbox],input,textarea').locator('visible=true');
    const n = await els.count().catch(() => 0);
    if (!n) {
      await go('/', 300);
      continue;
    }
    const el = els.nth(Math.floor(rnd() * n));
    const e0 = before();
    let name = '';
    try {
      name = (await el.getAttribute('aria-label', { timeout: 300 })) || (await el.innerText({ timeout: 300 }).catch(() => '')) || '';
      if (/Delete all|Șterge toate|Remove from garage|Scoate din garaj|Elimină din garaj/i.test(name)) continue;
      const tag = await el.evaluate((n) => n.tagName, null, { timeout: 300 });
      if (/INPUT|TEXTAREA/.test(tag)) {
        const v = ['8500', '0', '', '178000', 'golf 6', 'P0301', 'fara acte, avans', '999999999', '-5', '2015', '12.5'][
          Math.floor(rnd() * 11)
        ];
        await el.fill(v, { timeout: 400 });
        if (rnd() < 0.5) await page.keyboard.press('Tab');
        name = `type ${v}`;
      } else await el.click({ timeout: 500 });
    } catch {
      continue;
    }
    taps++;
    log.push(
      `${page
        .url()
        .replace(/^.*?\d\//, '/')
        .slice(0, 50)} ${name.replace(/\s+/g, ' ').slice(0, 40)}`,
    );
    await W(110);
    const path = page
      .url()
      .replace(/^.*?\d\//, '/')
      .replace(/car\/[^/?]+/, 'car/X')
      .split('?')[0];
    seen.set(path, (seen.get(path) || 0) + 1);
    if (before() > e0) {
      console.log('AFTER', log.slice(-4).join(' >> '));
      if (errs.length > 5) break;
    }
    const text = await page
      .evaluate(() => document.body.innerText.length + '|' + /Unmatched|Page not found|went wrong/i.test(document.body.innerText))
      .catch(() => '99|false');
    if (/true$/.test(text) || +text.split('|')[0] < 30) {
      await W(700);
      const t2 = await page.evaluate(() => document.body.innerText).catch(() => '');
      if (t2.length < 30 || /Unmatched|Page not found|went wrong/i.test(t2)) {
        console.log('BAD SCREEN', log.slice(-4).join(' >> '));
        await x.S('bad');
        await go('/', 300);
      }
    }
    if (taps % 3 === 0) await scan('m');
    if (rnd() < 0.04) {
      const r = ['/', '/check', '/diagnose', '/learn', '/settings', '/look', '/compare', '/parts'][Math.floor(rnd() * 8)];
      await go(r, 250);
      log.push('GO ' + r);
    } else if (rnd() < 0.08) {
      await page.goBack({ timeout: 1000 }).catch(() => {});
      await W(200);
      log.push('BACK');
    }
  }
  await x.S('last');
  console.log(role, lang, taps, 'taps', [...seen].map(([k, v]) => k + ':' + v).join(' '));
  await x.end();
})();
