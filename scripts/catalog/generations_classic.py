"""Older generations, back to 1992 (owner request 2026-12-21: "BMW E36 etc., at least from '92 for every model"), and
popular cars of any age that had no page yet (Trafic, Vito, S-Class, Land Rover, Mini, US vans and trucks).

Writes data/models/classic.json and adds 1990s names to data/catalog.json. Run after generations_2026.py:

    python3 scripts/catalog/generations_2026.py && python3 scripts/catalog/generations_classic.py

One line per generation: make | cars | bodies | engines | problems | strengths
- cars: "Model~code~from-to", comma separated; more than one when they share body and engines (Golf 3 / Vento).
  A car of another make is written "Make:Model~code~from-to".
  "^12" after the years: that car only had engines 1 and 2. A code that just repeats the years is left out.
- engines: "name~g" (g petrol, d diesel, h hybrid), semicolon separated.
- problems: codes from P below, "code@2,3" for engines 2 and 3 only, "code:2005-2010" for those years only. Empty = problems not drafted (`not_listed`).

Only widely documented problems are listed; at this age that is mostly rust, an overdue timing belt and wear. Every
page carries `review`. AI-drafted from general knowledge; a mechanic must review before launch.
"""
import copy
import glob
import json
import re
import unicodedata

from generations_more import ALSO, CHANGED, DOUBLE, LINES_MORE, NEW_MORE, NOT_SOLD_MORE, P_MORE, TOO_NEW_MORE, YEARS_MORE
from generations_rest import (ALSO_REST, ENGINES_REST, FAULTS_REST, LINES_REST, NAMES_REST, NEW_REST, NOT_SOLD_REST, P_REST, TAKATA, TAKATA_SKIP, TAKATA_STOP,
                              TOO_NEW_REST, YEARS_REST)

REVIEW = "2026-12 classics: AI-drafted, needs the mechanic review"
OUT = "data/models/classic.json"

templates = {}
for f in sorted(glob.glob("data/models/*.json")):
    if f.endswith("classic.json"):
        continue
    for m in json.load(open(f))["models"]:
        for p in m["problems"]:
            templates.setdefault(p["id"], p)

NEW = {
    "harness_w124": {
        "title": "Engine wiring insulation breaking down (petrol engines, about 1992-1996)", "frequency": "common", "severity": "major",
        "symptoms": ["Misfires and rough running", "Warning lights that come and go"],
        "what_to_check": ["Ask whether the engine wiring harness was replaced", "Look for cracked, crumbling wire insulation under the hood"],
        "complaint_group": "electrical", "repair_cost_id": "electrical_diagnosis"},
    "kseries_hg": {
        "title": "Head gasket failure (1.4/1.6/1.8 K-series petrol)", "frequency": "common", "severity": "critical",
        "symptoms": ["Coolant level drops", "Overheating", "Milky residue under the oil cap"],
        "what_to_check": ["Look under the oil cap and in the coolant tank for milky residue", "Ask whether the head gasket was replaced with the improved type"],
        "complaint_group": "engine", "repair_cost_id": "head_gasket"},
    "v6_40_chain": {
        "title": "Timing chain guide wear (4.0 V6)", "frequency": "common", "severity": "major",
        "symptoms": ["Rattle at start"], "what_to_check": ["Listen at a cold start", "Ask about chain replacement"],
        "complaint_group": "engine", "repair_cost_id": "timing_chain"},
    "chain_stretch": {
        "title": "Timing chain stretch", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Rattle at a cold start", "Check-engine light"],
        "what_to_check": ["Listen at a cold start", "Ask whether the chain was replaced, and see the oil change history"],
        "complaint_group": "engine", "repair_cost_id": "timing_chain"},
    "mini_power_steering": {
        "title": "Electric power steering pump failure", "frequency": "common", "severity": "major",
        "symptoms": ["Heavy steering", "Whining that goes on after the engine is off"],
        "what_to_check": ["Turn the wheel from stop to stop with the engine running", "Ask whether the pump was replaced"],
        "complaint_group": "steering", "repair_cost_id": "power_steering"},
    "nissan_chassis_rust": {
        "title": "Chassis rust: frames have cracked or broken", "frequency": "common", "severity": "critical",
        "symptoms": ["Flaking rust on the frame", "The body and bed no longer line up"],
        "what_to_check": ["Have the frame checked on a lift, especially behind the cab", "Ask whether Nissan inspected or repaired the chassis"],
        "complaint_group": "structure", "repair_cost_id": "frame_damage"},
    "nissan_radiator_mix": {
        "title": "Radiator leak that lets coolant into the automatic gearbox (V6)", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Shudder at steady speed", "Pink, milky fluid in the coolant tank"],
        "what_to_check": ["Look in the coolant tank for milky, pink fluid", "Ask whether the radiator was replaced"],
        "complaint_group": "transmission", "repair_cost_id": "transmission_replacement"},
    "tdv6_crank": {
        "title": "Crankshaft and bearing failure (2.7/3.0 V6 diesel)", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Knocking from the engine", "Sudden loss of power or engine seizure"],
        "what_to_check": ["Listen for knocking when warm", "Ask for proof of frequent oil changes"],
        "complaint_group": "engine", "repair_cost_id": "engine_replacement"},
    "ingenium_chain": {
        "title": "Timing chain wear and fuel getting into the oil (2.0 Ingenium diesel)", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Rattle at a cold start", "Oil level rising or oil changes asked for early"],
        "what_to_check": ["Listen at a cold start", "Ask for the oil change history and whether the chain was replaced"],
        "complaint_group": "engine", "repair_cost_id": "timing_chain"},
    "v8_head_gasket": {
        "title": "Head gasket and coolant leaks (petrol V8)", "frequency": "common", "severity": "critical",
        "symptoms": ["Coolant level drops", "Overheating"],
        "what_to_check": ["Check the coolant level and look for leaks", "Ask whether the head gaskets were replaced"],
        "complaint_group": "engine", "repair_cost_id": "head_gasket"},
    "ims_bearing": {
        "title": "Intermediate shaft (IMS) bearing failure", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Metal flakes in the oil filter", "Knocking or sudden engine failure"],
        "what_to_check": ["Ask whether the IMS bearing was replaced, with the invoice", "Have a Porsche specialist check the oil filter"],
        "complaint_group": "engine", "repair_cost_id": "engine_replacement"},
    "cayenne_coolant_pipes": {
        "title": "Plastic coolant pipes cracking under the intake (V8)", "frequency": "common", "severity": "major",
        "symptoms": ["Coolant level drops", "Coolant on top of the gearbox"],
        "what_to_check": ["Ask whether the pipes were replaced with aluminum ones", "Look for leaks after a warm drive"],
        "complaint_group": "engine", "repair_cost_id": None},
    "saab_sludge": {
        "title": "Oil sludge in the 2.0/2.3 turbo (older cars, long oil change intervals)", "frequency": "common", "severity": "critical",
        "symptoms": ["Oil pressure warning", "Knocking"],
        "what_to_check": ["Look inside the oil filler for thick black deposits", "Ask whether the oil pan was removed and cleaned"],
        "complaint_group": "engine", "repair_cost_id": "engine_replacement"},
    "smart_engine": {
        "title": "Engine wear on small turbo engines (oil use, low compression)", "frequency": "common", "severity": "critical",
        "symptoms": ["Blue smoke", "Oil level drops between services"],
        "what_to_check": ["Ask for a compression test", "Ask whether the engine was rebuilt"],
        "complaint_group": "engine", "repair_cost_id": "engine_replacement"},
    "ducato_reverse": {
        "title": "Judder in reverse gear (early cars)", "frequency": "common", "severity": "major",
        "symptoms": ["Shaking when reversing, worst uphill"],
        "what_to_check": ["Reverse slowly up a slight slope", "Ask whether the clutch and gearbox update was done"],
        "complaint_group": "transmission", "repair_cost_id": "clutch"},
    "battery_leased": {
        "title": "Battery rented separately on many early cars", "frequency": "common", "severity": "info",
        "symptoms": ["A monthly battery rental on top of the price"],
        "what_to_check": ["Ask for proof that the battery is owned, not rented", "Ask for the battery health figure"],
        "complaint_group": None, "repair_cost_id": None},
    "ev_charger": {
        "title": "Onboard charger or charging faults", "frequency": "occasional", "severity": "major",
        "symptoms": ["Charging stops or doesn't start"],
        "what_to_check": ["Plug the car in at the viewing and watch it charge"],
        "complaint_group": "hybrid_ev", "repair_cost_id": "ev_charger_port"},
    "ford_water_pump": {
        "title": "Water pump inside the engine (3.5/3.7 V6): a leak can mix coolant with the oil", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Coolant level drops", "Milky residue under the oil cap"],
        "what_to_check": ["Check the oil and the coolant level", "Ask whether the water pump was replaced"],
        "complaint_group": "engine", "repair_cost_id": None},
    "eb20_coolant": {
        "title": "Coolant leaking into the cylinders (2.0 EcoBoost)", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Coolant level drops", "Misfire and white smoke at a cold start"],
        "what_to_check": ["Check the coolant level", "Ask whether the engine block was replaced"],
        "complaint_group": "engine", "repair_cost_id": "engine_replacement"},
    "powerstroke60": {
        "title": "Head gasket, EGR cooler and injector failures (6.0 Power Stroke)", "frequency": "common", "severity": "critical",
        "symptoms": ["Coolant pushed out of the tank", "White smoke", "Hard to start when warm"],
        "what_to_check": ["Ask which engine repairs were done, with invoices", "Check the coolant tank for residue after a drive"],
        "complaint_group": "engine", "repair_cost_id": "head_gasket"},
    "rotary_wear": {
        "title": "Low compression from worn rotor seals (rotary engine)", "frequency": "common", "severity": "critical",
        "symptoms": ["Hard to start when warm", "Weak idle"],
        "what_to_check": ["Ask for a rotary compression test", "Start it when fully warm"],
        "complaint_group": "engine", "repair_cost_id": "engine_replacement"},
    "valve_spring_recall": {
        "title": "Engine valve spring recall (early cars)", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Engine stalls or makes unusual noise"],
        "what_to_check": ["Ask for proof that the recall was done", "Look for oil leaks and listen for noises after the repair"],
        "complaint_group": "engine", "repair_cost_id": None},
    "iccu_recall": {
        "title": "Charging control unit (ICCU) recall: can lose drive power", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Power warning while driving", "The 12-volt battery goes flat"],
        "what_to_check": ["Ask for proof that the recall was done", "Ask a dealer to check the VIN for open recalls: the repair is free"],
        "complaint_group": "electrical", "repair_cost_id": None},
    "bolt_battery_recall": {
        "title": "High-voltage battery recall (fire risk)", "frequency": "occasional", "severity": "critical",
        "symptoms": ["Usually none before it fails"],
        "what_to_check": ["Ask for proof that the recall was done", "Ask whether the battery was replaced, and when"],
        "complaint_group": "hybrid_ev", "repair_cost_id": None},
    "gm_intake_gasket": {
        "title": "Intake manifold gasket leaks (3.1/3.4/3.8 V6): coolant can get into the oil", "frequency": "common", "severity": "major",
        "symptoms": ["Coolant level drops", "Milky residue under the oil cap"],
        "what_to_check": ["Look under the oil cap for milky residue", "Ask whether the intake gaskets were replaced"],
        "complaint_group": "engine", "repair_cost_id": None},
    "gm_ignition_switch": {
        "title": "Ignition switch recall: the engine can switch off while driving", "frequency": "occasional", "severity": "critical",
        "symptoms": ["The engine cuts out when the key is bumped"],
        "what_to_check": ["Ask for proof that the recall was done", "Ask a dealer to check the VIN for open recalls: the repair is free"],
        "complaint_group": "electrical", "repair_cost_id": None},
    "chrysler27_sludge": {
        "title": "Oil sludge and engine failure (2.7 V6)", "frequency": "common", "severity": "critical",
        "symptoms": ["Knocking", "Oil pressure warning"],
        "what_to_check": ["Look inside the oil filler for thick black deposits", "Ask for proof of frequent oil changes"],
        "complaint_group": "engine", "repair_cost_id": "engine_replacement"},
    "hemi_lifters": {
        "title": "Worn lifters and camshaft (Hemi V8), often called the \"Hemi tick\"", "frequency": "occasional", "severity": "major",
        "symptoms": ["Ticking that doesn't go away when warm", "Misfire"],
        "what_to_check": ["Listen at idle when warm", "Ask for proof of frequent oil changes"],
        "complaint_group": "engine", "repair_cost_id": None},
}

# Short codes -> problem texts that already exist (and are translated).
P = {
    "rust": "rust_mk4", "rust2": "fiesta6_rust", "rustfloor": "panda_rust", "rustvan": "t5_rust", "rustframe": "jk_rust", "rusttruck": "f150_rust",
    "tacoma": "frame_rust_tacoma", "belt": "timing_belt_due", "beltvw": "timing_belt_mk4", "cool": "cooling_plastic", "vanos": "vanos",
    "swirl": "swirl_flaps", "arms": "front_arms_b5", "coils": "ignition_coils", "coils18t": "ignition_coils_18t", "sludge18t": "oil_sludge_18t",
    "wreg": "window_regulators", "wregvw": "window_regulators_mk4", "cluster": "instrument_cluster_mk4", "v6tdi": "v6tdi_camshafts",
    "chain12": "mpi12_chain", "tsichain": "timing_chain_tsi", "dsg6": "dsg6_service", "auto": "auto_slipping", "al4": "al4_gearbox",
    "axle": "206_rear_axle", "bsi": "207_electrics", "hydr": "hydractive", "dmf": "dual_mass_flywheel", "cdi": "om646_injectors",
    "dci": "dci_injectors", "dcidmf": "dual_mass_flywheel", "eps": "eps_column", "mjet": "multijet_chain", "cdti19": "cdti19_swirl",
    "easytronic": "easytronic", "ej25": "ej25_head_gasket", "bearing": "subaru_wheel_bearings", "wobble": "death_wobble", "jeepleak": "jk_leaks",
    "om642": "om642_oil_cooler", "cvt": "cvt_judder", "qr25": "qr25_cat", "ac": "crv_ac_compressor", "reardiff": "crv_rear_diff",
    "jazzcoil": "jazz_ignition", "hybridbat": "hybrid_battery_age", "pcv": "volvo_pcv", "haldex": "volvo_haldex", "aisin": "xc60_aisin",
    "d5": "d5_egr_swirl", "d2": "v40_d2", "phasers54": "54_cam_phasers", "afm": "afm_lifters", "swiftrust": "swift_rust", "clutch": "i20_clutch",
    "frontwear": "w169_front_axle", "work": "kangoo_work", "drains": "mx5_roof_drains", "springs": "rear_springs", "egr": "egr_dpf",
    "n63": "n63_oil", "airbmw": "e70_air_susp", "n54": "n54_hpfp", "xdrive": "transfer_case_actuator", "n20": "n20_timing_chain", "n47": "n47_timing_chain",
    "minips": "mini_power_steering", "thp": "thp_chain", "thpcarbon": "thp_carbon", "tsioil": "oil_consumption_tsi", "tensioner": "chain_tensioner_tsi",
    "haldexvw": "haldex_awd", "v6chain": "v6tdi_chain_c6", "armsa4": "front_arms_b8", "armsalfa": "front_arms_b8", "stronic": "stronic_b9",
    "adblue": "adblue", "wp30": "waterpump_30tfsi", "airvw": "air_suspension_7l", "dq200": "dsg7_dq200", "camfol": "cam_follower",
    "egrcool": "egr_cooler_t6", "om651": "om651_injectors", "m271": "m271_chain_203", "sbc": "sbc_brakes", "pcv14": "turbo14_pcv_m", "dpf13": "cdti13_dpf",
    "ecochain": "ecotec_chain", "chain": "chain_stretch", "bluechain": "bluehdi15_chain", "adbluepsa": "adblue_tank_psa", "hdiseal": "hdi_injector_seals",
    "hditurbo": "hdi_turbo_oil", "reverse": "ducato_reverse", "tcechain": "tce09_chain", "edc": "edc_gearbox", "leased": "battery_leased",
    "charger": "ev_charger", "slide": "sliding_doors_sharan", "ptoil": "puretech_oil", "etg": "etg_gearbox", "multiair": "multiair_actuator",
    "dualogic": "dualogic", "twinair": "twinair_oil", "tdci22": "tdci22_injectors", "tdci18": "tdci18_injectors", "ecoblue": "ecoblue_wet_belt",
    "eb10belts": "ecoboost10_belts", "eb10cool": "ecoboost10_coolant", "dps6": "powershift_dct", "fordwp": "ford_water_pump", "ptu": "explorer_ptu",
    "eb20cool": "eb20_coolant", "ps60": "powerstroke60", "auto10": "t1_10speed", "oil50": "50_oil_use", "tdv6": "tdv6_crank", "ingenium": "ingenium_chain",
    "auto9": "kl_9speed", "hgv8": "v8_head_gasket", "ims": "ims_bearing", "v8pipes": "cayenne_coolant_pipes", "prop": "prop_shaft_7l",
    "saabsludge": "saab_sludge", "t8": "t8_charging", "airvolvo": "xc90_air", "smartengine": "smart_engine", "lpg": "lpg_sandero3",
    "steer": "sticky_steering", "vcmoil": "accord8_oil", "strainer": "mzrcd_strainer", "rotary": "rotary_wear", "cr12": "cr12_chain", "dci15": "dci15_bearings",
    "chassis": "nissan_chassis_rust", "smod": "nissan_radiator_mix", "leafbat": "leaf_battery", "digt12": "digt12_oil", "valvespring": "valve_spring_recall",
    "windshield": "eyesight_windshield", "d4dinj": "d4d_injectors_hilux", "adhg": "ad_diesel_head_gasket", "mmt": "mmt_gearbox", "vmoil": "valvematic_oil",
    "gdi": "gdi_carbon", "dct7": "dct7", "iccu": "iccu_recall", "shudder8": "8l90_shudder", "l87": "gm_l87_recall", "v6gm": "equinox_v6_chain",
    "gasket": "gm_intake_gasket", "ignswitch": "gm_ignition_switch", "cruzecool": "cruze_coolant", "cruzepcv": "cruze_pcv", "boltbat": "bolt_battery_recall",
    "tipm": "wk2_tipm", "pentastar": "pentastar_tick", "v627": "chrysler27_sludge", "hemi": "hemi_lifters", "tigershark": "tigershark_oil",
    "ecodiesel": "ecodiesel_egr", "mcu": "ms_mcu", "airtesla": "ms_air_susp", "batt": "m3_battery_health",
    "harness": "harness_w124", "khg": "kseries_hg", "chain40": "v6_40_chain", "susp": "logan1_suspension", "airm": "w211_airmatic", "zz": "1zz_oil", "ptbelt": "puretech_wet_belt", "aircon": "impreza_ac",
}
S = {
    "simple": "Simple mechanics", "cheap": "Cheap parts", "comf": "Comfortable long-distance car", "drive": "Good to drive", "rel": "Very reliable",
    "rwd": "Rear-wheel drive handling", "4x4": "Capable 4x4", "prac": "Very practical", "eco": "Cheap to run", "dd": "Durable diesels",
    "tough": "Tough and capable", "six": "Smooth six-cylinder engines", "fun": "Fun rear-wheel drive", "tdi": "1.9 TDI is famously durable",
    "safe": "Very safe, comfortable", "roomy": "Roomy and comfortable",
}
TIP = "At this age, condition matters more than the engine: look hard for rust and service history"

