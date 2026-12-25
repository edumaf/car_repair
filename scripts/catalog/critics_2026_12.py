"""Corrections to the model pages after the car specialists' check (critics 126-135, 2026-12-24). Run LAST:
python3 scripts/catalog/generations_2026.py && python3 scripts/catalog/generations_classic.py &&
python3 scripts/catalog/engines_per_car.py && python3 scripts/catalog/critics_2026_12.py
Twice gives the same result. Every fact here has two sources, named next to it; what sources disagree on is in
docs/mechanic-review-open-questions.md, not here. Recall numbers are NHTSA campaign numbers (nhtsa.gov/recalls).
"""
import glob
import json

files = {f: json.load(open(f, encoding="utf8")) for f in sorted(glob.glob("data/models/*.json"))}
P = {m["id"]: m for d in files.values() for m in d["models"]}
RO_FILE = "data/i18n/ro.json"
ro = json.load(open(RO_FILE, encoding="utf8"))


def tr(en, romanian):
    ro[en] = romanian
    return en


def fault(pid, fid):
    return next((p for p in P[pid]["problems"] if p["id"] == fid), None)


def drop(pid, fid):
    P[pid]["problems"] = [p for p in P[pid]["problems"] if p["id"] != fid]


def put(pid, p):
    """Replaces the fault with this id, or adds it after the faults at least as serious."""
    old = fault(pid, p["id"])
    p = {k: v for k, v in p.items() if v is not None}
    known = {e["id"] for e in P[pid]["engines"]}
    if p["engines"] != ["all"] and not set(p["engines"]) <= known:
        raise SystemExit(f"{pid}: unknown engines {set(p['engines']) - known}")
    if old:
        old.clear()
        old.update(p)
    else:
        P[pid]["problems"].append(p)


def engine(pid, after, eid, name, fuel, years=None):
    m = P[pid]
    m["engines"] = [e for e in m["engines"] if e["id"] != eid]
    at = [e["id"] for e in m["engines"]].index(after)
    m["engines"].insert(at + 1, {"id": eid, "name": name, "fuel": fuel, **({"years": years} if years else {})})


def rename(pid, eid, name=None, years=None):
    e = next(e for e in P[pid]["engines"] if e["id"] == eid)
    if name:
        e["name"] = name
    if years:
        e["years"] = years


# ---- 1. Timing belt or chain. Sources: carwiki.de/<model>-zahnriemen-oder-steuerkette (per engine) and
# cararac.com/timing-belts/<make>/<model>.html (belt per engine code); Ford Kuga 2 and Mondeo 5 also completecar.ie and
# uk.haynes.com maintenance plans; Accord V6 8020automotive.com and go-parts.com; Q7 fcpeuro.com, autodoc.co.uk;
# T4 VR6 heritagepartscentre.com, europaparts.com.
NO_SIGN = "None until it breaks, then severe engine damage"
WITH_PUMP = "Ask for the last timing belt + water pump change (date and km)"
BELT_ONLY = "Ask for the last timing belt change (date and km)"
BELT_TITLE = "Timing belt replacement due"


def belt(pid, engines, check=WITH_PUMP, fid="timing_belt_due", title=BELT_TITLE, years=None):
    old = fault(pid, fid)
    put(pid, {
        "id": fid, "title": title, "engines": engines, "frequency": "common", "severity": "critical",
        "symptoms": old["symptoms"] if old else [NO_SIGN], "what_to_check": old["what_to_check"] if old else [check],
        "complaint_group": "engine", "repair_cost_id": "timing_belt", "years": years,
    })


def mixed_belt(pid, engines, which, chain, ro_which, ro_chain, check=WITH_PUMP, fid="timing_belt_some", has=("has", "are")):
    """One entry in the list of engines holds a belt engine and a chain engine: say which is which."""
    title = tr(f"Timing belt replacement due (only the {which}; the {chain} {has[0]} a chain)",
               f"Înlocuirea curelei de distribuție e scadentă (doar la {ro_which}; {ro_chain} {has[1]} lanț)")
    belt(pid, engines, check, fid, title)


drop("audi_q7_4l_c", "timing_belt_mk4")  # every petrol engine of this Q7 has a chain
fault("vw_golf_mk4", "timing_belt_mk4")["engines"] = ["i14", "mpi16", "gas18t", "gas20", "tdi19", "sdi19"]  # V5, V6, R32: chain
fault("vw_transporter_t4_c", "timing_belt_due")["engines"] = ["e1", "e3", "e4"]  # 2.8 VR6: chain

