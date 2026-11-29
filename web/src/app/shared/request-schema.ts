// Shared by the browser form and the API (api/handler.ts): one definition of what a valid request is.
// Plain TypeScript, no Angular imports.
export const SERVICES = ['notary', 'lda', 'apostille', 'translation'] as const;
/** Services sent through the short inquiry form (everything except the notary appointment). */
export const INQUIRY_SERVICES = ['lda', 'apostille', 'translation'] as const;
export const LANGS = ['en', 'uk', 'ru'] as const;
export const CONTACT_PREFS = ['call', 'text', 'email'] as const;

export type Service = (typeof SERVICES)[number];
export type InquiryService = (typeof INQUIRY_SERVICES)[number];
export type ErrorCode = 'required' | 'phone' | 'email' | 'zip' | 'name' | 'consent';

export type RequestInput = {
  service: Service;
  locale: (typeof LANGS)[number];
  key: string; // idempotency key (UUID), generated once per draft in the browser
  // notary (always mobile): one short step
  zip?: string; // 5 digits, for the travel quote
  need?: string; // what to notarize, a short phrase
  consent?: boolean; // agreed to be contacted and to the Terms and Privacy Policy
  // lda, apostille, translation
  docType?: string;
  description?: string;
  contactPref?: (typeof CONTACT_PREFS)[number];
  ack?: boolean;
  // both
  lang?: (typeof LANGS)[number];
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  /** Slug of the short link the visitor came through (`?via=`), e.g. "ig-post-24"; the API turns it into "instagram / post / 24". */
  source?: string;
};

export const LIMITS = { name: 80, phone: 30, email: 120, need: 120, docType: 120, description: 1200, notes: 1200 } as const;

/** Letters (any script), spaces, hyphens and apostrophes; at least one letter. */
const NAME = /^(?=.*\p{L})[\p{L}\p{M} '’.-]+$/u;
/** Keeps only what a name can contain (used while typing). */
export const sanitizeName = (v: string) => v.replace(/[^\p{L}\p{M} '’.-]/gu, '').slice(0, LIMITS.name);
/** A U.S. number: 10 digits, a leading country code 1 dropped; area code and exchange cannot start with 0 or 1. */
export function phoneDigits(v: string): string | null {
  let d = v.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('1')) d = d.slice(1);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? d : null;
}
/** "(916) 555-0100", progressively while typing. */
export function formatPhone(digits: string) {
  const d = digits.slice(0, 10);
  if (d.length === 0) return '';
  if (d.length < 4) return `(${d}`;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
/** Greater Sacramento ZIPs start with 956–958; others are accepted but get a note. */
export const zipInArea = (zip: string) => /^95[678]\d{2}$/.test(zip);

const pick = <T extends readonly string[]>(list: T, v: unknown, fallback?: T[number]) =>
  (typeof v === 'string' && (list as readonly string[]).includes(v) ? v : fallback) as T[number] | undefined;
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const longText = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '');

/** The notary form's fields in screen order (the first invalid one gets focus). */
export const NOTARY_FIELDS = ['name', 'need', 'zip', 'phone', 'consent'] as const;

/**
 * Normalise and validate untrusted input. `today` is YYYY-MM-DD in the business time zone.
 * Returns the cleaned value and a map of field errors (empty when valid).
 */
export function validateRequest(raw: Record<string, unknown>, today: string): { value: RequestInput; errors: Partial<Record<keyof RequestInput, ErrorCode>> } {
  const service = pick(SERVICES, raw['service'], 'notary')!;
  const value: RequestInput = {
    service,
    locale: pick(LANGS, raw['locale'], 'en')!,
    key: text(raw['key'], 64),
    lang: pick(LANGS, raw['lang'], 'en'),
    name: text(raw['name'], LIMITS.name),
    phone: text(raw['phone'], LIMITS.phone),
    email: text(raw['email'], LIMITS.email),
    notes: longText(raw['notes'], LIMITS.notes),
    source: text(raw['source'], 40),
  };
  const errors: Partial<Record<keyof RequestInput, ErrorCode>> = {};
  if (!value.name) errors.name = 'required';
  else if (!NAME.test(value.name)) errors.name = 'name';
  if (!value.phone) errors.phone = 'required';
  else if (!phoneDigits(value.phone)) errors.phone = 'phone';
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.email)) errors.email = 'email';

  if (service === 'notary') {
    value.zip = text(raw['zip'], 10);
    value.need = text(raw['need'], LIMITS.need);
    value.consent = raw['consent'] === true || raw['consent'] === 'on' || raw['consent'] === 'true';
    if (!value.need) errors.need = 'required';
    if (!value.zip) errors.zip = 'required';
    else if (!/^\d{5}$/.test(value.zip)) errors.zip = 'zip';
    if (!value.consent) errors.consent = 'consent';
  } else {
    value.docType = text(raw['docType'], LIMITS.docType);
    value.description = longText(raw['description'], LIMITS.description);
    value.contactPref = pick(CONTACT_PREFS, raw['contactPref'], 'call');
    value.ack = raw['ack'] === true || raw['ack'] === 'on' || raw['ack'] === 'true';
    if (!value.description) errors.description = 'required';
    if (service === 'lda' && !value.ack) errors.ack = 'required';
    if (value.contactPref === 'email' && !value.email) errors.email = 'required';
  }
  return { value, errors };
}

/** Today's date in California (the business time zone), as YYYY-MM-DD. */
export function todayInCalifornia(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
