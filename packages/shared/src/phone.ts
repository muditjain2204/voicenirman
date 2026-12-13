export interface PhoneNormalizationSuccess {
  ok: true;
  e164: string;
  national: string;
}

export interface PhoneNormalizationError {
  ok: false;
  error: string;
}

export type PhoneNormalizationResult = PhoneNormalizationSuccess | PhoneNormalizationError;

/**
 * Normalizes Indian and international phone inputs into E.164 format.
 * Defaults bare 10-digit Indian mobile numbers (6-9xxxxxxxxx) or 0-prefixed
 * 11-digit Indian numbers to +91.
 */
export function normalizePhoneToE164(rawInput: string): PhoneNormalizationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: "Phone number is required." };
  }

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (!digits) {
    return { ok: false, error: "Phone number must contain digits." };
  }

  if (hasPlus) {
    if (digits.startsWith("91")) {
      const local = digits.slice(2);
      if (!/^[6-9]\d{9}$/.test(local)) {
        return {
          ok: false,
          error: "Indian +91 numbers must have 10 digits starting with 6, 7, 8, or 9.",
        };
      }
      return { ok: true, e164: `+91${local}`, national: local };
    }

    if (!/^[1-9]\d{7,14}$/.test(digits)) {
      return { ok: false, error: "International E.164 number must be 8 to 15 digits." };
    }
    return { ok: true, e164: `+${digits}`, national: digits };
  }

  // Indian 10-digit mobile number without country code
  if (/^[6-9]\d{9}$/.test(digits)) {
    return { ok: true, e164: `+91${digits}`, national: digits };
  }

  // Indian 0-prefixed mobile number (e.g., 09876543210)
  if (/^0[6-9]\d{9}$/.test(digits)) {
    const local = digits.slice(1);
    return { ok: true, e164: `+91${local}`, national: local };
  }

  // Indian 91-prefixed 12-digit number without leading +
  if (/^91[6-9]\d{9}$/.test(digits)) {
    const local = digits.slice(2);
    return { ok: true, e164: `+91${local}`, national: local };
  }

  return {
    ok: false,
    error: "Enter a valid 10-digit Indian mobile number or full +countrycode E.164 number.",
  };
}

export function maskPhoneNumber(phoneE164: string): string {
  if (phoneE164.length <= 6) return phoneE164;
  return `${phoneE164.slice(0, 4)}****${phoneE164.slice(-4)}`;
}
