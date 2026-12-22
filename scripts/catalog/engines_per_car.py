"""Which engines and faults each car on a shared page really has. Run third, after generations_2026.py and
generations_classic.py (idempotent, from the repo root):

  python3 scripts/catalog/engines_per_car.py

A page can cover several cars (VW up! / Skoda Citigo). They share most engines, not all: a Citigo was never an e-up!,
a Tacoma never had a diesel. ONLY lists the engines per car, CARS the faults that belong to one of the cars, and
NOT_ON the gearbox and engine faults an electric or hybrid version can't have. AI-drafted; the mechanic checks it.
"""

import copy
import json

FILES = [f"data/models/{f}.json" for f in ("asia_us", "ford_german", "french_opel", "vw_group", "classic")]


def eng(id_, name, fuel, years=None):
    return {"id": id_, "name": name, "fuel": fuel, **({"years": years} if years else {})}


# Engines the page didn't have: page -> [(after which engine id, engine)].
ADD = {
    "nissan_qashqai_j11": [("dci16", eng("mr20us", "2.0 (US, 141 hp)", "gas"))],
    "toyota_hilux_7": [("petrol", eng("petrol_hilux", "2.7/4.0 petrol", "gas"))],
    "kia_rio_picanto_2017": [("mpi12", eng("mpi16", "1.4/1.6 MPI (100-130 hp)", "gas"))],
    "subaru_impreza_gt": [
        ("fb20", eng("fb25", "2.5 boxer (US, 182 hp)", "gas", [2021, 2023])),
        ("ebox", eng("phev", "2.0 plug-in hybrid (US, 148 hp)", "hybrid", [2019, 2023])),
    ],
    "ford_focus_3": [("tdci20", eng("cmax_hybrid", "2.0 hybrid / Energi plug-in (US, 188 hp)", "hybrid", [2012, 2018]))],
    "bmw_x1_f48": [("phev", eng("phev225", "225xe plug-in hybrid (224 hp)", "hybrid", [2015, 2021]))],
    "renault_kangoo_2": [("k4m16", eng("tce12", "1.2 TCe (114 hp)", "gas", [2012, 2021]))],
    "vw_up": [("eup", eng("citigo_ev", "Electric (83 hp)", "ev", [2019, 2021]))],
    "audi_a6_c5": [("v6", eng("v6t", "2.7 biturbo V6 (230-250 hp)", "gas", [1999, 2004]))],
    "fiat_500": [("fire14", eng("fire10", "1.0 mild hybrid (70 hp)", "gas", [2020, 2024]))],
    "peugeot_208_2": [("puretech", eng("hybrid48", "1.2 Hybrid (100-145 hp, 48 V)", "hybrid", [2023, 2026]))],
    "opel_corsa_f": [("puretech", eng("hybrid48", "1.2 Hybrid (100-145 hp, 48 V)", "hybrid", [2023, 2026]))],
}

# Engine names that only read right for the page's first car.
RENAME = {
    ("toyota_hilux_7", "petrol"): "2.7/4.0 petrol",
    ("toyota_corolla_e150", "hybrid"): "1.8 hybrid (136 hp)",
    ("hyundai_sonata_yf", "crdi"): "1.7 CRDi",
    ("hyundai_sonata_lf", "crdi"): "1.7 CRDi (141 hp)",
    ("kia_rio_picanto_2017", "crdi"): "1.4 CRDi (77-90 hp)",
    ("citroen_c3_2", "thp"): "1.6 THP",
    ("citroen_berlingo_3", "ev"): "Electric (136 hp)",
    ("mb_a_w169", "m266"): "150/170/200 petrol (95-193 hp)",
    ("mb_a_w169", "om640"): "160/180/200 CDI (82-140 hp)",
    ("mb_a_w176", "m270"): "160-250 petrol (1.6/2.0)",
    ("mb_a_w176", "om607"): "160-180 CDI / d (1.5, Renault)",
    ("mb_a_w176", "om651"): "200-220 CDI / d (2.1)",
    ("mb_a_w177", "m282"): "160/180/200 1.3 (109-163 hp)",
    ("mb_a_w177", "m260"): "220/250 2.0 (190-224 hp)",
    ("mb_a_w177", "om608"): "180 d 1.5 (116 hp)",
    ("mb_a_w177", "om654"): "200 d/220 d 2.0 (150-190 hp)",
    ("mb_a_w177", "phev"): "250 e plug-in hybrid (218 hp)",
    ("mb_ml_w164", "cdi30"): "280/320/350 CDI V6",
    ("mb_ml_w164", "v6"): "350 V6 petrol",
    ("mb_ml_w164", "v8"): "450/500/550 V8",
    ("mb_ml_w166", "cdi22"): "250 BlueTEC / 250 d (2.1)",
    ("mb_ml_w166", "cdi30"): "350 BlueTEC / 350 d V6",
    ("mb_ml_w166", "v6"): "350/400 V6 petrol",
}

