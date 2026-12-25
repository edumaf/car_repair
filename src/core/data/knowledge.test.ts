import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { MODEL_FILES, MODELS, OBD_CODES, SYMPTOMS, rawKnowledge } from './knowledge';
import { validateKnowledge } from './knowledgeSchema';
import { COMPLAINT_KEYWORD_GROUPS, REPAIR_COSTS } from './seed';

const refs = { repairCostIds: new Set(REPAIR_COSTS.map((c) => c.id)), complaintGroups: new Set(Object.keys(COMPLAINT_KEYWORD_GROUPS)) };

describe('knowledge files', () => {
  it('are valid, including references to repair costs and complaint groups', () => {
    expect(validateKnowledge(rawKnowledge, refs)).toEqual([]);
  });

  it('every data/models/*.json file is loaded', () => {
    const files = readdirSync(join(__dirname, '../../../data/models'))
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/, ''));
    expect(Object.keys(MODEL_FILES).sort()).toEqual(files.sort());
  });

  it('has sensible sizes', () => {
    expect(MODELS.length).toBeGreaterThanOrEqual(40);
    expect(OBD_CODES.length).toBeGreaterThanOrEqual(150);
    expect(SYMPTOMS.length).toBeGreaterThanOrEqual(20);
  });

  it('keeps safety rules: urgent outcomes always tell you to see a mechanic or stop', () => {
    for (const s of SYMPTOMS) {
      for (const o of s.outcomes) {
        if (o.urgency === 'stop_now') expect(o.see_mechanic ?? o.see_mechanic_if[0]).toBeTruthy();
      }
    }
    for (const c of OBD_CODES.filter((x) => x.drive === 'stop')) expect(c.notes).toBeTruthy();
  });
});

describe('what a driver may do with a warning (critics 61-75)', () => {
  const outcome = (symptom: string, id: string) => SYMPTOMS.find((s) => s.id === symptom)!.outcomes.find((o) => o.id === id)!;
  const code = (c: string) => OBD_CODES.find((x) => x.code === c)!;

  it('never says "fine for short trips" about these', () => {
    for (const [s, o] of [
      ['oil_light', 'oil_flicker'],
      ['battery_light', 'alternator'],
      ['fire', 'fire_out'],
      ['tpms_light', 'tire_flat'],
      ['electrical', 'elec_brake_lights'],
      ['other_light', 'brake_fault'],
      ['smell', 'smell_exhaust'],
      ['smell', 'smell_friction'],
      ['loss_of_power', 'power_hybrid'],
      ['accelerator', 'accel_stuck'],
      ['shake_driving', 'wheel_loose'],
    ])
      expect([s, o, outcome(s, o).urgency]).toEqual([s, o, 'stop_now']);
    for (const c of ['P0217', 'P0218', 'P0A93', 'P0AA6', 'P2111']) expect([c, code(c).drive]).toEqual([c, 'stop']);
  });

  it('what means "stop at once" stands in the red list, not under "see a mechanic if"', () => {
    const urgent = /flashing|temperature gauge rises|overheat|oil light|steering gets heavy/i;
    const hidden = SYMPTOMS.flatMap((s) =>
      s.outcomes.flatMap((o) => (o.urgency === 'stop_now' ? [] : o.see_mechanic_if.map((x) => `${s.id}: ${x}`))),
    );
    expect(hidden.filter((x) => urgent.test(x))).toEqual([]);
  });

  it('a clogged soot filter isn’t told both "short trips only" and "drive longer"', () => {
    const says = (x: { causes: { diy_check?: string }[] }) => x.causes.some((c) => /\d+-\d+ minute/.test(c.diy_check ?? ''));
    for (const c of OBD_CODES.filter(says)) expect([c.code, !!c.advice || c.drive === 'ok']).toEqual([c.code, true]);
    for (const o of SYMPTOMS.flatMap((s) => s.outcomes).filter(says)) expect([o.id, !!o.advice]).toEqual([o.id, true]);
  });

  it('no home check at a hot or running engine', () => {
    const checks = [...SYMPTOMS.flatMap((s) => s.outcomes), ...OBD_CODES].flatMap((x) => x.causes).map((c) => c.diy_check ?? '');
    expect(checks.filter((x) => /cap at idle|hot and idling|hot engine|engine running|blip/i.test(x))).toEqual([]);
  });
});

