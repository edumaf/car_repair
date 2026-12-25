"""Cars NHTSA lists for the US since 1992 that had no page, found by running every NHTSA model name through the app's own
matcher (2026-12-22), and three recalls that reach many of them. generations_rest.py adds these to its own tables.
Problems only where NHTSA has a recall or owner complaints back them; everything else is "not listed". A mechanic checks it.
"""

from generations_more import DEALER, PROOF, fault

P_US = {
    "fordcruise": "ford_cruise_switch", "paccradle": "pacifica_cradle_rust", "pacstall": "pacifica_stall", "m45gauge": "infiniti_fuel_gauge",
    "sssteer": "chevrolet_ss_steering", "mitsutransfer": "mitsubishi_transfer_case", "balljoint": "mitsubishi_ball_joint",
    "crankbolt": "mitsubishi_crank_bolt", "cougarfilter": "cougar_fuel_filter", "cougaralt": "cougar_alternator",
}

NEW_US = {
    # 05V017000, 05V388000, 06V286000, 07V336000, 09V399000 (Ford's switch that turns the cruise control off)
    "ford_cruise_switch": fault("Cruise control switch recall: fire risk, also when parked", "occasional", "critical",
                                ["Cruise control that stopped working", "Usually none before it fails"], [PROOF, DEALER], "electrical"),
    # 736 of 3,346 complaints on the 2004-2006 cars are about the structure, most of them this
    "pacifica_cradle_rust": fault("Engine cradle rusts through (cars from salty roads)", "common", "critical",
                                  ["Clunks from the front", "The engine moves when pulling away"],
                                  ["Have the frame checked on a lift", "Ask whether the engine cradle was replaced, with the invoice"], "structure"),
    # 04V113000, 06V432000
    "pacifica_stall": fault("Recalls: the engine can stall while driving (2004-2006 cars)", "occasional", "critical",
                            ["The engine cuts out while driving"], [PROOF, DEALER], "engine"),
    # 12V088000
    "infiniti_fuel_gauge": fault("Fuel gauge recall: it can show fuel when the tank is empty", "common", "major",
                                 ["Fuel gauge that jumps", "The engine cuts out while driving"], [PROOF, "Fill it up and check that the gauge follows"], "fuel"),
    # 17V382000
    "chevrolet_ss_steering": fault("Power steering recall: the steering can suddenly go heavy", "occasional", "critical",
                                   ["Steering warning message"], [PROOF, "Check steering assistance at parking speed"], "steering"),
    # 02V143001, 02V143002
    "mitsubishi_transfer_case": fault("Transfer case recall (all-wheel drive): it can lose oil and lock up", "occasional", "critical",
                                      ["Oil under the gearbox"], [PROOF, "Look for oil under the gearbox"], "transmission"),
    # 00V421001, 00V421002
    "mitsubishi_ball_joint": fault("Front ball joint recall (1995-2000 cars): it can come apart", "occasional", "critical",
                                   ["Clunk over bumps"], [PROOF, "Have the front suspension checked on a lift"], "suspension"),
    # 00V311001, 01V340001
    "mitsubishi_crank_bolt": fault("Crankshaft pulley recall (1997-2001 cars): the power steering can stop", "occasional", "major",
                                   ["Squeal or wobble from the belts"], [PROOF, "Look at the belts with the engine running"], "engine"),
    # 04V421000
    "cougar_fuel_filter": fault("Fuel pump filter recall: the engine can stall", "occasional", "major",
                                ["Hesitation, or loss of power"], [PROOF, "Accelerate hard once, where it is safe and legal"], "fuel"),
    # 39 of 213 complaints on the 2000 Cougar
    "cougar_alternator": fault("Alternator failure (2.5 V6)", "common", "minor",
                               ["Battery light"], ["Check for the battery light with the lights and the heater on"], "electrical", "alternator"),
}

