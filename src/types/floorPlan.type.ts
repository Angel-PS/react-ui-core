/** Shape of a table on the floor plan. */
export type FloorPlanTableShape = "rect" | "round";

/**
 * A table on the floor plan.
 *
 * Geometry is in LOGICAL units of a 1000 × 700 floor (`FLOOR_PLAN_WIDTH` ×
 * `FLOOR_PLAN_HEIGHT`). The canvas scales it to its container's width, so every
 * device sees the same layout. Extra fields are welcome: the floor-plan
 * components are generic over the table type and hand your own object back to
 * `getStatus`, `renderMeta`, `getLock` and `onTableClick`.
 */
export interface FloorPlanTable {
  id: string;
  /** Already translated; the components never translate. */
  label: string;
  seats: number;
  shape: FloorPlanTableShape;
  /** Left edge, logical units (0 to `FLOOR_PLAN_WIDTH - width`). */
  posX: number;
  /** Top edge, logical units (0 to `FLOOR_PLAN_HEIGHT - height`). */
  posY: number;
  width: number;
  height: number;
  /** Degrees, clockwise, around the table's center. */
  rotation: number;
  /** `null`: the table has no zone (it shows under "No zone"). */
  zoneId: string | null;
}

export interface FloorPlanZone {
  id: string;
  /** Already translated. */
  name: string;
}

/** The part of a table that the editor changes. */
export type FloorPlanGeometry = Pick<
  FloorPlanTable,
  "posX" | "posY" | "width" | "height" | "rotation"
>;

/** The fixed set of status colors a table can take. */
export type FloorPlanTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted";

export interface FloorPlanStatus {
  tone: FloorPlanTone;
  /** Read by screen readers as part of the table's name (e.g. "Occupied"). */
  label?: string;
}

export interface FloorPlanLock {
  locked: boolean;
  /** Why it is locked. Read by screen readers and, when there is room, shown on the table. */
  reason?: string;
  /**
   * Keep a locked table clickable and selectable. It still shows the lock.
   * For a side panel that explains why nothing can be done with the table.
   * Default `false`: a locked table can't be selected or moved.
   */
  selectable?: boolean;
}

/**
 * Which tables the floor shows: `null` = every zone, a zone id = that zone,
 * `FLOOR_PLAN_NO_ZONE` = the tables without a zone.
 */
export type FloorPlanZoneFilter = string | null;

export type FloorPlanResizeCorner = "nw" | "ne" | "sw" | "se";
