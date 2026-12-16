import React, { forwardRef, useId } from "react";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
  loading?: boolean;
  required?: boolean;
  /** Helper text under the field, wired through `aria-describedby`. */
  hint?: React.ReactNode;
}

/** Multi-line text field with the same label, error, hint and loading states as `Input`. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      loading,
      required = false,
      hint,
      rows = 3,
      className = "",
      ...props
    },
    ref,
  ) => {
    const autoId = useId();
    const controlId = props.id ?? props.name ?? autoId;
    const errorId = `${controlId}-error`;
    const hintId = `${controlId}-hint`;
    const describedBy =
      [
        props["aria-describedby"],
        error ? errorId : undefined,
        hint ? hintId : undefined,
      ]
        .filter(Boolean)
        .join(" ") || undefined;
    const ariaInvalid = props["aria-invalid"] ?? (error ? true : undefined);

    return (
      <div className="relative block w-full">
        {label && (
          <label htmlFor={controlId} className="label flex items-center gap-1">
            {label}
            {required && <span className="text-alerts-error">*</span>}
          </label>
        )}
        {!loading ? (
          <textarea
            ref={ref}
            rows={rows}
            className={`w-full ${className} ${error ? "error-input" : ""}`}
            {...props}
            id={controlId}
            aria-required={required}
            aria-invalid={ariaInvalid}
            aria-describedby={describedBy}
          />
        ) : (
          <div className="skeleton h-20"></div>
        )}
        {error && (
          // In normal flow — see the note in Input.tsx.
          <span
            id={errorId}
            role="alert"
            className="mt-1 block text-xs font-medium text-red-700 dark:text-alerts-error"
          >
            {error}
          </span>
        )}
        {hint && (
          <p id={hintId} className="text-muted-foreground mt-1 mb-0 text-xs">
            {hint}
          </p>
        )}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";

export default Textarea;
