import { COMPLAINT_KEYWORD_GROUPS } from '../data/seed';
import { displayModel } from './normalize';
import {
  NhtsaError,
  altModelNames,
  fetchSafety,
  getComplaints,
  getFullReport,
  getVehicleReport,
  listMakes,
  listModels,
  makeHttpGet,
  modelVariants,
  nameFamily,
  namesToAsk,
  type HttpGet,
} from './nhtsa';

/** A fake NHTSA: maps URL substrings to responses; records every URL asked for. */
function fakeHttp(routes: [RegExp, unknown | (() => unknown)][]) {
  const calls: string[] = [];
  const http: HttpGet = async (url) => {
    calls.push(url);
    for (const [re, resp] of routes) {
      if (re.test(url)) {
        const v = typeof resp === 'function' ? (resp as () => unknown)() : resp;
        if (v instanceof Error) throw v;
        return v;
      }
    }
    return { count: 0, results: [], Results: [] };
  };
  return { http, calls };
}

const civicDecode = {
  Results: [
    {
      ModelYear: '2018',
      Make: 'HONDA',
      Model: 'Civic',
      Trim: 'EX',
      FuelTypePrimary: 'Gasoline',
      DisplacementL: '2.0',
      EngineCylinders: '4',
      DriveType: 'FWD/Front-Wheel Drive',
      ErrorCode: '0',
    },
  ],
};

describe('modelVariants', () => {
  it.each([
    ['F-150', ['F-150', 'F150', 'F 150']],
    ['F150', ['F150', 'F-150']],
    ['Civic Hybrid', ['Civic Hybrid']],
    ['Model 3', ['Model 3']],
    ['CX5', ['CX5', 'CX-5']],
  ])('%s → %j', (input, expected) => {
    expect(modelVariants(input)).toEqual(expected);
  });
});

describe('displayModel', () => {
  it.each([
    ['CIVIC SI', 'Civic SI'],
    ['CR-V', 'CR-V'],
    ['MODEL 3', 'Model 3'],
    ['F-150', 'F-150'],
    ['RAV4', 'RAV4'],
    ['PRIUS PRIME', 'Prius Prime'],
    ['Civic', 'Civic'],
  ])('%s → %s', (input, out) => expect(displayModel(input)).toBe(out));
});

describe('makeHttpGet', () => {
  const res = (status: number, body: unknown) => ({ ok: status < 300, status, json: async () => body }) as Response;

  it('returns JSON on 200', async () => {
    const http = makeHttpGet((async () => res(200, { a: 1 })) as unknown as typeof fetch);
    await expect(http('u')).resolves.toEqual({ a: 1 });
  });

  it('treats NHTSA\'s "400 + empty results" as an empty answer', async () => {
    const http = makeHttpGet((async () => res(400, { count: 0, results: [] })) as unknown as typeof fetch);
    await expect(http('u')).resolves.toEqual({ count: 0, results: [] });
  });

  it('throws on other errors', async () => {
    const http = makeHttpGet((async () => res(500, { message: 'boom' })) as unknown as typeof fetch);
    await expect(http('u')).rejects.toMatchObject({ code: 'network' });
  });

  it('times out', async () => {
    const hang = ((_u: string, init: RequestInit) =>
      new Promise((_r, reject) =>
        init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))),
      )) as unknown as typeof fetch;
    await expect(makeHttpGet(hang, 10)('u')).rejects.toMatchObject({ code: 'timeout' });
  });
});

