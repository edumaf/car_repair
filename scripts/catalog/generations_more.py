"""The generations that were still missing after generations_classic.py's first list (owner request 2026-12-21: every
model from '92 on). Same one-line format; generations_classic.py imports it. Recalls named here were checked against
NHTSA (campaign number next to the text). AI-drafted, needs the mechanic review."""

DEALER = "Ask a dealer to check the VIN for open recalls: the repair is free"
PROOF = "Ask for proof that the recall was done"


def fault(title, frequency, severity, symptoms, check, group, cost=None):
    return {"title": title, "frequency": frequency, "severity": severity, "symptoms": symptoms, "what_to_check": check,
            "complaint_group": group, "repair_cost_id": cost}


NEW_MORE = {
    # 23V751000
    "honda_rod_bearing": fault("Engine recall: connecting rod bearings can fail (3.5 V6)", "occasional", "critical",
                               ["Knocking from the engine", "Sudden loss of power"], [PROOF, DEALER], "engine"),
    # 25V767000
    "toyota_v35a_debris": fault("Engine recall: metal debris left inside (3.4 twin-turbo V6)", "occasional", "critical",
                                ["Knocking from the engine", "The engine stalls"], [PROOF, DEALER], "engine"),
    # 21V259000, 25V099000, 21V301000
    "nu_piston_rings": fault("Engine recall: piston rings can damage the engine (2.0 petrol)", "occasional", "critical",
                             ["High oil use", "Knocking from the engine"], [PROOF, "Check the oil level before the test drive"], "engine"),
    # 16V858000, 18V338000, 20V437000, 23V236000
    "sliding_door_recall": fault("Power sliding door recall", "occasional", "major",
                                 ["A door doesn't latch, or doesn't stop when something is in the way"],
                                 ["Open and close both sliding doors with the button", PROOF], "structure", "door_lock_actuator"),
    # 15V340000 (2011-2012); NHTSA complaints about the 2010-2012 Fusion's steering: about 4,000
    "ford_fusion_eps": fault("Power steering assist can cut out (part of the 2011-2012 cars were recalled)", "common", "major",
                             ["Steering suddenly heavy", "Power steering warning on the dashboard"],
                             ["Turn the wheel fully both ways at a standstill: it should stay light", DEALER], "steering", "power_steering"),
    # NHTSA complaints that name the throttle body: 947 for 2010, 279 for 2011
    "ford_fusion_throttle": fault("Throttle body failure: the engine drops to low power (2010-2011)", "common", "major",
                                  ["Sudden loss of power", "Check-engine light"],
                                  ["Ask whether the throttle body was replaced", "Start it cold and watch for a check-engine light"], "engine", "throttle_body"),
    # 19V904000
    "ford_fusion_abs": fault("ABS recall: the brake pedal can sink further than normal", "common", "critical",
                             ["Soft or low brake pedal"], ["Press the brake firmly for 10 seconds: the pedal must not sink", PROOF, DEALER], "brakes", "abs_module"),
    # 18V601000, 19V807000
    "nissan_abs_leak": fault("ABS unit recall: leaking brake fluid can cause a fire", "occasional", "critical",
                             ["ABS warning light stays on"], [PROOF, DEALER], "brakes", "abs_module"),
    # 18V755000, 21V907000
    "bmw_egr_recall": fault("EGR cooler recall (diesel): leaking coolant can cause a fire", "occasional", "critical",
                            ["Coolant level drops", "Smoke or a smell of coolant"], [PROOF, "Check the coolant level"], "engine", "egr_valve"),
    # 23V380000, 25V345000
    "ford_25h_fire": fault("Engine recall (2.5 hybrid): leaking oil can catch fire if the engine fails", "occasional", "critical",
                           ["Knocking from the engine", "Smoke from under the hood"], [PROOF, DEALER], "engine"),
    "toyota_oil_line": fault("Oil line can burst (3.5 V6, to about 2010)", "occasional", "critical",
                             ["Oil pressure light", "Sudden oil loss"],
                             ["Ask whether the rubber oil line was replaced with the metal one", "Look for fresh oil at the front of the engine"], "engine"),
    "toyota_air_pump": fault("Secondary air pump failure (V8)", "occasional", "major",
                             ["Check-engine light", "The truck limits its own power"],
                             ["Start it cold and watch for a check-engine light", "Ask whether the air pump was replaced"], "engine"),
    "toyota_cam_tower": fault("Oil leaks from the cam towers (5.7 V8)", "occasional", "major",
                              ["Smell of burning oil", "Oil on the back of the engine"],
                              ["Look for oil on the engine and near the exhaust after a warm drive"], "engine", "oil_leak_major"),
    # 20V682000 (and 20V012000)
    "toyota_fuel_pump": fault("Fuel pump recall: the engine can stall", "occasional", "critical",
                              ["Rough running", "The engine stalls or won't restart"], [PROOF, DEALER], "fuel"),
    "gm_shift_to_park": fault("\"Shift to Park\" message although it is in Park", "common", "minor",
                              ["The car won't switch off or lock"],
                              ["Park, switch off and lock the car a few times", "Ask whether the shifter was repaired"], "transmission"),
    # 19V392000, 20V387000
    "jlr_door_latch": fault("Door latch recall: a door can look closed but not be latched", "occasional", "critical",
                            ["Door-open warning while driving"], [PROOF, "Close each door gently and check that it's latched"], "structure", "door_lock_actuator"),
    "mb_abc": fault("Active Body Control (ABC) suspension leaks, if fitted", "common", "major",
                    ["The car sinks when parked", "A suspension warning"],
                    ["Check that it stands level after a night parked", "Look for hydraulic fluid under the car"], "suspension", "shocks_struts_pair"),
    "transfer_case_4x4": fault("Transfer case wear (4x4)", "common", "major",
                               ["Jerks when pulling away or in slow turns"],
                               ["Accelerate gently from low speed and feel for jerks", "Ask whether the transfer case was replaced"], "transmission"),
    # 22V457000
    "nissan_park_pawl": fault("Parking gear recall: it can roll away in Park", "occasional", "critical",
                              ["The truck moves after you select Park"], [PROOF, "Always use the parking brake until it's repaired"], "transmission"),
    "triton_plugs": fault("Spark plugs can blow out or break off (4.6/5.4 V8)", "occasional", "major",
                          ["Loud popping from the engine", "Misfire"],
                          ["Ask when the spark plugs were changed, and by whom", "Listen for popping when accelerating"], "engine", "spark_plugs_coils"),
    "ford_plastic_intake": fault("Plastic intake manifold can crack (4.6 V8): coolant leak", "occasional", "major",
                                 ["Coolant level drops", "Overheating"],
                                 ["Look for coolant on top of the engine", "Ask whether the intake manifold was replaced"], "engine"),
    "cp4_pump": fault("High-pressure fuel pump failure (diesel): metal in the whole fuel system", "occasional", "critical",
                      ["Hard to start", "Sudden loss of power"],
                      ["Ask whether the fuel pump was replaced", "Ask for the fuel filter history"], "fuel", "high_pressure_fuel_pump"),
    "powerstroke64": fault("Radiator, fuel system and particulate filter failures (6.4 Power Stroke)", "common", "critical",
                           ["Coolant leaks", "Oil level rising", "White smoke"],
                           ["Ask which engine repairs were done, with invoices", "Check the oil level: too high can mean fuel in the oil"], "engine", "engine_replacement"),
    "mazda_25t_head": fault("Coolant leak from a cracked cylinder head (2.5 turbo)", "occasional", "critical",
                            ["Coolant level drops", "Smell of coolant after driving"],
                            ["Check the coolant level", "Look for dried coolant at the back of the engine"], "engine", "head_gasket"),
    "smart_gearbox": fault("Automated gearbox: slow, jerky shifts and clutch actuator faults", "common", "major",
                           ["Long pauses between gears", "It won't go into gear"],
                           ["Drive in town and on a hill", "Ask whether the clutch or its actuator was replaced"], "transmission", "clutch"),
    "toyota_30v6_gasket": fault("Head gasket failure (3.0 V6)", "common", "critical",
                                ["Coolant level drops", "Overheating"],
                                ["Look under the oil cap for milky residue", "Ask whether the head gaskets were replaced"], "engine", "head_gasket"),
    "gm_optispark": fault("Ignition distributor failure (5.7 LT1 V8)", "common", "major",
                          ["Misfire, worse in wet weather", "The engine stalls"],
                          ["Ask whether the distributor and the water pump above it were replaced"], "engine", "spark_plugs_coils"),
    "aircooled_leaks": fault("Oil leaks (air-cooled flat-six)", "common", "major",
                             ["Oil spots under the parked car", "Smell of burning oil"],
                             ["Look under the engine after a warm drive", "Ask for the engine repair history"], "engine", "oil_leak_major"),
    "jaguar_v8_tensioner": fault("Timing chain tensioner failure (early V8, to about 2001)", "common", "critical",
                                 ["Rattle at a cold start"],
                                 ["Listen at a cold start", "Ask whether the tensioners were replaced with the metal type"], "engine", "timing_chain"),
    "nissan_zd30": fault("Piston failure (3.0 Di diesel, to about 2003)", "occasional", "critical",
                         ["Loss of power", "Heavy smoke"],
                         ["Ask whether the engine was replaced or repaired", "Check for smoke under load"], "engine", "engine_replacement"),
    "nissan_vq_oil": fault("High oil use (3.5 V6, some 2005-2007 cars)", "occasional", "major",
                           ["Oil level drops between services"], ["Check the oil level before the test drive", "Ask how much oil it uses"], "engine", "oil_consumption_repair"),
    "nissan_vq_gallery": fault("Oil gallery gasket failure: low oil pressure (3.5/3.7 V6)", "occasional", "critical",
                               ["Low oil pressure at idle when warm", "Rattle at a cold start"],
                               ["Watch the oil pressure gauge at warm idle", "Ask whether the gallery gaskets were replaced"], "engine", "timing_chain"),
    # 10V385000, 12V193000
    "windstar_axle": fault("Rear axle recall: it can crack from rust", "occasional", "critical",
                           ["Clunk from the rear", "The car sits crooked"], [PROOF, "Have the rear axle checked on a lift"], "structure"),
    # 22V412000, 23V687000
    "ford_contactor": fault("High-voltage contactor recall: can lose drive power", "occasional", "critical",
                            ["Power warning while driving", "The car won't start"], [PROOF, DEALER], "hybrid_ev"),
    # 24V635000
    "ford_27_valve": fault("Engine valve recall (2.7/3.0 EcoBoost)", "occasional", "critical",
                           ["Sudden loss of power", "The engine won't restart"], [PROOF, DEALER], "engine", "engine_replacement"),
    # 22V859000 (repeated by later campaigns)
    "ford_15_injector": fault("Fuel injector recall (1.5 EcoBoost): fire risk", "occasional", "critical",
                              ["Smell of fuel"], [PROOF, DEALER], "fuel", "fuel_injectors"),
    # 23V534000
    "kia_clutch_actuator": fault("Clutch actuator recall (hybrid): fire risk", "occasional", "critical",
                                 ["Gearbox warning", "The car won't pull away"], [PROOF, DEALER], "transmission"),
    "macan_timing_cover": fault("Oil leak at the timing cover (V6)", "common", "major",
                                ["Oil at the front of the engine", "Smell of burning oil"],
                                ["Look for oil at the front and under the engine", "Ask whether the cover was resealed: the repair is expensive"], "engine", "oil_leak_major"),
}

P_MORE = {
    "fusioneps": "ford_fusion_eps", "fusionthrottle": "ford_fusion_throttle", "fusionabs": "ford_fusion_abs",
    "crank35": "honda_rod_bearing", "debris": "toyota_v35a_debris", "rings": "nu_piston_rings", "doorrecall": "sliding_door_recall",
    "absnissan": "nissan_abs_leak", "egrbmw": "bmw_egr_recall", "ford25h": "ford_25h_fire", "toyoil": "toyota_oil_line",
    "airpump": "toyota_air_pump", "camtower": "toyota_cam_tower", "fuelpump": "toyota_fuel_pump", "shiftpark": "gm_shift_to_park",
    "latch": "jlr_door_latch", "abc": "mb_abc", "tcase": "transfer_case_4x4", "rollaway": "nissan_park_pawl", "plugs": "triton_plugs",
    "intakecrack": "ford_plastic_intake", "cp4": "cp4_pump", "ps64": "powerstroke64", "cxhead": "mazda_25t_head", "smartbox": "smart_gearbox",
    "vzhg": "toyota_30v6_gasket", "opti": "gm_optispark", "flatleak": "aircooled_leaks", "jagchain": "jaguar_v8_tensioner", "zd": "nissan_zd30",
    "vqoil": "nissan_vq_oil", "gallery": "nissan_vq_gallery", "axlewind": "windstar_axle", "contactor": "ford_contactor",
    "ebvalve": "ford_27_valve", "injfire": "ford_15_injector", "hca": "kia_clutch_actuator", "timingcover": "macan_timing_cover",
    # texts other pages already have
    "oilhouse": "oil_filter_housing", "epump": "electric_water_pump", "mhev": "mhev48", "phaser": "eb_cam_phaser", "shiftten": "10r80_shift",
    "manifold": "f150_exhaust_manifold", "alu": "alu_corrosion", "az": "2az_oil", "coupler": "elantra_steering", "vtc": "vtc_rattle",
    "infot": "infotainment_golf8", "bthree": "b38_mounts", "pumpleak": "yaris_water_pump", "tsicold": "15tsi_troc", "asg": "asg_gearbox_up",
    "epsf": "clio3_ps", "ecchain": "ecotec24_oil_chain", "twelvev": "m3_12v", "keycard": "megane2_keycard", "vct": "vc_turbo_recall",
    "sensus": "xc90_sensus", "electrics": "tipo_electrics", "nuslap": "nu18_piston", "mtwo": "m274_cam", "coolhouse": "coolant_housing_leak",
    "fiatfront": "500_suspension", "cplate": "7gtronic_plate",
}

