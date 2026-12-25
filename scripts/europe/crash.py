"""Crash tests for cars outside the US -> data/europe/crash_tests.json

Two sources: (1) NHTSA's 5-star ratings (US government, public domain) for models that were also sold in the US;
(2) only the web address and year of Euro NCAP's own page for a model. Euro NCAP doesn't allow its ratings to be copied
in commercial products, so the app never shows them: it opens their page.

Usage: python3 crash.py <file with "url|year|name" lines> <cache folder>. See README.md.
"""
import collections, hashlib, json, os, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from cars import ROOT, Names, base, makes, norm, pages

API = 'https://api.nhtsa.gov/SafetyRatings'
def get(path, cache):
    f = os.path.join(cache, hashlib.md5(path.encode()).hexdigest() + '.json')
    if not os.path.exists(f):
        if '%2F' in path: return []
        for _ in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(API + path, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}), timeout=30) as r: body = r.read()
                json.loads(body); open(f, 'wb').write(body); break
            except Exception as e: err = e
        else: print('failed', path, err); return []
    return json.load(open(f)).get('Results', [])
q = lambda s: urllib.parse.quote(s, safe='')

NEXT_MODEL = {'renault/clio/1189', 'mitsubishi/eclipse+cross/1133', 'porsche/cayenne/1201', 'audi/a6/1140', 'nissan/micra/1188'}

# Sold in America under the same name, but another car there (or a longer one): its stars say nothing about ours.
OTHER_CAR_IN_US = {
    'vw_passat_b7|Passat', 'vw_tiguan_2|Tiguan', 'vw_tiguan_3|Tiguan', 'honda_civic_6th_gen_c|Civic', 'honda_civic_7|Civic',
    'honda_civic_8|Civic', 'honda_civic_9|Civic', 'honda_accord_5th_6th_gen_c|Accord', 'honda_accord_7th_gen_c|Accord',
    'honda_accord_8|Accord', 'mazda_6_gh|Mazda6', 'toyota_corolla_e100_e110_c|Corolla', 'toyota_corolla_e120|Corolla',
    'toyota_corolla_e150|Corolla', 'toyota_corolla_e170|Corolla', 'toyota_rav4_xa30|RAV4', 'hyundai_tucson_nx4|Tucson',
    'hyundai_tucson_nx4|Sportage', 'nissan_200sx_s13_s14_c|200SX',
}

