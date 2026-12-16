import React, {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useAnchoredPosition } from "../../hooks/useAnchoredPosition";
import { floatingContainerFor } from "../../lib/anchorFloating";
import { normalize } from "../../lib/normalize";
import { cn } from "../../lib/utils";
import type { Option } from "../../types";
import type { ComboboxLabels, ComboboxProps } from "./Combobox.types";

export const DEFAULT_COMBOBOX_LABELS: ComboboxLabels = {
  clear: "Clear",
  noResults: "No results found",
  searching: "Searching…",
  loadingMore: "Loading more…",
  resultCount: (count) => (count === 1 ? "1 result" : `${count} results`),
};

const DEFAULT_SEARCH_DEBOUNCE_MS = 300;
const SCROLL_END_THRESHOLD_PX = 24;

const isEmpty = (value: ComboboxProps["value"]): boolean =>
  value === undefined || value === null || value === "";

/**
 * Autocomplete form field (ARIA combobox with a listbox popup).
 *
 * Controlled (`value` / `onChange`), so it plugs into react-hook-form through a
 * `Controller`. Once an option is picked the text is locked until it is cleared.
 *
 * Several details here are fixes for real problems on phones — keep them:
 * - A press on the list must not take focus from the input (`keepInputFocus` on
 *   the panel and on every option), or the blur closes the list before the tap
 *   is delivered as a click.
 * - Blur closes the list on the NEXT tick and never clears the value: mobile
 *   browsers fire blur at odd moments, and clearing there used to wipe what the
 *   user had just picked.
 * - The list does not open on focus when the field is disabled, read-only or
 *   already has a value.
 * - `autoComplete="off"`: the browser's own suggestions covered the list.
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      id,
      name,
      label,
      options,
      value,
      onChange,
      onBlur,
      selectedOption,
      error,
      showError = true,
      hint,
      loading = false,
      placeholder = "",
      disabled = false,
      readOnly = false,
      required = false,
      className = "",
      autoFocus = false,
      onSearch,
      searchDebounceMs = DEFAULT_SEARCH_DEBOUNCE_MS,
      isSearching = false,
      onScrollEnd,
      hasMore = false,
      isLoadingMore = false,
      onClear,
      onSelectOption,
      "aria-describedby": ariaDescribedBy,
      labels: labelsProp,
    },
    ref,
  ) => {
    const l = { ...DEFAULT_COMBOBOX_LABELS, ...labelsProp };

    const autoId = useId();
    const controlId = id ?? name ?? autoId;
    const labelId = `${controlId}-label`;
    const listboxId = `${controlId}-listbox`;
    const errorId = `${controlId}-error`;
    const hintId = `${controlId}-hint`;
    const optionId = (index: number) => `${listboxId}-option-${index}`;

    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);
    const [isDebouncing, setIsDebouncing] = useState(false);
    const [lastPicked, setLastPicked] = useState<Option | null>(null);

    const inputRef = useRef<HTMLInputElement>(null);
    const fieldRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pressedWithTouch = useRef(false);

    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    const hasValue = !isEmpty(value);
    const isServerMode = typeof onSearch === "function";
    const canEdit = !hasValue && !disabled && !readOnly;

    // Reset the typed text when the value is cleared from outside (a form reset).
    const [hadValue, setHadValue] = useState(hasValue);
    if (hadValue !== hasValue) {
      setHadValue(hasValue);
      if (!hasValue) setQuery("");
    }

    const matches =
      isServerMode || !query
        ? options
        : options.filter((option) =>
            [option.label, option.description ?? ""].some((text) =>
              normalize(String(text)).includes(normalize(query)),
            ),
          );
    const isBusy = isServerMode && (isSearching || isDebouncing);
    // While a search is pending `options` still belongs to the previous query.
    const visibleOptions = isBusy ? [] : matches;

    const statusText = isBusy
      ? l.searching
      : isLoadingMore
        ? l.loadingMore
        : visibleOptions.length === 0 && (isServerMode || query)
          ? l.noResults
          : null;
    const isExpanded =
      isOpen && canEdit && (visibleOptions.length > 0 || statusText !== null);

    const findOption = (): Option | undefined =>
      [...options, lastPicked, selectedOption].find(
        (option): option is Option => !!option && option.value === value,
      );
    const selectedLabel = hasValue ? String(findOption()?.label ?? "") : "";

    useAnchoredPosition({
      isOpen: isExpanded,
      anchorRef: fieldRef,
      panelRef,
      revision: `${visibleOptions.length}:${statusText ?? ""}`,
    });

    useEffect(
      () => () => {
        if (blurTimer.current) clearTimeout(blurTimer.current);
        if (searchTimer.current) clearTimeout(searchTimer.current);
      },
      [],
    );

    // Keep the highlighted option in view during keyboard navigation.
    useEffect(() => {
      if (!isExpanded || activeIndex < 0) return;
      listRef.current?.children[activeIndex]?.scrollIntoView?.({
        block: "nearest",
      });
    }, [activeIndex, isExpanded]);

    // iOS does not blur an input when the user taps a non-focusable area, so
    // blur alone would leave the list open.
    useEffect(() => {
      if (!isExpanded) return;
      const onPointerDown = (event: Event) => {
        const target = event.target as Node;
        if (fieldRef.current?.contains(target)) return;
        if (panelRef.current?.contains(target)) return;
        setIsOpen(false);
      };
      document.addEventListener("pointerdown", onPointerDown);
      return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [isExpanded]);

    const open = () => {
      if (!canEdit) return;
      setIsOpen(true);
      setActiveIndex(-1);
    };

    const close = () => {
      setIsOpen(false);
      setActiveIndex(-1);
    };

    const cancelPendingSearch = () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
      searchTimer.current = null;
      setIsDebouncing(false);
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      setQuery(next);
      setIsOpen(true);
      setActiveIndex(-1);

      if (!onSearch) return;
      if (searchTimer.current) clearTimeout(searchTimer.current);
      setIsDebouncing(true);
      searchTimer.current = setTimeout(() => {
        searchTimer.current = null;
        setIsDebouncing(false);
        onSearch(next);
      }, searchDebounceMs);
    };

    const select = (option: Option) => {
      if (!canEdit) return;
      cancelPendingSearch();
      setLastPicked(option);
      onChange?.(option.value);
      onSelectOption?.(option);
      close();
    };

    const clear = () => {
      if (readOnly || disabled) return;
      cancelPendingSearch();
      setQuery("");
      setLastPicked(null);
      onChange?.("");
      onSearch?.("");
      onClear?.();
      close();
      inputRef.current?.focus();
    };

    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
      blurTimer.current = setTimeout(() => setIsOpen(false), 0);
      onBlur?.(event);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (!canEdit) return;
      const count = visibleOptions.length;

      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          if (!isExpanded) setIsOpen(true);
          if (count) setActiveIndex((index) => (index + 1) % count);
          break;
        case "ArrowUp":
          event.preventDefault();
          if (!isExpanded) setIsOpen(true);
          if (count) {
            setActiveIndex((index) => (index <= 0 ? count - 1 : index - 1));
          }
          break;
        case "Enter":
          if (isExpanded && activeIndex >= 0 && activeIndex < count) {
            event.preventDefault();
            select(visibleOptions[activeIndex]);
          }
          break;
        case "Escape":
          if (isExpanded) {
            // Consumed here, so a surrounding dialog stays open.
            event.preventDefault();
            close();
          }
          break;
      }
    };

    /**
     * Stops a press from moving focus out of the input. `pointerdown` covers
     * touch and mouse; `mousedown` covers browsers without pointer events.
     * There is no `touchstart` handler on purpose: React registers it as
     * passive, so `preventDefault()` there does nothing but log a warning.
     */
    const keepInputFocus = (event: React.SyntheticEvent) => {
      event.preventDefault();
    };

    const handleScroll = (event: React.UIEvent<HTMLUListElement>) => {
      if (!onScrollEnd || !hasMore || isLoadingMore) return;
      const el = event.currentTarget;
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (distance <= SCROLL_END_THRESHOLD_PX) onScrollEnd();
    };

    const describedBy =
      [
        ariaDescribedBy,
        error && showError ? errorId : undefined,
        hint ? hintId : undefined,
      ]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div className="relative block w-full">
        {label && (
          <label
            id={labelId}
            htmlFor={controlId}
            className="label flex items-center gap-1"
          >
            {label}
            {required && <span className="text-alerts-error">*</span>}
          </label>
        )}

        {loading ? (
          <div className="skeleton h-10.75"></div>
        ) : (
          <div className="relative" ref={fieldRef}>
            <input
              ref={inputRef}
              id={controlId}
              name={name}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={isExpanded}
              aria-controls={isExpanded ? listboxId : undefined}
              aria-activedescendant={
                isExpanded && activeIndex >= 0 && activeIndex < visibleOptions.length
                  ? optionId(activeIndex)
                  : undefined
              }
              aria-required={required}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              autoComplete="off"
              autoFocus={autoFocus}
              className={cn(
                "base-input w-full",
                !disabled && !readOnly && "pr-10 text-ellipsis",
                className,
                error && "border-alerts-error",
              )}
              placeholder={placeholder}
              value={hasValue ? selectedLabel : query}
              // Locked rather than `disabled` once picked: a disabled input
              // can't be focused, so keyboard and screen-reader users could not
              // read back what they had selected.
              readOnly={readOnly || hasValue}
              disabled={disabled}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              onFocus={open}
              onClick={open}
              onBlur={handleBlur}
            />

            {hasValue && !disabled && !readOnly && (
              <button
                type="button"
                aria-label={label ? `${l.clear} ${label}` : l.clear}
                onClick={clear}
                className="focus-visible:ring-primary-blue-hover absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-sm text-gray-500 transition-colors duration-200 outline-none hover:text-gray-800 focus-visible:ring-2 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
              </button>
            )}
            {/* Says there is a list behind what otherwise looks like a plain
                text field. Not a control: a press goes through to the input. */}
            {!hasValue && !disabled && !readOnly && (
              <FontAwesomeIcon
                icon={faChevronDown}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs text-gray-500 transition-transform duration-200 motion-reduce:transition-none dark:text-slate-400",
                  isExpanded && "rotate-180",
                )}
              />
            )}
          </div>
        )}

        {/* Always mounted: a live region only announces changes made after it exists. */}
        <span role="status" className="sr-only">
          {isExpanded ? (statusText ?? l.resultCount(visibleOptions.length)) : ""}
        </span>

        {isExpanded &&
          createPortal(
            <div
              ref={panelRef}
              className="fixed z-9999 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900"
              onPointerDown={keepInputFocus}
              onMouseDown={keepInputFocus}
            >
              <ul
                ref={listRef}
                id={listboxId}
                role="listbox"
                aria-labelledby={label ? labelId : undefined}
                aria-label={label ? undefined : placeholder || undefined}
                aria-busy={isBusy || undefined}
                className={cn(
                  "m-0 max-h-60 list-none overflow-auto p-1",
                  visibleOptions.length === 0 && "hidden",
                )}
                onScroll={handleScroll}
              >
                {visibleOptions.map((option, index) => (
                  <li
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={index === activeIndex}
                    className={cn(
                      "cursor-pointer rounded-lg px-3 py-2.5 text-base transition-colors duration-150 lg:py-2 lg:text-sm",
                      index === activeIndex
                        ? "bg-primary-blue-lightest text-primary-blue-dark font-medium"
                        : "hover:bg-primary-blue-lightest text-gray-700 dark:text-slate-300",
                    )}
                    onMouseEnter={() => setActiveIndex(index)}
                    onPointerDown={(event) => {
                      pressedWithTouch.current = event.pointerType === "touch";
                      keepInputFocus(event);
                    }}
                    onMouseDown={keepInputFocus}
                    onClick={(event) => {
                      event.preventDefault();
                      select(option);
                      // Focus was kept on the input so the tap could land;
                      // release it now so the on-screen keyboard goes away.
                      if (pressedWithTouch.current) inputRef.current?.blur();
                    }}
                  >
                    {option.description ? (
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0">{option.label}</span>
                        <span
                          className={cn(
                            "shrink-0 text-[0.8125rem] font-normal tabular-nums",
                            index !== activeIndex &&
                              "text-gray-500 dark:text-slate-400",
                          )}
                        >
                          {option.description}
                        </span>
                      </span>
                    ) : (
                      option.label
                    )}
                  </li>
                ))}
              </ul>

              {statusText && (
                // The sr-only status above already announces this.
                <div
                  aria-hidden="true"
                  className="px-4 py-2.5 text-sm text-gray-500 dark:text-slate-400"
                >
                  {statusText}
                </div>
              )}
            </div>,
            floatingContainerFor(fieldRef.current),
          )}

        {error && showError && (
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

Combobox.displayName = "Combobox";

export default Combobox;
