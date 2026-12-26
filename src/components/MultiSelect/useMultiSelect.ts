import { useState, useEffect, useRef, useMemo } from "react";
import { useAnchoredPosition } from "../../hooks/useAnchoredPosition";
import type { MultiSelectProps } from "./MultiSelect.types";
import { Option } from "@/types";

export const useMultiSelect = ({
  options = [],
  value = [],
  name,
  onChange,
  disabled = false,
  error = null,
  className = "",
}: Pick<
  MultiSelectProps,
  "options" | "value" | "name" | "onChange" | "disabled" | "error" | "className"
>) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeId, setActiveId] = useState<string | number | null>(null);
  const [localOptions, setLocalOptions] = useState<Option[]>(options);

  const triggerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const prevValueRef = useRef<(string | number)[]>([]);

  const selectClass = [
    "flex items-center justify-between w-full min-h-10 border border-gray-300 hover:border-gray-400 dark:border-slate-700 dark:hover:border-slate-600 rounded-lg bg-white dark:bg-slate-900 shadow-xs cursor-pointer outline-none transition duration-200 focus:border-primary-blue-default focus:ring-2 focus:ring-primary-blue-light/50",
    error ? "border-alerts-error" : "",
    disabled ? "bg-gray-100 dark:bg-slate-800 cursor-not-allowed" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const emitChange = (newIds: (string | number)[]) => {
    setSelectedIds(newIds);
    onChange?.({ target: { name, value: newIds } });
  };

  const closeAndFocusTrigger = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleToggleOption = (optionId: string | number) => {
    if (disabled) return;
    const newIds = selectedIds.includes(optionId)
      ? selectedIds.filter((id) => id !== optionId)
      : [...selectedIds, optionId];
    emitChange(newIds);
  };

  const handleRemoveTag = (optionId: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    emitChange(selectedIds.filter((id) => id !== optionId));
  };

  const selectedOptions = useMemo(
    () => options.filter((option) => selectedIds.includes(option.value)),
    [options, selectedIds],
  );

  const filteredOptions = useMemo(
    () =>
      localOptions.filter((option) =>
        String(option.label).toLowerCase().includes(searchTerm.toLowerCase()),
      ),
    [localOptions, searchTerm],
  );

  // Close when clicking outside both the component and the portal
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current?.contains(target) ||
        portalRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, []);

  useAnchoredPosition({
    isOpen,
    anchorRef: triggerRef,
    panelRef: portalRef,
    revision: filteredOptions.length,
  });

  // Every opening starts clean.
  useEffect(() => {
    if (isOpen) return;
    setSearchTerm("");
    setActiveId(null);
  }, [isOpen]);

  // Sync external value prop into selectedIds
  useEffect(() => {
    if (!Array.isArray(value)) return;
    const prev = prevValueRef.current;
    const valueStr = JSON.stringify([...value].sort());
    const prevStr = JSON.stringify([...prev].sort());
    if (valueStr !== prevStr) {
      setSelectedIds(value);
      prevValueRef.current = value;
    }
  }, [value]);

  // Keep selected options at the top of the list
  useEffect(() => {
    const sortSelectedFirst = (a: Option, b: Option) => {
      const aIndex = selectedIds.indexOf(a.value);
      const bIndex = selectedIds.indexOf(b.value);
      return bIndex - aIndex;
    };
    setLocalOptions([...options].sort(sortSelectedFirst));
  }, [options, selectedIds]);

  return {
    isOpen,
    selectedIds,
    searchTerm,
    activeId,
    selectedOptions,
    filteredOptions,
    selectClass,
    containerRef,
    triggerRef,
    portalRef,
    setIsOpen,
    setSearchTerm,
    setActiveId,
    closeAndFocusTrigger,
    handleToggleOption,
    handleRemoveTag,
  };
};
