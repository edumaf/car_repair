"""What an EU alert is about (part) and what can happen (risk), so the app can say it in a few plain words of its own.
The labels for these keys are in src/core/europe/labels.ts. The part named first in the text wins; a tie goes to the
earlier (more specific) line. The risk that matters most wins."""
import re

PARTS = [
    ('airbag_driver', r"driver'?’?s?'? (?:front )?air[- ]?bag|driver-side air[- ]?bag|steering wheel air[- ]?bag|driver’s air[- ]?bag"),
    ('airbag_passenger', r"passenger(?:'s|’s|s)?(?: side| front)? air[- ]?bag"),
    ('airbag_side', r'(?:side|curtain|head|knee|roof)(?:[ -](?:curtain|impact))? air[- ]?bag|inflatable curtain'),
    ('airbag', r'air[- ]?bag|\bSRS\b|restraint (?:control|system)|\bORC\b|\binflator|gas generator|takata|propellant|side-?bag'),
    ('belt_tensioner', r'(?:belt )?(?:pre-?)tensioner|belt tensioner'),
    ('seat_belt', r'(?:seat|safety)[ -]?belt|\bbelt (?:buckle|lock|retractor|anchor)'),
    ('child_seat_mounts', r'isofix|child (?:car )?seat|child restraint'), ('child_lock', r'child[- ](?:proof |safety )?lock|childproof|child safety (?:lock|catch)|rear-door child'),
    ('seats', r'\bseats?\b|backrest|head ?-?rest|head restraint'),
    ('brake_hose', r'brake (?:hose|pipe|line)|brake[- ]fluid (?:hose|pipe|line)'), ('brake_caliper', r'cal+ipers?'), ('brake_pads', r'brake (?:pad|lining|shoe)|braking pad'),
    ('brake_discs', r'brake (?:disc|disk|drum)'), ('brake_pedal', r'brake[- ]?pedal'), ('brake_booster', r'brea?k(?:e)? (?:booster|servo)|servo ?-?brake|vacuum (?:pump|circuit|line|hose)|brake (?:force )?(?:assist|boost)'),
    ('parking_brake', r'(?:parking|hand|emergency)[ -]?brake'), ('abs', r'\bABS\b|\bES[PC]\b|anti-?lock|stability (?:control|program)|brake pressure unit|hydraulic modulator'),
    ('brakes', r'\bbrak(?:e|es|ing)\b'),
    ('steering_column', r'steering[- ](?:column|shaft|coupling|spindle)'), ('steering_rack', r'steering[- ](?:rack|gear|box)|rack and pinion'), ('tie_rod', r'(?:tie|track)[- ]?rod|steering (?:link|knuckle|arm)'),
    ('steering_wheel', r'steering[- ]wheel(?! air)'), ('power_steering', r'power[- ](?:assisted )?steering|electric(?:al)? (?:power )?steering|steering (?:pump|assist)'), ('steering', r'\bsteering\b'),
    ('wheel_bolts', r'wheel (?:bolt|nut|screw|stud)|lug nut'), ('hubcaps', r'hub ?cap|wheel (?:cap|cover|trim)'), ('wheel_hub', r'wheel (?:hub|bearing|carrier)|hub carrier|\bhubs?\b'), ('tyres', r'\bt[yi]res?\b(?! pressure)'), ('tyre_pressure', r't[yi]re pressure|\bi?TPMS\b'), ('wheels', r'\bwheel rim|\brims?\b|\bwheels\b(?! arch)|(?:front|rear|spare) wheel\b(?! (?:arch|drive|bear|hub))'),
    ('fuel_tank', r'(?:fuel|petrol|gas|diesel|LPG|CNG)[- ]tank|\bgas cylinder|\btank\b'), ('fuel_line', r'fuel (?:injector )?(?:rubber )?(?:line|hose|pipe|feed|supply|return|tube|rail)|high-pressure (?:line|hose|pipe)'), ('fuel_pump', r'fuel[- ](?:delivery )?(?:pump|module)|high-pressure (?:fuel )?pump'),
    ('fuel_filter', r'fuel filter'), ('injectors', r'injector|injection'), ('fuel_system', r'\bfuel\b|\bpetrol\b(?! (?:engine|partic))|\bLPG\b|\bCNG\b|diesel (?:leak|line|hose)'),
    ('trailer_hitch', r'tow(?:ing)?[ -]?(?:ball|bar|hitch|hook|eye|bracket|coupling|harness)|trailer (?:hitch|coupling|bar)|\btrailer\b|coupling (?:device|support)|ball coupling'),
    ('shock_absorber', r'shock[- ]?absorber|\bdampers?\b|\bstrut\b'), ('spring', r'(?:coil|suspension|leaf|air) springs?|springs? (?:of|on) the|(?:rear|front) springs'), ('control_arm', r'control arm|wishbone|suspension arm|transverse link|trailing arm|cross-?bar|coupling rod|connecting rod.{0,20}(?:axle|suspension)|tension rod'), ('ball_joint', r'ball[- ]joint|axle joint'),
    ('stabiliser', r'stabili[sz]er|anti-?roll'), ('subframe', r'sub-?frame|cross-?member|cradle|integral carrier'), ('axle', r'\baxle'), ('suspension', r'suspension'),
    ('drive_shaft', r'(?:drive|propeller|cardan|prop|half)[ -]?(?:\(cardan\) )?shaft|\bcardan'), ('clutch', r'clutch(?! transmission)'), ('gear_lever', r'(?:gear|selector|shift)[ -]?(?:shift )?(?:lever|knob|selector)|gear (?:shift|selection|stick)'), ('gearbox', r'gear-?\s?box|transmission|\bgears?\b|differential'),
    ('headlights', r'head-?\s?(?:lamp|light)s?|dipped|low beam|high beam|front light'), ('brake_lights', r'(?:brake|stop)[- ](?:lamp|light)'), ('indicators', r'(?:turn|direction(?:al)?)[ -](?:signal|indicator)|indicator (?:lamp|light|switch)|blinker|hazard'),
    ('rear_lights', r'(?:tail|rear|reversing|reverse|fog)[ -]?(?:lamp|light)s?|third brake'), ('lights', r'daytime running|(?<!warning )(?<!indicator )\blights?\b(?! (?:unit )?(?:commercial|vehicle|alloy))|\blamps?\b|lighting'),
    ('wipers', r'wiper|washer nozzle|spray nozzle'), ('windscreen', r'wind-?\s?(?:screen|shield)'), ('mirrors', r'mirror'), ('camera', r'camera|rear-?\s?view|parking assist'), ('sunroof', r'sun ?-?roof|panoram|glass roof|roof (?:panel|window|glass)'), ('windows', r'\bwindows?\b|\bglazing|glass pane'),
    ('ecall', r'e-?call|emergency (?:call|number)|telematic|data communication'), ('dashboard', r'instrument (?:panel|cluster)|dash-?board|speedometer|\bdisplay|warning (?:lamp|light)|indicator light|\bMIL\b'), ('driver_assist', r'cruise control|driver assist|emergency braking|lane|collision (?:warning|avoid)|\bradar|distance control|assist system'),
    ('hv_battery', r'high-?\s?voltage[^.]{0,30}batter|traction[- ]batter|drive battery|battery (?:cell|module)|lithium|cell modules?'), ('charging', r'charging (?:cable|socket|port|station)|on-?board charger|charging'), ('battery_48v', r'48[ -]?v'), ('ev_drive', r'electric (?:drive|motor|vehicle)|high-?\s?voltage|inverter|hybrid|pyro-?fuse'),
    ('battery_12v', r'\bbatter(?:y|ies)\b'), ('starter', r'starter|starting system'), ('alternator', r'alternator|\bgenerator (?:pulley|belt)'), ('ignition', r'ignition'), ('fuse_box', r'fuse|relay'), ('fan', r'(?:cooling|radiator|cooler)[- ]?(?:cooling )?fan|\bfan\b|blower'), ('heater', r'heater|heating'), ('aircon', r'air[- ]?condition|refrigerant|air exchanger'),
    ('exhaust', r'exhaust(?! gas recirc)|cataly|particulate|particle filter|muffler|silencer'), ('egr', r'\bEGR\b|exhaust gas recirc'), ('adblue', r'ad-?blue|urea|\bSCR\b'), ('turbo', r'turbo'), ('coolant', r'coolant|cooling (?:system|water|circuit|pump)|water pump|radiator'),
    ('timing', r'timing[- ](?:belt|chain)|cam-?shaft|chain tensioner|toothed belt|teeth'), ('engine_oil', r'\boil\b'), ('engine_mount', r'engine (?:mount|suspension|bracket|support)'), ('drive_belt', r'(?:auxiliary|accessory|drive|poly-?v|serpentine) belt|\bpulley'), ('accelerator', r'accelerat(?:or|ion) pedal|throttle|accelerator'), ('crankshaft', r'crank-?shaft|piston|connecting rod|con-?rod|cylinder'),
    ('software', r'software|programm|control (?:unit|module)|\bECU\b|\bECM\b|\bPCM\b'), ('wiring', r'wir(?:e|es|ing)\b|harness|\bcables?\b|short[- ]?circuit|connector|ground(?:ing)? (?:cable|point|connection)|electrical|electronic'),
    ('tailgate', r'tail-?\s?gate|\bboot\b|trunk|rear (?:hatch|door|flap)|gas strut|lift-?gate'), ('bonnet', r'bonnet|\bhood\b'), ('door_locks', r'door (?:lock|latch|handle|hinge|catch)|locking (?:system|mechanism)|\block\b'), ('doors', r'\bdoors?\b'), ('spoiler', r'spoiler|rear wing'), ('bumper', r'bumper'), ('trim', r'\btrim|moulding|molding|cladding|panell?ing|under-?(?:body|tray|run)|wheel arch|cover(?:ing)? |shield|\bpanels?\b|badge|roof (?:rail|rack|bar)|running board|side step'),
    ('body', r'\bbody|chassis|\bframe|weld|\broof\b|\bpillar|\bbolts?\b|\bscrews?\b|\bnuts?\b'), ('jack', r'\bjack\b|tool ?kit'), ('manual', r'manual|instructions?|label|marking|plate\b|document'), ('cargo', r'luggage|cargo|load-retaining|partition wall|ski bag|carrier system'), ('counterweight', r'counterweight|ballast'), ('engine', r'engine(?! compartment| control| bay)|\bmotor\b(?! vehicle)'), ('preseries', r'internal purposes|pre-?series|pre-?production'),
]
RISKS = [
    ('fragments', r'fragment|metal (?:particle|part|piece|splinter)|shrapnel|inflator (?:body |housing |casing )?(?:to |may |could |can )?(?:burst|rupture|crack)|housing may burst|(?:burst|rupture|split)[^.]{0,40}inflat|uncontrolled inflation|propellant'),
    ('fire', r'\bfire\b|ignit(?:e|es|ion of)\b(?! switch)|catch(?:ing)? alight|burn(?!t)|flame|inflammab|flammab|incendi|smoke'),
    ('airbag_self', r'air[- ]?bags?[^.]{0,80}(?:unintention|without|suddenly|inadvertent|unexpected|accidental|spontan)|(?:unintention|inadvertent|unexpected|accidental|sudden)[^.]{0,50}(?:air[- ]?bag|deploy|activation of the side)'),
    ('airbag_fails', r'air[- ]?bags?[^.]{0,90}(?:not|fail|imped|impair|incorrect|delay|malfunction|deactivat|reduc|prevent|properly|late)|(?:prevent|fail|not|impair|imped)[^.]{0,60}air[- ]?bag|air[- ]?bag[^.]{0,40}protect'),
    ('belt_fails', r'(?:seat|safety)?[ -]?belts?\b|buckle|restrain'),
    ('no_steering', r'(?:los[se]\w*|fail\w*|imped\w*|impair\w*|block\w*|restrict\w*|difficult\w*|reduc\w*|without|no longer|affect\w*|hinder)[^.]{0,60}steer|steer[^.]{0,70}(?:fail|los[st]|imped|impair|block|restrict|difficult|reduc|affect|stiff|heav|jam|not (?:work|function|be))|steerab|uncontrol\w+ steering'),
    ('weak_brakes', r'(?:los[se]\w*|fail\w*|reduc\w*|impair\w*|longer|increas\w*|weaken|insufficien\w*|affect\w*|decreas\w*|not)[^.]{0,50}(?:brak|stopping distance)|brak[^.]{0,70}(?:fail|los[st]|reduc|impair|longer|increas|insufficien|affect|decreas|not (?:work|function|be)|weaken|imped|malfunction)|stopping distance|braking distance|brake fluid[^.]{0,40}(?:leak|escap)'),
    ('rolls_away', r'roll(?:s|ing)? (?:away|back|off|forward)|unintended (?:vehicle )?movement|start moving|move (?:off |away )?(?:unintention|by itself|on its own|unexpect|inadvertent)|hold(?:ing)? (?:the vehicle|force)'),
    ('wheel_loose', r'wheel[^.]{0,60}(?:detach|come off|come loose|coming loose|loosen|separat|los[se])|(?:loss of|lose|losing) (?:a |the )?wheel|wheel loss'),
    ('fuel_leak', r'(?:fuel|petrol|diesel|gas)\b[^.]{0,60}(?:leak|escap|spill)|leak\w*[^.]{0,30}(?:fuel|petrol|diesel)'),
    ('power_loss', r'(?:los[se]\w*|interrupt\w*|reduc\w*|lack|fail\w*)[^.]{0,40}(?:power|propuls|drive\b|traction|motive|engine)|(?:engine|vehicle|motor|car)[^.]{0,50}(?:stall|stop|shut|cut|switch(?:es|ed)? off|turn\w* off|break ?down|immobil)|stall|breakdown'),
    ('no_start', r'(?:not|unable to|fail to|impossible to|difficult to) (?:\w+ )?(?:re)?-?start|start the engine'),
    ('own_speed', r'(?:unintended|sudden|uncontrolled|unexpected|involuntary)[^.]{0,20}accelerat|accelerat[^.]{0,40}(?:by itself|unintention|unexpected|stuck)|engine speed'),
    ('electric_shock', r'electric(?:al)? shock|electrocut|insulation'),
    ('light_fails', r'visib|(?:head-?lamp|head-?light|light|lamp|indicator|wiper)s?[^.]{0,70}(?:fail|not|stop|mis|dazzl|incorrect|disabled|defect)|dazzl|blind'),
    ('door_opens', r'(?:door|tail-?gate|bonnet|hood|boot|hatch)[^.]{0,80}open|open[^.]{0,40}(?:door|bonnet|hood|tail-?gate)'),
    ('comes_loose', r'detach|come (?:off|loose|away|apart|undone|free)|coming (?:off|loose|away)|fall (?:off|out|down|on)|loosen|separat|drop|dislodge|fly off|los[se] (?:parts|the)|work loose|disconnect|debris'),
    ('breaks', r'break\b|broke|fractur|crack|ruptur|snap|deform|shear|collapse|tear'),
    ('lose_control', r'(?:los[se]\w*|affect\w*|impair\w*)[^.]{0,40}(?:control|stability|handling|behaviou?r)|driving (?:stability|behaviou?r)|instab|swerv|skid'),
    ('overheats', r'overheat|hot\b|temperature'), ('leaks', r'leak|escap|spill|gas(?:es)? (?:may|could)|toxic|fumes'),
    ('no_help', r'emergency (?:call|service|number)|e-?call'), ('no_warning', r'warn|not (?:be )?(?:display|shown|illuminat|inform|indicat)|instrument|indicat'), ('seat_moves', r'\bseats?\b[^.]{0,80}(?:mov|slid|fold|lock|break|tilt|secur|not)|backrest|head ?-?rest'), ('short_circuit', r'short[- ]?circuit|electrical short'),
    ('emissions', r'emission|pollut|nitrogen|NOx'),
]
BELT = {'belt_tensioner', 'seat_belt'}; AIR = {'airbag_driver', 'airbag_passenger', 'airbag_side', 'airbag'}
_P = [(k, re.compile(r, re.I)) for k, r in PARTS]; _R = [(k, re.compile(r, re.I)) for k, r in RISKS]
GENERIC = {'software', 'wiring', 'body', 'engine', 'trim', 'manual', 'seats', 'wheels', 'axle', 'dashboard', 'engine_oil', 'crankshaft', 'doors'}

