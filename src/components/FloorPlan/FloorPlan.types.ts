import type { ReactNode } from "react";
import type {
  FloorPlanGeometry,
  FloorPlanLock,
  FloorPlanStatus,
  FloorPlanTable,
  FloorPlanTone,
  FloorPlanZone,
  FloorPlanZoneFilter,
} from "../../types/floorPlan.type";
import type { FloorPlanSelectionMode } from "../../lib/floorPlan";

/** `edit`: drag, resize and rotate. `view`: click and select only. */
export type FloorPlanMode = "edit" | "view";

/**
 * How a selected table looks. `ring`: a brand ring around its status colors
 * (a floor where the status must stay visible). `check`: the brand fill and
 * border plus a check badge on its corner (a picker, where being chosen is the
 * point).
 */
export type FloorPlanSelectionStyle = "ring" | "check";

/**
 * How a locked table looks. `dim`: faded. `hatch`: dashed border and diagonal
 * stripes at full contrast, so the text on it (until when, why) stays readable.
 */
export type FloorPlanLockedStyle = "dim" | "hatch";

/** The strings `FloorPlanTableName` puts together into a table's accessible name. */
export interface FloorPlanTableNameParts {
  label: string;
  /** Already formatted by `labels.seats` ("4 seats"). */
  seats: string;
  /** `getStatus(table).label`, when there is one. */
  status?: string;
  /** The lock reason (or `labels.locked`) when the table is locked. */
  lockReason?: string;
}

/** Every user-facing string of the floor plan. English by default. */
export interface FloorPlanLabels {
  /** Accessible name of the canvas region. */
  region: string;
  /** Accessible name of the zone tabs group. */
  zones: string;
  /** The tab that shows every zone. */
  allZones: string;
  /** The tab for tables without a zone. */
  noZone: string;
  /** Shown on an empty canvas when no `emptyState` is given. */
  empty: string;
  /** "4 seats". Part of every table's accessible name. */
  seats: (count: number) => string;
  /** Lock reason for a locked table whose `getLock` gives none. */
  locked: string;
  /** A table's accessible name, from its parts. */
  tableName: (parts: FloorPlanTableNameParts) => string;
  /** Edit mode: the keyboard help every table is described by. */
  editHint: string;
  /** Announced after a table is moved with the keyboard. */
  moved: (label: string, geometry: FloorPlanGeometry) => string;
  /** Announced after a table is rotated with the keyboard. */
  rotated: (label: string, rotation: number) => string;
}

export type FloorPlanZoneTabsLabels = Pick<FloorPlanLabels, "zones" | "allZones" | "noZone">;

/** Rendered size of a table node, in CSS pixels. */
export interface FloorPlanNodeSize {
  width: number;
  height: number;
  /** Logical-to-pixel factor of the canvas. */
  scale: number;
}

