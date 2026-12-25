"""Cars that had no page, or were missing from the car list altogether (owner request 2026-12-22: "missing cars,
everything"). Found by comparing the car list with NHTSA's list of US models and a list of European ones. Same one-line
format as generations_classic.py, which imports this file. Every recall named here was checked against NHTSA (campaign
number next to the text) or against the source named in the comment. AI-drafted, needs the mechanic review."""

from generations_more import DEALER, PROOF, fault
from generations_us import ALSO_US, ENGINES_US, FAULTS_US, LINES_US, NAMES_US, NEW_US, NOT_SOLD_US, P_US, TOO_NEW_US, YEARS_US

FREE = "Ask for the invoice of the recall repair"

P_REST = {
    "atlaswire": "vw_door_wiring", "vwrod": "vw_rod_bearing", "taosstall": "taos_stall", "palwiper": "palisade_wiper",
    "buckle": "hyundai_seat_buckle", "v6spring": "hyundai_valve_spring", "tellshaft": "telluride_shaft", "tellseat": "telluride_seat_motor",
    "pipe33": "kia_33t_oil_pipe", "stingerpump": "stinger_fuel_pump", "genabs": "genesis_abs", "genstarter": "genesis_starter",
    "genpump": "genesis_fuel_pump", "genpipe": "genesis_fuel_pipe", "k5tank": "k5_fuel_tank", "dct8": "hyundai_dct8", "veraoil": "veracruz_oil",
    "genbrake": "genesis_brake_fluid", "hyabs": "hyundai_abs_fire", "gmcam": "gm_camera", "gmtenlock": "gm_10speed_lock",
    "xtsbrake": "gm_parking_brake_drag", "becm": "volt_becm", "voltcell": "volt_low_charge", "envbrake": "envision_brake_line",
    "northstar": "northstar_head_gasket", "gmwasher": "gm_heated_washer", "gmdoor": "gm_door_switch", "gmoilfire": "gm_38_oil_fire",
    "gmsteer": "gm_steering_bearing", "satoil": "saturn_oil", "lincam": "ford_camera", "avimount": "ford_engine_mount",
    "avibat": "ford_phev_battery", "contdoor": "continental_door", "nautcluster": "ford_blank_cluster", "airsp": "ford_air_springs",
    "fordhg": "ford_38_head_gasket", "aerofire": "aerostar_wiring", "aeroawd": "aerostar_awd", "tctorque": "freestar_converter",
    "hthree": "h3_heater_fan", "valveseat": "gm_atlas_valve_seats", "rodeo": "rodeo_rust", "driveshaft": "infiniti_driveshaft",
    "cubebag": "cube_air_bag", "ariya": "ariya_power", "kizshift": "kizashi_shift", "ilxbrake": "ilx_brake", "rlxarm": "rlx_arm",
    "gearhonda": "honda_v6_auto", "tct": "s_tensioner", "stoil": "s_oil", "stbrake": "s_brake_booster", "bmwev": "bmw_ev_battery",
    "eqbat": "eqa_battery", "polcam": "polestar_camera", "polbat": "polestar_becm", "rivian": "rivian_suspension",
    "gtbat": "etron_gt_battery", "gthose": "etron_gt_brake_hose", "masseat": "maserati_seat_wiring", "mastie": "maserati_tie_rod",
    "masduo": "maserati_duoselect", "fisker": "fisker_bankrupt", "fiskroll": "fisker_power", "xdi": "ssangyong_xdi", "vestaoil": "lada_18_oil",
    "rodm": "bmw_m_rod_bearings", "throttlem": "bmw_m_throttle", "smg": "bmw_smg", "subframe": "e46_subframe", "crankhub": "bmw_s55_crank_hub",
    "vachain": "audi_42_chain", "biturbo": "audi_27_turbo", "turbofour": "audi_40_turbo", "drc": "audi_drc", "carbonv": "audi_v_carbon",
    "takata": "takata_air_bag", "takatastop": "takata_stop_drive",
    # texts other pages already have
}

NEW_REST = {
    # 22V152000
    "vw_door_wiring": fault("Front door wiring recall (2019-2023 cars): a side air bag can open too late", "occasional", "critical",
                            ["Warning lights that come and go"], [PROOF, DEALER], "electrical"),
    # 22V753000, 23V593000
    "vw_rod_bearing": fault("Engine recall: connecting rod bearings can fail (2.0 petrol, some 2022-2024 cars)", "occasional", "critical",
                            ["Knocking from the engine", "Sudden loss of power"], [PROOF, DEALER], "engine"),
    # 21V615000, 22V687000, 23V214000
    "taos_stall": fault("Recalls: the engine can stall (2022 cars)", "occasional", "critical",
                        ["The engine cuts out when coming to a stop"], [PROOF, DEALER], "engine"),
    # 22V627000, 23V180000
    "palisade_wiper": fault("Windshield wiper recall (2020-2023 cars)", "occasional", "major",
                            ["The wipers stop, or work on and off"], ["Run the wipers at every speed", PROOF], "lighting_visibility"),
    # 25V607000
    "hyundai_seat_buckle": fault("Seat belt buckle recall: a belt may not latch", "occasional", "critical",
                                 ["A belt clicks in but comes out again"], ["Buckle every belt and pull hard on it", PROOF], "structure"),
    # 24V106000, 24V077000
    "hyundai_valve_spring": fault("Engine valve spring recall (3.8 V6, some 2024 cars)", "occasional", "critical",
                                  ["Engine stalls or makes unusual noise"], [PROOF, DEALER], "engine"),
    # 24V214000
    "telluride_shaft": fault("Driveshaft recall: the car can roll away while in Park", "occasional", "critical",
                             ["The car moves although it is in Park"], [PROOF, "Always use the parking brake until it is repaired"], "transmission"),
    # 24V407000, 26V430000
    "telluride_seat_motor": fault("Power front seat recall: fire risk", "occasional", "critical",
                                  ["The seat switch sticks"], [PROOF, DEALER], "electrical"),
    # 24V169000, 24V191000
    "kia_33t_oil_pipe": fault("Turbo oil pipe recall (3.3 turbo V6): fire risk", "occasional", "critical",
                              ["Smell of burning oil"], [PROOF, "Look for oil around the turbos"], "engine"),
    # 23V634000
    "stinger_fuel_pump": fault("High-pressure fuel pump recall (2018-2021 cars): sudden loss of power", "occasional", "critical",
                               ["Loss of power", "Check-engine light"], [PROOF, DEALER], "fuel"),
    # 21V160000, 21V161000
    "genesis_abs": fault("ABS unit recall: fire risk, also when parked", "occasional", "critical",
                         ["ABS warning light"], [PROOF, DEALER], "brakes"),
    # 24V107000
    "genesis_starter": fault("Starter recall: fire risk, also when parked", "occasional", "critical",
                             ["The car doesn't start"], [PROOF, DEALER], "electrical"),
    # 23V630000, 24V282000, 24V528000
    "genesis_fuel_pump": fault("Fuel pump recall: can lose drive power", "occasional", "critical",
                               ["Loss of power", "The engine stalls"], [PROOF, DEALER], "fuel"),
    # 21V208000, 26V229000
    "genesis_fuel_pipe": fault("Fuel pipe recall: fire risk", "occasional", "critical", ["Smell of fuel"], [PROOF, DEALER], "fuel"),
    # 25V794000
    "k5_fuel_tank": fault("Fuel tank recall (2021-2024 cars): fire risk", "occasional", "critical", ["Smell of fuel"], [PROOF, DEALER], "fuel"),
    # 22V746000, 22V760000
    "hyundai_dct8": fault("8-speed dual-clutch recall (2.5 turbo): can lose drive power", "occasional", "critical",
                          ["Gearbox warning", "The car won't pull away"], [PROOF, "Drive slowly in traffic and feel for jerks"], "transmission"),
    # 14V415000, 20V705000
    "veracruz_oil": fault("Oil leak onto the alternator (recall, 3.8 V6): the engine can stall", "occasional", "major",
                          ["Battery light", "Oil on the front of the engine"], [PROOF, "Look for oil around the alternator"], "engine"),
    # 13V489000
    "genesis_brake_fluid": fault("Brake fluid recall: the ABS unit can corrode (2009-2012 cars)", "occasional", "critical",
                                 ["Weak brakes", "ABS warning light"], [PROOF, DEALER], "brakes"),
    # 23V651000, 23V652000
    "hyundai_abs_fire": fault("ABS unit recall: fire risk, park outside until it is done", "occasional", "critical",
                              ["Usually none before it fails"], [PROOF, DEALER], "brakes"),
    # 22V709000, 22V868000
    "gm_camera": fault("Rearview camera recall (cars with the surround view camera)", "occasional", "minor",
                       ["No picture, or it comes and goes"], ["Put it in reverse and watch the screen", PROOF], "driver_assist"),
    # 25V148000
    "gm_10speed_lock": fault("10-speed automatic recall: the wheels can lock while driving", "occasional", "critical",
                             ["Harsh shifts"], [PROOF, DEALER], "transmission"),
    # 14V541000
    "gm_parking_brake_drag": fault("Parking brake recall (2013-2015 cars): the rear brakes can drag and overheat", "occasional", "critical",
                                   ["Brake light on the dashboard", "Hot smell from the rear wheels"], [PROOF, DEALER], "brakes"),
    # NHTSA complaints 2016-2018 (electrical and propulsion); GM extended the warranty of the part
    "volt_becm": fault("Battery control module failure: the car limits its power", "occasional", "major",
                       ["\"Propulsion power is reduced\" message"], ["Ask whether the battery control module was replaced", "Check for warning messages after a full charge"],
                       "hybrid_ev"),
    # 18V397000
    "volt_low_charge": fault("Software recall (2013 cars): can lose drive power", "occasional", "major",
                             ["Loss of power"], [PROOF, DEALER], "hybrid_ev"),
    # 16V922000
    "envision_brake_line": fault("Brake line recall (2016 cars)", "occasional", "critical",
                                 ["Brake warning light", "Low brake fluid"], [PROOF, "Check the brake fluid level"], "brakes"),
    "northstar_head_gasket": fault("Head gasket failure: the head bolts pull out (Northstar V8)", "common", "critical",
                                   ["Coolant level drops", "Overheating"],
                                   ["Check the coolant level and look for leaks after a long drive", "Ask whether the head bolts were repaired with inserts, with the invoice"],
                                   "engine", "head_gasket"),
    # 10V240000
    "gm_heated_washer": fault("Heated washer fluid recall (2006-2009 cars): fire risk", "occasional", "critical",
                              ["Usually none before it fails"], [PROOF, DEALER], "electrical"),
    # 12V406000, 13V248000
    "gm_door_switch": fault("Driver's door switch recall (2005-2007 cars): fire risk, also when parked", "occasional", "critical",
                            ["Windows or locks that work on and off"], ["Try every window and lock button", PROOF], "electrical"),
    # 09V116000, 15V701000
    "gm_38_oil_fire": fault("Oil leak recall (3.8 V6): engine fire risk", "occasional", "critical",
                            ["Smell of burning oil"], [PROOF, "Look for oil on the engine and the exhaust"], "engine", "oil_leak_minor"),
    # 03V527000
    "gm_steering_bearing": fault("Steering rack bearing recall (1996-1998 cars)", "occasional", "major",
                                 ["Steering gets heavy when turning left"], [PROOF, "Turn the wheel fully both ways"], "steering"),
    "saturn_oil": fault("High oil use (1.9)", "common", "major",
                        ["Oil level drops between services", "Blue smoke"], ["Check the oil level before the test drive", "Ask how much oil it uses"],
                        "engine", "oil_consumption_repair"),
    # 23V342000 and its repeats
    "ford_camera": fault("Rearview camera recalls (360-degree camera)", "occasional", "minor",
                         ["No picture, or it comes and goes"], ["Put it in reverse and watch the screen", PROOF], "driver_assist"),
    # 20V788000
    "ford_engine_mount": fault("Engine mount recall (2020-2021 cars): can lose drive power", "occasional", "major",
                               ["Clunk or shaking when pulling away"], [PROOF, DEALER], "engine"),
    # 23V626000, 25V349000
    "ford_phev_battery": fault("Plug-in hybrid battery recall: fire risk", "occasional", "critical",
                               ["Usually none before it fails"], [PROOF, DEALER], "hybrid_ev"),
    # 19V077000
    "continental_door": fault("Door latch recall (2017-2019 cars): a door can open while driving", "occasional", "critical",
                              ["Door open warning"], ["Open and close every door a few times", PROOF], "structure"),
    # 19V076000, 26V777000
    "ford_blank_cluster": fault("Recall: the instrument panel can go blank (2019 cars)", "occasional", "major",
                                ["No speed or warning lights after starting"], ["Start it several times and watch the display", PROOF], "electrical"),
    "ford_air_springs": fault("Air springs leak: the car sits low at the back", "common", "major",
                              ["Sitting low after a night parked", "Compressor running often"],
                              ["Look at the height before the engine is started", "Ask whether it was changed to normal springs"], "suspension", "shocks_struts_pair"),
    "ford_38_head_gasket": fault("Head gasket failure (3.8 V6, to about 1995)", "common", "critical",
                                 ["Coolant level drops", "Overheating"], ["Look under the oil cap and in the coolant tank for milky residue", "Ask whether the head gaskets were replaced"],
                                 "engine", "head_gasket"),
    # 99V028000, 99V029000
    "aerostar_wiring": fault("Wiring recalls (1992-1997 cars): fire risk", "occasional", "critical",
                             ["Fuel gauge that jumps", "Electrics that cut out"], [PROOF, DEALER], "electrical"),
    # 97V204000
    "aerostar_awd": fault("All-wheel-drive gearbox recall: the driveshaft can come loose", "occasional", "critical",
                          ["Vibration at speed"], [PROOF, "Look for oil under the gearbox"], "transmission"),
    # NHTSA complaints for the 2004 Monterey: 203 of 283 about the gearbox
    "freestar_converter": fault("Automatic gearbox failure (4.2 V6): can lose drive power", "common", "critical",
                                ["Slipping, or no drive"], ["Drive it until it is fully warm and feel for slipping", "Ask whether the gearbox or torque converter was replaced"],
                                "transmission", "transmission_replacement"),
    # 15V421000
    "h3_heater_fan": fault("Heater fan recall: fire risk", "occasional", "critical",
                           ["The fan works on some speeds only"], ["Try every fan speed", PROOF], "climate"),
    "gm_atlas_valve_seats": fault("Worn valve seats (3.5 five-cylinder, to about 2007)", "occasional", "major",
                                  ["Misfire at idle", "Check-engine light"], ["Ask for a compression test", "Ask whether the cylinder head was replaced"], "engine"),
    # 10V436000
    "rodeo_rust": fault("Rust at the rear suspension mounts (recall, 1998-2002 cars)", "common", "critical",
                        ["Clunk from the rear", "The rear of the car moves sideways"], ["Have the frame checked on a lift", PROOF], "structure", "frame_damage"),
    # 24V470000
    "infiniti_driveshaft": fault("Driveshaft recall (rear-wheel drive): it can break", "occasional", "critical",
                                 ["Vibration when pulling away"], [PROOF, DEALER], "transmission"),
    # 26V230000
    "cube_air_bag": fault("Driver's air bag recall (2009-2010 cars)", "occasional", "critical",
                          ["None: it only shows in a crash"], [PROOF, DEALER], "airbags"),
    # 23V657000, 24V391000, 24V560000
    "ariya_power": fault("Recalls: can lose drive power (2023 cars)", "occasional", "critical",
                         ["Power warning while driving"], [PROOF, DEALER], "hybrid_ev"),
    # 14V811000
    "kizashi_shift": fault("Gear selector recall: it can leave Park without the brake pedal", "occasional", "major",
                           ["The selector moves without pressing the brake"], ["Try it with the engine on and the parking brake set", PROOF], "transmission"),
    # 25V859000
    "ilx_brake": fault("Brake master cylinder recall (2016-2020 cars)", "occasional", "critical",
                       ["Soft brake pedal"], ["Hold the brake pedal down: it must not sink", PROOF], "brakes"),
    # 13V622000
    "rlx_arm": fault("Rear suspension bolt recall (2014 cars)", "occasional", "critical", ["Clunk from the rear"], [PROOF, DEALER], "suspension"),
    # 04V176000; NHTSA complaints for the 2001 CL: 208 of 274 about the gearbox
    "honda_v6_auto": fault("Automatic gearbox failure (V6, to about 2003)", "common", "critical",
                           ["Slipping or flaring between gears", "Jerks in slow traffic"],
                           ["Drive it until it is fully warm and feel for slipping", "Ask whether the gearbox was replaced, with the invoice"], "transmission", "transmission_replacement"),
    "s_tensioner": fault("Timing chain tensioner rattle", "common", "minor",
                         ["Rattle at idle when cold"], ["Listen at a cold start", "Ask whether the tensioner was replaced"], "engine"),
    "s_oil": fault("High oil use: easy to run low at high revs", "occasional", "major",
                   ["Oil level drops between services"], ["Check the oil level before the test drive", "Ask how much oil it uses"], "engine", "oil_consumption_repair"),
    # 13V246000
    "s_brake_booster": fault("Brake booster recall (2006-2007 cars)", "occasional", "major", ["Hard brake pedal"], [PROOF, DEALER], "brakes"),
    # 22V541000, 23V295000, 25V395000, 25V470000
    "bmw_ev_battery": fault("Battery and drive software recalls: can lose drive power", "occasional", "critical",
                            ["Power warning while driving"], [PROOF, DEALER], "hybrid_ev"),
    # KBA 13 Feb 2025 (EQA/EQB, high-voltage battery) and KBA 16136R (Feb 2026, battery replaced); NHTSA 25V050000, 25V894000
    "eqa_battery": fault("Battery recall (cars built 2021-2024): fire risk", "occasional", "critical",
                         ["Usually none before it fails"],
                         ["Ask for proof that the recall was done", "Ask whether the battery was replaced: until then the advice was to charge to 80% only"], "hybrid_ev"),
    # 24V477000, 25V280000, 25V615000; 410 NHTSA complaints for 2021-2023
    "polestar_camera": fault("Rearview camera recalls: no picture in reverse", "common", "minor",
                             ["Black screen when reversing"], ["Put it in reverse several times and watch the screen", PROOF], "driver_assist"),
    # 21V110000
    "polestar_becm": fault("Battery control recall (2021-2022 cars): can lose drive power", "occasional", "critical",
                           ["Power warning while driving"], [PROOF, DEALER], "hybrid_ev"),
    # 22V744000, 26V003000
    "rivian_suspension": fault("Suspension bolt recalls: loss of control", "occasional", "critical",
                               ["Clunks, or the car wanders"], [PROOF, DEALER], "suspension"),
    # 24V228000, 24V229000, 24V726000
    "etron_gt_battery": fault("Battery recall (2022-2024 cars): fire risk", "occasional", "critical",
                              ["Usually none before it fails"], [PROOF, DEALER], "hybrid_ev"),
    # 24V465000
    "etron_gt_brake_hose": fault("Front brake hose recall (2022-2024 cars)", "occasional", "critical",
                                 ["Brake warning light", "Long brake pedal"], [PROOF, DEALER], "brakes"),
    # 17V046000
    "maserati_seat_wiring": fault("Front seat wiring recall (2014-2017 cars): fire risk", "occasional", "critical",
                                  ["The seat stops moving"], [PROOF, DEALER], "electrical"),
    # 16V264000
    "maserati_tie_rod": fault("Rear suspension bolt recall (2014-2016 cars)", "occasional", "critical", ["Clunk from the rear"], [PROOF, DEALER], "suspension"),
    "maserati_duoselect": fault("Automated DuoSelect gearbox: fast clutch wear (to about 2007)", "common", "major",
                                ["Slow, jerky shifts"], ["Ask for the clutch wear figure from a specialist", "Ask when the clutch was replaced"], "transmission", "clutch"),
    # Fisker Group filed for bankruptcy in June 2024
    "fisker_bankrupt": fault("The maker went bankrupt in 2024: parts, software and recall repairs are hard to get", "common", "major",
                             ["Repairs that wait for parts"], ["Ask who repairs it and where the parts come from", "Check that every function and warning light works"], None),
    # 24V404000, 24V499000, 24V865000
    "fisker_power": fault("Recalls: can lose drive power or roll away", "occasional", "critical",
                          ["Power warning while driving"], [PROOF, "Always use the parking brake"], "hybrid_ev"),
    "ssangyong_xdi": fault("Injector and fuel pump wear (Delphi system)", "occasional", "major",
                           ["Hard to start", "Smoke or loss of power"], ["Start it fully cold", "Ask whether the injectors were tested or replaced"], "fuel", "fuel_injectors"),
    "lada_18_oil": fault("High oil use (1.8)", "occasional", "major",
                         ["Oil level drops between services"], ["Check the oil level before the test drive", "Ask how much oil it uses"], "engine", "oil_consumption_repair"),
    "bmw_m_rod_bearings": fault("Rod bearing wear: replace them in time or the engine fails", "common", "critical",
                                ["Knocking from the engine", "Metal in the oil"], ["Ask whether the rod bearings were replaced, with the invoice", "Ask for an oil analysis"],
                                "engine", "engine_replacement"),
    "bmw_m_throttle": fault("Throttle actuator failure", "common", "major",
                            ["Reduced power message", "Check-engine light"], ["Ask whether the throttle actuators were replaced"], "engine", "throttle_body"),
    "bmw_smg": fault("SMG automated gearbox: hydraulic pump failure", "common", "major",
                     ["Gearbox warning", "It won't go into gear"], ["Shift through every gear, warm and cold", "Ask whether the pump was replaced"], "transmission", "transmission_repair"),
    "bmw_s55_crank_hub": fault("Crank hub can slip on tuned engines", "occasional", "critical",
                               ["Rough running after hard driving"], ["Ask whether the engine was tuned", "Ask whether the crank hub was upgraded"], "engine", "engine_replacement"),
    "audi_42_chain": fault("Timing chain and guide wear at the back of the engine (4.2 V8)", "common", "critical",
                           ["Rattle at a cold start"], ["Listen at a cold start", "Ask whether the chains were replaced: the engine has to come out"], "engine", "timing_chain"),
    "audi_27_turbo": fault("Turbo failure (2.7 twin-turbo)", "common", "major",
                           ["Loss of power", "Blue smoke"], ["Listen for whining under load", "Ask whether both turbos were replaced"], "engine", "turbo"),
    "audi_40_turbo": fault("Turbo failure from a clogged oil strainer (4.0 V8, to about 2017)", "occasional", "critical",
                           ["Loss of power", "Smoke"], ["Ask whether the oil strainer was replaced", "Ask for the oil change history"], "engine", "turbo"),
    "audi_drc": fault("Leaking adaptive dampers (DRC)", "common", "major",
                      ["Knocks over bumps", "Oil on the dampers"], ["Look for oil on the dampers", "Ask whether they were replaced"], "suspension", "shocks_struts_pair"),
    "audi_v_carbon": fault("Carbon build-up on the intake valves (4.2/5.2 FSI): loss of power", "common", "major",
                           ["Weak pull at high revs", "Rough cold start"], ["Ask when the intake was last cleaned"], "engine", "intake_carbon_cleaning"),
    # The recalls that name the car: see TAKATA_YEARS in generations_classic.py
    "takata_air_bag": fault("Takata air bag recall: the air bag can explode in a crash", "occasional", "critical",
                            ["None: it only shows in a crash"],
                            ["Ask a dealer to check the VIN for open air bag recalls: the repair is free", FREE], "airbags"),
    # Stellantis, June 2025: stop-drive for the Citroën C3 (2nd gen) and DS 3 (1st gen) built 2009-2019 with Takata air bags
    "takata_stop_drive": fault("Takata air bag recall: cars that weren't repaired must not be driven", "common", "critical",
                               ["None: it only shows in a crash"],
                               ["Check the VIN on Citroën's recall page before you go: the repair is free", FREE], "airbags"),
}