LINES_MORE = """
# ---- BMW, Mini, Mercedes, Audi, VW, Porsche ----
BMW | 7 Series~E32~1986-1994 | sedan | 730i/735i six-cylinder (188-211 hp)~g; 730i-750i V8-V12 (218-300 hp)~g | cool,rust,arms | comf
BMW | 7 Series~G11 / G12~2015-2022 | sedan | 730i/740i (258-340 hp)~g; 750i/M760i V8-V12 (450-609 hp)~g; 730d-750d (231-400 hp)~d; 740e/745e plug-in hybrid (326-394 hp)~h | n63@2,egrbmw@3,airtesla | comf
BMW | 6 Series~G32 (GT)~2017-2023 | hatchback | 630i/640i (258-340 hp)~g; 620d-640d (190-340 hp)~d | egrbmw@2,airbmw | comf,roomy
BMW | 4 Series~G22 / G23 / G26~2020-2026 | coupe,convertible,hatchback | 420i/430i (184-258 hp)~g; M440i/M4 (374-530 hp)~g; 420d/430d/M440d (190-340 hp)~d | mhev@2,3 | drive
BMW | 2 Series Gran Coupe~F44~2020-2024, X2~F39~2018-2023 | sedan,suv | 1.5 three-cylinder (136-140 hp)~g; 2.0 petrol (178-306 hp)~g; 1.5/2.0 diesel (116-231 hp)~d | bthree@1,egrbmw@3 | drive,prac
BMW | X4~G02~2018-2025 | suv | 20i/30i (184-252 hp)~g; M40i/X4 M (354-510 hp)~g; 20d (190 hp)~d; 30d/M40d (265-340 hp)~d | egrbmw@3,4 | drive
BMW | X6~F16~2014-2019 | suv | 35i (306 hp)~g; 50i/X6 M V8 (449-575 hp)~g; 30d/40d/M50d (258-381 hp)~d | n63@2,egrbmw@3,xdrive,oilhouse@1 | drive,comf
BMW | X6~G06~2019-2026, X7~G07~2019-2026 | suv | 40i (333-381 hp)~g; 50i/M50i/M60i V8 (462-530 hp)~g; 30d/40d/M50d (258-400 hp)~d | mhev,airtesla,adblue@3 | comf
BMW | Z4~G29~2018-2026, Toyota:Supra~A90~2019-2026 | convertible,coupe | 2.0 turbo (197-258 hp)~g; 3.0 turbo six (340-387 hp)~g | |
BMW | 8 Series~E31~1989-1999 | coupe | 840 V8 (286 hp)~g; 850 V12 (299-380 hp)~g | cool,arms | comf
BMW | 8 Series~G14 / G15 / G16~2018-2025 | coupe,convertible,sedan | 840i (333-340 hp)~g; M850i/M8 V8 (530-625 hp)~g; 840d (320-340 hp)~d | mhev@1,3 | drive,comf
BMW | i3~I01~2013-2022 | hatchback | Electric (170-184 hp)~e; Electric with range extender (170 hp)~h | twelvev,charger | eco,drive
Mini | Cooper (Hatch)~F56 / F55~2014-2024^12345, Cooper Convertible~F57~2016-2025^1234, Clubman~F54~2015-2024^1234 | hatchback,convertible,estate | One/Cooper 1.2/1.5 (75-136 hp)~g; Cooper S/JCW 2.0 (178-306 hp)~g; One D/Cooper D 1.5/2.0 (95-150 hp)~d; Cooper SD 2.0 (170-190 hp)~d; Cooper SE electric (184 hp)~e | bthree@1,oilhouse@1,2,egrbmw@3,4 | drive
Mini | Countryman~F60~2017-2024 | suv | One/Cooper 1.5 (102-136 hp)~g; Cooper S/JCW 2.0 (178-306 hp)~g; One D/Cooper D/SD (116-190 hp)~d; Cooper SE plug-in hybrid (220-224 hp)~h | bthree@1,oilhouse@1,2,egrbmw@3 | drive,prac
Mercedes-Benz | CLS~C257~2018-2023 | sedan | CLS 350/450 (299-367 hp)~g; CLS 53 AMG (435-457 hp)~g; CLS 220 d-400 d (194-340 hp)~d | mhev@1,2,adblue@3,airtesla | comf
Mercedes-Benz | S-Class~W222~2013-2020 | sedan,coupe,convertible | S 400-S 450 V6/six (299-367 hp)~g; S 500-S 65 V8-V12 (449-630 hp)~g; S 350/S 400 diesel (249-340 hp)~d; S 300 h-S 560 e hybrid (204-476 hp)~h | airm,abc,om642@3:2013-2017,adblue@3 | comf,safe
Mercedes-Benz | S-Class~W223~2020-2026 | sedan | S 450/S 500 (367-449 hp)~g; S 580/S 63 V8 (503-612 hp)~g; S 350 d/S 400 d (286-330 hp)~d; S 450 e-S 580 e plug-in hybrid (449-510 hp)~h | mhev@1,2,airtesla | comf,safe
Mercedes-Benz | SL~R129~1989-2001 | convertible | SL 280-SL 320 six-cylinder (190-231 hp)~g; SL 500/SL 600 V8-V12 (306-394 hp)~g | harness:1992-1996,rust | comf
Mercedes-Benz | SL~R231~2012-2020 | convertible | SL 350/SL 400 V6 (306-367 hp)~g; SL 500-SL 65 V8-V12 (435-630 hp)~g | abc,drains | comf
Mercedes-Benz | SLK~R172~2011-2016, SLC~R172~2016-2020 | convertible | 180-300 four-cylinder (156-245 hp)~g; 350/43 V6 (306-390 hp)~g; 55 AMG V8 (422 hp)~g; 250 CDI/d (204 hp)~d | m271@1:2011-2015,om651@4 | drive
Mercedes-Benz | G-Class~W463~1990-2018 | suv | G 300-G 500 (170-422 hp)~g; G 55/63/65 AMG (354-630 hp)~g; G 300 D-G 400 CDI (113-250 hp)~d; G 320 CDI/G 350 V6 (211-245 hp)~d | rust,om642@4 | 4x4,tough
Mercedes-Benz | X-Class~W470~2017-2020, Nissan:Navara~D23~2015-2026^1, Renault:Alaskan~2017-2020~2017-2020^1 | pickup | 2.3 dCi / 220 d-250 d (160-190 hp)~d; 350 d V6 (258 hp)~d | dmf@1,adblue,work | tough,4x4
Mercedes-Benz | AMG GT~C190~2014-2022 | coupe,convertible | 4.0 V8 (462-730 hp)~g | |
Audi | A7~4K~2018-2026 | hatchback | 2.0/3.0 TFSI (245-340 hp)~g; S7/RS7 V6-V8 (450-630 hp)~g; 2.0/3.0 TDI (204-344 hp)~d; 2.0 TFSI e plug-in hybrid (299-367 hp)~h | mhev@1,2,3,stronic,adblue@3 | comf
Audi | A8~D5~2017-2026 | sedan | 3.0 TFSI (340 hp)~g; 4.0 V8/6.0 W12 (460-585 hp)~g; 3.0/4.0 TDI (286-435 hp)~d; 3.0 TFSI e plug-in hybrid (449-462 hp)~h | mhev@1,2,3,airtesla,adblue@3 | comf
Audi | Q8~4M~2018-2026 | suv | 3.0 TFSI (340 hp)~g; SQ8/RS Q8 V8 (507-640 hp)~g; 3.0 TDI (231-286 hp)~d; 3.0 TFSI e plug-in hybrid (381-462 hp)~h | mhev@1,2,3,airtesla,adblue@3 | comf
Audi | TT~8S~2014-2023 | coupe,convertible | 1.8/2.0 TFSI (180-320 hp)~g; 2.5 TFSI TT RS (400 hp)~g; 2.0 TDI (184 hp)~d | coolhouse@1,haldexvw,dsg6 | drive
Audi | e-tron~GE~2018-2025 | suv | Electric 50 (313 hp)~e; Electric 55/S (360-503 hp)~e | boltbat:2019-2022,airtesla | comf
Audi | R8~42~2007-2015 | coupe,convertible | 4.2 V8 (420-430 hp)~g; 5.2 V10 (525-570 hp)~g | | drive
Volkswagen | Crafter~2nd gen~2016-2026 | van | 2.0 TDI (102-177 hp)~d; Electric (136 hp)~e | adblue@1,egrcool@1,work | tough
Volkswagen | ID.3~E11~2020-2026, ID.4~E21~2020-2026, ID.5~E39~2022-2026, Skoda:Enyaq~5A~2020-2026, Audi:Q4 e-tron~FZ~2021-2026, Cupra:Born~K11~2021-2026 | hatchback,suv | Electric (126-340 hp)~e | infot,twelvev | eco,roomy
Volkswagen | LT~2nd gen~1996-2006 | van | 2.3 (143 hp)~g; 2.5 SDI/TDI (75-109 hp)~d; 2.8 TDI (125-158 hp)~d | rustvan,belt@2,work | tough
Cupra | Formentor~KM7~2020-2026 | suv | 1.5 TSI (150 hp)~g; 2.0 TSI/2.5 VZ5 (190-390 hp)~g; 2.0 TDI (150 hp)~d; 1.4/1.5 e-Hybrid plug-in hybrid (204-272 hp)~h | tsicold@1:2020-2021,infot,adblue@3 | drive,prac
Porsche | 911~964 / 993~1989-1998 | coupe,convertible | 3.6/3.8 Carrera (250-300 hp)~g; 3.3/3.6 Turbo (320-450 hp)~g | flatleak | fun
Porsche | 911~991~2011-2019 | coupe,convertible | 3.4/3.8 and 3.0 turbo Carrera (350-450 hp)~g; Turbo / GT (475-700 hp)~g | pumpleak | fun
Porsche | 911~992~2019-2026 | coupe,convertible | 3.0 turbo Carrera (385-480 hp)~g; Turbo / GT (510-650 hp)~g; 3.6 T-Hybrid (541 hp)~h | |
Porsche | Boxster~981~2012-2016, Cayman~981~2012-2016 | convertible,coupe | 2.7/3.4/3.8 flat-six (265-385 hp)~g | pumpleak | fun
Porsche | 718 Boxster~982~2016-2025, 718 Cayman~982~2016-2025 | convertible,coupe | 2.0/2.5 turbo four (300-365 hp)~g; 4.0 flat-six (400-500 hp)~g | |
Porsche | Cayenne~958~2010-2018 | suv | 3.0/3.6 V6 (300-440 hp)~g; 4.8 V8 (400-570 hp)~g; 3.0 V6 / 4.2 V8 diesel (245-385 hp)~d; S E-Hybrid plug-in hybrid (380-416 hp)~h | tcase,airtesla,v6chain@3 | drive
Porsche | Cayenne~9Y0~2018-2026 | suv | 2.9/3.0 V6 (340-440 hp)~g; 4.0 V8 (460-660 hp)~g; E-Hybrid plug-in hybrid (462-739 hp)~h | |
Porsche | Macan~95B~2014-2024 | suv | 2.0 turbo (237-265 hp)~g; 2.9-3.6 V6 (340-440 hp)~g; 3.0 V6 diesel (211-258 hp)~d | timingcover@2,tcase | drive
Porsche | Panamera~970~2009-2016 | hatchback | 3.0/3.6 V6 (300-420 hp)~g; 4.8 V8 (400-570 hp)~g; 3.0 V6 diesel (250-300 hp)~d; S hybrid / E-Hybrid (380-416 hp)~h | airtesla,v6chain@3 | comf,drive
Porsche | Taycan~J1~2019-2026 | sedan,estate | Electric (408-1034 hp)~e | boltbat:2020-2024 | drive
# ---- Opel, Ford Europe, Renault, PSA, Fiat, Alfa, Lancia ----
Opel / Vauxhall | Omega~A~1986-1994 | sedan,estate | 1.8/2.0 (82-122 hp)~g; 2.4-4.0 six-cylinder (125-377 hp)~g; 2.3 D/TD (73-100 hp)~d | rust,belt@1 | comf
Opel | Kadett~E~1984-1993 | hatchback,sedan,estate,convertible | 1.2-2.0 (54-150 hp)~g; 1.5 TD/1.6 D/1.7 D (54-82 hp)~d | rust,belt | simple,cheap
Opel | Sintra~1996-1999~1996-1999 | mpv | 2.2 (141 hp)~g; 3.0 V6 (201 hp)~g; 2.2 DTI (116 hp)~d | rust2,belt@1,2 | roomy
Opel | Campo~TF~1991-2001 | pickup | 2.3/3.2 (94-177 hp)~g; 2.5/3.1 TD (76-109 hp)~d | rustframe,belt | tough
Opel | GT~2007-2009~2007-2009 | convertible | 2.0 turbo (264 hp)~g | drains | fun
Opel | Karl~2015-2019~2015-2019, Vauxhall:Viva~2015-2019~2015-2019 | hatchback | 1.0 (73-75 hp)~g | |
Ford | Probe~2nd gen~1992-1997, Mazda:MX-6~2nd gen~1991-1997 | coupe | 2.0 (115-118 hp)~g; 2.5 V6 (163-167 hp)~g | belt,rust2 | drive
Ford | Cougar~1998-2002~1998-2002 | coupe | 2.0/2.5 V6 (130-170 hp)~g | belt,rust2 | drive
Ford | Transit Courier~1st gen~2014-2023, Tourneo Courier~1st gen~2014-2023 | van,mpv | 1.0 EcoBoost (95-100 hp)~g; 1.5/1.6 TDCi (75-100 hp)~d | eb10belts@1,eb10cool@1,egr@2 | prac
Ford | Mustang Mach-E~2020-2026~2020-2026 | suv | Electric (266-487 hp)~e | contactor:2021-2022,twelvev | drive,roomy
Renault | Espace~1st / 2nd gen~1984-1996 | mpv | 2.0/2.2 (103-120 hp)~g; 2.8 V6 (153 hp)~g; 2.1 TD (88 hp)~d | belt | roomy
Renault | Koleos~2nd gen~2016-2024 | suv | 1.3 TCe/2.5 (160-171 hp)~g; 1.6-2.0 dCi (130-190 hp)~d | cvt,adblue@2:2019-2024 | roomy
Renault | Thalia~2nd gen~2008-2013 | sedan | 1.2/1.4/1.6 (75-105 hp)~g; 1.5 dCi (65-90 hp)~d | belt,dci15@2 | cheap,simple
Renault | Vel Satis~2002-2009~2002-2009, Avantime~2001-2003~2001-2003^1 | hatchback,coupe | 2.0 T/3.5 V6 (163-245 hp)~g; 2.0/2.2 dCi (130-173 hp)~d; 3.0 dCi V6 (180 hp)~d | keycard,belt@1,2,auto | comf
Renault | Latitude~2010-2015~2010-2015 | sedan | 2.0/2.5 V6 (140-177 hp)~g; 1.5/2.0 dCi (110-175 hp)~d; 3.0 dCi V6 (240 hp)~d | dmf@2 | comf
Renault | 21~1986-1995~1986-1995 | sedan,estate,hatchback | 1.4-2.2 (68-175 hp)~g; 1.9/2.1 D/TD (65-88 hp)~d | rust,belt | simple
Renault | 25~1984-1992~1984-1992, Safrane~1992-2000~1992-2000 | hatchback | 2.0-2.5 (103-170 hp)~g; 2.7-3.0 V6 (142-262 hp)~g; 2.1-2.5 D/TD (69-115 hp)~d | belt,rust2 | comf
Renault | 5~2nd gen~1984-1996, Express~1985-2000~1985-2000 | hatchback,van | 1.0-1.7 (45-118 hp)~g; 1.6/1.9 D (54-65 hp)~d | rust,belt | simple,cheap
Renault | Wind~2010-2013~2010-2013 | convertible | 1.2 TCe/1.6 (100-133 hp)~g | belt | drive
Peugeot | 605~1989-1999~1989-1999 | sedan | 2.0/2.0 turbo (107-147 hp)~g; 3.0 V6 (167-200 hp)~g; 2.1/2.5 TD (109-129 hp)~d | belt,rust2 | comf
Peugeot | 309~1985-1993~1985-1993 | hatchback | 1.1-1.9 (55-160 hp)~g; 1.8/1.9 D/TD (60-78 hp)~d | rust,belt | simple
Peugeot | 1007~2005-2009~2005-2009 | hatchback | 1.4/1.6 (73-109 hp)~g; 1.4/1.6 HDi (68-109 hp)~d | etg,slide,belt | prac
Peugeot | 4008~2012-2017~2012-2017, Citroën:C4 Aircross~2012-2017~2012-2017 | suv | 1.6/2.0 (115-150 hp)~g; 1.6/1.8 HDi (114-150 hp)~d | dmf@2,egr@2 | prac
Peugeot | iOn~2010-2020~2010-2020, Citroën:C-Zero~2010-2020~2010-2020, Mitsubishi:i-MiEV~2009-2020~2009-2020 | hatchback | Electric (67 hp)~e | batt,twelvev | eco,simple
Peugeot | 301~2012-2020~2012-2020, Citroën:C-Elysée~2012-2020~2012-2020 | sedan | 1.2 (72-82 hp)~g; 1.6 VTi (115 hp)~g; 1.6 HDi/1.5 BlueHDi (92-102 hp)~d | ptbelt@1,hdiseal@3,adbluepsa@3:2015-2020 | cheap,roomy
Citroën | AX~1986-1998~1986-1998 | hatchback | 1.0-1.4 (45-95 hp)~g; 1.4/1.5 D (50-57 hp)~d | rust,belt | cheap,simple
Citroën | BX~1982-1994~1982-1994 | hatchback,estate | 1.4-1.9 (62-160 hp)~g; 1.7/1.9 D/TD (61-90 hp)~d | rust,belt | comf
Citroën | C15~1984-2005~1984-2005 | van | 1.0-1.4 (45-75 hp)~g; 1.8/1.9 D (60-71 hp)~d | rust,belt | simple,cheap
Citroën | C3 Pluriel~2003-2010~2003-2010 | convertible | 1.4/1.6 (73-109 hp)~g; 1.4 HDi (68 hp)~d | drains,etg@1,belt | drive
Fiat | 500e~2020-2026~2020-2026, Abarth:500e~~2023-2026^2 | hatchback,convertible | Electric (95-118 hp)~e; Electric Abarth (155 hp)~e | infot,twelvev | drive,eco
Fiat | Sedici~2006-2014~2006-2014, Suzuki:SX4~1st gen~2006-2014 | hatchback,suv | 1.5/1.6 (99-120 hp)~g; 2.0 (US, 143-150 hp)~g; 1.6/1.9/2.0 diesel (90-135 hp)~d | clutch,rust2,egr@3 | prac,4x4
Fiat | Coupe~1993-2000~1993-2000 | coupe | 1.8/2.0 (130-155 hp)~g; 2.0 turbo (190-220 hp)~g | belt,rust2 | drive
Fiat | Barchetta~1995-2005~1995-2005 | convertible | 1.8 (130 hp)~g | belt,drains | fun
Fiat | Palio~1996-2012~1996-2012, Siena~1996-2012~1996-2012 | hatchback,estate,sedan | 1.2-1.6 (68-101 hp)~g; 1.7 TD/1.9 D/JTD (63-80 hp)~d | belt,rust2 | cheap,simple
Fiat | 124 Spider~348~2016-2020, Abarth:124 Spider~348~2016-2019 | convertible | 1.4 MultiAir turbo (140-170 hp)~g | multiair,drains | fun
Alfa Romeo | 155~167~1992-1998, Lancia:Dedra~835~1989-1999 | sedan,estate | 1.6-2.0 (75-205 hp)~g; 2.5 V6 (163-166 hp)~g; 1.9/2.0/2.5 TD (90-125 hp)~d | belt,rust2 | drive
Alfa Romeo | 164~1987-1998~1987-1998, Lancia:Thema~834~1984-1994 | sedan,estate | 2.0 (117-205 hp)~g; 2.8-3.2 V6-V8 (150-232 hp)~g; 2.4/2.5 TD (100-125 hp)~d | belt,rust2 | comf
Alfa Romeo | Spider~916~1995-2005, GTV~916~1995-2005 | convertible,coupe | 1.8/2.0 Twin Spark/JTS (144-165 hp)~g; 2.0 V6 turbo/3.0/3.2 V6 (190-240 hp)~g | belt,rust2 | drive
Alfa Romeo | 33~907~1983-1995 | hatchback,estate | 1.2-1.7 boxer (68-137 hp)~g; 1.8 TD (73-84 hp)~d | rust,belt | drive
Alfa Romeo | 75~162~1985-1992 | sedan | 1.6-2.0 (110-155 hp)~g; 2.5/3.0 V6 (156-192 hp)~g; 2.0/2.4 TD (95-112 hp)~d | rust,belt@2,3 | rwd
Alfa Romeo | Giulia~952~2016-2026 | sedan | 2.0 turbo (200-280 hp)~g; 2.9 V6 Quadrifoglio (503-520 hp)~g; 2.1/2.2 diesel (136-210 hp)~d | electrics,adblue@3 | rwd,drive
Alfa Romeo | Stelvio~949~2016-2026 | suv | 2.0 turbo (200-280 hp)~g; 2.9 V6 Quadrifoglio (503-520 hp)~g; 2.1/2.2 diesel (150-210 hp)~d | electrics,adblue@3 | drive
Alfa Romeo | 4C~960~2013-2020 | coupe,convertible | 1.75 turbo (240 hp)~g | |
Lancia | Delta~831 / 836~1979-1999 | hatchback | 1.1-2.0 (54-215 hp)~g; 1.9 TD (80-90 hp)~d | belt,rust2 | drive
Lancia | Y~840~1995-2003 | hatchback | 1.1-1.4 (54-86 hp)~g | belt,rust2 | cheap
Lancia | Lybra~839~1999-2005 | sedan,estate | 1.6-2.0 (103-155 hp)~g; 1.9/2.4 JTD (105-150 hp)~d | belt,arms | comf
Lancia | Thesis~841~2002-2009 | sedan | 2.0 T/2.4 (170-185 hp)~g; 3.0/3.2 V6 (215-230 hp)~g; 2.4 JTD (150-185 hp)~d | belt,arms | comf
Lancia | Kappa~838~1994-2000 | sedan,estate,coupe | 2.0/2.4 (145-220 hp)~g; 3.0 V6 (204 hp)~g; 2.4 TD/JTD (124-136 hp)~d | belt | comf
Lancia | Zeta~1994-2002~1994-2002 | mpv | 2.0/2.0 turbo (121-150 hp)~g; 2.1 TD/2.0 JTD (109 hp)~d | belt,slide | roomy
DS | DS 4~2nd gen~2021-2026 | hatchback | 1.2/1.6 PureTech (130-225 hp)~g; 1.2 Hybrid (136-145 hp, 48 V)~h; 1.5 BlueHDi (130 hp)~d; 1.6 plug-in hybrid (225 hp)~h | ptbelt@1:2021-2023,bluechain@3,adbluepsa@3 | comf
# ---- Rover, Saab, Jaguar, Land Rover, Volvo, Lotus ----
Rover | 200~R8~1989-1995, 400~R8~1990-1995 | hatchback,sedan,estate,coupe | 1.4-2.0 (95-200 hp)~g; 1.8/1.9 D/TD (67-88 hp)~d | khg@1,rust2,belt | comf
Rover | 600~1993-1999~1993-1999 | sedan | 1.8-2.3 (115-200 hp)~g; 2.0 SDi (105 hp)~d | belt,rust2 | comf
Rover | 100~1990-1998~1990-1998 | hatchback | 1.1-1.4 (60-103 hp)~g; 1.4/1.5 D (53-57 hp)~d | khg@1,rust | cheap
Rover | 800~1986-1999~1986-1999 | sedan,coupe | 2.0 (100-200 hp)~g; 2.5/2.7 V6 (169-177 hp)~g; 2.5 TD (118 hp)~d | belt,rust | comf
Rover | Streetwise~2003-2005~2003-2005 | hatchback | 1.4-1.8 (84-117 hp)~g; 2.0 TD (101 hp)~d | khg@1,belt | cheap
Lotus | Elise~1996-2021~1996-2021 | convertible | 1.8 K-series (118-190 hp)~g; 1.6/1.8 Toyota (134-250 hp)~g | khg@1:1996-2006 | fun
Saab | 900~Classic~1978-1993 | hatchback,sedan,convertible | 2.0/2.1 (110-185 hp)~g | rust | comf
Saab | 9000~1984-1998~1984-1998 | hatchback,sedan | 2.0/2.3 (128-225 hp)~g; 3.0 V6 (210 hp)~g | rust2,coils@1,belt@2 | comf,roomy
Jaguar | XJ~XJ40 / X300 / X308~1986-2003 | sedan | 2.9-4.0 six-cylinder (165-326 hp)~g; 3.2/4.0 V8 (237-370 hp)~g; 6.0 V12 (318 hp)~g | rust,jagchain@2 | comf
Jaguar | XJ~X350~2003-2009 | sedan | 3.0 V6 (238 hp)~g; 3.5/4.2 V8 (258-400 hp)~g; 2.7 V6 diesel (204 hp)~d | airtesla,tdv6@3 | comf
Jaguar | XJ~X351~2009-2019 | sedan | 2.0/3.0 (240-340 hp)~g; 5.0 V8 (385-575 hp)~g; 3.0 V6 diesel (275-300 hp)~d | cool@1,2,tdv6@3 | comf
Jaguar | XK~X100~1996-2006 | coupe,convertible | 4.0 V8 (284-370 hp)~g; 4.2 V8 (298-400 hp)~g | jagchain@1:1996-2001,rust2 | comf
Jaguar | XK~X150~2006-2014 | coupe,convertible | 3.5/4.2 V8 (258-416 hp)~g; 5.0 V8 (385-550 hp)~g | cool@2 | comf
Jaguar | F-Type~X152~2013-2024 | coupe,convertible | 2.0 turbo (300 hp)~g; 3.0 V6 (340-380 hp)~g; 5.0 V8 (450-575 hp)~g | cool@2,3 | drive
Jaguar | E-Pace~X540~2017-2024 | suv | 2.0 petrol (200-300 hp)~g; 2.0 diesel (150-240 hp)~d; 1.5 plug-in hybrid (269-309 hp)~h | ingenium@2,auto9 | drive
Jaguar | I-Pace~X590~2018-2024 | suv | Electric (320-400 hp)~e | boltbat | drive
Land Rover | Range Rover~Classic~1970-1996 | suv | 3.5-4.2 V8 (125-200 hp)~g; 2.4/2.5 TD (106-119 hp)~d | rustframe,hgv8@1 | 4x4
Land Rover | Range Rover~L405~2012-2021, Range Rover Sport~L494~2013-2022 | suv | 3.0/5.0 petrol (340-575 hp)~g; 3.0 V6/six diesel (249-350 hp)~d; 4.4 V8 diesel (339 hp)~d; P400e plug-in hybrid (404 hp)~h | latch:2013-2016,tdv6@2,cool@1,airtesla | 4x4,comf
Land Rover | Range Rover Evoque~L551~2018-2026, Discovery Sport~L550 (2019 update)~2019-2026 | suv | 2.0 petrol (200-300 hp)~g; 2.0 diesel (150-240 hp)~d; 1.5 P300e/P270e plug-in hybrid (269-309 hp)~h | ingenium@2,mhev@1,2 | comf,4x4
Land Rover | Discovery~5 (L462)~2017-2026 | suv | 2.0/3.0 petrol (300-360 hp)~g; 2.0 SD4 (240 hp)~d; 3.0 V6 diesel (258-306 hp)~d; 3.0 D250-D350 six (249-350 hp)~d | ingenium@2,tdv6@3,airtesla | 4x4,roomy
Land Rover | Defender~L663~2020-2026 | suv | 2.0/3.0 petrol (300-400 hp)~g; 5.0 V8 (425-525 hp)~g; 2.0/3.0 diesel (200-350 hp)~d; P400e/P300e plug-in hybrid (300-404 hp)~h | airtesla,mhev@1,3 | 4x4,tough
Volvo | XC40~1st gen~2017-2026, C40~2021-2025~2021-2025^4, EX40~~2024-2026^4 | suv | 1.5/2.0 petrol (129-250 hp)~g; 2.0 D3/D4 (150-190 hp)~d; 1.5 plug-in hybrid (211-262 hp)~h; Electric (231-408 hp)~e | infot | safe,comf
Volvo | 960~1990-1997~1990-1997 | sedan,estate | 2.5/2.9 six-cylinder (170-204 hp)~g; 2.4 TD (122 hp)~d | belt,rust2 | safe,comf
# ---- Japan, Korea ----
Toyota | 4Runner~2nd gen~1989-1995 | suv | 2.4 (116 hp)~g; 3.0 V6 (143-150 hp)~g; 2.4/3.0 TD (90-125 hp)~d | rustframe,vzhg@2 | tough,4x4
Toyota | 4Runner~5th gen~2009-2024 | suv | 2.7 (157 hp)~g; 4.0 V6 (270 hp)~g | rustframe,fuelpump:2018-2019 | tough,4x4
Toyota | FJ Cruiser~2006-2014~2006-2014 | suv | 4.0 V6 (239-260 hp)~g | rustframe | tough,4x4
Lexus | ES~XV40~2006-2012, Toyota:Avalon~XX30~2005-2012 | sedan | 3.5 V6 (268-272 hp)~g | toyoil:2005-2010 | rel,comf
Lexus | ES~XV60~2012-2018, Toyota:Avalon~XX40~2012-2018 | sedan | 3.5 V6 (268 hp)~g; 2.5 hybrid (200 hp)~h | hybridbat@2 | rel,comf
Lexus | ES~XZ10~2018-2025, Toyota:Avalon~XX50~2018-2022 | sedan | 2.0/2.5 (171-203 hp)~g; 3.5 V6 (301-302 hp)~g; 2.5 hybrid (215-218 hp)~h | fuelpump:2018-2020 | rel,comf
Lexus | GS~S140~1991-1997 | sedan | 3.0 six-cylinder (209-220 hp)~g | belt | rel,comf
Lexus | GS~S190~2005-2011 | sedan | 3.0/3.5 V6 (245-303 hp)~g; 4.3/4.6 V8 (283-342 hp)~g; GS 450h hybrid (340 hp)~h | valvespring:2006-2008,hybridbat@3 | rel,comf
Lexus | GS~L10~2011-2020 | sedan | 2.0 turbo/2.5/3.5 (206-314 hp)~g; GS F 5.0 V8 (467-471 hp)~g; GS 300h/450h hybrid (223-345 hp)~h | fuelpump@1:2017-2019 | rel,comf
Lexus | GX~J150~2009-2023 | suv | 4.6 V8 (296-301 hp)~g | airpump:2010-2014,fuelpump:2018-2019 | rel,4x4
Lexus | IS~XE30~2013-2025, RC~XC10~2014-2025 | sedan,coupe | 2.0 turbo/2.5/3.5 (204-318 hp)~g; IS 500/RC F 5.0 V8 (467-479 hp)~g; 300h hybrid (223 hp)~h | fuelpump@1:2017-2019 | rel,comf
Lexus | LS~XF40~2006-2017 | sedan | LS 460 4.6 V8 (342-387 hp)~g; LS 600h 5.0 V8 hybrid (438-445 hp)~h | valvespring@1:2006-2008,arms,airtesla | rel,comf
Lexus | LS~XF50~2017-2026 | sedan | LS 500 3.5 twin-turbo V6 (416 hp)~g; LS 500h 3.5 V6 hybrid (354-359 hp)~h | fuelpump:2018-2020,airtesla | comf
Lexus | RX~AL10~2008-2015 | suv | RX 270/350 (185-275 hp)~g; RX 450h hybrid (295-299 hp)~h | toyoil@1:2008-2010,hybridbat@2 | rel,comf
Lexus | RX~AL20~2015-2022, NX~AZ10~2014-2021^14 | suv | 200t/300 2.0 turbo (235-238 hp)~g; RX 350 3.5 V6 (295 hp)~g; RX 450h hybrid (308-313 hp)~h; NX 300h hybrid (194-197 hp)~h | fuelpump@1,2:2017-2020 | rel,comf
Lexus | LX~J80 / J100~1995-2007 | suv | 4.5 six-cylinder (212 hp)~g; 4.7 V8 (230-275 hp)~g | rustframe,belt@2 | rel,4x4
Lexus | LX~J200~2007-2021, Toyota:Land Cruiser~J200~2007-2021 | suv | 4.6/5.7 V8 (309-383 hp)~g; 4.5 V8 D-4D (272-286 hp)~d | airpump@1:2007-2014,camtower@1,fuelpump@1:2018-2019 | rel,4x4
Lexus | LX~J310~2021-2026, Toyota:Land Cruiser~J300~2021-2026 | suv | 3.4 twin-turbo V6 (409-415 hp)~g; 3.3 V6 D-4D (309 hp)~d | debris@1:2022-2024 | 4x4,comf
Lexus | GX~J250~2023-2026 | suv | 3.4 twin-turbo V6 (349 hp)~g | debris:2024-2024 | 4x4,comf
Toyota | Highlander~2nd gen (XU40)~2007-2013 | suv | 2.7/3.5 V6 (187-270 hp)~g; 3.3/3.5 V6 hybrid (270-280 hp)~h | toyoil@1:2007-2010,hybridbat@2 | rel,roomy
Toyota | Highlander~3rd gen (XU50)~2013-2019 | suv | 2.7/3.5 V6 (185-295 hp)~g; 3.5 V6 hybrid (280-306 hp)~h | fuelpump:2017-2019 | rel,roomy
Toyota | Highlander~4th gen (XU70)~2019-2026 | suv | 3.5 V6/2.4 turbo (265-295 hp)~g; 2.5 hybrid (243-248 hp)~h | |
Toyota | Sienna~3rd gen~2010-2020 | mpv | 2.7 (187 hp)~g; 3.5 V6 (266-296 hp)~g | doorrecall:2011-2016,fuelpump:2017-2020 | rel,roomy
Toyota | Sienna~4th gen~2020-2026 | mpv | 2.5 hybrid (245 hp)~h | |
Toyota | Tundra~2nd gen~2006-2021, Sequoia~2nd gen~2007-2022^23 | pickup,suv | 4.0 V6 (236-270 hp)~g; 4.6/4.7 V8 (271-310 hp)~g; 5.7 V8 (381 hp)~g | airpump@2,3:2007-2014,camtower@3,rusttruck,fuelpump:2019-2020 | tough,rel
Toyota | Tundra~3rd gen~2021-2026 | pickup,suv | 3.4 twin-turbo V6 (348-389 hp)~g; 3.4 twin-turbo V6 hybrid (437 hp)~h | debris@1:2022-2024 | tough
Toyota | Matrix~2nd gen~2008-2014, Pontiac:Vibe~2nd gen~2008-2010 | hatchback | 1.8 (132 hp)~g; 2.4 (158 hp)~g | az@2 | prac,rel
Toyota | Venza~1st gen~2008-2015 | suv | 2.7 (182 hp)~g; 3.5 V6 (268 hp)~g | pumpleak | roomy,rel
Toyota | Celica~T180 / T200~1989-1999 | coupe,convertible | 1.6-2.2 (105-154 hp)~g; 2.0 GT-Four turbo (204-242 hp)~g | belt,rust2 | rel
Toyota | MR2~W20~1989-1999 | coupe | 2.0/2.2 (119-175 hp)~g; 2.0 turbo (200-245 hp)~g | belt,rust2 | fun
Toyota | Supra~A80~1993-2002 | coupe | 3.0 six-cylinder (220-330 hp)~g | belt | fun,rel
Toyota | Previa~XR10~1990-2000 | mpv | 2.4 (132-161 hp)~g; 2.2 TD (100 hp)~d | rust2 | roomy,rel
Toyota | Paseo~1991-1999~1991-1999 | coupe | 1.5 (90-110 hp)~g | belt,rust2 | cheap
Scion | tC~1st gen~2004-2010, xB~2nd gen~2007-2015 | coupe,hatchback | 2.4 (158-161 hp)~g | az | rel
Honda | Accord~4th gen (CB)~1989-1993 | sedan,estate,coupe | 2.0/2.2 (90-150 hp)~g | belt,rust | rel
Honda | Integra~DA~1989-1993, Acura:Integra~DA~1990-1993 | hatchback,sedan | 1.6-1.8 (106-160 hp)~g | belt,rust | rel,drive
Honda | Integra~DC5~2001-2006, Acura:RSX~DC5~2002-2006 | coupe | 2.0 (155-220 hp)~g | rust2 | rel,drive
Honda | Odyssey~1st gen (US)~1994-1998 | mpv | 2.2/2.3 (140-150 hp)~g | belt,rust2 | rel,roomy
Honda | Odyssey~5th gen (US)~2017-2026 | mpv | 3.5 V6 (280 hp)~g | crank35:2018-2019,doorrecall:2018-2020,auto9:2018-2019,belt | roomy
Honda | Pilot~3rd gen~2015-2022 | suv | 3.5 V6 (280 hp)~g | crank35:2016-2019,auto9,belt | roomy
Honda | Passport~3rd gen~2019-2025 | suv | 3.5 V6 (280 hp)~g | auto9,belt | roomy
Honda | Ridgeline~1st gen~2005-2014 | pickup | 3.5 V6 (247-250 hp)~g | rustframe,belt | rel,prac
Honda | Ridgeline~2nd gen~2016-2026 | pickup | 3.5 V6 (280 hp)~g | crank35:2017-2019,auto9:2020-2026,belt | prac
Honda | FR-V~2004-2009~2004-2009, Stream~2001-2006~2001-2006^1 | mpv | 1.7/1.8/2.0 (125-156 hp)~g; 2.2 i-CTDi (140 hp)~d | rust2,ac | rel,prac
Honda | Legend~2nd / 3rd gen~1990-2004 | sedan,coupe | 3.2/3.5 V6 (205-235 hp)~g | belt | rel,comf
Honda | Legend~4th gen~2004-2012 | sedan | 3.5/3.7 V6 (290-300 hp)~g | belt | comf
Honda | Insight~2nd gen~2009-2014, CR-Z~2010-2016~2010-2016 | hatchback,coupe | 1.3/1.5 hybrid (88-137 hp)~h | hybridbat | eco
Honda | Element~2003-2011~2003-2011 | suv | 2.4 (160-166 hp)~g | ac,rust2 | prac,rel
Honda | CRX~1983-1998~1983-1998, Concerto~1988-1994~1988-1994 | coupe,hatchback | 1.4-1.6 (75-160 hp)~g | rust,belt | rel
Honda | Shuttle~1994-1999~1994-1999 | mpv | 2.2/2.3 (150 hp)~g | belt,rust2 | rel,roomy
Honda | Logo~1999-2001~1999-2001 | hatchback | 1.3 (65 hp)~g | belt | rel,cheap
Acura | MDX~3rd gen~2013-2020 | suv | 3.5 V6 (290 hp)~g; 3.0 V6 hybrid (321 hp)~h | crank35@1:2016-2020,auto9@1:2016-2020,belt | roomy
Acura | TL~1st gen~1995-1998 | sedan | 2.5 five-cylinder (176 hp)~g; 3.2 V6 (200 hp)~g | belt | rel,comf
Acura | TL~4th gen~2008-2014 | sedan | 3.5 V6 (280 hp)~g; 3.7 V6 (305 hp)~g | belt | comf
Acura | TLX~1st gen~2014-2020 | sedan | 2.4 (206 hp)~g; 3.5 V6 (290 hp)~g | crank35@2:2015-2020,auto9@2,belt@2 | comf
Acura | TSX~2003-2014~2003-2014 | sedan,estate | 2.4 (200-205 hp)~g; 3.5 V6 (280 hp)~g | vtc@1,belt@2 | rel,drive
Acura | RDX~1st gen~2006-2012 | suv | 2.3 turbo (240 hp)~g | ac | drive
Acura | RDX~2nd gen~2012-2018 | suv | 3.5 V6 (273-279 hp)~g | belt | rel,comf
Nissan | Frontier~D41~2021-2026 | pickup | 3.8 V6 (310 hp)~g | rollaway:2022-2022 | tough
Nissan | Maxima~J30 / A32 / A33~1988-2003 | sedan | 2.0-3.5 V6 (140-255 hp)~g | rust2,coils | rel,comf
Nissan | Maxima~A34~2003-2008 | sedan | 3.5 V6 (255-265 hp)~g | auto:2003-2006,cvt:2007-2008 | comf
Nissan | Murano~Z52~2014-2024 | suv | 3.5 V6 (260 hp)~g; 2.5 hybrid (250 hp)~h | cvt,absnissan:2015-2018 | comf
Nissan | Note~E12~2012-2020 | hatchback | 1.2 (80 hp)~g; 1.2 DIG-S (98 hp)~g; 1.6 (US, 109 hp)~g; 1.5 dCi (90 hp)~d | cvt@2,3,egr@4 | prac,cheap
Nissan | Versa~N18~2019-2026 | sedan | 1.6 (122 hp)~g | |
Nissan | Primera~P12~2001-2008 | hatchback,sedan,estate | 1.6/1.8/2.0 (109-140 hp)~g; 1.9/2.2 diesel (116-138 hp)~d | chain@1,electrics | comf,roomy
Nissan | Xterra~1st gen~1999-2004 | suv | 2.4 (143 hp)~g; 3.3 V6 (170-210 hp)~g | rustframe,belt@2 | tough,4x4
Nissan | Pathfinder~R50~1995-2004, Infiniti:QX4~1997-2003~1997-2003 | suv | 3.3/3.5 V6 (150-250 hp)~g; 2.7 TD (100-130 hp)~d | rustframe,belt@1:1995-2000 | tough,4x4
Nissan | Pathfinder~WD21~1986-1995 | suv | 2.4/3.0 V6 (103-153 hp)~g; 2.7 TD (99 hp)~d | rustframe,belt@1 | tough,4x4
Nissan | Patrol~Y60 / Y61~1988-2013 | suv | 4.2/4.5/4.8 six-cylinder (170-245 hp)~g; 2.8 TD (115-130 hp)~d; 3.0 Di (156-160 hp)~d; 4.2 D/TD (115-145 hp)~d | zd@3:1999-2003,rustframe | tough,4x4
Nissan | Armada~1st gen~2003-2015, Titan~1st gen~2003-2015, Infiniti:QX56~1st gen~2004-2010 | suv,pickup | 5.6 V8 (305-320 hp)~g | manifold,rusttruck | tough,roomy
Nissan | Titan~2nd gen~2015-2024 | pickup | 5.6 V8 (390-400 hp)~g; 5.0 V8 diesel (310 hp)~d | rollaway:2020-2022 | tough
Nissan | 350Z~Z33~2002-2009, Infiniti:G35~V35~2002-2007 | coupe,convertible,sedan | 3.5 V6 (260-313 hp)~g | vqoil:2005-2007,clutch | rwd
Nissan | 370Z~Z34~2008-2020, Infiniti:G37~V36~2007-2013 | coupe,convertible,sedan | 3.7 V6 (328-350 hp)~g | gallery:2007-2012,clutch | rwd
Infiniti | FX~S50 / S51~2002-2013, EX~J50~2007-2013 | suv | 3.5/3.7 V6 (276-330 hp)~g; 4.5/5.0 V8 (315-390 hp)~g; 3.0 V6 diesel (238 hp)~d | gallery@1:2007-2012 | drive
Infiniti | Q50~V37~2013-2024, Q60~V37~2016-2022 | sedan,coupe | 2.0 turbo (208-211 hp)~g; 3.0 twin-turbo/3.7 V6 (300-405 hp)~g; 2.2 diesel (170 hp)~d; 3.5 V6 hybrid (360-364 hp)~h | epsf:2014-2016,adblue@3 | drive
Infiniti | QX50~2nd gen~2018-2025, QX55~2021-2025~2021-2025 | suv | 2.0 VC-Turbo (268-272 hp)~g | vct:2019-2022,cvt | comf
Nissan | Almera Tino~V10~2000-2006 | mpv | 1.8/2.0 (112-136 hp)~g; 2.2 diesel (112-136 hp)~d | chain@1,rust2 | prac
Nissan | Serena~C23~1991-2002 | mpv | 1.6/2.0 (97-126 hp)~g; 2.0/2.3 D (67-75 hp)~d | rust | roomy,cheap
Nissan | 100NX~1990-1996~1990-1996 | coupe | 1.6/2.0 (90-143 hp)~g | rust,chain | rel
Nissan | 200SX~S13 / S14~1988-2002 | coupe | 1.8/2.0 turbo (169-200 hp)~g | rust | rwd
Nissan | 300ZX~Z32~1989-2000 | coupe | 3.0 V6 (222-300 hp)~g | belt | rwd
Nissan | Quest~V40 / V41~1992-2002, Mercury:Villager~1992-2002~1992-2002 | mpv | 3.0/3.3 V6 (151-170 hp)~g | belt,rust2 | roomy
Nissan | Quest~V42~2003-2009 | mpv | 3.5 V6 (235-240 hp)~g | slide,auto | roomy
Nissan | Kicks~P15~2016-2024 | suv | 1.6 (118-125 hp)~g; e-Power hybrid (129-136 hp)~h | cvt@1 | eco,prac
Nissan | Pixo~2009-2013~2009-2013, Suzuki:Alto~7th gen~2009-2014 | hatchback | 1.0 (68 hp)~g | rust2,clutch | cheap,eco
Mazda | CX-9~2nd gen (TC)~2016-2023 | suv | 2.5 turbo (227-250 hp)~g | cxhead:2016-2020 | drive,roomy
Mazda | 121~DB / JASM~1990-2002, Demio~DW~1998-2003 | hatchback,sedan | 1.1-1.5 (50-75 hp)~g; 1.8 D (60 hp)~d | belt,rust2 | cheap
Mazda | MX-3~1991-1998~1991-1998 | coupe | 1.5/1.6 (88-107 hp)~g; 1.8 V6 (129-134 hp)~g | belt,rust | drive
Mazda | Xedos 6~1992-1999~1992-1999, Xedos 9~1993-2002~1993-2002 | sedan | 1.6-2.5 (107-211 hp)~g | belt,rust2 | comf
Mazda | MPV~1st / 2nd gen~1988-2006 | mpv | 2.0-2.6 (99-141 hp)~g; 2.5/3.0 V6 (155-200 hp)~g; 2.0/2.5 diesel (115-136 hp)~d | rust2,auto | roomy
Mazda | RX-7~FC / FD~1985-2002 | coupe,convertible | 1.3 twin-rotor (146-280 hp)~g | rotary | rwd
Mazda | Protege~1990-2003~1990-2003 | sedan,hatchback | 1.5-2.0 (88-170 hp)~g | belt,rust2 | drive,cheap
Mazda | BT-50~1st gen~2006-2011 | pickup | 2.5/3.0 diesel (143-156 hp)~d | rustframe,dci | tough
Mazda | BT-50~2nd gen~2011-2020 | pickup | 2.2/3.2 diesel (150-200 hp)~d | tdci22,rustframe | tough
Mitsubishi | Colt~Z30~2002-2013, Smart:Forfour~W454~2004-2006 | hatchback,convertible | 1.1-1.5 (64-109 hp)~g; 1.5 turbo (147-177 hp)~g; 1.5 diesel (68-95 hp)~d | rust2 | cheap
Mitsubishi | Galant~9th gen (US)~2003-2012 | sedan | 2.4 (160 hp)~g; 3.8 V6 (230-258 hp)~g | belt,rust2 | comf
Mitsubishi | L200~2nd gen~1986-1996 | pickup | 2.0-3.0 (95-151 hp)~g; 2.5 D/TD (68-99 hp)~d | rustframe,belt | tough
Mitsubishi | L200~5th / 6th gen~2015-2026, Pajero Sport~3rd gen~2015-2026, Fiat:Fullback~2016-2019~2016-2019 | pickup,suv | 2.4 DI-D (154-204 hp)~d; 2.2 DI-D (150 hp)~d | egr,rustframe | tough,4x4
Mitsubishi | Pajero Sport~2nd gen~2008-2016 | suv | 3.0/3.5 V6 (218-222 hp)~g; 2.5/3.2 DI-D (136-178 hp)~d | rustframe,belt | tough,4x4
Mitsubishi | Space Star~2nd gen~2012-2026, Mirage~6th gen~2012-2024 | hatchback,sedan | 1.0/1.2 (69-80 hp)~g | cvt,bearing | cheap,eco
Mitsubishi | Eclipse~1st-3rd gen~1989-2005 | coupe,convertible | 1.8-2.4 (92-210 hp)~g; 3.0 V6 (200-210 hp)~g | belt,rust2 | drive
Mitsubishi | Eclipse~4th gen~2005-2012 | coupe,convertible | 2.4 (162 hp)~g; 3.8 V6 (263-265 hp)~g | belt@2,clutch | drive
Mitsubishi | 3000GT~1990-2000~1990-2000 | coupe | 3.0 V6 (161-320 hp)~g | belt | drive
Mitsubishi | Space Runner~1991-2002~1991-2002, Space Wagon~1991-2004~1991-2004 | mpv | 1.8-2.4 (120-150 hp)~g; 2.0 TD (82-98 hp)~d | belt,rust2 | roomy,cheap
Mitsubishi | Eclipse Cross~2017-2026~2017-2026 | suv | 1.5 turbo (152-163 hp)~g; 2.2 DI-D (148 hp)~d; 2.4 plug-in hybrid (188 hp)~h | adblue@2 | prac
Hyundai | Accent~HC~2017-2023 | sedan,hatchback | 1.4/1.6 (100-130 hp)~g; 1.6 CRDi (128 hp)~d | |
Hyundai | i10~AC3~2019-2026 | hatchback | 1.0/1.2 (63-84 hp)~g; 1.0 T-GDi (90-100 hp)~g | |
Hyundai | Veloster~JS~2018-2022 | hatchback | 1.6 T-GDi (201 hp)~g; 2.0 (147-150 hp)~g; 2.0 N turbo (250-275 hp)~g | rings@2:2019-2021,dct7@1 | drive
Hyundai | Ioniq~AE~2016-2022, Kia:Niro~DE~2016-2022 | hatchback,suv | 1.6 hybrid (139-141 hp)~h; 1.6 plug-in hybrid (139-141 hp)~h; Electric (120-204 hp)~e | hca@1,2,coupler | eco
Hyundai | Pony~X2~1985-1994 | hatchback,sedan | 1.3/1.5 (66-84 hp)~g | rust,belt | cheap
Hyundai | XG~1998-2005~1998-2005, Kia:Opirus~2003-2011~2003-2011 | sedan | 2.5-3.8 V6 (160-266 hp)~g; 2.2 CRDi (185 hp)~d | belt,arms | comf
Hyundai | Azera~TG~2005-2011 | sedan | 2.7/3.3/3.8 V6 (187-283 hp)~g; 2.2 CRDi (150-155 hp)~d | arms | comf
Kia | Carens~1st gen~1999-2002 | mpv | 1.6/1.8 (102-126 hp)~g; 2.0 CRDi (110-113 hp)~d | belt,rust2 | cheap,prac
Kia | Carens~RP~2013-2019, Rondo~RP~2013-2019^1 | mpv | 1.6/2.0 GDi (135-166 hp)~g; 1.7 CRDi (115-141 hp)~d | gdi@1,dmf@2 | prac,roomy
Kia | Carnival~2nd gen~2005-2014, Sedona~2nd gen~2005-2014 | mpv | 2.7-3.8 V6 (189-271 hp)~g; 2.2/2.9 CRDi (185-195 hp)~d | slide,egr@2 | roomy
Kia | Carnival~3rd gen (YP)~2014-2020, Sedona~3rd gen (YP)~2014-2021 | mpv | 3.3 V6 (276-280 hp)~g; 2.2 CRDi (200-202 hp)~d | doorrecall:2015-2018 | roomy
Kia | Carnival~4th gen (KA4)~2020-2026 | mpv | 3.5 V6 (287-290 hp)~g; 2.2 CRDi (194-202 hp)~d; 1.6 T-GDi hybrid (242-245 hp)~h | doorrecall:2022-2023 | roomy
Kia | Cerato~TD / YD~2008-2018, Forte~TD / YD~2009-2018 | sedan,hatchback,coupe | 1.6/1.8 (124-148 hp)~g; 2.0/2.4 (156-173 hp)~g; 1.6 CRDi (128-136 hp)~d | nuslap@1,coupler | cheap,roomy
Kia | Soul~SK3~2019-2026 | suv | 2.0 (147-149 hp)~g; 1.6 turbo (201 hp)~g; Electric (136-204 hp)~e | rings@1:2020-2023,dct7@2 | prac
Kia | Sephia~1992-2003~1992-2003, Shuma~1997-2004~1997-2004 | sedan,hatchback | 1.5-1.8 (79-126 hp)~g | belt,rust2 | cheap
Kia | Clarus~1996-2001~1996-2001 | sedan,estate | 1.8/2.0 (116-133 hp)~g | belt,rust2 | cheap
Kia | Rondo~UN~2006-2012 | mpv | 2.0/2.4 (145-175 hp)~g; 2.7 V6 (182-192 hp)~g; 2.0 CRDi (115-140 hp)~d | belt@2,rust2 | prac,cheap
Suzuki | Baleno~2nd gen~2016-2019 | hatchback | 1.0 Boosterjet (111 hp)~g; 1.2 Dualjet (90 hp)~g | |
Suzuki | Ignis~3rd gen~2016-2026 | hatchback | 1.2 Dualjet/mild hybrid (83-90 hp)~g | |
Suzuki | Jimny~4th gen~2018-2026 | suv | 1.5 (102 hp)~g | |
Suzuki | Wagon R+~1st gen~1997-2000 | mpv | 1.0/1.2 (65-69 hp)~g | rust2 | cheap
Suzuki | Alto~5th / 6th gen~1994-2008 | hatchback | 1.0/1.1 (54-63 hp)~g | rust2,belt | cheap,eco
Suzuki | Liana~2001-2008~2001-2008 | hatchback,sedan | 1.3/1.6/2.3 (90-155 hp)~g; 1.4 DDiS (90 hp)~d | rust2 | cheap,prac
Suzuki | Celerio~2014-2020~2014-2020 | hatchback | 1.0 (68 hp)~g | |
Subaru | Tribeca~2005-2014~2005-2014 | suv | 3.0/3.6 six-cylinder (245-260 hp)~g | bearing | safe,roomy
Subaru | Levorg~VM~2015-2020 | estate | 1.6 turbo/2.0 (150-170 hp)~g | windshield | safe,prac
Subaru | Justy~1984-2011~1984-2011 | hatchback | 1.0-1.3 (50-94 hp)~g | rust2 | 4x4,cheap
Daihatsu | Cuore~1990-2012~1990-2012 | hatchback | 0.8/1.0 (42-70 hp)~g | rust2 | cheap,eco
Daihatsu | Sirion~1998-2013~1998-2013, YRV~2000-2005~2000-2005, Materia~2006-2012~2006-2012 | hatchback | 1.0-1.5 (55-129 hp)~g | rust2 | rel,cheap
Daihatsu | Terios~1997-2016~1997-2016, Feroza~1989-1999~1989-1999 | suv | 1.3-1.6 (83-105 hp)~g | rust | 4x4,rel
Daihatsu | Charade~1987-2000~1987-2000, Applause~1989-2000~1989-2000, Move~1995-2002~1995-2002 | hatchback,sedan | 0.8-1.6 (42-105 hp)~g | belt,rust | rel,cheap
Isuzu | Trooper~2nd gen~1991-2002 | suv | 3.2/3.5 V6 (174-230 hp)~g; 2.8/3.1 TD (106-125 hp)~d; 3.0 TD (159 hp)~d | rustframe,dci@3,belt@1 | tough,4x4
Isuzu | D-Max~1st gen~2002-2011 | pickup | 2.5/3.0 diesel (101-163 hp)~d | rustframe | tough,4x4
Isuzu | D-Max~2nd gen~2011-2020 | pickup | 2.5/1.9 diesel (150-164 hp)~d | rustframe | tough,4x4
Iveco | Daily~2nd / 3rd gen~1990-2006 | van | 2.3-3.0 diesel (75-166 hp)~d | rustvan,work,belt | tough
Iveco | Daily~4th-6th gen~2006-2026 | van | 2.3 diesel (95-156 hp)~d; 3.0 diesel (146-207 hp)~d | rustvan,work,adblue:2014-2026 | tough
Dacia | Pick-Up~1975-2006~1975-2006 | pickup | 1.4/1.6 (62-68 hp)~g; 1.6/1.9 D (54-63 hp)~d | rust | simple,cheap
Lada | Granta~2011-2026~2011-2026, Kalina~2004-2018~2004-2018, Priora~2007-2018~2007-2018, 2110~1995-2007~1995-2007 | sedan,hatchback,estate | 1.5/1.6 (77-120 hp)~g | rust2,belt | simple,cheap
# ---- US ----
Chevrolet | Tahoe~GMT400~1994-1999, Suburban~GMT400~1991-1999, GMC:Yukon~GMT400~1991-1999, Cadillac:Escalade~1st gen~1998-2001^1 | suv | 5.7 V8 (200-255 hp)~g; 7.4 V8 (230-290 hp)~g; 6.5 V8 turbo diesel (180-195 hp)~d | rusttruck,auto | tough,roomy
Chevrolet | Camaro~3rd / 4th gen~1982-2002, Pontiac:Firebird~3rd / 4th gen~1982-2002 | coupe,convertible | 3.1-3.8 V6 (140-205 hp)~g; 5.0/5.7 V8 (170-345 hp)~g | gasket@1,opti@2:1993-1997 | rwd
Chevrolet | Camaro~6th gen~2015-2024 | coupe,convertible | 2.0 turbo (275 hp)~g; 3.6 V6 (335 hp)~g; 6.2 V8 (455-650 hp)~g | shudder8:2016-2019 | rwd
Chevrolet | Colorado~1st gen~2003-2012, GMC:Canyon~1st gen~2003-2012 | pickup | 2.8/2.9 (175-185 hp)~g; 3.5/3.7 five-cylinder (220-242 hp)~g; 5.3 V8 (300 hp)~g | rusttruck | tough
Chevrolet | Impala~7th gen (SS)~1994-1996 | sedan | 5.7 V8 (260 hp)~g | opti | comf
Chevrolet | Impala~10th gen~2013-2020 | sedan | 2.4/2.5 (182-197 hp)~g; 3.6 V6 (305 hp)~g | |
Chevrolet | Monte Carlo~5th gen~1994-1999 | coupe | 3.1/3.4/3.8 V6 (160-215 hp)~g | gasket | comf
Chevrolet | Spark~M300 / M400~2009-2022 | hatchback | 1.0/1.2 (68-82 hp)~g; 1.4 (US, 84-98 hp)~g; Electric (US, 140 hp)~e | cvt@2:2014-2015 | cheap,eco
Chevrolet | Traverse~2nd gen~2017-2023, Buick:Enclave~2nd gen~2017-2024^1, GMC:Acadia~2nd gen~2016-2023 | suv | 3.6 V6 (302-310 hp)~g; 2.0 turbo/2.5 (193-257 hp)~g | shiftpark | roomy
Chevrolet | Blazer~2018-2025~2018-2025 | suv | 2.0 turbo/2.5 (193-228 hp)~g; 3.6 V6 (308 hp)~g | shiftpark:2019-2020 | comf
Chevrolet | Trailblazer~1st gen~2001-2009 | suv | 4.2 six-cylinder (270-291 hp)~g; 5.3/6.0 V8 (290-395 hp)~g | rusttruck,wreg | tough,roomy
Chevrolet | Corvette~C4~1983-1996 | coupe,convertible | 5.7 V8 (205-330 hp)~g; 5.7 V8 ZR-1 (375-405 hp)~g | opti@1:1992-1996 | rwd
Chevrolet | Corvette~C5 / C6~1996-2013 | coupe,convertible | 5.7-6.2 V8 (345-638 hp)~g; 7.0 V8 Z06 (505 hp)~g | |
Chevrolet | Corvette~C7~2013-2019 | coupe,convertible | 6.2 V8 (455-755 hp)~g | shudder8:2015-2019 | rwd
Chevrolet | Cavalier~2nd / 3rd gen~1987-2005, Pontiac:Sunfire~1995-2005~1995-2005 | sedan,coupe,convertible | 2.2-2.4 (95-150 hp)~g; 2.8/3.1 V6 (125-140 hp)~g | gasket@2,rust2 | cheap
Chevrolet | S-10~1st / 2nd gen~1982-2004 | pickup | 2.2 (118-120 hp)~g; 4.3 V6 (155-190 hp)~g | rusttruck | tough,cheap
Chevrolet | Astro~1985-2005~1985-2005 | van,mpv | 4.3 V6 (145-190 hp)~g | rusttruck | tough,roomy
Chevrolet | Uplander~2004-2009~2004-2009 | mpv | 3.5/3.9 V6 (196-240 hp)~g | slide | roomy,cheap
Chevrolet | Avalanche~1st gen~2001-2006 | pickup | 5.3/8.1 V8 (285-340 hp)~g | rusttruck | tough,roomy
Chevrolet | Avalanche~2nd gen~2006-2013 | pickup | 5.3/6.0 V8 (310-366 hp)~g | afm | tough,roomy
Chevrolet | Silverado 2500HD~1st gen~2000-2007, GMC:Sierra 2500HD~1st gen~2000-2007 | pickup | 6.0/8.1 V8 (300-340 hp)~g; 6.6 Duramax V8 diesel (300-360 hp)~d | rusttruck,dci@2:2001-2004 | tough
Chevrolet | Silverado 2500HD~2nd / 3rd gen~2007-2019, GMC:Sierra 2500HD~2nd / 3rd gen~2007-2019 | pickup | 6.0 V8 (353-360 hp)~g; 6.6 Duramax V8 diesel (365-445 hp)~d | rusttruck,cp4@2:2011-2016 | tough
Chevrolet | Express~1996-2026~1996-2026, GMC:Savana~1996-2026~1996-2026 | van | 4.3 V6 (190-276 hp)~g; 4.8-6.6 V8 (220-401 hp)~g; 2.8/6.5/6.6 diesel (181-260 hp)~d | work,rusttruck | tough,roomy
Chevrolet | Epica~V250~2006-2011 | sedan | 2.0/2.5 six-cylinder (143-156 hp)~g; 2.0 diesel (150 hp)~d | egr@2 | comf,cheap
Cadillac | CTS~1st gen~2002-2007 | sedan | 2.8-3.6 V6 (181-255 hp)~g; CTS-V V8 (400 hp)~g | ignswitch,v6gm@1 | rwd
Cadillac | CTS~3rd gen~2013-2019 | sedan | 2.0 turbo/3.6 V6 (268-420 hp)~g; CTS-V V8 (640 hp)~g | shudder8:2015-2019 | rwd
Cadillac | ATS~2012-2019~2012-2019 | sedan,coupe | 2.0 turbo/2.5 (202-272 hp)~g; 3.6 V6 (321-464 hp)~g | shudder8:2015-2019 | rwd
Cadillac | SRX~1st gen~2003-2009 | suv | 3.6 V6 (255-260 hp)~g; 4.6 V8 (320 hp)~g | v6gm@1 | comf
Cadillac | SRX~2nd gen~2009-2016 | suv | 3.0/3.6 V6 (265-308 hp)~g; 2.8 turbo V6 (300 hp)~g | v6gm@1:2010-2012 | comf
Buick | LaCrosse~1st gen~2004-2009 | sedan | 3.6/3.8 V6 (200-240 hp)~g; 5.3 V8 (300 hp)~g | gasket@1 | comf
Buick | LaCrosse~2nd gen~2009-2016, Regal~5th gen~2010-2017 | sedan | 2.4/2.4 mild hybrid (170-182 hp)~g; 2.0 turbo (220-270 hp)~g; 3.0/3.6 V6 (255-304 hp)~g | ecchain@1,v6gm@3:2010-2012 | comf
Buick | Verano~2011-2017~2011-2017 | sedan | 2.4 (180 hp)~g; 2.0 turbo (250 hp)~g | ecchain@1 | comf
Buick | Lucerne~2005-2011~2005-2011, Pontiac:Bonneville~1991-2005~1991-2005 | sedan | 3.8/3.9 V6 (165-240 hp)~g; 4.6 V8 (275-292 hp)~g | gasket@1 | comf,roomy
Pontiac | Grand Am~4th gen~1991-1998 | sedan,coupe | 2.3/2.4 (115-180 hp)~g; 3.1/3.3 V6 (155-160 hp)~g | gasket@2,rust2 | cheap
Pontiac | Grand Prix~1996-2008~1996-2008 | sedan,coupe | 3.1/3.8 V6 (160-260 hp)~g; 5.3 V8 (303 hp)~g | gasket@1 | comf
Pontiac | G6~2004-2010~2004-2010, Saturn:Aura~2006-2010~2006-2010 | sedan,coupe,convertible | 2.4 (164-170 hp)~g; 3.5/3.6/3.9 V6 (200-252 hp)~g | epsf | cheap,comf
Saturn | Vue~1st gen~2001-2007 | suv | 2.2/2.4 (143-170 hp)~g; 3.0/3.5 V6 (181-250 hp)~g | cvt@1:2002-2005 | cheap
Saturn | S-Series~1990-2002~1990-2002 | sedan,coupe,estate | 1.9 (85-124 hp)~g | |
Chrysler | Town & Country~1st / 2nd gen~1989-1995, Voyager~1st / 2nd gen~1984-1995, Grand Voyager~1st / 2nd gen~1987-1995, Dodge:Grand Caravan~1st / 2nd gen~1987-1995, Plymouth:Voyager~1st / 2nd gen~1984-1995 | mpv | 2.2-3.8 (96-162 hp)~g; 2.5 TD (118 hp)~d | auto,rust | roomy
Chrysler | Concorde~1st gen~1992-1997, Dodge:Intrepid~1st gen~1992-1997 | sedan | 3.3/3.5 V6 (153-214 hp)~g | auto | roomy
Chrysler | Stratus~JA~1995-2001, Dodge:Stratus~1st gen~1995-2000, Sebring~1st gen~1995-2000, Plymouth:Breeze~1996-2000~1996-2000 | sedan,convertible,coupe | 2.0/2.4 (131-150 hp)~g; 2.5 V6 (155-168 hp)~g | belt,auto | cheap
Chrysler | Pacifica~2nd gen~2016-2026, Voyager~US (RU)~2019-2026^1 | mpv | 3.6 V6 (287 hp)~g; 3.6 V6 plug-in hybrid (260 hp)~h | auto9@1,boltbat@2:2017-2018,pentastar | roomy
Chrysler | Crossfire~2003-2008~2003-2008 | coupe,convertible | 3.2 V6 (215-330 hp)~g | | rwd,fun
Dodge | Durango~1st / 2nd gen~1997-2009 | suv | 3.7/3.9 V6 (175-215 hp)~g; 4.7-5.9 V8 (230-376 hp)~g | rusttruck,auto | tough,roomy
Dodge | Dakota~1st-3rd gen~1987-2011 | pickup | 2.5-3.9 (120-210 hp)~g; 4.7-5.9 V8 (230-302 hp)~g | rusttruck,auto | tough
Dodge | Nitro~2006-2012~2006-2012 | suv | 3.7/4.0 V6 (210-260 hp)~g; 2.8 CRD (177 hp)~d | tipm,wreg | tough
Ram | 1500~5th gen (DT)~2018-2026 | pickup | 3.6 V6 (305 hp)~g; 5.7 V8 (395 hp)~g; 3.0 V6 diesel (260 hp)~d; 3.0 twin-turbo six (420-540 hp)~g; 6.2 V8 TRX (702 hp)~g | hemi@2,pentastar@1,airtesla | tough,comf
Ram | 2500~4th gen~2010-2018, 3500~4th gen~2010-2018 | pickup | 5.7/6.4 V8 (383-410 hp)~g; 6.7 six-cylinder diesel (350-385 hp)~d | wobble,tipm:2010-2013,hemi@1 | tough
Ram | ProMaster~2013-2026~2013-2026 | van | 3.6 V6 (276-280 hp)~g; 3.0 diesel (174 hp)~d | pentastar@1,work | tough
Ram | ProMaster City~2014-2022~2014-2022 | van | 2.4 (178 hp)~g | auto9,work | prac
Jeep | Wagoneer~WS~2021-2025, Grand Wagoneer~WS~2021-2025 | suv | 5.7/6.4 V8 (392-471 hp)~g; 3.0 twin-turbo six (420-510 hp)~g | |
Ford | Expedition~1st gen~1996-2002, Lincoln:Navigator~1st gen~1997-2002 | suv | 4.6 V8 (215-240 hp)~g; 5.4 V8 (230-300 hp)~g | plugs,rusttruck | tough,roomy
Lincoln | Navigator~2nd / 3rd gen~2002-2017 | suv | 5.4 V8 (300-310 hp)~g; 3.5 EcoBoost V6 (380 hp)~g | phasers54@1,airtesla | roomy,comf
Ford | Expedition~4th gen~2017-2024, Lincoln:Navigator~4th gen~2017-2024 | suv | 3.5 EcoBoost V6 (375-450 hp)~g | phaser:2018-2020,shiftten | roomy
Ford | F-250 Super Duty~3rd gen~2007-2016 | pickup | 5.4-6.8 V8-V10 (300-385 hp)~g; 6.4 Power Stroke V8 diesel (350 hp)~d; 6.7 Power Stroke V8 diesel (390-440 hp)~d | ps64@2,cp4@3:2011-2016,manifold@1 | tough
Ford | F-250 Super Duty~4th / 5th gen~2016-2026 | pickup | 6.2-7.3 V8 (385-430 hp)~g; 6.7 Power Stroke V8 diesel (440-500 hp)~d | wobble:2017-2022,cp4@2:2017-2022 | tough
Ford | Maverick~2021-2026~2021-2026 | pickup | 2.0 EcoBoost (238-250 hp)~g; 2.5 hybrid (191 hp)~h | ford25h@2:2022-2023 | eco,prac
Ford | Mustang~3rd gen (Fox)~1978-1993 | coupe,convertible,hatchback | 2.3/3.8 (88-120 hp)~g; 5.0 V8 (157-235 hp)~g | rust2 | rwd
Ford | Mustang~4th gen (SN95)~1993-2004 | coupe,convertible | 3.8/3.9 V6 (145-193 hp)~g; 4.6/5.0 V8 (215-390 hp)~g | intakecrack@2:1996-2001,rust2 | rwd
Ford | Mustang~5th gen (S197)~2004-2014 | coupe,convertible | 3.7/4.0 V6 (210-305 hp)~g; 4.6/5.0/5.4 V8 (300-662 hp)~g | alu | rwd
Ford | Taurus~2nd-4th gen~1991-2007, Mercury:Sable~2nd-4th gen~1991-2005 | sedan,estate | 3.0/3.8 V6 (140-203 hp)~g; 3.2/3.4 V8 SHO (220-235 hp)~g | auto,springs | comf,cheap
Ford | Crown Victoria~1991-2011~1991-2011, Mercury:Grand Marquis~1991-2011~1991-2011 | sedan | 4.6 V8 (190-239 hp)~g | intakecrack:1996-2002 | comf,rwd
Ford | Contour~1994-2000~1994-2000 | sedan | 2.0 (125 hp)~g; 2.5 V6 (170-200 hp)~g | belt@1,rust2 | drive
Ford | Windstar~1994-2003~1994-2003 | mpv | 3.0/3.8 V6 (147-200 hp)~g | axlewind:1998-2003,auto | roomy
Ford | Bronco~6th gen~2020-2026 | suv | 2.3 EcoBoost (270-300 hp)~g; 2.7/3.0 EcoBoost V6 (310-418 hp)~g | ebvalve@2:2021-2022,shiftten | 4x4,tough
Ford | Bronco Sport~2020-2026~2020-2026 | suv | 1.5 EcoBoost (181 hp)~g; 2.0 EcoBoost (245-250 hp)~g | injfire@1:2021-2024 | 4x4,prac
Lincoln | MKZ~2006-2020~2006-2020 | sedan | 3.5/3.7 V6 (263-300 hp)~g; 2.0 EcoBoost (231-245 hp)~g; 3.0 twin-turbo V6 (350-400 hp)~g; 2.5/2.0 hybrid (188-191 hp)~h | fordwp@1,eb20cool@2 | comf
Lincoln | MKC~2014-2019~2014-2019 | suv | 2.0 EcoBoost (240-245 hp)~g; 2.3 EcoBoost (285 hp)~g | eb20cool@1 | comf
Lincoln | MKX~2006-2018~2006-2018 | suv | 3.5/3.7 V6 (265-305 hp)~g; 2.7 EcoBoost V6 (335 hp)~g | fordwp@1 | comf
Lincoln | Corsair~2019-2026~2019-2026 | suv | 2.0/2.3 EcoBoost (250-295 hp)~g; 2.5 plug-in hybrid (266 hp)~h | ford25h@2:2021-2023 | comf
"""