def main(ncap, cache):
    os.makedirs(cache, exist_ok=True); names = Names(); P = pages()
    at = collections.defaultdict(list); show = collections.defaultdict(set)
    for p in P:
        b = base(p['model']); show[(p['id'], b)].add(p['model'])
        for mk in makes(p['make']): at[(mk, b)].append(p)
    out = collections.defaultdict(dict)

    # Euro NCAP: new models are tested when they come out, so a year two generations share means the newer one.
    for line in open(ncap):
        url, year = line.strip().split('|')[:2]
        m = re.match(r'https://www\.euroncap\.com/assessments/([^/]+)/([^/]+)/([^/]+)/$', url)
        if not m or not year: continue
        mk, mo = norm(urllib.parse.unquote_plus(m[1])), urllib.parse.unquote_plus(m[2]); y = int(year)
        mk = {'VW': 'VOLKSWAGEN', 'MERCEDES': 'MERCEDESBENZ'}.get(mk, mk)
        nm = names.find(mk, mo)
        if not nm: continue
        # The test of a new model that has no page of ours yet would land on the old one.
        if f'{m[1]}/{m[2]}/{m[3]}' in NEXT_MODEL: continue
        fit = [p for p in at[(mk, nm)] if p['y0'] - 1 <= y <= p['y1'] and 'us' != ''.join(p['markets'])]
        # At the end of a car's life the test is of its successor (tested the year before it reached most buyers).
        fit = [p for p in fit if not (p['y1'] < 2026 and y >= p['y1'] - 1 and y > p['y0'] + 3)]
        if not fit: continue
        p = max(fit, key=lambda p: p['y0']); o = out[(p['id'], nm)]
        plain = m[3].isdigit()
        if (y, plain) > (o.get('eu', (0,))[0], o.get('eu', (0, '', False))[2] if 'eu' in o else False): o['eu'] = (y, url, plain)

    # NHTSA: one overall rating from model year 2011; before that separate front and side stars. One rating per page:
    # the model year closest to the middle of the generation.
    want = {norm(p['make']): p['make'] for p in P if p['y1'] >= 1990 and set(p['markets']) & {'us', 'global'}}
    jobs = [(y, mk) for y in range(1990, 2027) for mk in want.values()]
    with ThreadPoolExecutor(6) as ex:
        lists = list(ex.map(lambda j: get(f'/modelyear/{j[0]}/make/{q(j[1])}', cache), jobs))
        cand = collections.defaultdict(list)
        for (y, mk), res in zip(jobs, lists):
            for r in res:
                nm = names.find(norm(mk), r['Model'])
                if not nm: continue
                fit = {p['id'] for p in at[(norm(mk), nm)] if p['y0'] <= y <= p['y1'] and set(p['markets']) & {'us', 'global'}}
                if len(fit) == 1: cand[(next(iter(fit)), nm)].append((y, mk, r['Model']))
        def rate(item):
            key, c = item; mid = sorted(c)[len(c) // 2][0]; votes = collections.Counter(); year = {}
            by_mid = sorted(c, key=lambda x: abs(x[0] - mid))
            for y, mk, mo in [x for x in by_mid if x[0] >= 2011][:4]:
                for v in get(f'/modelyear/{y}/make/{q(mk)}/model/{q(mo)}', cache)[:4]:
                    for r in get(f"/VehicleId/{v['VehicleId']}", cache):
                        s = r.get('OverallRating', '')
                        if s.isdigit(): votes[int(s)] += 1; year.setdefault(int(s), y)
                if votes: break
            # Versions with different stars: the lower one, so we never flatter a car.
            if votes: return key, {'stars': min(votes), 'year': year[min(votes)]}
            star = lambda r, *ks: min([int(r[k]) for k in ks if str(r.get(k, '')).isdigit()] or [0])
            for y, mk, mo in [x for x in by_mid if x[0] <= 2010][:4]:
                fs = [(star(r, 'FrontCrashDriversideRating', 'FrontCrashPassengersideRating'), star(r, 'SideCrashDriversideRating', 'SideCrashPassengersideRating'))
                      for v in get(f'/modelyear/{y}/make/{q(mk)}/model/{q(mo)}', cache)[:4] for r in get(f"/VehicleId/{v['VehicleId']}", cache)]
                fs = [x for x in fs if x[0]]
                if fs:
                    side = [s for _, s in fs if s]
                    return key, {'front': min(f for f, _ in fs), **({'side': min(side)} if side else {}), 'year': y}
            return key, None
        for key, r in ex.map(rate, cand.items()):
            if r: out[key]['us'] = r

    rows = {}
    for (pid, nm), o in sorted(out.items()):
        v = {}
        names_here = {f'{pid}|{m}' for m in show[(pid, nm)] | {nm}}
        if 'us' in o and not names_here & OTHER_CAR_IN_US: v['us'] = o['us']
        if 'eu' in o: v['eu'] = {'year': o['eu'][0], 'page': o['eu'][1].split('/assessments/')[1].strip('/')}
        if not v: continue
        main_name = sorted(show[(pid, nm)], key=lambda m: (m != nm, m))[0]
        rows[f'{pid}|{main_name}'] = v
        for other in sorted(show[(pid, nm)] - {main_name}): rows[f'{pid}|{other}'] = f'{pid}|{main_name}'
    gone = {k for k in OTHER_CAR_IN_US if k not in {f'{i}|{m}' for (i, _), ms in show.items() for m in ms}}
    if gone: sys.exit(f'renamed pages in OTHER_CAR_IN_US: {gone}')
    path = os.path.join(ROOT, 'data/europe/crash_tests.json')
    with open(path, 'w', encoding='utf8') as f:
        f.write('{\n "_meta": ' + json.dumps({'us': 'NHTSA 5-Star Safety Ratings (US government)', 'eu': 'Only addresses of pages on euroncap.com, no ratings'}) + ',\n "cars": {\n')
        f.write(',\n'.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, separators=(",", ":"), ensure_ascii=False)}' for k, v in rows.items()) + '\n }\n}\n')
    real = [v for v in rows.values() if isinstance(v, dict)]
    print(len(rows), 'cars; US stars', sum('us' in v for v in real), '; Euro NCAP page', sum('eu' in v for v in real), collections.Counter(v['us'].get('stars', 'front/side') for v in real if 'us' in v))

main(*sys.argv[1:3])
