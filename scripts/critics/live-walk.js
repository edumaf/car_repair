// The app against the real server code: working, down, a garbage answer, the account lost, no internet.
// build.sh live, then live-server.mts, then: OUT=live node live-walk.js
const H = require('./bench');
const { kit } = require('./kit');
const ctl = (q) => fetch('http://localhost:9999/ctl?' + q).then((r) => r.json());
(async () => {
  const x = await H.start('live', { lang: 'us' });
  const K = kit(x);
  const text = () => x.page.evaluate(() => document.body.innerText);
  const vin = async (v, name, want) => {
    await x.go('/add/vin');
    await x.fill(0, v);
    await x.press('Look it up', 500);
    for (let i = 0; i < 40 && /Looking up the car/.test(await text()); i++) await x.W(500);
    await x.S(name);
    console.log((want.test(await text()) ? 'ok   ' : 'WRONG ') + name);
  };
  await ctl('mode=ok&kill=1');
  await K.start();
  await vin('1FTEW1EG5FK900001', 'works', /Ford F-150/);
  await x.press('Save and see the report', 2600);
  await K.shut();
  for (let i = 0; i < 50 && /Loading what owners/.test(await text()); i++) await x.W(1000);
  console.log((/1,4\d\d complaints/.test(await text()) ? 'ok   ' : 'WRONG ') + 'owner complaints of an F-150');
  await x.S('complaints');
  await ctl('mode=down');
  await vin('2HGFC2F78JH900001', 'server down', /Couldn.t look up/);
  await ctl('mode=html');
  await vin('5YJ3E1EA5KF900001', 'garbage answer', /Couldn.t look up/);
  await ctl('mode=ok&kill=1');
  await vin('5YJ3E1EA5KF900001', 'account lost', /Tesla/);
  // Every answer 6 s late (the account, then the car): after 8 s there is a way to go on without it.
  await ctl('mode=slow&kill=1');
  await x.go('/add/vin');
  await x.fill(0, '1N4AL3AP4DC900001');
  await x.press('Look it up', 9500);
  console.log((/longer than usual/.test(await text()) ? 'ok   ' : 'WRONG ') + 'slow server: another way after 8 s');
  await x.S('slow');
  for (let i = 0; i < 40 && /Looking up the car/.test(await text()); i++) await x.W(500);
  console.log((/Altima/.test(await text()) ? 'ok   ' : 'WRONG ') + 'slow server: the car still comes');
  await ctl('mode=ok');
  await x.end();
})().catch((e) => {
  console.log('STOP', e.message.slice(0, 300));
  process.exit(1);
});
