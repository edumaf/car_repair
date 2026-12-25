// Which of a model's known problems belong to a check. The area alone isn't enough: "engine" holds the timing belt, the
// oil and the coolant, and a clogged EGR valve says nothing about when the belt was changed. Works on the English
// titles of our own data (data/models), never on the user's text. Pure TS.
import type { ModelProblem } from '../data/knowledgeSchema';
import type { ChecklistItem } from '../data/seedSchema';

type Rule = { areas: readonly string[]; about: RegExp; not?: RegExp };

const LEAKS: Rule = { areas: ['engine'], about: /leak|seal|gasket|oil cooler/i };
const COOLING: Rule = {
  areas: ['engine'],
  about: /coolant|cooling|overheat|thermostat|water pump|radiator|expansion tank|head gasket|cylinder head/i,
};
/** Windows, screens and locks have their own check: they don't light a warning lamp. */
const COMFORT = /window|infotainment|keycard|software|idrive|central locking/i;
/** Checks that share their area with other checks. Any other check goes with every problem of its own area. */
const RULES: Record<string, Rule> = {
  timing_belt_due: { areas: ['engine'], about: /timing (belt|chain)|cambelt/i },
  engine_cold_start: { areas: ['engine', 'fuel'], about: /timing chain|rattle|tick|cold|starting|smoke/i },
  oil_level_condition: { areas: ['engine'], about: /oil (consumption|level|use|dilution|pump|starvation)|burns? oil|piston|bearing/i },
  oil_cap_sludge: { areas: ['engine'], about: /sludge|head gasket|short trips.*oil|oil.*(dilution|coolant)|coolant.*oil/i },
  coolant_level: COOLING,
  temp_gauge: COOLING,
  engine_leaks: LEAKS,
  underbody_leaks: LEAKS,
  post_drive_leaks: LEAKS,
  belts_hoses: { areas: ['engine'], about: /hose|pulley|tensioner|auxiliary belt|accessory belt|drive belt|water pump/i },
  start_idle: {
    areas: ['engine', 'fuel', 'electrical'],
    about:
      /timing chain|valve|carbon|coil|injector|intake|manifold|ignition|idle|start|misfire|stall|tick|camshaft|engine mount|crankcase/i,
  },
  engine_power: {
    areas: ['engine', 'fuel'],
    about: /egr|dpf|gpf|particulate|filter|clog|turbo|carbon|coil|intake|power|injector|wastegate|high-pressure|adblue/i,
  },
  diesel_smoke_dpf: { areas: ['engine', 'fuel'], about: /egr|dpf|particulate|soot|smoke|injector|adblue/i },
  exhaust_condition: { areas: ['fuel', 'engine'], about: /exhaust|catal/i },
  flood_signs_exterior: { areas: ['electrical', 'structure'], about: /flood/i },
  battery_terminals: { areas: ['electrical'], about: /battery|parked|drain|alternator|starter|relay|tipm/i },
  interior_smell: { areas: ['electrical', 'structure'], about: /smell|water|damp|mou?ld/i },
  carpet_water: { areas: ['structure', 'electrical'], about: /water|carpet|drain|sunroof|damp/i },
  headliner_leaks: { areas: ['structure'], about: /sunroof|panoramic|drain|soft[- ]top|roof/i },
  dash_lights_startup: { areas: ['electrical'], about: /warning|fault|stall|cluster|module|instrument|gauge|hybrid/i, not: COMFORT },
  post_drive_lights: { areas: ['electrical'], about: /warning|fault|stall|module/i, not: COMFORT },
  obd_scan: { areas: ['electrical'], about: /fault|module|warning/i, not: COMFORT },
  panel_gaps: { areas: ['structure'], about: /gap|fit|flaws|door/i, not: /rust|leak/i },
  paint_match: { areas: ['structure'], about: /paint|peel/i },
  body_rust: { areas: ['structure'], about: /rust|corros/i, not: /^(underbody|frame|subframe)/i },
  seats_belts: { areas: ['structure'], about: /seat/i },
  frame_damage: { areas: ['structure'], about: /frame|crack|floor|mounts/i },
  underbody_rust: { areas: ['structure'], about: /rust|corros|subframe|floor/i },
  trans_fluid: { areas: ['transmission'], about: /fluid|oil|neglected|service|serviced|leak|whine|automatic|cvt|dual-clutch/i },
  transmission_shifts: {
    areas: ['transmission'],
    about: /./,
    not: /^[^:;(]*\b(clutch and|clutch wear|dual-mass flywheel)\b(?!.*(automatic|automated))/i,
  },
  clutch_feel: {
    areas: ['transmission'],
    about: /clutch|flywheel/i,
    not: /dual-clutch|automatic|automated|coupling|haldex|xdrive|dsg|dct|edc|tronic|powershift|cvt/i,
  },
  tire_wear_pattern: { areas: ['suspension', 'steering'], about: /wear|arm|bush|ball joint|align|lean/i },
  cv_boots: { areas: ['suspension', 'transmission'], about: /\bcv\b|driveshaft|axle shaft/i },
  highway_noise_vibration: { areas: ['suspension', 'transmission'], about: /bearing|vibrat|driveshaft|flywheel/i },
  brake_rotors_visual: { areas: ['brakes'], about: /disc|rotor|pad|corrod|caliper|drum/i },
  brake_fluid: { areas: ['brakes'], about: /fluid|leak|hydraulic|sink|cylinder/i },
  glass_condition: { areas: ['lighting_visibility'], about: /windshield|glass/i },
  lights_work: { areas: ['lighting_visibility'], about: /light|lamp/i },
  ev_charging: { areas: ['hybrid_ev'], about: /charg/i },
};

/** The known problems this check can find, in the page's own order. */
export function problemsAbout(item: Pick<ChecklistItem, 'id' | 'complaint_group'>, problems: readonly ModelProblem[]): ModelProblem[] {
  const rule = RULES[item.id];
  if (!rule) return item.complaint_group ? problems.filter((p) => p.complaint_group === item.complaint_group) : [];
  return problems.filter(
    (p) => !!p.complaint_group && rule.areas.includes(p.complaint_group) && rule.about.test(p.title) && !rule.not?.test(p.title),
  );
}

/** The checks with a rule, for the test that they all exist. */
export const RULE_IDS: readonly string[] = Object.keys(RULES);
