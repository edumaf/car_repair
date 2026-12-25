module.exports = ({ ph, buy, typed, RO, EN, US, DE }) => {
  const bought = async (x, c, paid, T) => {
    await x.go(`/car/${c}/money`, 500);
    await x.press(T('I bought it', 'Am cumpărat-o'), 400);
    await x.fill(-1, String(paid));
    await x.press(T('Save', 'Salvează'), 700);
  };
  const cost = async (x, v, w, T) => {
    await x.press(T('Add a cost', 'Adaugă o cheltuială'), 300);
    await x.fill(-3, v);
    await x.fill(-2, w);
    await x.press(T('Add', 'Adaugă'), 350);
  };
  const sold = async (x, v, T) => {
    await x.press(T('I sold it', 'Am vândut-o'), 400);
    await x.fill(-1, String(v));
    await x.press(T('Save', 'Salvează'), 900);
  };
  const code = async (x, list) => {
    await x.go('/diagnose', 500);
    for (const [q, n] of list) {
      await x.fill(0, q);
      await x.W(500);
      await x.S('q_' + n);
    }
  };
  const open = async (x, c, n) => {
    await x.go('/diagnose/code/' + c, 600);
    await x.long(n || c, 4);
  };
  const fault = (o, words, sym, pick, codes = []) => [
    o,
    async (x, K) => {
      await K.start();
      await x.go('/diagnose', 400);
      if (words) {
        await x.fill(0, words);
        await x.W(500);
        await x.S('words');
      }
      if (sym) await K.symptom(sym, pick);
      for (const c of codes) await open(x, c);
    },
  ];
  const P = {
    // Dealers
    p61: [
      ph(RO, { w: 393, h: 852 }),
      async (x, K) => {
        await K.start();
        for (const [a, p, s] of [
          [['golf 7', /^Volkswagen Golf/, /1\.6 TDI/, 2015, 8900, 170000], 8000, 9900],
          [['a4 b8', /^Audi A4/, /2\.0 TDI/, 2012, 8500, 230000], 7600, null],
          [['logan', /^Dacia Logan/, null, 2015, 4500, 120000], 4000, null],
        ]) {
          const c = await K.add(...a);
          await bought(x, c, p, x.T);
          await cost(x, '250', 'Revizie', x.T);
          if (s) await sold(x, s, x.T);
        }
        await x.go('/', 500);
        await x.tab(/^Vând/);
        await x.long('stock', 4);
      },
    ], // three cars this month
    p62: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const c = await K.add('bmw e90', /^BMW 3 Series/, /2\.0d|320d|diesel/i, 2008, 5500, 260000);
        await bought(x, c, 5000, x.T);
        for (const [v, w] of [
          ['120', 'ITP'],
          ['85,50', 'Filtre'],
          ['1.200', 'Lanț'],
          ['45', 'Spălat'],
          ['300', 'Vopsit bară'],
          ['60', 'Taxe'],
          ['20', 'Anunț'],
          ['400', 'Anvelope'],
        ])
          await cost(x, v, w, x.T);
        await x.long('m', 4);
      },
    ], // writes down every cost
    p63: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const c = await K.add('insignia 2014', /Insignia/, null, 2014, 4500, 99000);
        await bought(x, c, 4200, x.T);
        await sold(x, 4000, x.T);
        await x.long('m', 3);
        await x.go('/', 400);
        await x.tab(/^Selling/);
        await x.S('stock');
      },
    ], // sells cheaper than bought
    p64: [
      ph(DE, { loc: 'de-DE' }),
      async (x, K) => {
        await K.start();
        const c = await K.add('golf 2016', /^Volkswagen Golf/, /1\.6 TDI/, 2016, '11.950,00', '134.500');
        await x.S('r');
        await x.go(`/car/${c}/money`, 400);
        await x.fill(0, '12.900,50');
        await x.fill(1, '1 000');
        await x.page.keyboard.press('Tab');
        await x.long('m', 2);
      },
    ], // German, types 11.950,00
    p65: [
      ph(EN, { loc: 'id-ID' }),
      async (x, K) => {
        await K.start();
        const c = await K.add('avanza 2018', /Avanza/, null, 2018, '155000000', 82000);
        await x.S('r');
        await bought(x, c, 150000000, x.T);
        await sold(x, 171000000, x.T);
        await x.long('m', 3);
        await x.go('/', 400);
        await x.tab(/^Selling/);
        await x.S('stock');
      },
    ], // Jakarta, prices in millions
    p66: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const c = await K.add('focus 2016', /^Ford Focus/, null, 2016, 7000, 61000);
        await x.go(`/car/${c}/money`, 500);
        await x.press('I bought it', 400);
        await x.S('form');
        const b = x.page.getByRole('button', { name: /today|bought on|day/i }).locator('visible=true');
        if (await b.count()) {
          await b.first().click();
          await x.W(400);
          await x.S('cal');
        }
      },
    ], // picks the day
    p67: [
      ph(US, { w: 430, h: 932 }),
      async (x, K) => {
        await K.start();
        const c = await K.add('silverado 2016', /Silverado/, null, 2016, 21900, 104000);
        await bought(x, c, 19000, x.T);
        await cost(x, '640', 'Tires', x.T);
        await sold(x, 23500, x.T);
        await x.long('m', 3);
      },
    ], // US lot
    p68: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const c = await K.add('corsa 2013', /^Opel Corsa/, null, 2013, 3900, 140000);
        await bought(x, c, 3500, x.T);
        await sold(x, 4300, x.T);
        await x.S('sold');
        await x.press(/n-am vândut|Nu e vândută|Încă n/i, 700).catch(async () => {
          const n = await x.page
            .getByRole('button')
            .locator('visible=true')
            .evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') || e.innerText));
          console.log('  buttons', n.join(' | ').slice(0, 400));
        });
        await x.S('undo');
      },
    ], // buyer brings it back
    p69: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const c = await K.mine('octavia 2011', /Octavia/, /1\.6 TDI/, 2011, 6200, 220000);
        await x.go(`/car/${c}`, 500);
        await x.press(/^Bani/, 700);
        await x.S('money');
        await x.go(`/car/${c}/sell`, 600);
        await x.press(/^Am vândut-o/, 900);
        await x.S('sold');
        await x.go('/', 500);
        await x.S('g');
      },
    ], // sells without buying first
    p70: [
      ph(EN, { scheme: 'dark' }),
      async (x, K) => {
        await K.start();
        const ids = [];
        for (const a of [
          ['golf 2015', /^Volkswagen Golf/, /1\.6 TDI/, 2015, 7995, 71000],
          ['a3 2015', /^Audi A3/, /1\.6 TDI/, 2015, 9495, 68000],
          ['leon 2015', /Leon/, /1\.6 TDI/, 2015, 7495, 75000],
        ])
          ids.push(await K.add(...a));
        await x.go(`/compare?ids=${ids.join(',')}`, 700);
        await x.long('cmp', 3);
      },
    ], // compares before he buys
    // Owners with a fault
    p71: fault(ph(RO), 'P0420', null, null, ['P0420']), // catalytic converter
    p72: [
      ph(EN),
      async (x, K) => {
        await K.start();
        await code(x, [
          ['P0300 P0301 P0171', 'many'],
          ['p0301.', 'dot'],
          ['0420', 'nop'],
          ['P 0 4 2 0', 'spaces'],
          ['po420', 'letter_o'],
          ['P0420-00', 'dash'],
          ['misfire', 'word'],
        ]);
      },
    ], // reads three codes from his scanner
    p73: [
      ph(RO),
      async (x, K) => {
        await K.start();
        await code(x, [
          ['P1351', 'maker'],
          ['P2463', 'dpf'],
          ['U0100', 'u'],
          ['C1234', 'c'],
          ['B0001', 'b'],
          ['P0AA6', 'hv'],
        ]);
        await open(x, 'P1351');
        await open(x, 'P0AA6');
      },
    ], // odd codes
    p74: [
      ph(DE, { loc: 'de-DE' }),
      async (x, K) => {
        await K.start();
        await code(x, [
          ['bremsen quietschen', 'brems'],
          ['motorkontrollleuchte', 'mkl'],
          ['ruckelt', 'ruck'],
        ]);
      },
    ], // German words
    p75: fault(ph(EN), 'abs light', 'abs_light', [0, 0, 0]),
    p76: fault(ph(RO, { scheme: 'dark' }), 'tremura la ralanti', 'shakes_idle', [1, 0, 1]),
    p77: fault(ph(RO), 'fum alb', 'smoke', [1, 0, 0]),
    p78: fault(ph(EN, { loc: 'es-ES' }), 'air con warm', 'ac_not_cold', [0, 1, 0]),
    p79: fault(ph(RO), 'patineaza ambreiajul', 'clutch', [0, 0]),
    p80: fault(ph(EN), 'battery dies overnight', 'wont_start', [0, 0, 0]),
    p81: fault(ph(RO), 'pierde antigel', 'leak', [1, 1, 0]),
    p82: fault(ph(EN), 'steering wheel shakes at 70 mph', 'shake_driving', [0, 0, 0]),
    p83: fault(ph(RO, { w: 360, h: 640 }), 'scartaie franele', 'noise_brakes', [0, 0]),
    p84: fault(ph(EN, { loc: 'nb-NO' }), 'ev range drops in winter', 'ev_charging', [1, 0, 0]),
    p85: fault(ph(RO), 'filtru de particule plin', 'loss_of_power', [0, 1, 0], ['P2463']),
    // Odd use
    p86: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.6 TDI/, 2015, 7995, 71000);
        for (const u of [
          '/',
          '/check',
          '/diagnose',
          '/learn',
          '/settings',
          `/car/${c}`,
          `/car/${c}/inspect`,
          `/car/${c}/verdict`,
          `/car/${c}/sell`,
          `/car/${c}/money`,
          `/car/${c}/price`,
          `/car/${c}/share`,
          `/compare?ids=${c}`,
          '/look',
          '/parts',
          '/parts/brakes',
          '/listing',
          '/add/confirm',
          '/car/none',
          '/car/none/verdict',
          '/learn/none',
          '/diagnose/code/XYZ',
          '/diagnose/symptom/none',
          '/parts/none',
          '/compare',
          '/compare?ids=a,b,c,d,e',
        ]) {
          await x.go(u, 450);
          if (/none|XYZ|confirm|a,b|compare$|look$/.test(u)) await x.S('r' + u.replace(/\W+/g, '_'));
        }
      },
    ], // refreshes every page, also wrong addresses
    p87: [
      ph(RO),
      async (x, K) => {
        await K.start();
        const c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.6 TDI/, 2015, 7995, 171000);
        await x.press(/^Rapidă/, 700);
        await K.check(3, [1]);
        await x.press(/verdict/i, 700);
        for (let i = 0; i < 6; i++) {
          await x.page.goBack().catch(() => {});
          await x.W(350);
        }
        await x.S('after_back');
        for (let i = 0; i < 3; i++) {
          await x.page.goForward().catch(() => {});
          await x.W(300);
        }
        await x.S('after_fwd');
      },
    ], // presses back all the time
    p88: [
      ph(EN),
      async (x, K) => {
        await K.start();
        await x.go('/add/model', 300);
        await x.fill(0, 'golf 2015');
        await x.W(500);
        await K.pick(/^Volkswagen Golf/, 2015);
        await K.pick(/1\.6 TDI/, 2015);
        await x.page.getByText('2015', { exact: true }).locator('visible=true').first().click();
        await x.W(400);
        await x.fill(0, '7000');
        await x.btn(/^Save/).dblclick();
        await x.W(2300);
        await K.shut();
        await x.go('/', 500);
        await x.S('garage_one_car');
        await x.press(/^Continue|^Start|^Check/, 10).catch(() => {});
        await x.W(700);
        await x.S('dbl');
      },
    ], // taps everything twice
    p89: [
      ph(RO),
      async (x, K) => {
        await K.start();
        x.page.on('dialog', (d) => d.accept());
        const c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.6 TDI/, 2015, 7995, 171000);
        await x.go(`/car/${c}/inspect?mode=quick`, 400);
        await K.check(4, [1]);
        await x.go(`/car/${c}`, 500);
        await x.press(/^Elimină din garaj/, 700);
        await x.S('ask');
        const yes = x.page.getByRole('button', { name: /^(Elimină|Șterge)/ }).locator('visible=true');
        if (await yes.count())
          await yes
            .last()
            .click()
            .catch(() => {});
        await x.W(800);
        await x.S('gone');
        await x.go(`/car/${c}/inspect`, 600);
        await x.S('old_link');
      },
    ], // deletes the car half way
    p90: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.6 TDI/, 2015, 7995, 71000);
        await x.go(`/car/${c}/inspect?mode=quick`, 400);
        await K.check(5, [1]);
        await x.go('/settings', 400);
        await x.radio('Română', 500);
        await x.S('set_ro');
        await x.radio(/^România/, 500);
        await x.go(`/car/${c}`, 500);
        x.ro = true;
        await x.long('rep_ro', 3);
        await x.go(`/car/${c}/verdict`, 600);
        await x.S('v_ro');
        await x.go('/settings', 400);
        await x.radio(/^(Statele Unite|SUA)/, 500);
        await x.go(`/car/${c}`, 500);
        await x.S('rep_us');
      },
    ], // changes the language and country half way
    p91: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const q = [
          ['golf 2015', /^Volkswagen Golf/],
          ['corsa 2015', /Corsa/],
          ['focus 2015', /^Ford Focus/],
          ['yaris 2015', /^Toyota Yaris/],
          ['clio 2015', /^Renault Clio/],
          ['polo 2015', /^Volkswagen Polo/],
          ['i30 2015', /i30/],
          ['ceed 2015', /[Cc]ee/],
          ['auris 2015', /Auris/],
          ['fabia 2015', /Fabia/],
          ['ibiza 2015', /Ibiza/],
          ['208 2015', /208/],
        ];
        for (const [a, r] of q) await K.add(a, r, null, 2015, 5000 + a.length * 100, 80000);
        await x.go('/', 700);
        await x.S('g');
        await x.long('many', 4);
      },
    ], // twelve cars
    p92: [
      ph(EN),
      async (x, K) => {
        await K.start();
        const c = await K.add('golf 2015', /^Volkswagen Golf/, /1\.6 TDI/, 2015, '7995', '71000');
        await x.press(/^Listing|^Ad\b/, 600).catch(() => {});
        await x.go('/listing', 400);
        await x.fill(-1, 'word '.repeat(4000) + ' £3,000 no test drive 90,000 miles');
        const t = Date.now();
        await x.press('Check the ad', 300);
        console.log('  long ad ms', Date.now() - t);
        await x.S('ad');
        await x.go(`/car/${c}/inspect?mode=quick`, 400);
        await x.page
          .getByRole('button', { name: /^Add a note/ })
          .locator('visible=true')
          .first()
          .click();
        await x.W(400);
        await x.fill(-1, 'Seller said the timing belt was changed at 60,000 but could not find the invoice, '.repeat(12));
        await x.S('note');
        await K.check(10, [0]);
        await x.go(`/car/${c}/verdict`, 700);
        await x.long('v', 4);
      },
    ], // writes a novel
    p93: [
      ph(RO, { slow: 6 }),
      async (x, K) => {
        const t0 = Date.now();
        await K.start();
        await x.go('/add/model', 200);
        for (const q of ['g', 'go', 'gol', 'golf', 'golf 7']) {
          const t = Date.now();
          await x.page.getByRole('textbox').first().fill(q);
          await x.page.waitForTimeout(1);
          await x.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          console.log('  type', q, Date.now() - t, 'ms');
        }
        await x.S('s');
      },
    ], // cheap slow phone
    p94: [
      ph(EN),
      async (x, K) => {
        await K.start();
        await x.go('/add/model', 300);
        await typed(x, [
          ['volkwagen', 'volk'],
          ['mercedez c class', 'merc'],
          ['hundai', 'hun'],
          ['reno clio', 'reno'],
          ['pegeot 308', 'peg'],
          ['toyta', 'toy'],
          ['chevy', 'chevy'],
          ['landrover', 'lr'],
          ['alfa', 'alfa'],
          ['x5', 'x5'],
        ]);
      },
    ], // can't spell
  };
  return P;
};