# page -> {car: the engine ids it had}. "-x" means every engine but x. Cars not named here had them all.
ONLY = {
    "toyota_corolla_e150": {"Corolla": "-hybrid"},
    "toyota_corolla_e170": {"Corolla": "-t12 -hybrid"},
    "toyota_hilux_7": {"Hilux": "-petrol", "Tacoma": "petrol"},
    "nissan_qashqai_j11": {"Qashqai": "-mr20us", "Rogue Sport": "mr20us"},
    "nissan_rogue_t32": {"X-Trail": "-qr25", "Rogue": "qr25"},
    "nissan_xtrail_t33": {"X-Trail": "vc15 epower", "Rogue": "vc15 qr25"},
    "hyundai_sonata_yf": {"Sonata": "-crdi"},
    "hyundai_sonata_lf": {"Sonata": "-crdi"},
    "kia_rio_picanto": {"Picanto": "-crdi"},
    "kia_rio_picanto_2017": {"Rio": "-mpi10", "Picanto": "-crdi -mpi16"},
    "mitsubishi_asx_lancer": {"Outlander Sport": "petrol"},
    "subaru_impreza_gp": {"Crosstrek": "fb20"},
    "subaru_impreza_gt": {"Impreza": "-fb25 -phev", "XV": "-fb25 -phev", "Crosstrek": "fb20 fb25 phev"},
    "chevrolet_aveo": {"Kalos": "petrol"},
    "jeep_renegade_compass": {"500X": "-phev"},
    "ford_focus_2": {"C-Max": "-st25"},
    "ford_focus_3": {"Focus": "-cmax_hybrid", "C-Max": "-ev -gdi20", "Grand C-Max": "-ev -gdi20 -cmax_hybrid"},
    "ford_mondeo_5": {"Mondeo": "-gas25", "Fusion": "-tdci20"},
    "ford_kuga_2": {"Kuga": "eb15 tdci20", "Escape": "-tdci20"},
    "ford_kuga_3": {"Kuga": "-eb20", "Escape": "-ecoblue"},
    "bmw_x1_f48": {"X1": "-phev225", "2 Series Active Tourer": "-phev"},
    "mb_a_w177": {"GLB": "-phev"},
    "mb_ml_w164": {"GL": "-v6"},
    "fiat_500": {"Ka": "fire12 mj13", "Ypsilon": "-fire14"},
    "volvo_xc60_1": {"XC60": "-d2"},
    "volvo_s60_v60_3": {"S60": "-d4"},
    "renault_megane_3": {"Fluence": "k4m16 dci15 dci16"},
    "renault_kangoo_2": {"Citan": "dci15 tce12"},
    "renault_kangoo_3": {"Townstar": "-dci15"},
    "peugeot_3008_2": {"5008": "-hybrid"},
    "citroen_c3_2": {"C3": "-thp", "DS 3": "-vti"},
    "citroen_c4_2": {"C4 SpaceTourer": "-vti"},
    "opel_mokka_1": {"Encore": "turbo14"},
    "vw_golf_mk5": {"Golf Variant": "-tfsi20"},
    "vw_golf_mk6": {"Golf Variant": "-tsi20 -gas25"},
    "vw_golf_mk7": {"Golf Variant": "-egolf -gte", "Golf Sportsvan": "-tsi18 -tsi20 -egolf -gte"},
    "vw_golf_mk8": {"Golf Variant": "-ehybrid"},
    "vw_tiguan_2": {"Tiguan Allspace": "-ehybrid"},
    "vw_up": {"up!": "-citigo_ev", "e-up!": "eup", "Citigo": "mpi10 citigo_ev", "Mii": "mpi10 citigo_ev"},
    "vw_tcross_taigo": {"Taigo": "-tdi16"},
    "audi_a4_b8": {"A4 allroad": "-tsi18"},
    "audi_a6_c5": {"A6 allroad": "tdi25 v6t"},
    "audi_a6_c6": {"A6 allroad": "tdi27 v6"},
    "audi_a6_c7": {"A6 allroad": "tdi30 v6"},
    "audi_a6_c8": {"A6 allroad": "-tfsie"},
    "seat_leon_4": {("Cupra", "Leon"): "-tsi10"},
    "lexus_rx_xu10_xu30_c": {"ES": "e1"},
}