LINES = """
# ---- BMW, Mercedes, Audi, VW group ----
BMW | 3 Series~E36~1990-2000 | sedan,coupe,estate,convertible,hatchback | 316i/318i/318is 1.6-1.9 (100-140 hp)~g; 320i-328i six-cylinder (150-193 hp)~g; 318tds 1.7 (90 hp)~d; 325td/325tds 2.5 (115-143 hp)~d | cool,rust,vanos@2 | rwd,six
BMW | 5 Series~E34~1988-1996 | sedan,estate | 518i/520i (113-150 hp)~g; 525i-540i (170-286 hp)~g; 524td/525td/525tds (115-143 hp)~d | cool,rust,arms | comf,six
BMW | X5~E53~1999-2006 | suv | 3.0i six-cylinder (231 hp)~g; 4.4i/4.6is/4.8is V8 (286-360 hp)~g; 3.0d (184-218 hp)~d | cool,vanos@1,swirl@3 | drive,4x4
BMW | 7 Series~E38~1994-2001 | sedan | 728i six-cylinder (193 hp)~g; 735i/740i/750i V8-V12 (235-326 hp)~g; 725tds/730d/740d (143-245 hp)~d | cool,arms | comf
BMW | 7 Series~E65~2001-2008 | sedan | 730i-760i petrol (218-445 hp)~g; 730d/740d/745d (218-329 hp)~d | |
Mercedes-Benz | C-Class~W202~1993-2001 | sedan,estate | C 180-C 230 (122-193 hp)~g; C 240-C 280 six-cylinder (170-197 hp)~g; C 200 D-C 250 TD (older diesels)~d; C 200/C 220 CDI (102-125 hp)~d | rust,cdi@4 | comf,dd
Mercedes-Benz | E-Class~W124~1984-1997 | sedan,estate,coupe,convertible | 200-300 E, E 200-E 320 (109-220 hp)~g; 400-500 E V8 (279-326 hp)~g; 200 D-300 TD (72-147 hp)~d | rust,harness@1,2 | comf,dd
Mercedes-Benz | 190~W201~1982-1993 | sedan | 190/190 E 1.8-2.6 (90-204 hp)~g; 190 D 2.0/2.5 (72-126 hp)~d | rust | comf,dd
Mercedes-Benz | A-Class~W168~1997-2004, Vaneo~W414~2001-2005 | hatchback,mpv | A 140-A 210 (82-140 hp)~g; A 160/A 170 CDI (60-95 hp)~d | auto,frontwear | prac
Mercedes-Benz | M-Class~W163~1997-2005 | suv | ML 230-ML 500 (150-292 hp)~g; ML 270/400 CDI (163-250 hp)~d | rust,cdi@2 | 4x4
Mercedes-Benz | Sprinter~W901-W905~1995-2006 | van | 2.3 petrol (143 hp)~g; 2.3 D/2.9 TD (79-122 hp)~d; 2.2/2.7 CDI (82-156 hp)~d | rustvan,cdi@3 | tough
Mercedes-Benz | Vito~W638~1996-2003, V-Class~W638~1996-2003 | van,mpv | 2.0-2.8 petrol (129-174 hp)~g; 108 D/110 TD (79-98 hp)~d; 108-112 CDI (82-122 hp)~d | rustvan,cdi@3 | prac
Mercedes-Benz | Vito~W639~2003-2014, Viano~W639~2003-2014 | van,mpv | 3.0-3.7 V6 petrol (190-258 hp)~g; 109-116 CDI (88-163 hp)~d; 120-122 CDI V6 (204-224 hp)~d | rustvan,cdi@2,om642@3 | prac
Mercedes-Benz | S-Class~W140~1991-1998 | sedan | S 280-S 600 (193-394 hp)~g; S 300/S 350 TD (150-177 hp)~d | rust,harness@1 | comf
Mercedes-Benz | S-Class~W220~1998-2005 | sedan | S 280-S 600 (204-500 hp)~g; S 320/S 400 CDI (197-260 hp)~d | airm,rust,cdi@2 | comf
Audi | 80~B3 / B4~1986-1996, 90~B3 / B4~1987-1995, Cabriolet~B4~1991-2000, Coupe~B3 / B4~1988-1996 | sedan,estate,coupe,convertible | 1.6-2.0 (70-140 hp)~g; 2.3-2.8 (133-174 hp)~g; 1.9 D/TD/TDI (68-90 hp)~d | belt,rust | simple,cheap
Audi | A6~C4~1994-1997, 100~C4~1990-1994 | sedan,estate | 1.8/2.0 (101-140 hp)~g; 2.3-2.8 (133-193 hp)~g; 1.9 TDI (90 hp)~d; 2.5 TDI five-cylinder (115-140 hp)~d | belt,rust | comf
Audi | A8~D2~1994-2002 | sedan | 2.8/3.7/4.2 (174-310 hp)~g; 2.5/3.3 TDI (150-224 hp)~d | v6tdi@2,arms,belt | comf
Audi | TT~8N~1998-2006 | coupe,convertible | 1.8 T (150-240 hp)~g; 3.2 VR6 (250 hp)~g | coils18t@1,cluster,beltvw@1 | drive
Volkswagen | Golf~Mk3~1991-1999, Golf Variant~Mk3~1993-1999, Vento~A3~1991-1998, Jetta~Mk3~1992-1999 | hatchback,sedan,estate,convertible | 1.4-1.8 (55-90 hp)~g; 2.0 / 2.8 VR6 (115-190 hp)~g; 1.9 D/SDI/TD/TDI (64-110 hp)~d | rust,belt@1,3 | simple,tdi
Volkswagen | Bora~Mk4~1998-2005, Jetta~Mk4~1998-2005 | sedan,estate | 1.4-2.0 (75-116 hp)~g; 1.8 T / V5 / V6 (150-204 hp)~g; 1.9 TDI (90-150 hp)~d | beltvw@1,3,coils18t@2,wregvw,cluster,rust | tdi
Volkswagen | Jetta~Mk5~2005-2010 | sedan | 1.6 / 2.0 FSI (102-150 hp)~g; 1.4 TSI / 2.0 TFSI (122-200 hp)~g; 2.5 five-cylinder (US, 150-170 hp)~g; 1.9/2.0 TDI (105-170 hp)~d | tsichain@2,dsg6,beltvw@4 | comf
Volkswagen | Passat~B3 / B4~1988-1997 | sedan,estate | 1.6-2.0 (72-150 hp)~g; 2.8 VR6 (174-184 hp)~g; 1.9 D/TD/TDI (68-110 hp)~d | rust,belt@1,3 | simple,tdi
Volkswagen | Polo~86C~1981-1994 | hatchback,sedan,coupe | 1.0-1.3 (45-113 hp)~g; 1.3/1.4 D (45-48 hp)~d | rust,belt | simple
Volkswagen | Polo~6N / 6N2~1994-2002 | hatchback,sedan,estate | 1.0-1.6 (45-125 hp)~g; 1.4 TDI / 1.7 SDI / 1.9 D (57-90 hp)~d | rust,belt | simple,eco
Volkswagen | Lupo~6X~1998-2005, Seat:Arosa~6H~1997-2004 | hatchback | 1.0/1.4 (50-100 hp)~g; 1.2/1.4 TDI, 1.7 SDI (60-75 hp)~d | belt,wregvw | eco
Volkswagen | Sharan~7M~1995-2010, Seat:Alhambra~7M~1996-2010, Ford:Galaxy~Mk1 / Mk2~1995-2006 | mpv | 1.8 T / 2.0 / 2.3 (115-150 hp)~g; 2.8 VR6/V6 (174-204 hp)~g; 1.9 TDI (90-150 hp)~d; 2.0 TDI (140 hp)~d | beltvw@3,4,wreg,rust | prac
Volkswagen | Transporter~T4~1990-2003, Caravelle~T4~1990-2003, Multivan~T4~1990-2003, California~T4~1990-2003 | van,mpv | 2.0/2.5 (84-115 hp)~g; 2.8 VR6 (140-204 hp)~g; 1.9 D/TD (60-68 hp)~d; 2.4 D / 2.5 TDI (75-151 hp)~d | rustvan,belt | tough,dd
Volkswagen | Caddy~9K~1995-2004, Seat:Inca~9K~1995-2003 | van | 1.4/1.6 (60-75 hp)~g; 1.9 D/SDI/TDI (64-90 hp)~d | rust,belt | prac
Volkswagen | Beetle~New Beetle (9C)~1997-2011 | hatchback,convertible | 1.4-2.0 (75-116 hp)~g; 1.8 T (150-180 hp)~g; 1.9 TDI (90-105 hp)~d; 2.5 (US, 150 hp)~g | beltvw@1,2,3,wregvw,coils18t@2 | tdi
Seat | Ibiza~6K~1993-2002, Cordoba~6K~1993-2002 | hatchback,sedan,estate | 1.0-1.6 (45-101 hp)~g; 1.8/2.0 GTI, 1.8 T (115-156 hp)~g; 1.9 D/SDI/TDI (64-110 hp)~d | belt,wreg,rust | simple,tdi
Seat | Ibiza~6L~2002-2008, Cordoba~6L~2002-2009 | hatchback,sedan | 1.2 three-cylinder (60-70 hp)~g; 1.4/1.6/1.8 T (75-180 hp)~g; 1.4/1.9 TDI/SDI (64-160 hp)~d | chain12@1,beltvw@2,3,wregvw | tdi,eco
Seat | Leon~1M~1999-2006, Toledo~1M~1998-2004 | hatchback,sedan | 1.4/1.6 (75-105 hp)~g; 1.8 / 1.8 T (125-225 hp)~g; 1.9 TDI (90-150 hp)~d | beltvw,coils18t@2,wregvw,cluster | tdi,drive
Seat | Toledo~1L~1991-1999 | hatchback | 1.6-2.0 (71-150 hp)~g; 1.9 D/TD/TDI (64-110 hp)~d | belt,rust | simple
Seat | Altea~5P~2004-2015, Altea XL~5P~2006-2015, Toledo~5P~2004-2009 | mpv,hatchback | 1.4/1.6 (86-102 hp)~g; 1.2/1.4/1.8 TSI, 2.0 FSI (105-200 hp)~g; 1.6/1.9/2.0 TDI (90-170 hp)~d | tsichain@2,dsg6 | prac
Skoda | Superb~3U~2001-2008 | sedan | 1.8 T / 2.0 (115-150 hp)~g; 2.8 V6 (193 hp)~g; 1.9/2.0 TDI (100-140 hp)~d; 2.5 V6 TDI (155-163 hp)~d | beltvw,v6tdi@4,arms,sludge18t@1 | comf
Skoda | Felicia~6U~1994-2001 | hatchback,estate,pickup | 1.3 (54-68 hp)~g; 1.6 (75 hp)~g; 1.9 D (64 hp)~d | rust,belt@2,3 | simple,cheap
Skoda | Favorit~781~1987-1995, Forman~785~1990-1995 | hatchback,estate | 1.3 (54-68 hp)~g | rust | simple,cheap
Volkswagen | Multivan~T7~2021-2026, California~T7~2024-2026 | mpv | 1.5/2.0 TSI (136-204 hp)~g; 2.0 TDI (150 hp)~d; 1.4/1.5 eHybrid plug-in hybrid (218-245 hp)~h | |
# ---- Dacia, Daewoo, Lada, ARO: Romania ----
Dacia | 1310~1979-2004~1979-2004, 1300~1969-1979~1969-1979^1, 1304~pick-up~1979-2006, 1410~1984-2004~1984-2004^1 | sedan,estate,pickup | 1.2-1.6 (48-72 hp)~g; 1.9 D (64 hp)~d | rust2,belt@2 | simple,cheap
Dacia | Nova~R523~1995-2000, SupeRNova~2000-2003~2000-2003^1, Solenza~X41~2003-2005 | hatchback | 1.4/1.6 (62-75 hp)~g; 1.9 D (63 hp)~d | rust2,belt | cheap
Daewoo | Cielo~1994-2008~1994-2008, Nexia~1995-2008~1995-2008 | sedan,hatchback | 1.5 8v (75-80 hp)~g; 1.5 16v (90 hp)~g | rust2,belt | simple,cheap
Daewoo | Matiz~M100 / M150~1998-2010, Chevrolet:Matiz~M200~2005-2010, Chevrolet:Spark~M200~2005-2010 | hatchback | 0.8 (51-52 hp)~g; 1.0 (64-66 hp)~g | rust2,belt@1 | eco,cheap
Daewoo | Tico~1991-2001~1991-2001 | hatchback | 0.8 (41-48 hp)~g | rust2 | eco,simple
Daewoo | Espero~1990-1999~1990-1999 | sedan | 1.5-2.0 (90-110 hp)~g | belt,rust2 | cheap
Daewoo | Lanos~T100~1997-2008 | hatchback,sedan | 1.3-1.6 (75-106 hp)~g | belt,rust2 | cheap
Daewoo | Nubira~J100 / J150~1997-2003 | sedan,estate,hatchback | 1.6-2.0 (103-136 hp)~g | belt,rust2 | cheap
Daewoo | Lacetti~J200~2002-2009, Nubira~J200~2003-2005, Chevrolet:Lacetti~J200~2004-2011, Chevrolet:Nubira~J200~2004-2011 | hatchback,sedan,estate | 1.4-1.8 (93-122 hp)~g; 2.0 TCDi (121 hp)~d | belt | cheap,roomy
Lada | 2107~2105-2107~1980-2012, 2101~2101-2106~1970-2006 | sedan,estate | 1.2-1.7 (60-84 hp)~g | rust2 | simple,cheap
Lada | 110~2110-2112~1995-2014, 111~2111~1997-2014, 112~2112~1998-2014 | sedan,estate,hatchback | 1.5/1.6 (71-93 hp)~g | rust2,belt | cheap
Oltcit | Club~1981-1996~1981-1996 | hatchback | 0.65/1.1/1.3 (34-61 hp)~g | rust2 | simple
# ---- Opel / Vauxhall, Ford ----
Opel / Vauxhall | Astra~F~1991-1998 | hatchback,sedan,estate,convertible | 1.4/1.6 (60-101 hp)~g; 1.8/2.0 (90-150 hp)~g; 1.7 D/TD (57-82 hp)~d | rust,belt | simple,cheap
Opel / Vauxhall | Corsa~B~1993-2000, Tigra~A~1994-2001^2 | hatchback,sedan,coupe | 1.0 12v (54 hp)~g; 1.2-1.6 (45-106 hp)~g; 1.5/1.7 D (50-67 hp)~d | rust,belt@2,3 | simple,eco
Opel / Vauxhall | Vectra~A~1988-1995 | sedan,hatchback | 1.4-2.0 (75-150 hp)~g; 2.5 V6 (170 hp)~g; 1.7 D/TD (57-82 hp)~d | rust,belt | simple
Opel / Vauxhall | Vectra~B~1995-2002 | sedan,hatchback,estate | 1.6-2.2 (75-147 hp)~g; 2.5/2.6 V6 (170-194 hp)~g; 1.7/2.0/2.2 diesel (68-125 hp)~d | rust,belt@1,2,coils | comf,cheap
Opel / Vauxhall | Vectra~C~2002-2008, Signum~C~2003-2008 | sedan,hatchback,estate | 1.6-2.2 (100-155 hp)~g; 2.0 T / 2.8 V6 (175-280 hp)~g; 1.9 CDTI (100-150 hp)~d; 2.0/2.2 DTI, 3.0 CDTI (100-184 hp)~d | cdti19@3,belt@1 | comf
Opel / Vauxhall | Omega~B~1994-2003 | sedan,estate | 2.0/2.2 (116-144 hp)~g; 2.5-3.2 V6 (170-218 hp)~g; 2.0/2.2 DTI, 2.5 TD (100-150 hp)~d | rust,belt@1,2 | comf
Opel / Vauxhall | Zafira~A~1999-2005 | mpv | 1.6/1.8 (100-125 hp)~g; 2.0 T / 2.2 (147-200 hp)~g; 2.0/2.2 DTI (82-125 hp)~d | belt@1,coils@1 | prac
Opel / Vauxhall | Meriva~A~2003-2010 | mpv | 1.4-1.8 (87-125 hp)~g; 1.6 T (180 hp)~g; 1.3/1.7 CDTI (70-125 hp)~d | easytronic,belt@2 | prac
Opel / Vauxhall | Combo~B / C~1994-2011 | van,mpv | 1.2-1.6 (45-94 hp)~g; 1.7 D/DI (60-65 hp)~d; 1.3/1.7 CDTI (70-101 hp)~d | work,rust | prac
Opel / Vauxhall | Combo~D~2012-2018, Fiat:Doblò~263~2010-2022 | van,mpv | 1.4 / 1.4 T-Jet (95-120 hp)~g; 1.3 Multijet/CDTI (75-105 hp)~d; 1.6/2.0 Multijet/CDTI (90-135 hp)~d | mjet@2,work | prac
Opel / Vauxhall | Calibra~A~1989-1997 | coupe | 2.0 (115-204 hp)~g; 2.5 V6 (170 hp)~g | rust,belt | drive
Ford | Escort~Mk5 / Mk6~1990-2000, Orion~Mk3~1990-1993 | hatchback,sedan,estate,convertible,van | 1.3/1.4 (60-75 hp)~g; 1.6-2.0 (90-150 hp)~g; 1.8 D/TD (60-90 hp)~d | rust2,belt@2,3 | simple,cheap
Ford | Fiesta~Mk3~1989-1997 | hatchback | 1.0-1.3 (45-60 hp)~g; 1.4-1.8 (71-130 hp)~g; 1.8 D (60 hp)~d | rust2,belt@2,3 | simple,cheap
Ford | Fiesta~Mk4 / Mk5~1995-2002, Puma~1st gen~1997-2002^2 | hatchback,coupe | 1.3 (50-60 hp)~g; 1.25/1.4/1.6/1.7 16v (75-125 hp)~g; 1.8 D/TDDi (60-75 hp)~d | rust2,belt@2,3 | drive,cheap
Ford | Ka~Mk1~1996-2008 | hatchback | 1.3 (50-70 hp)~g; 1.6 Sportka (95 hp)~g | rust2 | drive,eco
Ford | Mondeo~Mk1 / Mk2~1993-2000 | hatchback,sedan,estate | 1.6-2.0 (90-136 hp)~g; 2.5 V6 (170-205 hp)~g; 1.8 TD (88-90 hp)~d | rust2,belt@1,3 | drive,cheap
Ford | Scorpio~Mk1 / Mk2~1985-1998 | sedan,hatchback,estate | 2.0/2.3 (115-147 hp)~g; 2.4-2.9 V6 (125-207 hp)~g; 2.5 TD (92-125 hp)~d | rust2 | comf
Ford | Sierra~1982-1993~1982-1993 | hatchback,sedan,estate | 1.6-2.0 (75-125 hp)~g; 2.9 V6 (145-150 hp)~g; 1.8 TD / 2.3 D (67-75 hp)~d | rust2 | simple
Ford | Escape~1st / 2nd gen~2000-2012, Maverick~2nd gen~2000-2007^12, Mazda:Tribute~EP~2000-2011 | suv | 2.0/2.3/2.5 (124-171 hp)~g; 3.0 V6 (197-240 hp)~g; 2.3/2.5 hybrid (133-153 hp)~h | rust2,auto,coils@2 | prac
Ford | Explorer~1st / 2nd gen~1990-2001 | suv | 4.0 V6 (155-210 hp)~g; 5.0 V8 (210-215 hp)~g | rusttruck,chain40@1 | roomy
Ford | Explorer~3rd / 4th gen~2002-2010 | suv | 4.0 V6 (210 hp)~g; 4.6 V8 (239-292 hp)~g | chain40@1,auto | roomy
Ford | F-150~9th / 10th gen~1992-2003 | pickup | 4.2/4.9 six-cylinder (145-210 hp)~g; 4.6/5.0/5.4/5.8 V8 (185-300 hp)~g | rusttruck | tough
Ford | F-150~11th gen~2004-2008 | pickup | 4.2 V6 (202 hp)~g; 4.6 V8 (231-248 hp)~g; 5.4 V8 (300 hp)~g | phasers54@3,rusttruck | tough
# ---- Renault, Peugeot, Citroën, Fiat, Alfa, Rover ----
Renault | Clio~1st gen~1990-1998 | hatchback | 1.1-1.4 (48-80 hp)~g; 1.7/1.8/2.0 (90-147 hp)~g; 1.9 D (64 hp)~d | belt,rust | simple,cheap
Renault | 19~X53~1988-1997 | hatchback,sedan,convertible | 1.2-1.4 (54-80 hp)~g; 1.7/1.8 (73-135 hp)~g; 1.9 D/TD (64-90 hp)~d | belt,rust | simple,cheap
Renault | Megane~1st gen~1995-2002, Scenic~1st gen~1996-2003 | hatchback,sedan,estate,mpv,coupe | 1.4/1.6 (70-107 hp)~g; 1.8/2.0 (109-147 hp)~g; 1.9 D/dTi/dCi (64-105 hp)~d | belt,coils@1,al4,wreg | cheap
Renault | Laguna~1st gen~1993-2001 | hatchback,estate | 1.6-2.0 (90-139 hp)~g; 3.0 V6 (167-190 hp)~g; 1.9 dTi / 2.2 D/TD (83-113 hp)~d | belt,al4 | comf
Renault | Kangoo~1st gen~1997-2008, Nissan:Kubistar~X76~2003-2009^13 | van,mpv | 1.2-1.6 (58-95 hp)~g; 1.9 D/dTi/dCi (55-85 hp)~d; 1.5 dCi (57-86 hp)~d | belt,dci@3,work | prac,cheap
Renault | Twingo~1st gen~1992-2007 | hatchback | 1.2 8v/16v (55-75 hp)~g | belt,rust | simple,eco
Renault | Espace~3rd gen~1996-2003 | mpv | 2.0 (114-140 hp)~g; 3.0 V6 (167-190 hp)~g; 1.9 dTi / 2.2 TD/dCi (98-130 hp)~d | belt,al4 | prac
Renault | Espace~4th gen~2002-2014 | mpv | 2.0 / 2.0 T (136-170 hp)~g; 3.5 V6 (241 hp)~g; 1.9/2.2/2.0 dCi (117-175 hp)~d | dci@3,dmf@3 | prac
Renault | Trafic~2nd gen~2001-2014, Opel:Vivaro~A~2001-2014, Vauxhall:Vivaro~A~2001-2014, Nissan:Primastar~X83~2002-2014 | van,mpv | 2.0 (115-120 hp)~g; 1.9 dCi (80-101 hp)~d; 2.0/2.5 dCi (90-146 hp)~d | dci@2,dmf,work | prac
Peugeot | 106~1991-2003~1991-2003, Citroën:Saxo~1996-2004~1996-2004 | hatchback | 1.0-1.6 (45-118 hp)~g; 1.4/1.5 D (50-57 hp)~d | axle,belt | eco,simple
Peugeot | 205~1983-1998~1983-1998 | hatchback,convertible | 1.0-1.9 (45-128 hp)~g; 1.8 D/TD (60-78 hp)~d | axle,belt,rust | simple,drive
Peugeot | 306~1993-2002~1993-2002, Citroën:ZX~1991-1998~1991-1998, Citroën:Xsara~N1~1997-2006 | hatchback,sedan,estate,convertible | 1.1-1.6 (60-109 hp)~g; 1.8/2.0 (101-167 hp)~g; 1.9 D/TD, 2.0 HDi (68-109 hp)~d | axle,belt | dd,drive
Peugeot | 405~1987-1997~1987-1997 | sedan,estate | 1.4-1.9 (65-158 hp)~g; 1.9 D/TD (69-92 hp)~d | axle,belt | dd,comf
Peugeot | 406~D8 / D9~1995-2004 | sedan,estate,coupe | 1.6-2.2 (88-158 hp)~g; 3.0 V6 (190-207 hp)~g; 1.9/2.1 TD, 2.0/2.2 HDi (75-133 hp)~d | belt,dmf@3,al4 | comf
Peugeot | 806~1994-2002~1994-2002, Citroën:Evasion~1994-2002~1994-2002, Fiat:Ulysse~220~1994-2002 | mpv | 1.8/2.0 (99-147 hp)~g; 1.9/2.1 TD, 2.0 HDi (90-109 hp)~d | belt | prac
Peugeot | Partner~M49 / M59~1996-2008, Citroën:Berlingo~M49 / M59~1996-2008 | van,mpv | 1.1-1.6 (60-109 hp)~g; 1.8/1.9 D, 2.0 HDi (57-90 hp)~d; 1.6 HDi (75-90 hp)~d | axle,belt,work | prac,dd
Peugeot | 107~2005-2014~2005-2014, Citroën:C1~1st gen~2005-2014, Toyota:Aygo~AB10~2005-2014 | hatchback | 1.0 (68 hp)~g; 1.4 HDi/D-4D (54 hp)~d | clutch | eco,rel
Peugeot | 108~2014-2021~2014-2021, Citroën:C1~2nd gen~2014-2022, Toyota:Aygo~AB40~2014-2022 | hatchback | 1.0 (69-72 hp)~g; 1.2 PureTech (82 hp)~g | ptbelt@2 | eco
Peugeot | 407~2004-2011~2004-2011 | sedan,estate,coupe | 1.8-2.2 (115-163 hp)~g; 3.0 V6 (211 hp)~g; 1.6/2.0 HDi (109-163 hp)~d; 2.2/2.7/3.0 HDi (170-241 hp)~d | dmf@3,4,belt@1 | comf
Citroën | C3~1st gen~2002-2009, C2~2003-2009~2003-2009 | hatchback | 1.1-1.6 (60-125 hp)~g; 1.4/1.6 HDi (68-109 hp)~d | belt@1,bsi | eco,cheap
Citroën | C5~1st gen~2001-2008 | hatchback,estate | 1.8/2.0 (115-143 hp)~g; 3.0 V6 (207 hp)~g; 1.6/2.0/2.2 HDi (90-170 hp)~d | hydr,al4,belt@1 | comf
Citroën | Xantia~1993-2001~1993-2001 | hatchback,estate | 1.6-2.0 (88-150 hp)~g; 3.0 V6 (190 hp)~g; 1.9/2.1 TD, 2.0 HDi (69-109 hp)~d | hydr,belt | comf
Fiat | Panda~141~1980-2003 | hatchback | 0.8-1.1 (34-55 hp)~g | rustfloor | simple,cheap
Fiat | Punto~176~1993-1999 | hatchback,convertible | 1.1-1.6 (54-133 hp)~g; 1.7 D/TD (57-69 hp)~d | rust2,belt | simple,cheap
Fiat | Punto~188~1999-2010 | hatchback | 1.2 8v/16v (60-80 hp)~g; 1.4/1.8 (95-130 hp)~g; 1.9 JTD / 1.3 Multijet (70-100 hp)~d | eps,belt@1,2 | eco,cheap
Fiat | Uno~146~1983-1995 | hatchback | 0.9-1.5 (45-118 hp)~g; 1.3-1.9 D (45-72 hp)~d | rust2,belt | simple,cheap
Fiat | Tipo~160~1988-1995, Tempra~159~1990-1996 | hatchback,sedan,estate | 1.4-2.0 (70-148 hp)~g; 1.7/1.9 D/TD (58-90 hp)~d | belt | simple
Fiat | Bravo~182~1995-2001, Brava~182~1995-2001, Marea~185~1996-2002 | hatchback,sedan,estate | 1.2-1.8 (75-113 hp)~g; 2.0 (147-154 hp)~g; 1.9 D/TD/JTD (65-105 hp)~d | belt | drive,cheap
Fiat | Stilo~192~2001-2007 | hatchback,estate | 1.2-1.8 (80-133 hp)~g; 2.4 (170 hp)~g; 1.9 JTD/Multijet (80-150 hp)~d | belt@1,eps | comf
Alfa Romeo | 156~932~1997-2005, 147~937~2000-2010, GT~937~2003-2010 | sedan,estate,hatchback,coupe | 1.6-2.0 Twin Spark / JTS (103-165 hp)~g; 2.5/3.2 V6 (190-250 hp)~g; 1.9/2.4 JTD (100-175 hp)~d | belt,arms | drive
Rover | 25~1999-2005~1999-2005, 200~R3~1995-1999, 45~1999-2005~1999-2005, 400~HH-R~1995-1999, MG:MG ZR~2001-2005~2001-2005 | hatchback,sedan | 1.1-1.8 K-series (60-160 hp)~g; 2.0 V6 (150 hp)~g; 2.0 D/TD (86-113 hp)~d | khg@1,belt | comf
# ---- Japan, Korea ----
Honda | Civic~5th gen~1991-1995 | hatchback,sedan,coupe | 1.3-1.6 (75-160 hp)~g | rust,belt | rel,eco
Honda | Civic~6th gen~1995-2001 | hatchback,sedan,estate,coupe | 1.4-1.8 (75-185 hp)~g; 2.0 TDI (86-105 hp)~d | rust,belt | rel,eco
Honda | Accord~5th / 6th gen~1993-2002 | sedan,hatchback,estate,coupe | 1.8-2.3 (115-212 hp)~g; 2.7/3.0 V6 (170-200 hp)~g; 2.0 TDI (105 hp)~d | belt,rust,auto@2 | rel,comf
Honda | Accord~7th gen~2002-2008 | sedan,estate,coupe | 2.0/2.4 (155-190 hp)~g; 3.0 V6 (US, 240-244 hp)~g; 2.2 i-CTDi (140 hp)~d | auto@2,belt@2 | rel,comf
Honda | CR-V~1st gen~1995-2001 | suv | 2.0 (128-147 hp)~g | belt,reardiff | rel,prac
Honda | CR-V~2nd gen~2001-2006 | suv | 2.0/2.4 (150-160 hp)~g; 2.2 i-CTDi (140 hp)~d | ac,reardiff | rel,prac
Honda | Jazz~1st gen~2001-2008, Fit~1st gen~2001-2008 | hatchback | 1.2/1.3/1.5 (78-110 hp)~g | jazzcoil,cvt | rel,prac
Toyota | Corolla~E100 / E110~1991-2002 | hatchback,sedan,estate | 1.3-1.8 (75-110 hp)~g; 1.9/2.0 D (69-90 hp)~d | rust,belt | rel,simple
Toyota | Avensis~T220~1997-2003 | sedan,hatchback,estate | 1.6-2.0 (101-150 hp)~g; 2.0 TD/D-4D (90-110 hp)~d | zz@1,rust,belt@2 | rel,comf
Toyota | Carina~T190 (E)~1992-1997 | sedan,hatchback,estate | 1.6-2.0 (107-175 hp)~g; 2.0 D (73-83 hp)~d | rust,belt | rel,comf
Toyota | Camry~XV10 / XV20~1991-2001 | sedan,estate | 2.2 (125-136 hp)~g; 3.0 V6 (185-194 hp)~g | belt,rust | rel,comf
Toyota | Camry~XV30~2001-2006 | sedan | 2.4 (152-160 hp)~g; 3.0/3.3 V6 (186-225 hp)~g | belt@2 | rel,comf
Toyota | RAV4~XA10~1994-2000 | suv | 2.0 (120-178 hp)~g | rust,belt | rel,prac
Toyota | RAV4~XA20~2000-2005 | suv | 1.8/2.0/2.4 (125-161 hp)~g; 2.0 D-4D (116 hp)~d | rust,belt@2 | rel,prac
Toyota | Yaris~XP10~1999-2005 | hatchback,sedan | 1.0-1.5 (65-106 hp)~g; 1.4 D-4D (75 hp)~d | | rel,eco
Toyota | Hilux~5th / 6th gen~1988-2005 | pickup | 2.0-3.4 petrol (79-190 hp)~g; 2.4/2.5/2.8/3.0 diesel (78-125 hp)~d | rustframe | tough,4x4
Toyota | Tacoma~1st gen~1995-2004 | pickup | 2.4/2.7 (142-150 hp)~g; 3.4 V6 (190 hp)~g | tacoma,belt@2 | tough,rel
Toyota | Prius~XW10~1997-2003 | sedan | 1.5 hybrid (72-98 hp)~h | hybridbat | eco
Toyota | Land Cruiser~J80~1990-1997 | suv | 4.5 (205-215 hp)~g; 4.2 D/TD (120-170 hp)~d | rustframe | tough,4x4
Toyota | Land Cruiser~J100~1998-2007 | suv | 4.7 V8 (235-275 hp)~g; 4.2 TD (204 hp)~d | rustframe,belt | tough,4x4
Mazda | Mazda2~DY~2002-2007 | hatchback | 1.25-1.6 (75-100 hp)~g; 1.4 MZ-CD (68 hp)~d | rust2 | prac
Mazda | Mazda6~GG / GY~2002-2008 | sedan,hatchback,estate | 1.8-2.5 (120-170 hp)~g; 3.0 V6 (US, 215-220 hp)~g; 2.0 MZR-CD (121-143 hp)~d | rust2,dmf@3 | drive
Mazda | MX-5~NA~1989-1997 | convertible | 1.6 (90-116 hp)~g; 1.8 (130-133 hp)~g | rust2,belt,drains | fun,rel
Mazda | MX-5~NB~1998-2005 | convertible | 1.6 (110 hp)~g; 1.8 (140-178 hp)~g | rust2,belt,drains | fun,rel
Mazda | 323~BG / BA / BJ~1989-2003 | hatchback,sedan | 1.3-2.0 (67-144 hp)~g; 1.7/2.0 D/TD (57-101 hp)~d | rust2,belt | rel
Mazda | 626~GE / GF~1991-2002 | sedan,hatchback,estate | 1.8-2.0 (90-136 hp)~g; 2.5 V6 (165-170 hp)~g; 2.0 D/DiTD (75-110 hp)~d | rust2,belt | rel,comf
Nissan | Micra~K11~1992-2002 | hatchback | 1.0-1.4 (54-82 hp)~g; 1.5 D (57 hp)~d | rust2 | rel,eco
Nissan | Primera~P10 / P11~1990-2002 | sedan,hatchback,estate | 1.6-2.0 (90-150 hp)~g; 2.0 D/TD (75-90 hp)~d | rust2 | rel,comf
Nissan | Almera~N15 / N16~1995-2006, Sunny~N14~1990-1995 | hatchback,sedan | 1.4-2.0 (75-143 hp)~g; 2.0 D / 1.5 dCi / 2.2 dCi (75-136 hp)~d | rust2 | rel,cheap
Nissan | X-Trail~T30~2001-2007 | suv | 2.0 (140 hp)~g; 2.5 (165 hp)~g; 2.2 dCi (114-136 hp)~d | qr25@2,dmf@3 | prac,4x4
Nissan | Rogue~S35~2008-2013 | suv | 2.5 (170 hp)~g | cvt | prac
Nissan | Altima~U13 / L30~1993-2001 | sedan | 2.4 (150-155 hp)~g | |
Nissan | Altima~L31~2002-2006 | sedan | 2.5 (175 hp)~g; 3.5 V6 (240-260 hp)~g | qr25@1 | comf
Nissan | Sentra~B13 / B14~1991-1999 | sedan | 1.6/2.0 (110-140 hp)~g | |
Nissan | Sentra~B15~2000-2006 | sedan | 1.8 (126 hp)~g; 2.5 (165-175 hp)~g | qr25@2 | eco
Nissan | Sentra~B16~2007-2012 | sedan | 2.0/2.5 (140-200 hp)~g | cvt | roomy
Mitsubishi | Lancer~CB / CK / CS~1992-2007 | sedan,estate | 1.3-2.0 (75-135 hp)~g; 2.0 D (68 hp)~d | rust2,belt | rel
Mitsubishi | Outlander~1st gen~2001-2007 | suv | 2.0/2.4 (136-202 hp)~g; 2.0 DI-D (140 hp)~d | belt | prac
Mitsubishi | Outlander~2nd gen~2006-2012, Peugeot:4007~2007-2012~2007-2012, Citroën:C-Crosser~2007-2012~2007-2012 | suv | 2.0/2.4 (147-170 hp)~g; 3.0 V6 (220-230 hp)~g; 2.0/2.2 DI-D, 2.2 HDi (140-177 hp)~d | dmf@3 | prac
Mitsubishi | Carisma~DA~1995-2004 | hatchback,sedan | 1.3-1.8 (82-140 hp)~g; 1.9 TD/DI-D (90-115 hp)~d | belt | cheap
Subaru | Impreza~GC / GF~1992-2000 | sedan,estate | 1.6-2.0 (90-240 hp)~g; 2.2/2.5 (US, 135-165 hp)~g | belt,ej25@2,rust2 | 4x4
Subaru | Impreza~GD / GG~2000-2007 | sedan,estate | 1.5-2.0 (95-265 hp)~g; 2.5 (165-300 hp)~g | belt,ej25@2,bearing | 4x4
Subaru | Impreza~GH / GR~2007-2011 | hatchback,sedan | 1.5/2.0 (107-150 hp)~g; 2.5 (170-300 hp)~g; 2.0 D boxer (150 hp)~d | ej25@2,bearing | 4x4
Subaru | Forester~SF / SG~1997-2008 | suv | 2.0 (122-177 hp)~g; 2.5 (165-230 hp)~g | belt,ej25@2,bearing | 4x4,prac
Subaru | Legacy~BC-BH~1989-2003, Outback~BG / BH~1995-2003 | sedan,estate | 1.8-2.2 (103-280 hp)~g; 2.5 (150-165 hp)~g; 3.0 six-cylinder (209 hp)~g | belt@1,2,ej25@2 | 4x4,comf
Subaru | Legacy~BL / BP~2003-2009, Outback~BL / BP~2003-2009 | sedan,estate | 2.0 (138-280 hp)~g; 2.5 (165-265 hp)~g; 3.0 six-cylinder (245 hp)~g; 2.0 D boxer (150 hp)~d | belt@1,2,ej25@2 | 4x4,comf
Suzuki | Swift~EA / MA~1989-2004 | hatchback,sedan | 1.0-1.6 (53-101 hp)~g | rust2,belt | simple,eco
Suzuki | Swift~RS~2004-2010 | hatchback | 1.3-1.6 (92-125 hp)~g; 1.3 DDiS (70-75 hp)~d | swiftrust,mjet@2 | rel,drive
Suzuki | Vitara~ET / TA~1988-1998 | suv,convertible | 1.6-2.0 (75-136 hp)~g; 1.9 D/TD, 2.0 HDi (68-92 hp)~d | rustframe,belt | 4x4,simple
Suzuki | Grand Vitara~FT / GT~1998-2005 | suv | 1.6/2.0 (94-140 hp)~g; 2.5/2.7 V6 (144-184 hp)~g; 2.0 TD/HDi (87-109 hp)~d | rustframe | 4x4
Suzuki | Grand Vitara~JT~2005-2015 | suv | 1.6-2.4 (106-169 hp)~g; 3.2 V6 (224-233 hp)~g; 1.9 DDiS (129 hp)~d | rust2 | 4x4
Hyundai | Elantra~J1 / RD~1990-2000, Lantra~J1 / RD~1990-2000 | sedan,estate | 1.5-2.0 (86-139 hp)~g; 1.9 D (68 hp)~d | belt,rust2 | cheap
Hyundai | Elantra~XD~2000-2006 | sedan,hatchback | 1.6-2.0 (105-143 hp)~g; 2.0 CRDi (113 hp)~d | belt,rust2 | cheap
Hyundai | Elantra~HD~2006-2010 | sedan | 1.6/2.0 (122-143 hp)~g; 1.6 CRDi (115 hp)~d | belt@1 | cheap
Hyundai | Sonata~Y3-EF~1993-2004 | sedan | 1.8/2.0/2.4 (105-150 hp)~g; 2.5/2.7/3.0 V6 (146-178 hp)~g | belt,rust2 | cheap
Hyundai | Sonata~NF~2004-2010 | sedan | 2.0/2.4 (144-175 hp)~g; 3.3 V6 (235-249 hp)~g; 2.0 CRDi (136-150 hp)~d | |
Hyundai | Santa Fe~SM~2000-2006 | suv | 2.0/2.4 (136-146 hp)~g; 2.7/3.5 V6 (173-203 hp)~g; 2.0 CRDi (113-125 hp)~d | belt,rust2 | prac
Hyundai | Santa Fe~CM~2005-2012 | suv | 2.4 (174-175 hp)~g; 2.7/3.3/3.5 V6 (185-276 hp)~g; 2.0/2.2 CRDi (150-197 hp)~d | dmf@3 | prac
Hyundai | Tucson~JM~2004-2010, Kia:Sportage~KM~2004-2010 | suv | 2.0 (140-142 hp)~g; 2.7 V6 (173-175 hp)~g; 2.0 CRDi (113-150 hp)~d | belt,dmf@3 | prac
Kia | Sportage~JA / K00~1993-2003 | suv | 2.0 (95-128 hp)~g; 2.0/2.2 D/TD (63-83 hp)~d | rustframe,belt | 4x4
Kia | Sorento~BL / JC~2002-2009 | suv | 2.4 (139-145 hp)~g; 3.3/3.5/3.8 V6 (194-262 hp)~g; 2.5 CRDi (140-174 hp)~d | rustframe | 4x4,tough
Kia | Picanto~SA / BA~2004-2011 | hatchback | 1.0/1.1 (61-65 hp)~g; 1.1 CRDi (75 hp)~d | belt@1 | eco
Kia | Rio~DC~2000-2005 | hatchback,sedan,estate | 1.3/1.5/1.6 (75-104 hp)~g | belt,rust2 | cheap
Kia | Rio~JB~2005-2011 | hatchback,sedan | 1.4/1.6 (97-112 hp)~g; 1.5 CRDi (88-110 hp)~d | belt@1 | cheap
# ---- Volvo, Saab, US ----
Volvo | S60~1st gen~2000-2009, V70~2nd gen~2000-2007, XC70~1st / 2nd gen~2000-2007^13, S80~1st gen~1998-2006 | sedan,estate | 2.0-2.5 five-cylinder (140-300 hp)~g; 2.9 / T6 six-cylinder (196-272 hp)~g; 2.4 D / D5 (130-185 hp)~d | belt,pcv@1,arms,haldex | safe,comf
Volvo | V40~1st gen~1995-2004, S40~1st gen~1995-2004 | estate,sedan | 1.6-2.0 (105-200 hp)~g; 1.9 D/DI (90-115 hp)~d | belt | safe
Volvo | S40~2nd gen~2004-2012, V50~2004-2012~2004-2012, C30~2006-2013~2006-2013, C70~2nd gen~2006-2013 | sedan,estate,hatchback,convertible | 1.6/1.8/2.0 (100-145 hp)~g; 2.4i / T5 five-cylinder (140-230 hp)~g; 1.6 D / DRIVe (109-115 hp)~d; 2.0 D / D3-D5 (136-180 hp)~d | d2@3,belt | safe
Volvo | 850~1991-1997~1991-1997, S70~1996-2000~1996-2000, V70~1st gen~1996-2000 | sedan,estate | 2.0-2.5 five-cylinder (126-250 hp)~g; 2.5 TDI (140 hp)~d | belt,pcv@1 | safe,comf
Volvo | XC90~1st gen~2002-2014 | suv | 2.5 T five-cylinder (210 hp)~g; T6 / 3.2 / V8 (238-315 hp)~g; 2.4 D / D5 (163-200 hp)~d | haldex,aisin,pcv@1,d5@3 | safe,roomy
Saab | 9-3~1st gen~1998-2003, 900~NG~1993-1998^12 | hatchback,convertible | 2.0-2.3 (130-230 hp)~g; 2.5 V6 (170 hp)~g; 2.2 TiD (115-125 hp)~d | coils@1,saabsludge@1 | comf
Saab | 9-3~2nd gen~2002-2012 | sedan,estate,convertible | 1.8t / 2.0t / 2.0T (122-220 hp)~g; 2.8 V6 (230-280 hp)~g; 1.9 TiD / TTiD (120-180 hp)~d | egr@3 | comf
Jeep | Cherokee~XJ~1984-2001 | suv | 2.5 (121-128 hp)~g; 4.0 six-cylinder (177-193 hp)~g; 2.1/2.5 TD (87-116 hp)~d | rustframe,wobble | 4x4,simple
Jeep | Cherokee~KJ / KK~2001-2012, Liberty~KJ / KK~2001-2012 | suv | 2.4 (150 hp)~g; 3.7 V6 (204-213 hp)~g; 2.5/2.8 CRD (143-200 hp)~d | wreg | 4x4
Jeep | Grand Cherokee~ZJ~1992-1998 | suv | 4.0 six-cylinder (177-190 hp)~g; 5.2/5.9 V8 (212-245 hp)~g; 2.5 TD (116 hp)~d | wobble,rust2 | 4x4
Jeep | Grand Cherokee~WJ~1998-2004 | suv | 4.0 six-cylinder (190-195 hp)~g; 4.7 V8 (220-265 hp)~g; 2.7 CRD / 3.1 TD (140-163 hp)~d | wobble,wreg | 4x4
Jeep | Grand Cherokee~WK / WH~2004-2010 | suv | 3.7 V6 (210 hp)~g; 4.7/5.7/6.1 V8 (235-420 hp)~g; 3.0 CRD V6 (218 hp)~d | om642@3 | 4x4
Jeep | Wrangler~YJ / TJ~1986-2006 | suv | 2.4/2.5 (117-147 hp)~g; 4.0/4.2 six-cylinder (112-190 hp)~g | rustframe,wobble,jeepleak | 4x4,simple
Jeep | Compass~MK~2006-2016, Patriot~MK~2006-2017, Dodge:Caliber~PM~2006-2012 | suv,hatchback | 1.8/2.0/2.4 (148-172 hp)~g; 2.0/2.2 CRD (136-163 hp)~d | cvt@1 | prac
Chevrolet | Equinox~1st gen~2005-2009 | suv | 3.4 V6 (185 hp)~g; 3.6 V6 (264 hp)~g | gasket@1,v6gm@2 | roomy
Chevrolet | Malibu~5th gen~1997-2003 | sedan | 2.4 (150 hp)~g; 3.1 V6 (155-170 hp)~g | gasket@2 | cheap
Chevrolet | Malibu~6th / 7th gen~2004-2012 | sedan | 2.2/2.4 (144-170 hp)~g; 3.5/3.6/3.9 V6 (200-252 hp)~g | |
Chevrolet | Silverado 1500~GMT800~1999-2006, GMC:Sierra 1500~GMT800~1999-2006 | pickup | 4.3 V6 (195-200 hp)~g; 4.8/5.3/6.0 V8 (255-345 hp)~g | rusttruck | tough
Chevrolet | Silverado 1500~GMT900~2007-2013, GMC:Sierra 1500~GMT900~2007-2013 | pickup | 4.3 V6 (195 hp)~g; 4.8/5.3/6.0/6.2 V8 (295-403 hp)~g | afm@2,rusttruck | tough
# ---- Popular cars that had no page yet (all years) ----
BMW | 7 Series~F01~2008-2015 | sedan | 730i/740i six-cylinder (258-326 hp)~g; 750i/760i V8-V12 (407-544 hp)~g; 730d-750d (211-381 hp)~d | n63@2,airbmw | comf
BMW | X6~E71~2008-2014 | suv | 35i six-cylinder (306 hp)~g; 50i V8 (408 hp)~g; 30d-50d (235-381 hp)~d | n54@1,n63@2,xdrive | drive
BMW | X4~F26~2014-2018 | suv | 20i/28i 2.0 turbo (184-245 hp)~g; 35i/M40i six-cylinder (306-360 hp)~g; 20d (190 hp)~d; 30d/35d (258-313 hp)~d | n20@1,xdrive | drive
BMW | 4 Series~F32 / F33 / F36~2013-2020, 3 Series GT~F34~2013-2020 | coupe,convertible,hatchback | 418i-430i four-cylinder (136-252 hp)~g; 435i/440i six-cylinder (306-326 hp)~g; 418d-425d (136-224 hp)~d; 430d/435d (258-313 hp)~d | n20@1:2013-2016,n47@3:2013-2015 | drive
BMW | 2 Series~F22 / F23~2014-2021 | coupe,convertible | 218i-230i (136-252 hp)~g; M235i/M240i six-cylinder (326-340 hp)~g; 218d-225d (143-224 hp)~d | n20@1:2014-2016,n47@3:2014-2015 | fun
BMW | 5 Series GT~F07~2009-2017 | hatchback | 535i six-cylinder (306 hp)~g; 550i V8 (407-449 hp)~g; 520d (184 hp)~d; 530d/535d (245-313 hp)~d | n63@2,n47@3:2012-2014,airbmw | comf
BMW | 6 Series~E63 / E64~2003-2010 | coupe,convertible | 630i six-cylinder (258-272 hp)~g; 645i/650i V8 (333-367 hp)~g; 635d (286 hp)~d | cool | drive
BMW | 6 Series~F06 / F12 / F13~2011-2018 | coupe,convertible,sedan | 640i six-cylinder (320 hp)~g; 650i V8 (407-449 hp)~g; 640d (313 hp)~d | n63@2 | comf
BMW | Z3~E36/7~1995-2002 | convertible,coupe | 1.8/1.9 (115-140 hp)~g; 2.0-3.0 six-cylinder (150-231 hp)~g | cool,vanos@2,drains | fun
BMW | Z4~E85 / E86~2002-2008 | convertible,coupe | 2.0 (150 hp)~g; 2.2-3.0 six-cylinder (170-265 hp)~g | cool,drains | fun
BMW | Z4~E89~2009-2016 | convertible | 18i-28i 2.0 turbo (156-245 hp)~g; 23i/30i six-cylinder (204-258 hp)~g; 35i/35is six-cylinder turbo (306-340 hp)~g | n20@1,n54@3 | fun
Mini | Cooper (Hatch)~R50 / R53~2001-2006, Cooper Convertible~R52~2004-2008 | hatchback,convertible | One/Cooper 1.6 (90-116 hp)~g; Cooper S 1.6 supercharged (163-170 hp)~g; One D 1.4 (75-88 hp)~d | minips,cvt@1 | drive
Mini | Cooper (Hatch)~R56~2006-2013, Clubman~R55~2007-2014, Cooper Convertible~R57~2009-2015, Countryman~R60~2010-2016, Paceman~R61~2013-2016, Coupe~R58~2011-2015, Roadster~R59~2012-2015 | hatchback,estate,convertible,suv | One/Cooper 1.4-1.6 (75-122 hp)~g; Cooper S 1.6 turbo (175-218 hp)~g; Cooper D 1.6 (90-112 hp)~d; Cooper SD 2.0 (143 hp)~d | thp@1,2,thpcarbon@2,n47@4 | drive
Audi | TT~8J~2006-2014 | coupe,convertible | 1.8/2.0 TFSI (160-272 hp)~g; 3.2 V6 / 2.5 TFSI (250-360 hp)~g; 2.0 TDI (170 hp)~d | tsioil@1,tensioner@1,dsg6,haldexvw | drive
Audi | A5~8T~2007-2016 | coupe,hatchback,convertible | 1.8/2.0 TFSI (144-230 hp)~g; 3.0-4.2 V6/V8 (245-450 hp)~g; 2.0 TDI (136-190 hp)~d; 2.7/3.0 TDI (190-245 hp)~d | tensioner@1:2007-2012,tsioil@1:2007-2012,v6chain@4,armsa4 | drive
Audi | A5~F5~2016-2024 | coupe,hatchback,convertible | 1.4/2.0 TFSI (150-265 hp)~g; 3.0/2.9 V6 (354-450 hp)~g; 2.0 TDI (136-204 hp)~d; 3.0 TDI (218-347 hp)~d | stronic,adblue@3,4 | comf
Audi | A7~4G~2010-2018 | hatchback | 1.8/2.0 TFSI (190-252 hp)~g; 2.8-4.0 (204-605 hp)~g; 3.0 TDI (190-326 hp)~d | v6chain@3,stronic,wp30@2 | comf
Audi | A8~D3~2002-2010 | sedan | 2.8-6.0 petrol (210-450 hp)~g; 2.7/3.0 TDI (190-233 hp)~d; 4.0/4.2 TDI (275-326 hp)~d | airvw,v6chain@2 | comf
Audi | A8~D4~2009-2017 | sedan | 2.0-4.2 petrol (252-520 hp)~g; 3.0 TDI (204-262 hp)~d; 4.2 TDI (350-385 hp)~d | airvw,v6chain@2 | comf
Audi | Q7~4L~2005-2015 | suv | 3.0/3.6/4.2 (272-350 hp)~g; 3.0 TDI (204-245 hp)~d; 4.2 TDI (326-340 hp)~d | airvw,v6chain@2,beltvw@1 | roomy
Audi | Q7~4M~2015-2026 | suv | 2.0/3.0 TFSI (252-340 hp)~g; 3.0 TDI (204-286 hp)~d; 3.0 e-tron / 55-60 TFSI e plug-in hybrid (367-462 hp)~h | adblue@2,airvw | roomy
Audi | Q2~GA~2016-2026 | suv | 1.0 TFSI (110-116 hp)~g; 1.4/1.5 TFSI (150 hp)~g; 2.0 TFSI (190-300 hp)~g; 1.6/2.0 TDI (116-190 hp)~d | dq200@1,2,adblue@4 | drive
Audi | A2~8Z~1999-2005 | hatchback | 1.4/1.6 (75-110 hp)~g; 1.2/1.4 TDI (61-90 hp)~d | beltvw,wregvw | eco
Volkswagen | Golf Plus~5M~2005-2014 | hatchback | 1.4/1.6 (75-102 hp)~g; 1.2/1.4 TSI, 2.0 FSI (105-170 hp)~g; 1.6/1.9/2.0 TDI (90-140 hp)~d | tsichain@2,dq200@2,beltvw@3 | prac
Volkswagen | Beetle~A5~2011-2019 | hatchback,convertible | 1.2/1.4 TSI (105-160 hp)~g; 1.8/2.0 TSI (170-220 hp)~g; 2.5 (US, 170 hp)~g; 1.6/2.0 TDI (105-150 hp)~d | tsichain@1:2011-2014,dq200@1 | drive
Volkswagen | Scirocco~3rd gen~2008-2017 | coupe | 1.4 TSI (122-160 hp)~g; 2.0 TSI (180-280 hp)~g; 2.0 TDI (140-184 hp)~d | tsichain@1:2008-2014,tensioner@2:2008-2012,dq200@1,dsg6@2,3 | drive
Volkswagen | Eos~1F~2006-2015 | convertible | 1.4/1.6 (115-160 hp)~g; 2.0 FSI/TSI (150-210 hp)~g; 3.2/3.6 V6 (250-260 hp)~g; 2.0 TDI (136-140 hp)~d | camfol@2:2006-2009,dsg6,drains | comf
Volkswagen | Passat CC~3C~2008-2012, CC~3C~2012-2017 | sedan | 1.4 TSI (150-160 hp)~g; 1.8/2.0 TSI (160-210 hp)~g; 3.6 V6 (280-300 hp)~g; 2.0 TDI (136-184 hp)~d | tensioner@2:2008-2012,tsichain@1,dsg6 | comf
Volkswagen | Phaeton~3D~2002-2016 | sedan | 3.2-6.0 petrol (241-450 hp)~g; 3.0/5.0 TDI (225-313 hp)~d | airvw,v6chain@2 | comf
Volkswagen | Amarok~1st gen~2010-2022 | pickup | 2.0 TSI (160 hp)~g; 2.0 TDI/BiTDI (122-180 hp)~d; 3.0 V6 TDI (163-258 hp)~d | beltvw@2,work,egrcool@2 | tough
Volkswagen | Crafter~1st gen~2006-2016 | van | 2.5 TDI five-cylinder (88-163 hp)~d; 2.0 TDI/BiTDI (109-163 hp)~d | rustvan,dmf,beltvw,work | tough
Volkswagen | Fox~5Z~2005-2011 | hatchback | 1.2 three-cylinder (55 hp)~g; 1.4 (75 hp)~g; 1.4 TDI (70 hp)~d | chain12@1,beltvw@2,3 | eco,simple
Volkswagen | Corrado~53i~1988-1995 | coupe | 1.8/2.0 (115-160 hp)~g; 2.8/2.9 VR6 (174-190 hp)~g | rust,belt@1 | drive
Volkswagen | Arteon~3H~2017-2024 | hatchback,estate | 1.4 eHybrid plug-in hybrid (218 hp)~h; 1.5/2.0 TSI (150-320 hp)~g; 2.0 TDI (150-240 hp)~d | adblue@3 | comf
Skoda | Roomster~5J~2006-2015 | mpv | 1.2 three-cylinder (64-70 hp)~g; 1.4/1.6 (86-105 hp)~g; 1.2 TSI (86-105 hp)~g; 1.2-1.9 TDI (70-105 hp)~d | chain12@1,tsichain@3 | prac
Seat | Exeo~3R~2008-2013 | sedan,estate | 1.6/1.8 (102-150 hp)~g; 1.8/2.0 TSI (120-210 hp)~g; 2.0 TDI (120-170 hp)~d | tensioner@2,tsioil@2,armsa4,beltvw@3 | comf
Seat | Tarraco~KN~2018-2025 | suv | 1.5/2.0 TSI (150-245 hp)~g; 2.0 TDI (150-200 hp)~d; 1.4 e-Hybrid plug-in hybrid (245 hp)~h | adblue@2 | prac
Mercedes-Benz | S-Class~W221~2005-2013 | sedan | S 350-S 600 (272-517 hp)~g; S 250 CDI (204 hp)~d; S 320/S 350 CDI V6 (211-258 hp)~d | airm,om651@2,om642@3 | comf
Mercedes-Benz | CLK~C208~1997-2003 | coupe,convertible | 200/230 K (136-197 hp)~g; 320-430 V6/V8 (218-279 hp)~g | rust | comf
Mercedes-Benz | CLK~C209~2002-2010 | coupe,convertible | 180 K/200 K (143-184 hp)~g; 240-500 V6/V8 (170-388 hp)~g; 220 CDI (150 hp)~d; 270/320 CDI (170-224 hp)~d | m271@1,cdi@3 | comf
Mercedes-Benz | CLS~C219~2004-2010 | sedan | 280-500 V6/V8 (231-388 hp)~g; 320/350 CDI V6 (224 hp)~d | airm,sbc:2004-2006,om642@2 | comf
Mercedes-Benz | CLS~C218~2011-2018 | sedan,estate | 350-500 V6/V8 (306-408 hp)~g; 250 CDI (204 hp)~d; 350 CDI V6 (252-265 hp)~d | om651@2,om642@3,airm | comf
Mercedes-Benz | SLK~R170~1996-2004 | convertible | 200/230 K (136-197 hp)~g; 320 V6 (218 hp)~g | rust | fun
Mercedes-Benz | SLK~R171~2004-2011 | convertible | 200 K (163-184 hp)~g; 280/300/350 V6 (231-305 hp)~g | m271@1 | fun
Mercedes-Benz | SL~R230~2001-2011 | convertible | 280-350 V6 (231-316 hp)~g; 500-600 V8/V12 (306-517 hp)~g | sbc:2001-2006 | comf
Mercedes-Benz | GLK~X204~2008-2015 | suv | 200-350 petrol (184-306 hp)~g; 200/220/250 CDI (143-204 hp)~d; 320/350 CDI V6 (224-265 hp)~d | om651@2,om642@3 | comf
Mercedes-Benz | R-Class~W251~2005-2013 | mpv | 280-500 petrol (231-388 hp)~g; 280-350 CDI V6 (190-265 hp)~d | om642@2,airm | roomy
Mercedes-Benz | Vito~W447~2014-2026, V-Class~W447~2014-2026 | van,mpv | 2.0 petrol (211-231 hp)~g; 1.6/1.7 CDI (88-136 hp)~d; 2.0/2.1 CDI (136-239 hp)~d; eVito / EQV electric (116-204 hp)~e | adblue@2,3,work | prac
Opel / Vauxhall | Meriva~B~2010-2017 | mpv | 1.4 / 1.4 Turbo (100-140 hp)~g; 1.3 CDTI (75-95 hp)~d; 1.6/1.7 CDTI (95-136 hp)~d | pcv14@1,dpf13@2 | prac
Opel | Agila~A~2000-2007, Suzuki:Wagon R+~2nd gen~2000-2007 | mpv | 1.0-1.3 (58-94 hp)~g; 1.3 CDTI/DDiS (70 hp)~d | ecochain@1,mjet@2 | eco
Opel | Agila~B~2008-2014, Suzuki:Splash~2008-2014~2008-2014 | hatchback | 1.0/1.2 (65-94 hp)~g; 1.3 CDTI/DDiS (75 hp)~d | mjet@2 | eco
Opel | Antara~2006-2015~2006-2015, Chevrolet:Captiva~2006-2018~2006-2018 | suv | 2.4 (136-184 hp)~g; 3.0/3.2 V6 (227-258 hp)~g; 2.0/2.2 diesel (127-184 hp)~d | egr@3,chain@2 | roomy
Opel | Frontera~A / B~1991-2004 | suv | 2.0-2.4 (115-136 hp)~g; 3.2 V6 (205 hp)~g; 2.2-2.8 diesel (100-125 hp)~d | rustframe,belt | 4x4
Opel / Vauxhall | Adam~2013-2019~2013-2019 | hatchback | 1.2/1.4 (70-100 hp)~g; 1.0/1.4 Turbo (90-150 hp)~g | ecochain@1 | drive
Opel | Tigra~B~2004-2009 | convertible | 1.4/1.8 (90-125 hp)~g; 1.3 CDTI (69 hp)~d | ecochain@1,easytronic,dpf13@2 | drive
Opel / Vauxhall | Vivaro~B~2014-2019, Renault:Trafic~3rd gen~2014-2026 | van,mpv | 1.6 dCi/CDTI (90-145 hp)~d; 2.0 dCi (120-170 hp)~d | adblue,dmf,work | prac
Opel / Vauxhall | Vivaro~C~2019-2026, Peugeot:Expert~3rd gen~2016-2026, Peugeot:Traveller~1st gen~2016-2026, Citroën:Jumpy~3rd gen~2016-2026, Citroën:SpaceTourer~1st gen~2016-2026, Opel:Zafira Life~1st gen~2019-2026, Toyota:Proace~2nd gen~2016-2026 | van,mpv | 1.5/1.6 BlueHDi (95-120 hp)~d; 2.0/2.2 BlueHDi (120-180 hp)~d; Electric (136 hp)~e | bluechain@1,adbluepsa@1,2,work | prac
Peugeot | Expert~2nd gen~2007-2016, Citroën:Jumpy~2nd gen~2007-2016, Fiat:Scudo~2nd gen~2007-2016, Toyota:Proace~1st gen~2013-2016 | van,mpv | 1.6 HDi (90 hp)~d; 2.0 HDi (94-163 hp)~d; 2.0 petrol (140 hp)~g | hdiseal@1,hditurbo@1,dmf@2,work | prac
Peugeot | Expert~1st gen~1995-2006, Citroën:Jumpy~1st gen~1995-2006, Fiat:Scudo~1st gen~1995-2006 | van,mpv | 1.6-2.0 (79-136 hp)~g; 1.9 D/TD (69-92 hp)~d; 2.0 HDi/JTD (94-109 hp)~d | belt,work,rust2 | prac
Fiat | Ducato~230 / 244~1994-2006, Peugeot:Boxer~1st gen~1994-2006, Citroën:Jumper~1st gen~1994-2006 | van | 2.0 petrol (109 hp)~g; 1.9-2.8 D/TD/JTD/HDi (68-146 hp)~d | rustvan,belt,work | tough
Fiat | Ducato~250~2006-2026, Peugeot:Boxer~2nd gen~2006-2026, Citroën:Jumper~2nd gen~2006-2026 | van | 2.0-2.3 diesel (100-178 hp)~d; 3.0 diesel (157-180 hp)~d | reverse:2006-2011,rustvan,work | tough
Renault | Master~2nd gen~1997-2010, Opel:Movano~A~1998-2010, Vauxhall:Movano~A~1998-2010, Nissan:Interstar~1st gen~2002-2010 | van | 1.9/2.2 dCi/dTi (80-100 hp)~d; 2.5 dCi (100-146 hp)~d; 2.8/3.0 diesel (115-136 hp)~d | rustvan,dmf,dci@1,work | tough
Renault | Master~3rd gen~2010-2024, Opel:Movano~B~2010-2021, Vauxhall:Movano~B~2010-2021 | van | 2.3 dCi/CDTI (100-180 hp)~d | adblue,dmf,work | tough
Renault | Twingo~2nd gen~2007-2014 | hatchback | 1.2 / 1.2 TCe (58-102 hp)~g; 1.6 RS (133 hp)~g; 1.5 dCi (64-86 hp)~d | belt,dci@3 | eco
Renault | Twingo~3rd gen~2014-2024, Smart:Forfour~W453~2014-2021, Smart:Fortwo~C453~2014-2024 | hatchback | 1.0 (61-71 hp)~g; 0.9 turbo (90-109 hp)~g; Electric (82 hp)~e | tcechain@2 | eco
Renault | Modus~2004-2012~2004-2012 | mpv | 1.2-1.6 (75-112 hp)~g; 1.5 dCi (65-106 hp)~d | belt,dci@2 | prac
Renault | Symbol~2nd gen~2008-2013 | sedan | 1.2/1.4/1.6 (75-105 hp)~g; 1.5 dCi (65-86 hp)~d | belt,dci@2 | cheap
Renault | Koleos~1st gen~2008-2016 | suv | 2.5 (170 hp)~g; 2.0 dCi (150-175 hp)~d | dmf@2,egr@2 | comf
Renault | Espace~5th gen~2015-2023, Talisman~2015-2022~2015-2022 | mpv,sedan,estate | 1.3-1.8 TCe (150-225 hp)~g; 1.5/1.6 dCi (110-160 hp)~d; 1.7/2.0 Blue dCi (150-200 hp)~d | edc,adblue@3 | comf
Renault | Zoe~2012-2024~2012-2024 | hatchback | Electric, 22/41 kWh (88-108 hp)~e; Electric, 52 kWh (108-135 hp)~e | leased:2012-2020,charger | eco
Citroën | Xsara Picasso~1999-2012~1999-2012 | mpv | 1.6-2.0 (88-137 hp)~g; 1.6 HDi (90-110 hp)~d; 2.0 HDi (90 hp)~d | axle,belt,hdiseal@2,hditurbo@2 | prac
Citroën | C8~2002-2014~2002-2014, Peugeot:807~2002-2014~2002-2014, Fiat:Ulysse~179~2002-2010, Lancia:Phedra~2002-2010~2002-2010 | mpv | 2.0/2.2 (136-170 hp)~g; 3.0 V6 (204 hp)~g; 2.0/2.2 HDi/JTD (107-170 hp)~d | belt,dmf@3,slide | prac
Citroën | C3 Picasso~2009-2017~2009-2017 | mpv | 1.4/1.6 VTi (95-120 hp)~g; 1.2 PureTech (110 hp)~g; 1.6 HDi/BlueHDi (90-115 hp)~d | thp@1,ptbelt@2,hdiseal@3 | prac
Citroën | C4 Cactus~2014-2020~2014-2020 | suv,hatchback | 1.2 PureTech (75-130 hp)~g; 1.5/1.6 BlueHDi (92-120 hp)~d | ptbelt@1,ptoil@1,etg,adbluepsa@2 | comf
Citroën | DS4~2011-2015~2011-2015, DS5~2011-2015~2011-2015, DS:DS 4~1st gen~2015-2018, DS:DS 5~2015-2018~2015-2018 | hatchback | 1.6 VTi/THP (120-210 hp)~g; 1.2 PureTech (130 hp)~g; 1.6 HDi/BlueHDi (112-120 hp)~d; 2.0 HDi/BlueHDi (136-180 hp)~d | thp@1,ptbelt@2,adbluepsa@3,4 | comf
Citroën | C6~2005-2012~2005-2012 | sedan | 3.0 V6 (211 hp)~g; 2.2 HDi (170 hp)~d; 2.7/3.0 HDi V6 (204-241 hp)~d | hydr | comf
Citroën | XM~1989-2000~1989-2000 | hatchback,estate | 2.0 (121-147 hp)~g; 3.0 V6 (167-200 hp)~g; 2.1/2.5 TD (109-130 hp)~d | hydr,belt | comf
DS | DS 3 Crossback~2019-2026~2019-2026 | suv | 1.2 PureTech (100-155 hp)~g; 1.5 BlueHDi (102-130 hp)~d; E-Tense electric (136-156 hp)~e | ptbelt@1:2019-2024,bluechain@2,charger@3 | comf
DS | DS 7~1st gen~2018-2026 | suv | 1.2/1.6 PureTech (130-225 hp)~g; 1.5/2.0 BlueHDi (130-180 hp)~d; 1.6 E-Tense plug-in hybrid (225-360 hp)~h | bluechain@2,adbluepsa@2 | comf
Peugeot | 607~1999-2010~1999-2010 | sedan | 2.0/2.2 (136-163 hp)~g; 3.0 V6 (207-211 hp)~g; 2.0/2.2/2.7 HDi (109-204 hp)~d | belt,al4 | comf
Peugeot | RCZ~2010-2015~2010-2015 | coupe | 1.6 THP (156-270 hp)~g; 2.0 HDi (163 hp)~d | thp@1,thpcarbon@1 | drive
Peugeot | Bipper~2008-2017~2008-2017, Citroën:Nemo~2008-2017~2008-2017, Fiat:Fiorino~3rd gen~2008-2024, Fiat:Qubo~2008-2019~2008-2019 | van,mpv | 1.4 (73-77 hp)~g; 1.3/1.4 HDi/Multijet (68-95 hp)~d | mjet@2,work | prac
Fiat | Bravo~198~2007-2014, Lancia:Delta~844~2008-2014 | hatchback | 1.4 / 1.4 T-Jet (90-150 hp)~g; 1.4 MultiAir (140-170 hp)~g; 1.6/1.9/2.0 Multijet (90-190 hp)~d | belt,multiair@2,dmf@3 | drive
Fiat | Doblò~119 / 223~2000-2009 | van,mpv | 1.2-1.6 (65-103 hp)~g; 1.3 Multijet (70-85 hp)~d; 1.9 D/JTD (63-120 hp)~d | mjet@2,belt@1,3,work | prac
Fiat | Croma~194~2005-2010 | estate | 1.8/2.2 (140-147 hp)~g; 1.9 Multijet (120-150 hp)~d; 2.4 Multijet (200 hp)~d | egr@2,3,dmf@2 | roomy
Fiat | Linea~323~2007-2015 | sedan | 1.4 / 1.4 T-Jet (77-120 hp)~g; 1.3 Multijet (90-95 hp)~d; 1.6 Multijet (105 hp)~d | mjet@2,belt@1 | cheap
Fiat | Albea~178~2002-2012 | sedan | 1.2/1.4 (77-80 hp)~g; 1.3 Multijet (70 hp)~d | belt@1,mjet@2,rust2 | cheap
Fiat | Idea~350~2003-2012, Lancia:Musa~350~2004-2012 | mpv | 1.2/1.4 (77-95 hp)~g; 1.3 Multijet (70-95 hp)~d; 1.6/1.9 Multijet (100-120 hp)~d | mjet@2,eps,dualogic | prac
Fiat | Multipla~186~1998-2010 | mpv | 1.6 (95-103 hp)~g; 1.9 JTD (105-120 hp)~d | belt | prac
Fiat | 500L~330~2012-2022 | mpv | 1.4 / 1.4 T-Jet (95-120 hp)~g; 0.9 TwinAir (105 hp)~g; 1.3 Multijet (85-95 hp)~d; 1.6 Multijet (105-120 hp)~d | twinair@2,mjet@3,dualogic | prac
Fiat | Seicento~187~1998-2010, Cinquecento~170~1991-1998 | hatchback | 0.7-1.1 (30-54 hp)~g | belt,rust2 | eco,simple
Lancia | Ypsilon~843~2003-2011 | hatchback | 1.2/1.4 (60-95 hp)~g; 1.3 Multijet (70-105 hp)~d | mjet@2,eps,dualogic | eco
Alfa Romeo | 159~939~2005-2011, Brera~939~2005-2010, Spider~939~2006-2010 | sedan,estate,coupe,convertible | 1.75 TBi / 1.8 (140-200 hp)~g; 1.9/2.2/3.2 JTS (160-260 hp)~g; 1.9/2.0/2.4 JTDm (115-210 hp)~d | chain@2,egr@3,armsalfa | drive
Alfa Romeo | Giulietta~940~2010-2020 | hatchback | 1.4 / 1.4 MultiAir (105-170 hp)~g; 1.75 TBi (235-240 hp)~g; 1.6/2.0 JTDm (105-175 hp)~d | multiair@1,belt | drive
Alfa Romeo | MiTo~955~2008-2018 | hatchback | 1.4 / 1.4 MultiAir (70-170 hp)~g; 0.9 TwinAir (85-105 hp)~g; 1.3/1.6 JTDm (85-120 hp)~d | multiair@1,twinair@2,mjet@3 | drive
Alfa Romeo | 145~1994-2001~1994-2001, 146~1994-2001~1994-2001 | hatchback | 1.3-1.7 boxer (90-129 hp)~g; 1.4-2.0 Twin Spark (103-155 hp)~g; 1.9 TD/JTD (90-105 hp)~d | belt,rust2 | drive
Alfa Romeo | 166~936~1998-2007 | sedan | 2.0 (150-205 hp)~g; 2.5-3.2 V6 (188-240 hp)~g; 2.4 JTD (136-175 hp)~d | belt,armsalfa | drive
Ford | Transit~Mk4 / Mk5~1990-2000 | van | 2.0 (78-115 hp)~g; 2.5 D/TD (70-115 hp)~d | rustvan,work | tough
Ford | Transit~Mk6 / Mk7~2000-2013 | van | 2.3 (145 hp)~g; 2.0 TDDi/TDCi (75-125 hp)~d; 2.2/2.4 TDCi (75-155 hp)~d; 3.2 TDCi (200 hp)~d | tdci22@3,dmf,rustvan,work | tough
Ford | Transit~Mk8~2014-2026 | van | 2.2 TDCi (100-155 hp)~d; 2.0 EcoBlue (105-185 hp)~d; 3.5-3.7 V6 (US, 275-310 hp)~g; E-Transit electric (184-269 hp)~e | ecoblue@2,tdci22@1,adblue@2,work | tough
Ford | Tourneo Connect~1st gen~2002-2013, Transit Connect~1st gen~2002-2013 | mpv,van | 1.8/2.0 (116-145 hp)~g; 1.8 TDDi/TDCi (75-110 hp)~d | tdci18@2,rust2,work | prac
Ford | Tourneo Connect~2nd gen~2013-2022, Transit Connect~2nd gen~2013-2023 | mpv,van | 1.0/1.6 EcoBoost (100-150 hp)~g; 2.0/2.5 (US, 150-169 hp)~g; 1.5/1.6 TDCi, EcoBlue (75-120 hp)~d | eb10belts@1,work | prac
Ford | B-Max~2012-2017~2012-2017 | mpv | 1.0 EcoBoost (100-125 hp)~g; 1.4/1.6 (90-105 hp)~g; 1.5/1.6 TDCi (75-95 hp)~d | eb10cool@1,dps6@2 | prac
Ford | EcoSport~2013-2023~2013-2023 | suv | 1.0 EcoBoost (100-140 hp)~g; 1.5/2.0 (112-166 hp)~g; 1.5 TDCi/EcoBlue (90-125 hp)~d | eb10belts@1 | prac
Ford | Edge~1st gen~2006-2014 | suv | 3.5/3.7 V6 (265-305 hp)~g; 2.0 EcoBoost (240 hp)~g | fordwp@1,ptu | roomy
Ford | Edge~2nd gen~2015-2024 | suv | 2.0 EcoBoost (245-250 hp)~g; 2.7/3.5 V6 (280-335 hp)~g; 2.0 TDCi/EcoBlue (150-238 hp)~d | eb20cool@1:2015-2018,ptu | roomy
Ford | Taurus~6th gen~2008-2019 | sedan | 3.5 V6 (263-288 hp)~g; 3.5 EcoBoost (365 hp)~g; 2.0 EcoBoost (240 hp)~g | fordwp@1,2,ptu | comf
Ford | Expedition~2nd / 3rd gen~2003-2017 | suv | 5.4 V8 (260-310 hp)~g; 3.5 EcoBoost (365 hp)~g | phasers54@1:2005-2014,rusttruck | roomy
Ford | F-250 Super Duty~1st / 2nd gen~1999-2007 | pickup | 5.4/6.8 (255-362 hp)~g; 7.3 Power Stroke (210-275 hp)~d; 6.0 Power Stroke (325 hp)~d | ps60@3:2003-2007,rusttruck | tough
Ford | Ranger~1st gen (US)~1998-2011 | pickup | 2.3/2.5 (119-143 hp)~g; 3.0/4.0 V6 (145-207 hp)~g | chain40@2,rusttruck | tough
Ford | Ranger~T6~2011-2022 | pickup | 2.5 (166 hp)~g; 2.2/3.2 TDCi (118-200 hp)~d; 2.0 EcoBlue (130-213 hp)~d; 2.3 EcoBoost (US, 270 hp)~g | tdci22@2,ecoblue@3,work | tough
Ford | Mustang~6th gen (S550)~2015-2023 | coupe,convertible | 2.3 EcoBoost (290-317 hp)~g; 5.0 V8 (418-480 hp)~g; 3.7 V6 (300 hp)~g | auto10:2018-2023,oil50@2 | fun
Land Rover | Defender~L316~1990-2016 | suv,pickup | 2.2/2.4 TDCi (122 hp)~d; 2.5 TD/TDi/TD5 (85-122 hp)~d; 3.5-4.0 V8 (134-190 hp)~g | rustframe | tough,4x4
Land Rover | Discovery~1 / 2~1990-2004 | suv | 3.5-4.6 V8 (152-217 hp)~g; 2.5 TDi/TD5 (111-139 hp)~d | rustframe,hgv8@1 | 4x4
Land Rover | Discovery~3 / 4~2004-2016, Range Rover Sport~L320~2005-2013 | suv | 4.0-5.0 petrol (215-510 hp)~g; 2.7 TDV6 (190 hp)~d; 3.0 TDV6/SDV6 (211-292 hp)~d | tdv6@2,3,airvw | 4x4,roomy
Land Rover | Freelander~1st gen~1997-2006 | suv | 1.8 (117-120 hp)~g; 2.5 V6 (177 hp)~g; 2.0 Di/Td4 (98-112 hp)~d | khg@1,belt@1,2 | 4x4
Land Rover | Freelander~2nd gen~2006-2015 | suv | 3.2 / 2.0 Si4 (233-240 hp)~g; 2.2 TD4/SD4 (150-190 hp)~d | haldexvw,belt@2 | 4x4,comf
Land Rover | Range Rover Evoque~L538~2011-2018, Discovery Sport~L550~2015-2019 | suv | 2.0 Si4 (240-290 hp)~g; 2.2 TD4/SD4 (150-190 hp)~d; 2.0 Ingenium diesel (150-240 hp)~d | ingenium@3,auto9,haldexvw | comf,4x4
Land Rover | Range Rover~P38A~1994-2002 | suv | 4.0/4.6 V8 (185-225 hp)~g; 2.5 TD (136 hp)~d | airvw,hgv8@1 | 4x4,comf
Land Rover | Range Rover~L322~2002-2012 | suv | 4.2-5.0 V8 (286-510 hp)~g; 2.9 TD6 (177 hp)~d; 3.6/4.4 TDV8 (271-313 hp)~d | airvw,auto@2 | 4x4,comf
Land Rover | Range Rover Velar~L560~2017-2026, Jaguar:F-Pace~X761~2016-2026 | suv | 2.0-5.0 petrol (250-550 hp)~g; 2.0 Ingenium diesel (163-240 hp)~d; 3.0 V6 diesel (275-300 hp)~d | ingenium@2:2016-2019,adblue@2,3 | comf
Jaguar | XE~X760~2015-2024, XF~X260~2015-2024 | sedan,estate | 2.0/3.0 petrol (200-380 hp)~g; 2.0 Ingenium diesel (163-240 hp)~d; 3.0 V6 diesel (300 hp)~d | ingenium@2:2015-2019,adblue@2,3 | drive
Jaguar | XF~X250~2008-2015, S-Type~X200~1999-2008 | sedan,estate | 2.5-5.0 petrol (200-510 hp)~g; 2.7/3.0 V6 diesel (207-275 hp)~d; 2.2 diesel (163-200 hp)~d | tdv6@2 | comf
Jaguar | X-Type~X400~2001-2009 | sedan,estate | 2.0-3.0 V6 (155-231 hp)~g; 2.0/2.2 D (130-155 hp)~d | rust2,dmf@2 | comf
Rover | 75~1999-2005~1999-2005, MG:MG ZT~2001-2005~2001-2005 | sedan,estate | 1.8 / 1.8 T (120-160 hp)~g; 2.0/2.5 V6 (150-190 hp)~g; 2.0 CDT/CDTi (115-131 hp)~d | khg@1,belt@1,2 | comf
MG | MG TF~2002-2011~2002-2011 | convertible | 1.6/1.8 (115-160 hp)~g | khg,belt | fun
Porsche | Boxster~986 / 987~1996-2012, Cayman~987~2005-2012 | convertible,coupe | 2.5-3.4 flat-six (204-330 hp)~g | ims:1997-2008 | fun
Porsche | 911~996 / 997~1997-2012 | coupe,convertible | 3.4-3.8 Carrera (300-408 hp)~g; Turbo / GT (381-620 hp)~g | ims@1:1997-2008 | fun
Porsche | Cayenne~955 / 957~2002-2010 | suv | 3.2/3.6 V6 (250-290 hp)~g; 4.5/4.8 V8 (340-550 hp)~g; 3.0 V6 diesel (240 hp)~d | v8pipes@2:2002-2006,prop,airvw | drive
Saab | 9-5~1st gen~1997-2010 | sedan,estate | 2.0/2.3 turbo (150-260 hp)~g; 3.0 V6 (200 hp)~g; 1.9/2.2/3.0 TiD (120-176 hp)~d | saabsludge@1:1998-2004 | comf
Volvo | V70~3rd gen~2007-2016, XC70~3rd gen~2007-2016, S80~2nd gen~2006-2016 | estate,sedan | 1.6-2.5 (145-254 hp)~g; 3.0 T6 / 3.2 / V8 (238-315 hp)~g; 1.6 D / DRIVe (109-115 hp)~d; 2.0/2.4 D, D3-D5 (136-215 hp)~d | aisin,haldex,d2@3,belt@4 | safe,roomy
Volvo | S90~2016-2026~2016-2026, V90~2016-2026~2016-2026 | sedan,estate | T4-T6 petrol (190-320 hp)~g; D3-D5 diesel (150-235 hp)~d; T8 / Recharge plug-in hybrid (390-455 hp)~h | t8@3,airvolvo | safe,comf
Volvo | C70~1st gen~1997-2005 | coupe,convertible | 2.0-2.5 five-cylinder turbo (163-245 hp)~g | belt,pcv | comf
Volvo | 940~1990-1998~1990-1998, 740~1984-1992~1984-1992, 240~1974-1993~1974-1993 | sedan,estate | 2.0/2.3 (111-200 hp)~g; 2.4 D/TD (82-122 hp)~d | belt,rust2 | roomy,dd
Volvo | 440~1987-1997~1987-1997, 460~1988-1997~1988-1997 | hatchback,sedan | 1.6-2.0 (83-120 hp)~g; 1.9 TD (90 hp)~d | belt,rust2 | cheap
Smart | Fortwo~C450~1998-2007 | hatchback,convertible | 0.6/0.7 turbo (45-101 hp)~g; 0.8 cdi (41 hp)~d | smartengine@1 | eco
Dacia | Jogger~2022-2026~2022-2026 | mpv | 1.0 TCe (110 hp)~g; 1.0 Eco-G petrol/LPG (100 hp)~g; 1.6 hybrid (140 hp)~h | lpg@2 | prac,cheap
ARO | 24 Series~1972-2006~1972-2006, 240~1972-2006~1972-2006, 244~1980-2006~1980-2006, 10~1980-2006~1980-2006 | suv,pickup | 1.3-2.5 petrol (54-83 hp)~g; 1.6-3.1 diesel (54-95 hp)~d | rustframe | tough,simple
Lada | Niva~2121 / 21213~1990-2026, 4x4~2006-2020~2006-2020 | suv | 1.6/1.7 (75-83 hp)~g; 1.9 D (75 hp)~d | rustframe | 4x4,simple
Lada | Samara~2108-2115~1990-2013 | hatchback,sedan | 1.1-1.6 (54-82 hp)~g | rust2,belt | simple,cheap
Daewoo | Leganza~V100~1997-2002, Tacuma~2000-2004~2000-2004 | sedan,mpv | 1.6-2.2 (90-136 hp)~g | belt,rust2 | cheap
# ---- Japan, Korea: popular models without a page ----
Honda | HR-V~GH~1999-2006 | suv | 1.6 (105-125 hp)~g | belt,cvt | rel,prac
Honda | HR-V~2nd gen~2014-2022 | suv | 1.5/1.8 (130-182 hp)~g; 1.6 i-DTEC (120 hp)~d | cvt@1 | prac
Honda | HR-V~3rd gen (US)~2023-2026 | suv | 2.0 (158 hp)~g | steer:2023-2025 | prac
Honda | Odyssey~2nd gen (US)~1999-2004, Pilot~1st gen~2003-2008, Acura:MDX~1st gen~2001-2006 | mpv,suv | 3.5 V6 (210-265 hp)~g | auto,belt | roomy
Honda | Odyssey~3rd / 4th gen (US)~2005-2017, Pilot~2nd gen~2009-2015 | mpv,suv | 3.5 V6 (244-255 hp)~g | belt,vcmoil | roomy
Honda | Prelude~4th / 5th gen~1991-2001, Integra~DC2~1993-2001 | coupe | 1.6-2.3 (105-200 hp)~g | belt,rust | drive,rel
Mazda | Mazda5~CR / CW~2005-2015 | mpv | 1.8/2.0/2.5 (115-157 hp)~g; 1.6/2.0 MZ-CD/MZR-CD (110-143 hp)~d | rust2,dmf@2,egr@2 | prac
Mazda | CX-7~2006-2012~2006-2012 | suv | 2.3 turbo (244-260 hp)~g; 2.5 (161 hp)~g; 2.2 MZR-CD (173 hp)~d | chain@1,strainer@3 | drive
Mazda | CX-9~1st gen~2007-2015 | suv | 3.5/3.7 V6 (263-277 hp)~g | fordwp | roomy
Mazda | CX-3~2015-2026~2015-2026 | suv | 2.0 (121-150 hp)~g; 1.5/1.8 Skyactiv-D (105-116 hp)~d | egr@2 | drive
Mazda | RX-8~2003-2012~2003-2012 | coupe | 1.3 rotary (192-231 hp)~g | rotary | fun
Mazda | Premacy~CP~1999-2005 | mpv | 1.8/2.0 (100-131 hp)~g; 2.0 DiTD (90-101 hp)~d | belt,rust2 | prac
Mitsubishi | Pajero~V20~1990-1999 | suv | 2.4-3.5 petrol (103-208 hp)~g; 2.5/2.8 TD (95-125 hp)~d | rustframe,belt | 4x4,tough
Mitsubishi | Pajero~V60 / V80~1999-2021 | suv | 3.0-3.8 V6 (170-250 hp)~g; 3.2 DI-D (160-200 hp)~d; 2.5 TD (99-115 hp)~d | rustframe,chain@2 | 4x4,tough
Mitsubishi | L200~3rd gen~1996-2006, Pajero Sport~1st gen~1998-2008 | pickup,suv | 2.4-3.0 petrol (132-177 hp)~g; 2.5 TD/DI-D (99-133 hp)~d | rustframe,belt | tough
Mitsubishi | L200~4th gen~2005-2015 | pickup | 2.5 DI-D (136-178 hp)~d | rustframe,dmf,belt | tough
Mitsubishi | Galant~E50 / EA~1992-2004 | sedan,estate | 1.8-2.4 (109-150 hp)~g; 2.0/2.5 V6 (150-280 hp)~g; 2.0 TD (90 hp)~d | belt | comf
Mitsubishi | Colt~CA / CJ~1992-2004 | hatchback | 1.3-1.8 (75-140 hp)~g | belt,rust2 | simple
Mitsubishi | Grandis~2003-2011~2003-2011 | mpv | 2.4 (162-165 hp)~g; 2.0 DI-D (136-140 hp)~d | belt,dmf@2 | roomy
Mitsubishi | Space Star~1st gen~1998-2005 | mpv | 1.3-1.8 (82-122 hp)~g; 1.9 DI-D (102-115 hp)~d | belt | prac
Nissan | Note~E11~2005-2013 | mpv | 1.4/1.6 (88-110 hp)~g; 1.5 dCi (68-103 hp)~d | cr12@1,dci15@2 | prac
Nissan | Navara~D22~1997-2005, Frontier~D22~1998-2004 | pickup | 2.4/3.3 petrol (143-210 hp)~g; 2.5 diesel (104-133 hp)~d | rustframe | tough
Nissan | Navara~D40~2005-2015, Pathfinder~R51~2005-2012 | pickup,suv | 2.5 dCi (171-190 hp)~d; 3.0 dCi V6 (231 hp)~d; 4.0 V6 (261-269 hp)~g | chassis,chain@1,smod@3:2005-2010 | tough
Nissan | Frontier~D40 (US)~2005-2021, Xterra~2nd gen~2005-2015 | pickup,suv | 2.5 (152 hp)~g; 4.0 V6 (261-265 hp)~g | smod@2:2005-2010,rusttruck | tough
Nissan | Pathfinder~R52~2013-2020, Infiniti:QX60~1st gen~2013-2020 | suv | 3.5 V6 (260-295 hp)~g; 2.5 hybrid (250 hp)~h | cvt | roomy
Nissan | Murano~Z50 / Z51~2003-2014 | suv | 3.5 V6 (234-265 hp)~g; 2.5 dCi (190 hp)~d | cvt@1 | comf
Nissan | Maxima~7th / 8th gen~2009-2023 | sedan | 3.5 V6 (290-300 hp)~g | cvt | comf
Nissan | Versa~1st / 2nd gen (US)~2007-2019, Tiida~C11~2004-2012 | hatchback,sedan | 1.6/1.8 (107-126 hp)~g; 1.5 dCi (106 hp)~d | cvt@1 | cheap
Nissan | NV200~2009-2021~2009-2021 | van,mpv | 1.6/2.0 (110-131 hp)~g; 1.5 dCi (86-110 hp)~d; e-NV200 electric (109 hp)~e | dci15@2,work,leafbat@3 | prac
Nissan | Pulsar~C13~2014-2018 | hatchback | 1.2 DIG-T (115 hp)~g; 1.6 DIG-T (190 hp)~g; 1.5 dCi (110 hp)~d | digt12@1 | roomy
Nissan | Terrano~R20~1993-2006 | suv | 2.4 (116-124 hp)~g; 2.7/3.0 TD (99-154 hp)~d | rustframe | 4x4
Subaru | BRZ~1st gen~2012-2020, Toyota:GT86~2012-2021~2012-2021, Scion:FR-S~2013-2016~2013-2016 | coupe | 2.0 boxer (200-205 hp)~g | valvespring:2012-2013 | fun
Subaru | WRX~VA~2015-2021 | sedan | 2.0 turbo (268 hp)~g; STI 2.5 turbo (300-310 hp)~g | ej25@2 | 4x4
Subaru | Ascent~2019-2026~2019-2026 | suv | 2.4 turbo (260 hp)~g | windshield:2019-2022 | roomy
Suzuki | Jimny~3rd gen~1998-2018 | suv | 1.3 (80-86 hp)~g; 1.5 DDiS (65-86 hp)~d | rustframe,wobble | 4x4,simple
Suzuki | Samurai~SJ~1985-2004 | suv,convertible | 1.0/1.3 (45-69 hp)~g; 1.9 D/TD (63-64 hp)~d | rustframe,belt | 4x4,simple
Suzuki | Ignis~1st / 2nd gen~2000-2008 | hatchback | 1.3/1.5 (83-109 hp)~g; 1.3 DDiS (70 hp)~d | rust2,mjet@2 | prac
Suzuki | Baleno~EG~1995-2002 | sedan,hatchback,estate | 1.3-1.8 (85-121 hp)~g; 1.9 TD (75 hp)~d | rust2,belt | rel,cheap
Toyota | Land Cruiser~J90~1996-2002 | suv | 2.7/3.4 V6 (150-178 hp)~g; 3.0 TD/D-4D (125-163 hp)~d | rustframe | tough,4x4
Toyota | Land Cruiser~J120~2002-2009 | suv | 2.7/4.0 V6 (163-249 hp)~g; 3.0 D-4D (163-173 hp)~d | rustframe,d4dinj@2 | tough,4x4
Toyota | Land Cruiser~J150~2009-2023 | suv | 2.7/4.0 V6 (163-282 hp)~g; 2.8/3.0 D-4D (173-204 hp)~d | rustframe,egr@2 | tough,4x4
Toyota | Corolla Verso~2002-2009~2002-2009 | mpv | 1.6/1.8 (110-135 hp)~g; 2.0/2.2 D-4D (90-177 hp)~d | adhg@2,mmt,dmf@2 | prac
Toyota | Avensis Verso~2001-2009~2001-2009 | mpv | 2.0 (150 hp)~g; 2.0 D-4D (116 hp)~d | belt@2 | prac
Toyota | Verso~2009-2018~2009-2018 | mpv | 1.6/1.8 Valvematic (132-147 hp)~g; 2.0/2.2 D-4D (126-177 hp)~d; 1.6 D-4D (112 hp)~d | vmoil@1,adhg@2,egr@2,3 | prac
Toyota | Celica~T230~1999-2005 | coupe | 1.8 VVT-i (143 hp)~g; 1.8 VVTL-i (182-192 hp)~g | zz@1 | drive
Toyota | MR2~W30~1999-2007 | convertible | 1.8 VVT-i (140 hp)~g | zz | fun
Toyota | Matrix~1st gen~2003-2008, Pontiac:Vibe~1st gen~2003-2008 | hatchback | 1.8 (118-180 hp)~g | zz | prac
Toyota | Previa~XR30~2000-2006 | mpv | 2.4 (156 hp)~g; 2.0 D-4D (116 hp)~d | belt@2 | roomy
Toyota | Picnic~XM10~1996-2001 | mpv | 2.0 (128 hp)~g; 2.2 TD (90 hp)~d | belt,rust2 | prac
Toyota | Starlet~P80 / P90~1989-1999 | hatchback | 1.0/1.3 (55-133 hp)~g; 1.5 D (54 hp)~d | rust2,belt | rel,eco
Toyota | HiAce~H100-H200~1989-2012 | van | 2.0-2.7 (99-151 hp)~g; 2.4/2.5 D, D-4D (75-117 hp)~d | rustvan,work | tough
Toyota | 4Runner~3rd / 4th gen~1995-2009 | suv | 2.7 (150 hp)~g; 3.4/4.0 V6 (183-245 hp)~g; 4.7 V8 (235-270 hp)~g | rustframe,belt@3 | tough,rel
Toyota | Tundra~1st gen~2000-2006, Sequoia~1st gen~2001-2007 | pickup,suv | 3.4/4.0 V6 (190-236 hp)~g; 4.7 V8 (240-282 hp)~g | rustframe,belt@2 | tough,rel
Toyota | Highlander~1st gen~2001-2007 | suv | 2.4 (155-160 hp)~g; 3.0/3.3 V6 (215-230 hp)~g; 3.3 hybrid (268 hp)~h | belt@2,3,hybridbat@3 | rel,roomy
Toyota | Sienna~1st / 2nd gen~1998-2010 | mpv | 3.0/3.3 V6 (194-230 hp)~g; 3.5 V6 (266 hp)~g | belt@1,rust2,slide | roomy,rel
Toyota | Avalon~1st / 2nd gen~1994-2004, Solara~1st / 2nd gen~1999-2008 | sedan,coupe,convertible | 2.2/2.4 (133-157 hp)~g; 3.0/3.3 V6 (192-225 hp)~g | belt@2 | rel,comf
Lexus | IS~XE10~1999-2005, GS~S160~1997-2005 | sedan | 2.0/3.0 six-cylinder (155-222 hp)~g; 4.0/4.3 V8 (283-300 hp)~g | belt | rel,comf
Lexus | IS~XE20~2005-2013 | sedan,convertible | 2.5 V6 (204-208 hp)~g; 3.5/5.0 (306-423 hp)~g; 2.2 D (150-177 hp)~d | gdi@1,adhg@3 | rel,comf
Lexus | RX~XU10 / XU30~1998-2008, ES~XV10-XV30~1992-2006 | suv,sedan | 3.0/3.3 V6 (185-233 hp)~g; 3.3 hybrid (272 hp)~h | belt,hybridbat@2 | rel,comf
Lexus | LS~XF10-XF30~1990-2006, GX~J120~2003-2009 | sedan,suv | 4.0-4.7 V8 (235-290 hp)~g | belt | rel,comf
Acura | TL~2nd / 3rd gen~1999-2008 | sedan | 3.2/3.5 V6 (225-286 hp)~g | auto,belt | comf
Acura | MDX~2nd gen~2007-2013 | suv | 3.7 V6 (300 hp)~g | belt | roomy
Hyundai | i10~PA / IA~2008-2019 | hatchback | 1.0/1.2 (66-87 hp)~g; 1.1 (65-69 hp)~g; 1.1 CRDi (75 hp)~d | belt@2,clutch | eco,cheap
Hyundai | Getz~TB~2002-2011 | hatchback | 1.1-1.6 (62-106 hp)~g; 1.5 CRDi (82-110 hp)~d | belt@1,rust2 | cheap,eco
Hyundai | Accent~X3 / LC / MC~1994-2011 | sedan,hatchback | 1.3-1.6 (75-112 hp)~g; 1.5 CRDi (82-110 hp)~d | belt@1,rust2 | cheap
Hyundai | Accent~RB~2011-2017 | sedan,hatchback | 1.4/1.6 (107-138 hp)~g; 1.6 CRDi (128 hp)~d | gdi@1 | cheap
Hyundai | Atos~MX~1997-2014 | hatchback | 0.8-1.1 (54-63 hp)~g | belt,rust2 | eco,cheap
Hyundai | Matrix~FC~2001-2010 | mpv | 1.6/1.8 (103-122 hp)~g; 1.5 CRDi (82-110 hp)~d | belt@1 | prac
Hyundai | Coupe~RD / GK~1996-2009 | coupe | 1.6/2.0 (107-143 hp)~g; 2.7 V6 (167-172 hp)~g | belt,rust2 | drive
Hyundai | ix20~JC~2010-2019, Kia:Venga~YN~2010-2019 | mpv | 1.4/1.6 (90-125 hp)~g; 1.4/1.6 CRDi (77-128 hp)~d | clutch | prac
Hyundai | i40~VF~2011-2019 | sedan,estate | 1.6/2.0 GDi (135-178 hp)~g; 1.7 CRDi (115-141 hp)~d | gdi@1,dct7@2,dmf@2 | comf
Hyundai | H-1~A1 / TQ~1997-2021 | van,mpv | 2.4 (112-174 hp)~g; 2.5 CRDi/TD (80-170 hp)~d | rustvan,dmf@2,work | tough
Hyundai | Terracan~HP~2001-2007, Galloper~1991-2003~1991-2003 | suv | 3.0/3.5 V6 (141-200 hp)~g; 2.5 TD / 2.9 CRDi (99-163 hp)~d | rustframe | 4x4
Hyundai | Trajet~FO~1999-2008 | mpv | 2.0 (133-140 hp)~g; 2.7 V6 (173 hp)~g; 2.0 CRDi (113-140 hp)~d | belt,rust2 | roomy
Hyundai | Veloster~FS~2011-2017 | coupe | 1.6 GDi (132-140 hp)~g; 1.6 T-GDi (186-204 hp)~g | gdi,dct7 | drive
Hyundai | Ioniq 5~NE~2021-2026, Ioniq 6~CE~2022-2026, Kia:EV6~CV~2021-2026, Genesis:GV60~JW~2022-2026 | suv,sedan | Electric, rear-wheel drive (170-229 hp)~e; Electric, all-wheel drive (235-650 hp)~e | iccu:2022-2024 | drive,eco
Kia | Soul~AM / PS~2008-2019 | hatchback | 1.6 (126-140 hp)~g; 2.0 (142-164 hp)~g; 1.6 CRDi (128-136 hp)~d; Electric (110 hp)~e | gdi@1,2 | prac
Kia | Carens~2nd / 3rd gen~2002-2012 | mpv | 1.6-2.0 (106-150 hp)~g; 1.6/2.0 CRDi (113-140 hp)~d | belt,dmf@2 | prac
Kia | Carnival~1st gen~1998-2005, Sedona~1st gen~2002-2005 | mpv | 2.5/3.5 V6 (150-195 hp)~g; 2.9 TD/CRDi (126-144 hp)~d | belt,rust2 | roomy
Kia | Cerato~LD~2004-2009 | sedan,hatchback | 1.6/2.0 (105-143 hp)~g; 1.5/1.6/2.0 CRDi (102-113 hp)~d | belt | cheap
Kia | Magentis~1st / 2nd gen~2001-2010 | sedan | 2.0/2.4 (136-164 hp)~g; 2.5/2.7 V6 (168-188 hp)~g; 2.0 CRDi (136-150 hp)~d | belt | comf
Kia | Pride~1990-2000~1990-2000 | hatchback,sedan | 1.1/1.3 (53-73 hp)~g | rust2,belt | simple,cheap
# ---- US brands ----
Chevrolet | Tahoe~GMT800~1999-2006, Suburban~GMT800~2000-2006, GMC:Yukon~GMT800~2000-2006, Cadillac:Escalade~GMT800~2002-2006 | suv | 4.8/5.3/6.0 V8 (275-345 hp)~g | rusttruck | roomy,tough
Chevrolet | Tahoe~GMT900~2007-2014, Suburban~GMT900~2007-2014, GMC:Yukon~GMT900~2007-2014, Cadillac:Escalade~GMT900~2007-2014 | suv | 4.8/5.3/6.0/6.2 V8 (290-403 hp)~g | afm | roomy,tough
Chevrolet | Tahoe~K2UC~2015-2020, Suburban~K2UC~2015-2020, GMC:Yukon~K2UC~2015-2020, Cadillac:Escalade~K2XL~2015-2020 | suv | 5.3 V8 (355 hp)~g; 6.2 V8 (420 hp)~g | afm,shudder8@2 | roomy,tough
Chevrolet | Tahoe~T1~2021-2026, Suburban~T1~2021-2026, GMC:Yukon~T1~2021-2026, Cadillac:Escalade~T1~2021-2026 | suv | 5.3 V8 (355 hp)~g; 6.2 V8 (420 hp)~g; 3.0 diesel (277-305 hp)~d | l87@2:2021-2024 | roomy
Chevrolet | Traverse~1st gen~2009-2017, GMC:Acadia~1st gen~2007-2016, Buick:Enclave~1st gen~2008-2017, Saturn:Outlook~2007-2010~2007-2010 | suv | 3.6 V6 (275-288 hp)~g | v6gm | roomy
Chevrolet | Impala~8th / 9th gen~2000-2013, Monte Carlo~6th gen~2000-2007 | sedan,coupe | 3.4-3.9 V6 (180-240 hp)~g; 5.3 V8 (303 hp)~g; 3.6 V6 (300 hp)~g | gasket@1:2000-2005,afm@2 | comf
Chevrolet | Cobalt~2005-2010~2005-2010, HHR~2006-2011~2006-2011, Saturn:Ion~2003-2007~2003-2007 | sedan,coupe,hatchback | 2.0-2.4 (140-260 hp)~g | ignswitch | cheap
Chevrolet | Camaro~5th gen~2010-2015 | coupe,convertible | 3.6 V6 (304-323 hp)~g; 6.2 V8 (400-580 hp)~g | v6gm@1:2010-2011 | drive
Chevrolet | Colorado~2nd gen~2015-2022, GMC:Canyon~2nd gen~2015-2022 | pickup | 2.5 (200 hp)~g; 3.6 V6 (305-308 hp)~g; 2.8 Duramax (181 hp)~d | shudder8@2,3 | tough
Chevrolet | Sonic~2012-2020~2012-2020 | hatchback,sedan | 1.8 (138 hp)~g; 1.4 turbo (138 hp)~g | cruzecool,cruzepcv@2 | cheap
Chevrolet | Orlando~2011-2018~2011-2018 | mpv | 1.4 turbo / 1.8 (140-141 hp)~g; 2.0 VCDi (130-163 hp)~d | cruzecool@1,egr@2 | prac
Chevrolet | Bolt EV~2017-2023~2017-2023, Bolt EUV~2022-2023~2022-2023 | hatchback,suv | Electric, 60-66 kWh (200 hp)~e | boltbat:2017-2022 | eco
Chevrolet | Venture~1997-2005~1997-2005, Pontiac:Montana~1998-2009~1998-2009, Oldsmobile:Silhouette~1990-2004~1990-2004 | mpv | 3.1-3.9 V6 (120-240 hp)~g | gasket:1996-2005,auto | roomy
Pontiac | Grand Am~5th gen~1999-2005, Oldsmobile:Alero~1999-2004~1999-2004 | sedan,coupe | 2.2/2.4 (140-150 hp)~g; 3.4 V6 (170-175 hp)~g | gasket@2 | cheap
Cadillac | CTS~2nd gen~2008-2014 | sedan,estate,coupe | 2.8/3.0/3.6 V6 (211-318 hp)~g; 6.2 V8 (556 hp)~g | v6gm@1:2008-2011 | drive
Chrysler | Town & Country~3rd / 4th gen~1996-2007, Grand Voyager~3rd / 4th gen~1996-2007, Voyager~3rd / 4th gen~1996-2007, Dodge:Grand Caravan~3rd / 4th gen~1996-2007, Plymouth:Voyager~3rd gen~1996-2000 | mpv | 2.0/2.4 (131-152 hp)~g; 3.0-3.8 V6 (150-218 hp)~g; 2.5/2.8 TD/CRD (116-150 hp)~d | auto,rust2 | roomy
Chrysler | Town & Country~5th gen~2008-2016, Grand Voyager~5th gen~2008-2015, Dodge:Grand Caravan~5th gen~2008-2020 | mpv | 3.3-4.0 V6 (175-251 hp)~g; 3.6 V6 (283 hp)~g; 2.8 CRD (163-178 hp)~d | tipm,pentastar@2,wreg | roomy
Chrysler | 300M~1999-2004~1999-2004, Concorde~2nd gen~1998-2004, Dodge:Intrepid~2nd gen~1998-2004 | sedan | 2.7 V6 (200 hp)~g; 3.2/3.5 V6 (222-255 hp)~g | v627@1 | roomy
Chrysler | Sebring~2nd / 3rd gen~2001-2010, Dodge:Stratus~2nd gen~2001-2006, Dodge:Avenger~2nd gen~2008-2014, 200~1st gen~2011-2014 | sedan,convertible,coupe | 2.0/2.4 (141-173 hp)~g; 2.7 V6 (186-200 hp)~g; 3.5/3.6 V6 (235-283 hp)~g; 2.0 CRD (140 hp)~d | v627@2,pentastar@3 | cheap
Chrysler | 300~1st gen~2005-2010, Dodge:Charger~6th gen~2006-2010, Dodge:Magnum~2005-2008~2005-2008 | sedan,estate | 2.7 V6 (178-193 hp)~g; 3.5 V6 (249 hp)~g; 5.7/6.1 V8 (340-425 hp)~g; 3.0 CRD V6 (218 hp)~d | v627@1,hemi@3,om642@4 | comf
Chrysler | 300~2nd gen~2011-2023, Dodge:Charger~7th gen~2011-2023, Dodge:Challenger~3rd gen~2008-2023 | sedan,coupe | 3.5/3.6 V6 (250-305 hp)~g; 5.7/6.4 V8 (363-492 hp)~g; 6.2 supercharged V8 (707-807 hp)~g | pentastar@1,hemi@2 | comf
Chrysler | 200~2nd gen~2015-2017, Dodge:Dart~2013-2016~2013-2016 | sedan | 1.4 turbo (160 hp)~g; 2.0/2.4 (160-184 hp)~g; 3.6 V6 (295 hp)~g | tigershark@2,auto9 | comf
Chrysler | PT Cruiser~2000-2010~2000-2010 | hatchback,convertible | 1.6-2.4 (116-150 hp)~g; 2.4 turbo (180-230 hp)~g; 2.2 CRD (121-150 hp)~d | belt@1,2,auto | prac
Chrysler | Neon~1994-2005~1994-2005, Dodge:Neon~1995-2005~1995-2005, Plymouth:Neon~1995-2001~1995-2001 | sedan,coupe | 1.6-2.4 (115-230 hp)~g | belt,rust2 | cheap
Dodge | Ram 1500~4th gen~2009-2010, Ram:1500~4th gen~2011-2018, Ram:1500 Classic~2019-2024~2019-2024 | pickup | 3.6/3.7/4.7 (215-310 hp)~g; 5.7 V8 (390-395 hp)~g; 3.0 EcoDiesel (240 hp)~d | hemi@2,tipm:2009-2012,pentastar@1,ecodiesel@3,rusttruck | tough
Dodge | Ram 1500~2nd / 3rd gen~1994-2008 | pickup | 3.7/3.9 V6 (170-215 hp)~g; 4.7-5.9 V8 (220-345 hp)~g | rusttruck | tough
Dodge | Durango~3rd gen~2011-2026 | suv | 3.6 V6 (290-295 hp)~g; 5.7/6.4 V8 (360-475 hp)~g | tipm:2011-2013,pentastar@1,hemi@2 | roomy
Dodge | Journey~2008-2020~2008-2020, Fiat:Freemont~2011-2016~2011-2016 | suv | 2.4 (170-173 hp)~g; 2.7/3.5/3.6 V6 (185-283 hp)~g; 2.0 CRD/Multijet (140-170 hp)~d | tipm:2008-2012,pentastar@2 | roomy
Jeep | Commander~XK~2006-2010 | suv | 3.7 V6 (210 hp)~g; 4.7/5.7 V8 (231-357 hp)~g; 3.0 CRD V6 (218 hp)~d | om642@3 | 4x4,roomy
Jeep | Gladiator~JT~2019-2026 | pickup | 3.6 V6 (285 hp)~g; 3.0 EcoDiesel (260 hp)~d | wobble,pentastar@1 | 4x4,tough
Tesla | Model X~2015-2026~2015-2026 | suv | Electric, all-wheel drive (328-1020 hp)~e | mcu:2015-2018,airtesla,batt | roomy
"""

