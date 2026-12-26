import { useState } from "react";
import { cn } from "../../lib/utils";
import { FLOOR_PLAN_NO_ZONE, filterTablesByZone, hasUnzonedTables } from "../../lib/floorPlan";
import type { FloorPlanTable, FloorPlanZone, FloorPlanZoneFilter } from "../../types/floorPlan.type";
import type { FloorPlanProps } from "./FloorPlan.types";
import { FloorPlanCanvas } from "./FloorPlanCanvas";
import { FloorPlanZoneTabs } from "./FloorPlanZoneTabs";

const NO_ZONES: readonly FloorPlanZone[] = [];

/**
 * A restaurant floor: zone tabs over a scaled canvas of tables. Give it every
 * table; it shows the active zone's. Tables without a zone (or whose zone is
 * not in `zones`) get a "No zone" tab of their own.
 *
 * Presentational and controlled: statuses, locks and extra content come from
 * `getStatus`, `getLock` and `renderMeta`; selection, zone and geometry
 * changes go out through callbacks. See `FloorPlanCanvas` for the modes.
 */
export const FloorPlan = <T extends FloorPlanTable>({
  tables,
  zones = NO_ZONES,
  activeZoneId,
  onZoneChange,
  showZoneTabs,
  className,
  canvasClassName,
  labels,
  ...canvasProps
}: FloorPlanProps<T>) => {
  const [ownZone, setOwnZone] = useState<FloorPlanZoneFilter>(null);
  const zone = activeZoneId === undefined ? ownZone : activeZoneId;

  const changeZone = (next: FloorPlanZoneFilter) => {
    if (activeZoneId === undefined) setOwnZone(next);
    onZoneChange?.(next);
  };

  const visibleTables = filterTablesByZone(tables, zone, zones);
  // Kept while active, so the selected tab can't vanish under the user.
  const showNoZone = zone === FLOOR_PLAN_NO_ZONE || hasUnzonedTables(tables, zones);

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {(showZoneTabs ?? zones.length > 0) && (
        <FloorPlanZoneTabs
          zones={zones}
          activeZoneId={zone}
          onChange={changeZone}
          showNoZone={showNoZone}
          labels={labels}
        />
      )}
      <FloorPlanCanvas
        {...canvasProps}
        tables={visibleTables}
        labels={labels}
        className={canvasClassName}
      />
    </div>
  );
};

export default FloorPlan;