belt("opel_astra_j", ["turbo16", "cdti17", "cdti20"])
mixed_belt("opel_astra_j", ["ecotec16"], "1.6", "1.4", "1.6", "1.4")
belt("opel_astra_h", ["turbo", "z18", "cdti17", "cdti19"])
mixed_belt("opel_astra_h", ["twinport"], "1.6", "1.4", "1.6", "1.4")
belt("opel_insignia_a", ["i18", "cdti20"])
mixed_belt("opel_insignia_a", ["turbo14"], "1.6 Turbo", "1.4 Turbo", "1.6 Turbo", "1.4 Turbo")
belt("opel_mokka_1", ["ecotec16"])
mixed_belt("opel_mokka_1", ["cdti"], "1.7 diesel", "1.6 diesel", "dieselul 1.7", "dieselul 1.6")
belt("opel_corsa_d", ["cdti17"])
mixed_belt("opel_corsa_d", ["turbo"], "1.6 Turbo", "1.4 Turbo", "1.6 Turbo", "1.4 Turbo")
mixed_belt("opel_corsa_c", ["z14"], "1.4 to 2003", "later 1.4 Twinport", "1.4 până în 2003", "1.4 Twinport de după")
mixed_belt("opel_corsa_c", ["cdti"], "1.7 diesel", "1.3 diesel", "dieselul 1.7", "dieselul 1.3", fid="timing_belt_some_d")
belt("opel_zafira_b", ["ecotec16", "cdti17", "cdti19"])
mixed_belt("opel_zafira_b", ["turbo20"], "2.0 Turbo", "2.2", "2.0 Turbo", "2.2")
belt("opel_zafira_c", ["cdti20"])
belt("renault_clio_2", ["i12", "i14", "rs20", "dci15", "d19"])
belt("renault_clio_3", ["d4f12", "tce12", "i14", "k4m16", "rs20", "dci15"])
belt("renault_laguna_2", ["i16", "dci19", "dci22"])
belt("renault_laguna_3", ["i16", "dci15"])
mixed_belt("renault_laguna_3", ["t20"], "2.0 Turbo", "V6", "2.0 Turbo", "V6-ul")
mixed_belt("renault_megane_3", ["f4r20"], "2.0 TCe and RS", "2.0 16v without a turbo", "2.0 TCe și RS", "2.0 16v fără turbo")
belt("ford_mondeo_4", ["t25", "eb16", "tdci16", "tdci18", "tdci20"], BELT_ONLY)
mixed_belt("ford_mondeo_4", ["duratec"], "1.6", "2.0 and 2.3", "1.6", "2.0 și 2.3", BELT_ONLY, has=("have", "au"))
belt("ford_mondeo_5", ["eb15", "tdci15", "tdci20"], BELT_ONLY)
belt("ford_focus_2", ["tivct16", "st25", "tdci16", "tdci18", "tdci20"], BELT_ONLY)
belt("ford_focus_3", ["eb16", "tivct16", "tdci15", "tdci20"], BELT_ONLY)
belt("ford_kuga_1", ["tdci", "t25"], BELT_ONLY)
belt("ford_kuga_2", ["eb15", "tdci20"], BELT_ONLY)
belt("peugeot_206", ["tu14", "tu16", "gti20", "hdi14", "hdi16", "d19", "hdi20"])
belt("peugeot_307", ["tu16", "ew20", "hdi14", "hdi16", "hdi20"])
for pid in ("honda_accord_8", "honda_accord_9"):
    belt(pid, ["v6"])

# ---- 2. The dry 7-speed DSG (DQ200) takes at most 250 Nm: never with a 2.0, a 2.5 or a V6
# (en.wikipedia.org/wiki/Direct-shift_gearbox, audi-specs.pages.dev).
DRY_DSG = {
    "vw_golf_mk6": "tsi12 tsi14 mpi16 tsi18 tdi16", "vw_golf_mk7": "tsi10 tsi12 tsi14 tsi18 tdi16", "vw_golf_mk8": "tsi10 tsi15",
    "vw_passat_b7": "tsi14 tsi18 tdi16", "vw_passat_b8": "tsi14 tsi18 tdi16", "vw_tiguan_2": "tsi14",
    "vw_touran_1": "tsi12 tsi14 cng mpi16 tdi16", "vw_t_roc": "tsi10 tsi15", "vw_polo_aw": "tsi10 tdi16",
    "skoda_octavia_2": "tsi12 tsi14 mpi16 tsi18 tdi16", "skoda_octavia_3": "tsi10 tsi12 tsi14 cng tsi18 tdi16",
    "skoda_octavia_4": "tsi10 tsi15", "skoda_superb_2": "tsi14 tsi18 tdi16", "skoda_superb_3": "tsi14 tsi18 tdi16",
    "skoda_yeti": "tsi12 tsi14 tdi16", "skoda_kodiaq": "tsi14", "skoda_karoq": "tsi10 tsi15",
    "seat_leon_2": "tsi12 tsi14 mpi16 tsi18 tdi16", "seat_leon_3": "tsi10 tsi12 tsi14 cng tsi18 tdi16",
    "seat_ibiza_4": "tsi10 tsi12 tsi14 mpi16 tsi18 tdi16", "seat_ateca": "tsi10 tsi15",
    "audi_a3_8p": "tsi14 mpi16 tsi18 tdi16", "audi_a3_8v": "tsi10 tsi18 tdi16", "audi_a1_gb": "tfsi10 tfsi15",
}
for pid, ids in DRY_DSG.items():
    p = fault(pid, "dsg7_dq200")
    if not set(ids.split()) <= {e["id"] for e in P[pid]["engines"]}:
        raise SystemExit(f"{pid}: DSG engines {ids}")
    p["engines"] = ids.split()