# New generations found on the way (launched 2022 or later): too new for known problems.
TOO_NEW = """
Chevrolet | Trax~2nd gen~2023-2026 | suv | 1.2 turbo (137 hp)~g
GMC | Terrain~3rd gen~2025-2026 | suv | 1.5 turbo (175 hp)~g
"""

# Extra names on pages written by generations_2026.py: page id -> (make, model, generation, from, to, engine ids or None).
EXTRA_NAMES = {
    "ford_fiesta_6": [("Ford", "Fiesta", "Mk6", 2002, 2008, None), ("Ford", "Fusion", "1st gen (EU)", 2002, 2012, None)],
    "renault_kangoo_2": [("Renault", "Kangoo", "2nd gen", 2008, 2021, None), ("Mercedes-Benz", "Citan", "W415", 2012, 2021, None)],
    "chevrolet_equinox_3": [("Chevrolet", "Equinox", "3rd gen", 2018, 2024, None), ("GMC", "Terrain", "2nd gen", 2018, 2024, None)],
    "fiat_500_hybrid_2025": [("Fiat", "500", "Hybrid", 2025, 2026, None), ("Fiat", "500C", "Hybrid", 2025, 2026, None)],
    "vw_transporter_t7": [("Volkswagen", "Transporter", "T7", 2024, 2026, None), ("Volkswagen", "Caravelle", "T7", 2024, 2026, None)],
    "renault_clio_2": [("Renault", "Clio", "2nd gen", 1998, 2012, None), ("Renault", "Thalia", "1st gen", 1999, 2008, None)],
    "nissan_qashqai_j10": [("Nissan", "Qashqai", "J10", 2007, 2014, None), ("Nissan", "Qashqai+2", "J10", 2008, 2013, None)],
    "fiat_punto": [("Fiat", "Punto", "199", 2005, 2018, None), ("Fiat", "Grande Punto", "199", 2005, 2009, None), ("Fiat", "Punto Evo", "199", 2009, 2012, None)],
    "fiat_500": [("Fiat", "500", "312", 2007, 2024, None), ("Fiat", "500C", "312", 2009, 2024, None), ("Ford", "Ka", "Mk2", 2008, 2016, None),
                 ("Lancia", "Ypsilon", "846", 2011, 2024, None)],
    "toyota_prius_xw30": [("Toyota", "Prius", "XW30 (3rd gen)", 2009, 2015, None), ("Lexus", "CT", "ZWA10", 2011, 2022, None)],
}

