import type {
  FloorPlanGeometry,
  FloorPlanResizeCorner,
  FloorPlanTable,
  FloorPlanZone,
  FloorPlanZoneFilter,
} from "../types/floorPlan.type";

/*
 * Pure floor-plan math: the logical coordinate space, grid snapping, and the
 * move / resize / rotate rules of the editor. Kept out of the components so
 * every rule is unit-testable. The values match the BluePOS floor plan, so
 * its stored layouts render the same.
 */

/** Logical width of the floor. Tables are stored in these units. */
export const FLOOR_PLAN_WIDTH = 1000;
/** Logical height of the floor. */
export const FLOOR_PLAN_HEIGHT = 700;
/** Snap grid for moving and resizing, in logical units. */
export const FLOOR_PLAN_GRID = 10;
/** Smallest width or height a resize can reach, in logical units. */
export const FLOOR_PLAN_MIN_TABLE_SIZE = 40;
/** Width and height for a newly added table, in logical units. */
export const FLOOR_PLAN_DEFAULT_TABLE_SIZE = 80;
/** Seats for a newly added table. */
export const FLOOR_PLAN_DEFAULT_TABLE_SEATS = 4;
/** Rotation step of the rotate handle and the R key, in degrees. */
export const FLOOR_PLAN_ROTATION_STEP = 15;
/** Zone filter value for the tables without a zone (see `FloorPlanZoneFilter`). */
export const FLOOR_PLAN_NO_ZONE = "__no_zone__";
/** Smallest comfortable touch target, in CSS pixels (WCAG 2.5.5). */
export const FLOOR_PLAN_TOUCH_TARGET_PX = 44;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/** Snaps a logical value to the grid. */
export const snapToGrid = (value: number, grid: number = FLOOR_PLAN_GRID): number =>
  Math.round(value / grid) * grid;

/** Normalizes degrees to [0, 360). */
export const normalizeRotation = (degrees: number): number =>
  ((Math.round(degrees) % 360) + 360) % 360;

/** The geometry fields of a table (drops everything else). */
export const geometryOf = (table: FloorPlanGeometry): FloorPlanGeometry => ({
  posX: table.posX,
  posY: table.posY,
  width: table.width,
  height: table.height,
  rotation: table.rotation,
});

export const sameGeometry = (a: FloorPlanGeometry, b: FloorPlanGeometry): boolean =>
  a.posX === b.posX &&
  a.posY === b.posY &&
  a.width === b.width &&
  a.height === b.height &&
  a.rotation === b.rotation;

/**
 * Moves by a logical delta. The new position snaps to the grid and the table
 * stays on the floor.
 */
export const moveGeometry = (
  start: FloorPlanGeometry,
  deltaX: number,
  deltaY: number,
  grid: number = FLOOR_PLAN_GRID,
): FloorPlanGeometry => ({
  ...start,
  posX: clamp(snapToGrid(start.posX + deltaX, grid), 0, FLOOR_PLAN_WIDTH - start.width),
  posY: clamp(snapToGrid(start.posY + deltaY, grid), 0, FLOOR_PLAN_HEIGHT - start.height),
});

/**
 * Resizes from a corner by a logical delta. The opposite corner stays put,
 * sizes snap to the grid, never go below `FLOOR_PLAN_MIN_TABLE_SIZE`, and the
 * table stays on the floor.
 */
export const resizeGeometry = (
  start: FloorPlanGeometry,
  corner: FloorPlanResizeCorner,
  deltaX: number,
  deltaY: number,
  grid: number = FLOOR_PLAN_GRID,
): FloorPlanGeometry => {
  let width = start.width;
  let height = start.height;
  if (corner.includes("e")) width = start.width + deltaX;
  if (corner.includes("w")) width = start.width - deltaX;
  if (corner.includes("s")) height = start.height + deltaY;
  if (corner.includes("n")) height = start.height - deltaY;

  width = clamp(snapToGrid(width, grid), FLOOR_PLAN_MIN_TABLE_SIZE, FLOOR_PLAN_WIDTH);
  height = clamp(snapToGrid(height, grid), FLOOR_PLAN_MIN_TABLE_SIZE, FLOOR_PLAN_HEIGHT);

  let posX = start.posX;
  let posY = start.posY;
  if (corner.includes("w")) posX = start.posX + (start.width - width);
  if (corner.includes("n")) posY = start.posY + (start.height - height);

  return {
    ...start,
    posX: clamp(posX, 0, FLOOR_PLAN_WIDTH - width),
    posY: clamp(posY, 0, FLOOR_PLAN_HEIGHT - height),
    width,
    height,
  };
};

