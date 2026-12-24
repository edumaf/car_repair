"""EU Safety Gate weekly reports (European Commission, reuse allowed with the source named) -> data/europe/recalls.json

Usage: python3 -I recalls.py <folder with English xml> <folder with Romanian xml>. See README.md.
Careful on purpose: an alert is used only when it names the model, gives build dates, and those dates belong clearly to
one generation. Anything unsure is left out.
"""
import collections, glob, html, json, os, re, sys
import xml.etree.ElementTree as ET
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cars import ROOT, Names, base, makes, norm, pages
import corrections
from recall_titles import part as part_of, risk as risk_of

PRODUCT = re.compile(r'\bcars?\b|\bvans?\b|commercial|pick-?up|\bsuv\b|^vehicles?$|minibus|off-?road', re.I)
NOT_OURS = re.compile(r'motor-?cycle|moped|camper|motor-?home|trailer|lorr|truck|bus\b|tractor|quad|toy|child|charg|tyre|accessor|spare', re.I)
MONTHS = 'january february march april may june july august september october november december'.split()

FUEL = [('ev,hybrid', r'high-?voltage batter|traction batter|plug-?in|hybrid'), ('diesel', r'\bdiesel|\bHDI\b|\bTDI\b|\bCDI\b|adblue|\bDPF\b'), ('gas', r'petrol engine|gasoline engine|\bTSI\b|\bTFSI\b')]
BOILER = re.compile(r'(?:The|This) (?:product|vehicle|car)s? (?:does|do) not (?:comply|meet|conform)[^.]*\.?.*|(?:Produsul|Vehiculul|Prin urmare, produsul|Acest produs) nu (?:este conform|respectă|îndeplinește|corespunde)[^.]*\.?.*', re.S)

def clean(s):
    s = html.unescape(html.unescape(s or '')); s = re.sub(r'[&+]?\s?#1[03];', ' ', s)
    s = re.sub(r'^\s*null\b', '', s); s = re.sub(r'\s+', ' ', s).strip()
    s = BOILER.sub('', s).strip()
    s = re.sub(r'^(?:The|This) product poses a (?:serious )?risk of (?:injur(?:y|ies)|fire|injur(?:y|ies) and fire|fire and injur(?:y|ies)),? because(?: of)?,?\s*(?:on |of )?', '', s, flags=re.I)
    s = re.sub(r'^Produsul prezintă un risc (?:grav )?de (?:rănire|vătămare|vătămări|incendiu|leziuni)[^,.]{0,25},? (?:deoarece|pentru că|întrucât),?\s*', '', s, flags=re.I)
    s = re.sub(r'([a-zăâîșț)])\.([A-ZĂÂÎȘȚ][a-zăâîșț])', r'\1. \2', s)
    return s

# The Commission's Romanian is a machine translation. These are its repeated wrong words for car parts.
RO_FIX = [
    (r'(?:tijei|tija|tijele|tijelor) de cravată', 'capul de bară'), (r'\bcravat[ăa]\b', 'capul de bară'), (r'\b[Uu]mflatorul(?:ui)? (?=airbag)', 'generatorul de gaz al '), (r'\bumflatorul\b', 'generatorul de gaz'), (r'\bumflatorului\b', 'generatorului de gaz'),
    (r'\bUmflatorul\b', 'Generatorul de gaz'), (r'(în cazul|în caz de|la|în timpul) instal(?:ării|area|are) airbag', r'\1 declanșării airbag'), (r'se (poate|pot) instala (incorect|corect)', r'se \1 declanșa \2'), (r'transmisi(?:ei|a) de cârmă', 'casetei de direcție'), (r'șasiului de direcție', 'casetei de direcție'),
]
def fix_ro(s):
    for a, b in RO_FIX: s = re.sub(a, b, s)
    return s

