"""UK inspection results (DVSA "Anonymised MOT tests and results", Open Government Licence v3.0) -> data/europe/inspections.json

For each car page: how many fail the yearly inspection the first time, next to the average for cars of the same age, and
which parts fail clearly more often than on other cars of the same age. See README.md for the input.
"""
import collections, json, os, sys
import duckdb
from cars import ROOT, Names, base, pages

# DVSA test items, put together the way a buyer thinks about them. Tyres, wipers and washers say more about the owner
# than about the model, so they're left out (they still count in the pass rate).
PARTS = {
    'springs': [20245, 20246, 20238], 'arms': [20504, 20263, 20261, 20515, 20510, 20281, 20514, 20509], 'antiroll': [20507, 20512, 20511, 20506, 20272, 20273, 20271, 20269],
    'shocks': [20253, 20257, 20258, 20259], 'bearings': [20224], 'tie_rods': [20115, 20113, 20114], 'steering': [20110, 20140, 20127, 20131, 20128],
    'driveshafts': [20330, 20335], 'pads_discs': [20037, 20039], 'brake_pipes': [20033, 20034], 'handbrake': [20099, 20086, 20087, 20100, 20022, 20023, 20043],
    'brake_force': [20065, 20066, 20077, 20078, 20072], 'abs': [20104, 20384], 'rust': [20307, 20368, 21015, 21032, 20309, 20308, 20275], 'exhaust': [20315],
    'emissions': [20399, 20413, 20411, 20414, 20412, 20398], 'engine_light': [20400, 20415], 'airbag': [20377], 'oil_leaks': [20418],
    'lights': [20175, 20179, 20168, 20185, 20189, 20190, 20200],
}
FUEL = {'PE': 'gas', 'GB': 'gas', 'LP': 'gas', 'DI': 'diesel', 'HY': 'hybrid', 'ED': 'hybrid', 'EL': 'ev'}
MIN_TESTS = 500

def main(db):
    c = duckdb.connect(db, read_only=True)
    names = Names(); part_of = {i: p for p, items in PARTS.items() for i in items}
    find = {}
    def ours(mk, mo):
        if (mk, mo) not in find: find[(mk, mo)] = names.find(mk, mo)
        return find[(mk, mo)]
    # Which page a car name + first-registration year means; a year two generations share is left out.
    page_at = collections.defaultdict(set)
    show = collections.defaultdict(set)
    for p in pages():
        show[(p['id'], base(p['model']))].add(p['model'])
        for y in range(p['y0'], p['y1'] + 1): page_at[(p['make'], base(p['model']), y)].add(p['id'])
    make_names = collections.defaultdict(set)
    from cars import makes, norm
    for p in pages():
        for mk in makes(p['make']): make_names[(mk, base(p['model']))].add(p['make'])

    all_n, all_bad, all_part = collections.Counter(), collections.Counter(), collections.Counter()
    n, bad, part = collections.Counter(), collections.Counter(), collections.Counter()
    for mk, mo, fu, yr, k, b in c.execute('select make, model, fuel, yr, sum(n), sum(bad) from tk group by all').fetchall():
        all_n[yr] += k; all_bad[yr] += b
        nm = ours(mk, mo)
        if nm: n[(mk, nm, fu, yr)] += k; bad[(mk, nm, fu, yr)] += b
    # A test with two failed items of the same part counts twice here; rare enough (< 5 %) and the same for every car.
    for mk, mo, fu, yr, item, k in c.execute('select make, model, fuel, yr, item, sum(n) from fk group by all').fetchall():
        p = part_of.get(item)
        if not p: continue
        all_part[(yr, p)] += k
        nm = ours(mk, mo)
        if nm: part[(mk, nm, fu, yr, p)] += k

    cars = collections.defaultdict(lambda: collections.defaultdict(list))
    for (mk, nm, fu, yr) in n:
        for our_make in make_names.get((norm(mk.split(' (')[0]), nm), ()):
            ids = page_at.get((our_make, nm, yr), set())
            if len(ids) == 1:
                key = (next(iter(ids)), nm)
                cars[key]['all'].append((mk, nm, fu, yr))
                if fu in FUEL: cars[key][FUEL[fu]].append((mk, nm, fu, yr))
    out = {}
    for (pid, nm), by_fuel in cars.items():
        res = {}
        for fuel, rows in by_fuel.items():
            rows = set(rows); tests = sum(n[r] for r in rows)
            if tests < MIN_TESTS: continue
            fail = 100 * sum(bad[r] for r in rows) / tests
            avg = 100 * sum(n[r] * all_bad[r[3]] / all_n[r[3]] for r in rows) / tests
            ps = []
            for p in PARTS:
                got = 100 * sum(part[(*r, p)] for r in rows) / tests
                exp = 100 * sum(n[r] * all_part[(r[3], p)] / all_n[r[3]] for r in rows) / tests
                ps.append((p, got, exp))
            worse = sorted((x for x in ps if x[1] >= 1 and x[1] >= 1.3 * x[2] and x[1] - x[2] >= 0.5), key=lambda x: x[2] - x[1])[:5]
            res[fuel] = {'tests': tests, 'fail': round(fail), 'avg': round(avg), 'worse': [[p, round(g, 1), round(e, 1)] for p, g, e in worse]}
        # One fuel only: the total says the same.
        if len([f for f in res if f != 'all']) == 1 and 'all' in res and res['all']['tests'] < 1.05 * max(v['tests'] for f, v in res.items() if f != 'all'): 
            res = {'all': res['all']}
        if not res: continue
        main_name = sorted(show[(pid, nm)], key=lambda m: (m != nm, m))[0]
        out[f'{pid}|{main_name}'] = res
        for other in sorted(show[(pid, nm)] - {main_name}): out[f'{pid}|{other}'] = f'{pid}|{main_name}'
    os.makedirs(os.path.join(ROOT, 'data/europe'), exist_ok=True)
    path = os.path.join(ROOT, 'data/europe/inspections.json')
    head = {'source': 'DVSA, Anonymised MOT tests and results', 'licence': 'Open Government Licence v3.0', 'year': 2024, 'tests': sum(all_n.values())}
    with open(path, 'w', encoding='utf8') as f:
        f.write('{\n "_meta": ' + json.dumps(head) + ',\n "cars": {\n')
        f.write(',\n'.join(f'  {json.dumps(k)}: {json.dumps(out[k], ensure_ascii=False, separators=(",", ":"), sort_keys=True)}' for k in sorted(out)))
        f.write('\n }\n}\n')
    print(len(out), 'cars', os.path.getsize(path), 'bytes; average fail', round(100 * sum(all_bad.values()) / sum(all_n.values()), 1))

main(sys.argv[1])