TOO_NEW_MORE = """
BMW | 7 Series~G70~2022-2026, i7~G70~2022-2026^5 | sedan | 735i/740i (286-381 hp)~g; 760i V8 (536-544 hp)~g; 740d (286-299 hp)~d; 750e/M760e plug-in hybrid (489-571 hp)~h; Electric (i7) (449-650 hp)~e
BMW | 2 Series~G42~2021-2026 | coupe | 218i/220i/230i (156-255 hp)~g; M240i/M2 (374-480 hp)~g; 220d (190 hp)~d
Mini | Cooper (Hatch)~F66~2024-2026^12, Cooper Convertible~F67~2024-2026^1, Cooper Electric~J01~2024-2026^2, Aceman~J05~2024-2026^2 | hatchback,convertible,suv | C / S / John Cooper Works (156-231 hp)~g; Electric E / SE (184-258 hp)~e
Mini | Countryman~U25~2023-2026 | suv | C / S / John Cooper Works (170-317 hp)~g; D (150-163 hp)~d; Electric E / SE (204-313 hp)~e
Mercedes-Benz | SL~R232~2021-2026 | convertible | AMG SL 43 (381-421 hp)~g; AMG SL 55/63 V8 (476-585 hp)~g; AMG SL 63 plug-in hybrid (816 hp)~h
Audi | A5~B10~2024-2026 | sedan,estate | 2.0 TFSI (150-272 hp)~g; 3.0 V6 S5 (367 hp)~g; 2.0 TDI (204 hp)~d; 2.0 TFSI e plug-in hybrid (299-367 hp)~h
Volkswagen | Amarok~2nd gen~2022-2026, Ford:Ranger~P703~2022-2026 | pickup | 2.0 diesel (170-210 hp)~d; 3.0 V6 diesel (240-250 hp)~d; 2.3 turbo (270-302 hp)~g; 2.3 plug-in hybrid (281 hp)~h
Acura | MDX~4th gen~2021-2026 | suv | 3.5 V6 (290 hp)~g; 3.0 turbo V6 Type S (355 hp)~g
Honda | Pilot~4th gen~2022-2026 | suv | 3.5 V6 (285 hp)~g
Nissan | Pathfinder~R53~2021-2026, Infiniti:QX60~2nd gen~2021-2026 | suv | 3.5 V6 (284-295 hp)~g; 2.0 VC-Turbo (268 hp)~g
Nissan | Murano~Z53~2025-2026 | suv | 2.0 VC-Turbo (241 hp)~g
Subaru | BRZ~ZD8~2021-2026, Toyota:GR86~ZN8~2021-2026 | coupe | 2.4 (228-234 hp)~g
Subaru | WRX~VB~2021-2026 | sedan | 2.4 turbo (271 hp)~g
Toyota | 4Runner~6th gen~2024-2026, Land Cruiser~J250~2023-2026^23, Land Cruiser Prado~J250~2023-2026^23 | suv | 2.4 turbo (278 hp)~g; 2.4 turbo hybrid (326 hp)~h; 2.8 D-4D (204 hp)~d
Lexus | RX~AL30~2022-2026 | suv | RX 350 2.4 turbo (275 hp)~g; RX 350h/500h hybrid (246-371 hp)~h; RX 450h+ plug-in hybrid (306 hp)~h
Lexus | NX~AZ20~2021-2026 | suv | 2.4 turbo/2.5 (203-279 hp)~g; NX 350h hybrid (240-244 hp)~h; NX 450h+ plug-in hybrid (304-309 hp)~h
Lexus | ES~8th gen~2025-2026 | sedan | 2.5 hybrid (201-247 hp)~h; Electric (224-343 hp)~e
Mitsubishi | Colt~7th gen~2023-2026 | hatchback | 1.0 turbo (91 hp)~g; 1.0 LPG (100 hp)~g; 1.6 hybrid (143 hp)~h
Land Rover | Range Rover~L460~2021-2026, Range Rover Sport~L461~2022-2026 | suv | 3.0 petrol (360-400 hp)~g; 4.4 V8 (530-635 hp)~g; 3.0 diesel (249-350 hp)~d; Plug-in hybrid (440-550 hp)~h
Lancia | Ypsilon~4th gen~2024-2026 | hatchback | 1.2 hybrid (100-110 hp, 48 V)~h; Electric (156-280 hp)~e
Opel / Vauxhall | Frontera~2nd gen~2024-2026 | suv | 1.2 hybrid (100-145 hp, 48 V)~h; Electric (113 hp)~e
Renault | Twingo~4th gen~2025-2026 | hatchback | Electric (82 hp)~e
Renault | Espace~6th gen~2023-2026, Austral~2022-2026~2022-2026, Rafale~2024-2026~2024-2026^23 | suv | 1.2/1.3 mild hybrid (130-160 hp)~g; 1.2 E-Tech hybrid (200 hp)~h; 1.2 E-Tech plug-in hybrid (300 hp)~h
Renault | Master~4th gen~2024-2026, Nissan:Interstar~4th gen~2024-2026 | van | 2.0 diesel (105-170 hp)~d; Electric (130-143 hp)~e
Chevrolet | Colorado~3rd gen~2023-2026, GMC:Canyon~3rd gen~2023-2026 | pickup | 2.7 turbo (237-310 hp)~g
Chevrolet | Traverse~3rd gen~2024-2026, GMC:Acadia~3rd gen~2024-2026, Buick:Enclave~3rd gen~2025-2026 | suv | 2.5 turbo (328 hp)~g
Dodge | Charger~8th gen~2024-2026 | coupe,sedan | 3.0 twin-turbo six (420-550 hp)~g; Electric (456-670 hp)~e
Ford | Expedition~5th gen~2025-2026, Lincoln:Navigator~5th gen~2025-2026 | suv | 3.5 EcoBoost V6 (400-440 hp)~g
Ford | Mustang~7th gen (S650)~2023-2026 | coupe,convertible | 2.3 EcoBoost (315 hp)~g; 5.0 V8 (480-500 hp)~g
Cadillac | Lyriq~2022-2026~2022-2026 | suv | Electric (340-615 hp)~e
Kia | EV9~2023-2026~2023-2026 | suv | Electric (201-501 hp)~e
Kia | EV3~2024-2026~2024-2026 | suv | Electric (201-204 hp)~e
Volkswagen | Tayron~2024-2026~2024-2026 | suv | 1.5/2.0 TSI (150-265 hp)~g; 2.0 TDI (150-193 hp)~d; 1.5 eHybrid plug-in hybrid (204-272 hp)~h
Volkswagen | ID.7~2023-2026~2023-2026 | sedan,estate | Electric (177-340 hp)~e
Volkswagen | ID. Buzz~2022-2026~2022-2026 | mpv,van | Electric (170-340 hp)~e
Skoda | Elroq~2024-2026~2024-2026 | suv | Electric (170-340 hp)~e
Dacia | Bigster~2025-2026~2025-2026 | suv | 1.2/1.2 LPG mild hybrid (130-140 hp)~g; 1.8 hybrid (155 hp)~h
Alfa Romeo | Tonale~2022-2026~2022-2026, Dodge:Hornet~2023-2025~2023-2025 | suv | 1.5/2.0 petrol (130-268 hp)~g; 1.6 diesel (130 hp)~d; 1.3 plug-in hybrid (190-288 hp)~h
Alfa Romeo | Junior~2024-2026~2024-2026, Jeep:Avenger~2022-2026~2022-2026, Fiat:600~2023-2026~2023-2026 | suv | 1.2 petrol (100 hp)~g; 1.2 hybrid (100-145 hp, 48 V)~h; Electric (156-280 hp)~e
Renault | 5 E-Tech~2024-2026~2024-2026, 4 E-Tech~2025-2026~2025-2026 | hatchback,suv | Electric (95-150 hp)~e
Renault | Megane E-Tech~2022-2026~2022-2026, Scenic E-Tech~2024-2026~2024-2026 | hatchback,suv | Electric (130-218 hp)~e
Fiat | Grande Panda~2024-2026~2024-2026 | hatchback | 1.2 petrol/hybrid (100-110 hp)~g; Electric (113 hp)~e
Mazda | CX-60~2022-2026~2022-2026, CX-80~2024-2026~2024-2026 | suv | 2.5 plug-in hybrid (327 hp)~h; 3.3 diesel (200-254 hp)~d
Peugeot | 408~2022-2026~2022-2026 | hatchback | 1.2 petrol/hybrid (130-145 hp)~g; 1.6 plug-in hybrid (180-225 hp)~h; Electric (210 hp)~e
Volvo | EX30~2023-2026~2023-2026 | suv | Electric (268-428 hp)~e
Honda | ZR-V~2023-2026~2023-2026 | suv | 2.0 hybrid (184 hp)~h
Toyota | bZ4X~2022-2026~2022-2026, Subaru:Solterra~2022-2026~2022-2026 | suv | Electric (201-375 hp)~e
"""