# Line start -> names to add to that line.
NAMES_US = {
    "Chevrolet | Tahoe~GMT400~": "GMC:Suburban~GMT400~1991-1999",
    "Mitsubishi | 3000GT~": "Dodge:Stealth~1990-1996~1990-1996",
    "Mitsubishi | Colt~CA / CJ~": "Mirage~4th / 5th gen~1992-2002, Dodge:Colt~8th gen~1992-1994, Plymouth:Colt~8th gen~1992-1994, Eagle:Summit~2nd gen~1992-1996",
    "Mitsubishi | L200~2nd gen~": "Mighty Max~1986-1996~1986-1996^1, Dodge:Ram 50~1986-1993~1986-1993^1",
    "Mitsubishi | Space Runner~": "Expo~1991-1995~1991-1995^1",
    "Hyundai | Excel~": "Mitsubishi:Precis~1989-1994~1989-1994",
    "Geo | Storm~": "Isuzu:Impulse~2nd gen~1990-1992, Isuzu:Stylus~1990-1993~1990-1993",
    "Ford | Cougar~1998-2002~": "Mercury:Cougar~8th gen~1998-2002",
    "Ford | Expedition~1st gen~": "Lincoln:Blackwood~2001-2003~2001-2003^2",
    "Ford | Explorer~1st / 2nd gen~": "Mazda:Navajo~1991-1994~1991-1994^1",
    "Nissan | 370Z~": "Infiniti:Q40~V36~2014-2015, Infiniti:Q60~V36~2013-2015",
    "Nissan | Armada~2nd gen (Y62)~": "Infiniti:QX56~2nd gen~2010-2013^1",
    "Nissan | Pathfinder~R52~": "Infiniti:JX35~2012-2013~2012-2013^1",
    "Kia | Magentis~": "Optima~1st / 2nd gen (US)~2000-2010^12",
    "Mercedes-Benz | Vito~W447~": "Metris~W447~2015-2023^1",
    "Opel | Kadett~E~": "Pontiac:LeMans~6th gen~1988-1993^1",
    "Scion | xB~1st gen~": "xA~2003-2006~2003-2006^1",
    "Suzuki | Grand Vitara~FT / GT~": "Vitara~2nd gen (US)~1998-2004^1",
    "Jeep | Cherokee~XJ~": "Comanche~MJ~1985-1992^12",
    "Volvo | XC40~1st gen~": "EC40~2024-2026~2024-2026^4",
    "Maserati | GranTurismo~1st gen~": "GranCabrio~1st gen~2010-2019",
    "Maserati | GranTurismo~2nd gen~": "GranCabrio~2nd gen~2023-2026",
}

ALSO_US = {"opel_astra_h": [("Saturn", "Astra", "H", 2007, 2009, ["z18"])]}

NOT_SOLD_US = {
    ("Ford", "Bronco"): [1997, 2019], ("Ford", "GT"): [2007, 2015], ("Buick", "Regal"): [2005, 2009], ("Chrysler", "Pacifica"): [2009, 2015],
    ("Mitsubishi", "Mirage"): [2003, 2011], ("Dodge", "Avenger"): [2001, 2007], ("Volkswagen", "Fox"): [1994, 2004], ("Alfa Romeo", "Spider"): [1994, 1994],
    ("Maserati", "GranCabrio"): [2020, 2022],
}

YEARS_US = {
    ("Ford", "Bronco"): [1992, None], ("Buick", "Regal"): [1988, 2020], ("Chrysler", "Pacifica"): [2003, None], ("Mitsubishi", "Mirage"): [1992, 2024],
    ("Dodge", "Avenger"): [1994, 2014], ("Volkswagen", "Fox"): [1987, 2011], ("Alfa Romeo", "Spider"): [1990, 2010], ("Infiniti", "QX56"): [2004, 2013],
    ("Infiniti", "Q60"): [2013, 2022], ("Kia", "Optima"): [2000, 2020], ("Toyota", "Supra"): [1986, None], ("Audi", "S4"): [1991, 2024],
    ("Audi", "S6"): [1994, 2025], ("Audi", "S5"): [2007, None], ("Audi", "90"): [1987, 1995], ("Chevrolet", "Malibu"): [1997, 2025], ("Fiat", "124 Spider"): 2020,
    ("Mercedes-Benz", "GL"): [2006, 2016], ("Ford", "Ranger"): [1992, None],
}

# Engines with the years they were sold, for names with more than one gap.
ENGINES_US = {
    ("Audi", "S4"): [["2.2 turbo five-cylinder (227 hp)", "gas", 1991, 1994], ["4.2 V8 (276-344 hp)", "gas", 1992, 1994], ["2.7 twin-turbo V6 (265 hp)", "gas", 1997, 2001],
                     ["4.2 V8 (344 hp)", "gas", 2003, 2008], ["3.0 TFSI V6 (333-354 hp)", "gas", 2008, 2024], ["3.0 TDI V6 (341-347 hp)", "diesel", 2019, 2024]],
    ("Audi", "S6"): [["2.2 turbo five-cylinder (230 hp)", "gas", 1994, 1997], ["4.2 V8 (290-340 hp)", "gas", 1994, 1997], ["4.2 V8 (340 hp)", "gas", 1999, 2004],
                     ["5.2 V10 (435 hp)", "gas", 2006, 2011], ["4.0 TFSI V8 (420-450 hp)", "gas", 2012, 2018], ["2.9 TFSI V6 (444-450 hp)", "gas", 2019, 2025],
                     ["3.0 TDI V6 (344-349 hp)", "diesel", 2019, 2025]],
}