# Extra names for lines written elsewhere: "Make | first car~generation~" -> names added to that line.
NAMES_REST = {
    "Chevrolet | Trailblazer~1st gen~": "GMC:Envoy~2nd gen~2001-2009, Buick:Rainier~2003-2007~2003-2007, Oldsmobile:Bravada~3rd gen~2001-2004^1, Isuzu:Ascender~2002-2008~2002-2008, Saab:9-7X~2004-2009~2004-2009",
    "Chevrolet | Cobalt~": "Pontiac:G5~2006-2010~2006-2010",
    "Chevrolet | Venture~": "Pontiac:Trans Sport~1989-1998~1989-1998, Chevrolet:Lumina APV~1989-1996~1989-1996",
    "Chevrolet | Uplander~": "Buick:Terraza~2004-2007~2004-2007, Saturn:Relay~2004-2007~2004-2007, Pontiac:Montana SV6~2004-2009~2004-2009",
    "Chevrolet | S-10~": "GMC:Sonoma~1st / 2nd gen~1990-2004",
    "Chevrolet | Astro~": "GMC:Safari~1985-2005~1985-2005",
    "Chevrolet | Silverado 2500HD~1st gen~": "Chevrolet:Silverado 3500~1st gen~2000-2007, GMC:Sierra 3500~1st gen~2000-2007",
    "Chevrolet | Silverado 2500HD~2nd / 3rd gen~": "Chevrolet:Silverado 3500HD~2nd / 3rd gen~2007-2019, GMC:Sierra 3500HD~2nd / 3rd gen~2007-2019",
    "Chevrolet | Silverado 2500HD~4th gen~": "Chevrolet:Silverado 3500HD~4th gen~2019-2026, GMC:Sierra 3500HD~4th gen~2019-2026",
    "Chevrolet | Bolt EV~": "Opel:Ampera-e~2017-2019~2017-2019",
    "Ford | F-250 Super Duty~1st / 2nd gen~": "F-350 Super Duty~1st / 2nd gen~1999-2007",
    "Ford | F-250 Super Duty~3rd gen~": "F-350 Super Duty~3rd gen~2007-2016",
    "Ford | F-250 Super Duty~4th / 5th gen~": "F-350 Super Duty~4th / 5th gen~2016-2026",
    "Ford | Contour~": "Mercury:Mystique~1994-2000~1994-2000",
    "Chrysler | Town & Country~3rd / 4th gen~": "Dodge:Caravan~3rd / 4th gen~1995-2007",
    "Chrysler | Town & Country~1st / 2nd gen~": "Dodge:Caravan~1st / 2nd gen~1984-1995",
    "Chrysler | Town & Country~5th gen~": "Lancia:Voyager~2011-2015~2011-2015^23",
    "Chrysler | 300~1st gen~": "Chrysler:300C~1st gen~2004-2010",
    "Land Rover | Discovery~3 / 4~": "LR3~2004-2009~2004-2009^1, LR4~2009-2016~2009-2016^1",
    "Land Rover | Freelander~2nd gen~": "LR2~2006-2015~2006-2015^1",
    "Mercedes-Benz | Vito~W447~": "EQV~W447~2020-2026^4, eVito~W447~2018-2026^4",
    "Nissan | NV200~": "e-NV200~2014-2021~2014-2021^3, Evalia~2010-2018~2010-2018^12",
    "Nissan | Navara~D22~": "NP300~D22~2008-2015^2, Pick-Up~D22~1998-2008^2",
    "Nissan | Primera~P10 / P11~": "Infiniti:G20~P10 / P11~1990-2002^1",
    "Nissan | Maxima~J30 / A32 / A33~": "Nissan:Maxima QX~A32 / A33~1994-2004, Infiniti:I30~A32 / A33~1995-2001, Infiniti:I35~2001-2004~2001-2004",
    "Opel / Vauxhall | Vivaro~B~": "Nissan:NV300~2016-2021~2016-2021, Fiat:Talento~2016-2020~2016-2020",
    "Renault | Master~3rd gen~": "Nissan:NV400~2011-2021~2011-2021",
    "Volkswagen | Crafter~2nd gen~": "MAN:TGE~2017-2026~2017-2026",
    "Volkswagen | Jetta~Mk5~": "Rabbit~Mk5~2006-2009^3",
    "Daewoo | Leganza~V100~": "Daewoo:Rezzo~2000-2004~2000-2004, Chevrolet:Rezzo~2004-2008~2004-2008, Chevrolet:Tacuma~2004-2008~2004-2008",
    "Suzuki | Liana~": "Suzuki:Aerio~2001-2007~2001-2007^1",
    "Suzuki | Baleno~EG~": "Suzuki:Esteem~1995-2002~1995-2002^1",
    "Suzuki | Grand Vitara~FT / GT~": "Suzuki:XL-7~1st gen~1998-2006^23, Chevrolet:Tracker~2nd gen~1998-2004^12",
    "Hyundai | XG~": "Hyundai:Grandeur~XG~1998-2005, Kia:Amanti~2003-2009~2003-2009^1",
    "Hyundai | Azera~TG~": "Grandeur~TG~2005-2011",
    "Hyundai | Coupe~RD / GK~": "Tiburon~RD / GK~1996-2008",
    "Kia | Cerato~LD~": "Spectra~2nd gen~2003-2009^1",
    "Subaru | Impreza~GD / GG~": "Saab:9-2X~2004-2006~2004-2006",
    "Isuzu | Trooper~2nd gen~": "Opel:Monterey~1992-1999~1992-1999^13, Vauxhall:Monterey~1994-1999~1994-1999^13, Acura:SLX~1995-1999~1995-1999^1",
    "Honda | Odyssey~1st gen (US)~": "Isuzu:Oasis~1995-1999~1995-1999",
    "Mitsubishi | L200~3rd gen~": "Montero Sport~1st gen~1996-2004^1",
}

