import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChair, faCheck, faLock, faRotateRight } from "@fortawesome/free-solid-svg-icons";
import { cn } from "../../lib/utils";
import {
  FLOOR_PLAN_GRID,
  FLOOR_PLAN_ROTATION_STEP,
  geometryOf,
  moveGeometry,
  pointerAngle,
  resizeGeometry,
  rotateGeometry,
  sameGeometry,
} from "../../lib/floorPlan";
import type {
  FloorPlanGeometry,
  FloorPlanLock,
  FloorPlanResizeCorner,
  FloorPlanStatus,
  FloorPlanTable,
} from "../../types/floorPlan.type";
import type {
  FloorPlanLabels,
  FloorPlanLockedStyle,
  FloorPlanMode,
  FloorPlanNodeSize,
  FloorPlanSelectionStyle,
} from "./FloorPlan.types";
import { getFloorPlanLook } from "./floorPlanTones";

/** Below this rendered height a node shows only the table's name. */
const SEATS_MIN_PX = 44;
/** Shift + arrow moves this many grid steps. */
const LARGE_NUDGE_STEPS = 5;
/** Below this distance (px) from the canvas top, the rotate handle goes under the table. */
const ROTATE_HANDLE_ROOM_PX = 36;

const RESIZE_CORNERS: FloorPlanResizeCorner[] = ["nw", "ne", "sw", "se"];

const RESIZE_HANDLE_CLASSES: Record<FloorPlanResizeCorner, string> = {
  nw: "-top-1.5 -left-1.5 cursor-nwse-resize",
  ne: "-top-1.5 -right-1.5 cursor-nesw-resize",
  sw: "-bottom-1.5 -left-1.5 cursor-nesw-resize",
  se: "-bottom-1.5 -right-1.5 cursor-nwse-resize",
};

type Session =
  | {
      kind: "move";
      pointerId: number;
      startClientX: number;
      startClientY: number;
      start: FloorPlanGeometry;
      last: FloorPlanGeometry;
    }
  | {
      kind: "resize";
      corner: FloorPlanResizeCorner;
      pointerId: number;
      startClientX: number;
      startClientY: number;
      start: FloorPlanGeometry;
      last: FloorPlanGeometry;
    }
  | {
      kind: "rotate";
      pointerId: number;
      centerX: number;
      centerY: number;
      startAngle: number;
      start: FloorPlanGeometry;
      last: FloorPlanGeometry;
    };

export interface FloorPlanTableNodeProps<T extends FloorPlanTable> {
  table: T;
  scale: number;
  mode: FloorPlanMode;
  status: FloorPlanStatus | null;
  lock: FloorPlanLock | null;
  isSelected: boolean;
  renderMeta?: (table: T, size: FloorPlanNodeSize) => ReactNode;
  renderBadge?: (table: T, size: FloorPlanNodeSize) => ReactNode;
  selectionStyle: FloorPlanSelectionStyle;
  lockedStyle: FloorPlanLockedStyle;
  metaMinSize: number;
  showLockReason: boolean;
  labels: FloorPlanLabels;
  /** Id of the edit-mode keyboard help. */
  editHintId?: string;
  /** Edit mode: make this table the selection. */
  onSelect: (table: T) => void;
  /** A click (or Enter / Space) that was not the end of a drag. */
  onClick: (table: T) => void;
  onGeometryChange?: (id: string, geometry: FloorPlanGeometry) => void;
  onGeometryCommit?: (id: string, geometry: FloorPlanGeometry) => void;
  /** A keyboard edit happened (for the live announcement). */
  onKeyboardEdit: (table: T, geometry: FloorPlanGeometry, kind: "move" | "rotate") => void;
  onEscape: () => void;
}

/**
 * One table on the floor plan, absolutely positioned at logical × scale
 * pixels. A wrapper carries the position and rotation; the table itself is a
 * `<button>` filling it, so it has a name, focus and Enter / Space in both
 * modes. In edit mode the resize and rotate handles are its siblings (not its
 * children), and a drag is previewed locally until it ends.
 */
