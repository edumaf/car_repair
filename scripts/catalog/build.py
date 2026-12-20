# Source of data/catalog.json. Edit bodies.py / years.py / engines*.py, then run: python3 scripts/catalog/build.py data/catalog.json
# Builds data/catalog.json v3: per model name, body types, years and (where written) engines.
import json, re, sys, glob, os
G = os.path.dirname(os.path.abspath(__file__))
ns = {}
exec(open(os.path.join(G, 'bodies.py')).read(), ns)                             # B, C (bodies)
exec(open(os.path.join(G, 'years.py')).read(), ns)                              # Y
E = {}
for f in sorted(glob.glob(os.path.join(G, 'engines*.py'))):
    e = {}; exec(open(f).read(), e)
    for make, models in e['E'].items():
        E.setdefault(make, {}).update(models)
ey = {}; exec(open(os.path.join(G, 'engine_years.py')).read(), ey)
EY = {mk: {md: dict(en) for md, en in v.items()} for mk, v in ey['Y'].items()}            # unused ones are reported
FUEL = {'g': 'gas', 'd': 'diesel', 'h': 'hybrid', 'e': 'ev'}
HINT = re.compile(r'\s*\((?:(US)\s+|([^()]*?),\s*)?((?:19|20)\d\d)(?:,\s*([^()]*))?\)')

def engine_entry(make, model, raw, years):
    # "1.5 hybrid|h" → [name, fuel] or [name, fuel, from, to]; years from engine_years.py or a "(2024)" hint.
    name, fuel = raw.rsplit('|', 1)
    name, fuel = name.strip(), FUEL[fuel.strip()]
    rng = EY.get(make, {}).get(model, {}).pop(name, None)
    m = HINT.search(name)
    if m:  # "(2024)" → years from 2024; keep any other words in the brackets: "(US 2024)" → "(US)"
        rest = ', '.join(x for x in (m.group(1), m.group(2), m.group(4)) if x)
        name = (name[:m.start()] + (f' ({rest})' if rest else '') + name[m.end():]).strip()
        if rng is None: rng = f'{m.group(3)}-'
    name = name.replace(' (1990s)', '')
    if rng is None:
        return [name, fuel]
    a, b = rng.split('-')
    a, b = int(a), (int(b) if b else None)
    lo, hi = years
    if a < lo or (hi is not None and (a > hi or (b is not None and b > hi))) or (b is not None and b < a):
        problems.append(f'engine years outside the model years: {make} {model} {name} {rng} (model {lo}-{hi or ""})')
    if a == lo and (b == hi):
        return [name, fuel]
    return [name, fuel, a, b]

B, C, Y = ns['B'], ns['C'], ns['Y']
problems = []
makes = []
for make, spec in sorted(C.items(), key=lambda kv: kv[0].lower()):
    years = {}
    for tok in Y.get(make, '').split('|'):
        if not tok: continue
        name, rng = tok.rsplit('=', 1)
        a, b = rng.split('-')
        years[name] = [int(a), int(b) if b else None]
    models = []
    for name, codes in re.findall(r'(.+?):([hseumvpck](?:,[hseumvpck])*)(?: |$)', spec):
        m = {"name": name, "body": [B[c] for c in codes.split(',')]}
        if name not in years: problems.append(f'no years: {make} {name}')
        else: m["years"] = years.pop(name)
        eng = E.get(make, {}).pop(name, None)
        if eng:
            m["engines"] = [engine_entry(make, name, e, m["years"]) for e in eng.split(';')]
        models.append(m)
    for left in years: problems.append(f'years for unknown model: {make} {left}')
    for left in E.get(make, {}): problems.append(f'engines for unknown model: {make} {left}')
    makes.append({"make": make, "models": models})
for mk, mds in EY.items():
    for md, ens in mds.items():
        for en in ens: problems.append(f'engine_years.py: no engine "{en}" for {mk} {md}')
if problems:
    print('\n'.join(problems)); sys.exit(1)
meta = {"version": 3, "note": "Makes and models sold in Europe and the US since about 1995, for picking a car: name, body types as sold, production years (to = null: still sold) and, where filled in, engines [name, fuel]. No facts about problems. AI-drafted from general knowledge; owner/mechanic to review. Models without engines get a fuel + engine-size question. US cars are also covered by NHTSA's own make/model lists."}
out = ['{', ' "_meta": ' + json.dumps(meta, ensure_ascii=False) + ',', ' "makes": [']
for i, mk in enumerate(makes):
    out.append('  {"make": ' + json.dumps(mk['make'], ensure_ascii=False) + ', "models": [')
    for j, m in enumerate(mk['models']):
        out.append('   ' + json.dumps(m, ensure_ascii=False) + (',' if j < len(mk['models']) - 1 else ''))
    out.append('  ]}' + (',' if i < len(makes) - 1 else ''))
out += [' ]', '}']
open(sys.argv[1], 'w', encoding='utf8').write('\n'.join(out) + '\n')
n = sum(len(m['models']) for m in makes)
print(len(makes), 'makes,', n, 'models,', sum(1 for mk in makes for m in mk['models'] if 'engines' in m), 'with engines')
