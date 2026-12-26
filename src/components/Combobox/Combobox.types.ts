import type { FocusEvent, ReactNode } from "react";
import type { Option } from "../../types";

/** Every user-facing string Combobox renders or announces. English by default. */
export interface ComboboxLabels {
  /** Accessible name of the clear (x) button. */
  clear: string;
  /** Shown when nothing matches. */
  noResults: string;
  /** Shown while `isSearching` (or while the search is being debounced). */
  searching: string;
  /** Shown while `isLoadingMore`. */
  loadingMore: string;
  /** Announced to screen readers when the list of matches changes. */
  resultCount: (count: number) => string;
}

export interface ComboboxProps {
  id?: string;
  name?: string;
  label?: string;
  options: Option[];
  /** Selected option's value. `undefined`, `null` and `""` all mean "none". */
  value?: string | number | null;
  /** Receives the picked option's value, or `""` when cleared. */
  onChange?: (value: string | number) => void;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  /**
   * The selected option, when it may not be in `options` — editing a record
   * whose option is not on the loaded page of a server search. Without it the
   * field would look empty while holding a value.
   */
  selectedOption?: Option | null;
  error?: string | null;
  /** Render the error text. `false` keeps the invalid state but hides the text. */
  showError?: boolean;
  hint?: ReactNode;
  /** Replaces the field with a skeleton. */
  loading?: boolean;
  placeholder?: string;
  disabled?: boolean;
  /** Focusable but not editable: no list, no clear button. */
  readOnly?: boolean;
  required?: boolean;
  className?: string;
  autoFocus?: boolean;
  /**
   * Server mode: called (debounced) with what the user typed, and with `""` on
   * clear. The component then shows `options` as given instead of filtering.
   */
  onSearch?: (query: string) => void;
  /** Debounce for `onSearch`, in ms. Default 300. */
  searchDebounceMs?: number;
  /** A server search is in flight: stale options are hidden until it settles. */
  isSearching?: boolean;
  /** Called when the list is scrolled to its end and `hasMore`. */
  onScrollEnd?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onClear?: () => void;
  onSelectOption?: (option: Option) => void;
  "aria-describedby"?: string;
  /** Override any of the English default strings. */
  labels?: Partial<ComboboxLabels>;
}