# ---- 3. "Dieselgate" recall: the Golf 7 has the EA288 and the 3.0 V6 TDI is an EA897 with recalls of its own
# (adac.de abgasskandal-rechte/vw, bussgeldkatalog.org, wbs.legal, audi-mediacenter.com 10921).
drop("vw_golf_mk7", "ea189_recall")
drop("vw_touareg_2", "ea189_recall")
for pid in ("audi_a6_c7", "audi_q5_1"):
    fault(pid, "ea189_recall")["engines"] = ["tdi20"]

# ---- 4. The 1.4 TSI chain fault also hits the 122 hp engine (mymotorlist.com CAXA, carwiki.de, honestjohn.co.uk 42945).
chain = fault("vw_golf_mk5", "timing_chain_tsi")
chain["engines"] = ["tsi14tc", "tsi14"]
put("vw_passat_b6", {**chain, "engines": ["tsi14"], "years": [2007, 2010]})

# ---- 5. Automatics these cars never had.
fault("ford_focus_3", "powershift_dct")["engines"] = ["eb10", "eb16", "tivct16", "gdi20", "tdci15", "tdci20"]  # hybrid: eCVT (wardsauto.com, Ford TSB 22-2396)
for pid, engines, years in [
    ("nissan_qashqai_j10", ["hr16", "mr20"], None),  # honestjohn.co.uk, auto-data.net
    ("nissan_xtrail_t31", ["mr20"], None),  # 2.0 dCi: normal 6-speed automatic (auto-data.net, cararac.com)
    ("nissan_juke_f15", ["hr16", "digt16"], None),  # evo.co.uk, autoexpress.co.uk 87534
    ("nissan_qashqai_j11", ["digt12", "dci16", "mr20us"], None),  # 1.3 DIG-T: DCT (Nissan at automotiveworld.com, honestjohn.co.uk)
    ("honda_accord_9", ["k24"], None),  # V6: 6-speed automatic (hondanews.com, thetruthaboutcars.com)
    ("honda_crv_4", ["k24"], [2015, 2017]),  # hondanews.com 2015 CR-V powertrain, cars.com
    ("honda_civic_10", ["t10", "n20"], None),  # diesel: manual or 9-speed automatic (autoexpress.co.uk, autoevolution.com)
]:
    p = fault(pid, "cvt_judder")
    p["engines"] = engines
    if years:
        p["years"] = years
engine("toyota_rav4_xa40", "petrol", "us25", "2.5 (US, 176 hp)", "gas")  # 6-speed automatic (pressroom.toyota.com, media.toyota.ca)
rename("toyota_rav4_xa40", "petrol", "2.0 petrol (146-151 hp)")
fault("toyota_rav4_xa40", "rav4_awd")["engines"] = ["petrol", "us25", "d4d"]
fault("chevrolet_silverado_3", "8l90_shudder")["engines"] = ["v8_53", "v8_62"]  # 4.3 V6: 6-speed (autoblog.com, kbb.com)
p = fault("chevrolet_colorado_2nd_gen_c", "8l90_shudder")  # diesel: 6-speed; V6 from 2017 (NHTSA MC-10138048, dieselhub.com)
p["engines"], p["years"] = ["e2"], [2017, 2022]

# ---- 6. Engines that were missing or bundled wrongly.
engine("honda_crv_5", "t15", "k24us", "2.4 (US LX, 184 hp)", "gas", [2017, 2019])  # hondanews.com 2017 CR-V, hondainfocenter.com 2018, 2019
fault("honda_crv_5", "cvt_judder")["engines"] = ["t15", "k24us"]
engine("hyundai_tucson_tl", "gdi16", "nu20", "2.0 GDI (US Tucson, 164 hp)", "gas")  # a Nu, not a Theta II (NHTSA MC-10240082, bbbprograms.org)
rename("hyundai_tucson_tl", "theta", "2.4 GDI / 2.0 T-GDI (US, Theta II)", [2016, 2021])
fault("hyundai_tucson_tl", "theta2_engine")["years"] = [2016, 2019]
engine("ford_f150_12", "v8_54", "v8_46", "4.6 V8 (248-292 hp)", "gas", [2009, 2010])  # jdpower.com, ford-trucks.com
engine("nissan_qashqai_j10", "dci15", "dci16", "1.6 dCi (130 hp)", "diesel", [2011, 2014])  # auto-data.net 17842, largus.fr
fault("nissan_qashqai_j10", "egr_dpf")["engines"] = ["dci15", "dci16", "dci20"]
# The US 128i/135i (and Europe's coupe and convertible) were built to 2013 (en.wikipedia.org/wiki/BMW_E82, jdpower.com).
bmw1 = P["bmw_1_e87"]
bmw1["years"], bmw1["markets"] = [2004, 2013], ["eu", "us"]
bmw1["names"] = [
    {"make": "BMW", "model": "1 Series", "generation": "E81/E87", "years": [2004, 2011]},
    {"make": "BMW", "model": "1 Series", "generation": "E82/E88 coupé, cabrio", "years": [2007, 2013]},
]
rename("bmw_1_e87", "n52", "125i/128i/130i/135i six-cylinder (218-326 hp)", [2005, 2013])
rename("bmw_1_e87", "n47", years=[2007, 2013])
rename("vw_id_3_e11_c", "e1", "Electric (126-322 hp)")  # 240 kW (volkswagen-newsroom.com 18547, ADAC)
# A full hybrid isn't "petrol": the hybrid checks belong to it.
rename("fiat_tipo", "fire10", "1.0 (100 hp)")
engine("fiat_tipo", "fire10", "hyb15", "1.5 hybrid (130 hp)", "hybrid", [2022, 2026])
rename("fiat_grande_panda_2024_c", "e1", "1.2 petrol (100 hp)")
engine("fiat_grande_panda_2024_c", "e1", "hyb12", "1.2 hybrid (110 hp)", "hybrid")
rename("peugeot_408_2022_c", "e1", "1.2 petrol (130 hp)")
engine("peugeot_408_2022_c", "e1", "hyb12", "1.2 hybrid (136-145 hp)", "hybrid")