# Extra names on pages of the other data files (see ALSO in generations_more.py).
ALSO_REST = {
    "citroen_c4_1": [("Citroën", "Grand C4 Picasso", "1st gen", 2006, 2013, None)],
    "citroen_c4_2": [("Citroën", "Grand C4 Picasso", "2nd gen", 2013, 2018, None)],
    "bmw_x1_f48": [("BMW", "2 Series Gran Tourer", "F46", 2015, 2021, ["b38", "b48", "b47"])],
    "toyota_prius_plus": [("Toyota", "Prius v", "ZVW41", 2011, 2017, None)],
    "renault_kangoo_2": [("Nissan", "NV250", "", 2019, 2021, ["dci15"])],
    "vw_golf_mk5": [("Volkswagen", "GTI", "Mk5", 2006, 2009, ["tfsi20"])],
    "vw_golf_mk6": [("Volkswagen", "GTI", "Mk6", 2009, 2014, ["tsi20"])],
    "vw_golf_mk7": [("Volkswagen", "GTI", "Mk7", 2014, 2021, ["tsi20"])],
    "vw_golf_mk8": [("Volkswagen", "GTI", "Mk8", 2021, 2026, ["tsi20"])],
}

# Years a name wasn't sold between two generations.
NOT_SOLD_REST = {
    ("Chevrolet", "Blazer"): [2006, 2017], ("Lincoln", "Aviator"): [2006, 2018], ("Lincoln", "Continental"): [2003, 2015],
    ("Acura", "ZDX"): [2014, 2023], ("Acura", "NSX"): [2006, 2015], ("Honda", "NSX"): [2006, 2015], ("Toyota", "Urban Cruiser"): [2015, 2024],
    ("Ford", "Thunderbird"): [1998, 2000], ("Isuzu", "Amigo"): [1995, 1997], ("Honda", "Civic Type R"): [2012, 2014],
}

# Last (or first and last) year sold.
YEARS_REST = {
    ("Acura", "ZDX"): [2009, 2025], ("Cadillac", "XT6"): 2025, ("DS", "DS 9"): 2025, ("Ford", "F-150 Lightning"): 2025, ("Great Wall", "Steed"): 2018,
    ("Great Wall", "Wingle"): 2018, ("Hyundai", "i30 N"): 2024, ("Maserati", "Levante"): 2024, ("Maserati", "Quattroporte"): 2024, ("Mazda", "MX-30"): 2025,
    ("Mercedes-Benz", "EQC"): 2023, ("MG", "MG ZS EV"): 2024, ("Subaru", "Trezia"): 2015, ("Isuzu", "Rodeo"): 2004, ("Oldsmobile", "Cutlass"): [1996, 1999],
    ("Honda", "Civic Type R"): [2001, None], ("SsangYong", "Tivoli"): 2023, ("SsangYong", "Korando"): 2023, ("SsangYong", "Torres"): 2023,
    ("SsangYong", "Rexton"): 2023, ("SsangYong", "Musso"): 2023, ("SsangYong", "Actyon"): [2005, 2017],
}

# Known problems added to pages written elsewhere: page id -> (code, years or None, models or None).
FAULTS_REST = {
    # 03V527000, 09V116000, 15V701000
    "chevrolet_impala_8th_9th_gen_c": [("gmoilfire", [2000, 2004], None)],
    "chevrolet_monte_carlo_5th_gen_c": [("gmsteer", [1997, 1998], None), ("gmoilfire", [1998, 1999], None)],
    "pontiac_grand_prix_1996_c": [("gmoilfire", [1997, 2004], None)],
    # 12V406000, 13V248000
    "chevrolet_trailblazer_1st_gen_c": [("gmdoor", [2005, 2007], None)],
    # 10V240000
    "buick_lucerne_2005_c": [("gmwasher", [2006, 2009], ["Lucerne"])],
    # 25V148000
    "chevrolet_camaro_6th_gen_c": [("gmtenlock", [2020, 2022], None)],
}

# Takata air bags that can explode: (make, model) -> build or model years. Official data only: NHTSA recalls (US) and the
# UK government's recall list (DVSA, check-vehicle-recalls.service.gov.uk, read 2026-12-22), both ranges joined.
TAKATA = {
    "Acura": {"CL": [(1999, 2003)], "ILX": [(2013, 2016)], "MDX": [(2001, 2006)], "RDX": [(2007, 2016)], "RL": [(1999, 2012)], "TL": [(1999, 2014)],
              "TSX": [(2009, 2014)], "ZDX": [(2010, 2013)]},
    "Audi": {"A3": [(2005, 2013)], "A4": [(1997, 1999), (2004, 2009)], "A5": [(2009, 2012)], "A6": [(1997, 1999), (2004, 2011)], "A8": [(1997, 1999)],
             "Cabriolet": [(1997, 1999)], "Q5": [(2008, 2012)], "TT": [(1997, 1999), (2014, 2017)], "R8": [(2014, 2017)], "S4": [(2005, 2009)],
             "S6": [(2007, 2011)], "RS4": [(2007, 2008)]},
    "BMW": {"1 Series": [(2004, 2017)], "2 Series": [(2013, 2017)], "2 Series Active Tourer": [(2014, 2017)], "2 Series Gran Tourer": [(2014, 2017)],
            "3 Series": [(1997, 2017)], "3 Series GT": [(2013, 2017)], "4 Series": [(2013, 2017)], "5 Series": [(2000, 2006), (2013, 2017)],
            "5 Series GT": [(2013, 2017)], "6 Series": [(2012, 2017)], "M2": [(2015, 2017)], "M3": [(2000, 2017)], "M4": [(2013, 2017)],
            "X1": [(2009, 2017)], "X3": [(2005, 2010), (2016, 2017)], "X4": [(2016, 2017)], "X5": [(1999, 2003), (2006, 2017)], "X6": [(2007, 2017)]},
    "Cadillac": {"BLS": [(2006, 2008)], "Escalade": [(2007, 2014)]},
    "Chevrolet": {"Aveo": [(2011, 2015)], "Cruze": [(2008, 2017)], "Orlando": [(2010, 2016)], "Trax": [(2013, 2018)], "Silverado 1500": [(2007, 2013)],
                  "Silverado 2500HD": [(2007, 2014)], "Silverado 3500HD": [(2007, 2014)], "Tahoe": [(2007, 2014)], "Suburban": [(2007, 2014)],
                  "Avalanche": [(2007, 2013)]},
    "Chrysler": {"300": [(2005, 2015)], "300C": [(2004, 2013)], "Aspen": [(2007, 2009)], "Crossfire": [(2007, 2008)]},
    "Citroën": {"C4": [(2010, 2018)], "DS5": [(2010, 2015)], "C-Zero": [(2010, 2016)]},
    "Dodge": {"Challenger": [(2008, 2014)], "Charger": [(2006, 2015)], "Dakota": [(2005, 2011)], "Durango": [(2004, 2009)], "Magnum": [(2005, 2008)],
              "Ram 1500": [(2003, 2008)], "Ram 2500": [(2003, 2009)], "Ram 3500": [(2003, 2010)]},
    "Ford": {"Edge": [(2007, 2010), (2015, 2017)], "Fusion": [(2006, 2012)], "Mustang": [(2005, 2014)], "Ranger": [(2004, 2011)], "Galaxy": [(2006, 2017)],
             "S-Max": [(2006, 2017)], "Mondeo": [(2007, 2017)]},
    "GMC": {"Sierra 1500": [(2007, 2013)], "Sierra 2500HD": [(2007, 2014)], "Sierra 3500HD": [(2007, 2014)], "Yukon": [(2007, 2014)]},
    "Honda": {"Accord": [(1999, 2015)], "Civic": [(1999, 2015)], "CR-V": [(1999, 2015)], "Crosstour": [(2010, 2015)], "CR-Z": [(2011, 2015)],
              "Element": [(2003, 2011)], "Fit": [(2007, 2013)], "FR-V": [(2004, 2009)], "Insight": [(2009, 2014)], "Jazz": [(2001, 2015)],
              "Legend": [(2004, 2012)], "Odyssey": [(1999, 2004)], "Pilot": [(2003, 2015)], "Ridgeline": [(2006, 2014)], "Stream": [(2000, 2006)]},
    "Infiniti": {"FX": [(2003, 2008)], "I30": [(2001, 2001)], "I35": [(2001, 2004)], "M": [(2006, 2010)], "QX4": [(2002, 2003)]},
    "Jaguar": {"XF": [(2009, 2015)]},
    "Jeep": {"Wrangler": [(2007, 2016)]},
    "Land Rover": {"Range Rover": [(2007, 2012)]},
    "Lexus": {"ES": [(2007, 2012)], "GX": [(2010, 2017)], "IS": [(2006, 2013)], "SC": [(2001, 2010)]},
    "Lincoln": {"MKX": [(2007, 2010)], "MKZ": [(2006, 2012)], "Zephyr": [(2006, 2006)]},
    "Mazda": {"B-Series": [(2004, 2009)], "BT-50": [(2004, 2011)], "CX-7": [(2007, 2012)], "CX-9": [(2007, 2015)], "Mazda2": [(2007, 2014)],
              "Mazda6": [(2002, 2013)], "MPV": [(2004, 2006)], "RX-8": [(2003, 2011)], "Xedos 6": [(1996, 1999)], "Xedos 9": [(1996, 1999)]},
    "Mercedes-Benz": {"C-Class": [(2004, 2014)], "E-Class": [(2010, 2017)], "GLK": [(2008, 2015)], "SLK": [(2007, 2011)], "SLS AMG": [(2011, 2015)],
                      "Sprinter": [(2006, 2018)], "Vito": [(2003, 2014)], "Viano": [(2003, 2014)]},
    "Mercury": {"Milan": [(2006, 2011)]},
    "Mitsubishi": {"i-MiEV": [(2009, 2017)], "L200": [(2005, 2015)], "Lancer": [(2003, 2008)], "Pajero": [(2006, 2012)], "Raider": [(2006, 2009)]},
    "Nissan": {"Almera": [(2001, 2006)], "Almera Tino": [(2001, 2005)], "Maxima": [(2001, 2003)], "Navara": [(2001, 2012)], "Note": [(2005, 2013)],
               "Pathfinder": [(2002, 2004)], "Patrol": [(2001, 2012)], "Sentra": [(2002, 2006)], "Terrano": [(2003, 2006)], "Tiida": [(2007, 2014)],
               "Versa": [(2007, 2012)], "X-Trail": [(2000, 2012)]},
    "Opel / Vauxhall": {"Astra": [(2005, 2018)], "Cascada": [(2012, 2018)], "Meriva": [(2010, 2017)], "Mokka": [(2012, 2018)], "Signum": [(2005, 2008)],
                        "Vectra": [(2003, 2008)], "Zafira": [(2011, 2016)]},
    "Peugeot": {"iOn": [(2010, 2016)]},
    "Pontiac": {"Vibe": [(2003, 2010)]},
    "Saab": {"9-2X": [(2005, 2006)], "9-3": [(2006, 2011)], "9-5": [(2006, 2009)]},
    "Saturn": {"Astra": [(2008, 2009)]},
    "Scion": {"xB": [(2008, 2015)]},
    "Seat": {"Alhambra": [(2010, 2017)], "Altea": [(2008, 2015)], "Altea XL": [(2008, 2015)], "Ateca": [(2016, 2017)], "Exeo": [(2009, 2013)],
             "Ibiza": [(2015, 2017)], "Leon": [(2008, 2017)], "Toledo": [(2012, 2017)]},
    "Skoda": {"Citigo": [(2012, 2016)], "Fabia": [(2013, 2017)], "Octavia": [(2013, 2017)], "Rapid": [(2012, 2017)], "Roomster": [(2013, 2013)],
              "Superb": [(2013, 2017)], "Yeti": [(2014, 2016)]},
    "Subaru": {"Baja": [(2003, 2006)], "Forester": [(2009, 2013)], "Impreza": [(2004, 2011)], "Legacy": [(2003, 2014)], "Outback": [(2003, 2014)],
               "Tribeca": [(2006, 2014)], "WRX": [(2012, 2014)]},
    "Suzuki": {"Grand Vitara": [(1998, 1999)]},
    "Tesla": {"Model S": [(2012, 2016)]},
    "Toyota": {"4Runner": [(2010, 2017)], "Auris": [(2006, 2012)], "Avensis": [(2001, 2007)], "Avensis Verso": [(2001, 2007)], "Celica": [(1997, 1999)],
               "Corolla": [(2000, 2013)], "Hilux": [(2003, 2015)], "Matrix": [(2003, 2013)], "RAV4": [(1997, 2000), (2003, 2005)], "Sequoia": [(2002, 2007)],
               "Sienna": [(2011, 2014)], "Starlet": [(1997, 1998)], "Supra": [(1997, 1998)], "Tundra": [(2003, 2006)], "Yaris": [(1998, 2012)]},
    "Volkswagen": {"Beetle": [(2011, 2018)], "CC": [(2007, 2016)], "Passat CC": [(2007, 2016)], "Crafter": [(2005, 2016)], "Eos": [(2008, 2015)],
                   "Fox": [(2006, 2011)], "Golf": [(2008, 2014)], "Golf Variant": [(2008, 2013)], "Golf Plus": [(2008, 2013)], "Passat": [(2004, 2017)],
                   "Polo": [(2006, 2017)], "Sharan": [(2010, 2015)], "Tiguan": [(2014, 2017)], "Transporter": [(2007, 2015)], "up!": [(2011, 2016)]},
}

# The cars that must not be driven until they are repaired (Stellantis, June 2025): page id -> years built.
TAKATA_STOP = {"citroen_c3_2": [2009, 2019]}
# Pages of another generation that was sold in the same years: the recall isn't about them.
TAKATA_SKIP = {
    "nissan_note_e12_c", "nissan_armada_2nd_gen_y62_c", "toyota_corolla_e100_e110_c", "toyota_corolla_e170", "toyota_yaris_xp130", "chevrolet_cruze_2",
    "ford_fiesta_6",  # the European Fusion, not the US one
    "mb_e_w213", "opel_astra_k", "opel_zafira_b", "vw_golf_mk5", "vw_golf_mk7", "vw_passat_b5", "vw_passat_b8", "vw_tiguan_2", "audi_a3_8v",
    "audi_a4_b8", "audi_s4_b8_c", "mitsubishi_l200_3rd_gen_c", "mitsubishi_asx_lancer", "mazda_6_gj",
}