export const FloorPlanTableNode = <T extends FloorPlanTable>({
  table,
  scale,
  mode,
  status,
  lock,
  isSelected,
  renderMeta,
  renderBadge,
  selectionStyle,
  lockedStyle,
  metaMinSize,
  showLockReason,
  labels,
  editHintId,
  onSelect,
  onClick,
  onGeometryChange,
  onGeometryCommit,
  onKeyboardEdit,
  onEscape,
}: FloorPlanTableNodeProps<T>) => {
  const metaId = useId();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef<Session | null>(null);
  /** The pointer that pressed this table already selected it. */
  const pressedRef = useRef(false);
  /** The last press moved the table: its click is not a click. */
  const movedRef = useRef(false);
  const [draft, setDraft] = useState<FloorPlanGeometry | null>(null);

  const geometry = draft ?? geometryOf(table);
  const isLocked = !!lock?.locked;
  const isInteractive = !isLocked || !!lock?.selectable;
  // A locked table never moves; `selectable` only keeps it selectable.
  const isEditable = mode === "edit" && !isLocked;
  const isChecked = isSelected && selectionStyle === "check";

  // What the node has room for at this scale: a side panel can narrow the
  // floor, and four lines in a ~60 px node turned into clipped, unreadable text.
  const pixelWidth = geometry.width * scale;
  const pixelHeight = geometry.height * scale;
  const pixelTop = geometry.posY * scale;
  const hasRoomForSeats = pixelHeight >= SEATS_MIN_PX;
  const hasRoomForMeta = pixelHeight >= metaMinSize && pixelWidth >= metaMinSize;
  const meta = hasRoomForMeta && renderMeta
    ? renderMeta(table, { width: pixelWidth, height: pixelHeight, scale })
    : null;
  const hasMeta = meta !== null && meta !== undefined && meta !== false && meta !== "";
  const badge = renderBadge?.(table, { width: pixelWidth, height: pixelHeight, scale });
  const hasBadge = badge !== null && badge !== undefined && badge !== false && badge !== "";
  const lockReason = isLocked ? (lock?.reason ?? labels.locked) : undefined;
  const showReason = showLockReason && isLocked && !!lock?.reason && hasRoomForMeta;

  const name = labels.tableName({
    label: table.label,
    seats: labels.seats(table.seats),
    status: status?.label || undefined,
    lockReason,
  });

  const describedBy =
    [hasMeta ? metaId : null, isEditable ? editHintId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  const wrapperStyle: CSSProperties = {
    left: geometry.posX * scale,
    top: pixelTop,
    width: pixelWidth,
    height: pixelHeight,
    transform: geometry.rotation ? `rotate(${geometry.rotation}deg)` : undefined,
  };

  // ── Pointer sessions (edit mode) ──────────────────────────────────────────

  const preview = (session: Session, next: FloorPlanGeometry) => {
    if (sameGeometry(next, session.last)) return;
    session.last = next;
    movedRef.current = true;
    setDraft(next);
    onGeometryChange?.(table.id, next);
  };

  const finish = (event: PointerEvent<HTMLElement>) => {
    const session = sessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    sessionRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!sameGeometry(session.last, session.start)) {
      onGeometryCommit?.(table.id, session.last);
    }
    setDraft(null);
  };

  const capture = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const isPrimaryPress = (event: PointerEvent<HTMLElement>) =>
    event.isPrimary && !(event.button > 0);

  const handleNodePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (mode !== "edit" || !isInteractive || !isPrimaryPress(event)) return;
    onSelect(table);
    pressedRef.current = true;
    movedRef.current = false;
    if (!isEditable) return;
    capture(event);
    const start = geometryOf(table);
    sessionRef.current = {
      kind: "move",
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      start,
      last: start,
    };
  };

  const handleNodePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const session = sessionRef.current;
    if (!session || session.kind !== "move" || session.pointerId !== event.pointerId || scale <= 0) {
      return;
    }
    const deltaX = (event.clientX - session.startClientX) / scale;
    const deltaY = (event.clientY - session.startClientY) / scale;
    preview(session, moveGeometry(session.start, deltaX, deltaY));
  };

  const handleResizePointerDown =
    (corner: FloorPlanResizeCorner) => (event: PointerEvent<HTMLSpanElement>) => {
      if (!isPrimaryPress(event)) return;
      event.stopPropagation();
      capture(event);
      const start = geometryOf(table);
      sessionRef.current = {
        kind: "resize",
        corner,
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        start,
        last: start,
      };
    };

  const handleResizePointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    const session = sessionRef.current;
    if (!session || session.kind !== "resize" || session.pointerId !== event.pointerId || scale <= 0) {
      return;
    }
    event.stopPropagation();
    const deltaX = (event.clientX - session.startClientX) / scale;
    const deltaY = (event.clientY - session.startClientY) / scale;
    preview(session, resizeGeometry(session.start, session.corner, deltaX, deltaY));
  };

  const handleRotatePointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    if (!isPrimaryPress(event)) return;
    event.stopPropagation();
    capture(event);
    // A rotated element's bounding box keeps the rotation center at its center.
    const rect = wrapperRef.current?.getBoundingClientRect();
    const centerX = rect ? rect.left + rect.width / 2 : event.clientX;
    const centerY = rect ? rect.top + rect.height / 2 : event.clientY;
    const start = geometryOf(table);
    sessionRef.current = {
      kind: "rotate",
      pointerId: event.pointerId,
      centerX,
      centerY,
      startAngle: pointerAngle(centerX, centerY, event.clientX, event.clientY),
      start,
      last: start,
    };
  };

  const handleRotatePointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    const session = sessionRef.current;
    if (!session || session.kind !== "rotate" || session.pointerId !== event.pointerId) return;
    event.stopPropagation();
    const angle = pointerAngle(session.centerX, session.centerY, event.clientX, event.clientY);
    // Shift turns freely; otherwise the handle clicks in 15 degree steps.
    const step = event.shiftKey ? 1 : FLOOR_PLAN_ROTATION_STEP;
    preview(session, rotateGeometry(session.start, angle - session.startAngle, step));
  };

  // ── Click and keyboard ────────────────────────────────────────────────────

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!isInteractive) {
      event.preventDefault();
      return;
    }
    const wasDrag = movedRef.current;
    const wasPressed = pressedRef.current;
    movedRef.current = false;
    pressedRef.current = false;
    // The end of a drag is not a click. Keyboard clicks (detail 0) always are.
    if (wasDrag && event.detail !== 0) return;
    // Keyboard and assistive-technology clicks select here; a pointer press
    // already did in pointerdown.
    if (mode === "edit" && !wasPressed) onSelect(table);
    onClick(table);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!isEditable) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === "Escape") {
      onEscape();
      return;
    }

    const step = event.shiftKey ? FLOOR_PLAN_GRID * LARGE_NUDGE_STEPS : FLOOR_PLAN_GRID;
    const current = geometryOf(table);
    let next: FloorPlanGeometry | null = null;
    let kind: "move" | "rotate" = "move";
    switch (event.key) {
      case "ArrowLeft":
        next = moveGeometry(current, -step, 0);
        break;
      case "ArrowRight":
        next = moveGeometry(current, step, 0);
        break;
      case "ArrowUp":
        next = moveGeometry(current, 0, -step);
        break;
      case "ArrowDown":
        next = moveGeometry(current, 0, step);
        break;
      case "r":
      case "R":
        kind = "rotate";
        next = rotateGeometry(
          current,
          event.shiftKey ? -FLOOR_PLAN_ROTATION_STEP : FLOOR_PLAN_ROTATION_STEP,
        );
        break;
      default:
        return;
    }

    event.preventDefault();
    if (!isSelected) onSelect(table);
    if (sameGeometry(next, current)) return;
    onGeometryChange?.(table.id, next);
    onGeometryCommit?.(table.id, next);
    onKeyboardEdit(table, next, kind);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  const showHandles = isEditable && isSelected;
  const rotateBelow = pixelTop < ROTATE_HANDLE_ROOM_PX;

  return (
    <div
      ref={wrapperRef}
      data-table-id={table.id}
      className={cn("absolute", isSelected && "z-10", draft && "z-20")}
      style={wrapperStyle}
    >
      {/* Deliberate raw <button>: an absolutely positioned, status-colored node
          can't be expressed by the Button variants (same precedent as the
          Modal and ConfirmDialog chrome buttons). */}
      <button
        type="button"
        aria-label={name}
        aria-pressed={isSelected}
        aria-disabled={isInteractive ? undefined : true}
        aria-describedby={describedBy}
        title={name}
        className={cn(
          "absolute inset-0 m-0 block h-full w-full border-2 p-0 select-none",
          table.shape === "round" ? "rounded-full" : "rounded-lg",
          getFloorPlanLook({
            tone: status?.tone,
            isSelected,
            isLocked,
            selectionStyle,
            lockedStyle,
          }),
          "transition-shadow duration-200 motion-reduce:transition-none",
          // No outline-none: it sets --tw-outline-style to none, and the focus outline
          // below would inherit it and never show.
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue-hover",
          isEditable && "cursor-move touch-none",
          isInteractive && !isEditable && "cursor-pointer",
          isInteractive && mode === "view" && "hover:shadow-md",
          !isInteractive && "cursor-not-allowed",
          // The ring covers 2-4 px outside the table; a selected table moves its
          // focus outline past it so the two stay distinct.
          isSelected && selectionStyle === "ring" && "focus-visible:outline-offset-[6px]",
        )}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onPointerDown={handleNodePointerDown}
        onPointerMove={handleNodePointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
      >
        {/* overflow-hidden lives here, not on the button, so the focus outline
            and the selection ring are not clipped. */}
        <span
          className={cn(
            "flex h-full w-full flex-col items-center justify-center gap-0.5 overflow-hidden px-1 py-0.5",
            table.shape === "round" ? "rounded-full" : "rounded-md",
          )}
        >
          <span className="inline-flex w-full items-center justify-center gap-1 text-xs leading-tight font-bold">
            {isLocked && (
              <FontAwesomeIcon icon={faLock} aria-hidden="true" className="text-2xs shrink-0" />
            )}
            <span className="truncate">{table.label}</span>
          </span>
          {hasRoomForSeats && (
            <span className="text-2xs inline-flex items-center gap-1 leading-tight font-medium opacity-80">
              <FontAwesomeIcon icon={faChair} aria-hidden="true" />
              {table.seats}
            </span>
          )}
          {hasMeta && (
            <span
              id={metaId}
              className="text-2xs flex w-full max-w-full min-w-0 flex-col items-center gap-0.5 leading-tight"
            >
              {meta}
            </span>
          )}
          {showReason && (
            <span className="text-2xs w-full truncate text-center leading-tight font-semibold">
              {lock?.reason}
            </span>
          )}
        </span>
        {/* Outside the clipped box, so the corner and the edge can overhang the
            table. aria-pressed already says the table is chosen. */}
        {isChecked && (
          <span
            aria-hidden="true"
            data-check=""
            className="bg-primary-blue-default ring-card absolute -top-2 -right-2 z-10 grid size-[22px] place-items-center rounded-full text-[11px] text-white ring-2"
          >
            <FontAwesomeIcon icon={faCheck} />
          </span>
        )}
        {hasBadge && (
          <span
            aria-hidden="true"
            data-badge=""
            className="absolute bottom-0 left-1/2 z-10 inline-flex whitespace-nowrap"
            // Centered on the bottom edge, then turned back about its own center
            // so it reads level on a rotated table.
            style={{
              transform: `translate(-50%, 50%)${
                geometry.rotation ? ` rotate(${-geometry.rotation}deg)` : ""
              }`,
            }}
          >
            {badge}
          </span>
        )}
      </button>

      {showHandles && (
        <>
          {RESIZE_CORNERS.map((corner) => (
            <span
              key={corner}
              aria-hidden="true"
              data-handle={corner}
              className={cn(
                // The ::before widens the 14 px dot to a ~34 px touch target.
                "bg-primary-blue-default absolute z-10 h-3.5 w-3.5 touch-none rounded-full border-2 border-white before:absolute before:-inset-2.5 before:rounded-full dark:border-slate-900",
                RESIZE_HANDLE_CLASSES[corner],
              )}
              onPointerDown={handleResizePointerDown(corner)}
              onPointerMove={handleResizePointerMove}
              onPointerUp={finish}
              onPointerCancel={finish}
            />
          ))}
          <span
            aria-hidden="true"
            className={cn(
              "bg-primary-blue-default pointer-events-none absolute left-1/2 h-3 w-0.5 -translate-x-1/2",
              rotateBelow ? "-bottom-3" : "-top-3",
            )}
          />
          <span
            aria-hidden="true"
            data-handle="rotate"
            className={cn(
              "bg-primary-blue-default absolute left-1/2 z-10 flex h-5 w-5 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-white text-white before:absolute before:-inset-2 before:rounded-full active:cursor-grabbing dark:border-slate-900",
              rotateBelow ? "-bottom-8" : "-top-8",
            )}
            onPointerDown={handleRotatePointerDown}
            onPointerMove={handleRotatePointerMove}
            onPointerUp={finish}
            onPointerCancel={finish}
          >
            <FontAwesomeIcon icon={faRotateRight} className="text-[9px]" />
          </span>
        </>
      )}
    </div>
  );
};

export default FloorPlanTableNode;