# Lines of the first list that needed another car or other years: old text -> new text.
CHANGED = {
    "Mitsubishi | Pajero~V20~1990-1999 | ":
        "Mitsubishi | Pajero~V20~1990-1999, Montero~V20~1992-1999^1 | ",
    "Mitsubishi | Pajero~V60 / V80~1999-2021 | ":
        "Mitsubishi | Pajero~V60 / V80~1999-2021, Montero~V60~2000-2006^1 | ",
    "Ford | Escape~1st / 2nd gen~2000-2012, Maverick~2nd gen~2000-2007^12, Mazda:Tribute~EP~2000-2011 | ":
        "Ford | Escape~1st / 2nd gen~2000-2012, Maverick~2nd gen~2000-2007^12, Mazda:Tribute~EP~2000-2011, Mercury:Mariner~~2005-2011 | ",
    "Ford | Explorer~1st / 2nd gen~1990-2001 | ":
        "Ford | Explorer~1st / 2nd gen~1990-2001, Mercury:Mountaineer~1st gen~1997-2001 | ",
    "Ford | Explorer~3rd / 4th gen~2002-2010 | ":
        "Ford | Explorer~3rd / 4th gen~2002-2010, Mercury:Mountaineer~2nd / 3rd gen~2002-2010 | ",
    "Integra~DC2~1993-2001 |": "Integra~DC2~1993-2001, Acura:Integra~DC2~1994-2001 |",
    "Toyota | Land Cruiser~J90~1996-2002 |": "Toyota | Land Cruiser~J90~1996-2002, Land Cruiser Prado~J90~1996-2002 |",
    "Toyota | Land Cruiser~J120~2002-2009 |": "Toyota | Land Cruiser~J120~2002-2009, Land Cruiser Prado~J120~2002-2009 |",
    "Toyota | Land Cruiser~J150~2009-2023 |": "Toyota | Land Cruiser~J150~2009-2023, Land Cruiser Prado~J150~2009-2023 |",
    "Alfa Romeo | 156~932~1997-2005,": "Alfa Romeo | 156~932~1997-2007,",
    "Hyundai | Sonata~Y3-EF~1993-2004 |": "Hyundai | Sonata~Y2-EF~1988-2004 |",
    "XC70~1st / 2nd gen~2000-2007^13": "XC70~1st / 2nd gen~1997-2007^13",
    "Renault | Master~3rd gen~2010-2024, Opel:Movano~B~2010-2021, Vauxhall:Movano~B~2010-2021 |":
        "Renault | Master~3rd gen~2010-2024, Opel:Movano~B~2010-2021, Vauxhall:Movano~B~2010-2021, Nissan:Interstar~3rd gen~2011-2024 |",
    "Renault:Trafic~3rd gen~2014-2026 |": "Renault:Trafic~3rd gen~2014-2026, Nissan:Primastar~2nd gen~2021-2026 |",
    "Citroën:Jumper~2nd gen~2006-2026 |": "Citroën:Jumper~2nd gen~2006-2026, Opel:Movano~C~2021-2026, Vauxhall:Movano~C~2021-2026 |",
    "Toyota:Proace~2nd gen~2016-2026 |": "Toyota:Proace~2nd gen~2016-2026, Fiat:Scudo~3rd gen~2021-2026, Fiat:Ulysse~3rd gen~2021-2026 |",
    "Nissan | Terrano~R20~1993-2006 | suv | 2.4 (116-124 hp)~g; 2.7/3.0 TD (99-154 hp)~d | rustframe |":
        "Nissan | Terrano~WD21 / R20~1987-2006 | suv | 2.4 (100-124 hp)~g; 2.7 TD (99-125 hp)~d; 3.0 Di (154 hp)~d; 3.0 V6 (136-148 hp)~g | rustframe,zd@3:2002-2003 |",
    "Chrysler | 300M~1999-2004~1999-2004, ": "Chrysler | 300M~1998-2004~1998-2004, ",
    "Smart | Fortwo~C450~1998-2007 | hatchback,convertible | 0.6/0.7 turbo (45-101 hp)~g; 0.8 cdi (41 hp)~d | smartengine@1 |":
        "Smart | Fortwo~C450~1998-2007 | hatchback,convertible | 0.6/0.7 turbo (45-101 hp)~g; 0.8 cdi (41 hp)~d | smartengine@1,smartbox |",
    "Toyota | Celica~T230~1999-2005 |": "Toyota | Celica~T230~1999-2006 |",
}
# A line that follows one of the first list.
LINES_MORE += """Ford | Fusion~1st gen (US)~2005-2012, Mercury:Milan~~2005-2011^124 | sedan | 2.3/2.5 (160-175 hp)~g; 3.0 V6 (221-240 hp)~g; 3.5 V6 Sport (263 hp)~g; 2.5 hybrid (191 hp)~h | fusioneps:2010-2012,fusionthrottle@1,2:2010-2011,fusionabs:2006-2010 | comf
"""
LINES_MORE += """Smart | Fortwo~C451~2007-2014 | hatchback,convertible | 1.0 (61-102 hp)~g; 0.8 cdi (45-54 hp)~d; Electric (41-75 hp)~e | smartbox@1,2 | eco,cheap
Saab | 9-5~2nd gen~2010-2011 | sedan | 1.6/2.0 turbo/2.8 V6 (180-300 hp)~g; 2.0 TiD/TTiD (160-190 hp)~d | |
"""