LINES_REST = """
# ---- Hyundai, Kia, Genesis ----
Hyundai | Palisade~1st gen (LX2)~2018-2025 | suv | 3.8 V6 (291-295 hp)~g; 2.2 diesel (200 hp)~d | palwiper@1:2020-2023,buckle:2020-2025,v6spring@1:2024-2024 | roomy
Kia | Telluride~1st gen~2019-2026 | suv | 3.8 V6 (291 hp)~g | tellshaft:2020-2024,tellseat:2020-2024,v6spring:2024-2024 | roomy
Kia | Seltos~SP2~2019-2026 | suv | 1.4/1.6 turbo (140-198 hp)~g; 2.0 (146-149 hp)~g; 1.6 diesel (136 hp)~d | rings@2:2021-2023 | prac
Kia | Stinger~CK~2017-2023 | hatchback | 2.0/2.5 turbo (245-304 hp)~g; 3.3 turbo V6 (365-370 hp)~g; 2.2 diesel (200 hp)~d | pipe33@2,stingerpump@1,2:2018-2021 | drive,rwd
Kia | K5~DL3~2020-2026 | sedan | 1.6 turbo (180 hp)~g; 2.5 (191 hp)~g; 2.5 turbo GT (290 hp)~g | k5tank:2021-2024,dct8@3:2021-2023 | comf
Kia | Stonic~YB~2017-2026 | suv | 1.2/1.4 (79-100 hp)~g; 1.0 T-GDI (100-120 hp)~g; 1.6 CRDi (110-136 hp)~d | |
Kia | Cadenza~2010-2020~2010-2020 | sedan | 3.3 V6 (290-293 hp)~g | |
Kia | K900~1st gen~2014-2018 | sedan | 3.8 V6 (311-315 hp)~g; 5.0 V8 (420 hp)~g | |
Kia | K900~2nd gen~2018-2020 | sedan | 3.3 turbo V6 (365 hp)~g | pipe33:2019-2020 | comf
Kia | Mohave~HM~2008-2019, Borrego~2008-2011~2008-2011^12 | suv | 3.8 V6 (274-276 hp)~g; 4.6 V8 (337 hp)~g; 3.0 V6 diesel (250-260 hp)~d | hyabs@1,2:2010-2011 | tough,roomy
Kia | Spectra~1st gen~2000-2004 | sedan,hatchback | 1.8 (125 hp)~g | belt | cheap
Kia | Pregio~1995-2006~1995-2006 | van | 2.5/2.7 D/TD (80-94 hp)~d | rustvan,belt | cheap
Kia | Joice~2000-2003~2000-2003 | mpv | 2.0 (120-139 hp)~g | belt | cheap
Kia | Retona~1998-2003~1998-2003 | suv | 2.0 (128 hp)~g; 2.0 TD (83 hp)~d | rust2,belt | 4x4,simple
Hyundai | Genesis~1st gen (BH)~2008-2014 | sedan | 3.8 V6 (290-333 hp)~g; 4.6/5.0 V8 (375-429 hp)~g | genbrake:2009-2012 | comf,rwd
Hyundai | Genesis~2nd gen (DH)~2014-2016^12, Genesis:G80~1st gen~2016-2020 | sedan | 3.8 V6 (311-315 hp)~g; 5.0 V8 (420-425 hp)~g; 3.3 turbo V6 (365-370 hp)~g; 2.2 diesel (200-210 hp)~d | genabs:2015-2020,genstarter:2015-2019,pipe33@3:2018-2020 | comf,rwd
Hyundai | Genesis Coupe~2008-2016~2008-2016 | coupe | 2.0 turbo (210-274 hp)~g; 3.8 V6 (303-348 hp)~g | hyabs:2011-2015 | fun
Hyundai | Equus~2nd gen~2009-2016 | sedan | 3.8 V6 (290-333 hp)~g; 4.6/5.0 V8 (385-429 hp)~g | |
Hyundai | Veracruz~2006-2012~2006-2012, ix55~2008-2012~2008-2012 | suv | 3.8 V6 (260-264 hp)~g; 3.0 V6 diesel (235-240 hp)~d | veraoil@1:2007-2012,hyabs@1:2010-2012 | roomy
Hyundai | Santa Cruz~2021-2026~2021-2026 | pickup | 2.5 (191 hp)~g; 2.5 turbo (281 hp)~g | dct8@2:2022-2022 | prac
Hyundai | Venue~2019-2026~2019-2026 | suv | 1.6 (121-123 hp)~g; 1.0 turbo (120 hp)~g; 1.2 (83 hp)~g | |
Hyundai | i30 N~PD~2017-2024 | hatchback | 2.0 turbo (250-280 hp)~g | |
Hyundai | Entourage~2006-2009~2006-2009 | mpv | 3.8 V6 (242-250 hp)~g | |
Hyundai | Excel~1989-1994~1989-1994, S-Coupe~1990-1995~1990-1995 | hatchback,sedan,coupe | 1.3/1.5 (68-116 hp)~g | belt,rust2 | cheap,simple
Hyundai | H100~1993-2009~1993-2009 | van,mpv | 2.4 (110-122 hp)~g; 2.5 D/TD (73-100 hp)~d | rustvan,belt | cheap,tough
Hyundai | H350~2015-2021~2015-2021 | van | 2.5 CRDi (150-170 hp)~d | |
Genesis | G70~IK~2017-2026 | sedan,estate | 2.0/2.5 turbo (244-304 hp)~g; 3.3 turbo V6 (365-370 hp)~g; 2.2 diesel (200 hp)~d | pipe33@2:2019-2022,genstarter:2019-2019,genabs:2019-2021,genpump:2019-2023 | rwd
Genesis | G80~2nd gen (RG3)~2020-2026 | sedan | 2.5 turbo (300-304 hp)~g; 3.5 turbo V6 (375-380 hp)~g; 2.2 diesel (210 hp)~d; Electric (365-370 hp)~e | genpump@1,2:2021-2023,genpipe@1,2:2021-2025 | comf
Genesis | G90~1st gen~2016-2022 | sedan | 3.3 turbo V6 (365-370 hp)~g; 5.0 V8 (420 hp)~g | genstarter:2017-2019,pipe33@1 | comf
Genesis | G90~2nd gen~2022-2026 | sedan | 3.5 turbo V6 (375-409 hp)~g | genpump:2022-2023,genpipe:2023-2025 | comf
Genesis | GV80~JX1~2020-2026 | suv | 2.5 turbo (300-304 hp)~g; 3.5 turbo V6 (375-409 hp)~g; 3.0 diesel (278 hp)~d | genpump@1,2:2021-2023,genpipe@1,2:2021-2025 | comf
Genesis | GV70~JK1~2021-2026 | suv | 2.5 turbo (300-304 hp)~g; 3.5 turbo V6 (375-380 hp)~g; 2.2 diesel (210 hp)~d; Electric (429-490 hp)~e | genpump@1,2:2022-2023,genpipe@1,2:2022-2026 | comf
# ---- VW group, BMW, Mercedes, Mini, Porsche ----
Volkswagen | Atlas~CA1~2017-2026, Atlas Cross Sport~2020-2026~2020-2026 | suv | 2.0 TSI (235-269 hp)~g; 3.6 VR6 (276-280 hp)~g | atlaswire:2019-2023,vwrod@1:2022-2024 | roomy
Volkswagen | Taos~2021-2026~2021-2026 | suv | 1.5 TSI (158-174 hp)~g | taosstall:2022-2022 | prac
Volkswagen | e-Golf~2014-2020~2014-2020 | hatchback | Electric (115-136 hp)~e | |
Volkswagen | Cabrio~1994-2002~1994-2002 | convertible | 1.6-2.0 (75-115 hp)~g; 1.9 TDI (90-110 hp)~d | belt,rust | cheap
Volkswagen | Eurovan~T4~1992-2003 | mpv | 2.5 five-cylinder (109-115 hp)~g; 2.8 VR6 (140-201 hp)~g; 2.4 diesel (77 hp)~d | rustvan,belt@1,3 | prac
Volkswagen | Routan~2008-2014~2008-2014 | mpv | 3.8/4.0 V6 (197-253 hp)~g; 3.6 V6 (283 hp)~g | tipm,pentastar@2 | roomy
Audi | S3~8L~1999-2003 | hatchback | 1.8 T (209-225 hp)~g | beltvw,coils18t | drive
Audi | S3~8P~2006-2013 | hatchback,convertible | 2.0 TFSI (256-265 hp)~g | camfol,haldexvw | drive
Audi | S3~8V~2013-2020, RS3~8V~2015-2020^2 | hatchback,sedan,convertible | S3 2.0 TFSI (286-310 hp)~g; RS3 2.5 five-cylinder (367-400 hp)~g | haldexvw | drive
Audi | S3~8Y~2020-2026, RS3~8Y~2021-2026^2 | hatchback,sedan | S3 2.0 TFSI (290-333 hp)~g; RS3 2.5 five-cylinder (394-407 hp)~g | |
Audi | S4~B5~1997-2001, RS4~B5~1999-2001^1 | sedan,estate | 2.7 twin-turbo V6 (250-380 hp)~g | biturbo,arms,beltvw | drive
Audi | S4~B6 / B7~2003-2008 | sedan,estate,convertible | 4.2 V8 (344 hp)~g | vachain,arms | drive
Audi | S4~B8~2008-2015, S5~8T~2007-2016 | sedan,estate,coupe,convertible | 3.0 TFSI V6 (333 hp)~g; 4.2 FSI V8 (S5, 354 hp)~g | wp30@1,vachain@2 | drive
Audi | S4~B9~2016-2024, S5~F5~2016-2024 | sedan,estate,coupe,convertible | 3.0 TFSI V6 (349-354 hp)~g; 3.0 TDI V6 (341-347 hp)~d | |
Audi | RS4~B7~2005-2008, RS4~B8~2012-2015, RS5~8T~2010-2015 | sedan,estate,coupe,convertible | 4.2 FSI V8 (420-450 hp)~g | carbonv,drc | drive
Audi | RS4~B9~2017-2024, RS5~F5~2017-2024 | estate,coupe,hatchback | 2.9 twin-turbo V6 (450-470 hp)~g | |
Audi | S6~C5~1999-2004, RS6~C5~2002-2004^2 | sedan,estate | 4.2 V8 (340 hp)~g; RS6 4.2 twin-turbo V8 (450-480 hp)~g | auto@2,drc@2,beltvw | drive
Audi | S6~C6~2006-2011, RS6~C6~2008-2010^2 | sedan,estate | 5.2 V10 (435 hp)~g; RS6 5.0 twin-turbo V10 (580 hp)~g | carbonv@1,drc@2 | drive
Audi | S6~C7~2012-2018, S7~C7~2012-2018^1, RS6~C7~2013-2018^2, RS7~C7~2013-2018^2 | sedan,estate,hatchback | S 4.0 TFSI V8 (420-450 hp)~g; RS 4.0 TFSI V8 (560-605 hp)~g | turbofour | drive
Audi | S6~C8~2019-2025, S7~C8~2019-2025, RS6~C8~2019-2025^3, RS7~C8~2019-2025^3 | sedan,estate,hatchback | 2.9 TFSI V6 (444-450 hp)~g; 3.0 TDI V6 (344-349 hp)~d; RS 4.0 TFSI V8 (591-630 hp)~g | |
Audi | V8~D11~1988-1994 | sedan | 3.6/4.2 V8 (250-280 hp)~g | belt | comf
Audi | e-tron GT~2020-2026~2020-2026 | sedan | Electric (476-925 hp)~e | gtbat:2022-2024,gthose:2022-2024 | drive
BMW | M3~E36~1992-1999 | coupe,sedan,convertible | 3.0/3.2 (240-321 hp)~g | cool,vanos | drive
BMW | M3~E46~2000-2006 | coupe,convertible | 3.2 (333-360 hp)~g | rodm,subframe,vanos,smg | drive
BMW | M3~E90 / E92 / E93~2007-2013 | coupe,sedan,convertible | 4.0 V8 (420-450 hp)~g | rodm,throttlem | drive
BMW | M3~F80~2014-2018, M4~F82 / F83~2014-2020 | sedan,coupe,convertible | 3.0 twin-turbo (431-500 hp)~g | crankhub | drive
BMW | M3~G80 / G81~2020-2026, M4~G82 / G83~2020-2026 | sedan,estate,coupe,convertible | 3.0 twin-turbo (480-550 hp)~g | |
BMW | M2~F87~2015-2021 | coupe | 3.0 turbo (365-370 hp)~g; 3.0 twin-turbo Competition / CS (410-450 hp)~g | crankhub@2 | drive
BMW | M5~E34~1988-1995 | sedan,estate | 3.5/3.8 (315-340 hp)~g | rust,cool | drive
BMW | M5~E39~1998-2003 | sedan | 4.9 V8 (400 hp)~g | vanos,cool | drive
BMW | M5~E60 / E61~2005-2010, M6~E63 / E64~2005-2010 | sedan,estate,coupe,convertible | 5.0 V10 (507 hp)~g | rodm,throttlem,smg | drive
BMW | M5~F10~2011-2017, M6~F06 / F12 / F13~2012-2018 | sedan,coupe,convertible | 4.4 twin-turbo V8 (560-600 hp)~g | |
BMW | M5~F90~2017-2023, M8~F91 / F92 / F93~2019-2025 | sedan,coupe,convertible | 4.4 twin-turbo V8 (600-635 hp)~g | |
BMW | i4~G26~2021-2026, iX~I20~2021-2026 | hatchback,suv | Electric (286-659 hp)~e | bmwev:2022-2025 | comf
BMW | iX3~G08~2020-2025 | suv | Electric (286 hp)~e | |
BMW | i8~I12 / I15~2014-2020 | coupe,convertible | 1.5 plug-in hybrid (362-374 hp)~h | |
Mercedes-Benz | EQA~H243~2021-2026, EQB~X243~2021-2026 | suv | Electric (190-292 hp)~e | eqbat:2021-2024 | prac
Mercedes-Benz | EQC~N293~2019-2023 | suv | Electric (408 hp)~e | |
Mercedes-Benz | CL~W215~1999-2006 | coupe | CL 500 V8 (306 hp)~g; CL 55 AMG / CL 600 (360-612 hp)~g | abc,rust | comf
Mercedes-Benz | CL~W216~2006-2014 | coupe | CL 500/550 V8 (388-435 hp)~g; CL 63/65 AMG, CL 600 (517-630 hp)~g | abc | comf
Mercedes-Benz | CLC~CL203~2008-2011 | coupe | 1.6/1.8 Kompressor (129-184 hp)~g; 2.5/3.5 V6 (204-272 hp)~g; 200/220 CDI (122-150 hp)~d | m271@1 | rwd
Mercedes-Benz | SLS AMG~C197~2010-2014 | coupe,convertible | 6.2 V8 (571-631 hp)~g | | drive,rwd
Mercedes-Benz | MB 100~1981-1995~1981-1995 | van | 2.4 D (72-75 hp)~d | rustvan | tough,simple
Porsche | 924~1976-1988~1976-1988, 944~1982-1991~1982-1991^23, 968~1991-1995~1991-1995^3 | coupe,convertible | 2.0 (125-170 hp)~g; 2.5/2.7 (150-250 hp)~g; 3.0 (211-240 hp)~g | belt,rust2 | fun
Porsche | 928~1977-1995~1977-1995 | coupe | 4.5-5.4 V8 (240-350 hp)~g | belt | comf
Polestar | Polestar 2~2020-2026~2020-2026 | hatchback | Electric (204-476 hp)~e | polcam:2021-2025,polbat:2021-2022 | drive
Smart | Roadster~452~2003-2005 | coupe,convertible | 0.7 turbo (61-101 hp)~g | smartengine,smartbox | fun
# ---- Cadillac, Buick, Chevrolet, GMC, Pontiac, Oldsmobile, Saturn, Hummer ----
Cadillac | DeVille~6th-8th gen~1985-2005, Seville~3rd-5th gen~1986-2004, Eldorado~11th / 12th gen~1986-2002 | sedan,coupe | 4.1-4.9 V8 (130-200 hp)~g; 4.6 Northstar V8 (270-305 hp)~g | northstar@2 | comf,roomy
Cadillac | DTS~2005-2011~2005-2011 | sedan | 4.6 Northstar V8 (275-292 hp)~g | gmwasher:2006-2009 | comf,roomy
Cadillac | STS~2004-2011~2004-2011 | sedan | 3.6 V6 (255-302 hp)~g; 4.6 V8 (320-469 hp)~g | v6gm@1 | comf,rwd
Cadillac | CT6~2016-2020~2016-2020 | sedan | 2.0 turbo (265 hp)~g; 3.6 V6 (335 hp)~g; 3.0 twin-turbo V6 / 4.2 V8 (404-550 hp)~g; 2.0 plug-in hybrid (335 hp)~h | gmtenlock@2,3:2019-2020 | comf
Cadillac | CT4~2019-2026~2019-2026 | sedan | 2.0 turbo (237 hp)~g; 2.7 turbo (310-325 hp)~g; 3.6 twin-turbo V6 Blackwing (472 hp)~g | gmtenlock@2:2020-2021 | rwd
Cadillac | CT5~2019-2026~2019-2026 | sedan | 2.0 turbo (237 hp)~g; 3.0 twin-turbo V6 (335-360 hp)~g; 6.2 V8 Blackwing (668 hp)~g | gmtenlock@1,2:2020-2021 | rwd,comf
Cadillac | XTS~2012-2019~2012-2019 | sedan | 3.6 V6 (304 hp)~g; 3.6 turbo V6 (410 hp)~g | xtsbrake:2013-2015 | comf
Cadillac | XT4~2018-2026~2018-2026 | suv | 2.0 turbo (230-237 hp)~g; 2.0 diesel (174 hp)~d | gmcam:2019-2020 | prac
Cadillac | XT5~2016-2026~2016-2026, XT6~2019-2025~2019-2025 | suv | 2.0 turbo (235-241 hp)~g; 3.6 V6 (310-314 hp)~g | gmcam:2020-2021 | comf
Cadillac | Catera~1996-2001~1996-2001 | sedan | 3.0 V6 (200 hp)~g | belt,cool | comf
Cadillac | XLR~2003-2009~2003-2009 | convertible | 4.6 V8 (320 hp)~g; 4.4 supercharged V8 (443 hp)~g | |
Cadillac | ELR~2013-2016~2013-2016 | coupe | 1.4 plug-in hybrid (217-233 hp)~h | |
Buick | Roadmaster~1991-1996~1991-1996, Cadillac:Fleetwood~1993-1996~1993-1996, Chevrolet:Caprice~4th gen~1990-1996 | sedan,estate | 5.0/5.7 V8 (170-185 hp)~g; 5.7 LT1 V8 (260 hp)~g | opti@2 | comf,roomy
Buick | LeSabre~6th-8th gen~1986-2005, Park Avenue~1990-2005~1990-2005, Riviera~1995-1999~1995-1999, Oldsmobile:88~1986-1999~1986-1999, Oldsmobile:98~1985-1996~1985-1996 | sedan,coupe | 3.8 V6 (150-205 hp)~g; 3.8 supercharged V6 (205-240 hp)~g | gasket | comf,roomy
Buick | Century~6th gen~1996-2005 | sedan | 3.1 V6 (160-175 hp)~g | gasket | comf
Buick | Century~5th gen~1981-1996, Oldsmobile:Cutlass Ciera~1981-1996~1981-1996 | sedan,estate | 2.2/2.5 (88-120 hp)~g; 2.8-3.8 V6 (110-162 hp)~g | gasket@2,rust | comf,cheap
Buick | Skylark~6th gen~1991-1998, Oldsmobile:Achieva~1991-1998~1991-1998 | sedan,coupe | 2.3/2.4 (115-180 hp)~g; 3.1/3.3 V6 (155-160 hp)~g | gasket@2 | cheap
Buick | Rendezvous~2001-2007~2001-2007, Pontiac:Aztek~2000-2005~2000-2005^1 | suv | 3.4 V6 (185 hp)~g; 3.5/3.6 V6 (196-245 hp)~g | gasket@1 | prac
Opel | Cascada~2013-2019~2013-2019, Vauxhall:Cascada~2013-2018~2013-2018, Buick:Cascada~2015-2019~2015-2019^2 | convertible | 1.4 turbo (120-140 hp)~g; 1.6 turbo (170-200 hp)~g; 2.0 CDTI (130-195 hp)~d | pcv14@1,egr@3 | comf
Buick | Envision~1st gen~2015-2020 | suv | 2.5 (197 hp)~g; 2.0 turbo (252 hp)~g | envbrake:2016-2016 | comf
Buick | Envision~2nd gen~2020-2026 | suv | 2.0 turbo (228 hp)~g | |
Chevrolet | Volt~1st gen~2010-2015, Opel:Ampera~2011-2015~2011-2015, Vauxhall:Ampera~2012-2015~2012-2015 | hatchback | 1.4 plug-in hybrid (149-151 hp)~h | voltcell:2013-2013 | eco
Chevrolet | Volt~2nd gen~2015-2019 | hatchback | 1.5 plug-in hybrid (149 hp)~h | becm,shiftpark | eco
Chevrolet | C/K~GMT400~1988-2000, GMC:C/K~GMT400~1988-2000 | pickup | 4.3 V6 (155-200 hp)~g; 5.0/5.7/7.4 V8 (175-290 hp)~g; 6.2/6.5 V8 diesel (140-195 hp)~d | rusttruck | tough,simple
Chevrolet | Beretta~1987-1996~1987-1996, Corsica~1987-1996~1987-1996 | coupe,sedan | 2.0-2.3 (90-180 hp)~g; 2.8/3.1 V6 (125-160 hp)~g | gasket@2,rust | cheap
Chevrolet | City Express~2014-2018~2014-2018 | van | 2.0 (131 hp)~g | cvt | prac
GMC | Hummer EV~2021-2026~2021-2026 | pickup,suv | Electric (570-1000 hp)~e | |
Chevrolet | Blazer~S-10~1982-2005, GMC:Jimmy~S-15~1982-2001, Oldsmobile:Bravada~1st / 2nd gen~1990-2001^2, GMC:Envoy~1st gen~1998-2000^2 | suv | 2.5/2.8 (92-125 hp)~g; 4.3 V6 (160-200 hp)~g | rusttruck,tcase | tough,cheap
Pontiac | GTO~2003-2006~2003-2006 | coupe | 5.7/6.0 V8 (350-400 hp)~g | |
Pontiac | G8~2007-2009~2007-2009 | sedan | 3.6 V6 (256 hp)~g; 6.0/6.2 V8 (361-415 hp)~g | v6gm@1,afm@2 | rwd
Pontiac | Solstice~2005-2009~2005-2009, Saturn:Sky~2006-2009~2006-2009, Opel:GT~2007-2010~2007-2010^2 | convertible,coupe | 2.4 (177 hp)~g; 2.0 turbo (260-264 hp)~g | ignswitch:2006-2010 | fun
Pontiac | Torrent~2005-2009~2005-2009 | suv | 3.4 V6 (185 hp)~g; 3.6 V6 (264 hp)~g | gasket@1,v6gm@2 | prac
Pontiac | Sunbird~2nd / 3rd gen~1982-1994 | sedan,coupe,convertible | 1.8-2.0 (84-165 hp)~g; 3.1 V6 (140 hp)~g | gasket@2,rust | cheap
Pontiac | G3~2009-2009~2009-2009 | hatchback | 1.6 (107 hp)~g | belt | cheap
Oldsmobile | Custom Cruiser~1991-1992~1991-1992 | estate | 5.0/5.7 V8 (170-180 hp)~g | |
Oldsmobile | Aurora~1st gen~1994-1999 | sedan | 4.0 V8 (250 hp)~g | northstar | comf
Oldsmobile | Aurora~2nd gen~2000-2003 | sedan | 3.5 V6 (215 hp)~g; 4.0 V8 (250 hp)~g | northstar@2 | comf
Oldsmobile | Intrigue~1997-2002~1997-2002 | sedan | 3.5 V6 (215 hp)~g; 3.8 V6 (195 hp)~g | gasket@2,gmoilfire@2:1998-1999,ignswitch,gmsteer:1998-1998 | comf
Oldsmobile | Cutlass~N-body~1996-1999 | sedan | 3.1 V6 (150-155 hp)~g | gasket,gmsteer:1996-1998 | cheap
Oldsmobile | Cutlass Supreme~5th gen~1987-1997 | sedan,coupe,convertible | 2.3/2.8 (130-180 hp)~g; 3.1/3.4 V6 (135-215 hp)~g | gasket@2,gmsteer:1996-1997 | comf
Chevrolet | Lumina~1st / 2nd gen~1989-2001 | sedan,coupe | 2.2/2.5 (105-110 hp)~g; 3.1-3.8 V6 (135-210 hp)~g | gasket@2,gmsteer:1997-1998,gmoilfire@2:1998-1999 | comf,cheap
Chevrolet | SSR~2003-2006~2003-2006 | pickup,convertible | 5.3/6.0 V8 (290-400 hp)~g | |
Saturn | L-Series~1999-2005~1999-2005 | sedan,estate | 2.2 (135-137 hp)~g; 3.0 V6 (182 hp)~g | belt@2 | cheap,comf
Hummer | H1~1992-2006~1992-2006 | suv,pickup | 6.2-6.6 V8 diesel (150-300 hp)~d; 5.7 V8 (190 hp)~g | |
Hummer | H2~2002-2009~2002-2009 | suv,pickup | 6.0/6.2 V8 (316-393 hp)~g | gmwasher:2006-2009 | 4x4,tough
Hummer | H3~2005-2010~2005-2010 | suv,pickup | 3.5/3.7 five-cylinder (220-242 hp)~g; 5.3 V8 (295-300 hp)~g | hthree:2006-2010,valveseat@1:2005-2007 | 4x4
Geo | Metro~1989-2001~1989-2001, Chevrolet:Metro~1998-2001~1998-2001 | hatchback,sedan,convertible | 1.0/1.3 (49-79 hp)~g | rust2,belt | eco,cheap
Geo | Prizm~1989-1997~1989-1997 | sedan,hatchback | 1.6/1.8 (100-130 hp)~g | belt | rel,cheap
Chevrolet | Prizm~1997-2002~1997-2002 | sedan | 1.8 (120-125 hp)~g | zz | cheap
Geo | Storm~1989-1993~1989-1993 | coupe,hatchback | 1.6/1.8 (95-140 hp)~g | belt,rust2 | cheap
Geo | Tracker~1989-1997~1989-1997, Chevrolet:Tracker~1st gen~1998-1998, Suzuki:Sidekick~1989-1998~1989-1998 | suv,convertible | 1.6/1.8 (80-120 hp)~g | rustframe,belt | 4x4,simple
# ---- Ford, Lincoln, Mercury ----
Ford | Econoline (E-Series)~3rd / 4th gen~1991-2014, E-150~3rd / 4th gen~1991-2014^123, E-250~3rd / 4th gen~1991-2014, E-350~3rd / 4th gen~1991-2014 | van | 4.2 V6 / 4.9 six-cylinder (145-200 hp)~g; 4.6/5.4 V8 (210-255 hp)~g; 6.8 V10 (265-305 hp)~g; 7.3 V8 diesel (185-215 hp)~d; 6.0 V8 diesel (235 hp)~d | plugs@2,3,ps60@5,auto | tough
Ford | Excursion~1999-2005~1999-2005 | suv | 5.4 V8 (255 hp)~g; 6.8 V10 (310 hp)~g; 7.3 V8 diesel (235-250 hp)~d; 6.0 V8 diesel (325 hp)~d | plugs@1,2,ps60@4 | tough,roomy
Ford | Explorer Sport~1990-2003~1990-2003^1, Explorer Sport Trac~2000-2010~2000-2010 | suv,pickup | 4.0 V6 (155-210 hp)~g; 4.6 V8 (292 hp)~g | chain40@1,rusttruck | tough
Ford | Escort~2nd / 3rd gen (US)~1990-2003, Mercury:Tracer~2nd / 3rd gen~1990-1999 | sedan,hatchback,estate,coupe | 1.8-2.0 (88-130 hp)~g | belt | cheap,eco
Ford | Aspire~1993-1997~1993-1997 | hatchback | 1.3 (63 hp)~g | belt,rust2 | cheap,eco
Ford | Thunderbird~10th gen~1988-1997, Mercury:Cougar~7th gen~1988-1997 | coupe | 3.8 V6 (140-232 hp)~g; 4.6/5.0 V8 (200-210 hp)~g | fordhg@1,auto | rwd,comf
Ford | Thunderbird~11th gen~2001-2005 | convertible | 3.9 V8 (252-280 hp)~g | coils,cool | comf
Ford | Aerostar~1985-1997~1985-1997 | mpv,van | 2.3 (98-100 hp)~g; 3.0 V6 (135-145 hp)~g; 4.0 V6 (155-160 hp)~g | aerofire:1992-1997,aeroawd@3:1992-1997 | prac
Ford | Ka+~2016-2021~2016-2021 | hatchback | 1.2 (70-85 hp)~g; 1.5 TDCi (95 hp)~d | |
Ford | StreetKa~2003-2005~2003-2005 | convertible | 1.6 (95 hp)~g | rust2 | fun
Lincoln | Town Car~2nd gen~1989-1997 | sedan | 4.6/5.0 V8 (150-210 hp)~g | airsp,intakecrack:1996-1997 | comf,roomy
Lincoln | Town Car~3rd gen~1997-2011 | sedan | 4.6 V8 (200-239 hp)~g | airsp,intakecrack:1998-2001 | comf,roomy
Lincoln | LS~1999-2006~1999-2006 | sedan | 3.0 V6 (210-232 hp)~g; 3.9 V8 (252-280 hp)~g | coils,cool | rwd,comf
Lincoln | Mark VIII~1992-1998~1992-1998 | coupe | 4.6 V8 (280-290 hp)~g | airsp | comf,rwd
Lincoln | Mark LT~2005-2008~2005-2008 | pickup | 5.4 V8 (300 hp)~g | phasers54,plugs | comf,tough
Lincoln | MKS~2008-2016~2008-2016, MKT~2009-2019~2009-2019 | sedan,suv | 3.7 V6 (273-304 hp)~g; 3.5 EcoBoost V6 (355-365 hp)~g; 2.0 EcoBoost (230-240 hp)~g | fordwp@1,2,ptu@1,2 | comf,roomy
Lincoln | Zephyr~2005-2006~2005-2006 | sedan | 3.0 V6 (221 hp)~g | fusionabs:2006-2006 | comf
Lincoln | Aviator~1st gen~2002-2005 | suv | 4.6 V8 (302 hp)~g | auto,rusttruck | roomy
Lincoln | Aviator~2nd gen~2019-2026 | suv | 3.0 twin-turbo V6 (400 hp)~g; 3.0 plug-in hybrid (494 hp)~h | avimount:2020-2021,avibat@2:2020-2022,ebvalve@1:2021-2022,shiftten,lincam:2020-2023 | comf,roomy
Lincoln | Nautilus~1st gen~2018-2023 | suv | 2.0 turbo (245-250 hp)~g; 2.7 twin-turbo V6 (335 hp)~g | nautcluster:2019-2019,ebvalve@2:2021-2022 | comf
Lincoln | Continental~8th gen~1987-1994 | sedan | 3.8 V6 (140-160 hp)~g | fordhg,airsp | comf
Lincoln | Continental~9th gen~1994-2002 | sedan | 4.6 V8 (260-275 hp)~g | airsp,auto | comf
Lincoln | Continental~10th gen~2016-2020 | sedan | 3.7 V6 (305 hp)~g; 2.7/3.0 twin-turbo V6 (335-400 hp)~g | contdoor:2017-2019,fordwp@1 | comf
Ford | Five Hundred~2004-2007~2004-2007, Freestyle~2004-2007~2004-2007, Mercury:Montego~2004-2007~2004-2007 | sedan | 3.0 V6 (203 hp)~g | cvt | roomy
Ford | Taurus X~2007-2009~2007-2009, Flex~2008-2019~2008-2019 | estate,suv | 3.5 V6 (262-287 hp)~g; 3.5 EcoBoost V6 (355-365 hp)~g | fordwp,ptu | roomy,comf
Ford | Freestar~2003-2007~2003-2007, Mercury:Monterey~2003-2007~2003-2007^2 | mpv | 3.9 V6 (193 hp)~g; 4.2 V6 (201 hp)~g | tctorque@2 | roomy
Ford | Tempo~2nd gen~1987-1994, Mercury:Topaz~2nd gen~1987-1994 | sedan,coupe | 2.3 (94-100 hp)~g; 3.0 V6 (135 hp)~g; 2.0 D (52 hp)~d | rust2,belt@3 | cheap,simple
Ford | F-250~8th / 9th gen~1987-1998, F-350~8th / 9th gen~1987-1998 | pickup | 4.9/5.8/7.5 (145-245 hp)~g; 7.3 V8 diesel (185-225 hp)~d | rusttruck | tough,simple
Mercury | Marauder~2002-2004~2002-2004 | sedan | 4.6 V8 (302 hp)~g | |
# ---- Chrysler, Dodge, Plymouth, Eagle, Jeep, Isuzu ----
Chrysler | Aspen~2006-2009~2006-2009 | suv | 4.7 V8 (235-303 hp)~g; 5.7 Hemi V8 (335-345 hp)~g | hemi@2,tipm | roomy
Chrysler | Cirrus~1994-2000~1994-2000 | sedan | 2.0/2.4 (125-150 hp)~g; 2.5 V6 (163-168 hp)~g | belt,auto | cheap
Chrysler | LHS~1993-2001~1993-2001^2, New Yorker~1993-1996~1993-1996^2, Vision~1993-1997~1993-1997, Eagle:Vision~1992-1997~1992-1997 | sedan | 3.3 V6 (153-161 hp)~g; 3.5 V6 (208-253 hp)~g | belt@2,auto | roomy,comf
Chrysler | LeBaron~2nd / 3rd gen~1986-1995 | coupe,convertible,sedan | 2.2/2.5 (99-174 hp)~g; 3.0 V6 (136-141 hp)~g | belt,auto,rust | cheap
Chrysler | Prowler~2001-2002~2001-2002, Plymouth:Prowler~1997-2001~1997-2001 | convertible | 3.5 V6 (214-253 hp)~g | belt | fun
Dodge | Viper~1991-2017~1991-2017 | coupe,convertible | 8.0-8.4 V10 (400-645 hp)~g | |
Dodge | Ram Van (B-Series)~1979-2003~1979-2003 | van | 3.9 V6 (125-175 hp)~g; 5.2/5.9 V8 (145-245 hp)~g | rusttruck,auto | tough,roomy
Dodge | Ram 2500~2nd / 3rd gen~1994-2009, Ram 3500~2nd / 3rd gen~1994-2009 | pickup | 5.7-5.9 V8 (230-380 hp)~g; 8.0 V10 (300-310 hp)~g; 5.9/6.7 six-cylinder diesel (160-350 hp)~d | rusttruck,wobble | tough
Dodge | Sprinter~2003-2009~2003-2009 | van | 2.7/3.0 diesel (154 hp)~d; 3.5 V6 (254 hp)~g | rustvan,cdi@1 | tough
Plymouth | Acclaim~1988-1995~1988-1995, Dodge:Spirit~1988-1995~1988-1995 | sedan | 2.5 (100-152 hp)~g; 3.0 V6 (141 hp)~g | belt,auto@2 | simple,cheap
Plymouth | Sundance~1986-1994~1986-1994, Dodge:Shadow~1986-1994~1986-1994 | hatchback,sedan | 2.2/2.5 (93-152 hp)~g; 3.0 V6 (141 hp)~g | belt,rust | simple,cheap
Eagle | Talon~1989-1998~1989-1998, Plymouth:Laser~1989-1994~1989-1994 | coupe | 1.8/2.0 (92-140 hp)~g; 2.0 turbo (180-210 hp)~g | belt,rust2 | drive
Isuzu | Rodeo~1st gen~1990-1997, Honda:Passport~1st gen~1993-1997 | suv | 2.6 (120 hp)~g; 3.1/3.2 V6 (120-190 hp)~g | belt,rustframe | 4x4
Isuzu | Rodeo~2nd gen~1997-2004, Honda:Passport~2nd gen~1997-2002, Rodeo Sport~2001-2003~2001-2003, Amigo~2nd gen~1998-2000, Axiom~2001-2004~2001-2004^2 | suv | 2.2 (129-130 hp)~g; 3.2/3.5 V6 (205-250 hp)~g | rodeo:1998-2002,belt | 4x4
Isuzu | Amigo~1st gen~1989-1994 | suv | 2.3/2.6 (96-120 hp)~g | belt@1,rustframe | 4x4,simple
Isuzu | i-Series~2005-2008~2005-2008 | pickup | 2.8/2.9 (175-185 hp)~g; 3.5/3.7 five-cylinder (220-242 hp)~g | valveseat@2:2005-2007,rusttruck | tough
Isuzu | Hombre~1995-2000~1995-2000 | pickup | 2.2 (118 hp)~g; 4.3 V6 (175 hp)~g | rusttruck | tough,cheap
# ---- Honda, Acura ----
Acura | Legend~1985-1995~1985-1995, Honda:Legend~1985-1995~1985-1995 | sedan,coupe | 2.5/2.7 V6 (150-169 hp)~g; 3.2 V6 (200-230 hp)~g | belt,rust2 | rel,comf
Acura | RL~1st gen~1995-2004 | sedan | 3.5 V6 (210-225 hp)~g | belt | rel,comf
Acura | RL~2nd gen~2004-2012 | sedan | 3.5/3.7 V6 (290-300 hp)~g | belt | comf
Acura | CL~1st gen~1996-1999 | coupe | 2.2/2.3 (145-150 hp)~g; 3.0 V6 (200 hp)~g | belt | rel
Acura | CL~2nd gen~2000-2003 | coupe | 3.2 V6 (225-260 hp)~g | gearhonda,belt | comf
Acura | Vigor~1991-1994~1991-1994 | sedan | 2.5 five-cylinder (176 hp)~g | belt | rel
Acura | ILX~2012-2022~2012-2022 | sedan | 2.0 (150 hp)~g; 2.4 (201 hp)~g; 1.5 hybrid (111 hp)~h | ilxbrake@2:2016-2020,hybridbat@3 | rel
Acura | RLX~2013-2020~2013-2020 | sedan | 3.5 V6 (310 hp)~g; 3.5 V6 hybrid (377 hp)~h | rlxarm:2014-2014,belt | comf
Acura | ZDX~1st gen~2009-2013 | suv | 3.7 V6 (300 hp)~g | belt | rel
Acura | NSX~1st gen~1990-2005, Honda:NSX~1st gen~1990-2005 | coupe | 3.0/3.2 V6 (256-294 hp)~g | belt | rel,drive
Acura | NSX~2nd gen~2016-2022, Honda:NSX~2nd gen~2016-2022 | coupe | 3.5 twin-turbo V6 hybrid (573-600 hp)~h | |
Honda | Crosstour~2009-2015~2009-2015 | hatchback | 2.4 (192 hp)~g; 3.5 V6 (271-278 hp)~g | vtc@1,vcmoil@2,belt@2 | comf,prac
Honda | S2000~AP1 / AP2~1999-2009 | convertible | 2.0 (237-247 hp)~g; 2.2 (237-242 hp)~g | tct,stoil,stbrake:2006-2007 | rel,fun
Honda | City~3rd gen~1996-2002 | sedan | 1.3/1.5 (95-115 hp)~g | belt,rust2 | rel,eco
Honda | City~4th gen~2002-2008 | sedan | 1.3/1.4 i-DSI (80-86 hp)~g; 1.5 VTEC (110 hp)~g | jazzcoil@1 | rel,eco
Honda | City~5th / 6th gen~2008-2020 | sedan | 1.3-1.5 (90-120 hp)~g; 1.5 diesel (100 hp)~d | |
Honda | City~7th gen~2019-2026 | sedan,hatchback | 1.0 turbo/1.5 (121-122 hp)~g; 1.5 hybrid (126 hp)~h | |
Honda | Civic Type R~EP3~2001-2005 | hatchback | 2.0 (200-215 hp)~g | tct | rel,drive
Honda | Civic Type R~FN2~2006-2011 | hatchback | 2.0 (201 hp)~g | vtc | rel,drive
Honda | Civic Type R~FK2~2015-2017 | hatchback | 2.0 turbo (310 hp)~g | |
Honda | Civic Type R~FK8~2017-2021 | hatchback | 2.0 turbo (306-320 hp)~g | |
Honda | Honda:e~2020-2024~2020-2024 | hatchback | Electric (136-154 hp)~e | |
Honda | CR-X del Sol~1992-1998~1992-1998 | convertible | 1.5/1.6 (102-160 hp)~g | belt,rust2 | rel,fun
Honda | Clarity~2016-2021~2016-2021 | sedan | 1.5 plug-in hybrid (212 hp)~h; Electric (161 hp)~e | |
# ---- Toyota, Lexus, Scion, Subaru, Suzuki, Daihatsu ----
Toyota | iQ~2008-2015~2008-2015, Scion:iQ~2011-2015~2011-2015^2 | hatchback | 1.0 (68 hp)~g; 1.33 (94-98 hp)~g; 1.4 D-4D (90 hp)~d | |
Toyota | Verso-S~2010-2016~2010-2016, Subaru:Trezia~2010-2015~2010-2015 | mpv,hatchback | 1.33 (99 hp)~g; 1.4 D-4D (90 hp)~d | |
Toyota | Urban Cruiser~1st gen~2009-2014 | suv | 1.33 (99-101 hp)~g; 1.4 D-4D (90 hp)~d | |
Toyota | 86~2016-2020~2016-2020 | coupe | 2.0 boxer (200-205 hp)~g | |
Toyota | GR Yaris~2020-2026~2020-2026 | hatchback | 1.6 turbo (261-280 hp)~g | |
Toyota | Yaris Verso~1999-2005~1999-2005 | mpv | 1.3/1.5 (84-106 hp)~g; 1.4 D-4D (75 hp)~d | |
Toyota | Echo~1999-2005~1999-2005 | sedan,coupe,hatchback | 1.5 (108 hp)~g | |
Toyota | Tercel~3rd-5th gen~1987-1999, Paseo~1991-1999~1991-1999 | sedan,coupe,hatchback | 1.5 (78-100 hp)~g | belt,rust2 | rel,cheap
Toyota | T100~1992-1998~1992-1998 | pickup | 2.7 (150 hp)~g; 3.0 V6 (150 hp)~g; 3.4 V6 (190 hp)~g | rustframe,vzhg@2,belt@2,3 | rel,tough
Toyota | Pickup~5th gen (US)~1988-1995 | pickup | 2.4 (102-116 hp)~g; 3.0 V6 (150 hp)~g | rustframe,chain@1,vzhg@2,belt@2 | rel,tough
Toyota | Prius c~2011-2019~2011-2019 | hatchback | 1.5 hybrid (99 hp)~h | hybridbat | rel,eco
Scion | iA~2015-2016~2015-2016, Toyota:Yaris iA~2016-2020~2016-2020 | sedan | 1.5 (106 hp)~g | |
Scion | iM~2015-2016~2015-2016, Toyota:Corolla iM~2016-2018~2016-2018 | hatchback | 1.8 (137 hp)~g | |
Suzuki | Forenza~2003-2008~2003-2008, Reno~2004-2008~2004-2008 | sedan,hatchback,estate | 2.0 (126-127 hp)~g | belt | cheap,roomy
Suzuki | XL7~2nd gen~2006-2009 | suv | 3.6 V6 (252-258 hp)~g | v6gm | roomy
Daewoo | Evanda~2002-2004~2002-2004, Chevrolet:Evanda~2004-2006~2004-2006, Suzuki:Verona~2003-2006~2003-2006^2 | sedan | 2.0 (131 hp)~g; 2.5 six-cylinder (155-156 hp)~g | |
Lexus | UX~2018-2026~2018-2026 | suv | 2.0 (169-171 hp)~g; 2.0 hybrid (181-196 hp)~h; Electric (204 hp)~e | |
Lexus | LC~2017-2026~2017-2026 | coupe,convertible | 5.0 V8 (464-477 hp)~g; 3.5 V6 hybrid (354-359 hp)~h | fuelpump@1:2018-2019 | rel,comf
Lexus | HS~2009-2012~2009-2012 | sedan | 2.4 hybrid (187 hp)~h | hybridbat | rel,comf
Lexus | SC~1st gen (Z30)~1991-2000 | coupe | 3.0 (215-228 hp)~g; 4.0 V8 (250-290 hp)~g | belt | rel,rwd
Lexus | SC~2nd gen (Z40)~2001-2010 | convertible | 4.3 V8 (282-300 hp)~g | belt | rel,comf
Subaru | Baja~2002-2006~2002-2006 | pickup | 2.5 (165 hp)~g; 2.5 turbo (210 hp)~g | ej25@1,bearing | 4x4
Subaru | SVX~1991-1996~1991-1996 | coupe | 3.3 (220-230 hp)~g | auto,bearing | comf
Subaru | Libero~1983-1998~1983-1998 | van | 1.0/1.2 (50-54 hp)~g | rust2 | simple,cheap
Suzuki | Kizashi~2009-2014~2009-2014 | sedan | 2.4 (178-185 hp)~g | kizshift:2010-2013 | comf
Suzuki | X-90~1995-1998~1995-1998 | suv | 1.6 (95-97 hp)~g | rustframe,belt | 4x4,simple
Suzuki | Carry~1979-2005~1979-2005 | van | 1.0/1.3 (45-78 hp)~g | rust2 | simple,cheap
Suzuki | Equator~2008-2012~2008-2012 | pickup | 2.5 (152 hp)~g; 4.0 V6 (261 hp)~g | smod@2 | tough
Daihatsu | Copen~2002-2012~2002-2012 | convertible | 0.66 turbo (64-68 hp)~g; 1.3 (87 hp)~g | |
Daihatsu | Gran Move~1996-2002~1996-2002 | mpv | 1.5/1.6 (90-91 hp)~g | belt,rust2 | prac,cheap
Daihatsu | Trevis~2006-2010~2006-2010 | hatchback | 1.0 (58 hp)~g | |
# ---- Nissan, Infiniti, Mazda, Mitsubishi ----
Infiniti | Q70~Y51~2013-2019, M~Y51~2010-2013 | sedan | 3.7 V6 (320-333 hp)~g; 5.6 V8 (408-420 hp)~g; 3.5 V6 hybrid (360-364 hp)~h; 2.2 diesel (170 hp)~d; 3.0 V6 diesel (238 hp)~d | driveshaft@1,2,3:2011-2019,gallery@1:2010-2013 | comf,rwd
Infiniti | M~Y50~2004-2010 | sedan | 3.5 V6 (275-303 hp)~g; 4.5 V8 (325-335 hp)~g | | comf,rwd
Infiniti | Q45~1st-3rd gen~1989-2006 | sedan | 4.1/4.5 V8 (266-340 hp)~g | |
Infiniti | G25~2010-2012~2010-2012 | sedan | 2.5 V6 (218-222 hp)~g | |
Infiniti | J30~1992-1997~1992-1997 | sedan | 3.0 V6 (210 hp)~g | belt | rel,rwd
Nissan | Cube~Z12~2008-2014 | mpv | 1.8 (122 hp)~g; 1.6 (110 hp)~g; 1.5 dCi (110 hp)~d | cvt@1,cubebag:2009-2010 | prac
Nissan | GT-R~R35~2007-2024 | coupe | 3.8 twin-turbo V6 (480-600 hp)~g | |
Nissan | Ariya~2022-2026~2022-2026 | suv | Electric (218-435 hp)~e | ariya:2023-2023 | comf
Nissan | NV~2011-2021~2011-2021 | van | 4.0 V6 (261 hp)~g; 5.6 V8 (317-375 hp)~g | |
Nissan | Skyline~R32-R34~1989-2002 | coupe,sedan | 2.0/2.5 (130-280 hp)~g; 2.6 twin-turbo GT-R (280 hp)~g | |
Nissan | 240SX~S13 / S14~1988-1998 | coupe,hatchback,convertible | 2.4 (140-155 hp)~g | rust2 | rel,rwd
Nissan | Pickup (Hardbody)~D21~1985-1997 | pickup | 2.4 (106-134 hp)~g; 3.0 V6 (140-153 hp)~g; 2.5 D (75-80 hp)~d | rustframe,belt@2 | tough,simple
Nissan | Cabstar~F23 / F24~1992-2013 | van | 2.3-3.0 diesel (68-150 hp)~d | rustvan | tough
Nissan | Vanette~C23~1991-2002 | van,mpv | 1.6 (97 hp)~g; 2.0/2.3 D (67-75 hp)~d | rustvan | cheap
Mazda | B-Series~US (Ford Ranger)~1993-2009 | pickup | 2.3/2.5 (112-143 hp)~g; 3.0 V6 (145-154 hp)~g; 4.0 V6 (160-207 hp)~g | rusttruck,chain40@3 | tough
Mazda | B-Series~Europe~1985-2006 | pickup | 2.2/2.6 (85-121 hp)~g; 2.2/2.5 D/TD (64-109 hp)~d | rustframe,belt | tough
Mazda | Millenia~1994-2002~1994-2002 | sedan | 2.3 V6 (210 hp)~g; 2.5 V6 (170 hp)~g | belt | comf
Mazda | 929~3rd / 4th gen~1986-1995 | sedan,coupe | 2.0/2.2 (90-140 hp)~g; 3.0 V6 (158-195 hp)~g | belt,rust2 | comf,rwd
Mazda | MX-30~2020-2025~2020-2025 | suv | Electric (145 hp)~e; Rotary range extender (170 hp)~h | |
Mitsubishi | Diamante~1991-2004~1991-2004, Sigma~1990-1996~1990-1996 | sedan,estate | 3.0 V6 (175-205 hp)~g; 3.5 V6 (205-210 hp)~g | belt | comf
Mitsubishi | Endeavor~2003-2011~2003-2011 | suv | 3.8 V6 (215-225 hp)~g | belt | roomy
Mitsubishi | Raider~2005-2009~2005-2009 | pickup | 3.7 V6 (210 hp)~g; 4.7 V8 (230-235 hp)~g | rusttruck | tough
Mitsubishi | L300~1986-2013~1986-2013, Space Gear~1994-2007~1994-2007 | van,mpv | 1.6-2.4 (64-147 hp)~g; 2.5 D/TD (69-115 hp)~d | rustvan,belt | tough
Mitsubishi | Pajero Pinin~1998-2007~1998-2007 | suv | 1.8/2.0 GDI (114-129 hp)~g | belt,rust2 | 4x4
# ---- Europe: Opel, Renault, Fiat, Citroën, Peugeot, Seat, Skoda, Volvo, Lada, MG, SsangYong and others ----
Jaguar | XJS~1975-1996~1975-1996 | coupe,convertible | 3.6/4.0 (221-245 hp)~g; 5.3/6.0 V12 (264-333 hp)~g | rust2 | comf,rwd
Opel | Senator~B~1987-1993 | sedan | 2.5/2.6 (136-150 hp)~g; 3.0 (156-204 hp)~g | rust2 | comf,rwd
Opel | Speedster~2000-2005~2000-2005, Vauxhall:VX220~2000-2005~2000-2005 | convertible | 2.2 (147 hp)~g; 2.0 turbo (200-220 hp)~g | |
Renault | Twizy~2012-2023~2012-2023 | hatchback | Electric (5-17 hp)~e | leased | eco
Fiat | Strada~1st gen~1998-2020 | pickup | 1.2/1.4/1.6 (68-100 hp)~g; 1.3 MultiJet (75-95 hp)~d; 1.7/1.9 D (57-80 hp)~d | rust2,belt@1,3,mjet@2 | cheap,tough
Fiat | 126~1972-2000~1972-2000 | hatchback | 0.6/0.7 (23-26 hp)~g | rust2 | simple,cheap
Lancia | Flavia~2012-2014~2012-2014 | convertible | 2.4 (170-175 hp)~g | |
Lancia | Y10~1985-1996~1985-1996 | hatchback | 1.0-1.3 (45-85 hp)~g | rust2 | simple,cheap
Citroën | C5 X~2021-2026~2021-2026 | hatchback,estate | 1.2 PureTech (130 hp)~g; 1.6 PureTech (180 hp)~g; 1.6 plug-in hybrid (180-225 hp)~h | ptbelt@1 | comf
Citroën | Ami~2020-2026~2020-2026 | hatchback | Electric (8 hp)~e | |
DS | DS 9~2020-2025~2020-2025 | sedan | 1.6 PureTech (225 hp)~g; 1.6 plug-in hybrid (225-360 hp)~h | |
Peugeot | 206+~2009-2013~2009-2013 | hatchback | 1.1/1.4 (60-75 hp)~g; 1.4 HDi (68 hp)~d | belt,axle | simple,eco
Seat | Marbella~1986-1998~1986-1998 | hatchback | 0.8/0.9 (34-43 hp)~g | rust2 | simple,cheap
Skoda | 120~1976-1990~1976-1990 | sedan,coupe | 1.0-1.3 (46-62 hp)~g | rust2 | simple,cheap
Skoda | Praktik~2007-2015~2007-2015 | van | 1.2/1.4 (64-86 hp)~g; 1.4/1.6/1.9 TDI (70-105 hp)~d; 1.2 TSI (86-105 hp)~g | chain12@1,tsichain@3,beltvw@2 | prac
Volvo | 340~1976-1991~1976-1991, 360~1982-1989~1982-1989^2 | hatchback,sedan | 1.4/1.7 (63-82 hp)~g; 2.0 (92-115 hp)~g; 1.6 D (54 hp)~d | rust2,belt@2,3 | simple
Volvo | 480~1986-1995~1986-1995 | coupe | 1.7/2.0 (95-122 hp)~g | belt | drive
Volvo | 760~1982-1990~1982-1990, 780~1986-1990~1986-1990 | sedan,estate,coupe | 2.3 turbo (155-182 hp)~g; 2.8 V6 (156-170 hp)~g; 2.4 TD (106-129 hp)~d | rust2,belt@1,3 | safe,rwd
Alpine | A110~2017-2026~2017-2026 | coupe | 1.8 turbo (252-345 hp)~g | |
Lada | Vesta~2015-2026~2015-2026 | sedan,estate | 1.6 (90-122 hp)~g; 1.8 (122-145 hp)~g | belt,vestaoil@2,smartbox | cheap,simple
Lada | XRAY~2015-2022~2015-2022 | hatchback | 1.6 (103-113 hp)~g; 1.8 (122 hp)~g | belt,vestaoil@2,smartbox | cheap
Lada | Largus~2012-2026~2012-2026 | estate,van | 1.6 (84-106 hp)~g | belt,susp | cheap,prac
Lada | Niva Legend~2021-2026~2021-2026 | suv | 1.7 (80-83 hp)~g | rust2 | 4x4,simple
Lada | Niva Travel~2021-2026~2021-2026, Chevrolet:Niva~2002-2020~2002-2020 | suv | 1.7 (80 hp)~g | rust2 | 4x4,simple
MG | MG ZS~1st gen~2017-2024 | suv | 1.0 turbo (111 hp)~g; 1.5 (106-114 hp)~g | |
MG | MG ZS EV~2019-2024~2019-2024 | suv | Electric (143-177 hp)~e | |
MG | MG HS~1st gen~2018-2024 | suv | 1.5 turbo (162 hp)~g; 1.5 plug-in hybrid (258 hp)~h | |
MG | MG3~2nd gen~2011-2024 | hatchback | 1.5 (106 hp)~g | |
MG | MG5~2020-2026~2020-2026 | estate | Electric (156-177 hp)~e | |
SsangYong | Musso~1st gen (FJ)~1993-2005, Korando~2nd gen (KJ)~1996-2006 | suv,pickup | 2.0-3.2 (126-220 hp)~g; 2.3/2.9 diesel (77-126 hp)~d | rustframe,tcase | dd,4x4
SsangYong | Rexton~1st / 2nd gen~2001-2017 | suv | 2.7 Xdi (163-186 hp)~d; 2.0/2.2 Xdi (155-178 hp)~d; 2.9 TD (120 hp)~d; 2.8/3.2 (201-220 hp)~g | xdi@1,2,rustframe | 4x4,roomy
SsangYong | Kyron~2005-2014~2005-2014, Actyon~1st gen~2005-2017 | suv,pickup | 2.0 Xdi (141-155 hp)~d; 2.7 Xdi (163-165 hp)~d; 2.3 (150 hp)~g | xdi@1,2 | 4x4
SsangYong | Rodius~1st gen~2004-2013 | mpv | 2.7 Xdi (163-165 hp)~d; 3.2 (220 hp)~g | xdi@1 | roomy
SsangYong | Rodius~2nd gen~2013-2019 | mpv | 2.0/2.2 e-XDi (155-178 hp)~d; 2.0 turbo (225 hp)~g | |
SsangYong | Korando~3rd gen (C200)~2010-2019 | suv | 2.0 (149 hp)~g; 2.0/2.2 e-XDi (149-178 hp)~d | |
SsangYong | Korando~4th gen (C300)~2019-2023, KGM:Korando~4th gen (C300)~2023-2026 | suv | 1.5 turbo (163 hp)~g; 1.6 diesel (136 hp)~d; Electric (190 hp)~e | |
SsangYong | Tivoli~2015-2023~2015-2023, KGM:Tivoli~2023-2026~2023-2026, XLV~2016-2020~2016-2020^12 | suv | 1.6 (128 hp)~g; 1.6 diesel (115-136 hp)~d; 1.2/1.5 turbo (128-163 hp)~g | |
SsangYong | Rexton~3rd gen (Y400)~2017-2023, KGM:Rexton~3rd gen (Y400)~2023-2026, Musso~2nd gen~2018-2023, KGM:Musso~2nd gen~2023-2026 | suv,pickup | 2.2 diesel (181-202 hp)~d; 2.0 turbo (225 hp)~g | |
Great Wall | Hover~2006-2016~2006-2016 | suv | 2.4 (126-136 hp)~g; 2.0 diesel (143-150 hp)~d | |
Great Wall | Steed~2009-2018~2009-2018, Wingle~2006-2018~2006-2018 | pickup | 2.2/2.4 (105-136 hp)~g; 2.0 diesel (139-143 hp)~d | |
Maserati | Quattroporte~5th gen (M139)~2003-2012 | sedan | 4.2/4.7 V8 (400-450 hp)~g | masduo:2004-2007 | comf,rwd
Maserati | Quattroporte~6th gen (M156)~2013-2024, Ghibli~M157~2013-2024 | sedan | 3.0 V6 (330-450 hp)~g; 3.8 V8 (530-580 hp)~g; 3.0 V6 diesel (250-275 hp)~d; 2.0 mild hybrid (330 hp)~g | masseat:2014-2017,mastie:2014-2016 | comf,rwd
Maserati | Levante~2016-2024~2016-2024 | suv | 3.0 V6 (350-430 hp)~g; 3.8 V8 (530-590 hp)~g; 3.0 V6 diesel (250-275 hp)~d; 2.0 mild hybrid (330 hp)~g | masseat:2017-2017 | comf
Maserati | GranTurismo~1st gen~2007-2019 | coupe,convertible | 4.2/4.7 V8 (405-460 hp)~g | |
Rivian | R1T~2021-2026~2021-2026, R1S~2022-2026~2022-2026 | pickup,suv | Electric (533-1025 hp)~e | rivian:2022-2025 | roomy,4x4
Fisker | Ocean~2023-2024~2023-2024 | suv | Electric (275-564 hp)~e | fisker,fiskroll | roomy,eco
"""