# Page id -> [(code, years, cars or None)].
FAULTS_US = {
    "ford_f_150_9th_10th_gen_c": [("fordcruise", [1993, 2003], None)],
    "ford_f_250_8th_9th_gen_c": [("fordcruise", [1993, 1998], None)],
    "ford_f_250_super_duty_1st_2nd_gen_c": [("fordcruise", [1999, 2003], None)],
    "ford_econoline_e_series_3rd_4th_gen_c": [("fordcruise", [1992, 2003], None)],
    "ford_crown_victoria_1991_c": [("fordcruise", [1992, 1998], None)],
    "lincoln_town_car_2nd_gen_c": [("fordcruise", [1992, 1997], None)],
    "lincoln_town_car_3rd_gen_c": [("fordcruise", [1997, 1998], None)],
    "lincoln_mark_viii_1992_c": [("fordcruise", [1993, 1998], None)],
    "ford_explorer_1st_2nd_gen_c": [("fordcruise", [1995, 2001], ["Explorer", "Mountaineer"])],
    "ford_explorer_3rd_4th_gen_c": [("fordcruise", [2002, 2002], None)],
    "ford_explorer_sport_1990_c": [("fordcruise", [2001, 2002], None)],
    "ford_expedition_1st_gen_c": [("fordcruise", [1997, 2002], None)],
    "ford_excursion_1999_c": [("fordcruise", [2000, 2003], None)],
    "ford_windstar_1994_c": [("fordcruise", [1995, 2003], None)],
    "ford_ranger_1st_gen_us_c": [("fordcruise", [1998, 2003], None)],
    "mitsubishi_3000gt_1990_c": [("mitsutransfer", [1991, 1999], None)],
    "mitsubishi_eclipse_1st_3rd_gen_c": [("balljoint", [1995, 1999], None)],
    "mitsubishi_galant_e50_ea_c": [("balljoint", [1994, 1998], None)],
    "eagle_talon_1989_c": [("balljoint", [1995, 1998], ["Talon"])],
    "mitsubishi_colt_ca_cj_c": [("crankbolt", [1997, 2001], ["Mirage"])],
    "ford_cougar_1998_c": [("cougarfilter", [1999, 2002], None), ("cougaralt", [1998, 2002], None)],
}

