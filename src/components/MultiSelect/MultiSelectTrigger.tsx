import { type FC } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faX } from "@fortawesome/free-solid-svg-icons";
import type { MultiSelectTriggerProps } from "./MultiSelect.types";

export const MultiSelectTrigger: FC<MultiSelectTriggerProps> = ({
  triggerRef,
  labelId,
  errorId,
  invalid,
  required,
  listboxId,
  removeItemLabel,
  selectClass,
  isOpen,
  disabled,
  displayText,
  selectedOptions,
  onToggleOpen,
  onRemoveTag,
}) => (
  <div
    ref={triggerRef}
    className={selectClass}
    onClick={onToggleOpen}
    // A select-only combobox, not a button: `aria-required` and `aria-invalid`
    // are not valid on a button, so screen readers ignored them.
    role="combobox"
    tabIndex={disabled ? -1 : 0}
    aria-haspopup="listbox"
    aria-expanded={isOpen}
    aria-controls={isOpen ? listboxId : undefined}
    aria-required={required || undefined}
    aria-disabled={disabled || undefined}
    aria-labelledby={labelId}
    aria-invalid={invalid || undefined}
    aria-describedby={errorId}
    onKeyDown={(e) => {
      // A key pressed on a chip's remove button is that button's business.
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onToggleOpen();
      } else if (e.key === "ArrowDown" && !isOpen) {
        e.preventDefault();
        onToggleOpen();
      }
    }}
  >
    <div className="flex min-h-6 flex-1 flex-wrap items-center gap-2 px-3 py-1">
      {displayText ? (
        <span className="text-gray-500 dark:text-slate-400">{displayText}</span>
      ) : (
        selectedOptions.map((option) => (
          <span
            key={option.value}
            className="inline-flex items-center gap-1 rounded-full border-primary-blue-lighter bg-primary-blue-lightest text-primary-blue-dark border px-2.5 py-0.5 text-sm font-medium"
          >
            {option.label}
            <button
              type="button"
              aria-label={removeItemLabel(String(option.label))}
              onClick={(e) => onRemoveTag(option.value, e)}
              className="-mr-1.5 inline-flex items-center justify-center h-6 w-6 rounded-full border-0 bg-transparent text-primary-blue-dark hover:bg-primary-blue-lighter cursor-pointer p-0 leading-none disabled:cursor-not-allowed"
              disabled={disabled}
            >
              <FontAwesomeIcon icon={faX} aria-hidden="true" className="text-xs" />
            </button>
          </span>
        ))
      )}
    </div>

    <FontAwesomeIcon
      icon={faChevronDown}
      aria-hidden="true"
      className={`shrink-0 mr-2 h-4 w-4 text-[0.7rem] text-gray-800 dark:text-slate-300 transition-transform duration-200${isOpen ? " rotate-180" : ""}`}
    />
  </div>
);