export interface FloorPlanCanvasProps<T extends FloorPlanTable = FloorPlanTable> {
  /** The tables to draw (already filtered to a zone, if any). */
  tables: readonly T[];
  /** Default `"view"`. */
  mode?: FloorPlanMode;
  /** Status color and spoken label. Without it every table is `neutral`. */
  getStatus?: (table: T) => FloorPlanStatus | null | undefined;
  /**
   * Extra content under the seats (BluePOS: waiter, elapsed time, total). Only
   * rendered when the table is at least `metaMinSize` pixels in both
   * directions. It also becomes the table's accessible description.
   */
  renderMeta?: (table: T, size: FloorPlanNodeSize) => ReactNode;
  /** A locked table can't be selected or moved (unless `selectable`) and shows why. */
  getLock?: (table: T) => FloorPlanLock | null | undefined;
  /**
   * A mark straddling the table's bottom edge, kept level when the table is
   * rotated (BluePOS: "Reserved · 8:00 PM"). Drawn on every table it returns
   * something for, whatever its size: shrink it with `size`. Not clipped by the
   * table, and part of the table's button, so a tap on it is a tap on the table.
   * Hidden from screen readers: say the same in the table's name (`getStatus`).
   */
  renderBadge?: (table: T, size: FloorPlanNodeSize) => ReactNode;
  /** Default `"ring"`. */
  selectionStyle?: FloorPlanSelectionStyle;
  /** Default `"dim"`. */
  lockedStyle?: FloorPlanLockedStyle;
  /** Selected table ids (controlled). Omit it and the canvas keeps its own selection. */
  selectedIds?: readonly string[];
  /** View mode: `single` (default) or `multiple`. Edit mode always selects one table. */
  selectionMode?: FloorPlanSelectionMode;
  /** Called with the next selection. */
  onSelectionChange?: (ids: string[]) => void;
  /** A click (or Enter / Space) on a table that is not locked. After `onSelectionChange`. */
  onTableClick?: (table: T) => void;
  /** Edit mode: every step of a drag, resize or rotation (live preview). */
  onGeometryChange?: (id: string, geometry: FloorPlanGeometry) => void;
  /** Edit mode: the final geometry when a drag, resize or rotation ends, and after each key press. */
  onGeometryCommit?: (id: string, geometry: FloorPlanGeometry) => void;
  /**
   * Smallest logical-to-pixel scale. Below it the canvas stops shrinking and
   * scrolls sideways. `getTouchMinScale(tables)` gives the scale at which the
   * smallest table is 44 px. Default `0` (always fits the width).
   */
  minScale?: number;
  /** Minimum rendered width and height (px) for `renderMeta` and the lock reason. Default `76`. */
  metaMinSize?: number;
  /** Show the lock reason on the table when there is room. Default `true`. */
  showLockReason?: boolean;
  /** Centered when there are no tables. Default: `labels.empty`. Pass `null` for nothing. */
  emptyState?: ReactNode;
  labels?: Partial<FloorPlanLabels>;
  className?: string;
}

export interface FloorPlanZoneTabsProps {
  zones: readonly FloorPlanZone[];
  activeZoneId: FloorPlanZoneFilter;
  onChange: (zoneId: FloorPlanZoneFilter) => void;
  /** Add the "No zone" tab (`FLOOR_PLAN_NO_ZONE`). Default `false`. */
  showNoZone?: boolean;
  labels?: Partial<FloorPlanZoneTabsLabels>;
  className?: string;
}

export interface FloorPlanProps<T extends FloorPlanTable = FloorPlanTable>
  extends Omit<FloorPlanCanvasProps<T>, "className"> {
  /** Every table. The floor plan filters them by the active zone. */
  tables: readonly T[];
  zones?: readonly FloorPlanZone[];
  /** Controlled zone filter. Omit it and the floor plan keeps its own (starting at all zones). */
  activeZoneId?: FloorPlanZoneFilter;
  onZoneChange?: (zoneId: FloorPlanZoneFilter) => void;
  /** Default: shown when there are zones. */
  showZoneTabs?: boolean;
  /** Wrapper (tabs + canvas). */
  className?: string;
  canvasClassName?: string;
}

export interface FloorPlanLegendItem {
  /** Draws the tone's dot. Ignored when there is a `swatch`. */
  tone?: FloorPlanTone;
  label: string;
  /**
   * A marker of your own instead of the dot: a `FloorPlanTableSwatch`, so the
   * legend draws a table as the floor does, or the badge `renderBadge` draws.
   */
  swatch?: ReactNode;
}

export interface FloorPlanLegendLabels {
  /** Accessible name of the legend list. */
  legend: string;
}

export interface FloorPlanTableSwatchProps {
  /** Default `"neutral"`. */
  tone?: FloorPlanTone;
  selected?: boolean;
  locked?: boolean;
  /** As on the canvas. Default `"ring"`. */
  selectionStyle?: FloorPlanSelectionStyle;
  /** As on the canvas. Default `"dim"`. */
  lockedStyle?: FloorPlanLockedStyle;
  /** Default `"rect"`. */
  shape?: FloorPlanTable["shape"];
  className?: string;
}

export interface FloorPlanLegendProps {
  items: readonly FloorPlanLegendItem[];
  labels?: Partial<FloorPlanLegendLabels>;
  className?: string;
}
