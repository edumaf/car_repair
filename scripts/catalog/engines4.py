# Engines as sold (Europe; US engines for US-market models). Batch 4: US makes, Eastern Europe, Korea/China, exotics.
# Fuel: g petrol/gas, d diesel, h hybrid or plug-in hybrid, e electric. Mild hybrids count as petrol/diesel.
E = {
 "Chevrolet": {
  "Blazer": "2.0 turbo|g; 2.5|g; 3.6 V6|g; Electric (2024)|e", "Bolt EUV": "Electric|e", "Bolt EV": "Electric|e", "Camaro": "2.0 turbo|g; 3.6 V6|g; 6.2 V8|g",
  "Captiva": "2.4|g; 3.2 V6|g; 2.0 VCDi / 2.2 VCDi|d", "Colorado": "2.5|g; 2.7 turbo|g; 3.6 V6|g; 2.8 Duramax diesel|d", "Corvette": "5.7 / 6.0 / 6.2 V8|g; 5.5 V8 (Z06)|g; 6.2 V8 hybrid (E-Ray)|h",
  "Epica": "2.0|g; 2.5|g; 2.0 VCDi|d", "Express": "4.3 V6|g; 4.8 / 5.3 / 6.0 / 6.6 V8|g; 2.8 / 6.6 Duramax diesel|d", "Impala": "2.5|g; 3.5 / 3.6 / 3.9 V6|g; 5.3 V8|g",
  "Lacetti": "1.4|g; 1.6|g; 1.8|g; 2.0 VCDi|d", "Matiz": "0.8|g; 1.0|g", "Nubira": "1.4|g; 1.6|g; 1.8|g; 2.0 VCDi|d", "Orlando": "1.4 turbo|g; 1.8|g; 2.0 VCDi|d; 1.7 VCDi|d",
  "Silverado 1500": "4.3 V6|g; 2.7 turbo|g; 4.8 / 5.3 / 6.2 V8|g; 3.0 Duramax diesel|d; Electric (EV)|e", "Silverado 2500HD": "6.0 / 6.6 V8|g; 6.6 Duramax diesel|d",
  "Sonic": "1.4 turbo|g; 1.8|g", "Spark": "1.0|g; 1.2|g; 1.4 (US)|g; Electric (Spark EV)|e", "Suburban": "5.3 / 6.2 V8|g; 3.0 Duramax diesel|d",
  "Tahoe": "5.3 / 6.2 V8|g; 3.0 Duramax diesel|d", "Trailblazer": "4.2|g; 5.3 V8|g; 1.2 / 1.3 turbo (2021)|g", "Traverse": "3.6 V6|g; 2.5 turbo (2024)|g",
  "Trax": "1.4 turbo|g; 1.6|g; 1.7 VCDi|d; 1.2 turbo (2024)|g", "Volt": "1.4 / 1.5 plug-in hybrid (range extender)|h",
 },
 "Chrysler": {
  "200": "2.4|g; 3.6 V6|g", "300": "3.5 / 3.6 V6|g; 5.7 / 6.1 / 6.4 V8|g; 3.0 V6 CRD diesel|d", "Grand Voyager": "2.4|g; 3.3 / 3.8 / 3.6 V6|g; 2.5 / 2.8 CRD diesel|d",
  "Pacifica": "3.6 V6|g; 3.6 V6 plug-in hybrid|h", "PT Cruiser": "1.6|g; 2.0|g; 2.4|g; 2.4 turbo|g; 2.2 CRD diesel|d", "Sebring": "2.0|g; 2.4|g; 2.7 V6|g; 3.5 V6|g; 2.0 CRD diesel|d",
  "Town & Country": "3.3 / 3.8 / 3.6 V6|g; 4.0 V6|g", "Voyager": "2.4|g; 3.3 V6|g; 3.6 V6 (2020)|g; 2.5 / 2.8 CRD diesel|d",
 },
 "Dodge": {
  "Avenger": "2.0|g; 2.4|g; 2.7 V6|g; 3.6 V6|g; 2.0 CRD diesel|d", "Caliber": "1.8|g; 2.0|g; 2.4|g; 2.0 CRD diesel|d", "Challenger": "3.5 / 3.6 V6|g; 5.7 / 6.1 / 6.4 V8|g; 6.2 V8 supercharged|g",
  "Charger": "2.7 / 3.5 / 3.6 V6|g; 5.7 / 6.1 / 6.4 V8|g; 6.2 V8 supercharged|g; Electric (Daytona, 2024)|e", "Dart": "1.4 turbo|g; 2.0|g; 2.4|g",
  "Durango": "3.6 V6|g; 4.7 / 5.7 / 6.4 V8|g; 6.2 V8 supercharged|g", "Grand Caravan": "2.4|g; 3.3 / 3.8 / 3.6 V6|g; 4.0 V6|g",
  "Hornet": "2.0 turbo|g; 1.3 turbo plug-in hybrid|h", "Journey": "2.4|g; 2.7 / 3.5 / 3.6 V6|g; 2.0 CRD diesel|d", "Neon": "2.0|g; 2.4 turbo (SRT-4)|g",
  "Nitro": "3.7 V6|g; 4.0 V6|g; 2.8 CRD diesel|d", "Ram 1500": "3.7 / 3.9 V6|g; 4.7 / 5.2 / 5.7 / 5.9 V8|g",
 },
 "Jeep": {
  "Avenger": "1.2 turbo (100 hp)|g; 1.2 mild hybrid|g; Electric|e", "Commander": "3.7 V6|g; 4.7 / 5.7 V8|g; 3.0 V6 CRD diesel|d", "Gladiator": "3.6 V6|g; 3.0 V6 diesel|d",
  "Grand Wagoneer": "6.4 V8|g; 3.0 twin-turbo I6|g", "Liberty": "2.4|g; 3.7 V6|g; 2.5 / 2.8 CRD diesel|d", "Patriot": "2.0|g; 2.4|g; 2.0 / 2.2 CRD diesel|d", "Wagoneer": "5.7 V8|g; 3.0 twin-turbo I6|g",
 },
 "Buick": {
  "Enclave": "3.6 V6|g; 2.5 turbo (2024)|g", "Encore": "1.4 turbo|g", "Encore GX": "1.2 / 1.3 turbo|g", "Envision": "2.0 turbo|g; 2.5|g", "LaCrosse": "2.4 hybrid assist|g; 3.0 / 3.6 V6|g; 3.8 V6|g",
  "Lucerne": "3.8 / 3.9 V6|g; 4.6 V8|g", "Regal": "2.0 turbo|g; 2.4|g; 3.6 V6|g", "Verano": "1.4 turbo|g; 2.0 turbo|g; 2.4|g",
 },
 "Cadillac": {
  "ATS": "2.0 turbo|g; 2.5|g; 3.6 V6|g; 3.6 twin-turbo V6 (ATS-V)|g", "CT4": "2.0 turbo|g; 2.7 turbo|g", "CT5": "2.0 turbo|g; 3.0 twin-turbo V6|g; 6.2 V8 supercharged|g",
  "CTS": "2.0 turbo|g; 2.8 / 3.0 / 3.6 V6|g; 6.2 V8|g; 2.9 V6 diesel (Europe)|d", "Escalade": "6.0 / 6.2 V8|g; 3.0 Duramax diesel|d; Electric (IQ)|e", "Lyriq": "Electric|e",
  "SRX": "3.0 / 3.6 V6|g; 4.6 V8|g", "XT4": "2.0 turbo|g", "XT5": "2.0 turbo|g; 3.6 V6|g", "XT6": "2.0 turbo|g; 3.6 V6|g", "XTS": "3.6 V6|g; 3.6 twin-turbo V6|g",
 },
 "GMC": {
  "Acadia": "2.0 / 2.5 turbo|g; 3.6 V6|g", "Canyon": "2.5|g; 2.7 turbo|g; 3.6 V6|g; 2.8 Duramax diesel|d", "Hummer EV": "Electric AWD|e", "Savana": "4.3 V6|g; 4.8 / 6.0 / 6.6 V8|g; 2.8 / 6.6 Duramax diesel|d",
  "Sierra 1500": "4.3 V6|g; 2.7 turbo|g; 4.8 / 5.3 / 6.2 V8|g; 3.0 Duramax diesel|d; Electric (EV)|e", "Sierra 2500HD": "6.0 / 6.6 V8|g; 6.6 Duramax diesel|d",
  "Terrain": "1.5 / 2.0 turbo|g; 2.4|g; 3.0 / 3.6 V6|g; 1.6 diesel|d", "Yukon": "5.3 / 6.2 V8|g; 3.0 Duramax diesel|d",
 },
 "Lincoln": {
  "Aviator": "4.6 V8|g; 3.0 twin-turbo V6|g; 3.0 twin-turbo V6 plug-in hybrid|h", "Continental": "3.7 V6|g; 2.7 / 3.0 twin-turbo V6|g; 4.6 V8 (1990s)|g",
  "Corsair": "2.0 / 2.3 turbo|g; 2.5 plug-in hybrid|h", "MKC": "2.0 / 2.3 turbo|g", "MKX": "3.5 / 3.7 V6|g; 2.7 twin-turbo V6|g", "MKZ": "3.0 / 3.5 / 3.7 V6|g; 2.0 turbo|g; 2.0 hybrid|h",
  "Nautilus": "2.0 turbo|g; 2.7 twin-turbo V6|g; 2.0 turbo hybrid (2024)|h", "Navigator": "5.4 V8|g; 3.5 twin-turbo V6|g",
 },
 "Ram": {
  "1500": "3.6 V6 (eTorque)|g; 5.7 V8 (eTorque)|g; 3.0 EcoDiesel V6|d; 3.0 twin-turbo I6 (2025)|g; 6.2 V8 supercharged (TRX)|g", "1500 Classic": "3.6 V6|g; 5.7 V8|g; 3.0 EcoDiesel V6|d",
  "2500": "6.4 V8|g; 5.7 V8|g; 6.7 Cummins diesel|d", "3500": "6.4 V8|g; 6.7 Cummins diesel|d", "ProMaster": "3.6 V6|g; 3.0 EcoDiesel|d; Electric|e", "ProMaster City": "2.4|g",
 },
 "Rivian": {"R1S": "Electric dual / quad motor|e", "R1T": "Electric dual / quad motor|e", "R2": "Electric|e"},
 "Lucid": {"Air": "Electric|e", "Gravity": "Electric|e"},
 "Fisker": {"Karma": "2.0 turbo plug-in hybrid (range extender)|h", "Ocean": "Electric|e"},
 "Hummer": {"H2": "6.0 / 6.2 V8|g", "H3": "3.5 / 3.7|g; 5.3 V8|g"},
 "Daewoo": {
  "Cielo": "1.5|g; 1.5 16v|g", "Espero": "1.5|g; 1.8|g; 2.0|g", "Kalos": "1.2|g; 1.4|g; 1.4 16v|g", "Lacetti": "1.4|g; 1.6|g; 1.8|g", "Lanos": "1.3|g; 1.5|g; 1.6 16v|g",
  "Leganza": "2.0|g; 2.2|g", "Matiz": "0.8|g; 1.0|g", "Nexia": "1.5|g; 1.6|g", "Nubira": "1.6|g; 2.0|g", "Tacuma": "1.6|g; 1.8|g; 2.0|g", "Tico": "0.8|g",
 },
 "Lada": {
  "2107": "1.5|g; 1.6|g", "2110": "1.5|g; 1.6|g", "4x4": "1.7|g", "Granta": "1.6 (87-106 hp)|g", "Kalina": "1.4|g; 1.6|g", "Largus": "1.6 8v|g; 1.6 16v|g",
  "Niva": "1.6|g; 1.7|g; 1.9 D (Peugeot)|d", "Niva Legend": "1.7|g", "Niva Travel": "1.7|g", "Priora": "1.6|g", "Samara": "1.3|g; 1.5|g; 1.6|g",
  "Vesta": "1.6|g; 1.8|g; 1.6 CNG|g", "XRAY": "1.6|g; 1.8|g",
 },
 "ARO": {"10": "1.3 (Dacia)|g; 1.4|g; 1.6|g; 1.9 D|d", "24 Series": "2.5|g; 3.1|g; 2.4 D|d; 2.5 TD|d; 3.1 D|d", "240": "2.5|g; 3.1 D|d", "244": "2.5|g; 2.4 D|d; 3.1 D|d"},
 "Daihatsu": {
  "Charade": "1.0|g; 1.3|g; 1.5|g; 1.0 (2011)|g; 1.4 D|d", "Copen": "0.7 turbo|g; 1.3|g", "Cuore": "0.85|g; 1.0|g", "Materia": "1.3|g; 1.5|g",
  "Sirion": "1.0|g; 1.3|g; 1.5|g", "Terios": "1.3|g; 1.5|g", "YRV": "1.0|g; 1.3|g; 1.3 turbo|g",
 },
 "Isuzu": {"D-Max": "1.9 diesel|d; 2.5 diesel|d; 3.0 diesel|d", "Rodeo": "2.4|g; 3.2 V6|g; 2.5 diesel|d; 3.0 diesel|d", "Trooper": "3.2 / 3.5 V6|g; 3.0 DTi|d; 3.1 TD|d"},
 "Iveco": {"Daily": "2.3 diesel|d; 2.8 diesel|d; 3.0 diesel|d; 3.0 CNG|g; Electric (eDaily)|e"},
 "KGM / SsangYong": {
  "Actyon": "2.3|g; 2.0 Xdi / e-XDi|d", "Korando": "1.5 turbo|g; 2.0|g; 2.0 / 2.2 e-XDi|d; 2.9 TD|d; Electric (2022)|e", "Kyron": "2.3|g; 2.0 Xdi|d; 2.7 Xdi|d", "Musso": "2.3|g; 2.2 e-XDi|d; 2.9 D / TD|d",
  "Rexton": "2.3 / 3.2|g; 2.0 / 2.2 e-XDi|d; 2.7 Xdi|d", "Rodius": "2.7 Xdi|d; 2.0 / 2.2 e-XDi|d", "Tivoli": "1.2 / 1.5 turbo|g; 1.6|g; 1.6 e-XDi|d",
  "Torres": "1.5 turbo|g; Electric (EVX)|e", "XLV": "1.6|g; 1.5 turbo|g; 1.6 e-XDi|d",
 },
 "Great Wall": {"Hover": "2.4|g; 2.0 / 2.8 diesel|d", "Ora 03": "Electric|e", "Ora 07": "Electric|e", "Steed": "2.0 / 2.2|g; 2.0 / 2.5 diesel|d", "Wey 05": "1.5 turbo plug-in hybrid|h", "Wingle": "2.2|g; 2.5 / 2.8 diesel|d"},
 "DR": {"DR 1": "Electric|e; 1.5|g", "DR 3": "1.5|g; 1.5 LPG|g; Electric|e", "DR 4": "1.5 / 1.6|g", "DR 5": "1.5 / 1.6|g; 1.5 LPG|g", "DR 6": "1.5 / 1.6 turbo|g; Plug-in hybrid|h"},
 "Aiways": {"U5": "Electric|e", "U6": "Electric|e"},
 "Lynk & Co": {"01": "1.5 plug-in hybrid|h; 1.5 hybrid|h", "02": "Electric (2024)|e; 1.5 turbo|g", "08": "1.5 plug-in hybrid|h"},
 "Maxus": {"Deliver 9": "2.0 diesel|d; Electric (eDeliver 9)|e", "eDeliver 3": "Electric|e", "Euniq 5": "Electric|e", "MIFA 9": "Electric|e", "T90": "Electric (T90 EV)|e; 2.0 diesel|d"},
 "NIO": {"EL6": "Electric AWD|e", "EL7": "Electric AWD|e", "ET5": "Electric AWD|e", "ET7": "Electric AWD|e"},
 "Xpeng": {"G6": "Electric|e", "G9": "Electric|e", "P7": "Electric|e"},
 "Zeekr": {"001": "Electric|e", "7X": "Electric|e", "X": "Electric|e"},
 "Ferrari": {
  "296": "3.0 V6 plug-in hybrid|h", "458": "4.5 V8|g", "488": "3.9 twin-turbo V8|g", "812": "6.5 V12|g", "California": "4.3 V8|g; 3.9 twin-turbo V8 (T)|g", "F8": "3.9 twin-turbo V8|g",
  "F430": "4.3 V8|g", "Portofino": "3.9 twin-turbo V8|g", "Purosangue": "6.5 V12|g", "Roma": "3.9 twin-turbo V8|g", "SF90": "4.0 twin-turbo V8 plug-in hybrid|h",
 },
 "Lamborghini": {"Aventador": "6.5 V12|g", "Gallardo": "5.0 / 5.2 V10|g", "Huracán": "5.2 V10|g", "Revuelto": "6.5 V12 plug-in hybrid|h", "Urus": "4.0 twin-turbo V8|g; 4.0 V8 plug-in hybrid (SE)|h"},
 "McLaren": {"570S": "3.8 twin-turbo V8|g", "720S": "4.0 twin-turbo V8|g", "750S": "4.0 twin-turbo V8|g", "Artura": "3.0 V6 plug-in hybrid|h", "GT": "4.0 twin-turbo V8|g"},
 "Aston Martin": {"DB7": "3.2 I6 supercharged|g; 5.9 V12|g", "DB9": "5.9 V12|g", "DB11": "4.0 twin-turbo V8|g; 5.2 twin-turbo V12|g", "DB12": "4.0 twin-turbo V8|g", "DBS": "5.9 V12|g; 5.2 twin-turbo V12|g", "DBX": "4.0 twin-turbo V8|g", "Rapide": "5.9 V12|g", "Vantage": "4.3 / 4.7 V8|g; 4.0 twin-turbo V8|g; 5.9 V12|g"},
 "Bentley": {"Bentayga": "4.0 twin-turbo V8|g; 6.0 W12|g; 3.0 V6 plug-in hybrid|h; 4.0 V8 diesel|d", "Continental GT": "4.0 twin-turbo V8|g; 6.0 W12|g; 4.0 V8 plug-in hybrid (2024)|h", "Flying Spur": "4.0 twin-turbo V8|g; 6.0 W12|g; 2.9 V6 plug-in hybrid|h", "Mulsanne": "6.75 V8|g"},
 "Rolls-Royce": {"Cullinan": "6.75 V12|g", "Dawn": "6.6 V12|g", "Ghost": "6.6 / 6.75 V12|g", "Phantom": "6.75 V12|g", "Spectre": "Electric|e", "Wraith": "6.6 V12|g"},
 "Maserati": {"Ghibli": "2.0 mild hybrid|g; 3.0 V6 twin-turbo|g; 3.8 V8|g; 3.0 V6 diesel|d", "GranTurismo": "4.2 / 4.7 V8|g; 3.0 V6 twin-turbo (2023)|g; Electric (Folgore)|e", "Grecale": "2.0 mild hybrid|g; 3.0 V6 twin-turbo|g; Electric (Folgore)|e", "Levante": "2.0 mild hybrid|g; 3.0 V6 twin-turbo|g; 3.8 V8|g; 3.0 V6 diesel|d", "MC20": "3.0 V6 twin-turbo|g", "Quattroporte": "4.2 / 4.7 V8|g; 3.0 V6 twin-turbo|g; 3.8 V8|g; 3.0 V6 diesel|d"},
 "Tesla": {},
}
del E["Tesla"]
