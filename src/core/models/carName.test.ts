import { makeModel } from './carName';

it('says the make once', () => {
  expect(makeModel('Renault', 'Clio')).toBe('Renault Clio');
  expect(makeModel('MG', 'MG4')).toBe('MG4');
  expect(makeModel('MG', 'MG HS')).toBe('MG HS');
  expect(makeModel('Mini', 'Mini (classic)')).toBe('Mini (classic)');
  expect(makeModel('Mini', 'Countryman')).toBe('Mini Countryman');
  expect(makeModel('Ford', null)).toBe('Ford');
  expect(makeModel(null, null)).toBe('');
});
