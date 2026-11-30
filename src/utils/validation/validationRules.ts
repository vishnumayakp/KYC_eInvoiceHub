/**
 * Pure frontend validation rules mirroring KYC_eInvoiceHub.Business.Validation.ValidationRules.
 * Verified against the shared test-vector file (src/test/vectors/validation-vectors.json).
 */

export const ALLOW_IBAN_NOT_AVAILABLE = true;
export const ALLOW_EXPIRED_LICENCE = false;

export const ISO_3166_ALPHA2 = new Set<string>([
  'AF','AX','AL','DZ','AS','AD','AO','AI','AQ','AG','AR','AM','AW','AU','AT','AZ',
  'BS','BH','BD','BB','BY','BE','BZ','BJ','BM','BT','BO','BQ','BA','BW','BV','BR',
  'IO','BN','BG','BF','BI','CV','KH','CM','CA','KY','CF','TD','CL','CN','CX','CC',
  'CO','KM','CG','CD','CK','CR','CI','HR','CU','CW','CY','CZ','DK','DJ','DM','DO',
  'EC','EG','SV','GQ','ER','EE','SZ','ET','FK','FO','FJ','FI','FR','GF','PF','TF',
  'GA','GM','GE','DE','GH','GI','GR','GL','GD','GP','GU','GT','GG','GN','GW','GY',
  'HT','HM','VA','HN','HK','HU','IS','IN','ID','IR','IQ','IE','IM','IL','IT','JM',
  'JP','JE','JO','KZ','KE','KI','KP','KR','KW','KG','LA','LV','LB','LS','LR','LY',
  'LI','LT','LU','MO','MG','MW','MY','MV','ML','MT','MH','MQ','MR','MU','YT','MX',
  'FM','MD','MC','MN','ME','MS','MA','MZ','MM','NA','NR','NP','NL','NC','NZ','NI',
  'NE','NG','NU','NF','MK','MP','NO','OM','PK','PW','PS','PA','PG','PY','PE','PH',
  'PN','PL','PT','PR','QA','RE','RO','RU','RW','BL','SH','KN','LC','MF','PM','VC',
  'WS','SM','ST','SA','SN','RS','SC','SL','SG','SX','SK','SI','SB','SO','ZA','GS',
  'SS','ES','LK','SD','SR','SJ','SE','CH','SY','TW','TJ','TZ','TH','TL','TG','TK',
  'TO','TT','TN','TR','TM','TC','TV','UG','UA','AE','GB','US','UM','UY','UZ','VU',
  'VE','VN','VG','VI','WF','EH','YE','ZM','ZW',
]);

export const ISO_4217 = new Set<string>([
  'AED','AFN','ALL','AMD','ANG','AOA','ARS','AUD','AWG','AZN',
  'BAM','BBD','BDT','BGN','BHD','BMD','BND','BOB','BRL','BSD',
  'BTN','BWP','BYN','BZD','CAD','CDF','CHF','CLP','CNY','COP',
  'CRC','CUP','CVE','CZK','DJF','DKK','DOP','DZD','EGP','ERN',
  'ETB','EUR','FJD','GBP','GEL','GHS','GMD','GNF','GTQ','GYD',
  'HKD','HNL','HRK','HTG','HUF','IDR','ILS','INR','IQD','IRR',
  'ISK','JMD','JOD','JPY','KES','KGS','KHR','KMF','KPW','KRW',
  'KWD','KYD','KZT','LAK','LBP','LKR','LRD','LSL','LYD','MAD',
  'MDL','MGA','MKD','MMK','MNT','MOP','MRU','MUR','MVR','MWK',
  'MXN','MYR','MZN','NAD','NGN','NIO','NOK','NPR','NZD','OMR',
  'PAB','PEN','PGK','PHP','PKR','PLN','PYG','QAR','RON','RSD',
  'RUB','RWF','SAR','SBD','SCR','SDG','SEK','SGD','SHP','SLL',
  'SOS','SRD','SSP','STN','SYP','SZL','THB','TJS','TMT','TND',
  'TOP','TRY','TTD','TWD','TZS','UAH','UGX','USD','UYU','UZS',
  'VES','VND','VUV','WST','XAF','XCD','XOF','XPF','YER','ZAR',
  'ZMW','ZWL',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const PHONE_REGEX = /^\+?[\d\s-]{7,20}$/;
const TRN_REGEX = /^\d{15}$/;
const IBAN_BODY_REGEX = /^[A-Z0-9]{15,34}$/;
const AE_IBAN_REGEX = /^AE\d{21}$/;
const SWIFT_REGEX = /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/;

export function hasControlCharacters(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

// ── Normalizers & Formatters ─────────────────────────────────────────────────

export function normalizeIban(raw?: string | null): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, '').trim().toUpperCase();
}

export function formatIbanGroups(raw?: string | null): string {
  const norm = normalizeIban(raw);
  if (!norm || norm === 'N/A') return norm;
  return norm.replace(/(.{4})/g, '$1 ').trim();
}

export function normalizeSwift(raw?: string | null): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, '').trim().toUpperCase();
}

