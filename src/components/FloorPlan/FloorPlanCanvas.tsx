import { useId, useState, type PointerEvent } from "react";
import { cn } from "../../lib/utils";
import {
  FLOOR_PLAN_GRID,
  FLOOR_PLAN_HEIGHT,
  FLOOR_PLAN_WIDTH,
  toggleSelection,
} from "../../lib/floorPlan";
import type { FloorPlanGeometry, FloorPlanTable } from "../../types/floorPlan.type";
import type { FloorPlanCanvasProps } from "./FloorPlan.types";
import { DEFAULT_FLOOR_PLAN_LABELS } from "./floorPlanLabels";
import { FloorPlanTableNode } from "./FloorPlanTableNode";
import { useFloorPlanScale } from "./useFloorPlanScale";

const NO_SELECTION: readonly string[] = [];

/**
 * Scaled drawing surface of a restaurant floor. The container is measured and
 * every table is drawn at logical × scale pixels, so the 1000 × 700 floor
 * keeps its aspect ratio at any width. Below `minScale` it stops shrinking and
 * scrolls sideways, so tables stay big enough to tap.
 *
 * `view` mode: tables are buttons that select (and report) on click.
 * `edit` mode adds a dotted snap grid, drag to move, corner handles to resize,
 * a handle to rotate, arrow keys / R to nudge and rotate, and an empty-space
 * press that clears the selection.
 */
export const FloorPlanCanvas = <T extends FloorPlanTable>({
  tables,
  mode = "view",
  getStatus,
  renderMeta,
  renderBadge,
  getLock,
  selectedIds,
  selectionMode = "single",
  onSelectionChange,
  onTableClick,
  onGeometryChange,
  onGeometryCommit,
  selectionStyle = "ring",
  lockedStyle = "dim",
  minScale = 0,
  metaMinSize = 76,
  showLockReason = true,
  emptyState,
  labels,
  className,
}: FloorPlanCanvasProps<T>) => {
  const l = { ...DEFAULT_FLOOR_PLAN_LABELS, ...labels };
  const { containerRef, scale, scrollable } = useFloorPlanScale(minScale);
  const editHintId = useId();
  const [ownSelection, setOwnSelection] = useState<readonly string[]>(NO_SELECTION);
  const [announcement, setAnnouncement] = useState("");

  const selection = selectedIds ?? ownSelection;

  const setSelection = (ids: string[]) => {
    if (selectedIds === undefined) setOwnSelection(ids);
    onSelectionChange?.(ids);
  };

  const selectOnly = (table: T) => {
    if (selection.length === 1 && selection[0] === table.id) return;
    setSelection([table.id]);
  };

  const handleClick = (table: T) => {
    if (mode === "view") setSelection(toggleSelection(selection, table.id, selectionMode));
    onTableClick?.(table);
  };

  const handleKeyboardEdit = (table: T, geometry: FloorPlanGeometry, kind: "move" | "rotate") => {
    setAnnouncement(
      kind === "rotate" ? l.rotated(table.label, geometry.rotation) : l.moved(table.label, geometry),
    );
  };

  const clearSelection = () => {
    if (selection.length > 0) setSelection([]);
  };

  const handleSurfacePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (mode === "edit" && event.target === event.currentTarget) clearSelection();
  };

  const gridSize = `${FLOOR_PLAN_GRID * scale}px ${FLOOR_PLAN_GRID * scale}px`;
  const empty =
    emptyState !== undefined ? (
      emptyState
    ) : (
      <p className="text-muted-foreground max-w-sm text-center text-sm">{l.empty}</p>
    );

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={l.region}
      // Only a floor that scrolls needs to be reachable to scroll with the keyboard.
      tabIndex={scrollable ? 0 : undefined}
      data-scrollable={scrollable || undefined}
      className={cn(
        "bg-card border-border relative w-full min-w-0 rounded-xl border",
        scrollable ? "overflow-x-auto overflow-y-hidden" : "overflow-hidden",
        "focus-visible:outline-primary-blue-hover focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
    >
      <div
        className="relative"
        style={{
          width: scrollable ? FLOOR_PLAN_WIDTH * scale : "100%",
          height: FLOOR_PLAN_HEIGHT * scale,
        }}
        onPointerDown={handleSurfacePointerDown}
      >
        {mode === "edit" && (
          <>
            {/* Dotted snap grid, sized GRID × scale. Light and dark are separate
                overlays because an inline background can't take a dark: variant. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 dark:hidden"
              style={{
                backgroundImage:
                  "radial-gradient(circle, rgba(15, 23, 42, 0.14) 1px, transparent 1px)",
                backgroundSize: gridSize,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden dark:block"
              style={{
                backgroundImage:
                  "radial-gradient(circle, rgba(148, 163, 184, 0.18) 1px, transparent 1px)",
                backgroundSize: gridSize,
              }}
            />
          </>
        )}

        {tables.map((table) => (
          <FloorPlanTableNode
            key={table.id}
            table={table}
            scale={scale}
            mode={mode}
            status={getStatus?.(table) ?? null}
            lock={getLock?.(table) ?? null}
            isSelected={selection.includes(table.id)}
            renderMeta={renderMeta}
            renderBadge={renderBadge}
            selectionStyle={selectionStyle}
            lockedStyle={lockedStyle}
            metaMinSize={metaMinSize}
            showLockReason={showLockReason}
            labels={l}
            editHintId={mode === "edit" ? editHintId : undefined}
            onSelect={selectOnly}
            onClick={handleClick}
            onGeometryChange={onGeometryChange}
            onGeometryCommit={onGeometryCommit}
            onKeyboardEdit={handleKeyboardEdit}
            onEscape={clearSelection}
          />
        ))}

        {tables.length === 0 && empty !== null && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            {empty}
          </div>
        )}
      </div>

      {/* Inside the positioned region so these sr-only boxes can't stretch the page. */}
      {mode === "edit" && (
        <span id={editHintId} className="sr-only">
          {l.editHint}
        </span>
      )}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
};

export default FloorPlanCanvas;