# ---- 7. Parts the car can't have.
WORK_SIGN = tr("Tired suspension; a worn clutch on manual gearboxes", "Suspensie obosită; ambreiaj uzat la cutiile manuale")
WORK_CHECK = tr("Check the load area, the doors and the floor", "Verifică zona de încărcare, ușile și podeaua")
CLUTCH_CHECK = tr("With a manual gearbox, feel where the clutch bites", "La cutie manuală, simte unde prinde ambreiajul")
for m in P.values():
    for p in m["problems"]:
        if p["title"] == "Heavy wear from work use":
            p["what_to_check"], p["symptoms"], p["repair_cost_id"] = [WORK_CHECK, CLUTCH_CHECK], [WORK_SIGN], None
        if p["title"] == "AdBlue (DEF) system faults":
            p["title"] = "AdBlue (DEF) system faults (diesels with an AdBlue tank)"
tr("AdBlue (DEF) system faults (diesels with an AdBlue tank)", "Defecte ale sistemului AdBlue (dieselurile cu rezervor de AdBlue)")
p = fault("ford_focus_2", "focus2_ignition")
p["title"], p["engines"] = tr("Ignition coil faults", "Defecte la bobina de inducție"), ["tivct16", "duratec18", "st25"]
put("ford_focus_2", {**p, "id": "focus2_ignition_lock", "title": tr("Ignition lock barrel faults", "Defecte la butucul contactului"), "engines": ["all"],
                     "symptoms": [tr("The key is hard to turn", "Cheia se rotește greu")],
                     "what_to_check": [tr("Turn the key several times and start the engine twice", "Rotește cheia de câteva ori și pornește motorul de două ori")],
                     "repair_cost_id": None})
p = fault("nissan_micra_k12", "micra_k12_ignition")
p["engines"] = ["cr12"]
fault("opel_vectra_b_c", "ignition_coils")["engines"] = ["e1", "e2"]

# ---- 8. Years. N20: built to February 2015 (NHTSA MC-10204619, carcomplaints.com). 1.2 TCe / DIG-T: October 2012 to July
# 2016 (quechoisir.org n67215 and n67219, largus.fr). Focus door latches: 2012-2015 (NHTSA 16V643, 20V331).
for m in P.values():
    for p in m["problems"]:
        if p["id"] == "n20_timing_chain":
            p["years"] = [max(m["years"][0], 2011), 2015]
        if p["id"] in ("tce12_oil", "digt12_oil", "digt12_oil_juke"):
            p["years"] = [max(m["years"][0], 2012), 2016]
fault("ford_focus_3", "focus3_door_latch")["years"] = [2012, 2015]

