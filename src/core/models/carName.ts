/** "Renault Clio", but "MG4" and "DS 3", not "MG MG4": some cars carry the make in their own name. */
export function makeModel(make: string | null | undefined, model: string | null | undefined): string {
  if (make && model?.toLowerCase().startsWith(make.toLowerCase())) return model;
  return [make, model].filter(Boolean).join(' ');
}
