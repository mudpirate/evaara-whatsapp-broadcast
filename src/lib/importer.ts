import { findDistrict, findState } from '../data/regions';

export interface ColumnMapping {
  shopName: string;
  phone: string;
  state: string;
  district: string;
}

export type RowStatus = 'ready' | 'duplicate' | 'existing' | 'opted_out' | 'invalid';

export interface ParsedRow {
  rowNumber: number;
  shopName: string;
  phone: string | null;
  state: string;
  district: string;
  status: RowStatus;
  reason?: string;
}

export interface ImportSummary {
  total: number;
  ready: number;
  duplicate: number;
  existing: number;
  optedOut: number;
  invalid: number;
}

export interface AnalyseOptions {
  existingPhones: Set<string>;
  optOutPhones: Set<string>;
  fallbackState: string;
  fallbackDistrict: string;
}

/**
 * Normalises Indian mobile numbers to the blueprint format: 91XXXXXXXXXX.
 * Mirrors the Stage 1 rule from the blueprint, adapted for Excel numeric cells.
 */
export function normalisePhone(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;

  let text: string;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return null;
    text = Math.round(raw).toFixed(0);
  } else {
    text = String(raw).trim();
  }

  const digits = text.replace(/\D/g, '');
  if (!digits) return null;

  let local = digits;
  if (local.length === 12 && local.startsWith('91')) local = local.slice(2);
  if (local.length === 11 && local.startsWith('0')) local = local.slice(1);
  if (local.length === 13 && local.startsWith('091')) local = local.slice(3);

  return /^[6-9]\d{9}$/.test(local) ? `91${local}` : null;
}

export function displayPhone(phone: string | null): string {
  if (!phone) return '—';
  const local = phone.slice(-10);
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

const MAX_ROWS = 5000;

export function analyseRows(
  rows: Record<string, unknown>[],
  mapping: ColumnMapping,
  options: AnalyseOptions,
): { parsed: ParsedRow[]; summary: ImportSummary } {
  const seen = new Set<string>();
  const parsed: ParsedRow[] = [];

  rows.slice(0, MAX_ROWS).forEach((row, index) => {
    const rowNumber = index + 2;
    const rawName = mapping.shopName ? row[mapping.shopName] : '';
    const rawPhone = mapping.phone ? row[mapping.phone] : '';
    const rawState = mapping.state ? row[mapping.state] : options.fallbackState;
    const rawDistrict = mapping.district ? row[mapping.district] : options.fallbackDistrict;

    const base: ParsedRow = {
      rowNumber,
      shopName: String(rawName ?? '').trim() || 'Unnamed shop',
      phone: null,
      state: String(rawState ?? '').trim(),
      district: String(rawDistrict ?? '').trim(),
      status: 'invalid',
    };

    const stateInfo = findState(base.state);
    if (!stateInfo) {
      parsed.push({
        ...base,
        reason: base.state ? `State not recognised: “${base.state}”` : 'State is missing',
      });
      return;
    }

    const district = findDistrict(stateInfo, base.district);
    if (!district) {
      parsed.push({
        ...base,
        reason: base.district
          ? `“${base.district}” is not a district of ${stateInfo.name}`
          : 'District is missing',
      });
      return;
    }

    const phone = normalisePhone(rawPhone);
    if (!phone) {
      parsed.push({
        ...base,
        state: stateInfo.name,
        district,
        reason: rawPhone ? 'Invalid mobile number' : 'Mobile number is missing',
      });
      return;
    }

    if (seen.has(phone)) {
      parsed.push({
        ...base,
        phone,
        state: stateInfo.name,
        district,
        status: 'duplicate',
        reason: 'Duplicate number inside this file',
      });
      return;
    }
    seen.add(phone);

    if (options.existingPhones.has(phone)) {
      parsed.push({
        ...base,
        phone,
        state: stateInfo.name,
        district,
        status: 'existing',
        reason: 'Already in the database',
      });
      return;
    }

    if (options.optOutPhones.has(phone)) {
      parsed.push({
        ...base,
        phone,
        state: stateInfo.name,
        district,
        status: 'opted_out',
        reason: 'Previously opted out — will stay suppressed',
      });
      return;
    }

    parsed.push({
      ...base,
      phone,
      state: stateInfo.name,
      district,
      status: 'ready',
    });
  });

  const summary: ImportSummary = {
    total: parsed.length,
    ready: parsed.filter((r) => r.status === 'ready').length,
    duplicate: parsed.filter((r) => r.status === 'duplicate').length,
    existing: parsed.filter((r) => r.status === 'existing').length,
    optedOut: parsed.filter((r) => r.status === 'opted_out').length,
    invalid: parsed.filter((r) => r.status === 'invalid').length,
  };

  return { parsed, summary };
}

const PATTERNS: Record<keyof ColumnMapping, RegExp> = {
  shopName: /shop|store|firm|business|company|retailer|dealer|name/i,
  phone: /phone|mobile|number|whatsapp|contact|cell/i,
  state: /^state$|state|region|province/i,
  district: /district|city|taluka|tehsil|area|location/i,
};

export function detectMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = { shopName: '', phone: '', state: '', district: '' };

  (Object.keys(PATTERNS) as (keyof ColumnMapping)[]).forEach((field) => {
    const match = headers.find((header) => PATTERNS[field].test(header.trim()));
    if (match) mapping[field] = match;
  });

  const unmatched = headers.filter(
    (header) => !Object.values(mapping).includes(header),
  );
  if (!mapping.phone && unmatched.length) mapping.phone = unmatched[0];
  return mapping;
}

export const SAMPLE_ROWS = [
  { 'Shop Name': 'Shree Mobile World', Phone: '9822012345', State: 'Maharashtra', District: 'Solapur' },
  { 'Shop Name': 'Galaxy Telecom', Phone: '+91 98450 67812', State: 'Maharashtra', District: 'Pune' },
  { 'Shop Name': 'Patil Accessories', Phone: '092922 334455', State: 'Maharashtra', District: 'Nashik' },
  { 'Shop Name': 'Mangalore Mobile Mart', Phone: '9886123450', State: 'Karnataka', District: 'Dakshina Kannada' },
  { 'Shop Name': 'Naik Cell Point', Phone: '9823456789', State: 'Goa', District: 'North Goa' },
  { 'Shop Name': 'City Mobile Hub', Phone: '9845112233', State: 'Karnataka', District: 'Bengaluru Urban' },
  { 'Shop Name': 'Royal Mobile Point', Phone: '9860778899', State: 'Maharashtra', District: 'Aurangabad' },
  { 'Shop Name': 'Sai Mobile Corner', Phone: '9922334455', State: 'Maharashtra', District: 'Mumbai Suburban' },
];