# ---- 9. Never "safe", no promise, and nobody is asked to provoke a violent steering shake at speed.
WORDS = {
    "Very reliable": tr("Good reliability reputation", "Are reputația de mașină fiabilă"),
    "Excellent reliability": "Good reliability reputation",
    "Very reliable, light and cheap": tr("Good reliability reputation, light and cheap", "Reputație de mașină fiabilă, ușoară și ieftină"),
    "Tall, practical, safe": tr("Tall and practical", "Înaltă și practică"),
    "Excellent AWD, safe": tr("Excellent all-wheel drive", "Tracțiune integrală excelentă"),
    "AWD, safe": tr("All-wheel drive", "Tracțiune integrală"),
    "One of the safest older used buys if not rusty": tr("Simple and well liked at this age: rust decides", "Simplă și apreciată la vârsta ei: rugina decide"),
    "Manual 1.6/2.0 petrol is the safest": tr("The manual 1.6/2.0 petrol avoids the PowerShift gearbox", "Cu 1.6/2.0 pe benzină și cutie manuală scapi de cutia PowerShift"),
    "The 1.2 TSI from 2014+ (belt-driven) is a safer choice than early chain engines":
        tr("The 1.2 TSI from 2014 on has a belt: fewer known faults than the early chain engines", "1.2 TSI din 2014 încoace are curea: mai puține defecte cunoscute decât primele motoare cu lanț"),
    "The 1.9 TDI and later 2.0 TDI CR (2008+) are the safer diesels":
        tr("The 1.9 TDI and later 2.0 TDI CR (2008+) have the better name among the diesels", "1.9 TDI și 2.0 TDI CR (din 2008) au un nume mai bun dintre dieseluri"),
    "Avoid the 2.0/2.2 D-4D unless it had the engine repair; petrol or hybrid is the safe choice":
        tr("Avoid the 2.0/2.2 D-4D unless it had the engine repair; petrol or hybrid has fewer known faults", "Evită 2.0/2.2 D-4D dacă n-a avut reparația la motor; benzina sau hibridul are mai puține defecte cunoscute"),
}
WOBBLE = [
    tr("Ask the owner if the steering ever shook hard after a bump", "Întreabă proprietarul dacă volanul a tremurat vreodată puternic după o denivelare"),
    tr("Have a mechanic check the steering and front suspension for play before you drive it fast", "Pune un mecanic să verifice jocul la direcție și la suspensia din față înainte să mergi repede cu ea"),
]
# Safety ratings may come only from official crash tests (the Sandero 3 had "Modern safety for the money"; Euro NCAP gave the
# Sandero Stepway 2 of 5 stars in 2021).
WORDS |= {
    "Good safety reputation, comfortable": "Comfortable",
    "Very safe, comfortable": "Comfortable",
    "Safe, comfortable": "Comfortable",
    "Very safe 7-seater": tr("Seats seven", "Are 7 locuri"),
    "7-seater with a good safety reputation": "Seats seven",
    "Modern safety and engines": tr("Modern engines", "Motoare moderne"),
    "Good safety equipment": "Modern safety equipment",
    "Modern safety for the money": None,
    "Good safety ratings": None,
}
# The other wordings of critics 146-150: "Ask for oil changes" sounded like asking the seller to do them.
TEXTS = {
    "Ask for oil changes every 10,000-15,000 km": "Ask for proof of oil changes every 10,000-15,000 km",
    "Ask for DSG oil changes every ~60,000 km / 40,000 mi": "Ask for proof of DSG oil changes every ~60,000 km / 40,000 mi",
    "Ask for chain kit replacement": "Ask for proof that the chain kit was replaced",
    "Ask for chain kit": "Ask for proof that the chain kit was replaced",
    "Ask for mechatronic/clutch replacement or software updates": "Ask for proof of a mechatronic or clutch replacement, or of software updates",
    "Check gaps and the boot floor for water": "Check the panel gaps, and the boot floor for water",
    "Inspect the frame with a flashlight; tap it with a screwdriver handle": "Look at the frame from the side with a flashlight, don’t go under it. Have a mechanic check it on a lift",
    "Ask a dealer to check the VIN for open recalls: the repair is free": "Ask a dealer to check the VIN for open recalls: the repair is usually free",
    "Ask a dealer to check the VIN for open air bag recalls: the repair is free": "Ask a dealer to check the VIN for open air bag recalls: the repair is usually free",
}
for m in P.values():
    for key in ("strengths", "buying_tips"):
        said = [TEXTS.get(y, y) for y in (WORDS.get(x, x) for x in m[key]) if y]
        # "Comfortable" next to "Roomy and comfortable" says nothing new.
        m[key] = list(dict.fromkeys(x for x in said if x != "Comfortable" or not any("omfortable" in y for y in said if y != x)))
    for p in m["problems"]:
        p["what_to_check"] = list(dict.fromkeys(TEXTS.get(x, x) for x in p["what_to_check"]))
    for p in m["problems"]:
        if any("test drive at 70-100 km/h" in x for x in p["what_to_check"]):
            p["what_to_check"] = WOBBLE

# ---- 10. Well-known faults and recalls that were missing. A recall is free, so it has no price.
PROOF = "Ask for proof that the recall was done"
DEALER = "Ask a dealer to check the VIN for open recalls: the repair is usually free"


def recall(pid, fid, title, romanian, group, symptoms, engines=("all",), years=None, cars=None, severity="critical", check=()):
    put(pid, {"id": fid, "title": tr(title, romanian), "engines": list(engines), "frequency": "occasional", "severity": severity,
              "symptoms": symptoms, "what_to_check": [*check, PROOF, DEALER], "complaint_group": group, "years": years, "cars": cars})


# BMW diesels: which.co.uk 2018/10, NHTSA 18V755 and 21V907. Already on seven other BMW pages with this text.
egr = fault("bmw_x6_f16_c", "bmw_egr_recall")
for pid, engines in {"bmw_3_f30": ["n47", "b47", "n57"], "bmw_5_f10": ["n47", "b47", "n57"], "bmw_x3_f25": ["n47", "b47", "n57"], "bmw_x5_f15": ["n57"]}.items():
    put(pid, {**egr, "engines": engines})
# Ford shifter cable: NHTSA 18V471, 19V362, 22V413; consumerreports.org; cars.com 450889. There never was a "rotary shifter" recall.
for pid, fid, car, years in [("ford_mondeo_5", "fusion_shifter", "Fusion", [2013, 2016]), ("ford_kuga_2", "escape_shifter", "Escape", [2013, 2019])]:
    recall(pid, fid, "Gear shift cable recall (US): it can roll away although the lever says Park",
           "Rechemare la cablul schimbătorului (SUA): poate pleca singură deși maneta arată P", "transmission",
           [tr("The lever says Park but the gearbox isn't in Park", "Maneta arată P, dar cutia nu e în P")], years=years, cars=[car])