export function normalizeEmail(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().toLowerCase();
}

export function normalizePhone(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().replace(/\s+/g, ' ');
}

// ── Pure Validation Functions (return null if valid, error message if invalid) ─

export function validateEmail(value?: string | null): string | null {
  if (!value || value.trim() === '') return 'Email address is required.';
  const v = value.trim();
  if (v.length > 200) return 'Email address cannot exceed 200 characters.';
  if (hasControlCharacters(v)) return 'Email address must not contain control characters.';
  if (!EMAIL_REGEX.test(v)) return 'Email address format is invalid.';
  return null;
}

export function validatePhone(value?: string | null): string | null {
  if (!value || value.trim() === '') return 'Phone number is required.';
  const v = value.trim();
  if (v.length < 7 || v.length > 20) return 'Phone number must be between 7 and 20 characters.';
  if (!PHONE_REGEX.test(v) || !/\d/.test(v)) {
    return 'Phone number format is invalid (digits, spaces, hyphens, optional leading +).';
  }
  return null;
}

export function validateWebsite(value?: string | null): string | null {
  if (!value || value.trim() === '') return 'Website URL is required.';
  const v = value.trim();
  if (v.length > 250) return 'Website URL cannot exceed 250 characters.';
  try {
    const url = new URL(v);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname || !url.hostname.includes('.')) {
      return 'Website must be a valid http or https URL.';
    }
    return null;
  } catch {
    return 'Website must be a valid http or https URL.';
  }
}

export function validateTrn(value?: string | null): string | null {
  if (!value || value.trim() === '') return null;
  if (/\s/.test(value)) return 'UAE TRN must be 15 digits.';
  if (!TRN_REGEX.test(value)) return 'UAE TRN must be 15 digits.';
  return null;
}

export function validateTrnRequired(value?: string | null): string | null {
  if (!value || value.trim() === '') return 'UAE TRN is required when VAT registered.';
  return validateTrn(value);
}

export function passesIsoMod97(iban: string): boolean {
  if (!iban || iban.length < 15 || iban.length > 34) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let digits = '';
  for (let i = 0; i < rearranged.length; i++) {
    const ch = rearranged[i].toUpperCase();
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      digits += String(code - 55);
    } else if (code >= 48 && code <= 57) {
      digits += ch;
    } else {
      return false;
    }
  }
  try {
    return BigInt(digits) % 97n === 1n;
  } catch {
    return false;
  }
}

export function validateIban(
  rawValue?: string | null,
  bankCountry?: string | null,
  accountNumber?: string | null
): string | null {
  if (!rawValue || rawValue.trim() === '') return 'IBAN is required.';
  const v = normalizeIban(rawValue);

  if (ALLOW_IBAN_NOT_AVAILABLE && v === 'N/A') {
    if (!accountNumber || accountNumber.trim() === '') {
      return "IBAN can only be 'N/A' when an Account Number is provided.";
    }
    return null;
  }

  if (!IBAN_BODY_REGEX.test(v)) {
    return 'IBAN must be 15 to 34 alphanumeric characters (spaces are stripped).';
  }

  const countryUpper = bankCountry?.trim().toUpperCase();
  if (countryUpper === 'AE' || countryUpper === 'UNITED ARAB EMIRATES' || countryUpper === 'UAE') {
    if (!AE_IBAN_REGEX.test(v)) {
      return "UAE IBAN must start with 'AE' followed by 21 digits (23 characters total).";
    }
  }

  if (!passesIsoMod97(v)) {
    return 'IBAN checksum is invalid (ISO 7064 MOD-97-10).';
  }

  return null;
}

