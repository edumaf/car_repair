// /listing-check contract (CLAUDE.md §7.3). Two modes:
//   listing: 1–3 listing screenshots → { extracted_text, fields }   (Premium; the app then runs its own flag matching)
//   vin_ocr: 1 photo of a VIN plate/sticker → { vin }               (free, daily cap)
// The model only transcribes. It must not judge the seller, the car or the price.
import { z } from 'zod';

import { parseNumber } from './core/parseNumber.ts';

export const listingRequestSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('listing'), images: z.array(z.string().min(100)).min(1).max(3), local_day: z.string().max(10).optional() }),
  z.object({ mode: z.literal('vin_ocr'), images: z.array(z.string().min(100)).length(1), local_day: z.string().max(10).optional() }),
]);
export type ListingRequest = z.infer<typeof listingRequestSchema>;

export const LISTING_SYSTEM_PROMPT = `You read screenshots of used-car listings for a car-buying app. You TRANSCRIBE; you do not judge.
Rules:
- extracted_text: the listing's title, description and visible details, in reading order, as written (keep the original language). Max 4000 characters. Leave out names, phone numbers, emails and street addresses: write [contact removed] instead.
- fields: copy values only if they are written in the listing. price = the asking price as a plain number (no currency symbol); mileage = the odometer value as a plain number; year/make/model as written. title_status_words = words about the title or registration status that appear (e.g. "salvage", "rebuilt", "clean title"). seller_location_text = city/region only, never a street address. Use null when a value isn't shown.
- A dot, comma or space before exactly three digits separates thousands: "7.900 €" is 7900, "180.000 km" is 180000. "112k miles" is 112000.
- Never estimate a price, never say whether the price is fair, never comment on the seller, never say whether the car is good or safe.
- Output ONLY JSON matching the schema.`;

export const VIN_SYSTEM_PROMPT = `You read a Vehicle Identification Number (VIN) from ONE photo of a VIN plate, door-jamb sticker, windshield tag or registration document.
Rules:
- A VIN has 17 characters: digits and capital letters, never I, O or Q.
- Transcribe exactly what you see. If you are unsure of a character, write "?" in its place. If no VIN is readable, return null.
- Output ONLY JSON matching the schema.`;

const nullable = (type: string) => ({ type: [type, 'null'] });
export const LISTING_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['extracted_text', 'fields'],
  properties: {
    extracted_text: { type: 'string' },
    fields: {
      type: 'object',
      additionalProperties: false,
      required: ['price', 'mileage', 'year', 'make', 'model', 'title_status_words', 'seller_location_text'],
      properties: {
        price: nullable('number'),
        mileage: nullable('number'),
        year: nullable('integer'),
        make: nullable('string'),
        model: nullable('string'),
        title_status_words: { type: 'array', items: { type: 'string' } },
        seller_location_text: nullable('string'),
      },
    },
  },
} as const;

export const VIN_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['vin'],
  properties: { vin: nullable('string') },
} as const;

const num = z.union([z.number(), z.string()]).nullable().optional();
const listingOutputSchema = z.object({
  extracted_text: z.string(),
  fields: z.object({
    price: num,
    mileage: num,
    year: num,
    make: z.string().nullable().optional(),
    model: z.string().nullable().optional(),
    title_status_words: z.array(z.string()).optional(),
    seller_location_text: z.string().nullable().optional(),
  }),
});
const vinOutputSchema = z.object({ vin: z.string().nullable() });

type Parsed<T> = { ok: true; value: T } | { ok: false; errors: string };

function parseWith<T>(schema: z.ZodType<T>, text: string): Parsed<T> {
  let raw: unknown;
  try {
    raw = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    return { ok: false, errors: 'Output was not valid JSON.' };
  }
  const r = schema.safeParse(raw);
  return r.success
    ? { ok: true, value: r.data }
    : { ok: false, errors: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n') };
}

export const parseListingText = (text: string) => parseWith(listingOutputSchema, text);
export const parseVinText = (text: string) => parseWith(vinOutputSchema, text);

export type ListingResponse = {
  extracted_text: string;
  fields: {
    price: number | null;
    mileage: number | null;
    year: number | null;
    make: string | null;
    model: string | null;
    title_status_words: string[];
    seller_location_text: string | null;
  };
};

/** "12,500" / "12.500 €" / "$12 500" / 12500 → 12500; junk → null. */
export function toNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null;
  return typeof v === 'string' ? parseNumber(v) : null;
}

/** A price or mileage: 7.9 is "7.900 €" read as a decimal (no car costs 7.9 or has 112.5 km). */
function toAmount(v: unknown): number | null {
  const n = toNumber(v);
  return n !== null && !Number.isInteger(n) ? Math.round(n < 1000 ? n * 1000 : n) : n;
}

// Belt and braces for §2.7: strip phone numbers and emails even if the model forgot to.
// Only shapes phone numbers have, so "2012, 180 000 km" or a date next to a price stays in the text.
const PHONE_RES = [
  /\+\d(?:[ .()/-]{0,2}\d){7,13}/g, // +40 722 123 456
  /(?<![\d.,/-])\(?0\d{2,4}\)?(?:[ ./-]{0,2}\d{2,}){1,4}/g, // 0722 123 456 · 0171/1234567 · (021) 123 4567
  /(?<![\d.,/-])0[1-9]([ .-])\d{2}(?:\1\d{2}){3}(?!\d)/g, // 06 12 34 56 78
  /\(\d{3}\)[ .-]?\d{3}[ .-]?\d{4}(?!\d)/g, // (555) 123-4567
  /(?<!\d)\d{3}([.-])\d{3}\1\d{4}(?!\d)/g, // 555-123-4567
  /(?<!\d)[2-9]\d{2} [2-9]\d{2}[ -]\d{4}(?!\d)/g, // 555 234 5678 (not "180 000 2012": mileage, then a year)
  /(?<![\dA-Z])\d{9,14}(?![\dA-Z])/g, // 722123456
];
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
export function scrubContacts(text: string): string {
  return PHONE_RES.reduce(
    (t, re) => t.replace(re, (m) => (m.replace(/\D/g, '').length >= 9 ? '[contact removed]' : m)),
    text.replace(EMAIL_RE, '[contact removed]'),
  );
}

const clip = (s: string | null | undefined, max: number) => (s ? s.trim().slice(0, max) || null : null);

export function postProcessListing(out: z.infer<typeof listingOutputSchema>): ListingResponse {
  const year = toNumber(out.fields.year);
  const thisYear = new Date().getUTCFullYear();
  return {
    extracted_text: scrubContacts(out.extracted_text).slice(0, 4000),
    fields: {
      price: toAmount(out.fields.price),
      mileage: toAmount(out.fields.mileage),
      year: year !== null && Number.isInteger(year) && year >= 1950 && year <= thisYear + 1 ? year : null,
      make: clip(out.fields.make, 40),
      model: clip(out.fields.model, 60),
      title_status_words: (out.fields.title_status_words ?? [])
        .map((w) => w.trim().toLowerCase().slice(0, 40))
        .filter(Boolean)
        .slice(0, 10),
      seller_location_text: clip(out.fields.seller_location_text ? scrubContacts(out.fields.seller_location_text) : null, 80),
    },
  };
}

/** Uppercases, drops spaces/dashes; keeps "?" for unreadable characters. Null unless it looks like a VIN. */
export function cleanVin(v: string | null): string | null {
  if (!v) return null;
  const s = v.toUpperCase().replace(/[^A-Z0-9?]/g, '');
  return s.length === 17 ? s : null;
}