describe('getVehicleReport', () => {
  it('builds a full report from a VIN', async () => {
    const { http, calls } = fakeHttp([
      [/DecodeVinValues/, civicDecode],
      [
        /recallsByVehicle.*model=Civic/,
        { results: [{ NHTSACampaignNumber: '20V314000', Component: 'FUEL SYSTEM', ReportReceivedDate: '28/05/2020' }] },
      ],
      [/complaintsByVehicle.*model=Civic/, { results: [{ odiNumber: 1, components: 'STEERING', summary: 'Steering felt heavy.' }] }],
      [/SafetyRatings\/modelyear/, { Results: [{ VehicleId: 12345 }] }],
      [/SafetyRatings\/VehicleId\/12345/, { Results: [{ OverallRating: '5', VehicleDescription: '2018 Honda Civic 4 DR FWD' }] }],
    ]);
    const r = await getVehicleReport(http, { vin: '2HGFC2F78JH900001' }, () => 42);
    expect(r.decode).toMatchObject({ year: 2018, make: 'Honda', model: 'Civic', powertrain: 'gas', vin: '2HGFC2F78JH900001' });
    expect(r.recalls?.map((x) => x.campaign)).toEqual(['20V314000']);
    // The complaints are asked for on their own: they take NHTSA half a minute.
    expect(calls.some((u) => u.includes('complaintsByVehicle'))).toBe(false);
    expect(r).toMatchObject({ complaints: null, complaintsAsk: { year: 2018, make: 'Honda', names: ['Civic'] } });
    const c = await getComplaints(http, r.complaintsAsk!, COMPLAINT_KEYWORD_GROUPS);
    expect(c.groups).toEqual([{ group: 'steering', count: 1, samples: ['Steering felt heavy.'] }]);
    expect(r.safety?.overall).toBe(5);
    expect(r.fetchedAt).toBe(42);
    expect(calls.some((u) => u.includes('make=Honda'))).toBe(true);
  });

  it('throws not_found when the VIN does not decode', async () => {
    const { http } = fakeHttp([[/DecodeVinValues/, { Results: [{ ModelYear: '', Make: '', Model: '', ErrorCode: '11' }] }]]);
    await expect(getVehicleReport(http, { vin: 'XXXXXXXXXXXXXXXXX' })).rejects.toBeInstanceOf(NhtsaError);
  });

  it('tries model-name variants when the first name returns nothing', async () => {
    const { http, calls } = fakeHttp([
      [/recallsByVehicle.*model=F-150/, { results: [{ NHTSACampaignNumber: '18V894000', Component: 'X' }] }],
    ]);
    const r = await getFullReport(http, { year: 2015, make: 'FORD', model: 'F150' }, COMPLAINT_KEYWORD_GROUPS);
    expect(r.recalls?.map((x) => x.campaign)).toEqual(['18V894000']);
    expect(calls.filter((u) => u.includes('recallsByVehicle')).map((u) => decodeURIComponent(u.split('model=')[1].split('&')[0]))).toEqual([
      'F150',
      'F-150',
    ]);
    expect(r.decode).toMatchObject({ make: 'Ford', model: 'F150', vin: null });
    expect(r.complaints?.total).toBe(0);
  });

  it("falls back to NHTSA's own model names for the make/year", async () => {
    const { http } = fakeHttp([
      [/products\/vehicle\/models/, { results: [{ model: 'CIVIC SI' }, { model: 'ACCORD' }] }],
      [/recallsByVehicle.*model=CIVIC%20SI/, { results: [{ NHTSACampaignNumber: '19V001000', Component: 'X' }] }],
    ]);
    const r = await getVehicleReport(http, { year: 2018, make: 'HONDA', model: 'CIVIC' });
    expect(r.recalls?.map((x) => x.campaign)).toEqual(['19V001000']);
    expect(r.decode.model).toBe('Civic');
  });

  it('returns partial results when one section fails', async () => {
    const { http } = fakeHttp([
      [/DecodeVinValues/, civicDecode],
      [/complaintsByVehicle/, new NhtsaError('timeout', 'slow')],
      [/products\/vehicle\/models/, new NhtsaError('timeout', 'slow')],
    ]);
    const r = await getFullReport(http, { vin: '2HGFC2F78JH900001' }, COMPLAINT_KEYWORD_GROUPS);
    expect(r.complaints).toBeNull();
    expect(r.recalls).toEqual([]);
    expect(r.safety).toBeNull();
  });
});

describe('lists', () => {
  it('merges recall and complaint makes/models, deduped by normalized name', async () => {
    const { http } = fakeHttp([
      [/makes.*issueType=r/, { results: [{ make: 'HONDA' }, { make: 'FORD' }] }],
      [/makes.*issueType=c/, { results: [{ make: 'HONDA' }, { make: 'TESLA' }] }],
      [/models.*issueType=r/, { results: [{ model: 'CIVIC' }, { model: 'CR-V' }] }],
      [/models.*issueType=c/, { results: [{ model: 'CIVIC' }, { model: 'CRV' }] }],
    ]);
    expect(await listMakes(http, 2018)).toEqual({ names: ['FORD', 'HONDA', 'TESLA'], partial: false });
    expect(await listModels(http, 2018, 'HONDA')).toEqual({ names: ['CIVIC', 'CRV'], partial: false });
  });

  it('says so when only one of the two lists came', async () => {
    const { http } = fakeHttp([
      [/makes.*issueType=r/, { results: [{ make: 'HONDA' }] }],
      [/makes.*issueType=c/, new NhtsaError('timeout', 'slow')],
    ]);
    expect(await listMakes(http, 2018)).toEqual({ names: ['HONDA'], partial: true });
  });

  it('throws when both lists fail', async () => {
    const { http } = fakeHttp([[/makes/, new NhtsaError('network', 'down')]]);
    await expect(listMakes(http, 2018)).rejects.toMatchObject({ code: 'network' });
  });
});