# 1990s cars that were missing from the car list: name, bodies, years, engines (no page; years and engines only).
CATALOG_90S = {
    "Opel": "Kadett~hatchback,sedan,estate~1984-1993~1.3-2.0 g;1.6/1.7 D d | Senator~sedan~1987-1993~2.5/2.6/3.0/4.0 g | Sintra~mpv~1996-1999~2.2 g;3.0 V6 g;2.2 DTI d | Speedster~convertible~2000-2005~2.0 T / 2.2 g | Campo~pickup~1991-2001~2.3-3.2 g;2.5/3.1 TD d",
    "Ford": "Probe~coupe~1988-1997~2.0/2.2 g;2.5 V6 g | Cougar~coupe~1998-2002~2.0 g;2.5 V6 g | Crown Victoria~sedan~1992-2011~4.6 V8 g | Contour~sedan~1995-2000~2.0 g;2.5 V6 g | Thunderbird~coupe,convertible~1989-2005~3.8 V6 g;3.9/4.6 V8 g | Windstar~mpv~1995-2003~3.0/3.8 V6 g | Aerostar~mpv~1986-1997~3.0/4.0 V6 g",
    "Volkswagen": "Corrado~coupe~1988-1995~1.8/2.0 g;2.8/2.9 VR6 g | LT~van~1996-2006~2.3 g;2.5/2.8 TDI d",
    "Peugeot": "605~sedan~1989-1999~2.0 g;3.0 V6 g;2.1/2.5 TD d",
    "Renault": "21~sedan,estate,hatchback~1986-1995~1.4-2.0 g;1.9/2.1 D d | 25~hatchback~1984-1992~2.0/2.2 g;2.5/2.9 V6 g;2.1 D d | 5~hatchback~1984-1996~1.0-1.7 g;1.6 D d | Express~van~1985-2000~1.1-1.4 g;1.6/1.9 D d | Safrane~hatchback~1992-2000~2.0-2.5 g;3.0 V6 g;2.1/2.2/2.5 TD d | Avantime~coupe~2001-2003~2.0 T g;3.0 V6 g;2.2 dCi d | Wind~convertible~2010-2013~1.2 TCe / 1.6 g",
    "Citroën": "AX~hatchback~1986-1998~1.0-1.4 g;1.4/1.5 D d | BX~hatchback,estate~1982-1994~1.4-1.9 g;1.7/1.9 D d | XM~hatchback,estate~1989-2000~2.0 g;3.0 V6 g;2.1/2.5 TD d | C15~van~1984-2005~1.1-1.4 g;1.8/1.9 D d | C3 Pluriel~convertible~2003-2010~1.4/1.6 g;1.4 HDi d",
    "Fiat": "Coupe~coupe~1993-2000~1.8/2.0 g;2.0 Turbo g | Barchetta~convertible~1995-2005~1.8 g | Palio~hatchback,estate~1996-2012~1.2-1.6 g;1.7/1.9 D d | Siena~sedan~1996-2012~1.2-1.6 g;1.7/1.9 D d",
    "Seat": "Marbella~hatchback~1986-1998~0.9 g",
    "Volvo": "440~hatchback~1987-1997~1.6-2.0 g;1.9 TD d | 460~sedan~1988-1997~1.6-2.0 g;1.9 TD d | 740~sedan,estate~1984-1992~2.0-2.8 g;2.4 D/TD d | 940~sedan,estate~1990-1998~2.0/2.3 g;2.4 TD d | 960~sedan,estate~1990-1997~2.5/2.9/3.0 six-cylinder g;2.4 TD d | 240~sedan,estate~1974-1993~2.0/2.3 g;2.4 D d",
    "Honda": "Prelude~coupe~1987-2001~2.0-2.3 g | Integra~coupe,hatchback~1989-2006~1.6-2.0 g | Concerto~hatchback,sedan~1988-1994~1.4-1.6 g | CRX~coupe~1983-1998~1.4-1.6 g | Shuttle~mpv~1994-1999~2.2/2.3 g | Logo~hatchback~1999-2001~1.3 g | NSX~coupe~1990-2005~3.0/3.2 V6 g | Crosstour~suv~2010-2015~2.4 g;3.5 V6 g",
    "Nissan": "100NX~coupe~1990-1996~1.6/2.0 g | 200SX~coupe~1988-2002~1.8/2.0 Turbo g | 300ZX~coupe~1989-2000~3.0 V6 g | Almera Tino~mpv~2000-2006~1.8/2.0 g;2.2 dCi d | Terrano~suv~1987-2006~2.4 g;3.0 V6 g;2.7/3.0 TD d | Serena~mpv~1991-2002~1.6/2.0 g;2.0/2.3 D d | Cube~hatchback~2009-2014~1.6/1.8 g;1.5 dCi d | Quest~mpv~1993-2017~3.0-3.5 V6 g | Xterra~suv~2000-2015~2.4 g;3.3/4.0 V6 g",
    "Toyota": "Starlet~hatchback~1989-1999~1.0/1.3 g;1.5 D d | Picnic~mpv~1996-2001~2.0 g;2.2 TD d | Previa~mpv~1990-2006~2.4 g;2.0/2.2 D-4D, TD d | Paseo~coupe~1991-1999~1.5 g | Avalon~sedan~1994-2022~3.0/3.5 V6 g;2.5 hybrid h | Matrix~hatchback~2003-2014~1.8/2.4 g | Solara~coupe,convertible~1999-2008~2.2/2.4 g;3.0/3.3 V6 g | FJ Cruiser~suv~2006-2014~4.0 V6 g | HiAce~van~1989-2012~2.0-2.7 g;2.4/2.5 D, D-4D d",
    "Mazda": "121~hatchback~1990-2002~1.1-1.4 g;1.8 D d | MX-3~coupe~1991-1998~1.5/1.6 g;1.8 V6 g | MX-6~coupe~1991-1997~2.0 g;2.5 V6 g | Xedos 6~sedan~1992-1999~1.6 g;2.0 V6 g | Xedos 9~sedan~1993-2002~2.0/2.3/2.5 V6 g | Demio~hatchback~1998-2003~1.3/1.5 g | MPV~mpv~1989-2006~2.0/2.3 g;2.5/3.0 V6 g;2.0 MZR-CD, 2.5 TD d | RX-7~coupe~1985-2002~1.3 rotary g | Protege~sedan~1990-2003~1.5-2.0 g",
    "Mitsubishi": "Space Runner~mpv~1991-2002~1.8-2.4 g;2.0 TD d | Space Wagon~mpv~1991-2004~1.8-2.4 g;2.0 TD d | Eclipse~coupe,convertible~1989-2012~2.0-2.4 g;3.0/3.8 V6 g | 3000GT~coupe~1990-2000~3.0 V6 g | L300~van~1986-2013~1.6-2.4 g;2.5 D/TD d | Montero~suv~1992-2006~3.0-3.8 V6 g",
    "Suzuki": "Wagon R+~mpv~1997-2008~1.0-1.3 g;1.3 DDiS d | Samurai~suv~1985-2004~1.0/1.3 g;1.9 D d",
    "Alfa Romeo": "33~hatchback,estate~1983-1995~1.3-1.7 g;1.8 TD d | 75~sedan~1985-1992~1.6-2.0 g;2.5/3.0 V6 g;2.0/2.4 TD d",
    "Lancia": "Dedra~sedan,estate~1989-1999~1.6-2.0 g;1.9 TD d | Thema~sedan,estate~1984-1994~2.0 g;2.8-3.0 V6 g;2.4/2.5 TD d | Kappa~sedan,estate,coupe~1994-2000~2.0/2.4 g;3.0 V6 g;2.4 TD d | Y~hatchback~1995-2003~1.1-1.4 g | Zeta~mpv~1994-2002~2.0 g;2.1 TD, 2.0 JTD d",
    "Rover": "100~hatchback~1990-1998~1.1-1.4 g;1.4/1.5 D d | 800~sedan,coupe~1986-1999~2.0 g;2.5/2.7 V6 g;2.5 TD d",
    "Lada": "Samara~hatchback,sedan~1984-2013~1.1-1.6 g",
    "Hyundai": "Pony~hatchback,sedan~1985-1994~1.3/1.5 g | XG~sedan~1998-2005~2.5/3.0/3.5 V6 g | Azera~sedan~2006-2017~3.3/3.8 V6 g | Veracruz~suv~2007-2012~3.8 V6 g;3.0 V6 CRDi d",
    "Kia": "Sephia~sedan~1992-2003~1.5-1.8 g | Shuma~sedan,hatchback~1997-2004~1.5-1.8 g | Clarus~sedan,estate~1996-2001~1.8/2.0 g | Pride~hatchback,sedan~1990-2000~1.1/1.3 g | Opirus~sedan~2003-2011~3.0-3.8 V6 g;2.2 CRDi d | Rondo~mpv~2006-2012~2.0/2.4 g;2.7 V6 g",
    "Subaru": "Tribeca~suv~2005-2014~3.0/3.6 six-cylinder g",
    "Daihatsu": "Applause~sedan~1989-2000~1.6 g | Feroza~suv~1989-1999~1.6 g | Move~hatchback~1995-2002~0.8/1.0 g",
    "Chevrolet": "Cavalier~sedan,coupe~1982-2005~2.2-2.4 g;3.1 V6 g | Cobalt~sedan,coupe~2005-2010~2.0-2.4 g | HHR~hatchback~2006-2011~2.0-2.4 g | S-10~pickup~1982-2004~2.2/2.5 g;4.3 V6 g | Astro~van~1985-2005~4.3 V6 g | Venture~mpv~1997-2005~3.4 V6 g | Uplander~mpv~2005-2009~3.5/3.9 V6 g | Avalanche~pickup~2002-2013~5.3/6.0/8.1 V8 g | Monte Carlo~coupe~1995-2007~3.1-3.9 V6 g;5.3 V8 g",
    "Chrysler": "Neon~sedan~1994-2005~1.6-2.0 g | Stratus~sedan,convertible~1995-2001~2.0/2.4 g;2.5 V6 g | Concorde~sedan~1993-2004~2.7-3.5 V6 g | 300M~sedan~1998-2004~2.7/3.5 V6 g | Crossfire~coupe,convertible~2003-2008~3.2 V6 g",
    "Dodge": "Stratus~sedan,coupe~1995-2006~2.0/2.4 g;2.5-3.0 V6 g | Intrepid~sedan~1993-2004~2.7-3.5 V6 g | Dakota~pickup~1987-2011~2.5 g;3.7/3.9 V6 g;4.7-5.9 V8 g | Magnum~estate~2005-2008~2.7/3.5 V6 g;5.7/6.1 V8 g",
}
NEW_MAKES = {
    "Pontiac": "Grand Am~sedan,coupe~1985-2005~2.2-2.4 g;3.1/3.4 V6 g | Grand Prix~sedan,coupe~1988-2008~3.1-3.8 V6 g;5.3 V8 g | Firebird~coupe,convertible~1982-2002~3.4/3.8 V6 g;5.7 V8 g | Bonneville~sedan~1987-2005~3.8 V6 g;4.6 V8 g | Vibe~hatchback~2003-2010~1.8/2.4 g | G6~sedan,coupe,convertible~2005-2010~2.4 g;3.5/3.6/3.9 V6 g | Sunfire~sedan,coupe~1995-2005~2.2-2.4 g | Montana~mpv~1998-2009~3.4/3.5/3.9 V6 g",
    "Saturn": "S-Series~sedan,coupe,estate~1990-2002~1.9 g | Ion~sedan,coupe~2003-2007~2.0/2.2/2.4 g | Vue~suv~2002-2010~2.2/2.4 g;3.0/3.5/3.6 V6 g;2.4 hybrid h | Outlook~suv~2007-2010~3.6 V6 g | Aura~sedan~2007-2010~2.4 g;3.5/3.6 V6 g",
    "Oldsmobile": "Alero~sedan,coupe~1999-2004~2.2/2.4 g;3.4 V6 g | Cutlass~sedan,coupe~1988-1999~2.2 g;3.1/3.4 V6 g | Intrigue~sedan~1998-2002~3.5/3.8 V6 g | Silhouette~mpv~1990-2004~3.1-3.8 V6 g",
    "Mercury": "Sable~sedan,estate~1986-2009~3.0/3.5 V6 g | Grand Marquis~sedan~1983-2011~4.6 V8 g | Mountaineer~suv~1997-2010~4.0 V6 g;4.6/5.0 V8 g | Villager~mpv~1993-2002~3.0/3.3 V6 g | Milan~sedan~2006-2011~2.3/2.5 g;3.0 V6 g;2.5 hybrid h | Mariner~suv~2005-2011~2.3/2.5 g;3.0 V6 g;2.3/2.5 hybrid h",
    "Plymouth": "Neon~sedan,coupe~1995-2001~2.0 g | Voyager~mpv~1984-2000~2.4/2.5 g;3.0-3.8 V6 g | Breeze~sedan~1996-2000~2.0/2.4 g",
    "Scion": "tC~coupe~2005-2016~2.4/2.5 g | xB~hatchback~2004-2015~1.5/2.4 g | xD~hatchback~2008-2014~1.8 g | FR-S~coupe~2013-2016~2.0 boxer g",
    "Tata": "Indica~hatchback~1998-2018~1.2/1.4 g;1.3/1.4 diesel d | Safari~suv~1998-2019~2.0-3.0 diesel d",
    "Wartburg": "1.3~sedan,estate~1988-1991~1.3 g",
}
CATALOG_YEARS = {
    ("Audi", "A4 allroad"): 2024, ("Audi", "A6 allroad"): 2025, ("Fiat", "500X"): 2024, ("Kia", "Sorento"): None,
}
# Years a name wasn't sold between two generations (so the car list doesn't offer them).
NOT_SOLD = {
    ("Fiat", "Tipo"): [1996, 2014], ("Suzuki", "Vitara"): [1999, 2012], ("Ford", "Maverick"): [2008, 2021], ("Volkswagen", "Golf Variant"): [1990, 1992],
    ("Fiat", "Bravo"): [2002, 2006], ("Fiat", "Ulysse"): [2011, 2021], ("Fiat", "Scudo"): [2017, 2021], ("Opel", "Frontera"): [2005, 2023],
    ("Opel", "Tigra"): [2002, 2003], ("Seat", "Toledo"): [2010, 2011], ("Volvo", "V40"): [2005, 2011], ("Mitsubishi", "Space Star"): [2006, 2012],
    ("Mitsubishi", "Colt"): [2014, 2022], ("Suzuki", "Baleno"): [2003, 2015], ("Suzuki", "Ignis"): [2009, 2015], ("Nissan", "Primastar"): [2015, 2020],
    ("Smart", "Forfour"): [2007, 2013], ("Chevrolet", "Colorado"): [2013, 2014], ("GMC", "Canyon"): [2013, 2014], ("Lancia", "Delta"): [2000, 2007],
    ("Jeep", "Cherokee"): [2013, 2013], ("Dodge", "Durango"): [2010, 2010],
}
# Generation names that said more than the code: they show in both languages, next to the years.
GENERATIONS = {
    "toyota_yaris_xp130": "XP130", "toyota_prius_xw50": "XW50 (4th gen)", "honda_accord_8": "8th gen", "mb_sprinter_906": "W906", "fiat_panda": "169 / 312 / 319",
    "ford_fiesta_7": "Mk7", "ford_f150_13": "13th gen", "opel_astra_j": "J", "opel_insignia_a": "A", "vw_passat_b7": "B7", "peugeot_206": "206 / 206+",
}
MAKE_SHORT = {"Mercedes-Benz": "mb", "Volkswagen": "vw", "Opel / Vauxhall": "opel", "Alfa Romeo": "alfa", "Citroën": "citroen"}
FUEL = {"g": "gas", "d": "diesel", "h": "hybrid", "e": "ev"}
EU_MAKES = {"Opel / Vauxhall", "Renault", "Peugeot", "Citroën", "Fiat", "Seat", "Skoda", "Dacia", "Daewoo", "Lada", "Oltcit", "Rover", "Alfa Romeo"}
US_ONLY = {"Chevrolet", "GMC"}


