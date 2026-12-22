// How people say it: everyday words for each symptom, English and Romanian, without accents. A phrase fits when all its
// words were typed (in any order); "*" = any ending. "not" stands for no / won't / doesn't / nu / fara.
// More specific phrases win, so "nu trage" is a loss of power and "trage dreapta" a car that pulls to one side.
export const SYMPTOM_WORDS: Readonly<Record<string, string>> = {
  check_engine_light:
    'check engine, engine light, engine lamp, engine warning, engine management, service engine, orange light, yellow light, amber light, ' +
    'martor motor, bec* motor*, lumin* motor*, martor* galben, bec* galben, martor* portocaliu, check',
  oil_light: 'oil light, oil lamp, oil warning, oil pressure, oil symbol, martor* ulei*, bec* ulei*, presiun* ulei*, lumin* ulei*',
  temp_high:
    'overheat*, running hot, runs hot, engine hot, gets hot, boil*, temp*, temperature gauge, temperature light, coolant light, high temperature, ' +
    'incalz*, supraincalz*, fierbe*, clocot*, temperatur*, martor* temperatur*, motor* fierb*',
  battery_light:
    'battery light, battery lamp, battery warning, charging light, alternator, not charg*, martor* baterie*, bec* baterie*, not incarc*, alternator*',
  abs_light: 'abs, esp, esc, asr, traction, stability, abs light, traction control, martor* abs, martor* esp, control* tractiun*',
  airbag_light: 'airbag*, srs, air bag, airbag light, martor* airbag*, bec* airbag*',
  tpms_light:
    'tpms, tire pressure, tyre pressure, tire light, tyre light, flat tire, flat tyre, low tire, low tyre, puncture*, ' +
    'presiun* rot*, presiun* cauciuc*, presiun* anvelop*, presiun* pneu*, pana, dezumflat*, roat* dezumflat*, martor* rot*',
  shakes_idle:
    'shak* idle, vibrat* idle, idle, idling, rough idle, engine shak*, engine vibrat*, runs rough, engine rough, shak*, vibrat*, shudder*, trembl*, misfir*, ' +
    'tremur*, vibr*, scutur*, trepid*, ralanti*, relanti*, tremur* motor*, vibr* motor*, tremur* loc, vibr* loc, tremur* ralanti*, vibr* ralanti*, ' +
    'rateu*, rateaz*, trei cilindri, 3 cilindri, not rotund, merge rotund',
  steering_feel:
    'steering, heavy steering, hard steer*, stiff steering, loose steering, steering play, power steering, steering shak*, steering vibrat*, wheel shak*, shak* wheel, ' +
    'volan*, directi*, servodirecti*, volan* greu, directi* grea, volan* tare, joc volan*, joc directi*, volan* tremur*, volan* vibr*, volan* bate, tremur*',
  shake_driving:
    'shak*, vibrat*, wobbl*, judder*, shudder*, shimm*, shak* speed, vibrat* speed, shak* brak*, vibrat* brak*, steering shak*, wheel shak*, shak* highway, shak* motorway, ' +
    'tremur*, vibr*, scutur*, trepid*, tremur* vitez*, vibr* vitez*, tremur* fran*, vibr* fran*, volan* tremur*, volan* vibr*, volan* bate, tremur* mers, vibr* mers',
  noise_brakes:
    'brak* noise*, squeal*, squeak*, grind*, scrap*, brak* squeal*, brak* squeak*, brak* grind*, brak* clunk*, brak* scrap*, brak* sound*, noise*, sound*, ' +
    'scartai*, scartie*, scart* fran*, zgomot* fran*, fran* tiui*, fran* fluier*, fran* zgarie*, fran* scrasn*, fran* bate, fran* hara*, tiui*, zgomot*, sunet*, galagi*',
  noise_turning:
    'click*, noise* turn*, click* turn*, clunk* turn*, creak* turn*, whin*, whin* steer*, noise* steer*, noise* corner*, cv joint, noise*, sound*, ' +
    'zgomot* vir*, zgomot* volan*, tacan* vir*, bate vir*, parai* vir*, tacan* volan*, planetar*, zgomot*, sunet*, galagi*',
  noise_bumps:
    'clunk*, knock*, bang*, rattl*, bump*, pothole*, noise* bump*, clunk* bump*, knock* bump*, rattl* bump*, suspension, suspension noise*, noise*, sound*, ' +
    'bate, batai*, bufn*, bubui*, zdrangan*, zangan*, bocan*, denivelar*, gropi, groap*, hop*, suspensi*, bate denivelar*, bate gropi, bate groap*, bate fata, bate spate, bate jos, bate suspensi*, ' +
    'zgomot* fata, zgomot* spate, zgomot* suspensi*, bucs*, bielet*, zgomot*, sunet*, galagi*',
  noise_hum:
    'hum*, dron*, roar*, whir*, bearing*, wheel bearing*, noise* speed, noise* highway, noise* motorway, noise* wheel*, noise*, sound*, ' +
    'huru*, huri*, vajai*, vaja*, vuie*, bazai*, bazaie*, rulment*, zgomot* vitez*, zgomot* roat*, zgomot* rot*, zgomot* mers, zgomot*, sunet*, galagi*',
  noise_engine:
    'engine noise*, engine sound*, engine knock*, engine tick*, engine rattl*, tick*, tapp*, knock*, rattl*, whistl*, belt squeal*, squeal* start*, rattl* start*, timing chain, chain noise*, squeal*, noise*, sound*, ' +
    'zgomot* motor*, bate motor*, tacan*, tacane, tachet*, tacheti, zornai*, lant*, lant* distributi*, curea*, curea* fluier*, curea* scart*, fluier*, suier*, chitai*, bate, batai* motor*, scartai*, zgomot* porni*, zgomot*, sunet*, galagi*',
  smoke:
    'smok*, black smok*, white smok*, blue smok*, exhaust smok*, burn* oil, burns oil, using oil, uses oil, consum* oil, drinks oil, ' +
    'fum*, fum negru, fum alb, fum albastru, scoate fum, afum*, arde ulei*, consum* ulei*, manan* ulei*, bea ulei*, scade ulei*, esapament* fum*',
  smell:
    'smell*, stink*, odor*, odour*, burning smell*, smell* burn*, smell* gas*, smell* petrol, smell* fuel, smell* egg*, smell* sweet, rotten egg*, burn* oil, ' +
    'miros*, miroas*, pute, put, miroas* ars*, miroas* benzin*, miroas* motorin*, miroas* ulei*, miroas* mucegai*, miroas* oua, miros* ars*, miros* benzin*, umezeal*, mucegai*, igrasi*',
  leak:
    'leak*, drip*, puddle*, spill*, oil leak*, coolant leak*, water leak*, fuel leak*, losing coolant, loses coolant, losing oil, loses oil, oil under, water under, fluid under, ' +
    'curg*, picur*, picaj*, scurg*, balta, balti, pierd* ulei*, pierd* antigel*, pierd* apa, pierd* lichid*, pierd* motorin*, pierd* benzin*, scade antigel*, curg* ulei*, curg* apa, curg* antigel*, curg* motor*, pata ulei*, pete ulei*',
  wont_start:
    'not start*, starting, start*, not crank*, crank*, not turn over, hard start*, slow start*, starts hard, click*, click* start*, dead, dead battery, battery dead, flat battery, battery flat, battery drain*, drain* battery, jump start*, starter, immobili*, ' +
    'not porn*, porn*, not mai porn*, porn* greu, porn* rece, porn* dimineat*, bateri* moart*, bateri* descarc*, descarc*, electromotor*, demaror*, not demar*, not invart*, imobilizator*, not cheie*',
  stalls:
    'stall*, dies, dying, cuts out, cut out, cutting out, shuts off, shut off, turns off, switches off, engine dies, engine stop*, stops driving, ' +
    'opreste, se opreste, opreste mers, opreste motor*, moare, motor* moare, stinge, motor* stinge, cala, caleaza, taie motor*',
  loss_of_power:
    'power, weak, sluggish, slow, limp, limp mode, no power, not power, loses power, losing power, lost power, loss power, lack power, not pull*, not accelerat*, hesitat*, jerk*, stutter*, bog*, turbo, boost, dpf, fap, soot, egr, particulate, ' +
    'not trag*, not are putere, not putere, putere, pierd* putere*, lips* putere*, avarie, mod avarie, not accelereaz*, not urca, not turea*, ineaca, se ineaca, smuce*, smuci*, turbin*, turbo*, dpf*, filtru* particul*, infundat*, not reprize',
  brake_pedal:
    'brake pedal, brak* pedal, soft pedal, pedal soft, spongy, brakes soft, soft brakes, brakes spongy, spongy brakes, pedal floor, hard pedal, pedal hard, brakes hard, not brak*, brak* fail*, brak* weak, weak brakes, brak* bad*, handbrake, hand brake, parking brake, brake*, brakes, brake fluid, ' +
    'fran* moal*, pedal* moal*, pedal* fran*, fran* tar*, pedal* tar*, not fran*, fran* slab*, fran* prost, fran* greu, frana mana, fran* mana, fran* parcare, fran*, frane, lichid* fran*, pedal* jos',
  pulls_side:
    'pull*, pulls, pulling, drift*, veer*, wander*, pull* left, pull* right, pull* side, pull* one side, drifts left, drifts right, alignment, ' +
    'trag*, trag* dreapta, trag* stanga, trag* parte, trag* lateral, trag* lateral*, fuge dreapta, fuge stanga, fuge parte, geometri*',
  high_fuel_use:
    'mpg, fuel consumption, fuel economy, fuel use, uses fuel, using fuel, uses gas, gas mileage, bad mileage, bad mpg, thirsty, too much fuel, much fuel, ' +
    'consum*, consum* mult, consum* mare, consum* benzin*, consum* motorin*, mult* benzin*, mult* motorin*, inghite',
  gearbox_auto:
    'gearbox, transmission, automatic, dsg, slip*, gear* slip*, transmission slip*, hard shift*, harsh shift*, shift*, delayed shift*, gear* jerk*, shift* jerk*, jerks gear*, automatic gearbox, ' +
    'cutie*, cutia, cutie* automat*, cutia automat*, cutie* vitez*, cutia vitez*, patineaz* cuti*, smuce* cuti*, smuce* schimb*, schimb* smuci*, schimb* greu, vitez*, treapt*, trept*',
  clutch:
    'clutch, clutch slip*, slip* clutch, clutch burn*, burn* clutch, flywheel, mass flywheel, ambreiaj*, patineaz*, patineaz* ambreiaj*, ambreiaj* patineaz*, volanta',
  gear_manual:
    'hard gear*, hard shift*, stiff gear*, not gear*, not go gear*, not get gear*, gear* stuck, gear* crunch*, gear* grind*, grind* gear*, pops gear, jumps gear, jumps out gear, pops out gear, reverse, manual gearbox, gear*, ' +
    'not intr* vitez*, not intr* treapt*, intr* greu vitez*, intr* greu, sare vitez*, sar* vitez*, sare treapt*, scart* vitez*, haraie vitez*, marsarier*, marsalier*, schimb* greu, schimbator*, vitez*, treapt*',
  ac_not_cold:
    'ac, aircon, air con, air conditioning, air conditioner, conditioning, climate, ac not cold, ac not work*, ac warm, ac hot, not cool*, warm air, hot air, freon, refrigerant, ' +
    'aer* conditionat*, clima, climatizar*, climatronic, ac not merge, ac not rac*, aer cald, not racest*, not raceste, not racea*',
  heater_cold:
    'heater, heating, not heat*, not warm, cold heater, heater cold, cold air, blows cold, demist*, defrost*, heater not work*, ' +
    'caldur*, not caldur*, not cald*, not incalz*, not incalz* habitaclu*, aer rece, sufla rece, bate rece, dezaburi*, radiator* caldur*',
  electrical:
    'electric*, electrics, fuse*, window*, power window*, window not work*, windows not work*, window stuck, central locking, lock*, door lock*, key fob, remote, bulb*, headlight*, lights not work*, light not work*, light out, lights out, horn, wiper*, radio, dashboard dead, ' +
    'geam*, geam* not merge, geam* blocat, inchider*, inchidere* centraliz*, telecomand*, sigurant*, bec* ars*, bec* not merg*, far*, faruri*, far* not merg*, claxon*, stergato*, instalati* electric*, electrica, bord* stins, usa* not inchid*, not merge geam*',
};

/** Words that say nothing about the fault. */
export const FILLER = new Set(
  (
    'the a an my it its is are am be been has have had when while after before if then and or on in at of to from for with by this that there ' +
    'car vehicle auto thing i me we you get gets got going goes really very just some all always sometimes ' +
    'masina masinii masinei mea meu mele mei la de din pe cu si sau ca cand daca dupa inainte in intr un o unei unui este e sunt are am ai ' +
    'se imi mi isi ii i cam foarte asa mai tot cum ce care doar uneori mereu'
  ).split(' '),
);
