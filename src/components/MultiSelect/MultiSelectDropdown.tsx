import React, { useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import type { MultiSelectDropdownProps } from "./MultiSelect.types";

const PORTAL_STATIC_STYLE: React.CSSProperties = {
  position: "fixed",
  zIndex: 9999,
};

/**
 * Focus stays in the search box the whole time; the options are reached with the
 * arrow keys through `aria-activedescendant`. Space is left alone on purpose: it
 * has to be typeable in the search, so Enter is what toggles an option.
 */
export const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  portalRef,
  listboxId,
  labelId,
  labels,
  searchTerm,
  filteredOptions,
  selectedIds,
  activeId,
  onSearchChange,
  onToggleOption,
  onActiveChange,
  onClose,
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  const pressedWithTouch = useRef(false);
  const activeIndex = filteredOptions.findIndex(
    (option) => option.value === activeId,
  );
  const optionId = (index: number) => `${listboxId}-option-${index}`;

  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current?.children[activeIndex]?.scrollIntoView?.({
      block: "nearest",
    });
  }, [activeIndex]);

  const moveTo = (index: number) => {
    const option = filteredOptions[index];
    if (option) onActiveChange(option.value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Nothing typed here may reach the trigger or a surrounding form/dialog:
    // Space used to toggle the trigger from inside the search box.
    event.stopPropagation();
    const count = filteredOptions.length;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (count) moveTo((activeIndex + 1) % count);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (count) moveTo(activeIndex <= 0 ? count - 1 : activeIndex - 1);
        break;
      case "Enter":
        event.preventDefault();
        if (activeIndex >= 0) onToggleOption(filteredOptions[activeIndex].value);
        break;
      case "Escape":
        event.preventDefault();
        onClose();
        break;
      case "Tab":
        // Not prevented: focus goes back to the trigger first, so the browser
        // then moves on from where the field sits in the form.
        onClose();
        break;
    }
  };

  return (
    <div
      ref={portalRef}
      style={PORTAL_STATIC_STYLE}
      className="flex max-h-72 flex-col overflow-hidden rounded-md border border-gray-300 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="border-b border-gray-100 p-2 shadow-sm dark:border-slate-800">
        <input
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          placeholder={labels.search}
          aria-label={labels.search}
          autoComplete="off"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={handleKeyDown}
          onPointerDown={(e) => e.stopPropagation()}
          className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm outline-none focus:border-primary-blue-default box-border dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-500"
          autoFocus
        />
      </div>

      <div className="overflow-auto">
        <div
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-multiselectable="true"
          aria-labelledby={labelId}
          // A click would move focus out of the search box, and the keys handled
          // there (Escape above all) would then go to the surrounding dialog.
          // Touch is left alone, so tapping an option hides the on-screen keyboard.
          onPointerDown={(e) => {
            pressedWithTouch.current = e.pointerType === "touch";
          }}
          onMouseDown={(e) => {
            if (!pressedWithTouch.current) e.preventDefault();
          }}
        >
          {filteredOptions.map((option, index) => {
            const isSelected = selectedIds.includes(option.value);
            const isActive = index === activeIndex;
            return (
              <div
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                className={`flex cursor-pointer items-center justify-between px-4 py-3 text-gray-900 transition-colors duration-150 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800${isSelected ? " bg-primary-blue-lightest text-primary-blue-dark hover:bg-primary-blue-lightest dark:text-primary-blue-dark dark:hover:bg-primary-blue-lightest" : ""}${isActive ? " ring-primary-blue-default ring-2 ring-inset" : ""}`}
                onClick={() => onToggleOption(option.value)}
              >
                <span className="flex-1 text-sm font-medium">
                  {option.label}
                </span>
                {isSelected && (
                  <FontAwesomeIcon
                    icon={faCheck}
                    aria-hidden="true"
                    className="text-primary-blue-default h-4 w-4"
                  />
                )}
              </div>
            );
          })}
        </div>
        {filteredOptions.length === 0 && (
          <div
            role="status"
            className="px-4 py-3 text-center text-sm text-gray-500 dark:text-slate-400"
          >
            {searchTerm ? labels.noResults : labels.noOptions}
          </div>
        )}
      </div>
    </div>
  );
};
