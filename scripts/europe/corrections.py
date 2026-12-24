"""What the script can't read right in an alert, checked one by one against the official pages (critics 136-145, 2026-12-24:
https://ec.europa.eu/safety-gate-alerts/screen/webReport/alertDetail/<id>). recalls.py applies it before writing; on its own
(`python3 scripts/europe/corrections.py`) it corrects data/europe/recalls.json as it is. Twice gives the same result.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cars import ROOT, base, pages

# Which cars the alert is about, by fuel. '' = all of them: Takata airbags were hidden from petrol cars because the list of
# models also had a "Q5 Hybrid"; a "DV5R engine" or "urea injector" is a diesel's although the text never says so.
FUEL = {
    'diesel': '''
x057807 64789 132743 10004114 10009566 10010092 10010094 10010100 10010101 10010102 10010490 10011301 10096822
10096825 10096835 10096836 10091438 10091571 10091581 10099068 10097678 10097685 10097689 10097692 10098085 10098428
10098437 10098439 10098441 10098443 10095194 393790 10000029 51094 80745 125459 130475 135887 145183 150091 178969
181030 183207 181404 230690 190449 197881 199046 216381 219407 258493 260381 292015 307364 318980 325049 352375 352460
361534 369538 371940 378258 389765 397536 10000069 10000070 10000968 10001068 10001720 10001761 10002263 10002822
359014 10004622 10007764 10009193 10095197 10095211 10095212 10095213 10095224 10011610 10099444
''',
    'gas': '''
3544 79951 125676 145608 152342 230003 302792 376989 377902 10002106 10002109 10002416 10002417 10003304 10003305
10004466 10092360 193293 x060307 196936 170140 288689 99784 224545 291785 10006180 10010694 10093674 10093675
''',
    'gas,hybrid': '''
10000705 10003968 10094012 10094013 10094016 10098222 10098223 10098234 10098236 10098237 10098238 10098820 10098822
10098823 10092865 10092868 10092870 10092873 10012941 10009928 10009479 10091905 10091908 10097265 10119274 10003480
10003624 10007001
''',
    'ev': '''
10002920 10006282 10003036 10004104 10004279 10012913 10013810 10009050 10093851 10010624 10092576 10006718 10006722
10006791 10005831 10005832 10005833 10093861 10093855 10093864 10119653 10106165 10010137 10020929 10013553
''',
    'hybrid': '''
147663 255022 267359 331502 396280 10001665 10001775 10002423 10093920 10001970 10004267 10004649 10005889 10006026
10005994 10006787 10006789 10006793 10006794 10007112 10007961 10008259 10009234 10011273 10009235 10009564 10009660
10009678 10009679 10009795 10011531 10012325 10049191 10092544 10092581 10093919 10098142 10118998 10011406 10092679
''',
    'ev,hybrid': '''
10003329 10006694 10012266 10095522 10005073
''',
    '': '''
10008410 10010078 10010082 10010083 203338 10013403 10093922 124127 10004202 53017 171505 10000301 10004702 10006657
355023 10091694 10013056
''',
    'gas,diesel': '''
10013816 261703
''',
}
# Build years: "2008 II 5.01.2024 - 10.01.2026" is a Peugeot 2008 built from 2024, not cars from 2008 on.
# id: first year, last year, last year stretched to the next one for cars built after June.
YEARS = {
    '196936': (2015, 2015, 2016),
    '230668': (2016, 2016, 2016),
    '256256': (2016, 2016, 2017),
    '258468': (2016, 2016, 2017),
    '295317': (2017, 2017, 2018),
    '389089': (2016, 2018, 2018),
    '389165': (2013, 2016, 2016),
    '10003153': (2019, 2020, 2021),
    '10004249': (2014, 2018, 2019),
    '10005129': (2017, 2019, 2020),
    '10010092': (2019, 2022, 2023),
    '10091438': (2022, 2022, 2023),
    '10091759': (2023, 2024, 2024),
    '10092975': (2022, 2023, 2024),
    '10093861': (2022, 2023, 2023),
    '10094283': (2024, 2024, 2024),
    '10095211': (2017, 2023, 2023),
    '10095424': (2022, 2025, 2025),
    '10095815': (2016, 2024, 2024),
    '10098238': (2023, 2026, 2026),
    '10098823': (2026, 2026, 2026),
    '10000006': (2019, 2019, 2019),
    '10001177': (2019, 2019, 2020),
    '10011544': (2023, 2023, 2024),
    '114997': (2011, 2012, 2013),
}
# The headline of the wrong part.
PART = {'10001970': 'hv_battery', '10012913': 'hv_battery', '10106165': 'hv_battery', '226470': 'airbag_passenger', '181911': 'wiring'}

# The official Romanian text is a machine translation of the English one: an airbag that "is deployed" became one that "is
# installed", a wishbone a "bone", a brake booster a "detonator", a car that may roll away one that may turn over (critic 146).
# (what the English says, the wrong Romanian, the right one). Only where the English text proves it.
RULES_RO = [
    (r'deploy', r'\b(instalat|desfășurat)(ă|e|)\b', r'declanșat\2'), (r'deploy', r'\bse (?:desfășoară|instalează)\b', 'se declanșează'),
    (r'deploy', r'\binstalare(a|)\b', r'declanșare\1'), (r'deploy', r'\binstalării\b', 'declanșării'), (r'deploy', r'\bdesfășurare(a|)\b', r'declanșare\1'),
    (r'deploy', r'\bdesfășurării\b', 'declanșării'), (r'deploy', r'\bdesfășoare\b', 'declanșeze'), (r'deploy', r'\bdesfășura\b', 'declanșa'),
    (r'(?:air ?bag|restraint|pre-?tensioner).*(?:(?:may|might|could) not|can fail to|may fail to)|(?:(?:may|might|could) not|can fail to|may fail to).*(?:air ?bag|restraint|pre-?tensioner)', r'\bnu (?:se )?(?:poate|pot) (?:fi )?(?:declanșat[ăe]?|declanșa|activat[ăe]?|activa)\b', 's-ar putea să nu se declanșeze'),
    (r'booster', r'\b(pe|la|din|în|cu) detonatorul de frână', r'\1 servofrână'), (r'booster', r'detonatorul de frână', 'servofrâna'),
    (r'wishbone', r'\b(?:osului|de os)\b', 'brațului de suspensie'),
    (r'timing belt|camshaft drive belt', r'\bcentura (de (?:cronometrare|sincronizare|temporizare|timp)|de antrenare a arborelui cu came)\b', 'cureaua de distribuție'),
    (r'timing belt', r'\bcenturii de (?:cronometrare|sincronizare|temporizare)\b', 'curelei de distribuție'),
    (r'timing belt', r'\bCentura de temporizare\b', 'Cureaua de distribuție'), (r'tensioner|belt tension', r'\b(în|a) centur(?:ă|ii)\b', lambda m: 'în curea' if m[1] == 'în' else 'a curelei'),
    (r'harness', r'\bhamul\b', 'cablajul'), (r'harness', r'\bhamului\b', 'cablajului'), (r'harness', r'\bhamurilor\b', 'cablajelor'), (r'harness', r'\bham\b', 'cablaj'),
    (r'(?:ground|earth)(?:ing)? (?:connection|cable|strap|wire|point|connector|contact|line|lead|fault)|defective ground', r'\b(la|de) sol\b', r'\1 masă'),
]
# Whole texts that left the danger out or can't be understood.
TEXTS_RO = {
    '225851': 'Servofrâna nu lucrează cum trebuie: pedala se apasă mai greu, iar distanța de frânare poate fi mai lungă.',
    '213599': 'La unele mașini diesel, furtunurile de combustibil de sub capotă sunt așezate greșit și se pot roade.',
    '213769': 'La unele mașini diesel, furtunurile de combustibil de sub capotă sunt așezate greșit și se pot roade.',
    '306159': 'Motorul se poate supraîncălzi. Baia de ulei se poate sparge, iar uleiul curge pe drum.',
    '245809': 'Cutia automată poate retrograda singură din cauza unui semnal greșit de la senzorul de turație. Roțile se pot bloca sau pot aluneca până când mașina încetinește.',
    '10007042': 'Este posibil ca maneta de schimbare (cutia de viteze) să fi fost asamblată incorect și să nu blocheze bine treptele. Mașina poate pleca singură din loc, crescând riscul unui accident.',
    '10005797': 'Geometria greșită a punții spate uzează repede și neuniform anvelopele din spate. O anvelopă uzată până la inserție poate pierde brusc aerul.',
    '10003369': 'Unitatea de comandă a luminilor din stânga spate se poate defecta din cauza vibrațiilor. Lampa de marșarier din stânga ar putea rămâne aprinsă tot timpul.',
    'x051109': 'La unele mașini, bucșele de reglaj ale saboților de frână din spate se pot rupe când se trage frâna de mână, fiindcă au peretele prea subțire.',
    '10003156': 'Din cauza unei erori de fabricație, este posibil ca inelul de siguranță al fuliei de la sistemul de direcție să nu fie fixat complet.',
    '135029': 'Cureaua de accesorii e dintr-un material nepotrivit, iar fulia se poate uza oblic. Cureaua se poate deteriora și poate ieși de pe fulie.',
    '386603': 'Cureaua arborelui cu came s-ar putea să nu fie destul de rezistentă. Se poate rupe sau se pot slăbi șuruburile variatorului, iar uleiul poate curge pe drum, un risc pentru mașinile din spate.',
}
WORDS_RO = {
    '359014': [('releului de priză strălucitoare', 'releului bujiilor incandescente')], '369144': [('Unitatea de comandă portabilă', 'Comanda manuală')],
    '383404': [('se poate răsturna', 'poate pleca singur din loc')], '10002992': [('poate porni și răsturna accidental', 'poate porni din greșeală și pleca singur din loc')],
    '375160': [('airbagurile laterale pentru pasageri', 'airbagul pasagerului')], '375444': [('airbagurile laterale pentru pasageri', 'airbagul pasagerului')],
    '284478': [('În cazul detașării', 'La declanșare')], '10002339': [('următorul trafic', 'mașinile din spate')],
    '360990': [('la osul axului față', 'la brațul de suspensie din față')], 'x067409': [('fixează centura', 'fixează capacul curelei')],
}

def keep_case(found, right):
    return right[0].upper() + right[1:] if found[0].isupper() else right

def romanian(recall_id, recall):
    text = recall.get('ro')
    if not text: return
    text = TEXTS_RO.get(recall_id, text)
    for wrong, right in WORDS_RO.get(recall_id, []): text = text.replace(wrong, right)
    for said, wrong, right in RULES_RO:
        if not re.search(said, recall['en'], re.I) or (said == 'deploy' and re.search(r'install|fitted|mounted|spoiler', recall['en'], re.I)): continue
        text = re.sub(wrong, lambda m: keep_case(m[0], right(m) if callable(right) else m.expand(right)), text, flags=re.I)
    recall['ro'] = text

def fix(recalls, cars):
    """`cars`: (page id, model) -> set of alert ids, as in recalls.py."""
    for fuel, ids in FUEL.items():
        for i in ids.split():
            if i not in recalls: continue
            recalls[i].pop('fuel', None)
            if fuel: recalls[i]['fuel'] = fuel.split(',')
    for i, (first, final, last) in YEARS.items():
        if i in recalls: recalls[i].update({'from': first, 'to': final, 'last': last})
    for i, part in PART.items():
        if i in recalls: recalls[i]['part'] = part
    for i, r in recalls.items(): romanian(i, r)
    # Cars that weren't built any more, or not yet, when it happened.
    built = {}
    for p in pages(): built.setdefault((p['id'], base(p['model'])), []).append((p['y0'], p['y1']))
    for car, ids in cars.items():
        for i in [i for i in ids if i in YEARS]:
            if not any(a <= recalls[i]['last'] and b >= recalls[i]['from'] for a, b in built.get(car, [])): ids.discard(i)

def main():
    path = os.path.join(ROOT, 'data/europe/recalls.json'); data = json.load(open(path, encoding='utf8'))
    cars = {tuple([k.split('|')[0], base(k.split('|')[1])]): set(v) for k, v in data['cars'].items() if isinstance(v, list)}
    fix(data['recalls'], cars)
    out = {}
    for k, v in data['cars'].items():
        if isinstance(v, str): out[k] = v; continue
        left = [i for i in v if i in cars[(k.split('|')[0], base(k.split('|')[1]))]]
        if left: out[k] = sorted(left, key=lambda i: (-data['recalls'][i]['to'], -int(''.join(c for c in i if c.isdigit()))))
    out = {k: v for k, v in out.items() if isinstance(v, list) or v in out}
    used = {i for v in out.values() if isinstance(v, list) for i in v}
    recalls = {i: r for i, r in data['recalls'].items() if i in used}
    line = lambda k, v: f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}'
    with open(path, 'w', encoding='utf8') as f:
        f.write('{\n "_meta": ' + json.dumps(data['_meta']) + ',\n "recalls": {\n' + ',\n'.join(line(k, v) for k, v in recalls.items()))
        f.write('\n },\n "cars": {\n' + ',\n'.join(line(k, v) for k, v in out.items()) + '\n }\n}\n')
    print(len(data['recalls']), '->', len(recalls), 'recalls,', len(data['cars']), '->', len(out), 'cars')

if __name__ == '__main__': main()
