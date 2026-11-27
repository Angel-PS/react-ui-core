import { Button } from "../Button";
import { cn } from "../../lib/utils";
import { FLOOR_PLAN_NO_ZONE } from "../../lib/floorPlan";
import type { FloorPlanZoneFilter } from "../../types/floorPlan.type";
import type { FloorPlanZoneTabsProps } from "./FloorPlan.types";
import { DEFAULT_FLOOR_PLAN_LABELS } from "./floorPlanLabels";

/**
 * Touch-friendly zone filter chips: "All zones", one chip per zone and,
 * optionally, "No zone". Built on the `active-filter` / `inactive-filter`
 * Button variants, at least 44 px tall. The active chip is `aria-pressed`.
 */
export const FloorPlanZoneTabs = ({
  zones,
  activeZoneId,
  onChange,
  showNoZone = false,
  labels,
  className,
}: FloorPlanZoneTabsProps) => {
  const l = { ...DEFAULT_FLOOR_PLAN_LABELS, ...labels };

  const chip = (value: FloorPlanZoneFilter, text: string, key: string) => {
    const isActive = activeZoneId === value;
    return (
      <Button
        key={key}
        type="button"
        variant={isActive ? "active-filter" : "inactive-filter"}
        className="min-h-11"
        aria-pressed={isActive}
        onClick={() => onChange(value)}
      >
        {text}
      </Button>
    );
  };

  return (
    <div
      role="group"
      aria-label={l.zones}
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {chip(null, l.allZones, "__all__")}
      {zones.map((zone) => chip(zone.id, zone.name, zone.id))}
      {showNoZone && chip(FLOOR_PLAN_NO_ZONE, l.noZone, FLOOR_PLAN_NO_ZONE)}
    </div>
  );
};

export default FloorPlanZoneTabs;
