"""Our car names -> the names official European sources use. Shared by the scripts in this folder."""
import glob, json, re, unicodedata, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')

def norm(s):
    s = unicodedata.normalize('NFD', s or '')
    return re.sub(r'[^A-Z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn').upper())

# Several makes in one of our fields, and the other names sources use for a make.
MAKES = {
    'OPEL': ['VAUXHALL', 'OPEL', 'OPELVAUXHALL', 'VAUXHALLOPEL'], 'OPELVAUXHALL': ['VAUXHALL', 'OPEL', 'OPELVAUXHALL', 'VAUXHALLOPEL'],
    'VAUXHALL': ['VAUXHALL', 'OPEL', 'OPELVAUXHALL'], 'VOLKSWAGEN': ['VOLKSWAGEN', 'VW', 'VOLKSWAGENVW', 'VWVOLKSWAGEN'],
    'MERCEDESBENZ': ['MERCEDESBENZ', 'MERCEDES', 'MERCEDESAMG'], 'DS': ['DS', 'DSAUTOMOBILES', 'CITROEN'], 'CUPRA': ['CUPRA', 'SEAT'],
    'KGM': ['KGM', 'SSANGYONG'], 'HYUNDAIKIA': ['HYUNDAI', 'KIA'], 'MINI': ['MINI', 'BMW', 'BMWMINI'], 'LANDROVER': ['LANDROVER', 'JAGUARLANDROVER'],
    'JAGUAR': ['JAGUAR', 'JAGUARLANDROVER'], 'RAM': ['RAM', 'DODGE'],
}
makes = lambda make: MAKES.get(norm(make), [norm(make)])

BODY = r'\b(Variant|Estate|Combi|Touring|Avant|Sportwagen|SportWagen|Kombi|Break|SW|Tourer|Sports Tourer|Sportback|Limousine|Sedan|Saloon|Hatchback|Coupe|Coupé|Cabrio|Cabriolet|Convertible|Roadster|Grandtour|Sport Tourer|Sportswagon|Weekend|Wagon|Gran Turismo|Shooting Brake|All-Terrain|Allroad|Alltrack|Cross|Stepway|MCV|Karavan|Turnier|Turnaround|5-door|3-door)\b'

def base(model):
    """"Golf Variant" -> "Golf"; the sources don't tell the bodies apart."""
    # A 2 Series Gran Coupe, Active Tourer or Gran Tourer is another car than the 2 Series coupe; other Gran Coupes aren't.
    if model.startswith('2 Series '): return model
    b = re.sub(r'\s+', ' ', re.sub(BODY, ' ', model.replace('Gran Coupe', ' '))).strip()
    return b or model

def pages():
    """Every page and every car on it: (page id, make, model, generation, from, to, fuels)."""
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'data/models/*.json'))):
        d = json.load(open(f, encoding='utf8'))
        for m in d['models'] if isinstance(d, dict) else d:
            for n in m.get('names') or [m]:
                out.append(dict(id=m['id'], make=n['make'], model=n['model'], gen=n['generation'], y0=n['years'][0], y1=n['years'][1], markets=m['markets']))
    return out