describe('altModelNames', () => {
  it.each([
    ['C-Class', 'C300-4M', ['C300', 'C 300']],
    ['GLC-Class', 'GLC 300-4M', ['GLC300', 'GLC 300']],
    ['E-Class', 'E350', ['E350', 'E 350']],
    ['ES', '350', ['ES350', 'ES 350']],
    ['RX', '450h', ['RX450H', 'RX 450H']],
    ['Civic', 'EX', []],
    ['C-Class', 'AMG', []],
    ['Silverado 1500', 'LT', []],
    ['ES', null, []],
  ])('%s + %s → %j', (model, trim, out) => expect(altModelNames(model, trim)).toEqual(out));
});

describe('getVehicleReport with names NHTSA files differently', () => {
  const benzDecode = {
    Results: [{ ModelYear: '2016', Make: 'MERCEDES-BENZ', Model: 'C-Class', Trim: 'C300-4M', FuelTypePrimary: 'Gasoline', ErrorCode: '0' }],
  };
  const recall = (campaign: string) => ({
    NHTSACampaignNumber: campaign,
    Component: 'AIR BAGS',
    Summary: 's',
    Consequence: 'c',
    Remedy: 'r',
  });
  const complaint = (odi: number) => ({ odiNumber: odi, components: 'ELECTRICAL SYSTEM', summary: 'x', crash: false, fire: false });

  it('finds Mercedes recalls filed under the model code from the trim, and merges without double counting', async () => {
    const { http, calls } = fakeHttp([
      [/DecodeVinValues/, benzDecode],
      [/recallsByVehicle.*model=C300&/, { count: 2, results: [recall('16V001000'), recall('17V002000')] }],
      [/recallsByVehicle.*model=C%20300&/, { count: 1, results: [recall('16V001000')] }],
      [/complaintsByVehicle.*model=C-Class&/, { count: 2, results: [complaint(1), complaint(2)] }],
      [/complaintsByVehicle.*model=C300&/, { count: 1, results: [complaint(2)] }],
    ]);
    const r = await getFullReport(http, { vin: '55SWF4KB7GU900001' }, COMPLAINT_KEYWORD_GROUPS);
    expect(r.decode.model).toBe('C-Class');
    expect(r.recalls?.map((x) => x.campaign).sort()).toEqual(['16V001000', '17V002000']);
    expect(r.complaints?.total).toBe(2);
    expect(calls.some((u) => /recallsByVehicle.*model=C300&/.test(u))).toBe(true);
  });

  it('a year/make/model pick uses NHTSA’s own names', async () => {
    const { http, calls } = fakeHttp([
      [/products\/vehicle\/models/, { results: [{ model: 'C300' }, { model: 'C-CLASS' }] }],
      [/recallsByVehicle/, { count: 1, results: [recall('16V001000')] }],
    ]);
    await getVehicleReport(http, { year: 2016, make: 'MERCEDES-BENZ', model: 'C300' });
    expect(calls.filter((u) => /recallsByVehicle/.test(u)).map((u) => /model=([^&]+)/.exec(u)![1])).toEqual(['C300', 'C%20300', 'C-CLASS']);
  });
});

