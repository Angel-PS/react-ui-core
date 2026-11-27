import type { FloorPlanTone } from "../../types/floorPlan.type";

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