LINES_MORE += """Acura | TLX~2nd gen~2020-2025 | sedan | 2.0 turbo (272 hp)~g; 3.0 turbo V6 Type S (355 hp)~g | |
Acura | RDX~3rd gen~2018-2026 | suv | 2.0 turbo (272 hp)~g | |
Audi | R8~4S~2015-2024 | coupe,convertible | 5.2 V10 (532-620 hp)~g | | drive
Buick | LaCrosse~3rd gen~2016-2019, Regal~6th gen~2017-2020 | sedan,estate | 2.5 mild hybrid/2.0 turbo (194-259 hp)~g; 3.6 V6 (310 hp)~g | |
Chevrolet | Corvette~C8~2019-2026 | coupe,convertible | 6.2 V8 (490-495 hp)~g; 5.5 V8 Z06/ZR1 (670-1064 hp)~g; 6.2 V8 E-Ray hybrid (655 hp)~h | |
Chevrolet | Trailblazer~2nd gen (US)~2020-2026, Buick:Encore GX~2020-2026~2020-2026 | suv | 1.2/1.3 turbo (137-155 hp)~g | |
Chevrolet | Silverado 2500HD~4th gen~2019-2026, GMC:Sierra 2500HD~4th gen~2019-2026 | pickup | 6.6 V8 (401 hp)~g; 6.6 Duramax V8 diesel (445-470 hp)~d | |
Ram | 2500~5th gen~2018-2026, 3500~5th gen~2018-2026 | pickup | 6.4 V8 (405-410 hp)~g; 6.7 six-cylinder diesel (360-430 hp)~d | cp4@2:2019-2020 | tough
Daihatsu | Charade~2011-2013~2011-2013 | hatchback | 1.3 (99 hp)~g | |
Fiat | Ducato~1st gen~1981-1994, Peugeot:J5~1981-1994~1981-1994, Citroën:C25~1981-1994~1981-1994 | van | 1.8/2.0 (69-84 hp)~g; 1.9/2.5 D/TD (70-95 hp)~d | rustvan,belt,work | tough
Renault | Trafic~1st gen~1980-2001, Opel:Arena~1997-2001~1997-2001 | van,mpv | 1.4-2.2 (48-95 hp)~g; 1.9-2.5 D (54-75 hp)~d | rustvan,belt,work | tough
Honda | Insight~1st gen~1999-2006 | coupe | 1.0 hybrid (67-73 hp)~h | hybridbat | eco
Honda | Insight~3rd gen~2018-2022 | sedan | 1.5 hybrid (151 hp)~h | |
Hyundai | Azera~HG~2011-2017 | sedan | 3.0/3.3 V6 (250-293 hp)~g | coupler | comf
Infiniti | QX50~1st gen (J50)~2013-2017 | suv | 3.0 diesel (238 hp)~d; 3.7 V6 (320-325 hp)~g | | 
Infiniti | QX70~S51~2013-2017 | suv | 3.7 V6 (320-325 hp)~g; 5.0 V8 (390 hp)~g; 3.0 V6 diesel (238 hp)~d | |
Isuzu | D-Max~3rd gen~2019-2026, Mazda:BT-50~3rd gen~2020-2026 | pickup | 1.9/2.2 diesel (150-164 hp)~d; 3.0 diesel (190 hp)~d | |
Kia | Forte~BD~2018-2024 | sedan,hatchback | 2.0 (147 hp)~g; 1.6 turbo (201 hp)~g | dct7@2,coupler | cheap,roomy
Mercedes-Benz | G-Class~W463 (2018 update)~2018-2026 | suv | G 500/G 550 (416-449 hp)~g; AMG G 63 (585 hp)~g; G 350 d-G 450 d (286-367 hp)~d; Electric (587 hp)~e | mhev@1,2:2024-2026 | 4x4,comf
Mercury | Sable~5th gen~2007-2009 | sedan | 3.5 V6 (263 hp)~g | fordwp | roomy,comf
Mini | Cooper Electric~F56~2020-2024 | hatchback | Electric (184 hp)~e | |
Nissan | Armada~2nd gen (Y62)~2016-2024, Patrol~Y62~2010-2024, Infiniti:QX80~Z62~2013-2024 | suv | 5.6 V8 (390-428 hp)~g; 4.0 V6 (275 hp)~g | | 
Nissan | Quest~E52~2010-2017 | mpv | 3.5 V6 (260 hp)~g | cvt,slide | roomy
Pontiac | Grand Prix~5th gen~1987-1996 | sedan,coupe | 2.3/2.8 (130-160 hp)~g; 3.1/3.4 V6 (140-215 hp)~g | gasket@2 | comf
Porsche | Panamera~971~2016-2023 | hatchback,estate | 2.9/3.0 V6 (330-440 hp)~g; 4.0 V8 (460-630 hp)~g; 4.0 V8 diesel (422 hp)~d; E-Hybrid plug-in hybrid (462-700 hp)~h | |
Saturn | Vue~2nd gen~2007-2010 | suv | 2.4 (169 hp)~g; 3.5/3.6 V6 (222-257 hp)~g; 2.4 hybrid (172 hp)~h | ecchain@1,v6gm@2 | roomy
Scion | tC~2nd gen~2010-2016 | coupe | 2.5 (179-180 hp)~g | | 
Scion | xB~1st gen~2003-2006, xD~2007-2014~2007-2014^2 | hatchback | 1.5 (103-108 hp)~g; 1.8 (128 hp)~g | pumpleak@2,rust2 | rel,prac
Subaru | Levorg~VN~2020-2026 | estate | 1.8 turbo (177 hp)~g; 2.4 turbo (275 hp)~g | |
Toyota | Venza~2nd gen~2020-2024 | suv | 2.5 hybrid (219 hp)~h | |
"""
TOO_NEW_MORE += """Toyota | Sequoia~3rd gen~2022-2026 | suv | 3.4 twin-turbo V6 hybrid (437 hp)~h
BMW | X2~U10~2023-2026, 2 Series Gran Coupe~F74~2024-2026^123 | suv,sedan | 1.5 three-cylinder (156-170 hp)~g; 2.0 petrol (204-317 hp)~g; 2.0 diesel (150-163 hp)~d; Electric (iX2) (204-313 hp)~e
Ford | Transit Courier~2nd gen~2023-2026, Tourneo Courier~2nd gen~2023-2026^13 | van,mpv | 1.0 EcoBoost (100-125 hp)~g; 1.5 diesel (100 hp)~d; Electric (136 hp)~e
Honda | Passport~4th gen~2025-2026 | suv | 3.5 V6 (285 hp)~g
Acura | Integra~5th gen~2022-2026 | hatchback | 1.5 turbo (200 hp)~g; 2.0 turbo Type S (320 hp)~g
Kia | Niro~SG2~2022-2026 | suv | 1.6 hybrid (129-141 hp)~h; 1.6 plug-in hybrid (171-183 hp)~h; Electric (201-204 hp)~e
Mercedes-Benz | AMG GT~C192~2023-2026 | coupe | 2.0 turbo (421 hp)~g; 4.0 V8 (476-612 hp)~g; 4.0 V8 plug-in hybrid (816 hp)~h
Nissan | Armada~3rd gen (Y63)~2024-2026, Patrol~Y63~2024-2026, Infiniti:QX80~Z63~2024-2026 | suv | 3.5 twin-turbo V6 (425-460 hp)~g
Nissan | Kicks~P16~2024-2026 | suv | 2.0 (141 hp)~g
Porsche | Macan~2nd gen (Electric)~2024-2026 | suv | Electric (360-639 hp)~e
Porsche | Panamera~972~2023-2026 | hatchback | 2.9 V6 (353 hp)~g; 4.0 V8 (500 hp)~g; E-Hybrid plug-in hybrid (470-782 hp)~h
"""