# (page, fault) -> the cars it belongs to, when not every car on the page.
CARS = {
    ("toyota_rav4_xa50", "rav4_fuel_tank"): ["RAV4"],
    ("toyota_hilux_7", "frame_rust_tacoma"): ["Tacoma"],
    ("toyota_hilux_7", "hilux_leaf"): ["Hilux"],
    ("nissan_rogue_t32", "rogue_brake_aeb"): ["Rogue"],
    ("ford_mondeo_5", "fusion_shifter"): ["Fusion"],
    ("ford_mondeo_5", "fusion_6f35"): ["Fusion"],
    ("fiat_500", "dualogic"): ["500", "500C", "Ypsilon"],
    ("audi_a4_b8", "multitronic_cvt"): ["A4"],  # the allroad was quattro only
    ("audi_a6_c5", "multitronic"): ["A6"],
    ("audi_a6_c6", "multitronic_cvt"): ["A6"],
    ("audi_a6_c7", "multitronic_cvt"): ["A6"],
}

# Faults listed for "all" engines that these versions can't have: an electric car has no gearbox to judder, a full
# hybrid no CVT belt. fault -> fuels to leave out (electric always is, for engine and gearbox faults).
HYBRIDS_DIFFER = {
    "mmt_gearbox", "auris_water_pump", "yaris_water_pump", "rav4_awd", "camry_torque_converter", "camry8_shift",
    "malibu_shift", "renegade_9speed", "auto_slipping", "fusion_6f35", "f48_dct", "edc_gearbox", "dsg7_dq200",
    "dsg6_service", "haldex_awd",
}
CVT_REAL_HYBRIDS = {"honda_jazz_2_3", "nissan_pathfinder_r52_c"}  # these hybrids do use the belt CVT
# The diesels of these pages came with a manual or a normal automatic, not the CVT.
CVT_NOT_DIESEL = {"toyota_corolla_e170", "toyota_yaris_xp130", "toyota_rav4_xa40", "honda_crv_5", "mitsubishi_outlander_3",
                  "mitsubishi_asx_lancer", "subaru_impreza_gp"}
EXACT = {("vw_up", "asg_gearbox_up"): ["mpi10"]}


def pick(spec, ids):
    words = spec.split()
    unknown = {w.lstrip("-") for w in words} - set(ids)
    if unknown:
        raise SystemExit(f"unknown engines {unknown}, have {ids}")
    if words[0].startswith("-"):
        return [i for i in ids if f"-{i}" not in words]
    return [i for i in ids if i in words]


files = {f: json.load(open(f)) for f in FILES}
pages = {m["id"]: m for d in files.values() for m in d["models"]}
changed_cars = changed_faults = 0

for pid, extra in ADD.items():
    m = pages[pid]
    for after, e in extra:
        m["engines"] = [x for x in m["engines"] if x["id"] != e["id"]]
        at = [x["id"] for x in m["engines"]].index(after)
        m["engines"].insert(at + 1, e)
for (pid, eid), name in RENAME.items():
    next(e for e in pages[pid]["engines"] if e["id"] == eid)["name"] = name