// CLAUDE.md §2.5: brakes, steering, airbags and high voltage always go to a mechanic. Looking at the brake lights is fine.
it('a cause is priced as itself, not as the whole gearbox or engine around it (car specialists, 2026-12-24)', () => {
  const causes = [...OBD_CODES.flatMap((c) => c.causes), ...SYMPTOMS.flatMap((s) => s.outcomes.flatMap((o) => o.causes))];
  const priced = (re: RegExp) => [...new Set(causes.filter((c) => re.test(c.text)).map((c) => c.repair_cost_id ?? null))];
  expect(priced(/^Faulty (TCC )?solenoid$|^Solenoid fault$/)).toEqual(['transmission_solenoid']);
  expect(priced(/VVT\)? solenoid$/)).toEqual(['vvt_solenoid']);
  expect(priced(/^Engine computer fault$/)).toEqual(['engine_computer']);
  expect(priced(/clutch hydraulics/)).toEqual(['clutch_hydraulics']);
  expect(priced(/torque converter clutch$/)).toEqual(['torque_converter']);
  expect(priced(/^Dirt in the charge port$|fuel cap/i)).toEqual([null]);
});

it('codes: the sensor itself is a cause of its own code, and a dirty air filter rarely makes the mixture rich', () => {
  const code = (c: string) => OBD_CODES.find((x) => x.code === c)!;
  expect(code('P0841').causes[0].text).toMatch(/sensor/);
  expect(
    code('P20EE')
      .causes.map((c) => c.text)
      .join(),
  ).toMatch(/SCR catalyst/);
  for (const c of ['P0172', 'P0175', 'P2188', 'P2190'])
    expect(code(c).causes.find((x) => /air filter/.test(x.text))!.likelihood).toBe('rare');
  expect(code('P0753').causes[0].text).toBe('Faulty solenoid');
  expect(code('P0700').notes).not.toMatch(/real fault is in/);
});

it('gives no home checks for brakes, steering, airbags or high-voltage parts', () => {
  const NEVER = /\bbrak(?!e[ -]lights?\b)|steering|caliper|airbag|high[ -]voltage/i;
  const checks = [
    ...SYMPTOMS.flatMap((s) => s.outcomes.flatMap((o) => o.causes.map((c) => ({ of: s.id, ...c })))),
    ...OBD_CODES.flatMap((x) => x.causes.map((c) => ({ of: x.code, ...c }))),
  ].filter((c) => c.diy_check);
  const wrong = checks.filter((c) => NEVER.test(c.text) || ['brake_pedal', 'steering_feel', 'noise_brakes', 'airbag_light'].includes(c.of));
  // Reading a code or the owner's manual isn't working on the brakes.
  expect(wrong.filter((c) => !/look the light up/.test(c.diy_check!)).map((c) => `${c.of}: ${c.diy_check}`)).toEqual([]);
});

describe('validateKnowledge catches broken data', () => {
  const clone = () => JSON.parse(JSON.stringify(rawKnowledge));
  it.each<[string, (k: any) => void, RegExp]>([
    ['unknown engine in a problem', (k) => (k.models.models[0].problems[0].engines = ['nope']), /unknown engine "nope"/],
    ['missing repair cost', (k) => (k.models.models[0].problems[0].repair_cost_id = 'nope'), /repair_cost_id "nope"/],
    ['unknown complaint group', (k) => (k.models.models[0].problems[0].complaint_group = 'nope'), /complaint_group "nope"/],
    ['duplicate model id', (k) => (k.models.models[1].id = k.models.models[0].id), /duplicate model id/],
    ['bad OBD code format', (k) => (k.obd.codes[0].code = 'X1234'), /OBD-II code/],
    ['duplicate OBD code', (k) => (k.obd.codes[1].code = k.obd.codes[0].code), /duplicate code/],
    [
      'symptom option to a missing outcome',
      (k) => (k.symptoms.symptoms[0].questions[0].options[0] = { label: 'x', outcome: 'nope' }),
      /outcome "nope" is missing/,
    ],
    [
      'symptom loop',
      (k) => (k.symptoms.symptoms[0].questions[1].options[0] = { label: 'x', next: k.symptoms.symptoms[0].questions[0].id }),
      /loop/,
    ],
    ['option with both next and outcome', (k) => (k.symptoms.symptoms[0].questions[0].options[0].next = 'feel'), /exactly one/],
  ])('%s', (_n, mutate, expected) => {
    const k = clone();
    mutate(k);
    expect(validateKnowledge(k, refs).join('\n')).toMatch(expected);
  });
});

it('safety words come only from official crash tests, and a fuel leak has no home check (critic 150)', () => {
  const strengths = MODELS.flatMap((m) => m.strengths);
  expect(strengths.filter((x) => /safety (rating|reputation|for the money)|\bsafe\b/i.test(x))).toEqual([]);
  const leak = SYMPTOMS.flatMap((s) => s.outcomes).find((o) => o.id === 'smell_fuel')!;
  expect(leak.causes.filter((c) => c.diy_check)).toEqual([]);
  expect(leak.see_mechanic).toMatch(/don’t start the engine/i);
});
