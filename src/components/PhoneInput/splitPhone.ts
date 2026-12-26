import type { PhoneParts } from "./PhoneInput.types";

const digitsOf = (value: string): string => value.replace(/\D/g, "");

/**
 * Splits a stored phone into country code and national digits using the longest
 * of `codes` it starts with. A value without a leading `+` (legacy data) is
 * taken as a national number of `defaultCode`.
 */
export const splitPhone = (
  value: string,
  codes: string[],
  defaultCode: string,
): PhoneParts => {
  const digits = digitsOf(value);
  if (!value.trim().startsWith("+")) {
    return { countryCode: defaultCode, number: digits };
  }

  const match = [...codes]
    .sort((a, b) => b.length - a.length)
    .find((code) => digits.startsWith(digitsOf(code)));
  if (!match) return { countryCode: defaultCode, number: digits };

  return { countryCode: match, number: digits.slice(digitsOf(match).length) };
};