# Another car on a page of generations_2026.py or of the first files: page id -> (make, model, generation, from, to, engine ids).
ALSO = {
    "vw_caddy_5": [("Ford", "Tourneo Connect", "3rd gen", 2022, 2026, None), ("Ford", "Transit Connect", "3rd gen", 2024, 2026, None)],
    "citroen_berlingo_3": [("Fiat", "Doblò", "3rd gen", 2022, 2026, None)],
    # The same car under another badge, with only the engines it had.
    "ford_transit_custom": [("Ford", "Tourneo Custom", "1st gen", 2012, 2023, None)],
    "ford_transit_custom_2": [("Ford", "Tourneo Custom", "2nd gen", 2023, 2026, None)],
    "toyota_corolla_e210": [("Suzuki", "Swace", "", 2020, 2026, ["hybrid"])],
    "toyota_rav4_xa50": [("Suzuki", "Across", "", 2020, 2026, ["hybrid"])],
    "seat_ateca": [("Cupra", "Ateca", "", 2018, 2026, ["tsi15", "tsi20"])],
    "bmw_x1_u11": [("BMW", "iX1", "U11", 2022, 2026, ["ev"])],
    "bmw_5_g60": [("BMW", "i5", "G60/G61", 2023, 2026, ["ev"])],
    "mb_a_w176": [("Infiniti", "Q30", "H15", 2015, 2019, None), ("Infiniti", "QX30", "H15", 2016, 2019, ["m270", "om651"])],
    "fiat_500": [("Abarth", "500", "312", 2008, 2024, ["fire14"]), ("Abarth", "595", "312", 2012, 2024, ["fire14"]),
                 ("Abarth", "695", "312", 2010, 2024, ["fire14"])],
    "fiat_punto": [("Abarth", "Punto", "199", 2008, 2015, ["tjet"])],
    "chevrolet_aveo": [("Daewoo", "Kalos", "T200", 2002, 2004, ["petrol"])],
}