def short(s, limit=230):
    """Whole sentences only, up to the limit; the first sentence always stays."""
    out = ''
    for part in re.findall(r'.+?(?:[.!?](?=\s|$)|$)', s):
        if out and len(out) + len(part) > limit: break
        out += part
    out = out.strip()
    if len(out) > 420: out = out[:417].rsplit(' ', 1)[0] + '…'
    return out[:1].upper() + out[1:]

def years(text, published, brand=''):
    """(first, last) build year with the last one stretched to the next year for cars built after June; None = unknown.
    A bare 2008 next to a Peugeot is the car, not the year ("2008 II 5.01.2024 - 10.01.2026")."""
    t = html.unescape(text or '').replace('\xa0', ' '); t = re.sub(r'\b[A-Z0-9]*\d[A-Z0-9]*[A-Z][A-Z0-9]{5,}\b|\*\S+', ' ', t)
    pts = []
    def add(y, m):
        y = int(y); y += 2000 if y < 40 else 1900 if y < 100 else 0
        if 1985 <= y <= published + 1 and 1 <= m <= 12: pts.append((y, m))
    # The same sign twice: "3 - 6.04.2023" (a Mazda3) isn't the 3rd of June 2004.
    t = re.sub(r'\b(\d{1,2})\s?(?:([./-])\s?(\d{1,2})\s?\2)\s?(\d{4}|\d{2})\b', lambda m: (add(m[4], int(m[3]) if int(m[3]) <= 12 else int(m[1])), ' ')[1], t)
    t = re.sub(r'\b(\d{4})[/-](\d{1,2})[/-]\d{1,2}\b', lambda m: (add(m[1], int(m[2])), ' ')[1], t)
    t = re.sub(r'\b(\d{1,2})[./](\d{4})\b', lambda m: (add(m[2], int(m[1])), ' ')[1], t)
    mon = '|'.join(MONTHS) + '|' + '|'.join(x[:3] for x in MONTHS) + '|sept'
    t = re.sub(rf'\b({mon})\b\.?,?\s*(?:of )?(\d{{4}})\b', lambda m: (add(m[2], [x[:3] for x in MONTHS].index(m[1].lower()[:3]) + 1), ' ')[1], t, flags=re.I)
    if 'peugeot' in brand.lower(): t = re.sub(r'\b2008\b(?!\s*(?:model|MY))', ' ', t)
    for m in re.finditer(r'(?<![\d.])((?:19|20)\d{2})(?![\d.]\d)', t): pts.append((int(m[1]), 0)) if 1985 <= int(m[1]) <= published + 1 else None
    if not pts: return None
    lo, hi = min(pts), max(pts, key=lambda p: (p[0], p[1] or 12))
    if len(set(pts)) == 1:
        if re.search(r'\b(until|up to|before|prior to|till|to the end)\b', text, re.I): return None, hi[0]
        if re.search(r'\b(since|from|after|onwards|as of)\b', text, re.I): return lo[0], max(lo[0], published)
    return lo[0], hi[0], hi[0] + (1 if hi[1] >= 7 else 0)

ROMAN = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8}
def hinted(cands, part, types, model):
    """The generations the alert names itself ("Clio IV", "Golf VII", "W205", "F30"), or None when it names none."""
    words = set(re.findall(r'[A-Z0-9]+', (part + ' ' + types).upper())); found = set()
    nums = {ROMAN[w] for w in re.findall(r'\b(VIII|VII|VI|IV|V|III|II|I)\b', part.upper())} | {int(x) for x in re.findall(r'\bMK ?(\d)\b', part.upper())}
    nums |= {ROMAN[w] for w in re.findall(rf'\b{re.escape(model.upper())}[ -](VIII|VII|VI|IV|V|III|II|I)\b', types.upper())}
    letters = set(re.findall(rf'\b{re.escape(model.upper())}[ -]([A-L])\b', (part + ' ' + types).upper()))
    for p in cands:
        g = p['gen'].upper(); codes = {c for c in re.findall(r'[A-Z0-9]+', g) if re.search(r'\d', c) and re.search(r'[A-Z]', c) and len(c) >= 2 and not re.match(r'\d(ST|ND|RD|TH)$', c)}
        n = {int(x) for x in re.findall(r'MK ?(\d)', g)} | {int(x) for x in re.findall(r'\b(\d)(?:ST|ND|RD|TH) ', g)}
        mb = {c[1:] for c in codes if re.match(r'[WSCRVXAN]\d{3}$', c)}
        if codes & words or mb & words or (nums and n & nums) or (letters and g in letters): found.add(p['id'])
    return found or None

