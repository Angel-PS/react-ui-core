import { cn } from "../../lib/utils";
import type { FloorPlanTableSwatchProps } from "./FloorPlan.types";
import { getFloorPlanLook } from "./floorPlanTones";

/**
 * A table in miniature, drawn with the floor's own classes: give it to a
 * `FloorPlanLegend` item as its `swatch`, so "Chosen" or "Taken" in the legend
 * look exactly like such a table on the floor. Decorative (hidden from screen
 * readers); the legend item's label says it.
 */
export const FloorPlanTableSwatch = ({
  tone,
  selected = false,
  locked = false,
  selectionStyle,
  lockedStyle,
  shape = "rect",
  className,
}: FloorPlanTableSwatchProps) => (
  <span
    aria-hidden="true"
    className={cn(
      "inline-block size-3.5 shrink-0 border-2",
      shape === "round" ? "rounded-full" : "rounded-[4px]",
      getFloorPlanLook({ tone, isSelected: selected, isLocked: locked, selectionStyle, lockedStyle }),
      // The floor's ring and shadow are sized for a table, not a 14 px swatch.
      "shadow-none ring-offset-1",
      className,
    )}
  />
);

export default FloorPlanTableSwatch;
