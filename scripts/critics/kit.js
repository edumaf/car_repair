const kit = (x) => {
  const { page, go, press, radio, fill, W, S, T, boxes, btn, tab } = x;
  const K = {};
  K.start = async () => {
    await go('/');
    await S('start');
    await press(T('Get started', 'Începe'), 800);
    await S('home');
  };
  K.shut = async (shot) => {
    if (/paywall/.test(page.url())) {
      if (shot) await S('paywall');
      await press(T('Close', 'Închide'), 700);
    }
  };
  K.pick = async (re, y, t = 450) => {
    const l = page.getByRole('button', { name: re }).locator('visible=true');
    const names = await l.evaluateAll((a) => a.map((e) => (e.getAttribute('aria-label') || '') + ' ' + e.innerText));
    const ok = names.findIndex((n) => {
      const m = n.match(/((?:19|20)\d\d)\s*[–-]\s*((?:19|20)\d\d|\D)/);
      return !m || (y >= +m[1] && (isNaN(+m[2]) || !+m[2] || y <= +m[2]));
    });
    if (ok < 0) console.log('  no year match', String(re), y, names.slice(0, 5).join(' | ').slice(0, 300));
    await l.nth(Math.max(0, ok)).click();
    await W(t);
  };
  K.mine = async (...a) => {
    await go('/', 300);
    await tab(T(/^Selling/, /^Vând/));
    await btn(T(/^Add (my|another) car/, /^Adaugă/)).click();
    await W(600);
    await btn(T(/^Pick make/, /^Alege marca/)).click();
    await W(500);
    return K.add(...a, 'stay');
  };
  K.add = async (q, row, eng, y, price, km, shot, stay) => {
    if (shot === 'stay') {
      shot = false;
      stay = true;
    }
    if (!stay) await go('/add/model', 250);
    await fill(0, q);
    await W(400);
    if (shot) await S('search');
    await K.pick(row, y);
    if (shot) await S('engine');
    if (eng) await K.pick(eng, y, 400);
    else if (/Which engine|Ce motor/.test(await page.evaluate(() => document.body.innerText))) {
      const r = page.getByRole('button', { name: /^(Not sure|Nu știu)/ }).locator('visible=true');
      if (await r.count()) {
        await r.last().click();
        await W(400);
      }
    }
    if (shot) await S('year');
    await page.getByText(String(y), { exact: true }).locator('visible=true').first().click();
    await W(400);
    await fill(0, String(price));
    if (km) await fill(1, String(km));
    if (/Pick the fuel first|Alege întâi combustibilul/.test(await page.evaluate(() => document.body.innerText))) {
      await page
        .getByRole('radio', { name: /^(Diesel|Petrol|Gas|Benzină)/ })
        .or(page.getByRole('button', { name: /^(Diesel|Petrol|Gas|Benzină)/ }))
        .locator('visible=true')
        .last()
        .click();
      await W(200);
    }
    if (shot) await S('details');
    await press(T(/^Save/, /^Salvează/), 2200);
    await K.shut(shot);
    return page.url().match(/car\/([^/?]+)/)[1];
  };
  K.check = async (n, bad = [], ns = [], shots = []) => {
    for (let i = 0; i < n; i++) {
      if (shots.includes(i)) await S('q' + i);
      await radio(
        bad.includes(i) ? T(/^Problem/, /^Problemă/) : ns.includes(i) ? T(/^Not sure/, /^Nu știu/) : T(/^Looks OK/, /^(Pare|Arată|E) /),
        40,
      );
      if (shots.includes(i + 0.5)) await S('a' + i);
      if (i < n - 1) await press(T('Next item', 'Punctul următor'), 50);
    }
  };
  K.symptom = async (id, pick) => {
    await go('/diagnose/symptom/' + id, 500);
    for (let n = 0; n < 8; n++) {
      await S('sym' + n);
      const r = page.getByRole('radio').locator('visible=true');
      const b = page.locator('[role=button]').locator('visible=true');
      const c = await r.count();
      if (c) {
        await r.nth(Math.min(pick[n] ?? 0, c - 1)).click();
      } else {
        const names = await b.evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') || e.innerText));
        const opts = names
          .map((t, i) => [t, i])
          .filter(([t]) => t && !/back|înapoi|parts|piese|start over|din nou|copy|copiaz|^Search|^Caut/i.test(t));
        if (!opts.length || /causes|cauze/i.test(await page.evaluate(() => document.body.innerText))) break;
        await b.nth(opts[Math.min(pick[n] ?? 0, opts.length - 1)][1]).click();
      }
      await W(500);
      if (/Likely causes|Cauze probabile/i.test(await page.evaluate(() => document.body.innerText))) {
        await x.long('outcome', 5);
        break;
      }
    }
  };
  K.words = async (q, n) => {
    await fill(0, q);
    await W(450);
    await S('w_' + n);
  };
  return K;
};

module.exports = { kit };