def read(folder, keys):
    for f in glob.glob(os.path.join(folder, '*.xml')):
        try: root = ET.parse(f).getroot()
        except ET.ParseError: print('unreadable', f); continue
        for n in root.iter('notifications'): yield {k: (n.findtext(k) or '').strip() for k in keys}

num = lambda i: int(re.sub(r'\D', '', i))

def main(en, ro):
    names = Names(); by_name = collections.defaultdict(list); show = collections.defaultdict(set)
    for p in pages():
        b = base(p['model']); show[(p['id'], b)].add(p['model'])
        for mk in makes(p['make']): by_name[(mk, b)].append({**p, 'base': b})
    ro_text = {x['caseNumber']: x['danger'] for x in read(ro, ['caseNumber', 'danger'])}
    recalls, cars, why, seen = {}, collections.defaultdict(set), collections.Counter(), set()
    for x in read(en, ['caseNumber', 'category', 'product', 'brand', 'name', 'type_numberOfModel', 'danger', 'productionDates', 'description', 'publicationDate', 'reference']):
        if x['caseNumber'] in seen or 'vehicle' not in x['category'].lower() or not PRODUCT.search(x['product']) or NOT_OURS.search(x['product']): continue
        seen.add(x['caseNumber']); why['alerts'] += 1
        text = clean(x['danger']); pub = int(x['publicationDate'][-4:])
        if not text: why['no text'] += 1; continue
        span = years(x['productionDates'], pub, x['brand']) or years(' '.join(re.findall(r'(?:produc|manufactur|built|made|model ?years?|MY\b)[^.]{0,120}|\d{4}[^.]{0,30}model ?year', x['description'], re.I)), pub, x['brand'])
        if not span: why['no build dates'] += 1; continue
        lo, hi = span[0], span[1]; last = span[2] if len(span) > 2 else hi
        hits = set()
        brands = [b for b in re.split(r'\s*[,;/&]\s*|\s+and\s+|\s+-\s+', html.unescape(x['brand'])) if b.strip()] or ['']
        title = html.unescape(x['name'])
        # Older alerts keep the model in another field.
        if not title or re.search(r'various|see ', title, re.I): title = re.sub(r'\b(?:models?|types?|commercial designations?)\b\s*:?|\d\)|\d\.\s|:-', ',', html.unescape(x['type_numberOfModel']), flags=re.I)
        for part in re.split(r'\s*[,;:/&\n()–]\s*|\s+and\s+|\s+or\s+|\s+-\s*|\s+with\s+', title):
            part = part.strip(' .'); 
            if not part: continue
            for br in brands + ([part.split(' ')[0]] if ' ' in part else []):
                mk = norm(br); rest = re.sub(rf'^{re.escape(br)}[\s-]+', '', part, flags=re.I)
                rest = re.sub(r'^(?:AMG|MERCEDES(?:-BENZ)?)\s+', '', rest, flags=re.I) if norm(br).startswith('MERCEDES') else re.sub(r'^SERIES\s+(\d)', r'\1 Series', rest, flags=re.I)
                mk = {'VW': 'VOLKSWAGEN', 'MERCEDES': 'MERCEDESBENZ', 'MERCEDESBENZAG': 'MERCEDESBENZ', 'BMWAG': 'BMW', 'VOLKSWAGENAG': 'VOLKSWAGEN', 'DSAUTOMOBILES': 'DS', 'MCLAREN': 'MCLAREN'}.get(mk, mk)
                nm = names.find(mk, re.sub(r'^(?:NEW|ALL-NEW|THE)\s+', '', rest, flags=re.I))
                if not nm: continue
                cands = {p['id']: p for p in by_name[(mk, nm)]}; all_c = list(by_name[(mk, nm)])
                hint = hinted(all_c, part, x['type_numberOfModel'], nm)
                start = lo if lo is not None else hi
                over = [p for p in all_c if p['y0'] <= hi and p['y1'] >= start]
                if hint: over = [p for p in over if p['id'] in hint]
                for p in over:
                    others = [o for o in all_c if o['id'] != p['id']]
                    own = any(p['y0'] <= y <= p['y1'] and not any(o['y0'] <= y <= o['y1'] for o in others) for y in range(start, hi + 1))
                    if hint or own or not others: hits.add((p['id'], nm))
                    else: why['between two generations'] += 1
        if not hits: why['no page of ours'] += 1; continue
        why['used'] += 1
        # A fuel only when every model in the name has it, or the text says so: "Q5, Q5 Hybrid" is about petrol cars too.
        models = [m for m in re.split(r'[,;/&]|\band\b', x['name']) if m.strip()] or ['']
        text_ = re.sub(r'plug-?in (?:contact|connector|coupling|connection)|hybrid electronic control|hybrid[”"’]? type', '', text, flags=re.I)
        what = part_of(text)
        fuel = next((f for f, r in FUEL if all(re.search(r, m, re.I) for m in models) or re.search(r, text_, re.I)), None)
        rid = x['reference'].rstrip('/').split('/')[-1]
        # Old alerts without a page of their own ("/-11433") get no link in the app.
        if not rid.isdigit(): rid = 'x' + re.sub(r'\D', '', x['caseNumber'])
        r = {'from': lo, 'to': hi, 'last': min(last, hi + 1), 'part': what, 'risk': risk_of(text, what), 'published': pub, 'en': short(text), 'ro': short(fix_ro(clean(ro_text.get(x['caseNumber'], '')))) or None}
        if fuel: r['fuel'] = fuel.split(',')
        recalls[rid] = r
        for h in hits: cars[h].add(rid)
    corrections.fix(recalls, cars)
    # The same recall is often published twice (another country or a correction): keep the newest one.
    def key(i): r = recalls[i]; return (norm(r['en'])[:90], r['from'], r['to'])
    out_cars = {}
    for (pid, nm), ids in sorted(cars.items()):
        best = {}
        for i in sorted(ids, key=num): best[key(i)] = i
        ids = sorted(best.values(), key=lambda i: (-(recalls[i]['to']), -num(i)))
        main_name = sorted(show[(pid, nm)], key=lambda m: (m != nm, m))[0]
        out_cars[f'{pid}|{main_name}'] = ids
        for other in sorted(show[(pid, nm)] - {main_name}): out_cars[f'{pid}|{other}'] = f'{pid}|{main_name}'
    used = {i for v in out_cars.values() if isinstance(v, list) for i in v}
    recalls = {i: recalls[i] for i in sorted(used, key=num)}
    path = os.path.join(ROOT, 'data/europe/recalls.json'); os.makedirs(os.path.dirname(path), exist_ok=True)
    line = lambda k, v: f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}'
    meta = {'source': 'European Commission, Safety Gate (EU rapid alert system for dangerous products)', 'from': 2005, 'to': max(r['published'] for r in recalls.values())}
    with open(path, 'w', encoding='utf8') as f:
        f.write('{\n "_meta": ' + json.dumps(meta) + ',\n "recalls": {\n' + ',\n'.join(line(k, v) for k, v in recalls.items()))
        f.write('\n },\n "cars": {\n' + ',\n'.join(line(k, v) for k, v in out_cars.items()) + '\n }\n}\n')
    print(dict(why)); print(len(recalls), 'recalls,', len(out_cars), 'cars,', os.path.getsize(path), 'bytes', 'no RO', sum(not r['ro'] for r in recalls.values()))

if __name__ == '__main__': main(*sys.argv[1:3])
