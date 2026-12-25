#!/usr/bin/env python3
"""Cars sold outside Europe and the US, and popular classics (2026-12, "60 critics" round).

Adds names to data/catalog.json; names already there are left alone, except the ones in EXTEND. AI-drafted from
general knowledge, like the rest of the catalog: owner/mechanic to review. Run: python3 scripts/catalog/world_2026.py

One line per car: name | body | years | engines. Body: h hatchback, s sedan, e estate, u suv, m mpv, v van, p pickup,
c coupe, r convertible. Years "2012-" = still sold; "2001-2009,2015-" = not sold in between. Engine "1.5:g" (g gas,
d diesel, h hybrid, e ev), with its own years when they differ: "2.8:d:2012-2020".
"""
import json
import pathlib

CARS = {
    # Australia and New Zealand
    'Holden': '''
Commodore | s e | 1978-2020 | 3.0 V6:g:2009-2013, 3.6 V6:g:2004-2020, 3.8 V6:g:1988-2004, 5.0 V8:g:1978-1999, 5.7 V8:g:1999-2006, 6.0 V8:g:2006-2015, 6.2 V8:g:2015-2017, 2.0 turbo:g:2018-2020, 2.0 diesel:d:2018-2020
Ute | p | 1990-2017 | 3.6 V6:g:2004-2017, 3.8 V6:g:1990-2004, 5.0 V8:g:1990-1999, 5.7 V8:g:2000-2006, 6.0 V8:g:2006-2015, 6.2 V8:g:2015-2017
Statesman | s | 1990-2010 | 3.6 V6:g:2004-2010, 3.8 V6:g:1990-2004, 5.0 V8:g:1990-1999, 5.7 V8:g:1999-2006, 6.0 V8:g:2006-2010
Caprice | s | 1990-2017 | 3.6 V6:g:2004-2017, 5.0 V8:g:1990-1999, 5.7 V8:g:1999-2006, 6.0 V8:g:2006-2015, 6.2 V8:g:2015-2017
Monaro | c | 2001-2005 | 3.8 V6 supercharged:g, 5.7 V8:g
Astra | h s e | 1984-2020 | 1.4 turbo:g, 1.5:g, 1.6:g, 1.6 turbo:g, 1.8:g, 2.0 turbo:g, 2.2:g, 1.7 CDTi:d, 1.9 CDTi:d, 2.0 CDTi:d
Barina | h s | 1985-2018 | 1.2:g, 1.3:g, 1.4:g, 1.4 turbo:g, 1.6:g
Barina Spark | h | 2010-2015 | 1.2:g
Spark | h | 2015-2018 | 1.4:g
Cruze | s h e | 2009-2016 | 1.4 turbo:g, 1.6 turbo:g, 1.8:g, 2.0 diesel:d
Captiva | u | 2006-2018 | 2.4:g, 3.0 V6:g:2011-2018, 3.2 V6:g:2006-2010, 2.0 diesel:d:2006-2010, 2.2 diesel:d:2011-2018
Colorado | p | 2008-2020 | 2.4:g:2008-2012, 3.6 V6:g:2008-2012, 3.0 diesel:d:2008-2012, 2.5 diesel:d:2012-2013, 2.8 diesel:d:2012-2020
Colorado 7 | u | 2012-2016 | 2.8 diesel:d
Trailblazer | u | 2016-2020 | 2.8 diesel:d
Rodeo | p | 1980-2008 | 2.0:g, 2.4:g, 2.6:g, 3.2 V6:g, 3.5 V6:g, 3.6 V6:g, 2.5 diesel:d, 2.8 diesel:d, 3.0 diesel:d
Trax | u | 2013-2020 | 1.4 turbo:g, 1.8:g
Equinox | u | 2017-2020 | 1.5 turbo:g, 2.0 turbo:g, 1.6 diesel:d
Acadia | u | 2018-2020 | 3.6 V6:g
Viva | h s e | 2005-2009 | 1.8:g
Epica | s | 2007-2011 | 2.5:g, 2.0 diesel:d
Vectra | s h e | 1997-2006 | 1.8:g, 2.0:g, 2.2:g, 2.5 V6:g, 2.6 V6:g, 3.2 V6:g
Zafira | m | 2001-2005 | 1.8:g, 2.2:g
Frontera | u | 1995-2004 | 2.0:g, 2.2:g, 3.2 V6:g
Jackaroo | u | 1981-2002 | 2.0:g, 2.3:g, 2.6:g, 3.2 V6:g, 3.5 V6:g, 2.2 diesel:d, 2.8 diesel:d, 3.0 diesel:d, 3.1 diesel:d
Volt | h | 2012-2015 | 1.4 plug-in hybrid:h
''',
    'Ford': '''
Falcon | s e | 1960-2016 | 4.0 six:g:1992-2016, 4.0 turbo six:g:2002-2016, 2.0 EcoBoost:g:2012-2016, 5.0 V8:g, 5.4 V8:g:2002-2010
Falcon Ute | p | 1961-2016 | 4.0 six:g:1992-2016, 4.0 turbo six:g:2004-2016, 5.0 V8:g, 5.4 V8:g:2002-2010
Fairlane | s | 1959-2007 | 4.0 six:g:1992-2007, 5.0 V8:g, 5.4 V8:g:2003-2007
Territory | u | 2004-2016 | 4.0 six:g, 4.0 turbo six:g:2006-2009, 2.7 V6 diesel:d:2011-2016
Laser | h s | 1981-2002 | 1.3:g, 1.5:g, 1.6:g, 1.6 turbo:g, 1.8:g, 1.8 turbo:g, 2.0:g
EcoSport (South America) | u | 2003-2012 | 1.0 supercharged:g, 1.6:g, 2.0:g, 1.4 diesel:d
Everest | u | 2003- | 2.5 diesel:d:2003-2015, 3.0 diesel:d:2003-2015, 2.2 diesel:d:2015-2022, 3.2 diesel:d:2015-2022, 2.0 diesel:d:2018-, 3.0 V6 diesel:d:2022-, 2.3 EcoBoost:g:2015-
Endeavour | u | 2003-2021 | 2.5 diesel:d:2003-2015, 3.0 diesel:d:2007-2015, 2.2 diesel:d:2016-2019, 3.2 diesel:d:2016-2019, 2.0 diesel:d:2020-2021
Courier | p | 1977-2013 | 1.8:g, 2.0:g, 2.2:g, 2.6:g, 4.0 V6:g, 2.2 diesel:d, 2.5 diesel:d
Bantam | p | 1983-2011 | 1.3:g, 1.6:g, 1.8 diesel:d
Figo | h | 2010-2021 | 1.2:g, 1.5:g:2015-2021, 1.4 diesel:d:2010-2015, 1.5 diesel:d:2015-2021
Figo Aspire | s | 2015-2021 | 1.2:g, 1.5:g, 1.5 diesel:d
Ikon | s | 1999-2011 | 1.3:g, 1.4:g, 1.6:g, 1.8 diesel:d, 1.4 diesel:d
Capri (classic) | c | 1969-1986 | 1.3:g, 1.6:g, 2.0:g, 2.3 V6:g, 2.8 V6:g, 3.0 V6:g
Cortina | s e | 1962-1982 | 1.2:g, 1.3:g, 1.5:g, 1.6:g, 2.0:g, 2.3 V6:g
Taunus | s e c | 1970-1982 | 1.3:g, 1.6:g, 2.0:g, 2.3 V6:g
Granada | s e | 1972-1994 | 1.8:g, 2.0:g, 2.3 V6:g, 2.4 V6:g, 2.8 V6:g, 2.9 V6:g, 3.0 V6:g, 2.1 diesel:d, 2.5 diesel:d
Escort (classic) | s e h | 1968-1990 | 1.1:g, 1.3:g, 1.6:g, 2.0:g, 1.6 diesel:d
Fiesta (classic) | h | 1976-1989 | 0.96:g, 1.1:g, 1.3:g, 1.4:g, 1.6:g, 1.6 diesel:d
Mustang (classic) | c r | 1964-1978 | 2.8 six:g, 3.3 six:g, 4.1 six:g, 4.7 V8:g, 5.0 V8:g, 5.8 V8:g, 6.4 V8:g, 7.0 V8:g
Bronco (classic) | u | 1966-1991 | 2.8 six:g, 3.3 six:g, 4.9 six:g, 5.0 V8:g, 5.8 V8:g, 6.6 V8:g
F-100 | p | 1953-1983 | 3.7 six:g, 3.9 six:g, 4.9 six:g, 4.8 V8:g, 5.0 V8:g, 5.8 V8:g, 5.9 V8:g, 6.4 V8:g
''',
    'Mitsubishi': '''
Triton | p | 1986- | 2.4:g, 2.5 diesel:d:1996-2015, 2.8 diesel:d:1996-2006, 3.2 diesel:d:2006-2009, 2.4 diesel:d:2015-, 3.0 V6:g:1986-2009, 3.5 V6:g:2006-2009
Lancer Evolution | s | 1992-2016 | 2.0 turbo:g
Shogun | u | 1982-2018 | 3.0 V6:g, 3.5 V6:g, 3.8 V6:g, 2.5 diesel:d, 2.8 diesel:d, 3.2 diesel:d:1999-2018
Shogun Sport | u | 1998-2008,2018-2021 | 3.0 V6:g:1998-2008, 2.5 diesel:d:1998-2008, 2.4 diesel:d:2018-2021
Shogun Pinin | u | 1999-2006 | 1.8:g, 2.0:g
Magna | s e | 1985-2005 | 2.4:g, 2.6:g, 3.0 V6:g, 3.5 V6:g
380 | s | 2005-2008 | 3.8 V6:g
Challenger | u | 1998-2015 | 3.0 V6:g:1998-2006, 2.5 diesel:d:2009-2015
Xpander | m | 2017- | 1.5:g, 1.6 hybrid:h:2024-
Attrage | s | 2013- | 1.2:g
Delica | v m | 1979- | 2.0:g, 2.4:g, 3.0 V6:g, 2.2 diesel:d, 2.5 diesel:d, 2.8 diesel:d
FTO | c | 1994-2000 | 1.8:g, 2.0 V6:g
GTO | c | 1990-2001 | 3.0 V6:g, 3.0 V6 twin-turbo:g
Destinator | u | 2025- | 1.5 turbo:g
''',
    'Toyota': '''
Fortuner | u | 2004- | 2.7:g, 4.0 V6:g, 2.5 diesel:d:2005-2015, 3.0 diesel:d:2004-2015, 2.4 diesel:d:2015-, 2.8 diesel:d:2015-
Innova | m | 2004- | 2.0:g, 2.7:g, 2.5 diesel:d:2004-2016, 2.4 diesel:d:2015-, 2.8 diesel:d:2015-2020, 2.0 hybrid:h:2022-
Etios | s h | 2010-2023 | 1.2:g, 1.3:g, 1.5:g, 1.4 diesel:d
Vios | s | 2002- | 1.3:g, 1.5:g, 1.5 hybrid:h:2023-
Avanza | m | 2003- | 1.3:g, 1.5:g
Rush | u | 2006- | 1.5:g
Raize | u | 2019- | 1.0 turbo:g, 1.2:g, 1.2 hybrid:h
Wigo | h | 2014- | 1.0:g
Agya | h | 2013- | 1.0:g, 1.2:g
Glanza | h | 2019- | 1.2:g
Vitz | h | 1999-2020 | 1.0:g, 1.3:g, 1.5:g, 1.5 hybrid:h:2017-2020
Belta | s | 2005-2012 | 1.0:g, 1.3:g
Corolla Axio | s | 2006-2025 | 1.3:g, 1.5:g, 1.8:g, 1.5 hybrid:h:2013-2025
Corolla Fielder | e | 2000-2025 | 1.5:g, 1.8:g, 1.5 hybrid:h:2013-2025
Corolla Spacio | m | 1997-2007 | 1.5:g, 1.6:g, 1.8:g
Probox | e v | 2002- | 1.3:g, 1.5:g, 1.4 diesel:d, 1.5 hybrid:h:2018-
Premio | s | 2001-2021 | 1.5:g, 1.8:g, 2.0:g
Allion | s | 2001-2021 | 1.5:g, 1.8:g, 2.0:g
Passo | h | 2004-2023 | 1.0:g, 1.3:g
Aqua | h | 2011- | 1.5 hybrid:h
Ist | h | 2002-2016 | 1.3:g, 1.5:g, 1.8:g
Ractis | m | 2005-2016 | 1.3:g, 1.5:g
Porte | m | 2004-2020 | 1.3:g, 1.5:g
Sienta | m | 2003- | 1.5:g, 1.5 hybrid:h:2015-
Wish | m | 2003-2017 | 1.8:g, 2.0:g
Noah | m | 2001- | 2.0:g, 1.8 hybrid:h:2014-
Voxy | m | 2001- | 2.0:g, 1.8 hybrid:h:2014-
Alphard | m | 2002- | 2.4:g, 2.5:g, 3.0 V6:g, 3.5 V6:g, 2.4 hybrid:h, 2.5 hybrid:h
Vellfire | m | 2008- | 2.4:g, 2.5:g, 3.5 V6:g, 2.4 turbo:g, 2.4 hybrid:h, 2.5 hybrid:h
Estima | m | 1990-2019 | 2.4:g, 3.0 V6:g, 3.5 V6:g, 2.4 hybrid:h
Harrier | u | 1997- | 2.0:g, 2.4:g, 3.0 V6:g, 3.5 V6:g, 2.0 turbo:g, 2.5 hybrid:h, 3.3 hybrid:h
Mark X | s | 2004-2019 | 2.5 V6:g, 3.0 V6:g, 3.5 V6:g
Mark II | s | 1968-2004 | 2.0:g, 2.2:g, 2.5:g, 2.5 turbo:g, 3.0:g, 2.4 diesel:d
Chaser | s | 1977-2001 | 2.0:g, 2.5:g, 2.5 turbo:g, 3.0:g
Altezza | s e | 1998-2005 | 2.0:g, 2.0 six:g, 3.0 six:g
Caldina | e | 1992-2007 | 1.8:g, 2.0:g, 2.0 turbo:g
Tarago | m | 1983-2019 | 2.2:g, 2.4:g, 3.5 V6:g
Kluger | u | 2000- | 2.4:g, 2.7:g, 3.3 V6:g, 3.5 V6:g, 2.4 turbo:g, 2.5 hybrid:h
Aurion | s | 2006-2017 | 3.5 V6:g
Hilux Surf | u | 1984-2009 | 2.4 diesel:d, 2.7:g, 3.0 diesel:d, 3.0 V6:g, 3.4 V6:g
Land Cruiser 70 | u p | 1984- | 2.4 diesel:d, 2.8 diesel:d, 3.4 diesel:d, 4.2 diesel:d, 4.5 V8 diesel:d, 4.0 V6:g, 4.5 six:g
Land Cruiser 40 | u p | 1960-1984 | 3.9 six:g, 4.2 six:g, 3.0 diesel:d, 3.4 diesel:d, 3.6 diesel:d, 4.0 diesel:d
HiAce (Asia, Australia) | v m | 2005- | 2.7:g, 3.5 V6:g:2019-, 2.5 diesel:d, 3.0 diesel:d, 2.8 diesel:d:2015-
Quantum | v m | 2005- | 2.7:g, 2.5 diesel:d, 2.8 diesel:d
Tazz | h | 1996-2006 | 1.3:g, 1.6:g
Celica (classic) | c h r | 1970-1989 | 1.6:g, 1.8:g, 2.0:g, 2.2:g, 2.4:g
''',
    'Nissan': '''
Magnite | u | 2020- | 1.0:g, 1.0 turbo:g
March | h | 1992-2022 | 1.0:g, 1.2:g, 1.3:g, 1.5:g, 1.6:g
Grand Livina | m | 2006- | 1.5:g, 1.6:g, 1.8:g
Sylphy | s | 2000- | 1.5:g, 1.6:g, 1.8:g, 2.0:g
Bluebird | s | 1983-2001 | 1.6:g, 1.8:g, 1.8 turbo:g, 2.0:g, 2.0 diesel:d
Teana | s | 2003-2020 | 2.0:g, 2.3 V6:g, 2.5:g, 2.5 V6:g, 3.5 V6:g
Dualis | u | 2007-2014 | 2.0:g, 1.6 dCi:d, 2.0 dCi:d
Tsuru | s | 1992-2017 | 1.6:g
Silvia | c | 1975-2002 | 1.8:g, 1.8 turbo:g, 2.0:g, 2.0 turbo:g
Elgrand | m | 1997- | 2.5:g, 3.3 V6:g, 3.5 V6:g, 3.2 diesel:d, 3.0 diesel:d
NP200 | p | 2008-2024 | 1.6:g, 1.5 dCi:d
Urvan | v m | 1973- | 2.5:g, 2.5 diesel:d, 3.0 diesel:d
AD | e v | 1990- | 1.3:g, 1.5:g, 1.6:g, 1.8:g
Wingroad | e | 1996-2018 | 1.5:g, 1.8:g, 2.0:g
Cefiro | s e | 1988-2003 | 2.0:g, 2.5 V6:g, 3.0 V6:g
Stagea | e | 1996-2007 | 2.0:g, 2.5:g, 2.5 turbo:g, 2.6 twin-turbo:g, 3.5 V6:g
''',
    'Datsun': '''
GO | h | 2014-2022 | 1.2:g
GO+ | m | 2014-2022 | 1.2:g
redi-GO | h | 2016-2022 | 0.8:g, 1.0:g
on-DO | s | 2014-2020 | 1.6:g
mi-DO | h | 2015-2020 | 1.6:g
240Z / 260Z / 280Z | c | 1969-1978 | 2.4:g:1969-1973, 2.6:g:1973-1978, 2.8:g:1974-1978
''',
    'Mazda': '''
Axela | h s | 2003-2019 | 1.5:g, 2.0:g, 2.3:g, 1.5 diesel:d, 2.2 diesel:d, 2.0 hybrid:h
Atenza | s h e | 2002-2019 | 1.8:g, 2.0:g, 2.3:g, 2.5:g, 2.2 diesel:d
Familia | h s e | 1980-2003 | 1.3:g, 1.5:g, 1.6:g, 1.8:g, 2.0:g, 1.7 diesel:d, 2.0 diesel:d
Bongo | v m | 1983-2020 | 1.8:g, 2.0:g, 2.5 V6:g, 2.2 diesel:d, 2.5 diesel:d
CX-8 | u | 2017-2024 | 2.5:g, 2.5 turbo:g, 2.2 diesel:d
''',
    'Subaru': '''
Liberty | s e | 1989-2020 | 2.0:g, 2.0 turbo:g, 2.2:g, 2.5:g, 2.5 turbo:g, 3.0 six:g, 3.6 six:g, 2.0 diesel:d
Exiga | m | 2008-2018 | 2.0:g, 2.0 turbo:g, 2.5:g
''',
    'Isuzu': '''
MU-X | u | 2013- | 1.9 diesel:d, 2.5 diesel:d, 3.0 diesel:d
Panther | m | 1991-2020 | 2.3 diesel:d, 2.5 diesel:d
KB | p | 1978-2022 | 1.6:g, 1.9:g, 2.2:g, 2.3:g, 2.4:g, 2.6:g, 3.2 V6:g, 3.5 V6:g, 1.9 diesel:d, 2.5 diesel:d, 2.8 diesel:d, 3.0 diesel:d
''',
    # India and Pakistan
    'Maruti Suzuki': '''
800 | h | 1983-2014 | 0.8:g
Alto | h | 2000- | 0.8:g, 1.0:g, 1.1:g
Alto K10 | h | 2010- | 1.0:g
Swift | h | 2005- | 1.2:g, 1.3:g, 1.3 DDiS:d:2007-2020
Dzire | s | 2008- | 1.2:g, 1.3:g, 1.3 DDiS:d:2008-2020
Wagon R | h | 1999- | 1.0:g, 1.1:g, 1.2:g
Baleno | h | 2015- | 1.0 turbo:g, 1.2:g, 1.3 DDiS:d:2015-2020
Celerio | h | 2014- | 1.0:g, 0.8 DDiS:d:2015-2017
Ertiga | m | 2012- | 1.4:g, 1.5:g, 1.3 DDiS:d:2012-2019, 1.5 DDiS:d:2019-2020
XL6 | m | 2019- | 1.5:g
Brezza | u | 2016- | 1.3 DDiS:d:2016-2020, 1.5:g:2020-
Grand Vitara | u | 2022- | 1.5 mild hybrid:g, 1.5 hybrid:h
Fronx | u | 2023- | 1.0 turbo:g, 1.2:g
Victoris | u | 2025- | 1.5 mild hybrid:g, 1.5 hybrid:h
Jimny | u | 2023- | 1.5:g
Invicto | m | 2023- | 2.0 hybrid:h
S-Presso | h | 2019- | 1.0:g
Ignis | h | 2017- | 1.2:g, 1.3 DDiS:d:2017-2018
Ciaz | s | 2014-2025 | 1.4:g, 1.5:g, 1.3 DDiS:d, 1.5 DDiS:d
S-Cross | u | 2015-2022 | 1.5:g, 1.3 DDiS:d, 1.6 DDiS:d
SX4 | s | 2007-2014 | 1.6:g, 1.3 DDiS:d
Ritz | h | 2009-2017 | 1.2:g, 1.3 DDiS:d
A-Star | h | 2008-2014 | 1.0:g
Zen | h | 1993-2006 | 1.0:g, 1.5 diesel:d
Zen Estilo | h | 2006-2013 | 1.0:g, 1.1:g
Esteem | s e | 1994-2007 | 1.3:g, 1.5 diesel:d
Eeco | v m | 2010- | 1.2:g
Omni | v | 1984-2019 | 0.8:g
Gypsy | u | 1985-2018 | 1.0:g, 1.3:g
''',
    'Suzuki': '''
Dzire | s | 2008- | 1.2:g, 1.3:g, 1.3 DDiS:d
Ertiga | m | 2012- | 1.4:g, 1.5:g, 1.3 DDiS:d
Fronx | u | 2023- | 1.0 turbo:g, 1.2:g, 1.5:g
XL7 (2020) | u | 2020- | 1.5:g
Ciaz | s | 2014-2024 | 1.4:g, 1.5:g
S-Presso | h | 2019- | 1.0:g
APV | v m | 2004- | 1.5:g, 1.6:g
Wagon R | h | 1993- | 0.66:g, 1.0:g, 1.2:g
Mehran | h | 1989-2019 | 0.8:g
Cultus | h s | 1983- | 1.0:g, 1.3:g
Bolan | v | 1979-2024 | 0.8:g
Every | v | 1982- | 0.66:g
''',
    'Tata': '''
Nexon | u | 2017- | 1.2 turbo:g, 1.5 diesel:d
Nexon EV | u | 2020- | Electric:e
Punch | u | 2021- | 1.2:g
Punch EV | u | 2024- | Electric:e
Tiago | h | 2016- | 1.2:g, 1.05 diesel:d:2016-2020
Tiago EV | h | 2022- | Electric:e
Tigor | s | 2017- | 1.2:g, 1.05 diesel:d:2017-2020
Tigor EV | s | 2019- | Electric:e
Altroz | h | 2020- | 1.2:g, 1.2 turbo:g, 1.5 diesel:d
Harrier | u | 2019- | 2.0 diesel:d
Harrier EV | u | 2025- | Electric:e
Curvv | u | 2024- | 1.2 turbo:g, 1.5 diesel:d
Curvv EV | u | 2024- | Electric:e
Nano | h | 2009-2018 | 0.6:g
Indigo | s e | 2002-2018 | 1.2:g, 1.4:g, 1.4 diesel:d
Zest | s | 2014-2019 | 1.2 turbo:g, 1.3 diesel:d
Bolt | h | 2015-2019 | 1.2 turbo:g, 1.3 diesel:d
Hexa | u | 2017-2020 | 2.2 diesel:d
Aria | u | 2010-2017 | 2.2 diesel:d
Sumo | u | 1994-2019 | 2.0 diesel:d, 2.2 diesel:d, 3.0 diesel:d
Xenon | p | 2007-2017 | 2.2 diesel:d, 3.0 diesel:d
''',
    'Mahindra': '''
Scorpio | u p | 2002- | 2.0:g, 2.2 diesel:d, 2.5 diesel:d, 2.6 diesel:d
Scorpio-N | u | 2022- | 2.0 turbo:g, 2.2 diesel:d
Thar | u | 2010- | 1.5 turbo:g, 2.0 turbo:g:2020-, 1.5 diesel:d:2023-, 2.2 diesel:d:2020-, 2.5 diesel:d:2010-2020
Thar Roxx | u | 2024- | 2.0 turbo:g, 2.2 diesel:d
Bolero | u | 2000- | 1.5 diesel:d:2016-, 2.5 diesel:d:2000-2020
Bolero Neo | u | 2021- | 1.5 diesel:d
XUV300 | u | 2019-2024 | 1.2 turbo:g, 1.5 diesel:d
XUV 3XO | u | 2024- | 1.2 turbo:g, 1.5 diesel:d
XUV400 | u | 2023- | Electric:e
XUV500 | u | 2011-2021 | 2.2:g, 2.0 diesel:d, 2.2 diesel:d
XUV700 | u | 2021- | 2.0 turbo:g, 2.2 diesel:d
KUV100 | u | 2016-2023 | 1.2:g, 1.2 diesel:d
TUV300 | u | 2015-2020 | 1.5 diesel:d, 2.2 diesel:d
Marazzo | m | 2018-2024 | 1.5 diesel:d
Xylo | m | 2009-2019 | 2.0:g, 2.2 diesel:d, 2.5 diesel:d
Verito | s | 2011-2019 | 1.4:g, 1.5 diesel:d
Pik Up | p | 2006- | 2.2 diesel:d, 2.5 diesel:d
BE 6 | u | 2025- | Electric:e
XEV 9e | u | 2025- | Electric:e
''',
    'Hyundai': '''
Creta | u | 2014- | 1.5:g, 1.6:g, 2.0:g, 1.4 turbo:g, 1.5 turbo:g, 1.4 CRDi:d, 1.5 CRDi:d, 1.6 CRDi:d
Creta Electric | u | 2025- | Electric:e
Verna | s | 2006- | 1.4:g, 1.5:g, 1.6:g, 1.0 turbo:g, 1.5 turbo:g, 1.4 CRDi:d, 1.5 CRDi:d, 1.6 CRDi:d
Grand i10 | h s | 2013- | 1.0:g, 1.2:g, 1.0 turbo:g, 1.1 CRDi:d, 1.2 CRDi:d
Aura | s | 2020- | 1.0 turbo:g, 1.2:g, 1.2 CRDi:d
Xcent | s | 2014-2020 | 1.2:g, 1.1 CRDi:d, 1.2 CRDi:d
Santro | h | 1998-2014,2018-2022 | 1.0:g, 1.1:g
Eon | h | 2011-2019 | 0.8:g, 1.0:g
Exter | u | 2023- | 1.2:g
Alcazar | u | 2021- | 1.5 turbo:g, 2.0:g, 1.5 CRDi:d
Stargazer | m | 2022- | 1.5:g
HB20 | h s | 2012- | 1.0:g, 1.0 turbo:g, 1.6:g
''',
    'Kia': '''
Sonet | u | 2020- | 1.0 turbo:g, 1.2:g, 1.5:g, 1.5 CRDi:d
Syros | u | 2025- | 1.0 turbo:g, 1.5 CRDi:d
Pegas | s | 2017- | 1.4:g
Carens (India) | m | 2022- | 1.5:g, 1.4 turbo:g:2022-2023, 1.5 turbo:g:2023-, 1.5 CRDi:d
Tasman | p | 2025- | 2.5 turbo:g, 2.2 CRDi:d
K2700 | p | 1997- | 2.5 CRDi:d, 2.7 diesel:d
''',
    'Honda': '''
Amaze | s | 2013- | 1.2:g, 1.5 i-DTEC:d:2013-2022
Brio | h | 2011- | 1.2:g
Mobilio | m | 2001-2008,2014- | 1.5:g, 1.5 i-DTEC:d:2014-2017
BR-V | u | 2015- | 1.5:g, 1.5 i-DTEC:d:2016-2020
WR-V | u | 2017- | 1.2:g, 1.5:g, 1.5 i-DTEC:d:2017-2022
Elevate | u | 2023- | 1.5:g
Vezel | u | 2013- | 1.5:g, 1.5 hybrid:h
Freed | m | 2008- | 1.5:g, 1.5 hybrid:h
Stepwgn | m | 1996- | 1.5 turbo:g, 2.0:g, 2.4:g, 2.0 hybrid:h
N-Box | h | 2011- | 0.66:g, 0.66 turbo:g
''',
    'Skoda': '''
Kushaq | u | 2021- | 1.0 TSI:g, 1.5 TSI:g
Slavia | s | 2022- | 1.0 TSI:g, 1.5 TSI:g
Kylaq | u | 2025- | 1.0 TSI:g
105 | s | 1976-1990 | 1.0:g
130 | s c | 1984-1990 | 1.3:g
''',
    # South America, South Africa
    'Volkswagen': '''
Gol | h | 1980-2022 | 1.0:g, 1.4:g, 1.6:g, 1.8:g, 2.0:g
Voyage | s | 1981-1996,2008-2022 | 1.0:g, 1.6:g, 1.8:g
Saveiro | p | 1982- | 1.6:g, 1.8:g, 2.0:g
Parati | e | 1982-2012 | 1.0:g, 1.6:g, 1.8:g, 2.0:g
Virtus | s | 2018- | 1.0 TSI:g, 1.4 TSI:g, 1.5 TSI:g, 1.6:g
Nivus | u | 2020- | 1.0 TSI:g
Tera | u | 2025- | 1.0:g, 1.0 TSI:g
Taigun | u | 2021- | 1.0 TSI:g, 1.5 TSI:g
Ameo | s | 2016-2020 | 1.0:g, 1.2:g, 1.5 TDI:d
Polo Vivo | h s | 2010- | 1.0 TSI:g, 1.4:g, 1.6:g
Citi Golf | h | 1984-2009 | 1.3:g, 1.4:g, 1.6:g, 1.8:g
Kombi | v m | 1950-2013 | 1.2:g, 1.4:g, 1.5:g, 1.6:g, 1.6 diesel:d
Beetle (classic) | s r | 1950-2003 | 1.1:g, 1.2:g, 1.3:g, 1.5:g, 1.6:g
Golf Mk1 | h | 1974-1983 | 1.1:g, 1.3:g, 1.5:g, 1.6:g, 1.8 GTI:g, 1.5 diesel:d, 1.6 diesel:d
Golf Mk2 | h | 1983-1992 | 1.0:g, 1.3:g, 1.6:g, 1.8:g, 1.8 G60:g, 1.6 diesel:d, 1.6 turbo diesel:d
Jetta (classic) | s | 1979-1992 | 1.3:g, 1.6:g, 1.8:g, 1.6 diesel:d
Scirocco (classic) | c | 1974-1992 | 1.5:g, 1.6:g, 1.8:g
Transporter T3 | v m p | 1979-1992 | 1.6:g, 1.9:g, 2.0:g, 2.1:g, 1.6 diesel:d, 1.7 diesel:d
Karmann Ghia | c r | 1955-1974 | 1.2:g, 1.3:g, 1.5:g, 1.6:g
Passat (classic) | h s e | 1973-1988 | 1.3:g, 1.5:g, 1.6:g, 1.8:g, 1.9:g, 2.0:g, 2.2:g, 1.5 diesel:d, 1.6 diesel:d
''',
    'Fiat': '''
Argo | h | 2017- | 1.0:g, 1.3:g, 1.8:g
Cronos | s | 2018- | 1.0:g, 1.3:g, 1.8:g
Mobi | h | 2016- | 1.0:g
Strada (South America) | p | 2020- | 1.0 turbo:g:2023-, 1.3:g, 1.4:g:2020-2023
Toro | p | 2016- | 1.3 turbo:g, 1.8:g, 2.4:g, 2.0 diesel:d, 2.2 diesel:d
Pulse | u | 2021- | 1.0 turbo:g, 1.3:g, 1.3 turbo:g
Fastback | u | 2022- | 1.0 turbo:g, 1.3 turbo:g
Uno (2010) | h | 2010-2021 | 1.0:g, 1.3:g, 1.4:g
Grand Siena | s | 2012-2021 | 1.0:g, 1.4:g, 1.6:g
Titano | p | 2024- | 2.2 diesel:d
500 (classic) | h | 1957-1975 | 0.5:g
600 (classic) | s | 1955-1985 | 0.6:g, 0.8:g
124 | s e | 1966-1974 | 1.2:g, 1.4:g, 1.6:g
124 Spider (classic) | r | 1966-1985 | 1.4:g, 1.6:g, 1.8:g, 2.0:g
127 | h | 1971-1987 | 0.9:g, 1.05:g, 1.3:g, 1.3 diesel:d
128 | s e c | 1969-1985 | 1.1:g, 1.3:g
131 | s e | 1974-1984 | 1.3:g, 1.6:g, 2.0:g, 2.0 diesel:d, 2.5 diesel:d
Ritmo | h r | 1978-1988 | 1.1:g, 1.3:g, 1.5:g, 1.6:g, 2.0:g, 1.7 diesel:d, 1.9 diesel:d
X1/9 | c | 1972-1989 | 1.3:g, 1.5:g
''',
    'Chevrolet': '''
Onix | h | 2012- | 1.0:g, 1.0 turbo:g:2019-, 1.2:g:2019-, 1.4:g:2012-2019
Onix Plus | s | 2019- | 1.0:g, 1.0 turbo:g, 1.2:g
Prisma | s | 2006-2019 | 1.0:g, 1.4:g
Celta | h | 2000-2015 | 1.0:g, 1.4:g
Corsa | h s e | 1994-2012 | 1.0:g, 1.4:g, 1.6:g, 1.8:g, 1.7 diesel:d
Classic | s | 2002-2016 | 1.0:g, 1.4:g, 1.6:g
Agile | h | 2009-2016 | 1.4:g
Montana | p | 2003- | 1.2 turbo:g:2023-, 1.4:g, 1.8:g
Utility | p | 2011-2017 | 1.4:g, 1.8:g, 1.3 diesel:d
Spin | m | 2012- | 1.8:g, 1.5:g, 1.3 diesel:d
S10 (South America) | p | 1995- | 2.4:g, 2.5:g, 2.8 diesel:d
Zafira | m | 2001-2012 | 1.8:g, 2.0:g
Meriva | m | 2002-2012 | 1.4:g, 1.8:g
Beat | h s | 2010-2021 | 1.0:g, 1.2:g, 1.0 diesel:d
Sail | s h | 2010- | 1.2:g, 1.3:g, 1.4:g, 1.5:g, 1.3 diesel:d
Optra | s h e | 2003-2013 | 1.6:g, 1.8:g, 2.0:g, 2.0 diesel:d
Tavera | m | 2004-2017 | 2.5 diesel:d
Enjoy | m | 2013-2017 | 1.4:g, 1.3 diesel:d
Chevy | h s p | 1994-2012 | 1.4:g, 1.6:g
Camaro (classic) | c r | 1966-1981 | 3.8 six:g, 4.1 six:g, 4.4 V8:g, 5.0 V8:g, 5.4 V8:g, 5.7 V8:g, 6.5 V8:g, 7.0 V8:g
Corvette (classic) | c r | 1953-1982 | 3.9 six:g, 4.3 V8:g, 4.6 V8:g, 5.0 V8:g, 5.4 V8:g, 5.7 V8:g, 6.5 V8:g, 7.0 V8:g, 7.4 V8:g
Impala (classic) | s c r e | 1958-1985 | 3.8 V6:g, 3.9 six:g, 4.1 six:g, 4.6 V8:g, 5.0 V8:g, 5.4 V8:g, 5.7 V8:g, 6.5 V8:g, 6.7 V8:g, 7.0 V8:g, 7.4 V8:g, 5.7 V8 diesel:d
Chevelle | s c r e | 1963-1977 | 3.2 six:g, 3.8 six:g, 4.1 six:g, 4.6 V8:g, 5.0 V8:g, 5.4 V8:g, 5.7 V8:g, 6.5 V8:g, 7.4 V8:g
El Camino | p | 1959-1987 | 3.8 six:g, 4.1 six:g, 4.3 V6:g, 5.0 V8:g, 5.4 V8:g, 5.7 V8:g, 6.5 V8:g, 7.4 V8:g, 5.7 V8 diesel:d
Nova | s c h | 1962-1988 | 1.6:g, 2.5:g, 3.2 six:g, 3.8 six:g, 4.1 six:g, 4.6 V8:g, 5.0 V8:g, 5.4 V8:g, 5.7 V8:g, 6.5 V8:g
C10 | p | 1960-1987 | 3.8 six:g, 4.1 six:g, 4.8 six:g, 4.6 V8:g, 5.0 V8:g, 5.7 V8:g, 6.6 V8:g, 7.4 V8:g, 6.2 V8 diesel:d
Bel Air | s c r e | 1950-1975 | 3.5 six:g, 3.9 six:g, 4.1 six:g, 4.3 V8:g, 4.6 V8:g, 5.4 V8:g, 5.7 V8:g, 6.6 V8:g, 7.4 V8:g
''',
    'Renault': '''
Kwid | h | 2015- | 0.8:g, 1.0:g
Triber | m | 2019- | 1.0:g
Kiger | u | 2021- | 1.0:g, 1.0 turbo:g
Kardian | u | 2024- | 1.0 turbo:g, 1.6:g
Duster | u | 2010- | 1.0 turbo:g, 1.3 turbo:g, 1.5:g, 1.6:g, 2.0:g, 1.5 dCi:d, 1.6 hybrid:h
Oroch | p | 2015- | 1.3 turbo:g, 1.6:g, 2.0:g, 1.5 dCi:d
Logan | s e | 2004- | 0.9 turbo:g, 1.0:g, 1.4:g, 1.6:g, 1.5 dCi:d
Sandero | h | 2007- | 0.9 turbo:g, 1.0:g, 1.4:g, 1.6:g, 2.0:g, 1.5 dCi:d
Stepway | h | 2008- | 0.9 turbo:g, 1.0:g, 1.6:g, 1.5 dCi:d
Lodgy | m | 2012-2022 | 1.6:g, 1.5 dCi:d
Dokker | v m | 2012-2021 | 1.6:g, 1.5 dCi:d
Taliant | s | 2021- | 1.0 TCe:g
Clio Symbol | s | 1999-2013 | 1.0:g, 1.2:g, 1.4:g, 1.6:g, 1.5 dCi:d
4 (classic) | h v | 1961-1994 | 0.75:g, 0.85:g, 0.95:g, 1.1:g
5 (classic) | h | 1972-1985 | 0.85:g, 0.95:g, 1.1:g, 1.3:g, 1.4:g
9 / 11 | s h | 1981-1989 | 1.1:g, 1.2:g, 1.4:g, 1.7:g, 1.6 diesel:d
12 | s e | 1969-1980 | 1.3:g, 1.6:g
18 | s e | 1978-1986 | 1.4:g, 1.6:g, 2.0:g, 2.1 diesel:d
''',
    'Peugeot': '''
Landtrek | p | 2020- | 2.4 turbo:g, 1.9 diesel:d, 2.2 diesel:d
Pars | s | 1999-2023 | 1.6:g, 1.8:g
104 | h c | 1972-1988 | 1.0:g, 1.1:g, 1.2:g, 1.4:g
304 | s e c r | 1969-1980 | 1.1:g, 1.3:g, 1.4 diesel:d
305 | s e | 1977-1989 | 1.3:g, 1.5:g, 1.6:g, 1.9:g, 1.5 diesel:d, 1.9 diesel:d
404 | s e c p | 1960-1991 | 1.5:g, 1.6:g, 1.9 diesel:d
504 | s e c r p | 1968-2006 | 1.8:g, 2.0:g, 2.7 V6:g, 1.9 diesel:d, 2.1 diesel:d, 2.3 diesel:d
505 | s e | 1979-1997 | 1.8:g, 2.0:g, 2.2:g, 2.8 V6:g, 2.3 diesel:d, 2.5 diesel:d
''',
    'Citroën': '''
Basalt | u | 2024- | 1.0:g, 1.0 turbo:g, 1.2:g, 1.2 turbo:g
C4 Lounge | s | 2013-2021 | 1.6 THP:g, 2.0:g
2CV | s | 1950-1990 | 0.4:g, 0.6:g
DS (classic) | s e r | 1955-1975 | 1.9:g, 2.0:g, 2.1:g, 2.3:g
Dyane | h | 1967-1983 | 0.4:g, 0.6:g
GS / GSA | h e | 1970-1986 | 1.0:g, 1.1:g, 1.2:g, 1.3:g
CX | h e | 1974-1991 | 2.0:g, 2.2:g, 2.3:g, 2.4:g, 2.5:g, 2.2 diesel:d, 2.5 diesel:d
Visa | h r | 1978-1988 | 0.65:g, 0.95:g, 1.1:g, 1.2:g, 1.4:g, 1.6:g, 1.7 diesel:d
''',
    # South-East Asia
    'Perodua': '''
Myvi | h | 2005- | 1.0:g, 1.3:g, 1.5:g
Axia | h | 2014- | 1.0:g
Bezza | s | 2016- | 1.0:g, 1.3:g
Ativa | u | 2021- | 1.0 turbo:g, 1.2 hybrid:h
Alza | m | 2009- | 1.5:g
Aruz | u | 2019- | 1.5:g
Viva | h | 2007-2014 | 0.66:g, 0.85:g, 1.0:g
Kancil | h | 1994-2009 | 0.66:g, 0.85:g
Nippa | h | 1997-2001 | 0.85:g
Kelisa | h | 2001-2007 | 0.85:g, 1.0:g
Kenari | h | 2000-2009 | 0.85:g, 1.0:g
Kembara | u | 1998-2008 | 1.3:g
''',
    'Proton': '''
Saga | s | 1985- | 1.3:g, 1.5:g, 1.6:g
Persona | s | 2007- | 1.6:g
Iriz | h | 2014- | 1.3:g, 1.6:g
Waja / Impian | s | 2000-2011 | 1.6:g, 1.8:g
Perdana | s | 1995-2020 | 2.0:g, 2.0 V6:g, 2.4:g
Preve | s | 2012-2020 | 1.6:g, 1.6 turbo:g
Suprima S | h | 2013-2019 | 1.6:g, 1.6 turbo:g
Exora | m | 2009-2023 | 1.6:g, 1.6 turbo:g
X50 | u | 2020- | 1.5 turbo:g
X70 | u | 2018- | 1.5 turbo:g, 1.8 turbo:g
X90 | u | 2023- | 1.5 turbo mild hybrid:g
S70 | s | 2023- | 1.5 turbo:g
e.MAS 7 | u | 2024- | Electric:e
''',
    'Daihatsu': '''
Xenia | m | 2003- | 1.0:g, 1.3:g, 1.5:g
Ayla | h | 2013- | 1.0:g, 1.2:g
Sigra | m | 2016- | 1.0:g, 1.2:g
Gran Max | v p | 2007- | 1.3:g, 1.5:g
Rocky | u | 2019- | 1.0 turbo:g, 1.2:g, 1.2 hybrid:h
Mira | h | 1980-2018 | 0.55:g, 0.66:g
Tanto | h | 2003- | 0.66:g, 0.66 turbo:g
Hijet | v p | 1960- | 0.66:g, 1.0:g, 1.3:g
Fourtrak | u | 1984-2002 | 2.0:g, 2.2:g, 2.8 diesel:d
Sportrak | u | 1988-1999 | 1.6:g
''',
    # China, sold on other continents
    'Haval': '''
H1 | u | 2014-2020 | 1.5:g
H2 | u | 2014-2021 | 1.5 turbo:g, 1.5 diesel:d
H6 | u | 2011- | 1.5 turbo:g, 2.0 turbo:g, 1.5 hybrid:h, 2.0 diesel:d
H6 GT | u | 2021- | 2.0 turbo:g, 1.5 plug-in hybrid:h
H8 | u | 2013-2018 | 2.0 turbo:g
H9 | u | 2014- | 2.0 turbo:g, 2.0 diesel:d, 2.4 diesel:d
F7 | u | 2018- | 1.5 turbo:g, 2.0 turbo:g
Jolion | u | 2020- | 1.5:g, 1.5 turbo:g, 1.5 hybrid:h
Dargo | u | 2020- | 1.5 turbo:g, 2.0 turbo:g
''',
    'Great Wall': '''
Cannon / Poer | p | 2019- | 2.0 diesel:d, 2.4 diesel:d, 2.0 turbo:g, 2.0 hybrid:h
Tank 300 | u | 2020- | 2.0 turbo:g, 2.4 diesel:d, 2.0 hybrid:h
Tank 500 | u | 2021- | 3.0 V6 turbo:g, 2.4 diesel:d, 2.0 hybrid:h
''',
    'JAC': '''
J2 | h | 2010-2017 | 1.0:g, 1.3:g, 1.4:g
J3 | h s | 2008-2016 | 1.3:g, 1.4:g, 1.5:g
J7 | h | 2020- | 1.5 turbo:g
S2 | u | 2015- | 1.5:g
S3 | u | 2014- | 1.5:g, 1.6:g
S4 | u | 2018- | 1.5 turbo:g, 1.6:g
T6 | p | 2015- | 2.0 turbo:g, 2.0 diesel:d, 2.8 diesel:d
T8 | p | 2018- | 2.0 turbo:g, 2.0 diesel:d
T9 | p | 2023- | 2.0 diesel:d, 2.0 turbo:g
''',
    'Jetour': '''
X70 | u | 2018- | 1.5 turbo:g, 1.6 turbo:g
X90 | u | 2019- | 1.5 turbo:g, 1.6 turbo:g, 2.0 turbo:g
Dashing | u | 2022- | 1.5 turbo:g, 1.6 turbo:g
T2 | u | 2023- | 1.5 plug-in hybrid:h, 2.0 turbo:g
''',
    'Exeed': '''
TXL | u | 2019- | 1.6 turbo:g, 2.0 turbo:g
VX | u | 2021- | 2.0 turbo:g
LX | u | 2019- | 1.5 turbo:g, 1.6 turbo:g
RX | u | 2022- | 2.0 turbo:g, 1.5 plug-in hybrid:h
''',
    'GAC': '''
GS3 | u | 2017- | 1.5:g, 1.5 turbo:g
GS4 | u | 2015- | 1.3 turbo:g, 1.5 turbo:g
GS8 | u | 2016- | 2.0 turbo:g, 2.0 hybrid:h
GN8 / M8 | m | 2018- | 2.0 turbo:g, 2.0 hybrid:h
Emkoo | u | 2022- | 1.5 turbo:g, 2.0 hybrid:h
Empow | s | 2021- | 1.5 turbo:g
Aion Y | u | 2021- | Electric:e
Aion V | u | 2020- | Electric:e
''',
    'Lifan': '''
320 | h | 2008-2015 | 1.3:g
520 | s h | 2005-2013 | 1.3:g, 1.6:g
620 / Solano | s | 2008-2018 | 1.5:g, 1.6:g, 1.8:g
X50 | u | 2014-2018 | 1.5:g
X60 | u | 2011-2019 | 1.8:g
X70 | u | 2017-2020 | 2.0:g
''',
    'Foton': '''
Tunland | p | 2012- | 2.0 diesel:d, 2.4:g, 2.8 diesel:d
Sauvana | u | 2014-2020 | 2.0 turbo:g, 2.4:g, 2.8 diesel:d
View | v | 2002- | 2.4:g, 2.8 diesel:d
''',
    'Geely': '''
MK | s h | 2006-2016 | 1.5:g, 1.6:g
Emgrand | s h | 2009- | 1.5:g, 1.8:g
Emgrand X7 | u | 2011-2020 | 1.8:g, 2.0:g, 2.4:g
Coolray | u | 2018- | 1.5 turbo:g
Azkarra | u | 2018- | 1.5 turbo hybrid:h, 1.8 turbo:g
Atlas | u | 2016- | 1.5 turbo:g, 1.8 turbo:g, 2.0:g, 2.4:g
Tugella | u | 2019- | 2.0 turbo:g
Monjaro | u | 2021- | 2.0 turbo:g
Okavango | u | 2020- | 1.5 turbo mild hybrid:g, 2.0 turbo:g
Geometry C | u | 2020- | Electric:e
''',
    'Chery': '''
QQ | h | 2003-2020 | 0.8:g, 1.0:g, 1.1:g
A1 | h | 2007-2015 | 1.0:g, 1.3:g
Tiggo | u | 2005-2014 | 1.6:g, 1.8:g, 2.0:g, 2.4:g
Fulwin 2 | h s | 2009-2022 | 1.5:g
Omoda 5 | u | 2022- | 1.5 turbo:g, 1.6 turbo:g
Tiggo 9 | u | 2023- | 2.0 turbo:g, 1.5 plug-in hybrid:h
''',
    'BYD': '''
F0 | h | 2008-2015 | 1.0:g
F3 | s h | 2005-2021 | 1.5:g, 1.6:g
Shark | p | 2024- | 1.5 plug-in hybrid:h
''',
    'MG': '''
MG5 (petrol) | s | 2020- | 1.5:g, 1.5 turbo:g
MG RX5 | u | 2018- | 1.5 turbo:g, 2.0 turbo:g
MG Hector | u | 2019- | 1.5 turbo:g, 1.5 hybrid:h, 2.0 diesel:d
MG Astor | u | 2021- | 1.3 turbo:g, 1.5:g
MG Gloster | u | 2020- | 2.0 diesel:d
MG Comet EV | h | 2023- | Electric:e
MG Windsor EV | h | 2024- | Electric:e
MGB | r c | 1962-1980 | 1.8:g, 3.5 V8:g:1973-1976
MG Midget | r | 1961-1979 | 0.95:g, 1.1:g, 1.3:g, 1.5:g
MG F | r | 1995-2002 | 1.6:g, 1.8:g
Metro / Maestro / Montego | h s | 1982-1991 | 1.3:g, 1.6:g, 2.0:g
''',
    # UK names and classics
    'Vauxhall': '''
Agila | h | 2000-2014 | 1.0:g, 1.2:g, 1.3 CDTi:d
Antara | u | 2007-2015 | 2.4:g, 2.0 CDTi:d, 2.2 CDTi:d
Cavalier | s h | 1975-1995 | 1.3:g, 1.4:g, 1.6:g, 1.8:g, 2.0:g, 2.5 V6:g, 1.6 diesel:d, 1.7 diesel:d
Carlton | s e | 1978-1994 | 1.8:g, 2.0:g, 2.6 six:g, 3.0 six:g, 2.3 diesel:d
Nova | h s | 1983-1993 | 1.0:g, 1.2:g, 1.3:g, 1.4:g, 1.6:g, 1.5 diesel:d
Senator | s | 1978-1993 | 2.5:g, 2.6:g, 3.0:g
Chevette | h s e | 1975-1984 | 1.3:g
''',
    'Mini': '''
Mini (classic) | h e p v | 1959-2000 | 0.85:g, 1.0:g, 1.1:g, 1.3:g
''',
    'Rover': '''
Mini | h | 1988-2000 | 1.0:g, 1.3:g
Metro | h | 1987-1994 | 1.1:g, 1.4:g, 1.4 diesel:d
SD1 | h | 1976-1986 | 2.0:g, 2.3:g, 2.6:g, 3.5 V8:g, 2.4 diesel:d
P6 | s | 1963-1977 | 2.0:g, 2.2:g, 3.5 V8:g
''',
    'Austin': '''
Metro | h | 1980-1990 | 1.0:g, 1.3:g
Maestro | h | 1983-1994 | 1.3:g, 1.6:g, 2.0 diesel:d
Montego | s e | 1984-1994 | 1.3:g, 1.6:g, 2.0:g, 2.0 diesel:d
Allegro | s e | 1973-1982 | 1.0:g, 1.1:g, 1.3:g, 1.5:g, 1.7:g
Healey 3000 | r | 1959-1967 | 2.9 six:g
''',
    'Morris': '''
Minor | s e r p v | 1950-1971 | 0.9:g, 0.8:g, 0.95:g, 1.1:g
Marina / Ital | s e c | 1971-1984 | 1.3:g, 1.7:g, 1.8:g, 1.5 diesel:d
''',
    'Triumph': '''
Spitfire | r | 1962-1980 | 1.1:g, 1.3:g, 1.5:g
Herald | s r e | 1959-1971 | 0.95:g, 1.1:g, 1.2:g, 1.3:g
GT6 | c | 1966-1973 | 2.0 six:g
TR4 / TR5 / TR6 | r | 1961-1976 | 2.1:g, 2.5 six:g
TR7 / TR8 | c r | 1974-1981 | 2.0:g, 3.5 V8:g
Stag | r | 1970-1977 | 3.0 V8:g
Dolomite | s | 1972-1980 | 1.3:g, 1.5:g, 1.85:g, 2.0:g
Acclaim | s | 1981-1984 | 1.3:g
''',
    'Reliant': '''
Robin | h e | 1973-2001 | 0.75:g, 0.85:g
Scimitar | e c | 1964-1986 | 2.6 six:g, 2.8 V6:g, 3.0 V6:g
''',
    'Jaguar': '''
E-Type | c r | 1961-1974 | 3.8 six:g, 4.2 six:g, 5.3 V12:g
XJ (classic) | s c | 1968-1992 | 2.8 six:g, 3.4 six:g, 4.2 six:g, 5.3 V12:g
Mark 2 | s | 1959-1969 | 2.4 six:g, 3.4 six:g, 3.8 six:g
''',
    'Land Rover': '''
Series I / II / III | u p | 1950-1985 | 1.6:g, 2.0:g, 2.25:g, 2.6 six:g, 3.5 V8:g, 2.0 diesel:d, 2.25 diesel:d
90 / 110 | u p | 1983-1990 | 2.25:g, 2.5:g, 3.5 V8:g, 2.25 diesel:d, 2.5 diesel:d, 2.5 turbo diesel:d
''',
    'BMW': '''
2002 / 1602 | s c | 1966-1977 | 1.6:g, 1.8:g, 2.0:g, 2.0 turbo:g
3 Series E21 | s | 1975-1983 | 1.6:g, 1.8:g, 2.0:g, 2.3 six:g
3 Series E30 | s c r e | 1982-1994 | 1.6:g, 1.8:g, 2.0 six:g, 2.3:g, 2.3 six:g, 2.5 six:g, 2.7 six:g, 2.4 diesel:d
5 Series E12 | s | 1972-1981 | 1.8:g, 2.0:g, 2.5 six:g, 2.8 six:g, 3.0 six:g
5 Series E28 | s | 1981-1988 | 1.8:g, 2.0 six:g, 2.5 six:g, 2.7 six:g, 2.8 six:g, 3.4 six:g, 2.4 diesel:d
6 Series E24 | c | 1976-1989 | 2.8 six:g, 3.0 six:g, 3.2 six:g, 3.4 six:g, 3.5 six:g
7 Series E23 | s | 1977-1986 | 2.5 six:g, 2.8 six:g, 3.0 six:g, 3.2 six:g, 3.4 turbo six:g
''',
    'Mercedes-Benz': '''
W123 (200-300) | s e c | 1975-1986 | 2.0:g, 2.3:g, 2.5 six:g, 2.8 six:g, 2.0 diesel:d, 2.2 diesel:d, 2.4 diesel:d, 3.0 diesel:d
W115 / W114 | s c | 1967-1976 | 2.0:g, 2.2:g, 2.3:g, 2.5 six:g, 2.8 six:g, 2.0 diesel:d, 2.2 diesel:d, 2.4 diesel:d, 3.0 diesel:d
S-Class W116 | s | 1972-1980 | 2.8 six:g, 3.5 V8:g, 4.5 V8:g, 6.9 V8:g, 3.0 diesel:d
S-Class W126 | s c | 1979-1991 | 2.6 six:g, 2.8 six:g, 3.0 six:g, 3.8 V8:g, 4.2 V8:g, 5.0 V8:g, 5.6 V8:g, 3.0 diesel:d, 3.5 diesel:d
SL R107 | r c | 1971-1989 | 2.8 six:g, 3.0 six:g, 3.5 V8:g, 3.8 V8:g, 4.2 V8:g, 4.5 V8:g, 5.0 V8:g, 5.6 V8:g
''',
    'Opel': '''
Kadett (classic) | s h e c | 1962-1984 | 1.0:g, 1.1:g, 1.2:g, 1.3:g, 1.6:g, 1.8:g, 1.6 diesel:d
Ascona | s h | 1970-1988 | 1.2:g, 1.3:g, 1.6:g, 1.8:g, 1.9:g, 2.0:g, 1.6 diesel:d, 2.0 diesel:d
Manta | c h | 1970-1988 | 1.2:g, 1.3:g, 1.6:g, 1.8:g, 1.9:g, 2.0:g
Rekord | s e | 1953-1986 | 1.7:g, 1.8:g, 1.9:g, 2.0:g, 2.2:g, 2.1 diesel:d, 2.3 diesel:d
GT (classic) | c | 1968-1973 | 1.1:g, 1.9:g
''',
    'Porsche': '''
911 (classic) | c r | 1964-1989 | 2.0:g, 2.2:g, 2.4:g, 2.7:g, 3.0:g, 3.2:g, 3.3 turbo:g
356 | c r | 1950-1965 | 1.1:g, 1.3:g, 1.5:g, 1.6:g, 2.0:g
914 | r | 1969-1976 | 1.7:g, 1.8:g, 2.0:g
''',
    'Alfa Romeo': '''
Alfasud | h s | 1971-1984 | 1.2:g, 1.3:g, 1.5:g
Giulia (classic) | s c | 1962-1978 | 1.3:g, 1.6:g, 1.75:g, 2.0:g, 1.8 diesel:d
Spider (classic) | r | 1966-1993 | 1.3:g, 1.6:g, 1.75:g, 2.0:g
Alfetta | s c | 1972-1987 | 1.6:g, 1.8:g, 2.0:g, 2.5 V6:g, 2.0 diesel:d, 2.4 diesel:d
''',
    'Volvo': '''
Amazon | s e | 1956-1970 | 1.6:g, 1.8:g, 2.0:g
P1800 | c e | 1961-1973 | 1.8:g, 2.0:g
140 | s e | 1966-1974 | 1.8:g, 2.0:g
''',
    'Saab': '''
96 | s e | 1960-1980 | 0.85 two-stroke:g, 1.5 V4:g
99 | s h | 1968-1984 | 1.7:g, 1.85:g, 2.0:g, 2.0 turbo:g
''',
    'Dacia': '''
1100 | s | 1968-1971 | 1.1:g
500 Lastun | h | 1988-1991 | 0.5:g
''',
    # US classics
    'Pontiac': '''
Firebird (classic) | c r | 1967-1981 | 3.8 six:g, 4.1 six:g, 3.8 V6:g, 4.9 V8:g, 5.0 V8:g, 5.3 V8:g, 5.7 V8:g, 6.6 V8:g, 7.5 V8:g
GTO (classic) | c r | 1963-1974 | 5.7 V8:g, 6.4 V8:g, 6.6 V8:g, 7.5 V8:g
''',
    'Dodge': '''
Charger (classic) | c | 1966-1978 | 3.7 six:g, 5.2 V8:g, 5.6 V8:g, 5.9 V8:g, 6.3 V8:g, 6.6 V8:g, 7.0 V8:g, 7.2 V8:g
Challenger (classic) | c r | 1969-1974 | 3.2 six:g, 3.7 six:g, 5.2 V8:g, 5.6 V8:g, 5.9 V8:g, 6.3 V8:g, 7.0 V8:g, 7.2 V8:g
Dart (classic) | s c r | 1960-1976 | 2.8 six:g, 3.2 six:g, 3.7 six:g, 4.5 V8:g, 5.2 V8:g, 5.6 V8:g, 5.9 V8:g, 6.3 V8:g
''',
    'Plymouth': '''
Barracuda | c r | 1964-1974 | 2.8 six:g, 3.2 six:g, 3.7 six:g, 4.5 V8:g, 5.2 V8:g, 5.6 V8:g, 5.9 V8:g, 6.3 V8:g, 7.0 V8:g, 7.2 V8:g
Road Runner | c r | 1968-1980 | 3.7 six:g, 5.2 V8:g, 5.6 V8:g, 5.9 V8:g, 6.3 V8:g, 6.6 V8:g, 7.0 V8:g, 7.2 V8:g
Valiant | s c e | 1960-1976 | 2.8 six:g, 3.2 six:g, 3.7 six:g, 4.5 V8:g, 5.2 V8:g, 5.6 V8:g, 5.9 V8:g
''',
    'Jeep': '''
CJ | u | 1954-1986 | 2.2:g, 2.5:g, 3.7 V6:g, 3.8 six:g, 4.2 six:g, 5.0 V8:g
Wagoneer (classic) | u | 1963-1993 | 3.8 six:g, 4.2 six:g, 5.4 V8:g, 5.7 V8:g, 5.9 V8:g, 6.6 V8:g
''',
}

