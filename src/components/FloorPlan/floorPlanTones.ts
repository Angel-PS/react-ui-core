import { cn } from "../../lib/utils";
import type { FloorPlanTone } from "../../types/floorPlan.type";
import type { FloorPlanLockedStyle, FloorPlanSelectionStyle } from "./FloorPlan.types";

export interface FloorPlanToneStyle {
  /** Surface, border and text of a table node (light + dark). */
  fill: string;
  /** Saturated dot for legends. */
  dot: string;
  /** Status pill (badge) colors, for a side panel or a list. */
  pill: string;
}

/**
 * The status colors of the floor plan. Raw palette tints, so each carries its
 * `dark:` pair (same palette as `statusStyles`). `success`, `warning` and
 * `info` are exactly the BluePOS free / occupied / bill-requested colors.
 */
export const floorPlanTones: Record<FloorPlanTone, FloorPlanToneStyle> = {
  neutral: {
    fill: "bg-gray-50 dark:bg-slate-800 border-gray-300 dark:border-slate-700 text-gray-800 dark:text-slate-100",
    dot: "bg-slate-400",
    pill: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
  },
  success: {
    fill: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300",
  },
  warning: {
    fill: "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300",
    dot: "bg-amber-400",
    pill: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
  },
  danger: {
    fill: "bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300",
    dot: "bg-red-500",
    pill: "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300",
  },
  info: {
    fill: "bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-300",
    dot: "bg-blue-500",
    pill: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300",
  },
  // Dashed, so "out of service" reads as different from "neutral" without color.
  muted: {
    fill: "border-dashed bg-gray-100 dark:bg-slate-900 border-gray-300 dark:border-slate-700 text-gray-600 dark:text-slate-400",
    dot: "bg-slate-300 dark:bg-slate-600",
    pill: "bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 ring-1 ring-inset ring-slate-200 dark:ring-slate-700",
  },
};

/** Classes for a tone. Unknown or missing tones fall back to `neutral`. */
export const getFloorPlanToneStyle = (tone?: FloorPlanTone | null): FloorPlanToneStyle =>
  (tone && floorPlanTones[tone]) || floorPlanTones.neutral;

/**
 * Diagonal stripes in the text's own color, faint: a hatched table reads as
 * "taken" without fading its text. `currentColor` follows the tone and the theme.
 */
export const FLOOR_PLAN_HATCH =
  "bg-[image:repeating-linear-gradient(135deg,transparent_0_6px,color-mix(in_srgb,currentColor_10%,transparent)_6px_12px)]";

/**
 * A table chosen with `selectionStyle="check"`: the brand ramp, which flips with
 * the theme. It replaces the tone (whose `dark:` classes would win over it).
 */
export const FLOOR_PLAN_CHECKED_FILL =
  "border-primary-blue-default bg-primary-blue-lightest text-primary-blue-dark shadow-md";

export interface FloorPlanLookState {
  tone?: FloorPlanTone | null;
  isSelected?: boolean;
  isLocked?: boolean;
  selectionStyle?: FloorPlanSelectionStyle;
  lockedStyle?: FloorPlanLockedStyle;
}

/**
 * Fill, border, text and state classes of a table, shared by the floor's nodes
 * and `FloorPlanTableSwatch`, so a legend draws a table as the floor does.
 */
export const getFloorPlanLook = ({
  tone,
  isSelected = false,
  isLocked = false,
  selectionStyle = "ring",
  lockedStyle = "dim",
}: FloorPlanLookState): string => {
  const isChecked = isSelected && selectionStyle === "check";
  return cn(
    isChecked ? FLOOR_PLAN_CHECKED_FILL : getFloorPlanToneStyle(tone).fill,
    isLocked && (lockedStyle === "hatch" ? ["border-dashed", FLOOR_PLAN_HATCH] : "opacity-60"),
    isSelected &&
      selectionStyle === "ring" &&
      "ring-primary-blue-default ring-offset-card ring-2 ring-offset-2",
  );
};