def slug(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")


def parse(line, too_new=False):
    parts = [x.strip() for x in line.split("|")]
    make, cars, bodies, engines = parts[:4]
    probs = parts[4] if len(parts) > 4 else ""
    strengths = parts[5] if len(parts) > 5 else ""
    names = []
    for c in cars.split(", "):
        model, gen, yrs = c.split("~")
        mk = make
        if ":" in model:
            mk, model = model.split(":", 1)
        yrs, _, only = yrs.partition("^")
        a, b = (int(x) for x in yrs.split("-"))
        # "1991-1997" as a generation code only repeats the years: leave it out.
        gen = "" if re.fullmatch(r"\d{4}-\d{4}", gen.strip()) else gen.strip()
        names.append({"make": mk, "model": model, "generation": gen, "years": [a, b], **({"engines": [f"e{x}" for x in only]} if only else {})})
    eng = []
    for i, e in enumerate(engines.split(";"), 1):
        n, f = e.strip().rsplit("~", 1)
        eng.append({"id": f"e{i}", "name": n, "fuel": FUEL[f]})
    problems = []
    for item in re.split(r",(?=[a-z])", probs.replace(" ", "")) if probs else []:
        item, _, span = item.partition(":")
        code, _, only = item.partition("@")
        pid = P[code]
        p = copy.deepcopy(NEW[pid]) if pid in NEW else copy.deepcopy(templates[pid])
        p.pop("cars", None)  # says which cars of the other page it's for
        p = {"id": pid, **{k: v for k, v in p.items() if k not in ("id", "years", "engines")}}
        p["engines"] = [f"e{x}" for x in only.split(",") if x] if only else ["all"]
        if span:
            a, b = (int(x) for x in span.split("-"))
            p["years"] = [a, b]
        if p.get("repair_cost_id") is None:
            p.pop("repair_cost_id", None)
        problems.append(p)
    first = names[0]
    m = {
        "id": f"{MAKE_SHORT.get(make, slug(make))}_{slug(first['model'])}_{slug(first['generation']) or first['years'][0]}_c",
        "make": make, "model": first["model"], "generation": first["generation"], "years": first["years"],
        "markets": ["us"] if make in US_ONLY else ["eu"] if make in EU_MAKES else ["eu", "us"],
        "body": bodies.split(","), "engines": eng,
        "strengths": [S[x.strip()] for x in strengths.split(",") if x.strip()],
        "problems": problems,
        "buying_tips": [TIP] if problems and max(n["years"][1] for n in names) <= 2010 else [],
    }
    if len(names) > 1:
        both = make == "Opel / Vauxhall"
        full = []
        for n in names:
            full += [{**n, "make": x} for x in ("Opel", "Vauxhall")] if both and n["make"] == make else [n]
        m["names"] = full
    if too_new:
        m["too_new"] = True
        m["buying_tips"] = ["Ask for the service history and the warranty papers: it may still be under the factory warranty",
                            "Ask a dealer to check the VIN for open recalls: the repair is free"]
    elif not problems:
        m["not_listed"] = True
    m["review"] = REVIEW
    return m


NEW.update({**NEW_MORE, **NEW_REST})
P.update({**P_MORE, **P_REST})
CATALOG_YEARS.update({**YEARS_MORE, **YEARS_REST})
NOT_SOLD.update({**NOT_SOLD_MORE, **NOT_SOLD_REST})
for page, cars in ALSO_REST.items():
    ALSO.setdefault(page, []).extend(cars)
for old, new in CHANGED.items():
    if LINES.count(old) != 1:
        raise SystemExit(f"CHANGED matches {LINES.count(old)} lines: {old}")
    LINES = LINES.replace(old, new)
LINES += LINES_MORE
TOO_NEW += TOO_NEW_MORE
LINES += LINES_REST
TOO_NEW += TOO_NEW_REST
split = len(LINES.split("\n"))
all_lines = LINES.split("\n") + TOO_NEW.split("\n")
for start, extra in NAMES_REST.items():
    at = [i for i, x in enumerate(all_lines) if x.startswith(start)]
    if len(at) != 1:
        raise SystemExit(f"NAMES_REST matches {len(at)} lines: {start}")
    cols = all_lines[at[0]].split(" | ")
    all_lines[at[0]] = " | ".join([cols[0], f"{cols[1]}, {extra}", *cols[2:]])
LINES = "\n".join(all_lines[:split])
TOO_NEW = "\n".join(all_lines[split:])

models = [parse(x) for x in LINES.strip().splitlines() if x.strip() and not x.startswith("#")]
models += [parse(x, True) for x in TOO_NEW.strip().splitlines() if x.strip()]
note = ("Older generations back to 1992 (owner request 2026-12-21), written by scripts/catalog/generations_classic.py. AI-drafted from general"
        " automotive knowledge (commonly reported issues). NOT a diagnosis and not exhaustive. A mechanic must review before launch.")


def add_faults(m):
    """FAULTS_REST and the Takata air bag recall on a page, whichever script wrote it. Running it twice changes nothing."""
    own = {"takata_air_bag", "takata_air_bag_2", "takata_stop_drive", *(P[code] for code, _, _ in FAULTS_REST.get(m["id"], []))}
    m["problems"] = [p for p in m["problems"] if p["id"] not in own]
    found = [(P[code], yrs, only) for code, yrs, only in FAULTS_REST.get(m["id"], [])]
    if m["id"] in TAKATA_STOP:
        found.append(("takata_stop_drive", TAKATA_STOP[m["id"]], None))
    elif m["id"] not in TAKATA_SKIP:
        cars = m.get("names") or [m]
        spans = {}
        for n in cars:
            make = "Opel / Vauxhall" if n["make"] in ("Opel", "Vauxhall") else n["make"]
            for a, b in TAKATA.get(make, {}).get(n["model"], []):
                lo, hi = max(a, n["years"][0]), min(b, n["years"][1])
                # One shared year is the changeover to the next generation, not a recall of this one.
                if hi > lo or (hi == lo and a == b):
                    spans.setdefault(n["model"], []).append((lo, hi))
        everyone = {n["model"] for n in cars}
        years = sorted({x for v in spans.values() for x in v})
        if years:
            found.append(("takata_air_bag", [min(a for a, _ in years), max(b for _, b in years)], None if set(spans) == everyone else sorted(spans)))
    for pid, yrs, only in found:
        p = {k: v for k, v in copy.deepcopy(NEW[pid]).items() if v is not None}
        p = {"id": pid, **p, "engines": ["all"]}
        if yrs and (yrs[0] > m["years"][0] or yrs[1] < m["years"][1] or m.get("names")):
            p["years"] = list(yrs)
        if only:
            p["cars"] = only
        m["problems"].append(p)
        takata_pages.append((m["id"], pid, yrs, only))
    if found and m["problems"]:
        m.pop("not_listed", None)
    if m.get("not_listed"):
        m["strengths"] = []


takata_pages = []
for m in models:
    add_faults(m)
json.dump({"_meta": {"version": 1, "note": note}, "models": models}, open(OUT, "w"), ensure_ascii=False, indent=1)
open(OUT, "a").write("\n")

extra_done = set()
other_pages = {}
all_ids = {m["id"] for m in models}
for f in sorted(glob.glob("data/models/*.json")):
    if f == OUT:
        continue
    d = json.load(open(f))
    hit = False
    for m in d["models"]:
        all_ids.add(m["id"])
        other_pages[m["id"]] = m
        if m["id"] in EXTRA_NAMES:
            m["names"] = [{"make": a, "model": b, "generation": g, "years": [y0, y1], **({"engines": e} if e else {})}
                          for a, b, g, y0, y1, e in EXTRA_NAMES[m["id"]]]
            m["model"], m["generation"] = m["names"][0]["model"], m["names"][0]["generation"]
            hit = True
            extra_done.add(m["id"])
        for a, b, g, y0, y1, e in ALSO.get(m["id"], []):
            extra_done.add(m["id"])
            own = m.get("names") or [{"make": x, "model": m["model"], "generation": m["generation"], "years": m["years"]} for x in m["make"].split(" / ")]
            m["names"] = [n for n in own if (n["make"], n["model"]) != (a, b)]
            m["names"].append({"make": a, "model": b, "generation": g, "years": [y0, y1], **({"engines": e} if e else {})})
            hit = True
        if m["id"] in GENERATIONS:
            m["generation"] = GENERATIONS[m["id"]]
            hit = True
        before = json.dumps(m["problems"], ensure_ascii=False)
        add_faults(m)
        hit = hit or json.dumps(m["problems"], ensure_ascii=False) != before
    if hit:
        open(f, "w").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")


if extra_done != {*EXTRA_NAMES, *ALSO}:
    raise SystemExit(f"no page for { {*EXTRA_NAMES, *ALSO} - extra_done}")
if lost := {*FAULTS_REST, *TAKATA_STOP, *TAKATA_SKIP} - all_ids:
    raise SystemExit(f"no page for {lost}")


def catalog_entries(spec):
    out = []
    for item in spec.split(" | "):
        name, bodies, yrs, engines = item.split("~")
        a, b = (int(x) for x in yrs.split("-"))
        out.append({"name": name, "body": bodies.split(","), "years": [a, b],
                    "engines": [[e.rsplit(" ", 1)[0], FUEL[e.rsplit(" ", 1)[1]]] for e in engines.split(";")]})
    return out


cat = json.load(open("data/catalog.json"))
# SsangYong has been called KGM since 2023: two makes, each with the cars sold under that name.
for m in cat["makes"]:
    if m["make"] == "KGM / SsangYong":
        m["make"] = "SsangYong"
by_make = {m["make"]: m for m in cat["makes"]}
for make, spec in {**CATALOG_90S, **NEW_MAKES}.items():
    if make not in by_make:
        by_make[make] = {"make": make, "models": []}
        cat["makes"].append(by_make[make])
    have = {m["name"] for m in by_make[make]["models"]}
    by_make[make]["models"] += [e for e in catalog_entries(spec) if e["name"] not in have]
# Every car on a page is in the car list too (the picker and VIN matching look names up there).
def key(x):
    return re.sub(r"[^a-z0-9+]", "", "".join(c for c in unicodedata.normalize("NFD", x) if unicodedata.category(c) != "Mn").lower())


for m in models:
    makes = m["make"].split(" / ")
    for n in m.get("names") or [{**m, "make": x} for x in makes]:
        mk = by_make.get(n["make"])
        if mk is None:
            mk = by_make[n["make"]] = {"make": n["make"], "models": []}
            cat["makes"].append(mk)
        if any(key(x["name"]) == key(n["model"]) for x in mk["models"]):
            continue
        eng = [e for e in m["engines"] if not isinstance((n.get("engines") or [None])[0], str) or e["id"] in n["engines"]]
        mk["models"].append({"name": n["model"], "body": m["body"], "years": list(n["years"]), "engines": [[e["name"], e["fuel"]] for e in eng]})
for page, cars in ALSO_REST.items():
    for make, name, _, a, b, only in cars:
        if any(key(x["name"]) == key(name) for x in by_make[make]["models"]):
            continue
        m = other_pages[page]
        by_make[make]["models"].append({"name": name, "body": m["body"], "years": [min(c[3] for c in cars if c[1] == name), max(c[4] for c in cars if c[1] == name)],
                                        "engines": [[e["name"], e["fuel"]] for e in m["engines"] if not only or e["id"] in only]})
for make, name in DOUBLE:
    by_make[make]["models"] = [x for x in by_make[make]["models"] if x["name"] != name]
cat["makes"].sort(key=lambda m: slug(m["make"]))
for (make, name), to in CATALOG_YEARS.items():
    for m in by_make[make]["models"]:
        if m["name"] == name and to:
            m["years"] = to if isinstance(to, list) else [m["years"][0], to]
for (make, name), engines in ENGINES_REST.items():
    next(m for m in by_make[make]["models"] if m["name"] == name)["engines"] = engines
for (make, name), gap in NOT_SOLD.items():
    for m in by_make.get(make, {"models": []})["models"]:
        if m["name"] == name and gap:
            m["not_sold"] = gap
lines = ["{", ' "_meta": ' + json.dumps(cat["_meta"], ensure_ascii=False) + ",", ' "makes": [']
for i, mk in enumerate(cat["makes"]):
    lines.append('  {"make": ' + json.dumps(mk["make"], ensure_ascii=False) + ', "models": [')
    for j, m in enumerate(mk["models"]):
        lines.append("   " + json.dumps(m, ensure_ascii=False) + ("," if j < len(mk["models"]) - 1 else ""))
    lines.append("  ]}" + ("," if i < len(cat["makes"]) - 1 else ""))
lines += [" ]", "}"]
open("data/catalog.json", "w").write("\n".join(lines) + "\n")

# Append to the mechanic's list.
doc = open("docs/mechanic-review-newer-cars.md").read().split("\n## Older generations")[0].rstrip()
out = ["", "", "## Older generations (back to 1992)", "",
       "`data/models/classic.json`, written by `scripts/catalog/generations_classic.py`. Please check years, engines and problems.", ""]
for m in models:
    cars = m.get("names") or [m]
    out.append("- **" + "; ".join(f"{n['make']} {n['model']} · {n['generation']} ({n['years'][0]}–{n['years'][1]})" for n in cars) + "**"
               + (" (too new)" if m.get("too_new") else " (problems not drafted)" if m.get("not_listed") else ""))
    out += [f"  - {p['title']}" for p in m["problems"]]
open("docs/mechanic-review-newer-cars.md", "w").write(doc + "\n".join(out) + "\n")
print(f"{len(models)} classic pages, {sum(len(m.get('names') or [1]) for m in models)} cars, "
      f"{sum(1 for m in models if m.get('not_listed'))} without drafted problems")