for pid, cars in ONLY.items():
    m = pages[pid]
    ids = [e["id"] for e in m["engines"]]
    left = set(cars)
    for n in m["names"]:
        key = (n["make"], n["model"]) if (n["make"], n["model"]) in cars else n["model"]
        if key in cars:
            n["engines"] = pick(cars[key], ids)
            left.discard(key)
            changed_cars += 1
    if left:
        raise SystemExit(f"{pid}: no car {left}")

# The e-208's charging faults: the Corsa Electric is the same car underneath, charger included.
charging = copy.deepcopy(next(p for p in pages["peugeot_208_2"]["problems"] if p["id"] == "e208_charging"))
charging["title"] = "Onboard charger / charging faults (electric)"
pages["peugeot_208_2"]["problems"] = [p if p["id"] != "e208_charging" else {**charging, "engines": ["e208"]} for p in pages["peugeot_208_2"]["problems"]]
corsa = pages["opel_corsa_f"]
corsa["problems"] = [p for p in corsa["problems"] if p["id"] != "e208_charging"] + [{**charging, "engines": ["corsae"]}]

for (pid, fault), cars in CARS.items():
    m = pages[pid]
    names = {n["model"] for n in m["names"]}
    if not set(cars) <= names:
        raise SystemExit(f"{pid}: {cars} not on the page")
    next(p for p in m["problems"] if p["id"] == fault)["cars"] = cars

for m in pages.values():
    for p in m["problems"]:
        if (m["id"], p["id"]) in EXACT:
            p["engines"] = EXACT[m["id"], p["id"]]
            continue
        if p["engines"] != ["all"] or p.get("complaint_group") not in ("engine", "transmission"):
            continue
        out = {"ev"}
        if p["id"] in HYBRIDS_DIFFER or (p["id"] == "cvt_judder" and m["id"] not in CVT_REAL_HYBRIDS):
            out.add("hybrid")
        if p["id"] == "cvt_judder" and m["id"] in CVT_NOT_DIESEL:
            out.add("diesel")
        fits = [e["id"] for e in m["engines"] if e["fuel"] not in out]
        if fits and len(fits) < len(m["engines"]):
            p["engines"] = fits
            changed_faults += 1

# Strengths that say the same thing twice: keep the first of each pair.
SAME = [
    ("Tough and capable", "Capable 4x4"), ("Capable 4x4, comfortable", "Comfortable"), ("Capable 4x4, comfortable", "Capable 4x4"),
    ("Very safe, comfortable", "Comfortable long-distance car"), ("Very safe, comfortable", "Roomy and comfortable"),
    ("Very safe, comfortable", "Comfortable premium SUV"), ("Comfortable long-distance car", "Roomy and comfortable"),
    ("Roomy and comfortable", "Comfortable"), ("Comfortable premium SUV", "Comfortable, strong diesels"),
    ("Rear-wheel drive handling", "Fun rear-wheel drive"), ("Rear-wheel drive handling", "Good to drive"),
]
for m in pages.values():
    drop = {b for a, b in SAME if a in m["strengths"] and b in m["strengths"]}
    m["strengths"] = [x for x in m["strengths"] if x not in drop]

for f, d in files.items():
    with open(f, "w") as out:
        out.write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")

# The mechanic's list: the two scripts before this one rebuild it, so this only adds to the end.
DOC = "docs/mechanic-review-newer-cars.md"
HEAD = "## Cars that share a page: engines each one had"
doc = open(DOC).read().split("\n" + HEAD)[0].rstrip("\n")
rows = []
for pid in ONLY:
    names_ = {e["id"]: e["name"] for e in pages[pid]["engines"]}
    for n in pages[pid]["names"]:
        if n.get("engines"):
            rows.append(f"- {n['make']} {n['model']} {n['years'][0]}–{n['years'][1]}: " + "; ".join(names_[e] for e in n["engines"]))
doc += "\n\n" + HEAD + "\n\n" + "\n".join(dict.fromkeys(rows)) + "\n"
open(DOC, "w").write(doc)
print(f"{changed_cars} cars with their own engines, {changed_faults} faults narrowed this run")
