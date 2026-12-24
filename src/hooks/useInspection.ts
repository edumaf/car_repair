// Everything the inspection screen needs for one car: the car, its checklist, answers and photo checks.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { photoCheckClient } from '@/core/api/clients';
import { aiIsSample } from '@/core/api/mode';
import { flattenChecklist } from '@/core/checklist/buildChecklist';
import { quickEntries } from '@/core/checklist/quickCheck';
import { sanitizePhotoResult } from '@/core/photoCheck/findings';
import type { PhotoCheckType, Answer } from '@/core/types';
import type { ComplaintSummary } from '@/core/vehicle/types';
import { checklistForCar, knowledgeOfCar } from '@/core/verdict/carVerdict';
import {
  addPhoto,
  addPhotoCheck,
  clearAnswer,
  getAnswers,
  listPhotoChecks,
  removePhoto,
  setAnswer,
  setDecision,
  setNote,
} from '@/db/answersRepository';
import { getDb } from '@/db/db';
import { deletePhotoFile } from '@/media/photos';

import { OWN_ERROR } from './notSaved';
import { carKeys, useCar } from './useCars';
import { track } from '@/analytics/analytics';

export const inspectionKeys = {
  answers: (carId: string) => ['answers', carId] as const,
  photoChecks: (carId: string) => ['photoChecks', carId] as const,
};

export function useInspection(carId: string) {
  const qc = useQueryClient();
  const car = useCar(carId);
  const answers = useQuery({ queryKey: inspectionKeys.answers(carId), queryFn: () => getAnswers(getDb(), carId) });
  const photoChecks = useQuery({ queryKey: inspectionKeys.photoChecks(carId), queryFn: () => listPhotoChecks(getDb(), carId) });

  // Known problem areas: NHTSA's top complaint groups plus the ones our model database lists for this engine/year.
  // The owner complaints may arrive while someone is already checking: the order of the checks stays as it was when they
  // started, or the question in front of them would turn into another one.
  const [complaints, setComplaints] = useState<ComplaintSummary | null | undefined>();
  if (car.data && complaints === undefined) setComplaints(car.data.report?.complaints ?? null);
  const known = useMemo(() => {
    const c = car.data;
    return c && complaints !== undefined ? knowledgeOfCar({ ...c, report: c.report && { ...c.report, complaints } }) : null;
  }, [car.data, complaints]);
  const model = known?.model;
  const topGroups = useMemo(() => known?.topGroups ?? [], [known]);
  const modelProblems = useMemo(() => known?.problems ?? [], [known]);
  const sections = useMemo(() => (car.data && known ? checklistForCar(car.data, known) : []), [car.data, known]);
  const entries = useMemo(() => flattenChecklist(sections), [sections]);
  /** The 10 checks of the quick check. */
  const quick = useMemo(() => (car.data ? quickEntries(sections, car.data, topGroups) : []), [car.data, sections, topGroups]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: inspectionKeys.answers(carId) });
    qc.invalidateQueries({ queryKey: inspectionKeys.photoChecks(carId) });
    qc.invalidateQueries({ queryKey: carKeys.all });
  };

  const answer = useMutation({
    mutationFn: ({ itemId, value, fromAi }: { itemId: string; value: Answer | null; fromAi?: boolean }) =>
      value === null ? clearAnswer(getDb(), carId, itemId) : setAnswer(getDb(), carId, itemId, value, { fromAi }),
    onSuccess: (_r, { itemId, value }) => {
      if (value !== null) track('item_answered', { item_id: itemId, answer: value });
      invalidate();
    },
  });

  const note = useMutation({
    mutationFn: ({ itemId, text }: { itemId: string; text: string }) => setNote(getDb(), carId, itemId, text),
    onSuccess: invalidate,
  });

  /** Saves the photo, then (for photo-check items) asks the AI and stores its findings as suggestions. */
  const photo = useMutation({
    meta: OWN_ERROR,
    mutationFn: async ({
      itemId,
      uri,
      photoType,
      alreadySaved,
    }: {
      itemId: string;
      uri: string;
      photoType: PhotoCheckType | null;
      /** Checking a saved photo again after the AI check failed. */
      alreadySaved?: boolean;
    }) => {
      if (!alreadySaved) await addPhoto(getDb(), carId, itemId, uri);
      invalidate();
      if (!photoType || !car.data) return;
      const c = car.data;
      const started = Date.now();
      const raw = await photoCheckClient.check({
        imageUri: uri,
        photoType,
        car: { year: c.year, make: c.make, model: c.model, powertrain: c.powertrain },
      });
      const result = sanitizePhotoResult(raw, photoType);
      await addPhotoCheck(getDb(), carId, itemId, uri, result, aiIsSample());
      track('photo_check_completed', {
        photo_type: photoType,
        findings_count: result.findings.length + result.lights.length,
        latency_ms: Date.now() - started,
        sample: aiIsSample(),
      });
    },
    onSettled: invalidate,
  });

  const removePhotoM = useMutation({
    mutationFn: async ({ itemId, uri }: { itemId: string; uri: string }) => {
      await removePhoto(getDb(), carId, itemId, uri);
      deletePhotoFile(uri);
    },
    onSuccess: invalidate,
  });

  /** Confirm or dismiss an AI suggestion. Confirming marks the target item as a problem (CLAUDE.md §2.3). */
  const decide = useMutation({
    mutationFn: async ({
      photoCheckId,
      key,
      decision,
      targetItemId,
    }: {
      photoCheckId: string;
      key: string;
      decision: 'confirmed' | 'dismissed';
      targetItemId: string;
    }) => {
      // The answer first: if the app closes in between, "Confirmed" must not stand there without the problem.
      if (decision === 'confirmed') await setAnswer(getDb(), carId, targetItemId, 'problem', { fromAi: true });
      await setDecision(getDb(), photoCheckId, key, decision);
    },
    onSuccess: (_r, { key, decision }) => {
      track(decision === 'confirmed' ? 'photo_finding_confirmed' : 'photo_finding_dismissed', { code: key });
      invalidate();
    },
  });

  return {
    car,
    model,
    modelProblems,
    topGroups,
    answers,
    photoChecks,
    sections,
    entries,
    quick,
    answer,
    note,
    photo,
    removePhoto: removePhotoM,
    decide,
  };
}
