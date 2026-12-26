import type { FocusEvent, ReactNode } from "react";
import type { Option } from "../../types";

/** Every user-facing string PhoneInput renders. English by default. */
export interface PhoneInputLabels {
  /** Accessible name of the country-code select. */
  countryCode: string;
}

export interface PhoneParts {
  countryCode: string;
  number: string;
}

export interface PhoneInputProps {
  id?: string;
  name?: string;
  label?: string;
  /** Full number with its country code and digits only, e.g. `"+18095551234"`. */
  value?: string | null;
  /** Receives the full number, or `""` when there are no digits. */
  onChange?: (value: string) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  /** Selectable country codes; `value` is the dialling code (`"+1"`). */
  countryCodes?: Option[];
  /** Country code used when the value carries none. Default: the first one. */
  defaultCountryCode?: string;
  /**
   * Splits a stored value into its parts. Override it to parse with a phone
   * library; the default matches the longest known country code.
   */
  parse?: (value: string) => PhoneParts | null;
  /** Input mask, `_` is a digit. Default: ten digits. */
  mask?: string;
  placeholder?: string;
  error?: string | null;
  hint?: ReactNode;
  loading?: boolean;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  /** Default: `"tel-national"`. */
  autoComplete?: string;
  labels?: Partial<PhoneInputLabels>;
}
