// People with their own goal, from start to finish: node walk.js <id>, or ./run.sh p1 p2 q3 (four at a time).
// p1-p60 are here, p61-p94 in people-2.js, q1-q21 in people-3.js.
const H = require('./bench');
const { kit } = require('./kit');
const who = process.argv[2];
const RO = 'ro',
  EN = 'en',
  US = 'us',
  DE = 'de';
const cid = (x) => x.page.url().match(/car\/([^/?]+)/)[1];
const typed = async (x, list) => {
  for (const [q, n] of list) {
    await x.fill(0, q);
    await x.W(500);
    await x.S(n);
  }
};
const ph = (lang, o = {}) => ({ lang, w: 390, h: 844, ...o });
// A buyer: finds the car, reads its report, does the quick check, reads the verdict.
const buy = (o, car, bad = [], ns = [], extra) => [
  o,
  async (x, K) => {
    await K.start();
    const c = await K.add(...car);
    await x.long('report', 7);
    await x.go(`/car/${c}/inspect?mode=quick`, 500);
    await K.check(10, bad, ns, [0]);
    await x.go(`/car/${c}/verdict`, 800);
    await x.long('verdict', 5);
    if (extra) await extra(x, K, c);
  },
];
// Somebody in another country: home, search, a car with price, settings.
const land = (loc, car, o = {}) => [
  ph(EN, { loc, ...o }),
  async (x, K) => {
    await K.start();
    const c = await K.add(...car, true);
    await x.long('report', 2);
    await x.go('/listing', 400);
    await x.S('ad');
    await x.go('/settings', 400);
    await x.S('set');
    await x.go(`/car/${c}/money`, 500).catch(() => {});
    await x.S('money');
  },
];
const sellr = (o, car, bad = [], ns = [], extra) => [
  o,
  async (x, K) => {
    await K.start();
    const c = await K.mine(...car);
    await x.S('mine');
    await x.go(`/car/${c}/inspect?mode=quick`, 500);
    await K.check(10, bad, ns);
    await x.go(`/car/${c}/sell`, 800);
    await x.long('sell', 7);
    if (extra) await extra(x, K, c);
  },
];
const P = {
  // Dates
  p1: buy(ph(RO, { date: '2027-01-08T10:00:00' }), ['logan 2026', /^Dacia Logan/, null, 2026, 13500, 9000, true], [1], []), // buys in January 2027
  p2: [
    ph(US, { date: '2027-02-20T10:00:00' }),
    async (x, K) => {
      await K.start();
      await x.go('/add/ymm', 500);
      await x.S('years');
      await x.go('/add/model', 400);
      await typed(x, [
        ['equinox', 'eq'],
        ['civic 2027', 'c27'],
      ]);
      const c = await K.add('equinox 2019', /^Chevrolet Equinox/, null, 2019, 15900, 64000);
      await x.long('report', 5);
    },
  ], // US, tax refund in February
  p3: [
    ph(RO, { date: '2026-12-29T10:00:00' }),
    async (x, K) => {
      await K.start();
      const c = await K.add('passat 2015', /^Volkswagen Passat/, /2\.0 TDI/, 2015, 9000, 190000);
      await x.go(`/car/${c}/money`, 700);
      await x.S('m0');
      await x.page.clock.setSystemTime(new Date('2027-01-15T10:00:00'));
      await x.go(`/car/${c}/money`, 700);
      await x.long('m1', 3);
    },
  ], // dealer, over New Year
  p4: [
    ph(EN, { date: '2028-02-29T10:00:00' }),
    async (x, K) => {
      await K.start();
      const c = await K.add('yaris 2024', /^Toyota Yaris/, null, 2024, 15000, 20000);
      await x.go(`/car/${c}/money`, 700);
      await x.long('m', 3);
    },
  ], // leap day
  p5: [
    ph(EN, { loc: 'en-NZ', date: '2026-12-31T23:58:00' }),
    async (x, K) => {
      await K.start();
      const c = await K.add('corolla 2015', /^Toyota Corolla/, null, 2015, 14000, 99000);
      await x.S('r');
      await x.go('/settings', 400);
      await x.S('set');
    },
  ], // New Year's Eve in Auckland
  // Buyers
  p6: buy(ph(RO, { w: 360, h: 740 }), ['astra g', /^Opel Astra/, /1\.6/, 2001, 1000, 245000, true], [0, 2, 4], [5]), // student with 1,000 euro
  p7: buy(ph(RO), ['duster 2015 gpl', /^Dacia Duster/, null, 2015, 7900, 140000, true], [3], []), // newlyweds, LPG
  p8: buy(ph(RO, { scheme: 'dark' }), ['hyundai i20', /i20/, null, 2013, 4900, 98000], [], [1]), // nurse after a night shift
  p9: buy(ph(EN), ['polo 2010', /^Volkswagen Polo/, /1\.2/, 2010, 3200, 81000], [6], []), // dad buys for an 18-year-old
  p10: [
    ph(EN, { big: 1.3 }),
    async (x, K) => {
      await K.start();
      await x.go('/add/model', 300);
      await typed(x, [
        ['automatic', 'auto'],
        ['wheelchair', 'wheel'],
        ['berlingo', 'berl'],
      ]);
      const c = await K.add('berlingo 2018', /^Citro.n Berlingo/, null, 2018, 9500, 52000);
      await x.long('report', 5);
    },
  ], // wheelchair user
  p11: buy(ph(RO, { w: 412, h: 915 }), ['superb 2019', /Superb/, /2\.0 TDI/, 2019, 17900, 210000], [2, 7], []), // 40,000 km a year
  p12: [
    ph(EN),
    async (x, K) => {
      await K.start();
      await x.go('/add/model', 300);
      await typed(x, [
        ['ulez', 'ulez'],
        ['euro 6', 'euro6'],
        ['hybrid', 'hyb'],
      ]);
      await x.go('/learn', 400);
      await x.long('learn', 3);
    },
  ], // London, ULEZ
  p13: buy(ph(EN, { scheme: 'dark' }), ['m3 e46', /M3/, null, 2003, 19000, 98000, true], [4], []), // tuner
  p14: buy(ph(US, { scheme: 'dark' }), ['subaru wrx 2016', /WRX/, null, 2016, 17500, 88000, true], [3], [6]), // WRX fan
  p15: buy(ph(US), ['rav4 hybrid 2019', /RAV4/, /[Hh]ybrid/, 2019, 24000, 61000, true], [], []), // RAV4 hybrid
  p16: buy(ph(RO, { scheme: 'dark' }), ['tesla model y 2022', /Model Y/, null, 2022, 32000, 45000, true], [1], []), // Model Y in Romania
  p17: buy(ph(EN), ['ducato 2012', /Ducato/, null, 2012, 8900, 110000, true], [2], [3]), // camper van
  p18: buy(ph(EN), ['ranger 2017', /^Ford Ranger/, /3\.2/, 2017, 16000, 79000, true], [5], []), // builder, pickup
  p19: buy(ph(US), ['odyssey 2018', /Odyssey/, null, 2018, 22500, 74000], [], [2]), // family of six
  p20: buy(ph(US, { w: 430, h: 932 }), ['wrangler 2015', /Wrangler/, null, 2015, 21000, 82000], [0], []), // Jeep people
  p21: [
    ph(US),
    async (x, K) => {
      await K.start();
      await x.go('/add/model', 300);
      await typed(x, [
        ['cybertruck', 'cyber'],
        ['rivian', 'rivian'],
        ['r1t', 'r1t'],
        ['lucid', 'lucid'],
        ['slate truck', 'slate'],
      ]);
    },
  ], // electric trucks
  p22: buy(ph(RO), ['mg4', /MG ?4/, null, 2023, 19500, 30000, true], [], []), // Chinese electric car
  p23: [
    ph(EN),
    async (x, K) => {
      await K.start();
      await x.go('/add/model', 300);
      await typed(x, [
        ['skyline r34', 'r34'],
        ['nissan skyline', 'sky'],
        ['supra mk4', 'supra'],
        ['rhd import', 'rhd'],
        ['silvia s15', 's15'],
        ['kei truck', 'kei'],
      ]);
    },
  ], // Japanese imports
  p24: [
    ph(RO),
    async (x, K) => {
      await K.start();
      await x.go('/listing', 500);
      await x.fill(
        -1,
        'Ford Mustang 2.3 EcoBoost 2018, adus din America, salvage title, Copart, reparat, airbaguri schimbate, 18.500 EUR, 60.000 mile',
      );
      await x.press(/^Verifică anunț/, 700);
      await x.long('l', 4);
      await x.press(/^Adaugă mașina/, 800);
      await x.fill(0, 'mustang');
      await x.W(500);
      await K.pick(/^Ford Mustang/, 2018);
      await x.S('eng');
      await K.pick(/2\.3/, 2018);
      await x.page.getByText('2018', { exact: true }).locator('visible=true').first().click();
      await x.W(400);
      await x.S('det');
      await x.press(/^Salvează/, 2200);
      await K.shut();
      await x.long('rep', 4);
    },
  ], // American import in Romania
  p25: buy(ph(EN), ['mx-5 2008', /MX-5/, null, 2008, 4800, 71000, true], [0], []), // second car for the sun
  p26: buy(ph(EN, { loc: 'it-IT', w: 375, h: 667 }), ['smart fortwo 2012', /[Ff]or[Tt]wo/, null, 2012, 4200, 78000], [], []), // Milan, small car
  p27: [
    ph(RO),
    async (x, K) => {
      await K.start();
      await x.go('/add/model', 300);
      await typed(x, [
        ['dacia 1310', '1310'],
        ['1300', '1300'],
        ['oltcit', 'olt'],
        ['aro 244', 'aro'],
      ]);
      const c = await K.add('dacia 1310', /1310/, null, 1995, 2500, 60000);
      await x.long('rep', 4);
    },
  ], // old Dacia
  p28: buy(ph(RO), ['lada niva', /Niva/, null, 2008, 3900, 70000, true], [1, 2], []), // hunter, Niva
  p29: buy(ph(EN), ['mondeo 2012', /^Ford Mondeo/, /2\.0\/2\.2 TDCi/, 2012, 2400, 120000], [], [1, 2, 3, 4, 5, 6]), // auction, can't drive it
  p30: [
    ph(EN),
    async (x, K) => {
      await K.start();
      await x.go('/listing', 500);
      await x.press(/^Or read it from/, 900);
      await x.S('pay');
      await K.shut();
      await x.S('back');
      await x.fill(-1, 'hi');
      await x.press('Check the ad', 700);
      await x.S('short');
    },
  ], // partner sent a picture of the ad
  p31: [
    ph(RO),
    async (x, K) => {
      await K.start();
      await x.go('/add/model', 300);
      await typed(x, [
        ['gpl', 'gpl'],
        ['cng', 'cng'],
        ['octavia g-tec', 'gtec'],
        ['mașină cu gaz', 'gaz'],
      ]);
    },
  ], // wants gas
  p32: [
    ph(US, { scheme: 'dark' }),
    async (x, K) => {
      await K.start();
      await x.go('/add/model', 300);
      await typed(x, [
        ['v8', 'v8'],
        ['mustang gt', 'gt'],
        ['hellcat', 'hell'],
        ['corvette c6', 'c6'],
      ]);
    },
  ], // wants a V8
  p33: buy(ph(RO, { big: 1.35 }), ['sandero 2010', /^Dacia Sandero/, null, 2010, 2900, 110000], [2], []), // for mother, large text
  p34: [
    ph(EN, { scheme: 'dark' }),
    async (x, K) => {
      await K.start();
      const a = await K.add('kona electric 2019', /Kona Electric/, null, 2019, 13000, 42000);
      const b = await K.add('kuga 2019', /^Ford Kuga/, /2\.0/, 2019, 14500, 58000);
      await x.go(`/car/${b}/inspect?mode=quick`, 500);
      await K.check(10, [2], []);
      await x.go('/', 500);
      await x.S('g');
      await x.go(`/compare?ids=${a},${b}`, 700);
      await x.long('cmp', 4);
    },
  ], // electric or diesel?
  p35: [
    ph(EN),
    async (x, K) => {
      await K.start();
      await x.go('/add/scan', 900);
      await x.S('scan');
      await x.go('/settings', 400);
      await x.S('set');
    },
  ], // says no to the camera
  // Countries
  p36: land('en-IE', ['focus 2015', /^Ford Focus/, /1\.5|1\.6/, 2015, 9500, 120000]),
  p37: land('de-DE', ['touran 2016', /Touran/, null, 2016, 13900, 130000]),
  p38: land('pl-PL', ['octavia 2014', /Octavia/, /1\.6 TDI/, 2014, 35000, 190000]),
  p39: land('hu-HU', ['swift 2012', /Swift/, null, 2012, 1900000, 110000]),
  p40: land('bg-BG', ['megane 2010', /M.gane/, null, 2010, 7000, 180000]),
  p41: land('de-CH', ['tiguan 2014', /^Volkswagen Tiguan/, null, 2014, 14500, 98000]),
  p42: land('sv-SE', ['volvo v70 2012', /V70/, null, 2012, 65000, 210000]),
  p43: land('tr-TR', ['egea 2018', /Egea|Tipo/, null, 2018, 850000, 90000]),
  p44: land('en-ZA', ['hilux 2014', /Hilux/, null, 2014, 245000, 180000]),
  p45: land('en-NZ', ['demio 2012', /Demio|Mazda ?2/, null, 2012, 6500, 120000]),
  p46: land('en-NG', ['camry 2008', /Camry/, null, 2008, 4500000, 160000]),
  p47: land('ar-AE', ['patrol 2014', /Patrol/, null, 2014, 75000, 180000]),
  p48: land('ja-JP', ['prius 2016', /Prius/, null, 2016, 1300000, 60000]),
  p49: land('pt-BR', ['onix 2018', /Onix/, null, 2018, 55000, 70000]),
  p50: land('fr-CA', ['cr-v 2017', /CR-V/, null, 2017, 19500, 118000]),
  // Private sellers
  p51: sellr(ph(RO), ['golf 5', /^Volkswagen Golf/, /1\.9 TDI/, 2006, 2900, 280000], [0, 2, 5], []), // rusty Golf 5
  p52: sellr(ph(EN), ['clio 2011', /^Renault Clio/, null, 2011, 1500, 93000], [4], []), // MOT ran out
  p53: sellr(ph(US), ['camry 2012', /Camry/, null, 2012, 8900, 121000], [], [2]), // lost the title
  p54: [
    ph(RO),
    async (x, K) => {
      await K.start();
      const a = await K.mine('corsa 2010', /^Opel Corsa/, null, 2010, 2800, 150000);
      const b = await K.add('astra 2016', /^Opel Astra/, null, 2016, 8500, 120000);
      await x.go('/', 500);
      await x.S('garage');
      await x.tab(/^Cumpăr/);
      await x.S('buying');
      await x.tab(/^Vând/);
      await x.S('selling');
    },
  ], // sells one, buys another
  p55: sellr(ph(EN), ['zafira 2010', /Zafira/, null, 2010, 1800, 99000], [], []), // open recall
  p56: sellr(ph(EN, { loc: 'nl-NL' }), ['volvo 240', /240/, null, 1990, 7500, 250000], [0], []), // classic Volvo
  p57: sellr(ph(RO, { w: 412, h: 915 }), ['sprinter 2014', /Sprinter/, null, 2014, 13500, 320000], [3], []), // company van
  p58: sellr(
    ph(EN, { scheme: 'dark' }),
    ['astra 2013', /^(Vauxhall|Opel|Opel \/ Vauxhall) Astra/, null, 2013, 900, 99000],
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [],
  ), // crashed, sells as it is
  p59: sellr(ph(EN, { loc: 'de-AT' }), ['fabia 2015', /Fabia/, null, 2015, 6900, 88000], [], []), // Vienna
  p60: [
    ph(RO),
    async (x, K) => {
      await K.start();
      const c = await K.mine('fiesta 2012', /^Ford Fiesta/, null, 2012, 4200, 130000);
      await x.go(`/car/${c}/sell`, 800);
      const b = await x.page.getByRole('checkbox').locator('visible=true').count();
      for (let i = 0; i < b; i++) {
        await x.page
          .getByRole('checkbox')
          .locator('visible=true')
          .nth(i)
          .click()
          .catch(() => {});
      }
      await x.W(300);
      await x.long('ticked', 6);
      await x.go('/', 500);
      await x.S('g');
    },
  ], // ticks everything
};
Object.assign(P, require('./people-2')({ ph, buy, land, sellr, typed, cid, RO, EN, US, DE }));
Object.assign(P, require('./people-3')({ ph, RO, EN, US }));
module.exports = { P };
if (require.main === module)
  (async () => {
    const [opt, run] = P[who];
    const x = await H.start(who, opt);
    try {
      await run(x, kit(x));
    } catch (e) {
      console.log('FAIL', who, e.message.slice(0, 350).replace(/\n/g, ' '), x.page.url());
      await x.S('FAIL');
    }
    await x.end();
  })();
