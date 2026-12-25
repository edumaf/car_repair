module.exports = ({ ph, RO, EN, US }) => {
  const cid = (x) => x.page.url().match(/car\/([^/?]+)/)[1];
  const body = (x) => x.page.evaluate(() => document.body.innerText);
  const sh = async (x, re, why) => {
    if (!re.test(await body(x))) console.log('   MISSING', why, re);
  };
  const LONG = 'Vânzătorul spune că a fost doar zgâriată. '.repeat(120);
  const EMO = '🚗🔥 مرحبا بالعالم 中文 mașină «frumoasă» <b>x</b> & "ok" \\n';
  const golf = ['golf 2015', /^Volkswagen Golf/, /1\.6 TDI|1\.4/, 2015];
  const P = {
    // garage of a collector: 14 cars, search, scroll, open the last
    q1: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const Q = [
          ['dacia logan', /^Dacia Logan/, /./, 2015],
          ['golf 6', /^Volkswagen Golf/, /./, 2010],
          ['bmw e46', /^BMW 3 Series/, /./, 2002],
          ['fiesta', /^Ford Fiesta/, /./, 2014],
          ['clio', /^Renault Clio/, /./, 2015],
          ['octavia', /^Skoda Octavia/, /./, 2014],
          ['corsa', /^Opel Corsa/, /./, 2012],
          ['audi a4 b8', /^Audi A4/, /./, 2011],
          ['yaris', /^Toyota Yaris/, /./, 2013],
          ['punto', /^Fiat Punto/, /./, 2008],
        ];
        let i = 0;
        for (const [q, r, e, y] of Q) {
          await K.add(q, r, e, y, 2500 + i * 900, 90000 + i * 13000);
          i++;
        }
        await x.go('/');
        await x.long('g', 6);
        await x.fill(0, 'bmw');
        await x.W(300);
        await x.S('find');
        await sh(x, /BMW 3 Series/, 'found');
        await x.fill(0, 'zzz');
        await x.W(300);
        await x.S('none');
      },
    ],
    q2: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const c = await K.add(...golf, 7950, 165000);
        await x.go(`/car/${c}/inspect`);
        await x.press('Adaugă o notiță', 300);
        await x.fill(-1, LONG);
        await x.radio(/^Problemă/);
        await x.S('long');
        await x.press('Punctul următor', 300);
        await x.press('Adaugă o notiță', 300);
        await x.fill(-1, EMO);
        await x.radio(/^Problemă/);
        await x.S('emoji');
        await x.go(`/car/${c}/inspect`);
        await x.S('again');
        await K.check(24);
        await x.go(`/car/${c}/verdict`);
        await x.long('v', 8);
      },
    ],
    q3: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const c = await K.add(...golf, 7950, 95000);
        await x.go(`/car/${c}/inspect`);
        await K.check(8, [2]);
        await x.page.reload();
        await x.W(900);
        await x.S('reload');
        await sh(x, /8 ?\/ ?5\d|9 of|8\//, 'progress kept');
        await x.go('/settings');
        await x.radio('Română', 900);
        await x.go(`/car/${c}/inspect`);
        await x.S('ro');
        await x.go(`/car/${c}`);
        await x.S('car_ro');
        await sh(x, /8 ?\/ ?5\d/, 'same progress');
        await x.go('/settings');
        await x.radio('Statele Unite', 500);
        await x.go(`/car/${c}`);
        await x.S('us');
        await x.go(`/car/${c}/verdict`);
        await x.S('us_v');
      },
    ],
    q4: [
      ph(US),
      async (x, K) => {
        await K.start();
        const c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.8|2\.0/, 2015, 0, 0);
        await x.S('zero');
        await x.go(`/car/${c}/money`);
        await x.S('m');
        await x.fill(0, '0');
        await x.fill(1, '0');
        await x.S('m0');
        await x.go(`/car/${c}/price`);
        await x.S('p');
        await x.go('/');
        await x.S('g');
      },
    ],
    q5: [
      ph(RO, { date: '2030-06-15T10:00:00' }),
      async (x, K) => {
        await K.start();
        await x.go('/add/model');
        await x.fill(0, 'golf 8');
        await x.W(400);
        await x.S('s');
        const c = await K.add('golf 8', /^Volkswagen Golf/, /./, 2030, 19500, 45000).catch(async (e) => {
          await x.S('year');
          console.log('  ', e.message.slice(0, 90));
          return null;
        });
        if (c) {
          await x.S('car');
          await x.go(`/car/${c}/money`);
          await x.S('m');
        }
      },
    ],
    q6: [
      ph(RO, { date: '2026-12-31T23:59:30' }),
      async (x, K) => {
        await K.start();
        const c = await K.mine('logan 2015', /^Dacia Logan/, /1\.5|1\.2|0\.9/, 2015, 6500, 120000);
        await x.S('mine');
        await x.go('/');
        await x.S('g');
        await x.W(1500);
      },
    ],
    q7: [
      ph(EN, { w: 320, h: 568 }),
      async (x, K) => {
        await K.start();
        const c = await K.add(...golf, 7950, 95000);
        await x.go(`/car/${c}/money`);
        await x.long('m', 4);
        await x.press(/^I bought it/, 500);
        await x.S('buy');
        const n = await x.boxes().count();
        for (let i = 0; i < n; i++) {
          const l = await x.boxes().nth(i).getAttribute('aria-label');
          if (/paid|price/i.test(l || '')) await x.fill(i, '7200');
        }
        await x.S('buy2');
        const b = x.btn(/^Save/);
        if (await b.count()) await x.press(/^Save/, 700);
        await x.long('after', 4);
        await x.go('/');
        await x.S('g');
      },
    ],
    q8: [
      ph(US),
      async (x, K) => {
        await K.start();
        await x.go('/add/vin');
        for (const v of [
          '1n4al3ap4dc900001',
          '1N4 AL3AP4 DC900001',
          '1N4AL3AP4DC90000I',
          '1N4AL3AP4DC900002',
          'WVWZZZ1KZAW000001',
          'AAAAAAAAAAAAAAAAA',
          '12345678901234567890',
        ]) {
          await x.fill(0, v);
          await x.W(150);
          await x.S('vin');
        }
        await x.fill(0, '1N4AL3AP4DC900001');
        await x.press('Look it up', 1800);
        await x.S('ok');
        await x.press('Save and see the report', 2500);
        await K.shut();
        await x.go('/add/vin');
        await x.fill(0, '1N4AL3AP4DC900001');
        await x.press('Look it up', 1800);
        await x.S('twice');
        await sh(x, /already in your garage/, 'twice');
      },
    ],
    q9: [
      ph(RO),
      async (x, K) => {
        await K.start();
        await x.go('/settings');
        const a = await K.add(...golf, 7950, 165000);
        const b = await K.add('tesla model s', /^Tesla Model S/, null, 2015, null, null).catch((e) => null);
        const c = await K.add('lada niva', /^Lada/, /./, 2005, 1500, 210000).catch((e) => null);
        await x.go('/compare?ids=' + [a, b, c].filter(Boolean).join(','));
        await x.long('cmp', 3);
      },
    ],
    q10: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const c = await K.add('leaf', /^Nissan Leaf/, null, 2018, 11500, 88000);
        await x.S('ev');
        await x.go(`/car/${c}/inspect`);
        await x.S('i');
        await K.check(43);
        await x.go(`/car/${c}/verdict`);
        await x.long('v', 4);
        await x.go(`/parts?carId=${c}`);
        await x.long('p', 3);
      },
    ],
    q11: [
      ph(EN, { scheme: 'dark' }),
      async (x, K) => {
        await K.start();
        const c = await K.add(...golf, 7950, 95000);
        await x.go(`/car/${c}/inspect`);
        await K.check(30, [0, 3, 8, 12]);
        await x.go(`/car/${c}/verdict`);
        await x.long('bad', 6);
        await x.press(/^Passed|^I passed/, 400).catch(() => console.log('  no pass'));
        await x.S('passed');
        await x.go('/');
        await x.S('g');
      },
    ],
    q12: [
      ph(US, { slow: 6 }),
      async (x, K) => {
        await K.start();
        await x.go('/add/model');
        await x.page.keyboard.type;
        const b = x.boxes().first();
        await b.click();
        const t = Date.now();
        await b.pressSequentially('mercedes c class w205 c220d', { delay: 40 });
        await x.W(100);
        console.log('   typing', Date.now() - t, 'ms');
        await x.S('slow');
        await sh(x, /C-Class/, 'slow phone finds');
      },
    ],
    q13: [
      ph(RO),
      async (x, K) => {
        await K.start();
        await x.go('/listing');
        await x.fill(0, ('Vând Golf 7 1.6 TDI 2015, 165.000 km, 7950 euro, acte la zi, unic proprietar. ' + EMO).repeat(60));
        await x.press(/^Verifică anunțul/, 900);
        await x.long('ad', 3);
        await x.press(/^Adaugă mașina/, 700).catch(() => {});
        await x.S('add');
      },
    ],
    q14: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const c = await K.add(...golf, 7950, 95000);
        await x.go(`/car/${c}/price`);
        await K.shut();
        await x.go('/paywall?placement=second_inspection&freeCar=2015%20Volkswagen%20Golf%20Variant%20Alltrack');
        await x.S('pw');
        await x.go('/paywall?placement=photo_limit');
        await x.S('pw2');
      },
    ],
    q15: [
      ph('de'),
      async (x, K) => {
        await K.start();
        await x.go('/settings');
        await x.S('de');
        const c = await K.add('passat b8', /^Volkswagen Passat/, /2\.0 TDI/, 2016, 11900, 150000);
        await x.S('car');
        await x.go('/learn');
        await x.S('learn');
        await x.go(`/car/${c}/sell`);
        await x.long('sell', 4);
      },
    ],
    q16: [
      ph(EN, { loc: 'en-IN' }),
      async (x, K) => {
        await K.start();
        const c = await K.add('maruti swift', /^Maruti|^Suzuki Swift/, null, 2018, 450000, 62000);
        await x.S('in');
        await x.go(`/car/${c}/money`);
        await x.S('m');
        await x.go('/diagnose');
        await x.S('d');
      },
    ],
    q17: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const c = await K.mine('logan 2015', /^Dacia Logan/, /1\.5|1\.2|0\.9/, 2015, 6500, 120000);
        await x.go(`/car/${c}/sell`);
        await x.long('s', 9);
        const ad = x.btn(/Copiază anunțul|anunț/i);
        if (await ad.count()) {
          await ad.scrollIntoViewIfNeeded().catch(() => {});
          await x.S('ad');
        }
      },
    ],
    q18: [
      ph(US),
      async (x, K) => {
        await K.start();
        await x.go('/add/ymm');
        await x.S('y');
        await x.press('2015', 600);
        await x.S('mk');
        await x.fill(0, 'ford');
        await x.W(200);
        await x.press(/^FORD|^Ford/, 900);
        await x.S('md');
        await x.press(/F-?150/, 600).catch(() => console.log('  no f150'));
        await x.S('pt');
      },
    ],
    q19: [
      ph(EN),
      async (x, K) => {
        await K.start();
        await x.go('/look?make=Toyota&model=Prius&year=2017&powertrain=hybrid');
        await x.W(1800);
        await x.long('look', 4);
      },
    ],
    q20: [
      ph(RO, { w: 430, h: 932, scheme: 'dark' }),
      async (x, K) => {
        await K.start();
        await x.go('/diagnose');
        for (const [q, n] of [
          ['p0420 si p0171', 'two'],
          ['cand bag in marsarier se aude un zgomot', 'rev'],
          ['iese abur de sub capota', 'steam'],
          ['mi s-a aprins cheita', 'key'],
          ['P1351', 'man'],
          ['nu imi porneste masina dimineata cand e frig', 'cold'],
          ['nimic', 'none'],
        ])
          await K.words(q, n);
      },
    ],
    // the free plan: one car a month, and the first one stays free
    q21: [
      ph(US),
      async (x, K) => {
        await K.start();
        const at = () => x.page.url().replace(/.*\/(inspect|paywall).*/, '$1');
        const a = await K.add('golf 2015', /^Volkswagen Golf/, /1\.8/, 2015, 7950, 95000);
        const b = await K.add('corolla 2016', /^Toyota Corolla/, /./, 2016, 9900, 80000);
        for (const [c, want] of [
          [a, 'inspect'],
          [b, 'paywall'],
          [a, 'inspect'],
        ]) {
          await x.go('/car/' + c);
          await x.press(/^Full check/, 900);
          if (at() !== want) console.log('   MISSING free plan', want, 'got', x.page.url());
          if (want === 'paywall') await x.S('second');
          // Opening the checklist isn't a check: the first answer is what uses the month's free one.
          if (want === 'inspect') await x.radio(/^Looks OK/);
        }
      },
    ],
  };
  return P;
};