# Mercedes M272/M273: europremiumparts.com, mbworld.org 442004.
for pid, engines, years in [("mb_c_w203", ["v6"], [2005, 2007]), ("mb_c_w204", ["v6"], [2007, 2008]), ("mb_e_w211", ["v6", "v8"], [2005, 2008]), ("mb_ml_w164", ["v6", "v8"], [2005, 2008])]:
    put(pid, {"id": "m272_balance_shaft", "title": tr("Worn balance shaft gear (V6/V8 petrol M272/M273, about 2004-2008)", "Pinion uzat la arborele de echilibrare (V6/V8 benzină M272/M273, circa 2004–2008)"),
              "engines": engines, "frequency": "occasional", "severity": "critical", "years": years,
              "symptoms": ["Engine light", "Rattle at start"],
              "what_to_check": [tr("Ask for proof of the balance shaft repair, or have a mechanic read the codes and check the engine number", "Cere dovada reparației la arborele de echilibrare sau pune un mecanic să citească codurile și să verifice seria motorului")],
              "complaint_group": "engine"})
# Mercedes rear subframe: NHTSA MC-10232321 (US warranty 20 years), carcomplaints.com 2023, classaction.org.
for pid in ("mb_c_w204", "mb_e_w212"):
    put(pid, {"id": "mb_rear_subframe", "title": tr("Rear subframe can rust through from the inside", "Cadrul punții spate poate rugini din interior"),
              "engines": ["all"], "frequency": "occasional", "severity": "critical", "years": [2010, P[pid]["years"][1]],
              "symptoms": [tr("Knocks or loose handling at the back", "Bătăi sau instabilitate la spate")],
              "what_to_check": [tr("Have a mechanic look at the rear subframe on a lift", "Pune un mecanic să verifice cadrul punții spate pe elevator"),
                                tr("In the US, ask a dealer about the longer warranty for this part", "În SUA, întreabă reprezentanța de garanția prelungită pentru piesa asta")],
              "complaint_group": "structure"})
# Mercedes W204 steering lock: mbworld.org 547555, youcanic.com.
put("mb_c_w204", {"id": "w204_steering_lock", "title": tr("Electronic steering lock fails: the car won't start", "Blocajul electronic al volanului se strică: mașina nu mai pornește"),
                  "engines": ["all"], "frequency": "occasional", "severity": "major",
                  "symptoms": [tr("The key goes in, but nothing happens", "Bagi cheia, dar nu se întâmplă nimic")],
                  "what_to_check": [tr("Start it several times, also after a break", "Pornește-o de câteva ori, și după o pauză"), tr("Ask if the steering lock was replaced", "Întreabă dacă s-a schimbat blocajul volanului")],
                  "complaint_group": "electrical"})
# Hyundai / Kia brake unit: NHTSA 20V543, 22V056, 23V651, 23V652, 20V519; consumerreports.org; autoblog.com 2023/09/27.
for pid, cars, years in [("hyundai_tucson_lm", ["Tucson"], [2010, 2015]), ("hyundai_tucson_tl", ["Tucson"], [2016, 2021]), ("hyundai_santa_fe_dm", ["Santa Fe", "Sorento"], [2011, 2018])]:
    recall(pid, "hk_abs_fire", "Brake unit (ABS) recall (US): fire risk even when parked, park it outside until fixed",
           "Rechemare la unitatea de frâne (ABS) (SUA): risc de incendiu și parcată, ține-o afară până e reparată", "brakes",
           [tr("ABS warning light", "Martor ABS")], years=years, cars=cars)
# (Elantra AD and CN7, Accent HC and Venue are on the list too, but their pages say "no problems written yet": one alone would
# look like the only one.) Theft: iihs.org, NHTSA MC-10235555 and MC-11000788, the immobilizer settlement's list of models and years.
for pid, cars, years in [("hyundai_tucson_lm", ["Tucson"], [2011, 2015]), ("hyundai_tucson_tl", ["Tucson"], [2015, 2021]), ("hyundai_elantra_md", None, [2011, 2016]),
                         ("hyundai_sonata_lf", ["Sonata"], [2015, 2019]), ("hyundai_veloster_fs_c", None, [2012, 2017]),
                         ("kia_cerato_td_yd_c", ["Forte"], [2014, 2018]), ("kia_forte_bd_c", None, [2018, 2021]), ("kia_k5_dl3_c", None, [2021, 2022])]:
    put(pid, {"id": "hk_theft", "title": tr("Easy to steal: US cars that start with a metal key", "Ușor de furat: mașinile din SUA care pornesc cu cheie metalică"),
              "engines": ["all"], "frequency": "common", "severity": "major", "symptoms": [tr("Damaged steering column cover or lock", "Capac de coloană sau contact forțat")],
              "what_to_check": [tr("Ask for proof of the free anti-theft software update", "Cere dovada actualizării gratuite de software contra furtului"),
                                tr("Get an insurance quote before you buy", "Cere o ofertă de asigurare înainte să cumperi")],
              "complaint_group": "electrical", "years": years, "cars": cars})