# "Brake" next to "caliper": say caliper.
BROAD = {'brakes', 'seat_belt', 'fuel_system', 'steering', 'suspension', 'airbag', 'gearbox', 'lights', 'door_locks'}
# The effect, not the part: "…, which can cause a loss of steering".
EFFECT = re.compile(r'\b(?:which|this|as a result|consequent|therefore|thus|resulting|leading|leads? to|could lead|may lead|can lead|causing|creating|increas)', re.I)

# "The screws of the rear seat" is about the seat, not about screws.
BELT_TEXT = re.compile(r'(?:seat|safety)[ -]?belts?', re.I); SEAT_TEXT = re.compile(r'\bseats?\b|back-?rest|head-?rest', re.I)
AIR_TEXT = re.compile(r'air[- ]?bag|restraints? control|occupant (?:protection|restraint)', re.I)
def better(p, cause):
    if p in ('software', 'wiring', 'trim') and AIR_TEXT.search(cause): return 'airbag'
    if p in ('body', 'door_locks', 'trim', 'subframe'):
        if BELT_TEXT.search(cause): return 'seat_belt'
        if SEAT_TEXT.search(cause) and not re.search(r'cable|pillar', cause, re.I): return 'seats'
    return p

def part(text):
    cut = EFFECT.search(text, 25); cause = text[:cut.start()] if cut else text
    for t in (cause, text):
        best = None
        for n, (k, r) in enumerate(_P):
            m = r.search(t)
            if not m: continue
            score = (m.start() + (45 if k in GENERIC else 28 if k in BROAD else 0), n)
            if best is None or score < best[0]: best = (score, k)
        if best: return better(best[1], t)
    return 'other'

def risk(text, p):
    for k, r in _R:
        if p in AIR and k not in ('fragments', 'airbag_fails', 'airbag_self', 'fire'): continue
        if p in BELT and k not in ('belt_fails', 'fire'): continue
        if k in ('fragments', 'airbag_fails') and p not in AIR or k == 'belt_fails' and p not in BELT: continue
        if r.search(text): return k
    return 'airbag_fails' if p in AIR else 'accident'