TOO_NEW_REST = """
Hyundai | Palisade~2nd gen (LX3)~2025-2026 | suv | 3.5 V6 (287 hp)~g; 2.5 turbo hybrid (329-334 hp)~h
Hyundai | Bayon~2021-2026~2021-2026 | suv | 1.2 (79-84 hp)~g; 1.0 T-GDI (90-120 hp)~g
Hyundai | Staria~2021-2026~2021-2026 | van,mpv | 3.5 V6 (272 hp)~g; 2.2 diesel (177 hp)~d; 1.6 hybrid (225 hp)~h
Hyundai | Inster~2024-2026~2024-2026 | hatchback | Electric (97-115 hp)~e
Hyundai | Ioniq 9~2025-2026~2025-2026 | suv | Electric (218-428 hp)~e
Kia | EV4~2025-2026~2025-2026 | hatchback,sedan | Electric (204 hp)~e
Kia | EV5~2025-2026~2025-2026 | suv | Electric (217 hp)~e
Kia | PV5~2025-2026~2025-2026 | van,mpv | Electric (122-163 hp)~e
Kia | K4~2024-2026~2024-2026 | sedan,hatchback | 1.0/1.6 turbo (115-190 hp)~g; 2.0 (147-150 hp)~g
Audi | Q6 e-tron~2024-2026~2024-2026, A6 e-tron~2024-2026~2024-2026 | suv,estate,hatchback | Electric (252-551 hp)~e
Cupra | Tavascan~2024-2026~2024-2026 | suv | Electric (286-340 hp)~e
Cupra | Terramar~2024-2026~2024-2026 | suv | 1.5/2.0 TSI (150-265 hp)~g; 1.5 plug-in hybrid (204-272 hp)~h
BMW | iX3~NA5~2025-2026 | suv | Electric (469 hp)~e
BMW | XM~2022-2026~2022-2026 | suv | 4.4 V8 plug-in hybrid (653-748 hp)~h; 3.0 plug-in hybrid (476 hp)~h
BMW | M2~G87~2022-2026 | coupe | 3.0 twin-turbo (460-530 hp)~g
BMW | M5~G90 / G99~2024-2026 | sedan,estate | 4.4 V8 plug-in hybrid (727 hp)~h
Mercedes-Benz | EQE~V295~2022-2026, EQE SUV~X294~2022-2026 | sedan,suv | Electric (215-687 hp)~e
Mercedes-Benz | EQS~V297~2021-2026, EQS SUV~X296~2022-2026 | sedan,suv | Electric (329-761 hp)~e
Mercedes-Benz | CLE~C236 / A236~2023-2026 | coupe,convertible | 2.0 turbo (204-258 hp)~g; 3.0 six-cylinder (381-449 hp)~g; 2.0 diesel (197 hp)~d; 2.0 plug-in hybrid (313 hp)~h
Mercedes-Benz | T-Class~W420~2022-2026, EQT~W420~2023-2026^3 | mpv | 1.3 (102-131 hp)~g; 1.5 diesel (95-116 hp)~d; Electric (122 hp)~e
Polestar | Polestar 3~2024-2026~2024-2026 | suv | Electric (299-517 hp)~e
Polestar | Polestar 4~2024-2026~2024-2026 | suv | Electric (272-544 hp)~e
Smart | #1~2022-2026~2022-2026, #3~2023-2026~2023-2026 | suv | Electric (272-428 hp)~e
Smart | #5~2025-2026~2025-2026 | suv | Electric (340-646 hp)~e
Volvo | EX90~2024-2026~2024-2026 | suv | Electric (279-517 hp)~e
Volvo | ES90~2025-2026~2025-2026 | sedan | Electric (333-680 hp)~e
Buick | Envista~2023-2026~2023-2026 | suv | 1.2 turbo (136-137 hp)~g
Cadillac | Optiq~2024-2026~2024-2026 | suv | Electric (300-315 hp)~e
Chevrolet | Blazer EV~2023-2026~2023-2026 | suv | Electric (220-615 hp)~e
Chevrolet | Equinox EV~2024-2026~2024-2026 | suv | Electric (213-300 hp)~e
Chevrolet | Silverado EV~2023-2026~2023-2026 | pickup | Electric (510-760 hp)~e
Honda | Prologue~2024-2026~2024-2026, Acura:ZDX~2nd gen~2024-2025 | suv | Electric (212-500 hp)~e
Honda | Civic Type R~FL5~2022-2026 | hatchback | 2.0 turbo (315-329 hp)~g
Honda | Honda:e:Ny1~2023-2026~2023-2026 | suv | Electric (204 hp)~e
Lincoln | Nautilus~2nd gen~2023-2026 | suv | 2.0 turbo (250 hp)~g; 2.0 hybrid (300-310 hp)~h
Ford | F-150 Lightning~2022-2025~2022-2025 | pickup | Electric (452-580 hp)~e
Ford | Explorer EV~2024-2026~2024-2026, Capri~2024-2026~2024-2026 | suv | Electric (170-340 hp)~e
Nissan | Z~RZ34~2022-2026 | coupe | 3.0 twin-turbo V6 (400-420 hp)~g
Toyota | Yaris Cross~2021-2026~2021-2026 | suv | 1.5 (120-125 hp)~g; 1.5 hybrid (116-130 hp)~h
Toyota | Corolla Cross~2021-2026~2021-2026 | suv | 2.0 (169 hp)~g; 1.8/2.0 hybrid (122-197 hp)~h
Toyota | Aygo X~2022-2026~2022-2026 | hatchback | 1.0 (72 hp)~g; 1.5 hybrid (116 hp)~h
Toyota | Crown~2022-2026~2022-2026 | sedan | 2.5 hybrid (236 hp)~h; 2.4 turbo hybrid (340 hp)~h
Toyota | Grand Highlander~2023-2026~2023-2026 | suv | 2.4 turbo (265 hp)~g; 2.5 hybrid (245 hp)~h; 2.4 turbo hybrid (362 hp)~h
Toyota | GR Corolla~2022-2026~2022-2026 | hatchback | 1.6 turbo (300 hp)~g
Toyota | C-HR+~2025-2026~2025-2026 | suv | Electric (167-343 hp)~e
Toyota | Proace Max~2024-2026~2024-2026 | van | 2.2 diesel (120-180 hp)~d; Electric (279 hp)~e
Suzuki | eVitara~2025-2026~2025-2026, Toyota:Urban Cruiser~2nd gen~2025-2026 | suv | Electric (144-184 hp)~e
Lexus | LBX~2023-2026~2023-2026 | suv | 1.5 hybrid (136 hp)~h
Lexus | RZ~2022-2026~2022-2026 | suv | Electric (204-408 hp)~e
Lexus | TX~2023-2026~2023-2026 | suv | 2.4 turbo (275 hp)~g; 2.4 turbo hybrid (366 hp)~h; 3.5 V6 plug-in hybrid (404 hp)~h
Mazda | CX-50~2022-2026~2022-2026 | suv | 2.5 (187 hp)~g; 2.5 turbo (227-256 hp)~g; 2.5 hybrid (219 hp)~h
Mazda | CX-90~2023-2026~2023-2026, CX-70~2024-2026~2024-2026 | suv | 3.3 turbo six-cylinder (280-340 hp)~g; 2.5 plug-in hybrid (323 hp)~h
Mazda | 6e~2025-2026~2025-2026 | sedan | Electric (245-258 hp)~e
Renault | Symbioz~2024-2026~2024-2026 | suv | 1.3 mild hybrid (140 hp)~g; 1.6/1.8 hybrid (143-160 hp)~h
Renault | 4~E-Tech~2025-2026 | suv | Electric (122-150 hp)~e
Alpine | A290~2024-2026~2024-2026 | hatchback | Electric (177-218 hp)~e
Abarth | 600e~2024-2026~2024-2026 | suv | Electric (240-280 hp)~e
DS | N°8~2025-2026~2025-2026 | suv | Electric (230-375 hp)~e
MG | MG ZS~2nd gen~2024-2026 | suv | 1.5 (115 hp)~g; 1.5 hybrid (194-197 hp)~h
MG | MG HS~2nd gen~2024-2026 | suv | 1.5 turbo (169-170 hp)~g; 1.5 hybrid (224 hp)~h; 1.5 plug-in hybrid (272-299 hp)~h
MG | MG3~3rd gen~2024-2026 | hatchback | 1.5 (115 hp)~g; 1.5 hybrid (194-196 hp)~h
MG | MG4~2022-2026~2022-2026 | hatchback | Electric (170-435 hp)~e
MG | MG S5~2025-2026~2025-2026 | suv | Electric (170-231 hp)~e
MG | MG Cyberster~2024-2026~2024-2026 | convertible | Electric (340-510 hp)~e
MG | MG Marvel R~2021-2024~2021-2024 | suv | Electric (180-288 hp)~e
KGM | Torres~2022-2026~2023-2026, SsangYong:Torres~2022-2023~2022-2023 | suv | 1.5 turbo (163-170 hp)~g; Electric (207 hp)~e
KGM | Actyon~2nd gen~2024-2026 | suv | 1.5 turbo (163-170 hp)~g; 1.5 hybrid (204 hp)~h
BYD | Atto 3~2022-2026~2022-2026 | suv | Electric (204-313 hp)~e
BYD | Atto 2~2025-2026~2025-2026 | suv | Electric (177-204 hp)~e
BYD | Dolphin~2023-2026~2023-2026 | hatchback | Electric (95-204 hp)~e
BYD | Dolphin Surf~2025-2026~2025-2026 | hatchback | Electric (88-156 hp)~e
BYD | Seal~2023-2026~2023-2026 | sedan | Electric (313-530 hp)~e
BYD | Seal U~2023-2026~2023-2026 | suv | Electric (218 hp)~e; 1.5 plug-in hybrid (218-324 hp)~h
BYD | Sealion 7~2024-2026~2024-2026 | suv | Electric (313-530 hp)~e
BYD | Han~2022-2026~2022-2026, Tang~2022-2026~2022-2026 | sedan,suv | Electric (517 hp)~e
Omoda | Omoda 5~2023-2026~2023-2026, Omoda E5~2024-2026~2024-2026^3 | suv | 1.6 turbo (147-185 hp)~g; 1.5 hybrid (224 hp)~h; Electric (204 hp)~e
Omoda | Omoda 9~2025-2026~2025-2026 | suv | 1.5 plug-in hybrid (537 hp)~h
Jaecoo | J7~2024-2026~2024-2026 | suv | 1.6 turbo (147 hp)~g; 1.5 plug-in hybrid (204 hp)~h
Leapmotor | T03~2022-2026~2022-2026 | hatchback | Electric (95-109 hp)~e
Leapmotor | C10~2024-2026~2024-2026, B10~2025-2026~2025-2026^1 | suv | Electric (218 hp)~e; 1.5 range extender (215 hp)~h
Great Wall | Ora 03~2022-2026~2022-2026 | hatchback | Electric (171 hp)~e
Xpeng | G6~2024-2026~2024-2026, G9~2023-2026~2023-2026 | suv | Electric (258-576 hp)~e
Xpeng | P7~2023-2026~2023-2026 | sedan | Electric (276-473 hp)~e
NIO | ET5~2022-2026~2022-2026, ET7~2022-2026~2022-2026, EL6~2023-2026~2023-2026, EL7~2022-2026~2022-2026 | sedan,estate,suv | Electric (490-653 hp)~e
Zeekr | 001~2023-2026~2023-2026, X~2024-2026~2024-2026, 7X~2024-2026~2024-2026 | hatchback,suv | Electric (272-646 hp)~e
Lucid | Air~2021-2026~2021-2026, Gravity~2025-2026~2025-2026 | sedan,suv | Electric (430-1234 hp)~e
Tesla | Cybertruck~2023-2026~2023-2026 | pickup | Electric (315-845 hp)~e
Maserati | GranTurismo~2nd gen~2022-2026 | coupe,convertible | 3.0 twin-turbo V6 (490-550 hp)~g; Electric (761 hp)~e
Maserati | Grecale~2022-2026~2022-2026 | suv | 2.0 mild hybrid (300-330 hp)~g; 3.0 V6 (530 hp)~g; Electric (557 hp)~e
"""

# The US cars found last (generations_us.py).
P_REST.update(P_US)
NEW_REST.update(NEW_US)
NOT_SOLD_REST.update(NOT_SOLD_US)
YEARS_REST.update(YEARS_US)
ENGINES_REST = ENGINES_US
ALSO_REST.update(ALSO_US)
for _key, _names in NAMES_US.items():
    NAMES_REST[_key] = f"{NAMES_REST[_key]}, {_names}" if _key in NAMES_REST else _names
for _key, _faults in FAULTS_US.items():
    FAULTS_REST[_key] = [*FAULTS_REST.get(_key, []), *_faults]
LINES_REST = LINES_REST.rstrip("\n") + LINES_US
TOO_NEW_REST = TOO_NEW_REST.rstrip("\n") + TOO_NEW_US