# Names that were in the car list twice.
DOUBLE = [("Mitsubishi", "Space Star (1998)")]

# Last (or first and last) year sold.
YEARS_MORE = {
    ("Abarth", "595"): [2012, 2024], ("Abarth", "695"): [2010, 2024], ("Mercury", "Milan"): [2005, 2011],
    ("Daewoo", "Lanos"): 2008, ("Daewoo", "Nexia"): 2008, ("Fiat", "Fiorino"): 2024, ("Seat", "Tarraco"): 2025, ("Hyundai", "Accent"): 2023,
    ("Renault", "Koleos"): 2024, ("Chrysler", "Grand Voyager"): 2015, ("Nissan", "Interstar"): [2002, None], ("Suzuki", "Wagon R+"): 2007,
    ("Lancia", "Ypsilon"): [2003, None], ("BMW", "8 Series"): 2025, ("BMW", "X4"): 2025, ("Chevrolet", "Blazer"): 2025, ("Dodge", "Hornet"): 2025,
    ("Infiniti", "Q50"): 2024, ("Infiniti", "QX50"): 2025, ("Acura", "TLX"): 2025, ("Infiniti", "QX55"): 2025, ("Infiniti", "G35"): 2007, ("Infiniti", "Q60"): [2016, 2022], ("Jeep", "Wagoneer"): 2025,
    ("Jeep", "Grand Wagoneer"): 2025, ("Lexus", "IS"): 2025, ("Lexus", "RC"): 2025, ("Mitsubishi", "Mirage"): 2024, ("Porsche", "718 Boxster"): 2025,
    ("Porsche", "718 Cayman"): 2025, ("Suzuki", "Alto"): [1994, 2014], ("Volvo", "C40"): 2025, ("Daihatsu", "Charade"): [1987, 2013],
}
NOT_SOLD_MORE = {
    ("Acura", "Integra"): [2002, 2021], ("BMW", "8 Series"): [2000, 2017], ("BMW", "Z4"): [2017, 2017], ("Chevrolet", "Trailblazer"): [2010, 2019],
    ("Daihatsu", "Charade"): [2001, 2010], ("Ford", "Puma"): [2003, 2018], ("Honda", "HR-V"): [2007, 2013], ("Honda", "Insight"): [2015, 2017],
    ("Honda", "Ridgeline"): [2015, 2015], ("Land Rover", "Defender"): [2017, 2019], ("Mercury", "Sable"): [2006, 2006], ("Toyota", "Supra"): [2003, 2018],
    ("Toyota", "Venza"): [2016, 2019],
    ("Chevrolet", "Camaro"): [2003, 2009], ("Chevrolet", "Impala"): [1997, 1999], ("Chrysler", "Voyager"): [2008, 2018], ("DS", "DS 4"): [2019, 2020],
    ("Mercedes-Benz", "V-Class"): [2004, 2013], ("Nissan", "Primastar"): [2015, 2020]
}
