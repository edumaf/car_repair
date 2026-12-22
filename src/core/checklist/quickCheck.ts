// The quick check (owner, 2026-12-22: someone who sees ten cars a day won't do 55 checks): 8 points that can sink any
// car, plus 2 for what this model is known for. Same checks and answers as the full inspection, so it can be continued
// any time. It never gives a verdict by itself (core/verdict: under 40% of the checks is "Keep checking"). Pure TS.
import { flattenChecklist, type ChecklistCar, type ChecklistEntry, type ChecklistSection } from './buildChecklist';

export const QUICK_SIZE = 10;

/** Who owns it, whether the mileage is true, accident signs, warning lights: on every car. */
const EVERY_CAR = ['vin_match', 'title_status', 'odometer_plausible', 'paint_match', 'frame_damage', 'dash_lights_startup'];
/** Your own car, before you sell it: what a buyer looks at first. You already know whose it is and what it's been through. */
const OWN_CAR = ['service_records', 'lights_work', 'tire_tread', 'dash_lights_startup', 'ac_heat', 'brakes_drive'];
/** The most expensive part to fix, for this kind of car. */
const ENGINE = ['transmission_shifts', 'temp_gauge'];
const ELECTRIC = ['ev_battery_health', 'ev_charging'];

/** The checks that say most about a problem area the model is known for: the first one that fits its problems. */
const AREA: Record<string, string[]> = {
  engine: ['oil_cap_sludge', 'timing_belt_due', 'coolant_level', 'oil_level_condition', 'diesel_smoke_dpf', 'start_idle', 'engine_power'],
  transmission: ['clutch_feel'],
  fuel: ['diesel_smoke_dpf', 'exhaust_condition'],
  hybrid_ev: ['hybrid_battery_health'],
  electrical: ['electronics'],
  structure: ['body_rust'],
  suspension: ['suspension_noises'],
  steering: ['steering_alignment'],
  brakes: ['brakes_drive'],
  airbags: ['airbag_light'],
  climate: ['ac_heat'],
  tires_wheels: ['tire_tread'],
  lighting_visibility: ['lights_work'],
  driver_assist: ['driver_assist'],
};
/** When the model isn't known for anything these cover. */
const OTHERWISE = ['oil_cap_sludge', 'brakes_drive', 'body_rust', 'suspension_noises'];

/** The checks of the quick check, in the order of the full inspection (papers, outside, engine, inside, drive). */
export function quickEntries(sections: readonly ChecklistSection[], car: ChecklistCar, topGroups: readonly string[]): ChecklistEntry[] {
  const entries = flattenChecklist(sections);
  const applies = new Set(entries.map((e) => e.item.id));
  const weak = new Set(entries.filter((e) => e.knownProblemArea).map((e) => e.item.id));
  const always = car.purpose === 'sell' ? OWN_CAR : EVERY_CAR;
  const picked = new Set([...always, ...(car.powertrain === 'ev' ? ELECTRIC : ENGINE)].filter((id) => applies.has(id)));
  const add = (ids: readonly string[]) => {
    const free = ids.filter((x) => applies.has(x) && !picked.has(x));
    const id = free.find((x) => weak.has(x)) ?? free[0];
    if (id && picked.size < QUICK_SIZE) picked.add(id);
  };
  for (const g of topGroups) add(AREA[g] ?? []);
  for (const id of OTHERWISE) add([id]);
  return entries.filter((e) => picked.has(e.item.id));
}

/** Only quick checks are answered so far, and not all of them: "Continue" means the quick check. */
export function inQuickCheck(quick: readonly ChecklistEntry[], answers: Readonly<Record<string, unknown>>): boolean {
  const ids = quick.map((e) => e.item.id);
  const answered = Object.keys(answers).filter((id) => answers[id]);
  return answered.length > 0 && answered.length < ids.length && answered.every((id) => ids.includes(id));
}

/** The other checks this table names, for the test that they all exist. */
export const QUICK_IDS: readonly string[] = [...EVERY_CAR, ...OWN_CAR, ...ENGINE, ...ELECTRIC, ...Object.values(AREA).flat(), ...OTHERWISE];
export const QUICK_AREAS: readonly string[] = Object.keys(AREA);
