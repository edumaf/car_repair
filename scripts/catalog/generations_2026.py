"""Newer cars up to 2026 (final sweep, owner request 2026-12-21).

Adds model generations sold up to 2026 (Europe + US, incl. Romania) to data/models/*.json, extends the years of
generations still on sale, and adds missing names to data/catalog.json. Run from the repo root:

    python3 scripts/catalog/generations_2026.py

Idempotent: pages are replaced by id, catalog names are added once.

Rules (owner):
- Generations launched in 2022 or later are `too_new`: they can be picked and get the model-aware inspection, but list
  NO problems and NO strengths ("too new for known problems"). Never invent problems for them.
- Older generations reuse problem texts that already exist on other pages where the same engine or gearbox is used
  (e.g. the 1.2 PureTech oil-bath belt, the 7-speed DSG DQ200, AdBlue tanks), so the wording and the Romanian
  translation stay the same. A few new texts are added for widely reported recalls/issues.
- Every page added or changed here carries `review`, so it shows up in the mechanic review list.
AI-drafted from general knowledge; a mechanic must review before launch.
"""
import copy
import glob
import json

REVIEW = "2026-12 sweep: AI-drafted, needs the mechanic review"
MODEL_FILES = sorted(glob.glob("data/models/*.json"))
TOO_NEW_TIP = "Ask for the service history and the warranty papers: it may still be under the factory warranty"

files = {f: json.load(open(f)) for f in MODEL_FILES}
templates = {}
for f in MODEL_FILES:
    for m in files[f]["models"]:
        for p in m["problems"]:
            templates.setdefault(p["id"], p)

# New problem texts (translated in data/i18n/ro.json).
NEW = {
    "mhev48": {
        "title": "48 V mild-hybrid system faults (warnings, stalling or no-start)",
        "frequency": "occasional",
        "severity": "major",
        "symptoms": ["Electrical system warning on the dashboard", "Engine stalls or won't restart"],
        "what_to_check": [
            "Ask for software updates and any 48 V battery or starter-generator replacement",
            "Start the car several times and watch for warnings",
        ],
        "complaint_group": "electrical",
        "repair_cost_id": "electrical_diagnosis",
    },
    "kuga_phev_recall": {
        "title": "Plug-in hybrid battery recall (fire risk, Kuga PHEV 2020-2021)",
        "frequency": "common",
        "severity": "critical",
        "symptoms": ["Owners were told not to charge until the fix"],
        "what_to_check": ["Ask for proof the battery recall was done"],
        "complaint_group": "hybrid_ev",
        "repair_cost_id": "hybrid_battery",
    },
    "jeep_4xe_recall": {
        "title": "Plug-in hybrid (4xe) battery fire recall",
        "frequency": "common",
        "severity": "critical",
        "symptoms": ["Owners were told to park outside and not charge until the fix"],
        "what_to_check": ["Ask for proof the battery recall was done"],
        "complaint_group": "hybrid_ev",
        "repair_cost_id": "hybrid_battery",
    },
    "sticky_steering": {
        "title": "Steering that feels sticky at steady speed (investigated by NHTSA)",
        "frequency": "occasional",
        "severity": "major",
        "symptoms": ["Small corrections need extra force, then the wheel moves too far"],
        "what_to_check": [
            "On the test drive, make small steering corrections on a straight road",
            "Ask whether the steering software or rack was updated",
        ],
        "complaint_group": "steering",
        "repair_cost_id": "power_steering",
    },
    "aeb_false_braking": {
        "title": "Emergency braking activating with nothing ahead (recall on early cars)",
        "frequency": "occasional",
        "severity": "critical",
        "symptoms": ["Sudden braking with nothing in front"],
        "what_to_check": ["Ask whether the recall software update was done"],
        "complaint_group": "driver_assist",
        "repair_cost_id": "adas_sensor",
    },
    "eyesight_windshield": {
        "title": "Windshield cracks easily (EyeSight cameras behind it)",
        "frequency": "common",
        "severity": "minor",
        "symptoms": ["Cracks without an obvious stone chip"],
        "what_to_check": [
            "Check the windshield for cracks",
            "A new windshield needs the EyeSight cameras calibrated",
        ],
        "complaint_group": "lighting_visibility",
        "repair_cost_id": "windshield",
    },
    "explorer_axle_bolt": {
        "title": "Rear axle bolt can break, so the car may roll in Park (recall)",
        "frequency": "occasional",
        "severity": "critical",
        "symptoms": ["Clunk from the rear when pulling away"],
        "what_to_check": ["Ask for proof the rear axle recall was done", "Always use the parking brake"],
        "complaint_group": "suspension",
        "repair_cost_id": None,
    },
    "gm_l87_recall": {
        "title": "6.2 V8 (L87) engine failure recall: crankshaft and bearings",
        "frequency": "occasional",
        "severity": "critical",
        "symptoms": ["Knocking from the engine", "Engine stalls or won't start"],
        "what_to_check": ["Ask for proof the engine recall inspection or repair was done"],
        "complaint_group": "engine",
        "repair_cost_id": "engine_replacement",
    },
    "hilux_dpf": {
        "title": "DPF blocking with white exhaust smoke (2.8 diesel, 2015-2020)",
        "frequency": "common",
        "severity": "major",
        "symptoms": ["White smoke from the exhaust", "DPF warning light"],
        "what_to_check": [
            "Ask whether Toyota's DPF fix was done",
            "Check for warning lights after a 15-minute drive",
        ],
        "complaint_group": "engine",
        "repair_cost_id": "dpf_clean",
    },
    "auto_hunting": {
        "title": "Automatic gearbox hunting between gears (V6)",
        "frequency": "common",
        "severity": "minor",
        "symptoms": ["Frequent, slow downshifts on hills"],
        "what_to_check": ["Test drive up a hill and at motorway speed"],
        "complaint_group": "transmission",
        "repair_cost_id": "transmission_service",
    },
    "drive_e_oil": {
        "title": "High oil consumption (2.0 petrol, early cars)",
        "frequency": "occasional",
        "severity": "major",
        "symptoms": ["Low-oil warning between services"],
        "what_to_check": ["Ask how much oil it uses", "Check the dipstick"],
        "complaint_group": "engine",
        "repair_cost_id": "oil_consumption_repair",
    },
    "kona_ev_recall": {
        "title": "Kona Electric battery recall (fire risk, 2018-2020): battery replaced",
        "frequency": "common",
        "severity": "critical",
        "symptoms": ["Charging was limited to 90% until the fix"],
        "what_to_check": ["Ask for proof the battery recall was done"],
        "complaint_group": "hybrid_ev",
        "repair_cost_id": "ev_battery",
    },
    "vc_turbo_recall": {
        "title": "VC-Turbo engine bearing failure recall (knocking, loss of power)",
        "frequency": "occasional",
        "severity": "critical",
        "symptoms": ["Knocking from the engine", "Loss of power"],
        "what_to_check": ["Ask for proof the engine recall inspection or repair was done"],
        "complaint_group": "engine",
        "repair_cost_id": "engine_replacement",
    },
    "cooling_plastic": {
        "title": "Plastic cooling parts crack (water pump, expansion tank, radiator): overheating risk",
        "frequency": "common",
        "severity": "major",
        "symptoms": ["Coolant level drops", "Temperature gauge climbs above the middle"],
        "what_to_check": ["Ask when the cooling system parts were last replaced", "Check the coolant level when cold"],
        "complaint_group": "engine",
        "repair_cost_id": "water_pump",
    },
    "vanos": {
        "title": "VANOS (variable valve timing) seal wear: rough idle, weak pull at low revs",
        "frequency": "common",
        "severity": "minor",
        "symptoms": ["Rough idle", "Rattle at start"],
        "what_to_check": ["Ask whether the VANOS seals were renewed", "Listen at a cold start"],
        "complaint_group": "engine",
        "repair_cost_id": "cam_phasers",
    },
    "e46_subframe": {
        "title": "Rear subframe mounts can crack the floor (saloon, coupé)",
        "frequency": "occasional",
        "severity": "critical",
        "symptoms": ["Clunk from the rear under load"],
        "what_to_check": ["Have a mechanic check the rear subframe mounts on a lift"],
        "complaint_group": "structure",
        "repair_cost_id": "frame_damage",
    },
    "multitronic": {
        "title": "Multitronic CVT automatic failure (judder, slipping, limp mode)",
        "frequency": "common",
        "severity": "major",
        "symptoms": ["Judder pulling away", "Limp mode"],
        "what_to_check": ["Test drive from a stop several times and on a hill", "Ask for proof of gearbox repairs"],
        "complaint_group": "transmission",
        "repair_cost_id": "transmission_repair",
    },
    "rear_springs": {
        "title": "Coil springs breaking",
        "frequency": "common",
        "severity": "minor",
        "symptoms": ["Car sits low on one corner", "Clunk over bumps"],
        "what_to_check": ["Look at the springs behind each wheel"],
        "complaint_group": "suspension",
        "repair_cost_id": "shocks_struts_pair",
    },
    "ecotec_chain": {
        "title": "Timing chain stretch (1.0/1.2 Twinport petrol)",
        "frequency": "common",
        "severity": "major",
        "symptoms": ["Rattle at start"],
        "what_to_check": ["Listen at a cold start", "Ask about chain replacement"],
        "complaint_group": "engine",
        "repair_cost_id": "timing_chain",
    },
    "dci_injectors": {
        "title": "Injector and turbo failures (older 1.5/1.9/2.2 dCi)",
        "frequency": "common",
        "severity": "major",
        "symptoms": ["Smoke and loss of power"],
        "what_to_check": ["Ask for injector and turbo replacement records"],
        "complaint_group": "fuel",
        "repair_cost_id": "fuel_injectors",
    },
    "auto_slipping": {
        "title": "Automatic gearbox failure (slipping, harsh shifts)",
        "frequency": "common",
        "severity": "major",
        "symptoms": ["Slipping or flaring between gears"],
        "what_to_check": ["Test drive; ask for gearbox fluid changes or a replacement"],
        "complaint_group": "transmission",
        "repair_cost_id": "transmission_replacement",
    },
    "mx5_gearbox": {
        "title": "Manual gearbox noise or failure on early cars (2015-2017)",
        "frequency": "occasional",
        "severity": "major",
        "symptoms": ["Whine or grinding, gears hard to select"],
        "what_to_check": ["Shift through every gear on the test drive, also when warm"],
        "complaint_group": "transmission",
        "repair_cost_id": "transmission_repair",
    },
}


def prob(pid, engines=("all",), years=None, new_id=None, frequency=None):
    """A problem from an existing page (same text, already translated) or from NEW, for this page's engines."""
    if pid in NEW:
        p = {"id": pid, **copy.deepcopy(NEW[pid])}
    else:
        p = copy.deepcopy(templates[pid])
    p["id"] = new_id or p["id"]
    p["engines"] = list(engines)
    p.pop("years", None)
    if years:
        p["years"] = list(years)
    if frequency:
        p["frequency"] = frequency
    if p.get("repair_cost_id") is None:
        p.pop("repair_cost_id", None)
    return p


def eng(eid, name, fuel, years=None):
    e = {"id": eid, "name": name, "fuel": fuel}
    if years:
        e["years"] = list(years)
    return e


def page(file, pid, make, model, gen, years, markets, body, engines, strengths=(), problems=(), tips=(), vin=None,
         not_listed=False):
    """No problems: `too_new` (launched 2022 or later), or `not_listed` (older, problems not drafted yet)."""
    too_new = not problems and not not_listed
    m = {
        "id": pid,
        "make": make,
        "model": model,
        "generation": gen,
        "years": list(years),
        "markets": list(markets),
        "body": list(body),
        "engines": engines,
        "strengths": [] if (too_new or not_listed) else list(strengths),
        "problems": list(problems),
        "buying_tips": list(tips) or ([TOO_NEW_TIP] if too_new else []),
    }
    if too_new:
        m["too_new"] = True
    if not_listed:
        m["not_listed"] = True
    m["review"] = REVIEW
    if vin:
        m["vin"] = vin
    return (file, m)


VW = "data/models/vw_group.json"
FG = "data/models/ford_german.json"
FR = "data/models/french_opel.json"
AU = "data/models/asia_us.json"
EU = ["eu"]
EUUS = ["eu", "us"]
US = ["us"]

