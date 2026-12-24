import { FIXTURE_REPORTS } from '@/core/api/mocks/mockClients';
import type { PhotoCheckResult } from '@/core/photoCheck/types';

import {
  addPhoto,
  addPhotoCheck,
  clearAnswer,
  confirmedAnswers,
  countPhotoChecks,
  getAnswers,
  listPhotoChecks,
  photosOfCar,
  removePhoto,
  setAnswer,
  setDecision,
  setNote,
} from './answersRepository';
import { createCar, deleteCar, getCar, listCars } from './carsRepository';
import { createTestDb } from './__testutils__/nodeSqlDb';

const RESULT: PhotoCheckResult = {
  quality: { ok: true, retake_tip: null },
  findings: [{ code: 'tread_low', confidence: 'high', description: 'Front left tread is near the wear bars.' }],
  lights: [],
  transcriptions: {},
  notes_for_user: '',
};

describe('answersRepository', () => {
  let db: ReturnType<typeof createTestDb>;
  let carId: string;
  beforeEach(async () => {
    db = createTestDb();
    carId = await createCar(db, { report: FIXTURE_REPORTS.civic_2018 }, 1);
  });
  afterEach(() => db.close());

  it('saves answers, notes and photos; photos/notes alone leave the item unanswered', async () => {
    await addPhoto(db, carId, 'tire_tread', 'file:///p1.jpg', 10);
    await setNote(db, carId, 'tire_tread', '  front left low  ', 11);
    let a = await getAnswers(db, carId);
    expect(a.tire_tread).toMatchObject({ answer: null, note: 'front left low', photoUris: ['file:///p1.jpg'], fromAi: false });
    expect(confirmedAnswers(a)).toEqual({});

    await setAnswer(db, carId, 'tire_tread', 'problem', { fromAi: true }, 12);
    await setAnswer(db, carId, 'vin_match', 'ok', {}, 13);
    a = await getAnswers(db, carId);
    expect(a.tire_tread).toMatchObject({ answer: 'problem', fromAi: true, note: 'front left low', updatedAt: 12 });
    expect(confirmedAnswers(a)).toEqual({ tire_tread: 'problem', vin_match: 'ok' });
    expect((await getCar(db, carId))?.updatedAt).toBe(13);

    await clearAnswer(db, carId, 'tire_tread');
    expect((await getAnswers(db, carId)).tire_tread).toMatchObject({ answer: null, note: 'front left low' });
  });

  it('stores photo checks with decisions, and removes them with the photo', async () => {
    await addPhoto(db, carId, 'tire_tread', 'file:///p1.jpg');
    const id = await addPhotoCheck(db, carId, 'tire_tread', 'file:///p1.jpg', RESULT, true, 5);
    await setDecision(db, id, 'tread_low', 'confirmed');
    const [pc] = await listPhotoChecks(db, carId);
    expect(pc).toMatchObject({ id, itemId: 'tire_tread', sample: true, decisions: { tread_low: 'confirmed' } });
    expect(pc.result.findings[0].code).toBe('tread_low');
    // Counted from the first of the month on; a photo the AI couldn't use doesn't count.
    expect(await countPhotoChecks(db, 5, 100)).toBe(1);
    expect(await countPhotoChecks(db, 6, 100)).toBe(0);
    // Taken while the phone's clock was a year ahead: not one of this month's.
    expect(await countPhotoChecks(db, 0, 5)).toBe(0);
    const blurry = { ...RESULT, quality: { ok: false, retake_tip: 'Hold still.' } };
    await addPhotoCheck(db, carId, 'tire_tread', 'file:///p1.jpg', blurry, true, 7);
    expect(await countPhotoChecks(db, 5, 100)).toBe(1);

    await removePhoto(db, carId, 'tire_tread', 'file:///p1.jpg');
    expect((await getAnswers(db, carId)).tire_tread.photoUris).toEqual([]);
    expect(await listPhotoChecks(db, carId)).toEqual([]);
  });

  it('damaged rows cost only themselves: the other answers, photos and cars stay', async () => {
    await setAnswer(db, carId, 'vin_match', 'problem');
    await addPhoto(db, carId, 'tire_tread', 'file:///p1.jpg');
    await addPhotoCheck(db, carId, 'tire_tread', 'file:///p1.jpg', RESULT, true, 5);
    const cut = await addPhotoCheck(db, carId, 'tire_tread', 'file:///p2.jpg', RESULT, true, 6);
    await db.runAsync('UPDATE photo_checks SET result_json = ? WHERE id = ?', '{"result":{"qual', cut);
    await db.runAsync("UPDATE answers SET photo_uris_json = '[\"file' WHERE item_id = 'tire_tread'");
    await db.runAsync('UPDATE cars SET vehicle_report_json = ?, ready_json = ? WHERE id = ?', '{"decode":', '', carId);
    expect((await listPhotoChecks(db, carId)).map((p) => p.photoUri)).toEqual(['file:///p1.jpg']);
    expect(await countPhotoChecks(db, 0, 100)).toBe(1);
    expect((await getAnswers(db, carId)).vin_match.answer).toBe('problem');
    expect((await getAnswers(db, carId)).tire_tread.photoUris).toEqual([]);
    await expect(setDecision(db, cut, 'tread_low', 'confirmed')).resolves.toBeUndefined();
    const [car] = await listCars(db);
    expect(car).toMatchObject({ id: carId, report: null, ready: [] });
    await db.runAsync("UPDATE cars SET vehicle_report_json = '{}' WHERE id = ?", carId);
    expect((await listCars(db))[0].report).toBeNull();
  });

  it('deletes answers and photo checks with the car', async () => {
    await setAnswer(db, carId, 'vin_match', 'ok');
    await addPhotoCheck(db, carId, 'tire_tread', 'file:///p.jpg', RESULT, false);
    await deleteCar(db, carId);
    expect(await getAnswers(db, carId)).toEqual({});
    expect(await countPhotoChecks(db, 0, 100)).toBe(0);
  });

  it('keeps everything when a note, an answer and photos are saved at the same moment', async () => {
    await Promise.all([
      setNote(db, carId, 'tire_tread', 'left low'),
      setAnswer(db, carId, 'tire_tread', 'problem'),
      addPhoto(db, carId, 'tire_tread', 'file:///a.jpg'),
      addPhoto(db, carId, 'tire_tread', 'file:///b.jpg'),
    ]);
    expect((await getAnswers(db, carId)).tire_tread).toMatchObject({
      answer: 'problem',
      note: 'left low',
      photoUris: ['file:///a.jpg', 'file:///b.jpg'],
    });
    const id = await addPhotoCheck(db, carId, 'tire_tread', 'file:///a.jpg', RESULT, false);
    await Promise.all([setDecision(db, id, 'tread_low', 'confirmed'), setDecision(db, id, 'cupping', 'dismissed')]);
    expect((await listPhotoChecks(db, carId))[0].decisions).toEqual({ tread_low: 'confirmed', cupping: 'dismissed' });
  });

  it('a failed save does not block the next one', async () => {
    const bad = setAnswer(db, carId, 'vin_match', 'maybe' as never);
    const good = setAnswer(db, carId, 'vin_match', 'ok');
    await expect(bad).rejects.toThrow();
    await good;
    expect(confirmedAnswers(await getAnswers(db, carId))).toEqual({ vin_match: 'ok' });
  });

  it('lists every photo of a car, so its files can be deleted with it', async () => {
    await addPhoto(db, carId, 'tire_tread', 'file:///a.jpg');
    await addPhoto(db, carId, 'rust_body', 'file:///b.jpg');
    expect((await photosOfCar(db, carId)).sort()).toEqual(['file:///a.jpg', 'file:///b.jpg']);
  });

  it('rejects invalid answers', async () => {
    await expect(setAnswer(db, carId, 'vin_match', 'maybe' as never)).rejects.toThrow();
  });
});