# Jeep: NHTSA 16V240, thedrive.com 3150.
recall("jeep_grand_cherokee_wk2", "wk2_shifter", "Gear lever recall: it can roll away because it isn't really in Park",
       "Rechemare la maneta de viteze: poate pleca singură, fiindcă nu e de fapt în P", "transmission",
       ["The lever says Park but the gearbox isn't in Park"], years=[2014, 2015],
       check=[tr("Use the parking brake every time", "Trage frâna de mână de fiecare dată")])
# GM: NHTSA 19V645, consumerreports.org.
for pid, years in [("chevrolet_silverado_3", [2014, 2018]), ("chevrolet_tahoe_k2uc_c", [2015, 2018])]:
    recall(pid, "gm_brake_assist", "Brake assist pump recall: the pedal can get hard and braking takes longer",
           "Rechemare la pompa de servofrână: pedala se poate întări și frânezi pe distanță mai lungă", "brakes",
           [tr("Hard brake pedal", "Pedală de frână tare")], years=years)
# Ford: NHTSA 19V075 and 24V444 (F-150), 22V859 and 25V467 (Escape), 24V635 (valves); consumerreports.org; ford.com 25S76.
recall("ford_f150_12", "f150_downshift", "Gearbox recall: it can drop into first gear at speed", "Rechemare la cutia de viteze: poate trece singură în treapta întâi în mers", "transmission",
       [tr("A sudden hard slow-down while driving", "O frânare bruscă, din senin, în mers")], years=[2011, 2014])
injector = fault("ford_bronco_sport_2020_c", "ford_15_injector")
put("ford_kuga_3", {**injector, "engines": ["eb15"], "years": [2020, 2023], "cars": ["Escape"], "repair_cost_id": None})
valve = fault("ford_bronco_6th_gen_c", "ford_27_valve")
put("ford_f150_14", {**valve, "engines": ["v6_27"], "years": [2021, 2022]})
put("ford_explorer_6", {**valve, "engines": ["eb30"], "years": [2021, 2022]})
# 2.0 EcoBlue belt in oil: honestjohn.co.uk wet-belt, carscoops.com 2318808.
wet = fault("ford_transit_custom", "ecoblue_wet_belt")
for pid, engines, years in [("ford_focus_4", ["ecoblue"], None), ("ford_kuga_3", ["ecoblue"], None), ("ford_mondeo_5", ["tdci20"], [2018, 2022]), ("ford_smax_galaxy_2", ["ecoblue"], None)]:
    put(pid, {**wet, "engines": engines, "years": years})
put("ford_mondeo_5", {**fault("ford_focus_3", "ecoboost10_coolant"), "engines": ["eb10"], "years": [2014, 2018]})
# Nissan: 20V315 and consumerreports.org; 22V024 and kbb.com; 24V700, 25V655 and cars.com 490208.
recall("nissan_altima_l33", "altima_hood", "Hood latch recall: the hood can open while driving", "Rechemare la încuietoarea capotei: capota se poate deschide în mers", "structure",
       [tr("Rust or stiff movement at the hood latch", "Rugină sau mișcare greoaie la încuietoarea capotei")], severity="major", years=[2013, 2018])
recall("nissan_rogue_t32", "rogue_wiring", "Wiring recall (US Rogue): water in a plug under the dashboard, fire risk",
       "Rechemare la cablaj (Rogue din SUA): apă într-o mufă de sub bord, risc de incendiu", "electrical",
       [tr("Windows or seats that stop working, a burning smell", "Geamuri sau scaune care nu mai merg, miros de ars")], engines=["qr25"], years=[2014, 2016], cars=["Rogue"])
recall("nissan_leaf", "leaf_quick_charge", "Battery recall (US): fire risk when fast charging, use normal charging until fixed",
       "Rechemare la baterie (SUA): risc de incendiu la încărcarea rapidă, folosește încărcarea normală până e reparată", "hybrid_ev",
       [tr("None before it happens", "Niciunul până se întâmplă")], years=[2019, 2022])
# Toyota: 23V734 and nbcnews.com; converter theft iihs.org, edmunds.com.
recall("toyota_rav4_xa40", "rav4_12v", "12V battery recall (US): the battery can move and start a fire", "Rechemare la bateria de 12 V (SUA): bateria se poate mișca și poate lua foc", "electrical",
       [tr("A loose 12V battery", "Baterie de 12 V slăbită din prindere")], engines=["petrol", "us25"], years=[2013, 2018])
theft = fault("toyota_prius_xw50", "cat_theft_prius")
for pid in ("toyota_prius_xw20", "toyota_prius_xw30"):
    put(pid, {**theft, "engines": ["all"], "cars": ["Prius"] if P[pid].get("names") else None})
# BMW N62: bmwblog.com, bmwtuning.co.
for pid, engines in [("bmw_5_e60", ["v8"]), ("bmw_x5_e70", ["n62"])]:
    put(pid, {"id": "n62_seals", "title": tr("Worn valve seals (blue smoke) and oil leak at the alternator bracket (N62 V8)", "Simeringuri de supape uzate (fum albastru) și scurgere de ulei la suportul alternatorului (V8 N62)"),
              "engines": engines, "frequency": "common", "severity": "major", "symptoms": [tr("Blue smoke when you pull away after idling", "Fum albastru când pleci după ce a stat la ralanti")],
              "what_to_check": [tr("Let it idle ten minutes, then watch the exhaust as it pulls away", "Las-o zece minute la ralanti, apoi uită-te la eșapament când pleacă"), "Ask how much oil it uses"],
              "complaint_group": "engine", "repair_cost_id": "oil_consumption_repair"})
