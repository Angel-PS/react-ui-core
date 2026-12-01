import { cn } from "../../lib/utils";
import type { FloorPlanLegendProps } from "./FloorPlan.types";
import { DEFAULT_FLOOR_PLAN_LEGEND_LABELS } from "./floorPlanLabels";
import { getFloorPlanToneStyle } from "./floorPlanTones";

/**
 * A row of tone dots with their labels ("Free", "Occupied", ...), for a header.
 * An item with a `swatch` draws that instead of its dot.
 */
export const FloorPlanLegend = ({ items, labels, className }: FloorPlanLegendProps) => {
  const l = { ...DEFAULT_FLOOR_PLAN_LEGEND_LABELS, ...labels };
  return (
    <ul
      aria-label={l.legend}
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1", className)}
    >
      {items.map((item) => (
        <li key={`${item.tone ?? "swatch"}-${item.label}`} className="flex items-center gap-1.5">
          {item.swatch ? (
            <span aria-hidden="true" className="inline-flex shrink-0 items-center">
              {item.swatch}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className={cn("h-2.5 w-2.5 shrink-0 rounded-full", getFloorPlanToneStyle(item.tone).dot)}
            />
          )}
          <span className="text-xs text-gray-500 dark:text-slate-400">{item.label}</span>
        </li>
      ))}
    </ul>
  );
};

export default FloorPlanLegend;