/** Rotates by `degrees`, snapped to `step` and normalized to [0, 360). */
export const rotateGeometry = (
  start: FloorPlanGeometry,
  degrees: number,
  step: number = FLOOR_PLAN_ROTATION_STEP,
): FloorPlanGeometry => ({
  ...start,
  rotation: normalizeRotation(Math.round((start.rotation + degrees) / step) * step),
});

/** Angle of a point seen from a center, in degrees (0 = right, 90 = down). */
export const pointerAngle = (
  centerX: number,
  centerY: number,
  x: number,
  y: number,
): number => (Math.atan2(y - centerY, x - centerX) * 180) / Math.PI;

export interface FloorPlanScaleResult {
  /** Logical-to-pixel factor. */
  scale: number;
  /** True when `minScale` won: the floor is wider than its container and scrolls. */
  scrollable: boolean;
}

/**
 * Scale for a container width: the floor fills the width, but never shrinks
 * below `minScale`. Below it, the floor keeps `minScale` and scrolls.
 */
export const computeFloorPlanScale = (
  containerWidth: number,
  minScale: number = 0,
): FloorPlanScaleResult => {
  const fit = containerWidth / FLOOR_PLAN_WIDTH;
  return fit < minScale ? { scale: minScale, scrollable: true } : { scale: fit, scrollable: false };
};

/**
 * The `minScale` at which the smallest side of the smallest table renders at
 * `targetPx` (44 px by default), so every table stays comfortable to tap.
 * `0` (no floor) when there are no tables.
 */
export const getTouchMinScale = (
  tables: readonly Pick<FloorPlanTable, "width" | "height">[],
  targetPx: number = FLOOR_PLAN_TOUCH_TARGET_PX,
): number => {
  let smallest = Infinity;
  for (const table of tables) smallest = Math.min(smallest, table.width, table.height);
  return Number.isFinite(smallest) && smallest > 0 ? targetPx / smallest : 0;
};

/**
 * A table belongs to the "No zone" bucket when it has no zone, or when its
 * zone is not in `zones` (a deleted zone): otherwise it could only be found
 * under "All zones". Without `zones`, only `zoneId === null` counts.
 */
export const isUnzonedTable = (
  table: Pick<FloorPlanTable, "zoneId">,
  zones?: readonly FloorPlanZone[],
): boolean =>
  table.zoneId === null || (zones !== undefined && !zones.some((zone) => zone.id === table.zoneId));

export const hasUnzonedTables = (
  tables: readonly Pick<FloorPlanTable, "zoneId">[],
  zones?: readonly FloorPlanZone[],
): boolean => tables.some((table) => isUnzonedTable(table, zones));

/** The tables a zone filter shows (see `FloorPlanZoneFilter`). */
export const filterTablesByZone = <T extends Pick<FloorPlanTable, "zoneId">>(
  tables: readonly T[],
  filter: FloorPlanZoneFilter,
  zones?: readonly FloorPlanZone[],
): T[] => {
  if (filter === null) return [...tables];
  if (filter === FLOOR_PLAN_NO_ZONE) return tables.filter((table) => isUnzonedTable(table, zones));
  return tables.filter((table) => table.zoneId === filter);
};

export type FloorPlanSelectionMode = "single" | "multiple";

/**
 * The selection after clicking a table. `single`: the table becomes the
 * selection, or clears it when it was the only one selected. `multiple`: the
 * table is added or removed.
 */
export const toggleSelection = (
  current: readonly string[],
  id: string,
  mode: FloorPlanSelectionMode = "single",
): string[] => {
  const isSelected = current.includes(id);
  if (mode === "multiple") {
    return isSelected ? current.filter((value) => value !== id) : [...current, id];
  }
  return isSelected && current.length === 1 ? [] : [id];
};