# Jeep Wrangler: slashgear.com 2151839, jk-forum.com.
put("jeep_wrangler_jk", {"id": "jk38_oil", "title": tr("High oil use (3.8 V6)", "Consum mare de ulei (3.8 V6)"), "engines": ["v6_38"], "frequency": "common", "severity": "major",
                         "symptoms": ["Oil level drops between services"], "what_to_check": ["Ask how much oil it uses", "Check the dipstick"], "complaint_group": "engine", "repair_cost_id": "oil_consumption_repair", "years": [2007, 2011]})
put("jeep_wrangler_jk", {"id": "jk36_head", "title": tr("Left cylinder head fault (early 3.6 V6)", "Defect la chiulasa stângă (primele 3.6 V6)"), "engines": ["v6"], "frequency": "occasional", "severity": "major",
                         "symptoms": [tr("Ticking and a misfire", "Ticăit și rateuri")], "what_to_check": [tr("Ask if the left cylinder head was replaced", "Întreabă dacă s-a schimbat chiulasa stângă")],
                         "complaint_group": "engine", "years": [2012, 2013]})

# ---- 11. The owner knows no mechanic (2026-12-25), so where the sources disagree the page takes the careful side: a fault with
# weak or no proof for these cars goes, one that got rarer says "occasional", and nothing is called the most durable.
def rarer(pid, fid):
    fault(pid, fid)["frequency"] = "occasional"


for pid in ("bmw_1_f20", "bmw_3_f30", "bmw_5_f10", "bmw_x3_f25", "bmw_4_series_f32_f33_f36_c", "bmw_2_series_f22_f23_c", "bmw_5_series_gt_f07_c"):
    rarer(pid, "n47_timing_chain")  # the worst were built up to 2009-2011
for pid in ("mb_e_w212", "mb_ml_w166", "mb_cls_c218_c", "mb_s_class_w222_c"):
    rarer(pid, "om642_oil_cooler")  # better seals from about 2010
for pid in ("toyota_corolla_e170", "toyota_yaris_xp130", "toyota_rav4_xa40"):
    rarer(pid, "cvt_judder")  # mostly old fluid
for pid in ("skoda_octavia_3", "seat_leon_3", "audi_a3_8v"):
    drop(pid, "ea189_recall")  # lists differ on the first cars; a dealer's VIN check still finds any open recall
fault("ford_f150_13", "eb_cam_phaser")["engines"] = ["eb35"]  # Ford's programs 21B10 and 21N03: the 3.5 of 2017-2020 only
drop("ford_f150_14", "eb_cam_phaser")
fault("nissan_rogue_t32", "cvt_judder")["engines"] = ["qr25", "dci16"]  # 1.3 DIG-T: dual clutch (uk.nissannews.com, auto-data.net 36772)
CALMER = {
    "vw_golf_mk5": ("The 1.6 MPI and 1.9 TDI are the simplest, most durable choices", tr("The 1.6 MPI and 1.9 TDI are the simplest choices", "1.6 MPI și 1.9 TDI sunt alegerile cele mai simple")),
    "skoda_octavia_2": ("1.6 MPI and 1.9 TDI are the most robust; check chain history on TSI petrols",
                        tr("1.6 MPI and 1.9 TDI are the simplest; check chain history on TSI petrols", "1.6 MPI și 1.9 TDI sunt cele mai simple; la TSI pe benzină verifică istoricul lanțului")),
    "vw_touran_1": ("Durable 1.9 TDI", tr("Simple 1.9 TDI", "1.9 TDI simplu")),
}
for pid, (old, new) in CALMER.items():
    for key in ("strengths", "buying_tips"):
        P[pid][key] = [new if x == old else x for x in P[pid][key]]

# No price is an absent key, as everywhere else.
for m in P.values():
    for p in m["problems"]:
        if p.get("repair_cost_id", 0) is None:
            del p["repair_cost_id"]

for f, d in files.items():
    with open(f, "w", encoding="utf8") as out:
        out.write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
# Texts nothing uses any more.
used = json.dumps([files, *(json.load(open(f, encoding="utf8")) for f in glob.glob("data/*.json") if "catalog" not in f)], ensure_ascii=False)
for old in [*WORDS, *TEXTS, *(old for old, _ in CALMER.values()), "Rotary gear shifter / shift-to-park recall", "Check clutch bite and load area", "Check clutch bite and the load area", "Worn clutch, tired suspension",
            "Check steering parts for play; test drive at 70-100 km/h", "AdBlue (DEF) system faults", "Ignition coil and lock barrel faults"]:
    if json.dumps(old, ensure_ascii=False) not in used:
        ro.pop(old, None)
with open(RO_FILE, "w", encoding="utf8") as out:
    out.write(json.dumps(ro, ensure_ascii=False, indent=1) + "\n")
print(len(P), "pages,", sum(len(m["problems"]) for m in P.values()), "faults")