# How sources write a model that we call something else: (make, pattern on the source's name) -> our base name.
ALIASES = [
    # "218" is the 2 Series coupe and the Active Tourer, two different cars: left out on purpose.
    ('BMW', r'^M?([13-8])\d\d(?:[A-Z]{1,3})?\b(?! ?(?:GT|GRAN))', r'\1 Series'), ('BMW', r'^([1-8])ER\b', r'\1 Series'),
    ('BMW', r'^([13-8])[- ]?SERIES\b', r'\1 Series'), ('BMW', r'^I([3-8])\b', r'i\1'),
    ('MERCEDESBENZ', r'^(A|B|C|E|G|M|R|S|T|V|X)(?:[- ]?(?:CLASS|KLASSE)|(?: ?\d{2,3}\b.*)|)$', r'\1-Class'),
    ('MERCEDESBENZ', r'^ML\b.*', 'M-Class'), ('MERCEDESBENZ', r'^(CLA|CLS|CLK|CLC|GLA|GLB|GLC|GLE|GLK|GLS|SLK|SLC|SL|CL|GL)(?:[- ]?(?:CLASS|KLASSE))?(?: ?\d{2,3}\b.*)?$', r'\1'),
    ('CITROEN', r'^(?:GRAND )?C4 (?:GRAND )?(?:PICASSO|SPACETOURER).*', 'C4 Picasso'), ('CITROEN', r'^DISPATCH.*', 'Jumpy'), ('CITROEN', r'^RELAY.*', 'Jumper'),
    ('CITROEN', r'^DS ?([345])\b.*', r'DS\1'), ('FORD', r'^FOCUS C-?MAX.*', 'C-Max'), ('FORD', r'^GRAND C-?MAX.*', 'C-Max'), ('RENAULT', r'^MEGANE SCENIC.*', 'Scenic'), ('RENAULT', r'^GRAND MODUS.*', 'Modus'),
    ('MITSUBISHI', r'^SHOGUN SPORT.*', 'Pajero Sport'), ('MITSUBISHI', r'^SHOGUN PININ.*', 'Pajero Pinin'), ('MITSUBISHI', r'^SHOGUN.*', 'Pajero'),
    ('LEXUS', r'^(IS|RX|CT|GS|LS|NX|UX|ES|LC|RC|LBX)\s?\d.*', r'\1'), ('VAUXHALL', r'^CORSAVAN.*', 'Corsa'), ('VAUXHALL', r'^ASTRAVAN.*', 'Astra'),
('MINI', r'^MINI \(R60\)|^COUNTRYMAN.*', 'Countryman'), ('MINI', r'^MINI \(R57\)', 'Cooper Convertible'), ('MINI', r'^MINI \(R5[89]\)|^MINI \(R55\)', '-'),
    ('MINI', r'^(?:MINI )?(?:COOPER|ONE|JOHN COOPER|MINI|FIRST|HATCH)\b(?!.*(?:CLUBMAN|COUNTRYMAN|PACEMAN|COUPE|ROADSTER|CABRIO|CONVERTIBLE|ELECTRIC)).*', 'Cooper Hatch'),
    ('LANDROVER', r'^R(?:ANGE)? ROVER EVOQUE.*', 'Range Rover Evoque'), ('LANDROVER', r'^R(?:ANGE)? ROVER SP(?:OR|R)T.*', 'Range Rover Sport'), ('LANDROVER', r'^R(?:ANGE)? ROVER VELAR.*', 'Range Rover Velar'),
    ('LANDROVER', r'^DISCOVERY SP(?:OR)?T.*', 'Discovery Sport'), ('FIAT', r'^GRAND PUNTO.*', 'Grande Punto'), ('BMW', r'^2\d\d.*', '-'),
    ('SMART', r'^CITY.*', 'Fortwo'), ('TOYOTA', r'^PRIUS (?:PLUS|\+).*', 'Prius+'), ('VOLKSWAGEN', r'^ID ?\.? ?(\d).*', r'ID.\1'), ('OPEL', r'^GRANDLAND.*', 'Grandland'), ('OPEL', r'^CROSSLAND.*', 'Crossland'),
    ('ALFAROMEO', r'^ALFA (\d{3}).*', r'\1'), ('HYUNDAI', r'^I800.*', 'H-1'),
]
# Words after a model name that make it another car we don't mean ("Focus C-Max", "Transit Connect", "Golf Plus").
OTHER_CAR = {'PLUS', 'SV', 'PICASSO', 'CONNECT', 'COURIER', 'CUSTOM', 'CMAX', 'CACTUS', 'SCENIC', 'SPORTSVAN', 'ALLSPACE', 'CITY', 'VERSO', 'CROSS', 'TOURNEO', 'TOURIST', 'CC', 'AIRCROSS', 'VAN'}

class Names:
    """Finds which of our car names a source's (make, model) means: the longest of our names it starts with."""
    def __init__(self):
        import collections
        self.by = collections.defaultdict(dict)
        for p in pages():
            for mk in makes(p['make']):
                for m in {p['model'], base(p['model'])}:
                    self.by[mk].setdefault(norm(m), base(p['model']))
                    # "Mazda3", "MG ZS": the sources leave the make out.
                    if norm(m).startswith(mk) and norm(m) != mk: self.by[mk].setdefault(norm(m)[len(mk):], base(p['model']))

    def find(self, make, model, strict=True):
        mk = norm(re.sub(r'\(.*?\)', '', make)); s = re.sub(r'\s+', ' ', model.upper().strip())
        names = self.by.get(mk)
        if not names: return None
        for a_mk, pat, to in ALIASES:
            if a_mk in (mk, *makes(mk)) or mk in makes(a_mk):
                m = re.match(pat, s)
                if m:
                    if to == '-': return None
                    t = norm(m.expand(to))
                    if t in names: return names[t]
        words = s.split(' ')
        for n in range(len(words), 0, -1):
            t = norm(''.join(words[:n]))
            if t in names:
                rest = words[n:]
                if strict and rest and norm(rest[0]) in OTHER_CAR: return None
                return names[t]
        return None