export function validateSwift(value?: string | null): string | null {
  if (!value || value.trim() === '') return 'SWIFT/BIC code is required.';
  const v = normalizeSwift(value);
  if (!SWIFT_REGEX.test(v)) {
    return 'SWIFT/BIC must be 8 or 11 characters: 4 letters (bank) + 2 letters (country) + 2 alphanumeric (location) + optional 3 alphanumeric (branch).';
  }
  return null;
}

export function validateCountryCode(value?: string | null): string | null {
  if (!value || value.trim() === '') return 'Country code is required.';
  const v = value.trim().toUpperCase();
  if (!ISO_3166_ALPHA2.has(v)) {
    return `'${v}' is not a recognised ISO 3166-1 alpha-2 country code.`;
  }
  return null;
}

export function validateCurrency(value?: string | null): string | null {
  if (!value || value.trim() === '') return 'Currency is required.';
  const v = value.trim().toUpperCase();
  if (!ISO_4217.has(v)) {
    return `'${v}' is not a recognised ISO 4217 currency code.`;
  }
  return null;
}

function toUtcDateOnly(dateInput: string | Date): Date | null {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function todayUtcDateOnly(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function validateLicenceIssueDate(value?: string | Date | null): string | null {
  if (!value) return 'Licence Issue Date is required.';
  const d = toUtcDateOnly(value);
  if (!d) return 'Licence Issue Date is required.';
  if (d.getTime() > todayUtcDateOnly().getTime()) {
    return 'Licence Issue Date cannot be in the future.';
  }
  return null;
}

export function validateLicenceExpiryDate(
  issue?: string | Date | null,
  expiry?: string | Date | null
): string | null {
  if (!expiry) return 'Licence Expiry Date is required.';
  const expDate = toUtcDateOnly(expiry);
  if (!expDate) return 'Licence Expiry Date is required.';

  if (issue) {
    const issDate = toUtcDateOnly(issue);
    if (issDate && expDate.getTime() <= issDate.getTime()) {
      return 'Licence Expiry Date must be strictly after Licence Issue Date.';
    }
  }

  if (!ALLOW_EXPIRED_LICENCE && expDate.getTime() < todayUtcDateOnly().getTime()) {
    return 'Licence Expiry Date has already passed. The licence is expired.';
  }

  return null;
}

export function validateDeclarationDate(value?: string | Date | null): string | null {
  if (!value) return 'Declaration Date is required.';
  const d = toUtcDateOnly(value);
  if (!d) return 'Declaration Date is required.';
  if (d.getTime() > todayUtcDateOnly().getTime()) {
    return 'Declaration Date cannot be in the future.';
  }
  return null;
}

export function validateTransactionValue(value?: number | null): string | null {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Expected Annual Transaction Value is required.';
  }
  if (value < 0) return 'Expected Annual Transaction Value must be non-negative.';
  if (value > 999_999_999_999.99) {
    return 'Expected Annual Transaction Value cannot exceed 999,999,999,999.99.';
  }
  const rounded = Math.round(value * 100) / 100;
  if (Math.abs(rounded - value) > 1e-6) {
    return 'Expected Annual Transaction Value cannot have more than 2 decimal places.';
  }
  return null;
}

export function validateFreeText(
  value: string | null | undefined,
  fieldName: string,
  maxLength: number,
  required = true
): string | null {
  if (!value || value.trim() === '') {
    return required ? `${fieldName} is required.` : null;
  }
  const v = value.trim();
  if (v.length > maxLength) return `${fieldName} cannot exceed ${maxLength} characters.`;
  if (hasControlCharacters(v)) return `${fieldName} must not contain control characters.`;
  return null;
}
