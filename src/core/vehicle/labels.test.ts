import { complaintGroupLabel, recallComponentLabel, recallGist } from './labels';

describe('recallComponentLabel', () => {
  it.each([
    ['FUEL SYSTEM, GASOLINE:DELIVERY:FUEL PUMP', 'Fuel system: fuel pump'],
    ['SEAT BELTS:FRONT:ANCHORAGE', 'Seat belts: anchorage'],
    ['AIR BAGS:FRONTAL', 'Air bags: frontal'],
    ['ELECTRICAL SYSTEM', 'Electrical system'],
    ['STEERING:ELECTRIC POWER ASSIST SYSTEM:MOTOR,STEERING:ELECTRIC POWER ASSIST SYSTEM:SOFTWARE', 'Steering: motor · Steering: software'],
    ['', 'Component not listed'],
  ])('%s → %s', (input, out) => expect(recallComponentLabel(input)).toBe(out));
});

describe('complaintGroupLabel', () => {
  it('labels known and unknown groups', () => {
    expect(complaintGroupLabel('tires_wheels')).toBe('Tires & wheels');
    expect(complaintGroupLabel('new_group')).toBe('New group');
  });
});

describe('recallGist', () => {
  it('drops the "X is recalling certain…" opening', () => {
    expect(
      recallGist(
        'Gulf States Toyota, Inc. (Gulf States) is recalling certain 2017 Prius vehicles.  The brake booster may leak, reducing braking.',
      ),
    ).toBe('The brake booster may leak, reducing braking.');
  });
  it('keeps text without the opening', () => {
    expect(recallGist('The airbag may not deploy.')).toBe('The airbag may not deploy.');
  });
  it('keeps the full text when nothing follows the opening', () => {
    expect(recallGist('Ford Motor Company (Ford) is recalling certain 2015 F-150 vehicles.')).toBe(
      'Ford Motor Company (Ford) is recalling certain 2015 F-150 vehicles.',
    );
  });
});