LINES_US = """
Ford | Bronco~5th gen~1992-1996 | suv | 4.9 six-cylinder (145-150 hp)~g; 5.0/5.8 V8 (185-210 hp)~g | fordcruise:1993-1996,rusttruck | tough,4x4
Ford | GT~2004-2006~2004-2006 | coupe | 5.4 V8 (550 hp)~g | |
Ford | GT~2nd gen~2016-2022 | coupe | 3.5 EcoBoost V6 (647-660 hp)~g | |
Ford | Festiva~1987-1993~1987-1993 | hatchback | 1.3 (58-63 hp)~g | belt,rust2 | cheap,simple
Ford | Ranger~US~1992-1997 | pickup | 2.3 (98-112 hp)~g; 3.0/4.0 V6 (140-160 hp)~g | fordcruise:1995-1997,rusttruck | tough,simple
Mercury | Capri~2nd gen~1991-1994 | convertible | 1.6 (100-132 hp)~g | belt,rust2 | cheap
Buick | Regal~3rd gen~1988-1996 | sedan,coupe | 2.8/3.1 V6 (125-160 hp)~g; 3.8 V6 (165-205 hp)~g | gasket@1,gmsteer:1996-1996 | comf,cheap
Buick | Regal~4th gen~1997-2004 | sedan | 3.1 V6 (155-160 hp)~g; 3.8 V6 (195-240 hp)~g | gasket@1,gmoilfire@2:1997-2004,gmsteer:1997-1998 | comf
Buick | Riviera~7th gen~1986-1993, Oldsmobile:Toronado~4th gen~1986-1992 | coupe | 3.8 V6 (140-170 hp)~g | |
Cadillac | Allante~1987-1993~1987-1993 | convertible | 4.1/4.5 V8 (170-200 hp)~g; 4.6 V8 (290-295 hp)~g | northstar@2 | comf
Chevrolet | SS~2013-2017~2013-2017 | sedan | 6.2 V8 (415 hp)~g | sssteer:2014-2016 | rwd,fun
Chevrolet | G-Series~3rd gen~1971-1996, GMC:Vandura~3rd gen~1971-1996, GMC:Rally~3rd gen~1971-1996 | van | 4.3 V6 (150-165 hp)~g; 5.0/5.7/7.4 V8 (165-230 hp)~g; 6.2/6.5 V8 diesel (130-160 hp)~d | rusttruck | tough,simple
Chrysler | Pacifica~1st gen (CS)~2003-2008 | suv | 3.5/3.8 V6 (200-255 hp)~g; 4.0 V6 (253 hp)~g | paccradle,pacstall@1:2004-2006 | roomy,comf
Dodge | Dynasty~1988-1993~1988-1993, Chrysler:Imperial~7th gen~1990-1993^2 | sedan | 2.5 (100 hp)~g; 3.0-3.8 V6 (136-150 hp)~g | auto,rust2 | comf,cheap
Dodge | Daytona~1984-1993~1984-1993 | coupe | 2.2/2.5 (93-224 hp)~g; 3.0 V6 (141 hp)~g | belt,rust2 | cheap
Dodge | D-Series~1st gen Ram~1981-1993, Ramcharger~2nd gen~1981-1993^2 | pickup,suv | 3.7/3.9 six-cylinder (95-180 hp)~g; 5.2/5.9 V8 (145-230 hp)~g; 5.9 diesel (160 hp)~d | rusttruck | tough,simple
Dodge | Avenger~1st gen~1994-2000 | coupe | 2.0 (140 hp)~g; 2.5 V6 (155-163 hp)~g | balljoint:1995-2000,belt | drive
Infiniti | M45~Y34~2002-2004 | sedan | 4.5 V8 (340 hp)~g | m45gauge:2003-2004 | drive,rwd
Infiniti | M30~1990-1992~1990-1992 | coupe,convertible | 3.0 V6 (162 hp)~g | |
Isuzu | Pickup~1988-1995~1988-1995 | pickup | 2.3/2.6 (96-120 hp)~g; 3.1 V6 (120 hp)~g | belt@1,rustframe | simple,tough
Isuzu | VehiCROSS~1997-2001~1997-2001 | suv | 3.2/3.5 V6 (212-218 hp)~g | |
Lexus | LFA~2010-2012~2010-2012 | coupe | 4.8 V10 (552-563 hp)~g | |
Maserati | Coupe~M138~2001-2007, Spyder~M138~2001-2007 | coupe,convertible | 4.2 V8 (390-400 hp)~g | |
Mercedes-Benz | SLR McLaren~C199~2003-2010 | coupe,convertible | 5.4 V8 (617-641 hp)~g | |
Nissan | Stanza~1986-1992~1986-1992 | sedan | 2.0/2.4 (94-138 hp)~g | rust2 | rel,simple
Saab | 9-4X~2010-2011~2010-2011 | suv | 3.0 V6 (265 hp)~g; 2.8 turbo V6 (300 hp)~g | |
Subaru | Leone~3rd gen~1984-1994, Loyale~1989-1994~1989-1994 | sedan,estate,hatchback | 1.6/1.8 boxer (74-120 hp)~g | belt,rust | simple,4x4
Tesla | Roadster~1st gen~2008-2012 | convertible | Electric (248-288 hp)~e | |
Toyota | Cressida~X80~1988-1992 | sedan | 3.0 six-cylinder (190 hp)~g | |
Toyota | Supra~A70~1986-1993 | coupe | 2.0-3.0 six-cylinder (105-276 hp)~g | |
Volkswagen | Cabriolet~Mk1~1979-1993 | convertible | 1.6/1.8 (75-112 hp)~g | belt,rust | simple,cheap
Volkswagen | Fox~1st gen (US)~1987-1993 | sedan,estate,coupe | 1.8 (81-100 hp)~g | belt,rust2 | cheap,simple
Alfa Romeo | Spider~Series 4~1990-1993 | convertible | 1.6/2.0 (106-126 hp)~g | rust | rwd,fun
Audi | S6~C4~1994-1997, S4~C4~1991-1994 | sedan,estate | 2.2 turbo five-cylinder (227-326 hp)~g; 4.2 V8 (276-326 hp)~g | belt,rust | drive
"""

TOO_NEW_US = """
Acura | ADX~1st gen~2025-2026 | suv | 1.5 turbo (190 hp)~g
Audi | S5~B10~2024-2026 | sedan,estate | 3.0 TFSI V6 (362-367 hp)~g
"""
