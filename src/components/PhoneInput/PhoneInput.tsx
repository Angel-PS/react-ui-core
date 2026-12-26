import { forwardRef, useId, useState, type ChangeEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { format } from "@react-input/mask";
import { Input } from "../Input";
import { cn } from "../../lib/utils";
import type { Option } from "../../types";
import { splitPhone } from "./splitPhone";
import type {
  PhoneInputLabels,
  PhoneInputProps,
  PhoneParts,
} from "./PhoneInput.types";

export const DEFAULT_PHONE_INPUT_LABELS: PhoneInputLabels = {
  countryCode: "Country code",
};

const DEFAULT_COUNTRY_CODES: Option[] = [{ value: "+1", label: "+1" }];
const DEFAULT_MASK = "__________";
const REPLACEMENT = { _: /\d/ };

/**
 * Country code + national number, exchanged with the consumer as one string.
 *
 * Controlled. `ref` points at the visible number input, so a form library can
 * focus it on a validation error.
 */
export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      id,
      name,
      label,
      value,
      onChange,
      onBlur,
      countryCodes = DEFAULT_COUNTRY_CODES,
      defaultCountryCode,
      parse,
      mask = DEFAULT_MASK,
      placeholder,
      error,
      hint,
      loading = false,
      required = false,
      disabled = false,
      readOnly = false,
      className = "",
      autoComplete = "tel-national",
      labels: labelsProp,
    },
    ref,
  ) => {
    const l = { ...DEFAULT_PHONE_INPUT_LABELS, ...labelsProp };
    const autoId = useId();
    const controlId = id ?? name ?? autoId;

    const codes = countryCodes.map((option) => String(option.value));
    const fallbackCode = defaultCountryCode ?? codes[0] ?? "+1";

    const toParts = (raw: string): PhoneParts =>
      raw
        ? (parse?.(raw) ?? splitPhone(raw, codes, fallbackCode))
        : { countryCode: fallbackCode, number: "" };

    const external = value ?? "";
    const [parts, setParts] = useState<PhoneParts>(() => toParts(external));
    // The value we last know about: what the consumer passed or what we sent.
    // Re-parsing our own emission would fight the user mid-typing, and would
    // lose the chosen country code while there are no digits yet.
    const [knownValue, setKnownValue] = useState(external);

    if (external !== knownValue) {
      setKnownValue(external);
      setParts((previous) =>
        external
          ? toParts(external)
          : { countryCode: previous.countryCode, number: "" },
      );
    }

    const emit = (next: PhoneParts) => {
      const digits = next.number.replace(/\D/g, "");
      const full = digits ? `${next.countryCode}${digits}` : "";
      setParts({ countryCode: next.countryCode, number: digits });
      setKnownValue(full);
      onChange?.(full);
    };

    // A stored number may use a code the app does not list: show it anyway.
    const options = codes.includes(parts.countryCode)
      ? countryCodes
      : [
          { value: parts.countryCode, label: parts.countryCode },
          ...countryCodes,
        ];

    return (
      <div className={cn("relative block w-full", className)}>
        {label && (
          <label htmlFor={controlId} className="label flex items-center gap-1">
            {label}
            {required && <span className="text-alerts-error">*</span>}
          </label>
        )}

        {loading ? (
          <div className="skeleton h-10.75"></div>
        ) : (
          <div className="flex w-full items-start gap-2">
            <div className="relative w-28 shrink-0">
              <select
                aria-label={label ? `${label}: ${l.countryCode}` : l.countryCode}
                className="input w-full appearance-none pr-8"
                value={parts.countryCode}
                onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                  emit({ ...parts, countryCode: event.target.value })
                }
                onBlur={onBlur}
                disabled={disabled || readOnly}
                autoComplete="tel-country-code"
              >
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <FontAwesomeIcon
                icon={faChevronDown}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-gray-500 dark:text-slate-400"
              />
            </div>
            <div className="min-w-0 flex-1">
              <Input
                ref={ref}
                id={controlId}
                name={name}
                type="tel"
                inputMode="tel"
                mask={mask}
                // The mask expects its own output back: given bare digits it reads
                // the next key as replacing everything.
                value={
                  parts.number
                    ? format(parts.number, { mask, replacement: REPLACEMENT })
                    : ""
                }
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  emit({ ...parts, number: event.target.value })
                }
                onBlur={onBlur}
                error={error}
                hint={hint}
                required={required}
                disabled={disabled}
                readOnly={readOnly}
                placeholder={placeholder}
                autoComplete={autoComplete}
              />
            </div>
          </div>
        )}
      </div>
    );
  },
);

PhoneInput.displayName = "PhoneInput";

export default PhoneInput;