# Cars already listed that kept being sold elsewhere: years, and the engines that came later.
EXTEND = {
    ('Tata', 'Safari'): ([1998, None], [['2.0 diesel', 'diesel', 2021, None]]),
}

BODY = dict(h='hatchback', s='sedan', e='estate', u='suv', m='mpv', v='van', p='pickup', c='coupe', r='convertible')
FUEL = dict(g='gas', d='diesel', h='hybrid', e='ev')
ROOT = pathlib.Path(__file__).resolve().parents[2]


def span(text):
    a, b = text.split('-')
    return [int(a), int(b) if b else None]


def car(line):
    name, body, years, engines = (x.strip() for x in line.split('|'))
    parts = [span(y) for y in years.split(',')]
    out = {'name': name, 'body': [BODY[b] for b in body.split()], 'years': [parts[0][0], parts[-1][1]]}
    if engines:
        out['engines'] = []
        for text in engines.split(','):
            label, fuel, *own = text.strip().split(':')
            out['engines'].append([label, FUEL[fuel], *(span(own[0]) if own else [])])
    if len(parts) == 2:
        out['not_sold'] = [parts[0][1] + 1, parts[1][0] - 1]
    return out


def main():
    path = ROOT / 'data/catalog.json'
    data = json.loads(path.read_text())
    makes = {m['make']: m for m in data['makes']}
    added = 0
    for make, lines in CARS.items():
        cars = [car(line) for line in lines.strip().splitlines()]
        if not cars:
            continue
        if make not in makes:
            makes[make] = {'make': make, 'models': []}
            data['makes'].append(makes[make])
        have = {x['name'] for x in makes[make]['models']}
        for c in cars:
            if c['name'] in have:
                continue
            makes[make]['models'].append(c)
            added += 1
    for (make, name), (years, engines) in EXTEND.items():
        m = next(x for x in makes[make]['models'] if x['name'] == name)
        m['years'] = years
        known = {e[0] for e in m.get('engines', [])}
        if 'engines' in m:
            m['engines'] += [e for e in engines if e[0] not in known]
    note = ' 2026-12: cars sold in Australia, Asia, Africa and South America, and popular classics, added by scripts/catalog/world_2026.py.'
    if note not in data['_meta']['note']:
        data['_meta']['note'] += note
    data['makes'].sort(key=lambda m: m['make'].lower())
    lines = ['{', ' "_meta": ' + json.dumps(data['_meta'], ensure_ascii=False) + ',', ' "makes": [']
    for i, m in enumerate(data['makes']):
        lines.append('  {"make": ' + json.dumps(m['make'], ensure_ascii=False) + ', "models": [')
        for j, x in enumerate(m['models']):
            lines.append('   ' + json.dumps(x, ensure_ascii=False) + (',' if j < len(m['models']) - 1 else ''))
        lines.append('  ]}' + (',' if i < len(data['makes']) - 1 else ''))
    lines += [' ]', '}']
    path.write_text('\n'.join(lines) + '\n')
    print(added, 'names added;', len(data['makes']), 'makes,', sum(len(m['models']) for m in data['makes']), 'names')


main()