# Shared engine lists.
PURETECH = eng("puretech", "1.2 PureTech / Turbo (100-155 hp)", "gas")
BLUEHDI = eng("bluehdi", "1.5 BlueHDi (100-130 hp)", "diesel")
STELLANTIS_PROBS = [
    prob("puretech_wet_belt", ["puretech"]),
    prob("puretech_oil", ["puretech"]),
    prob("adblue_tank_psa", ["bluehdi"]),
    prob("3008_screens"),
]

PAGES = [
    # ---------------- VW group ----------------
    page(VW, "audi_a1_gb", "Audi", "A1", "2nd gen (GB)", [2018, 2025], EU, ["hatchback"],
         [eng("tfsi10", "1.0 TFSI (95-116 hp)", "gas"), eng("tfsi15", "1.5 TFSI (150 hp)", "gas"),
          eng("tfsi20", "2.0 TFSI (200-207 hp)", "gas")],
         ["Solid small car with a quality feel", "Good to drive"],
         [prob("dsg7_dq200"), prob("15tsi_kangaroo", ["tfsi15"])],
         ["Prefer cars with documented DSG and timing-chain history"]),
    page(VW, "audi_a3_8y", "Audi", "A3", "4th gen (8Y)", [2020, 2026], EUUS, ["hatchback", "sedan"],
         [eng("tfsi10", "1.0 TFSI (110 hp)", "gas"), eng("tfsi15", "1.5 TFSI (150 hp, mild hybrid with S tronic)", "gas"),
          eng("tfsi20", "2.0 TFSI (190-333 hp)", "gas"), eng("tdi20", "2.0 TDI (116-200 hp)", "diesel"),
          eng("tfsie", "1.4/1.5 TFSI e plug-in hybrid (204-272 hp)", "hybrid")],
         ["Solid small car with a quality feel", "Modern and efficient"],
         [prob("dsg7_dq200", ["tfsi10", "tfsi15"]), prob("mhev48", ["tfsi15"]), prob("infotainment_golf8"),
          prob("adblue_golf8", ["tdi20"])],
         ["Check every software update was done at the dealer"]),
    page(VW, "audi_a6_c8", "Audi", "A6", "C8", [2018, 2025], EUUS, ["sedan", "estate"],
         [eng("tfsi20", "2.0 TFSI (190-265 hp)", "gas"), eng("tfsi30", "3.0 TFSI (340 hp)", "gas"),
          eng("tdi20", "2.0 TDI (163-204 hp)", "diesel"), eng("tdi30", "3.0 TDI (231-344 hp)", "diesel"),
          eng("tfsie", "2.0 TFSI e plug-in hybrid (299-367 hp)", "hybrid")],
         ["Comfortable long-distance car", "Quattro available"],
         [prob("mhev48"), prob("adblue_golf8", ["tdi20", "tdi30"]), prob("air_suspension_7p")],
         ["Big, complex car: budget for expensive repairs"]),
    page(VW, "audi_a6_c9", "Audi", "A6", "C9", [2025, 2026], EU, ["sedan", "estate"],
         [eng("tfsi20", "2.0 TFSI mild hybrid (204 hp)", "gas"), eng("tdi20", "2.0 TDI mild hybrid (204 hp)", "diesel"),
          eng("tfsi30", "3.0 TFSI mild hybrid (367 hp)", "gas")]),
    page(VW, "audi_q3_f3", "Audi", "Q3", "2nd gen (F3)", [2018, 2025], EUUS, ["suv"],
         [eng("tfsi15", "1.5 TFSI (150 hp)", "gas"), eng("tfsi20", "2.0 TFSI (190-245 hp)", "gas"),
          eng("tdi20", "2.0 TDI (150-200 hp)", "diesel"), eng("tfsie", "1.4 TFSI e plug-in hybrid (245 hp)", "hybrid")],
         ["Practical, efficient", "Premium feel"],
         [prob("15tsi_kangaroo", ["tfsi15"]), prob("egr_dpf", ["tdi20"]), prob("adblue_golf8", ["tdi20"])],
         ["A diesel used mostly in the city is a DPF risk"]),
    page(VW, "audi_q3_3", "Audi", "Q3", "3rd gen", [2025, 2026], EU, ["suv"],
         [eng("tfsi15", "1.5 TFSI mild hybrid (150 hp)", "gas"), eng("tfsi20", "2.0 TFSI (204-265 hp)", "gas"),
          eng("tdi20", "2.0 TDI (150 hp)", "diesel"), eng("tfsie", "1.5 TFSI e plug-in hybrid (272 hp)", "hybrid")]),
    page(VW, "audi_q5_fy", "Audi", "Q5", "2nd gen (FY)", [2017, 2024], EUUS, ["suv"],
         [eng("tfsi20", "2.0 TFSI (204-265 hp)", "gas"), eng("tdi20", "2.0 TDI (150-204 hp)", "diesel"),
          eng("tdi30", "3.0 TDI (286-347 hp)", "diesel"), eng("tfsie", "2.0 TFSI e plug-in hybrid (299-367 hp)", "hybrid")],
         ["Comfortable premium SUV", "Quattro available"],
         [prob("mhev48", ["tdi20"], [2020, 2024]), prob("adblue_golf8", ["tdi20", "tdi30"]),
          prob("air_suspension_7p")],
         ["A diesel used mostly in the city is a DPF risk"]),
    page(VW, "audi_q5_3", "Audi", "Q5", "3rd gen", [2024, 2026], EUUS, ["suv"],
         [eng("tfsi20", "2.0 TFSI mild hybrid (204-272 hp)", "gas"), eng("tdi20", "2.0 TDI mild hybrid (204 hp)", "diesel"),
          eng("tfsi30", "SQ5 3.0 TFSI (367 hp)", "gas"), eng("tfsie", "2.0 TFSI e plug-in hybrid (299-367 hp)", "hybrid", [2025, 2026])]),
    page(VW, "vw_passat_b9", "Volkswagen", "Passat", "B9", [2024, 2026], EU, ["estate"],
         [eng("etsi15", "1.5 eTSI (150 hp)", "gas"), eng("tsi20", "2.0 TSI (204-265 hp)", "gas"),
          eng("tdi20", "2.0 TDI (122-193 hp)", "diesel"), eng("ehybrid", "1.5 eHybrid plug-in hybrid (204-272 hp)", "hybrid")]),
    page(VW, "vw_tiguan_3", "Volkswagen", "Tiguan", "3rd gen", [2024, 2026], EUUS, ["suv"],
         [eng("etsi15", "1.5 eTSI (130-150 hp)", "gas"), eng("tsi20", "2.0 TSI (201-265 hp)", "gas"),
          eng("tdi20", "2.0 TDI (150-193 hp)", "diesel"), eng("ehybrid", "1.5 eHybrid plug-in hybrid (204-272 hp)", "hybrid")]),
    page(VW, "vw_touareg_cr", "Volkswagen", "Touareg", "3rd gen (CR)", [2018, 2026], EU, ["suv"],
         [eng("tdi30", "3.0 V6 TDI (231-286 hp)", "diesel"), eng("tsi30", "3.0 V6 TSI (340 hp)", "gas"),
          eng("ehybrid", "3.0 V6 eHybrid plug-in hybrid (381-462 hp)", "hybrid")],
         ["Comfortable, strong diesels", "Capable and luxurious"],
         [prob("air_suspension_7p"), prob("adblue_golf8", ["tdi30"])],
         ["Big, complex car: budget for expensive repairs"]),
    page(VW, "vw_touran_2", "Volkswagen", "Touran", "2nd gen (5T)", [2015, 2026], EU, ["mpv"],
         [eng("tsi", "1.0/1.2/1.4/1.5 TSI (110-150 hp)", "gas"), eng("tdi16", "1.6 TDI (110-115 hp)", "diesel"),
          eng("tdi20", "2.0 TDI (122-190 hp)", "diesel")],
         ["Very practical", "Roomy and comfortable"],
         [prob("dsg7_dq200", ["tsi", "tdi16"]), prob("coolant_housing_leak", ["tsi"]),
          prob("egr_dpf", ["tdi16", "tdi20"]), prob("adblue_golf8", ["tdi20"], [2019, 2026])],
         ["Family cars: check the interior and rear seats for heavy wear"]),
    page(VW, "vw_t_roc_2", "Volkswagen", "T-Roc", "2nd gen", [2025, 2026], EU, ["suv"],
         [eng("etsi15", "1.5 eTSI mild hybrid (116-150 hp)", "gas")]),
    page(VW, "vw_transporter_t7", "Volkswagen", "Transporter", "T7 (2024, Ford Transit Custom based)", [2024, 2026], EU, ["van"],
         [eng("tdi20", "2.0 TDI (110-170 hp)", "diesel"), eng("phev", "2.5 plug-in hybrid (232 hp)", "hybrid"),
          eng("ev", "Electric (e-Transporter)", "ev")]),
    page(VW, "vw_caddy_5", "Volkswagen", "Caddy", "5th gen", [2020, 2026], EU, ["van", "mpv"],
         [eng("tsi15", "1.5 TSI (114 hp)", "gas"), eng("tdi20", "2.0 TDI (75-122 hp)", "diesel"),
          eng("ehybrid", "1.5 eHybrid plug-in hybrid (150 hp)", "hybrid", [2024, 2026])],
         ["Very practical", "Modern and comfortable"],
         [prob("infotainment_golf8"), prob("adblue_golf8", ["tdi20"])],
         ["Many were work vans: check for overloading and high real mileage"]),
    page(VW, "seat_leon_4", "Seat", "Leon", "4th gen (KL, incl. Cupra Leon)", [2020, 2026], EU, ["hatchback", "estate"],
         [eng("tsi10", "1.0 TSI / eTSI (90-110 hp)", "gas"), eng("tsi15", "1.5 TSI / eTSI (130-150 hp)", "gas"),
          eng("tsi20", "2.0 TSI (190-310 hp)", "gas"), eng("tdi20", "2.0 TDI (115-150 hp)", "diesel"),
          eng("ehybrid", "1.4/1.5 eHybrid plug-in hybrid (204-272 hp)", "hybrid")],
         ["Good to drive", "Modern and efficient"],
         [prob("infotainment_golf8"), prob("mhev48", ["tsi10", "tsi15"]), prob("dsg7_dq200", ["tsi10", "tsi15"]),
          prob("adblue_golf8", ["tdi20"])],
         ["Check every software update was done at the dealer"]),
    page(VW, "skoda_fabia_4", "Skoda", "Fabia", "4th gen (PJ)", [2021, 2026], EU, ["hatchback"],
         [eng("mpi10", "1.0 MPI (65-80 hp)", "gas"), eng("tsi10", "1.0 TSI (95-116 hp)", "gas"),
          eng("tsi15", "1.5 TSI (150 hp)", "gas")],
         ["Roomy for its size", "Cheap to run"],
         [prob("dsg7_dq200", ["tsi10", "tsi15"]), prob("coolant_housing_leak", ["tsi10", "tsi15"])],
         ["Simple 1.0 MPI with manual gearbox is the cheapest to maintain"]),
    page(VW, "skoda_kodiaq_2", "Skoda", "Kodiaq", "2nd gen", [2024, 2026], EU, ["suv"],
         [eng("tsi15", "1.5 TSI mild hybrid (150 hp)", "gas"), eng("tsi20", "2.0 TSI (204-265 hp)", "gas"),
          eng("tdi20", "2.0 TDI (150-193 hp)", "diesel"), eng("iv", "1.5 TSI iV plug-in hybrid (204 hp)", "hybrid")]),
    page(VW, "skoda_superb_4", "Skoda", "Superb", "4th gen", [2024, 2026], EU, ["hatchback", "estate"],
         [eng("tsi15", "1.5 TSI mild hybrid (150 hp)", "gas"), eng("tsi20", "2.0 TSI (204-265 hp)", "gas"),
          eng("tdi20", "2.0 TDI (122-193 hp)", "diesel"), eng("iv", "1.5 TSI iV plug-in hybrid (204 hp)", "hybrid")]),

    # ---------------- Ford / German / Volvo ----------------
    page(FG, "bmw_1_f40", "BMW", "1 Series", "F40", [2019, 2024], EU, ["hatchback"],
         [eng("b38", "116i/118i 1.5 (109-140 hp)", "gas"), eng("b48", "128ti/M135i 2.0 (265-306 hp)", "gas"),
          eng("b47", "116d/118d/120d 1.5/2.0 (116-190 hp)", "diesel")],
         ["Good to drive", "Modern safety equipment"],
         [prob("f48_dct", ["b38"]), prob("egr_dpf", ["b47"])],
         ["For lots of city driving, choose petrol over diesel"]),
    page(FG, "bmw_1_f70", "BMW", "1 Series", "F70", [2024, 2026], EU, ["hatchback"],
         [eng("b38", "116/120 1.5 (122-170 hp)", "gas"), eng("b47", "118d/120d 2.0 (150-163 hp)", "diesel"),
          eng("b48", "M135 xDrive 2.0 (300 hp)", "gas")]),
    page(FG, "bmw_5_g60", "BMW", "5 Series", "G60/G61", [2023, 2026], EUUS, ["sedan", "estate"],
         [eng("b48", "520i 2.0 (208 hp)", "gas"), eng("b47", "520d 2.0 (197 hp)", "diesel"),
          eng("b58", "540i 3.0 (US, 375 hp)", "gas"), eng("phev", "530e/550e plug-in hybrid (299-489 hp)", "hybrid"),
          eng("ev", "i5 electric", "ev")]),
    page(FG, "bmw_x1_u11", "BMW", "X1", "U11", [2022, 2026], EUUS, ["suv"],
         [eng("b38", "sDrive18i/20i 1.5 (136-170 hp)", "gas"), eng("b48", "xDrive28i 2.0 (US, 241 hp)", "gas"),
          eng("b47", "18d/20d 2.0 (150-163 hp)", "diesel"), eng("phev", "25e/30e plug-in hybrid (245-326 hp)", "hybrid"),
          eng("ev", "iX1 electric", "ev")]),
    page(FG, "bmw_x3_g45", "BMW", "X3", "G45", [2024, 2026], EUUS, ["suv"],
         [eng("b48", "20 xDrive 2.0 mild hybrid (208 hp)", "gas"), eng("b47", "20d xDrive 2.0 mild hybrid (197 hp)", "diesel"),
          eng("phev", "30e xDrive plug-in hybrid (299 hp)", "hybrid"), eng("b58", "M50 xDrive 3.0 (398 hp)", "gas")]),
    page(FG, "bmw_x5_g05", "BMW", "X5", "G05", [2018, 2026], EUUS, ["suv"],
         [eng("b58", "40i 3.0 (340-381 hp)", "gas"), eng("b57", "30d/40d 3.0 (265-352 hp)", "diesel"),
          eng("phev", "45e/50e plug-in hybrid (394-489 hp)", "hybrid"), eng("n63", "M50i/M60i 4.4 V8", "gas")],
         ["Strong 6-cyl diesels", "Comfortable and fast"],
         [prob("air_suspension_7p"), prob("adblue_golf8", ["b57"])],
         ["Big, complex car: budget for expensive repairs"]),
    page(FG, "mb_a_w177", "Mercedes-Benz", "A-Class", "W177 (incl. CLA C118, B W247, GLA H247)", [2018, 2026], EUUS,
         ["hatchback", "sedan"],
         [eng("m282", "A 160/180/200 1.3 (109-163 hp)", "gas"), eng("m260", "A 220/250 2.0 (190-224 hp)", "gas"),
          eng("om608", "A 180 d 1.5 (116 hp)", "diesel"), eng("om654", "A 200 d/220 d 2.0 (150-190 hp)", "diesel"),
          eng("phev", "A 250 e plug-in hybrid (218 hp)", "hybrid")],
         ["Premium feel", "Lots of tech and driver assists"],
         [prob("7gdct", ["m282", "om608", "phev"]), prob("adblue_golf8", ["om608", "om654"])],
         ["Check every software update was done at the dealer"]),
    page(FG, "mb_c_w206", "Mercedes-Benz", "C-Class", "W206", [2021, 2026], EUUS, ["sedan", "estate"],
         [eng("m254", "C 180/200/300 1.5/2.0 mild hybrid (170-258 hp)", "gas"),
          eng("om654", "C 200 d/220 d/300 d 2.0 mild hybrid (163-265 hp)", "diesel"),
          eng("phev", "C 300 e/C 300 de plug-in hybrid (313 hp)", "hybrid")],
         ["Comfortable and solid", "Lots of tech and driver assists"],
         [prob("mhev48"), prob("infotainment_golf8"), prob("adblue_golf8", ["om654"])],
         ["Check every software update was done at the dealer"]),
    page(FG, "mb_e_w214", "Mercedes-Benz", "E-Class", "W214", [2023, 2026], EUUS, ["sedan", "estate"],
         [eng("m254", "E 200 2.0 mild hybrid (204 hp)", "gas"), eng("om654", "E 220 d 2.0 mild hybrid (197 hp)", "diesel"),
          eng("phev", "E 300 e/E 400 e plug-in hybrid (313-381 hp)", "hybrid"), eng("m256", "E 450 3.0 (381 hp)", "gas")]),
    page(FG, "mb_glc_x254", "Mercedes-Benz", "GLC", "X254", [2022, 2026], EUUS, ["suv"],
         [eng("m254", "GLC 200/300 2.0 mild hybrid (204-258 hp)", "gas"),
          eng("om654", "GLC 220 d 2.0 mild hybrid (197 hp)", "diesel"),
          eng("phev", "GLC 300 e/400 e/300 de plug-in hybrid (313-381 hp)", "hybrid")]),
    page(FG, "mb_gle_w167", "Mercedes-Benz", "GLE", "W167", [2019, 2026], EUUS, ["suv"],
         [eng("m256", "GLE 350/450 2.0/3.0 (258-381 hp)", "gas"), eng("om654", "GLE 300 d/400 d 2.0/2.9 (245-330 hp)", "diesel"),
          eng("phev", "GLE 350 de/400 e plug-in hybrid (320-381 hp)", "hybrid")],
         ["Comfortable premium SUV", "Comfortable, strong diesels"],
         [prob("w166_airmatic"), prob("adblue_golf8", ["om654"])],
         ["Big, complex car: budget for expensive repairs"]),
    page(FG, "mb_sprinter_vs30", "Mercedes-Benz", "Sprinter", "VS30", [2018, 2026], EUUS, ["van"],
         [eng("om651", "2.1/2.0 CDI (114-190 hp)", "diesel"), eng("om642", "3.0 V6 CDI (190 hp)", "diesel"),
          eng("ev", "eSprinter electric", "ev")],
         ["Huge, versatile van", "Durable diesels"],
         [prob("adblue_golf8", ["om651", "om642"])],
         ["Many were work vans: check for overloading and high real mileage"]),
    page(FG, "ford_kuga_3", "Ford", "Kuga / Escape", "Mk3 (US: Escape 2020-)", [2019, 2026], EUUS, ["suv"],
         [eng("eb15", "1.5 EcoBoost (120-150 hp)", "gas"), eng("eb20", "2.0 EcoBoost (US, 250 hp)", "gas"),
          eng("ecoblue", "1.5/2.0 EcoBlue (120-190 hp)", "diesel"), eng("hev", "2.5 hybrid (190 hp)", "hybrid"),
          eng("phev", "2.5 plug-in hybrid (225-243 hp)", "hybrid")],
         ["Good to drive", "Hybrids are very economical"],
         [prob("kuga_phev_recall", ["phev"], [2020, 2021]), prob("adblue", ["ecoblue"]),
          prob("10r80_shift", ["eb20"], None, "8f_shift")],
         ["Check every software update was done at the dealer"]),
    page(FG, "ford_explorer_6", "Ford", "Explorer", "6th gen", [2020, 2026], US, ["suv"],
         [eng("eb23", "2.3 EcoBoost (300 hp)", "gas"), eng("eb30", "3.0 EcoBoost V6 (365-400 hp)", "gas"),
          eng("hev", "3.3 hybrid (318 hp)", "hybrid")],
         ["Roomy 3-row SUV", "Strong engines"],
         [prob("explorer_axle_bolt", ["all"], [2020, 2022]), prob("10r80_shift")],
         ["Check both keys and all driver-assist features work"]),
    page(FG, "ford_f150_14", "Ford", "F-150", "14th gen", [2021, 2026], US, ["pickup"],
         [eng("v6_27", "2.7 EcoBoost V6", "gas"), eng("v6_35", "3.5 EcoBoost V6", "gas"), eng("v8_50", "5.0 V8", "gas"),
          eng("hev", "3.5 PowerBoost hybrid", "hybrid")],
         ["Tough and capable", "Huge parts supply"],
         [prob("10r80_shift"), prob("eb_cam_phaser", ["v6_27", "v6_35"])],
         ["Check how hard it worked: clutch, suspension and rust"]),
    page(FG, "ford_fiesta_8", "Ford", "Fiesta", "Mk8", [2017, 2023], EU, ["hatchback"],
         [eng("eb10", "1.0 EcoBoost (95-155 hp)", "gas"), eng("ti11", "1.1 Ti-VCT (70-85 hp)", "gas"),
          eng("st15", "1.5 EcoBoost ST (200 hp)", "gas"), eng("tdci15", "1.5 TDCi (85-120 hp)", "diesel")],
         ["Great to drive", "Cheap to run"],
         [prob("ecoboost10_coolant", ["eb10"])],
         ["For the 1.0 EcoBoost, ask about the oil-bath timing belt condition and the oil used"]),
    page(FG, "ford_transit_custom_2", "Ford", "Transit Custom", "2nd gen", [2023, 2026], EU, ["van"],
         [eng("ecoblue", "2.0 EcoBlue (110-170 hp)", "diesel"), eng("phev", "2.5 plug-in hybrid (233 hp)", "hybrid"),
          eng("ev", "E-Transit Custom electric", "ev")]),
    page(FG, "volvo_xc60_2", "Volvo", "XC60", "2nd gen", [2017, 2026], EUUS, ["suv"],
         [eng("t5", "T4/T5/B4/B5 2.0 petrol (190-250 hp)", "gas"), eng("d4", "D4/D5/B4/B5 2.0 diesel (190-235 hp)", "diesel"),
          eng("t8", "T6/T8 plug-in hybrid (340-455 hp)", "hybrid")],
         ["Very safe, comfortable", "Comfortable premium SUV"],
         [prob("drive_e_oil", ["t5"], [2017, 2019]), prob("xc90_sensus"), prob("egr_dpf", ["d4"])],
         ["A diesel used mostly in the city is a DPF risk"]),

    # ---------------- French / Opel / Dacia ----------------
    page(FR, "opel_astra_l", "Opel / Vauxhall", "Astra", "L", [2021, 2026], EU, ["hatchback", "estate"],
         [PURETECH, BLUEHDI, eng("phev", "1.6 plug-in hybrid (180-225 hp)", "hybrid"),
          eng("ev", "Astra Electric", "ev", [2023, 2026])],
         ["Comfortable", "Modern safety equipment"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "opel_mokka_b", "Opel / Vauxhall", "Mokka", "B", [2020, 2026], EU, ["suv"],
         [PURETECH, BLUEHDI, eng("ev", "Mokka Electric", "ev")],
         ["Compact and practical", "Electric version available"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "peugeot_2008_2", "Peugeot", "2008", "2nd gen", [2019, 2026], EU, ["suv"],
         [PURETECH, BLUEHDI, eng("ev", "e-2008 electric", "ev")],
         ["Compact and practical", "Electric version available"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "peugeot_308_3", "Peugeot", "308", "3rd gen", [2021, 2026], EU, ["hatchback", "estate"],
         [PURETECH, BLUEHDI, eng("phev", "1.6 plug-in hybrid (180-225 hp)", "hybrid"),
          eng("ev", "e-308 electric", "ev", [2023, 2026])],
         ["Comfortable", "Modern safety equipment"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "peugeot_3008_3", "Peugeot", "3008", "3rd gen (incl. 5008 III)", [2024, 2026], EU, ["suv"],
         [eng("hybrid48", "1.2 Hybrid (136-145 hp, 48 V)", "hybrid"), eng("phev", "1.6 plug-in hybrid (195 hp)", "hybrid"),
          eng("ev", "E-3008 electric", "ev")]),
    page(FR, "peugeot_508_2", "Peugeot", "508", "2nd gen", [2018, 2026], EU, ["hatchback", "estate"],
         [PURETECH, eng("thp16", "1.6 PureTech (180-225 hp)", "gas"), eng("bluehdi", "1.5/2.0 BlueHDi (130-180 hp)", "diesel"),
          eng("phev", "1.6 plug-in hybrid (225-360 hp)", "hybrid")],
         ["Comfortable long-distance car", "Good to drive"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "citroen_c4_3", "Citroën", "C4", "3rd gen (incl. C4 X)", [2020, 2026], EU, ["hatchback", "sedan"],
         [PURETECH, BLUEHDI, eng("ev", "ë-C4 electric", "ev")],
         ["Very comfortable", "Electric version available"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "citroen_berlingo_3", "Citroën", "Berlingo", "3rd gen (incl. Peugeot Rifter/Partner, Opel Combo)", [2018, 2026], EU,
         ["van", "mpv"], [PURETECH, BLUEHDI, eng("ev", "Electric (ë-Berlingo)", "ev", [2021, 2026])],
         ["Very practical", "Huge boot"], STELLANTIS_PROBS,
         ["Many were work vans: check for overloading and high real mileage"]),
    page(FR, "citroen_c3_4", "Citroën", "C3", "4th gen (incl. C3 Aircross II)", [2024, 2026], EU, ["hatchback", "suv"],
         [eng("turbo100", "1.2 Turbo (100 hp)", "gas"), eng("hybrid48", "1.2 Hybrid (110-145 hp, 48 V)", "hybrid"),
          eng("ev", "ë-C3 electric", "ev")]),
    page(FR, "renault_captur_2", "Renault", "Captur", "2nd gen", [2019, 2026], EU, ["suv"],
         [eng("tce10", "1.0 TCe (90-100 hp, also LPG)", "gas"), eng("tce13", "1.3 TCe (130-160 hp)", "gas"),
          eng("dci15", "1.5 Blue dCi (95-115 hp)", "diesel"), eng("etech", "E-Tech hybrid / plug-in hybrid (145-160 hp)", "hybrid")],
         ["Compact and practical", "Comfortable"],
         [prob("edc_gearbox", ["tce13"]), prob("clio5_infotainment"), prob("adblue_clio5", ["dci15"])],
         ["Check every software update was done at the dealer"]),
    page(FR, "renault_clio_6", "Renault", "Clio", "6th gen", [2026, 2026], EU, ["hatchback"],
         [eng("tce12", "1.2 TCe (115 hp)", "gas"), eng("etech", "E-Tech full hybrid (160 hp)", "hybrid")]),
    page(FR, "dacia_duster_3", "Dacia", "Duster", "3rd gen", [2024, 2026], EU, ["suv"],
         [eng("tce10", "1.0 TCe ECO-G (100 hp, petrol + LPG)", "gas"), eng("tce12", "1.2 TCe mild hybrid (130 hp)", "gas"),
          eng("hybrid", "1.6/1.8 Hybrid (140-155 hp)", "hybrid")],
         vin={"wmi": ["UU1", "VGA"]}),

    # ---------------- Asia / US ----------------
    page(AU, "honda_civic_11", "Honda", "Civic", "11th gen", [2021, 2026], EUUS, ["hatchback", "sedan"],
         [eng("i20", "2.0 (158 hp, US)", "gas"), eng("t15", "1.5 turbo (180-200 hp, US)", "gas"),
          eng("ehev", "2.0 e:HEV hybrid (184 hp)", "hybrid"), eng("typer", "Type R 2.0 turbo (315-329 hp)", "gas")],
         ["Very reliable", "Great to drive"],
         [prob("sticky_steering", ["all"], [2022, 2024])],
         ["Sporty versions are often driven hard: check clutch, tires and brakes"]),
    page(AU, "honda_crv_6", "Honda", "CR-V", "6th gen", [2023, 2026], EUUS, ["suv"],
         [eng("t15", "1.5 turbo (190 hp)", "gas"), eng("ehev", "2.0 e:HEV hybrid (204 hp)", "hybrid"),
          eng("phev", "2.0 e:PHEV plug-in hybrid (184 hp)", "hybrid")]),
    page(AU, "honda_accord_10", "Honda", "Accord", "10th gen (US)", [2018, 2022], US, ["sedan"],
         [eng("t15", "1.5 turbo (192 hp)", "gas"), eng("t20", "2.0 turbo (252 hp)", "gas"),
          eng("hev", "2.0 hybrid (212 hp)", "hybrid")],
         ["Very reliable", "Roomy and comfortable"],
         [prob("silverado_ac", ["all"], None, "accord10_ac"), prob("civic9_infotainment", ["all"], None, "accord10_infotainment")],
         ["Check both keys and all driver-assist features work"]),
    page(AU, "honda_accord_11", "Honda", "Accord", "11th gen (US)", [2023, 2026], US, ["sedan"],
         [eng("t15", "1.5 turbo (192 hp)", "gas"), eng("hev", "2.0 hybrid (204 hp)", "hybrid")]),
    page(AU, "hyundai_tucson_nx4", "Hyundai / Kia", "Tucson / Sportage", "NX4 / NQ5", [2021, 2026], EUUS, ["suv"],
         [eng("tgdi", "1.6 T-GDi (150-180 hp, also mild hybrid)", "gas"), eng("hev", "1.6 T-GDi hybrid (230 hp)", "hybrid"),
          eng("phev", "1.6 T-GDi plug-in hybrid (265 hp)", "hybrid"), eng("crdi", "1.6 CRDi (115-136 hp)", "diesel"),
          eng("i25", "2.5 (US, 187 hp)", "gas")],
         ["Modern safety equipment", "Good value"],
         [prob("dct7", ["tgdi"]), prob("egr_dpf", ["crdi"])],
         ["A diesel used mostly in the city is a DPF risk"]),
    page(AU, "mazda_3_bp", "Mazda", "Mazda3", "BP (4th gen, incl. CX-30)", [2019, 2026], EUUS, ["hatchback", "sedan"],
         [eng("g20", "2.0 Skyactiv-G (122-150 hp)", "gas"), eng("g25", "2.5 / 2.5 turbo (US, 186-250 hp)", "gas"),
          eng("x20", "2.0 Skyactiv-X (180-186 hp)", "gas"), eng("d18", "1.8 Skyactiv-D (116 hp)", "diesel", [2019, 2021])],
         ["Great to drive", "Premium feel"],
         [prob("aeb_false_braking", ["all"], [2019, 2019]), prob("mazda3_infotainment")],
         ["Check both keys and all driver-assist features work"]),
    page(AU, "mazda_mx5_nd", "Mazda", "MX-5", "ND", [2015, 2026], EUUS, ["convertible"],
         [eng("g15", "1.5 Skyactiv-G (131-132 hp)", "gas"), eng("g20", "2.0 Skyactiv-G (160-184 hp)", "gas")],
         ["Fun rear-wheel drive", "Very reliable"],
         [prob("mx5_gearbox", ["all"], [2015, 2017])],
         ["Sporty versions are often driven hard: check clutch, tires and brakes"]),
    page(AU, "mazda_cx5_3", "Mazda", "CX-5", "3rd gen", [2025, 2026], EUUS, ["suv"],
         [eng("g25", "2.5 e-Skyactiv G (141-187 hp)", "gas")]),
    page(AU, "mitsubishi_asx_2", "Mitsubishi", "ASX", "2nd gen (Renault Captur based)", [2023, 2026], EU, ["suv"],
         [eng("t10", "1.0 MPI-T (91 hp)", "gas"), eng("t13", "1.3 DI-T mild hybrid (140-158 hp)", "gas"),
          eng("hev", "1.6 HEV full hybrid (143 hp)", "hybrid")]),
    page(AU, "mitsubishi_outlander_4", "Mitsubishi", "Outlander", "4th gen", [2022, 2026], EUUS, ["suv"],
         [eng("g25", "2.5 (US, 181 hp)", "gas"), eng("phev", "2.4 plug-in hybrid (248-302 hp)", "hybrid")]),
    page(AU, "nissan_altima_l34", "Nissan", "Altima", "L34 (6th gen)", [2019, 2026], US, ["sedan"],
         [eng("i25", "2.5 (188 hp)", "gas"), eng("vc20", "2.0 VC-Turbo (236-248 hp)", "gas", [2019, 2022])],
         ["Comfortable long-distance car", "Efficient"],
         [prob("cvt_judder"), prob("vc_turbo_recall", ["vc20"], [2019, 2022])],
         ["CVT failures are the main risk: get fluid-change records"]),
    page(AU, "nissan_leaf_3", "Nissan", "Leaf", "3rd gen", [2026, 2026], EUUS, ["suv"],
         [eng("ev", "Electric (52-75 kWh)", "ev")]),
    page(AU, "toyota_camry_xv80", "Toyota", "Camry", "XV80", [2025, 2026], EUUS, ["sedan"],
         [eng("hev", "2.5 hybrid (225-232 hp)", "hybrid")]),
    page(AU, "toyota_hilux_8", "Toyota", "Hilux", "8th gen (AN120/130)", [2015, 2026], EU, ["pickup"],
         [eng("gd24", "2.4 D-4D (150 hp)", "diesel"), eng("gd28", "2.8 D-4D (177-204 hp)", "diesel")],
         ["Tough and capable", "Capable 4x4"],
         [prob("hilux_dpf", ["gd28"], [2015, 2020]), prob("hilux_leaf")],
         ["4x4 versions often worked hard off-road: check underneath"]),
    page(AU, "toyota_tacoma_3", "Toyota", "Tacoma", "3rd gen", [2016, 2023], US, ["pickup"],
         [eng("i27", "2.7 (159 hp)", "gas"), eng("v6_35", "3.5 V6 (278 hp)", "gas")],
         ["Tough and capable", "Strong resale value"],
         [prob("auto_hunting", ["v6_35"])],
         ["4x4 versions often worked hard off-road: check underneath"]),
    page(AU, "toyota_tacoma_4", "Toyota", "Tacoma", "4th gen", [2024, 2026], US, ["pickup"],
         [eng("t24", "2.4 turbo (228-278 hp)", "gas"), eng("hev", "2.4 i-Force Max hybrid (326 hp)", "hybrid")]),
    page(AU, "toyota_prius_xw60", "Toyota", "Prius", "XW60 (5th gen)", [2023, 2026], EUUS, ["hatchback"],
         [eng("hev", "2.0 hybrid (196 hp)", "hybrid"), eng("phev", "2.0 plug-in hybrid (Prius Prime, 223 hp)", "hybrid")]),
    page(AU, "toyota_rav4_xa60", "Toyota", "RAV4", "XA60 (6th gen)", [2026, 2026], EUUS, ["suv"],
         [eng("hev", "2.5 hybrid", "hybrid"), eng("phev", "2.5 plug-in hybrid", "hybrid")]),
    page(AU, "tesla_model3_highland", "Tesla", "Model 3", "2024 facelift (Highland)", [2024, 2026], EUUS, ["sedan"],
         [eng("rwd", "Rear-wheel drive", "ev"), eng("lr", "Long Range all-wheel drive", "ev"), eng("perf", "Performance", "ev")]),
    page(AU, "tesla_modely_juniper", "Tesla", "Model Y", "2025 facelift (Juniper)", [2025, 2026], EUUS, ["suv"],
         [eng("rwd", "Rear-wheel drive", "ev"), eng("lr", "Long Range all-wheel drive", "ev"), eng("perf", "Performance", "ev")]),
    page(AU, "jeep_grand_cherokee_wl", "Jeep", "Grand Cherokee", "WL", [2022, 2026], EUUS, ["suv"],
         [eng("v6_36", "3.6 V6 (293 hp)", "gas"), eng("v8_57", "5.7 V8 (US, 357 hp)", "gas"),
          eng("phev", "2.0 4xe plug-in hybrid (375-380 hp)", "hybrid")],
         ["Capable 4x4, comfortable", "Comfortable"],
         [prob("jeep_4xe_recall", ["phev"]), prob("w166_airmatic", ["all"], None, "wl_air_susp")],
         ["Big, complex car: budget for expensive repairs"]),
    page(AU, "jeep_wrangler_jl", "Jeep", "Wrangler", "JL", [2018, 2026], EUUS, ["suv"],
         [eng("t20", "2.0 turbo (270 hp)", "gas"), eng("v6_36", "3.6 V6 (285 hp)", "gas"),
          eng("crd22", "2.2 diesel (EU, 200 hp)", "diesel"), eng("phev", "2.0 4xe plug-in hybrid (375-380 hp)", "hybrid", [2021, 2026])],
         ["Capable 4x4", "Strong resale value"],
         [prob("death_wobble"), prob("jeep_4xe_recall", ["phev"]), prob("jk_leaks")],
         ["Lifted or modified Jeeps need extra checks of steering and suspension"]),
    page(AU, "chevrolet_cruze_2", "Chevrolet", "Cruze", "2nd gen (J400)", [2016, 2019], US, ["sedan", "hatchback"],
         [eng("t14", "1.4 turbo (153 hp)", "gas"), eng("d16", "1.6 diesel (137 hp)", "diesel", [2017, 2019])],
         ["Efficient", "Cheap to buy and run"],
         [prob("cruze_pcv", ["t14"]), prob("coolant_housing_leak", ["t14"], None, "cruze2_coolant")],
         ["Check both keys and all driver-assist features work"]),
    page(AU, "chevrolet_silverado_t1", "Chevrolet", "Silverado / GMC Sierra", "T1 (4th gen)", [2019, 2026], US, ["pickup"],
         [eng("v8_53", "5.3 V8", "gas"), eng("v8_62", "6.2 V8 (L87)", "gas"), eng("t27", "2.7 turbo 4-cyl", "gas"),
          eng("d30", "3.0 Duramax diesel", "diesel")],
         ["Tough and capable", "Huge parts supply"],
         [prob("afm_lifters", ["v8_53", "v8_62"]), prob("gm_l87_recall", ["v8_62"], [2021, 2024]),
          prob("10r80_shift", ["all"], None, "t1_10speed")],
         ["Check how hard it worked: clutch, suspension and rust"]),
    page(AU, "chevrolet_equinox_4", "Chevrolet", "Equinox", "4th gen", [2025, 2026], US, ["suv"],
         [eng("t15", "1.5 turbo (175 hp)", "gas")]),
    page(AU, "subaru_outback_bt", "Subaru", "Outback / Legacy", "BT / BW (2020-2025)", [2020, 2025], EUUS, ["estate", "sedan"],
         [eng("fb25", "2.5 boxer (182 hp)", "gas"), eng("fa24", "2.4 turbo boxer (260 hp)", "gas")],
         ["Very safe, comfortable", "Spacious and capable"],
         [prob("eyesight_windshield"), prob("infotainment_golf8", ["all"], None, "outback_infotainment")],
         ["CVT failures are the main risk: get fluid-change records"]),
    page(AU, "suzuki_swift_5", "Suzuki", "Swift", "5th gen", [2024, 2026], EU, ["hatchback"],
         [eng("z12", "1.2 mild hybrid (83 hp)", "gas")]),
]

# Popular generations whose problems aren't drafted yet: pickable by name, years and engines (`not_listed`).
NL = dict(not_listed=True)
PAGES += [
    page(AU, "nissan_qashqai_j12", "Nissan", "Qashqai", "J12", [2021, 2026], EU, ["suv"],
         [eng("dig13", "1.3 DIG-T mild hybrid (140-158 hp)", "gas"), eng("epower", "1.5 e-Power (190 hp)", "hybrid", [2022, 2026])], **NL),
    page(AU, "nissan_xtrail_t33", "Nissan", "X-Trail / Rogue", "T33", [2021, 2026], EUUS, ["suv"],
         [eng("vc15", "1.5 VC-Turbo (163-201 hp)", "gas", [2022, 2026]), eng("epower", "1.5 e-Power (204-213 hp)", "hybrid", [2022, 2026]),
          eng("qr25", "2.5 (US, 181 hp)", "gas", [2021, 2022])],
         ["Comfortable", "Roomy and comfortable"],
         [prob("vc_turbo_recall", ["vc15"], [2022, 2024]), prob("cvt_judder", ["vc15", "qr25"], None, None, "occasional")],
         ["CVT failures are the main risk: get fluid-change records"]),
    page(AU, "nissan_juke_f16", "Nissan", "Juke", "F16", [2019, 2026], EU, ["suv"],
         [eng("dig10", "1.0 DIG-T (114 hp)", "gas"), eng("hev", "1.6 Hybrid (143 hp)", "hybrid", [2022, 2026])],
         ["Compact and practical", "Modern safety equipment"], [prob("dct7", ["dig10"])],
         ["Check every software update was done at the dealer"]),
    page(AU, "nissan_micra_k14", "Nissan", "Micra", "K14", [2017, 2024], EU, ["hatchback"],
         [eng("ig", "0.9/1.0 IG-T (90-117 hp)", "gas"), eng("i10", "1.0 (71 hp)", "gas"), eng("dci15", "1.5 dCi (90 hp)", "diesel", [2017, 2019])], **NL),
    page(AU, "nissan_micra_k13", "Nissan", "Micra", "K13", [2010, 2017], EU, ["hatchback"],
         [eng("i12", "1.2 (80 hp)", "gas"), eng("digs", "1.2 DIG-S (98 hp)", "gas")], **NL),
    page(AU, "nissan_sentra_b18", "Nissan", "Sentra", "B18", [2020, 2026], US, ["sedan"],
         [eng("i20", "2.0 (149 hp)", "gas")], ["Efficient", "Cheap to buy and run"],
         [prob("cvt_judder", ["all"], None, None, "occasional")], ["CVT failures are the main risk: get fluid-change records"]),
    page(AU, "toyota_yaris_xp210", "Toyota", "Yaris", "XP210 (4th gen)", [2020, 2026], EU, ["hatchback"],
         [eng("i10", "1.0 (72 hp)", "gas"), eng("i15", "1.5 (125 hp)", "gas"), eng("hev", "1.5 Hybrid (116-130 hp)", "hybrid")], **NL),
    page(AU, "honda_jazz_4", "Honda", "Jazz / Fit", "4th gen (hybrid)", [2020, 2026], EU, ["hatchback"],
         [eng("ehev", "1.5 e:HEV hybrid (109-122 hp)", "hybrid")], **NL),
    page(AU, "hyundai_i20_bc3", "Hyundai", "i20", "BC3 (3rd gen)", [2020, 2026], EU, ["hatchback"],
         [eng("mpi12", "1.2 MPI (79-84 hp)", "gas"), eng("tgdi10", "1.0 T-GDi (100-120 hp, also mild hybrid)", "gas"),
          eng("n16", "i20 N 1.6 T-GDi (204 hp)", "gas", [2021, 2024])], **NL),
    page(AU, "hyundai_elantra_ad", "Hyundai", "Elantra", "AD (6th gen)", [2016, 2020], EUUS, ["sedan"],
         [eng("i20", "2.0 (147 hp)", "gas"), eng("i16", "1.6 (128 hp)", "gas"), eng("t16", "1.6 turbo (201 hp)", "gas"),
          eng("t14", "1.4 turbo (128 hp)", "gas")], **NL),
    page(AU, "hyundai_elantra_cn7", "Hyundai", "Elantra", "CN7 (7th gen)", [2021, 2026], US, ["sedan"],
         [eng("i20", "2.0 (147 hp)", "gas"), eng("hev", "1.6 hybrid (139 hp)", "hybrid"), eng("n20", "Elantra N 2.0 turbo (276 hp)", "gas")], **NL),
    page(AU, "hyundai_santafe_tm", "Hyundai / Kia", "Santa Fe / Sorento", "TM / MQ4", [2018, 2026], EUUS, ["suv"],
         [eng("t16", "1.6 T-GDi hybrid / plug-in hybrid (230-265 hp)", "hybrid"), eng("crdi22", "2.2 CRDi (200 hp)", "diesel"),
          eng("i25", "2.4/2.5 (US, 185-191 hp)", "gas"), eng("t25", "2.0/2.5 turbo (US, 235-281 hp)", "gas")], **NL),
    page(AU, "hyundai_sonata_lf", "Hyundai / Kia", "Sonata / Optima", "LF / JF", [2015, 2020], EUUS, ["sedan", "estate"],
         [eng("i24", "2.0/2.4 (150-185 hp)", "gas"), eng("t16", "1.6 turbo (178-180 hp)", "gas"), eng("t20", "2.0 turbo (245 hp)", "gas"),
          eng("crdi", "1.7 CRDi (141 hp, EU Optima)", "diesel"), eng("hev", "2.0 hybrid / plug-in hybrid", "hybrid")],
         ["Roomy and comfortable", "Good value"],
         [prob("theta2_engine", ["i24", "t20"], [2015, 2019]), prob("egr_dpf", ["crdi"])],
         ["Check every software update was done at the dealer"]),
    page(AU, "kia_rio_picanto_2017", "Kia", "Rio / Picanto", "Rio YB / Picanto JA", [2017, 2026], EU, ["hatchback"],
         [eng("mpi10", "1.0 MPI (67 hp)", "gas"), eng("mpi12", "1.2 MPI (84 hp)", "gas"), eng("tgdi", "1.0 T-GDi (100-120 hp)", "gas"),
          eng("crdi", "1.4 CRDi (Rio, 77-90 hp)", "diesel", [2017, 2020])], **NL),
    page(AU, "mazda_2_dj", "Mazda", "Mazda2", "DJ", [2014, 2024], EU, ["hatchback"],
         [eng("g15", "1.5 Skyactiv-G (75-115 hp)", "gas"), eng("d15", "1.5 Skyactiv-D (105 hp)", "diesel", [2015, 2018])],
         ["Fun to drive", "Very reliable"], [prob("egr_dpf", ["d15"])], ["For lots of city driving, choose petrol over diesel"]),
    page(AU, "subaru_forester_sk", "Subaru", "Forester", "SK (5th gen)", [2019, 2024], EUUS, ["suv"],
         [eng("fb25", "2.5 boxer (182 hp)", "gas"), eng("ebox", "2.0 e-Boxer mild hybrid (150 hp)", "hybrid")],
         ["Very safe, comfortable", "Capable 4x4"], [prob("eyesight_windshield", ["all"], None, None, "occasional")],
         ["CVT failures are the main risk: get fluid-change records"]),
    page(AU, "subaru_impreza_gt", "Subaru", "Impreza / XV (Crosstrek)", "GT / GT XV", [2017, 2023], EUUS, ["hatchback", "sedan", "suv"],
         [eng("fb16", "1.6 boxer (114 hp)", "gas"), eng("fb20", "2.0 boxer (152 hp)", "gas"), eng("ebox", "2.0 e-Boxer mild hybrid (150 hp)", "hybrid")], **NL),
    page(AU, "subaru_outback_7", "Subaru", "Outback", "7th gen", [2026, 2026], US, ["suv"],
         [eng("fb25", "2.5 boxer (180 hp)", "gas"), eng("fa24", "2.4 turbo boxer (260 hp)", "gas")]),
    page(AU, "chevrolet_equinox_3", "Chevrolet", "Equinox", "3rd gen", [2018, 2024], US, ["suv"],
         [eng("t15", "1.5 turbo (170 hp)", "gas"), eng("t20", "2.0 turbo (252 hp)", "gas", [2018, 2020]),
          eng("d16", "1.6 diesel (137 hp)", "diesel", [2018, 2019])], **NL),
    page(AU, "tesla_model_s_2021", "Tesla", "Model S", "2021 refresh", [2021, 2026], EUUS, ["hatchback"],
         [eng("lr", "Long Range all-wheel drive", "ev"), eng("plaid", "Plaid", "ev")], **NL),
    page(VW, "vw_jetta_mk7", "Volkswagen", "Jetta", "Mk7", [2019, 2026], US, ["sedan"],
         [eng("tsi14", "1.4/1.5 TSI (147-158 hp)", "gas"), eng("gli", "GLI 2.0 TSI (228 hp)", "gas")],
         ["Efficient", "Roomy and comfortable"], [prob("coolant_housing_leak", ["tsi14"])],
         ["Prefer a full VW service history"]),
    page(FR, "renault_kangoo_3", "Renault", "Kangoo", "3rd gen (incl. Mercedes Citan, Nissan Townstar)", [2021, 2026], EU, ["van", "mpv"],
         [eng("tce13", "1.3 TCe (100-130 hp)", "gas"), eng("dci15", "1.5 Blue dCi (75-115 hp)", "diesel"), eng("ev", "E-Tech electric", "ev")],
         ["Very practical", "Huge boot"], [prob("edc_gearbox", ["tce13", "dci15"]), prob("adblue_clio5", ["dci15"])],
         ["Many were work vans: check for overloading and high real mileage"]),
    page(FR, "opel_zafira_c", "Opel / Vauxhall", "Zafira", "C (Tourer)", [2011, 2019], EU, ["mpv"],
         [eng("t14", "1.4 Turbo (120-140 hp)", "gas"), eng("t16", "1.6 Turbo (170-200 hp)", "gas"),
          eng("cdti16", "1.6 CDTI (120-136 hp)", "diesel"), eng("cdti20", "2.0 CDTI (110-170 hp)", "diesel")],
         ["Very practical", "Roomy and comfortable"],
         [prob("turbo14_pcv", ["t14"]), prob("egr_dpf", ["cdti16", "cdti20"])],
         ["Family cars: check the interior and rear seats for heavy wear"]),
    page(AU, "subaru_forester_6", "Subaru", "Forester", "6th gen", [2025, 2026], EUUS, ["suv"],
         [eng("fb25", "2.5 boxer (180 hp)", "gas"), eng("hev", "2.5 hybrid (194 hp)", "hybrid")]),
    page(AU, "subaru_impreza_6", "Subaru", "Impreza / XV (Crosstrek)", "6th gen (Crosstrek 3rd gen)", [2023, 2026], EUUS,
         ["hatchback", "suv"], [eng("fb20", "2.0 boxer (152 hp)", "gas"), eng("ebox", "2.0 e-Boxer mild hybrid (136 hp)", "hybrid"),
                                 eng("fb25", "2.5 boxer (US, 182 hp)", "gas")]),
    page(AU, "hyundai_sonata_dn8", "Hyundai", "Sonata", "DN8 (8th gen)", [2020, 2026], US, ["sedan"],
         [eng("i25", "2.5 (191 hp)", "gas"), eng("t16", "1.6 turbo (180 hp)", "gas"), eng("hev", "2.0 hybrid (192 hp)", "hybrid")], **NL),
    page(AU, "nissan_micra_6", "Nissan", "Micra", "6th gen (electric, Renault 5 based)", [2025, 2026], EU, ["hatchback"],
         [eng("ev", "Electric (40-52 kWh)", "ev")]),
    page(AU, "mazda_2_hybrid", "Mazda", "Mazda2", "Mazda2 Hybrid (Toyota Yaris based)", [2022, 2026], EU, ["hatchback"],
         [eng("hev", "1.5 hybrid (116-130 hp)", "hybrid")]),
    page(FG, "fiat_500_hybrid_2025", "Fiat", "500", "500 Hybrid (2025, on the 500e body)", [2025, 2026], EU, ["hatchback"],
         [eng("fire10", "1.0 mild hybrid (65 hp)", "gas")]),
]

# Round 2 (2026-12-21): bestsellers that share engines with pages we already have.
MQB_A0 = [prob("dsg7_dq200", ["tsi10", "tsi15"]), prob("coolant_housing_leak", ["tsi10", "tsi15"])]
PAGES += [
    page(VW, "skoda_kamiq_scala", "Skoda", "Kamiq / Scala", "1st gen (MQB A0)", [2019, 2026], EU, ["suv", "hatchback"],
         [eng("tsi10", "1.0 TSI (95-116 hp)", "gas"), eng("tsi15", "1.5 TSI (150 hp)", "gas"),
          eng("tdi16", "1.6 TDI (95-116 hp)", "diesel", [2019, 2021])],
         ["Roomy for its size", "Practical, efficient"], MQB_A0, ["A diesel used mostly in the city is a DPF risk"]),
    page(VW, "vw_tcross_taigo", "Volkswagen", "T-Cross / Taigo", "1st gen (MQB A0)", [2019, 2026], EU, ["suv"],
         [eng("tsi10", "1.0 TSI (95-116 hp)", "gas"), eng("tsi15", "1.5 TSI (150 hp)", "gas"),
          eng("tdi16", "1.6 TDI (95 hp)", "diesel", [2019, 2021])],
         ["Compact and practical", "Modern safety equipment"], MQB_A0, ["A diesel used mostly in the city is a DPF risk"]),
    page(VW, "seat_arona_1", "Seat", "Arona", "1st gen", [2017, 2026], EU, ["suv"],
         [eng("tsi10", "1.0 TSI (95-116 hp)", "gas"), eng("tsi15", "1.5 TSI (150 hp)", "gas"),
          eng("tdi16", "1.6 TDI (95-115 hp)", "diesel", [2017, 2021]), eng("tgi", "1.0 TGI (CNG, 90 hp)", "gas")],
         ["Good to drive", "Compact and practical"], MQB_A0, ["A diesel used mostly in the city is a DPF risk"]),
    page(FG, "ford_puma_2", "Ford", "Puma", "2nd gen (crossover)", [2019, 2026], EU, ["suv"],
         [eng("eb10", "1.0 EcoBoost / mild hybrid (95-155 hp)", "gas"), eng("st15", "1.5 EcoBoost ST (200 hp)", "gas", [2020, 2026]),
          eng("ev", "Puma Gen-E electric", "ev", [2025, 2026])],
         ["Great to drive", "Practical"], [prob("ecoboost10_coolant", ["eb10"])],
         ["For the 1.0 EcoBoost, ask about the oil-bath timing belt condition and the oil used"]),
    page(AU, "hyundai_kona_os", "Hyundai", "Kona / Kona Electric", "1st gen (OS)", [2017, 2023], EUUS, ["suv"],
         [eng("tgdi10", "1.0 T-GDi (120 hp)", "gas"), eng("tgdi16", "1.6 T-GDi (177-198 hp)", "gas"),
          eng("i20", "2.0 (147 hp, US)", "gas"), eng("hev", "1.6 hybrid (141 hp)", "hybrid", [2019, 2023]),
          eng("crdi", "1.6 CRDi (115-136 hp)", "diesel", [2018, 2021]), eng("ev", "Kona Electric (39-64 kWh)", "ev", [2018, 2023])],
         ["Compact and practical", "Electric version available"],
         [prob("kona_ev_recall", ["ev"], [2018, 2020]), prob("dct7", ["tgdi16", "hev"])],
         ["Check every software update was done at the dealer"]),
    page(AU, "hyundai_kona_sx2", "Hyundai", "Kona / Kona Electric", "2nd gen (SX2)", [2023, 2026], EUUS, ["suv"],
         [eng("tgdi10", "1.0 T-GDi (120 hp)", "gas"), eng("tgdi16", "1.6 T-GDi (138-198 hp)", "gas"),
          eng("hev", "1.6 hybrid (141 hp)", "hybrid"), eng("ev", "Kona Electric (48-65 kWh)", "ev")]),
    page(FR, "opel_grandland_x", "Opel / Vauxhall", "Grandland", "X (1st gen)", [2017, 2024], EU, ["suv"],
         [PURETECH, eng("bluehdi", "1.5/2.0 BlueHDi (130-177 hp)", "diesel"),
          eng("phev", "1.6 plug-in hybrid (225-300 hp)", "hybrid", [2020, 2024])],
         ["Comfortable", "Modern safety equipment"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "opel_grandland_2", "Opel / Vauxhall", "Grandland", "2nd gen", [2024, 2026], EU, ["suv"],
         [eng("hybrid48", "1.2 Hybrid (136-145 hp, 48 V)", "hybrid"), eng("phev", "1.6 plug-in hybrid (195 hp)", "hybrid"),
          eng("ev", "Grandland Electric", "ev")]),
    page(FR, "opel_crossland_x", "Opel / Vauxhall", "Crossland", "X (1st gen)", [2017, 2024], EU, ["suv"],
         [PURETECH, BLUEHDI], ["Compact and practical", "Comfortable"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "citroen_c5_aircross_1", "Citroën", "C5 Aircross", "1st gen", [2018, 2025], EU, ["suv"],
         [PURETECH, eng("thp16", "1.6 PureTech (180 hp)", "gas"), eng("bluehdi", "1.5/2.0 BlueHDi (130-180 hp)", "diesel"),
          eng("phev", "1.6 plug-in hybrid (225 hp)", "hybrid", [2020, 2025])],
         ["Very comfortable", "Very practical"], STELLANTIS_PROBS,
         ["Buy the best-maintained one you can find; rust and timing belt history matter most"]),
    page(FR, "citroen_c5_aircross_2", "Citroën", "C5 Aircross", "2nd gen", [2025, 2026], EU, ["suv"],
         [eng("hybrid48", "1.2 Hybrid (145 hp, 48 V)", "hybrid"), eng("phev", "1.6 plug-in hybrid (195 hp)", "hybrid"),
          eng("ev", "ë-C5 Aircross electric", "ev")]),
    page(FR, "renault_arkana_1", "Renault", "Arkana", "1st gen", [2021, 2026], EU, ["suv"],
         [eng("tce13", "1.3 TCe mild hybrid (140-160 hp)", "gas"), eng("etech", "E-Tech hybrid (145 hp)", "hybrid")],
         ["Comfortable", "Modern and efficient"], [prob("edc_gearbox", ["tce13"]), prob("clio5_infotainment")],
         ["Check every software update was done at the dealer"]),
    page(AU, "toyota_chr_1", "Toyota", "C-HR", "1st gen", [2016, 2023], EUUS, ["suv"],
         [eng("t12", "1.2 turbo (116 hp)", "gas"), eng("i20", "2.0 (144 hp, US)", "gas"), eng("hev18", "1.8 hybrid (122 hp)", "hybrid"),
          eng("hev20", "2.0 hybrid (184 hp)", "hybrid", [2019, 2023])], **NL),
    page(AU, "toyota_chr_2", "Toyota", "C-HR", "2nd gen", [2023, 2026], EU, ["suv"],
         [eng("hev18", "1.8 hybrid (140 hp)", "hybrid"), eng("hev20", "2.0 hybrid (197 hp)", "hybrid"),
          eng("phev", "2.0 plug-in hybrid (223 hp)", "hybrid")]),
]

# Round 3: the newer generations of sister models (S-Max/Galaxy, Scenic, S60/V60, Prius+, GL/GLS, 2 Series AT).
PAGES += [
    page(FG, "ford_smax_galaxy_2", "Ford", "S-Max / Galaxy", "Mk2", [2015, 2023], EU, ["mpv"],
         [eng("eb15", "1.5 EcoBoost (160 hp)", "gas", [2015, 2019]), eng("eb20", "2.0 EcoBoost (240 hp)", "gas", [2015, 2018]),
          eng("tdci", "2.0 TDCi (120-210 hp)", "diesel", [2015, 2018]), eng("ecoblue", "2.0 EcoBlue (150-240 hp)", "diesel", [2018, 2023]),
          eng("hev", "2.5 hybrid (190 hp)", "hybrid", [2021, 2023])],
         ["Very practical", "Comfortable long-distance car"],
         [prob("egr_dpf", ["tdci", "ecoblue"]), prob("adblue", ["ecoblue"])],
         ["Family cars: check the interior and rear seats for heavy wear"]),
    page(FR, "renault_scenic_4", "Renault", "Scenic", "4th gen (incl. Grand Scenic)", [2016, 2022], EU, ["mpv"],
         [eng("tce13", "1.2/1.3 TCe (115-160 hp)", "gas"), eng("dci", "1.5/1.6/1.7 dCi (110-160 hp)", "diesel")],
         ["Very practical", "Comfortable"],
         [prob("edc_gearbox", ["tce13", "dci"]), prob("adblue_clio5", ["dci"], [2018, 2022])],
         ["Family cars: check the interior and rear seats for heavy wear"]),
    page(FG, "volvo_s60_v60_3", "Volvo", "S60 / V60", "3rd / 2nd gen (2018-)", [2018, 2026], EUUS, ["sedan", "estate"],
         [eng("t5", "T4/T5/B4/B5 2.0 petrol (190-250 hp)", "gas"), eng("d4", "D3/D4 2.0 diesel (150-190 hp)", "diesel", [2018, 2020]),
          eng("t8", "T6/T8 plug-in hybrid (340-455 hp)", "hybrid")],
         ["Very safe, comfortable", "Comfortable long-distance car"],
         [prob("drive_e_oil", ["t5"], [2018, 2019]), prob("xc90_sensus"), prob("egr_dpf", ["d4"])],
         ["A diesel used mostly in the city is a DPF risk"]),
    page(AU, "toyota_prius_plus", "Toyota", "Prius+", "ZVW40 (Prius v)", [2012, 2021], EUUS, ["mpv"],
         [eng("hev", "1.8 hybrid (136 hp)", "hybrid")],
         ["Very practical", "Hybrids are very economical"], [prob("xw30_egr")],
         ["Many hybrids were taxis: check real mileage"]),
    page(FG, "mb_gl_x166", "Mercedes-Benz", "GL / GLS", "X166", [2012, 2019], EUUS, ["suv"],
         [eng("v6d", "GL 350 d / GLS 350 d 3.0 V6 diesel", "diesel"), eng("v6", "GL 400 / GLS 400 3.0 V6", "gas"),
          eng("v8", "GL 500 / GLS 500 4.7 V8", "gas")],
         ["Roomy 3-row SUV", "Comfortable premium SUV"],
         [prob("w166_airmatic"), prob("adblue_golf8", ["v6d"])],
         ["Big, complex car: budget for expensive repairs"]),
    page(FG, "mb_gls_x167", "Mercedes-Benz", "GLS", "X167", [2019, 2026], EUUS, ["suv"],
         [eng("i6", "GLS 450 3.0 mild hybrid (367-381 hp)", "gas"), eng("i6d", "GLS 350 d / 400 d 2.9 (286-330 hp)", "diesel"),
          eng("v8", "GLS 580 4.0 V8 mild hybrid", "gas")],
         ["Roomy 3-row SUV", "Capable and luxurious"],
         [prob("w166_airmatic"), prob("adblue_golf8", ["i6d"])],
         ["Big, complex car: budget for expensive repairs"]),
    page(FG, "bmw_2at_u06", "BMW", "2 Series Active Tourer", "U06", [2022, 2026], EU, ["mpv"],
         [eng("b38", "216/218/220 1.5 (122-170 hp)", "gas"), eng("b47", "218d/220d 2.0 (150-163 hp)", "diesel"),
          eng("phev", "225e/230e plug-in hybrid (245-326 hp)", "hybrid")]),
]

# Round 3: older generations still common in Romania (average car age ~17 years).
OLD_TIP = "At this age, condition matters more than the engine: look hard for rust and service history"
PAGES += [
    page(FG, "bmw_3_e46", "BMW", "3 Series", "E46", [1998, 2006], EUUS, ["sedan", "estate", "coupe", "convertible", "hatchback"],
         [eng("n42", "316i/318i 1.8/2.0 (115-143 hp)", "gas"), eng("m54", "320i-330i six-cylinder (150-231 hp)", "gas"),
          eng("m47", "318d/320d 2.0 (115-150 hp)", "diesel"), eng("m57", "330d 3.0 (184-204 hp)", "diesel")],
         ["Rear-wheel drive handling", "Smooth six-cylinder engines"],
         [prob("cooling_plastic"), prob("vanos", ["n42", "m54"]), prob("e46_subframe"), prob("swirl_flaps", ["m47", "m57"]),
          prob("window_regulators_mk4")], [OLD_TIP]),
    page(FG, "bmw_5_e39", "BMW", "5 Series", "E39", [1995, 2004], EUUS, ["sedan", "estate"],
         [eng("m54", "520i-530i six-cylinder (150-231 hp)", "gas"), eng("v8", "535i/540i V8 (235-286 hp)", "gas"),
          eng("diesel", "520d/525d/530d (136-193 hp)", "diesel")],
         ["Comfortable long-distance car", "Smooth six-cylinder engines"],
         [prob("cooling_plastic"), prob("vanos", ["m54", "v8"]), prob("swirl_flaps", ["diesel"]), prob("front_arms_b5")], [OLD_TIP]),
    page(VW, "audi_a4_b5", "Audi", "A4", "B5", [1994, 2001], EU, ["sedan", "estate"],
         [eng("t18", "1.8 / 1.8 T (125-150 hp)", "gas"), eng("v6", "2.4/2.8 V6 (165-193 hp)", "gas"),
          eng("tdi19", "1.9 TDI (90-115 hp)", "diesel"), eng("tdi25", "2.5 V6 TDI (150 hp)", "diesel", [1997, 2001])],
         ["Comfortable long-distance car", "Quattro available"],
         [prob("ignition_coils_18t", ["t18"]), prob("oil_sludge_18t", ["t18"]), prob("v6tdi_camshafts", ["tdi25"]),
          prob("timing_belt_mk4"), prob("front_arms_b5"), prob("rust_b5")], [OLD_TIP]),
    page(VW, "audi_a4_b6", "Audi", "A4", "B6", [2000, 2004], EU, ["sedan", "estate", "convertible"],
         [eng("t18", "1.8 T (150-190 hp)", "gas"), eng("petrol", "2.0/3.0 petrol (130-220 hp)", "gas"),
          eng("tdi19", "1.9 TDI (100-130 hp)", "diesel"), eng("tdi25", "2.5 V6 TDI (155-180 hp)", "diesel")],
         ["Comfortable long-distance car", "Quattro available"],
         [prob("multitronic"), prob("ignition_coils_18t", ["t18"]), prob("oil_sludge_18t", ["t18"]), prob("v6tdi_camshafts", ["tdi25"]),
          prob("timing_belt_mk4"), prob("front_arms_b5")],
         ["Avoid Multitronic (CVT) automatics without proof of repair"]),
    page(VW, "audi_a6_c5", "Audi", "A6", "C5", [1997, 2004], EU, ["sedan", "estate"],
         [eng("t18", "1.8 T (150 hp)", "gas"), eng("v6", "2.4/2.8/3.0 V6 (165-220 hp)", "gas"),
          eng("tdi19", "1.9 TDI (110-130 hp)", "diesel"), eng("tdi25", "2.5 V6 TDI (150-180 hp)", "diesel")],
         ["Comfortable long-distance car", "Quattro available"],
         [prob("multitronic"), prob("v6tdi_camshafts", ["tdi25"]), prob("oil_sludge_18t", ["t18"]), prob("timing_belt_mk4"),
          prob("front_arms_b5")], ["Avoid Multitronic (CVT) automatics without proof of repair"]),
    page(VW, "audi_a3_8l", "Audi", "A3", "8L", [1996, 2003], EU, ["hatchback"],
         [eng("i16", "1.6 (101-102 hp)", "gas"), eng("t18", "1.8 / 1.8 T (125-225 hp)", "gas"), eng("tdi19", "1.9 TDI (90-130 hp)", "diesel")],
         ["Solid small car with a quality feel", "1.9 TDI is famously durable"],
         [prob("ignition_coils_18t", ["t18"]), prob("timing_belt_mk4"), prob("window_regulators_mk4"), prob("instrument_cluster_mk4"),
          prob("rust_mk4")], ["The 1.6 MPI and 1.9 TDI are the simplest, most durable choices"]),
    page(FR, "opel_astra_g", "Opel / Vauxhall", "Astra", "G", [1998, 2004], EU, ["hatchback", "sedan", "estate", "coupe", "convertible"],
         [eng("i14", "1.4/1.6 16v (90-103 hp)", "gas"), eng("i18", "1.8/2.0 16v (116-136 hp)", "gas"),
          eng("dti", "1.7/2.0/2.2 DTI (65-125 hp)", "diesel")],
         ["Cheap parts", "Simple mechanics"],
         [prob("ignition_coils", ["i14", "i18"]), prob("timing_belt_due", ["i14", "i18"])],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(FR, "opel_corsa_c", "Opel / Vauxhall", "Corsa", "C", [2000, 2006], EU, ["hatchback"],
         [eng("z10", "1.0/1.2 Twinport (58-80 hp)", "gas"), eng("z14", "1.4 16v (90 hp)", "gas"),
          eng("cdti", "1.3 CDTI / 1.7 DI (70-100 hp)", "diesel")],
         ["Cheap to run", "Cheap parts"],
         [prob("ecotec_chain", ["z10"]), prob("easytronic"), prob("ignition_coils", ["z14"])],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(FG, "ford_focus_1", "Ford", "Focus", "Mk1", [1998, 2004], EUUS, ["hatchback", "sedan", "estate"],
         [eng("zetec", "1.4/1.6/1.8/2.0 Zetec (75-130 hp)", "gas"), eng("tddi", "1.8 TDDi / TDCi (75-115 hp)", "diesel")],
         ["Great to drive", "Cheap parts"],
         [prob("rear_springs"), prob("focus2_rust"), prob("timing_belt_due", ["zetec"])],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(FG, "ford_mondeo_3", "Ford", "Mondeo", "Mk3", [2000, 2007], EU, ["hatchback", "sedan", "estate"],
         [eng("duratec", "1.8/2.0 Duratec (110-145 hp)", "gas"), eng("v6", "2.5/3.0 V6 (170-226 hp)", "gas"),
          eng("tdci", "2.0/2.2 TDCi / TDDi (90-155 hp)", "diesel")],
         ["Comfortable long-distance car", "Cheap parts"],
         [prob("fiesta6_rust"), prob("dual_mass_flywheel", ["tdci"])],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(FG, "ford_kuga_1", "Ford", "Kuga", "Mk1", [2008, 2012], EU, ["suv"],
         [eng("tdci", "2.0 TDCi (136-163 hp)", "diesel"), eng("t25", "2.5 five-cylinder turbo (200 hp)", "gas")],
         ["Good to drive", "Comfortable"],
         [prob("egr_dpf", ["tdci"]), prob("dual_mass_flywheel", ["tdci"])],
         ["A diesel used mostly in the city is a DPF risk"]),
    page(FR, "renault_clio_2", "Renault", "Clio", "2nd gen (incl. Symbol/Thalia)", [1998, 2012], EU, ["hatchback", "sedan"],
         [eng("i12", "1.2 8v / 16v (58-75 hp)", "gas"), eng("i14", "1.4/1.6 16v (95-110 hp)", "gas"),
          eng("dci15", "1.5 dCi (65-100 hp)", "diesel", [2001, 2012])],
         ["Cheap to run", "Cheap parts"],
         [prob("ignition_coils", ["i14"]), prob("timing_belt_due", ["i12", "i14"]), prob("dci_injectors", ["dci15"])],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(FR, "renault_laguna_2", "Renault", "Laguna", "2nd gen", [2001, 2007], EU, ["hatchback", "estate"],
         [eng("i16", "1.6/1.8/2.0 16v (110-140 hp)", "gas"), eng("dci19", "1.9 dCi (100-130 hp)", "diesel"),
          eng("dci22", "2.2 dCi (150 hp)", "diesel")],
         ["Comfortable long-distance car", "Good safety ratings"],
         [prob("dci_injectors", ["dci19", "dci22"]), prob("laguna3_keycard"), prob("dual_mass_flywheel", ["dci19", "dci22"])],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(VW, "skoda_fabia_1", "Skoda", "Fabia", "1st gen (6Y)", [1999, 2007], EU, ["hatchback", "estate", "sedan"],
         [eng("htp12", "1.2 HTP three-cylinder (54-64 hp)", "gas"), eng("i14", "1.4 (60-100 hp)", "gas"),
          eng("tdi", "1.4/1.9 TDI / SDI (64-130 hp)", "diesel")],
         ["Cheap to run", "1.9 TDI is famously durable"],
         [prob("mpi12_chain", ["htp12"]), prob("timing_belt_mk4", ["i14", "tdi"]), prob("window_regulators_mk4"), prob("rust_oct1")],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(VW, "vw_polo_9n", "Volkswagen", "Polo", "9N / 9N3", [2001, 2009], EU, ["hatchback", "sedan"],
         [eng("htp12", "1.2 three-cylinder (55-70 hp)", "gas"), eng("i14", "1.4 16v (75-80 hp)", "gas"),
          eng("tdi", "1.4/1.9 TDI (70-130 hp)", "diesel")],
         ["Solid small car with a quality feel", "Cheap to run"],
         [prob("mpi12_chain", ["htp12"]), prob("timing_belt_mk4", ["i14", "tdi"]), prob("window_regulators_mk4")],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(FG, "mb_e_w210", "Mercedes-Benz", "E-Class", "W210", [1995, 2002], EUUS, ["sedan", "estate"],
         [eng("petrol", "E 200-E 430 petrol (136-279 hp)", "gas"), eng("cdi", "E 200 CDI-E 320 CDI (102-197 hp)", "diesel", [1998, 2002]),
          eng("old_d", "E 220 D-E 300 TD (older diesels)", "diesel", [1995, 1999])],
         ["Comfortable long-distance car", "Durable diesels"],
         [prob("rust_b5", ["all"], None, None, "common"), prob("om646_injectors", ["cdi"]), prob("front_arms_b5")],
         ["Buy on condition: rust and service history matter most at this age"]),
    page(AU, "honda_civic_7", "Honda", "Civic", "7th gen", [2001, 2005], EUUS, ["hatchback", "sedan", "coupe"],
         [eng("i14", "1.4/1.6 (75-110 hp)", "gas"), eng("i17", "1.7 (US, 115-127 hp)", "gas"),
          eng("ctdi", "1.7 CTDi (100 hp)", "diesel"), eng("typer", "Type R 2.0 (200 hp)", "gas")],
         ["Very reliable", "Cheap to run"],
         [prob("auto_slipping", ["i17"]), prob("rust")],
         ["Buy on condition: rust and service history matter most at this age"]),
]

# Pages that already cover a sister model ("incl. 5008"): name it, so picking "Peugeot 5008" finds the page.
RENAME = {
    "ford_focus_2": ("Focus / C-Max", "Mk2"),
    "ford_focus_3": ("Focus / C-Max", "Mk3 (incl. US Focus)"),
    "ford_mondeo_4": ("Mondeo / S-Max / Galaxy", "Mk4"),
    "bmw_x1_f48": ("X1 / 2 Series Active Tourer", "F48 / F45"),
    "mb_a_w169": ("A-Class / B-Class", "W169 / W245"),
    "mb_a_w176": ("A-Class / B-Class / CLA / GLA", "W176 / W246 / C117 / X156"),
    "mb_a_w177": ("A-Class / B-Class / CLA / GLA", "W177 / W247 / C118 / H247"),
    "mb_ml_w164": ("M-Class / GL", "W164 / X164"),
    "volvo_xc60_1": ("XC60 / S60 / V60", "1st gen (S60/V60 2010-2018)"),
    "peugeot_3008_1": ("3008 / 5008", "1st gen"),
    "peugeot_3008_2": ("3008 / 5008", "2nd gen"),
    "peugeot_3008_3": ("3008 / 5008", "3rd gen"),
    "citroen_c3_3": ("C3 / C3 Aircross", "3rd gen"),
    "citroen_c3_4": ("C3 / C3 Aircross", "4th gen"),
    "citroen_c4_1": ("C4 / C4 Picasso", "1st gen"),
    "citroen_c4_2": ("C4 / C4 Picasso", "2nd gen"),
    "citroen_c4_3": ("C4 / C4 X", "3rd gen"),
    "renault_megane_2": ("Megane / Scenic", "2nd gen"),
    "renault_megane_3": ("Megane / Scenic / Fluence", "3rd gen"),
    "toyota_prius_xw30": ("Prius", "XW30 (3rd gen)"),
    "mazda_3_bp": ("Mazda3 / CX-30", "BP (4th gen)"),
    "dacia_logan_1": ("Logan / Sandero", "1st gen (incl. MCV)"),
}

# Generations still on sale: extend their years (and mark for review).
EXTEND = {
    "ford_focus_3": 2019,
    "volvo_xc90_2": 2026,
    "audi_a4_b9": 2025,
    "mazda_6_gj": 2024,
    "renault_megane_4": 2024,
    "suzuki_vitara_ly": 2026,
}
SHORTEN = {
    # The successor arrived: the older page ends when it was replaced.
    "vw_t_roc": 2025,
    "citroen_c3_3": 2024,
    "nissan_leaf": 2025,
}


def find_page(pid):
    for f in MODEL_FILES:
        for m in files[f]["models"]:
            if m["id"] == pid:
                return m
    return None


new_ids = {m["id"] for _, m in PAGES}
for f in MODEL_FILES:
    files[f]["models"] = [m for m in files[f]["models"] if m["id"] not in new_ids]
for f, m in PAGES:
    files[f]["models"].append(m)

for pid, (model, gen) in RENAME.items():
    m = find_page(pid)
    if m is None:
        raise SystemExit(f"no page {pid}")
    m["model"], m["generation"] = model, gen
    m["review"] = REVIEW

for pid, to in {**EXTEND, **SHORTEN}.items():
    m = find_page(pid)
    if m is None:
        raise SystemExit(f"no page {pid}")
    m["years"][1] = to
    for e in m["engines"]:
        if "years" in e and e["years"][1] > to:
            e["years"][1] = to
    for p in m["problems"]:
        if "years" in p and p["years"][1] > to:
            p["years"][1] = to
    m["review"] = REVIEW

for f in MODEL_FILES:
    files[f]["_meta"]["note"] = files[f]["_meta"]["note"].split(" Pages marked `review`")[0] + (
        " Pages marked `review` were added or changed in the 2026-12 sweep (newer cars up to 2026); `too_new` pages"
        " list no problems on purpose."
    )
    with open(f, "w") as out:
        out.write(json.dumps(files[f], ensure_ascii=False, indent=1) + "\n")

# Catalog: names sold up to 2026 that were missing (name, bodies, years, engines).
CATALOG_ADD = {
    "Volkswagen": [["Tayron", ["suv"], [2024, None], [["1.5 eTSI (150 hp)", "gas"], ["2.0 TSI (204-265 hp)", "gas"],
                    ["2.0 TDI (150-193 hp)", "diesel"], ["1.5 eHybrid plug-in hybrid (204-272 hp)", "hybrid"]]]],
    "Toyota": [["C-HR+", ["suv"], [2025, None], [["Electric", "ev"]]],
               ["Grand Highlander", ["suv"], [2024, None], [["2.4 turbo (265 hp)", "gas"], ["2.5 hybrid (245 hp)", "hybrid"],
                                                            ["2.4 Hybrid Max (362 hp)", "hybrid"]]]],
    "Lexus": [["TX", ["suv"], [2024, None], [["2.4 turbo (275 hp)", "gas"], ["3.5 V6 plug-in hybrid (406 hp)", "hybrid"],
                                            ["2.4 turbo hybrid (366 hp)", "hybrid"]]]],
    "Kia": [["EV4", ["hatchback", "sedan"], [2025, None], [["Electric", "ev"]]],
            ["K4", ["sedan", "hatchback"], [2025, None], [["2.0 (147 hp)", "gas"], ["1.6 turbo (190 hp)", "gas"]]]],
    "Hyundai": [["Ioniq 9", ["suv"], [2025, None], [["Electric", "ev"]]]],
    "Ford": [["Tourneo Courier", ["mpv"], [2023, None], [["1.0 EcoBoost (125 hp)", "gas"], ["Electric", "ev", 2024, None]]]],
    "Audi": [["A6 e-tron", ["sedan", "estate"], [2024, None], [["Electric", "ev"]]]],
    "Volvo": [["ES90", ["sedan"], [2025, None], [["Electric", "ev"]]]],
    "Mazda": [["6e", ["sedan"], [2025, None], [["Electric", "ev"]]],
              ["CX-70", ["suv"], [2024, None], [["3.3 turbo mild hybrid (280-340 hp)", "gas"], ["2.5 plug-in hybrid (323 hp)", "hybrid"]]]],
    "DS": [["N°8", ["suv"], [2025, None], [["Electric", "ev"]]]],
    "Chevrolet": [["Equinox EV", ["suv"], [2024, None], [["Electric", "ev"]]],
                  ["Blazer EV", ["suv"], [2024, None], [["Electric", "ev"]]],
                  ["Silverado EV", ["pickup"], [2024, None], [["Electric", "ev"]]]],
    "Cadillac": [["Optiq", ["suv"], [2025, None], [["Electric", "ev"]]]],
    "Buick": [["Envista", ["suv"], [2024, None], [["1.2 turbo (137 hp)", "gas"]]]],
    "Smart": [["#5", ["suv"], [2025, None], [["Electric", "ev"]]]],
}
CATALOG_YEARS = {
    # Models that ended, per the 2026 line-ups in Europe and the US.
    ("Audi", "A4"): 2025,
    ("Audi", "A1"): 2025,
    ("Subaru", "Legacy"): 2025,
    ("Chevrolet", "Aveo"): 2015,
    ("Renault", "Fluence"): 2016,
    ("Audi", "e-tron"): 2025,
    ("Ford", "Edge"): 2024,
    ("Ford", "Escape"): 2025,
    ("Toyota", "Venza"): 2024,
    ("Kia", "Rio"): 2023,
    ("Kia", "Forte"): 2024,
}

cat = json.load(open("data/catalog.json"))
by_make = {m["make"]: m for m in cat["makes"]}
for make, models in CATALOG_ADD.items():
    entry = by_make[make]
    names = {m["name"] for m in entry["models"]}
    for name, body, years, engines in models:
        if name in names:
            continue
        entry["models"].append({"name": name, "body": body, "years": years, "engines": engines})
for (make, name), to in CATALOG_YEARS.items():
    for m in by_make[make]["models"]:
        if m["name"] == name:
            m["years"][1] = to
cat["_meta"]["note"] = cat["_meta"]["note"].split(" 2026-12 sweep:")[0] + (
    " 2026-12 sweep: names sold up to 2026 added (Tayron, Grand Highlander, Ioniq 9, EV4, K4, ES90, 6e, CX-70, N°8,"
    " Equinox EV and more); owner/mechanic to review."
)
# Same layout as build.py writes: one model per line.
lines = ['{', ' "_meta": ' + json.dumps(cat["_meta"], ensure_ascii=False) + ",", ' "makes": [']
for i, mk in enumerate(cat["makes"]):
    lines.append('  {"make": ' + json.dumps(mk["make"], ensure_ascii=False) + ', "models": [')
    for j, m in enumerate(mk["models"]):
        lines.append("   " + json.dumps(m, ensure_ascii=False) + ("," if j < len(mk["models"]) - 1 else ""))
    lines.append("  ]}" + ("," if i < len(cat["makes"]) - 1 else ""))
lines += [" ]", "}"]
open("data/catalog.json", "w").write("\n".join(lines) + "\n")
print(f"{len(PAGES)} pages ({sum(1 for _, m in PAGES if m.get('too_new'))} too new), "
      f"{sum(len(v) for v in CATALOG_ADD.values())} catalog names")

# The mechanic's list (docs/mechanic-review-newer-cars.md), rebuilt from the data every run.
rows = {"probs": [], "too": [], "nl": []}
for f in MODEL_FILES:
    for m in files[f]["models"]:
        if "review" not in m:
            continue
        name = f"{m['make']} {m['model']} · {m['generation']} ({m['years'][0]}–{m['years'][1]})"
        if m.get("too_new"):
            rows["too"].append(name)
        elif m.get("not_listed"):
            rows["nl"].append(name)
        else:
            rows["probs"].append((name, [p["title"] for p in m["problems"]]))
doc = [
    "# Mechanic review: newer cars (2026-12 sweep)",
    "",
    "Added or changed in `data/models/*.json` by `scripts/catalog/generations_2026.py` (every page carries `\"review\"`).",
    "AI-drafted from general knowledge. Please check the years, the engines and the problems below.",
    "",
    "## Pages with problems (check each problem applies to this generation and engine)",
    "",
]
for name, titles in rows["probs"]:
    doc.append(f"- **{name}**")
    doc += [f"  - {t}" for t in titles]
doc += ["", "## Too new for known problems (no problems on purpose; check years and engines only)", ""]
doc += [f"- {n}" for n in rows["too"]]
doc += ["", "## Problems not drafted yet (pickable by name, years and engines; check years and engines)", ""]
doc += [f"- {n}" for n in rows["nl"]]
doc += [
    "",
    "Pages renamed to include a sister model they already described (e.g. `3008 / 5008`, `Mazda3 / CX-30`,",
    "`A-Class / B-Class / CLA / GLA`) are in the first list too.",
    "",
    "Also: catalog names added in `data/catalog.json` (" + ", ".join(n for v in CATALOG_ADD.values() for n, *_ in v) + ")",
    "and end years (" + ", ".join(f"{mk} {n} {to}" for (mk, n), to in CATALOG_YEARS.items()) + ").",
    "",
]
open("docs/mechanic-review-newer-cars.md", "w").write("\n".join(doc))
print(f"mechanic list: {len(rows['probs'])} with problems, {len(rows['too'])} too new, {len(rows['nl'])} not listed")