// The lists are NHTSA's own (2026-12-24). An F-150 of 2015 showed no complaints at all: NHTSA has 1,425, by cab.
describe('nameFamily: how NHTSA files one car', () => {
  const fam = (make: string, model: string, list: string[]) => nameFamily(make, model, list);
  it('knows a car by its cab, engine, size or series', () => {
    const cabs = ['F-150 REGULAR CAB', 'F-150 SUPER CREW', 'F-150 SUPERCAB'];
    expect(fam('Ford', 'F-150', [...cabs, 'F-250 SD'])).toEqual({ exact: [], same: cabs, near: [] });
    expect(fam('Toyota', 'Tacoma', ['TACOMA ACCESS CAB', 'TACOMA CREW CAB']).same).toHaveLength(2);
    expect(fam('Volvo', 'XC90', ['XC90 T5', 'XC90 T8 RECHARGE', 'XC60 T5'])).toEqual({
      exact: [],
      same: ['XC90 T5'],
      near: ['XC90 T8 RECHARGE'],
    });
    expect(fam('Tesla', 'Model S', ['MODEL S 75D', 'MODEL S P100D', 'MODEL X 75D']).same).toEqual(['MODEL S 75D', 'MODEL S P100D']);
    expect(fam('BMW', '330i', ['3 SERIES', '3 SERIES GT', '5 SERIES', 'M3']).exact).toEqual(['3 SERIES']);
    expect(fam('Audi', 'A4', ['AUDI A4', 'AUDI A4 ALLROAD', 'AUDI A5']).exact).toEqual(['AUDI A4']);
    expect(fam('Mini', 'Countryman', ['COOPER COUNTRYMAN', 'COOPER S COUNTRYMAN ALL4', 'JCW COUPE'])).toMatchObject({
      exact: ['COOPER COUNTRYMAN'],
      same: ['COOPER S COUNTRYMAN ALL4'],
    });
  });
  it.each([
    ['Land Rover', 'Range Rover', ['RANGE ROVER EVOQUE (5 DOOR)', 'RANGE ROVER SPORT', 'RANGE ROVER VELAR']],
    ['Mazda', 'CX-3', ['CX-30']],
    ['Buick', 'Encore', ['ENCORE GX']],
    ['Fiat', '500L', ['500']],
    ['Ford', 'Transit', ['TRANSIT CONNECT VAN']],
    ['Ford', 'F-150', ['F-150 (Super Crew) Lightning BEV']],
    ['Ram', '1500', ['1500 CLASSIC CREW CAB']],
    ['Audi', 'TT', ['TTRS']],
  ])('%s %s is not %j', (make, model, list) => expect(fam(make, model, list)).toEqual({ exact: [], same: [], near: [] }));

  const ask = (make: string, model: string, list: string[], alternates: string[] = []) => namesToAsk(make, model, alternates, list);
  it('asks for the recalls under every name of the car, and for the slow complaints under one or two', () => {
    const cabs = ['F-150 REGULAR CAB', 'F-150 SUPER CREW', 'F-150 SUPERCAB'];
    expect(ask('Ford', 'F-150', ['F-150', ...cabs])).toEqual({
      recalls: ['F-150', ...cabs],
      complaints: ['F-150', 'F-150 REGULAR CAB', 'F-150 SUPERCAB'],
    });
    expect(ask('Ford', 'F-250', ['F-250 CREW CAB']).recalls).toEqual(['F-250', 'F-250 SD', 'F-250 CREW CAB']);
    // Its recalls are under "330I", its complaints under "3 SERIES"; one GMC recall says just "SIERRA".
    expect(ask('BMW', '330i', ['3 SERIES', 'M3']).recalls).toEqual(['330i', '3 SERIES']);
    expect(ask('Audi', 'A4', ['AUDI A4']).recalls).toEqual(['A4', 'AUDI A4']);
    expect(ask('GMC', 'Sierra 1500', ['SIERRA 1500']).recalls).toEqual(['SIERRA 1500', 'Sierra']);
    expect(ask('Mercedes-Benz', 'C300', ['C300', 'C-CLASS']).complaints).toEqual(['C300', 'C 300', 'C-CLASS']);
    expect(ask('Lexus', 'IS250', ['IS250']).recalls).toEqual(['IS250', 'IS 250']);
    // A hybrid's complaints only when there is nothing nearer.
    expect(ask('Honda', 'Civic', ['CIVIC', 'CIVIC SI']).complaints).toEqual(['CIVIC']);
    expect(ask('Toyota', 'Sienna', ['SIENNA HYBRID']).recalls).toEqual(['Sienna', 'SIENNA HYBRID']);
  });
});

it('takes the lowest crash rating when the cabs of a pickup differ, and the car’s own when it has one', async () => {
  const rated = (id: number, stars: string, text: string) => [
    [new RegExp(`VehicleId/${id}`), { Results: [{ OverallRating: stars, VehicleDescription: text }] }] as [RegExp, unknown],
  ];
  const { http } = fakeHttp([
    ...rated(1, '5', '2018 Ford F-150 Super Crew'),
    ...rated(2, '4', '2018 Ford F-150 Supercab'),
    [/model\/F-150%20SUPER%20CREW/, { Results: [{ VehicleId: 1 }] }],
    [/model\/F-150%20SUPERCAB/, { Results: [{ VehicleId: 2 }] }],
  ]);
  expect(await fetchSafety(http, 2018, 'FORD', ['F-150', 'F-150 SUPER CREW', 'F-150 SUPERCAB'])).toEqual({
    overall: 4,
    vehicleDescription: '2018 Ford F-150 Supercab',
  });
  expect((await fetchSafety(http, 2018, 'FORD', ['F-150 SUPER CREW', 'F-150 SUPERCAB']))?.overall).toBe(5);
  expect(await fetchSafety(http, 2018, 'FORD', ['F-150'])).toBeNull();
});
