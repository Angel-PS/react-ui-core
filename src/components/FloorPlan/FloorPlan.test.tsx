import { useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { FloorPlan } from "./FloorPlan";
import { FloorPlanCanvas } from "./FloorPlanCanvas";
import { FloorPlanLegend } from "./FloorPlanLegend";
import { FloorPlanTableSwatch } from "./FloorPlanTableSwatch";
import { FloorPlanZoneTabs } from "./FloorPlanZoneTabs";
import {
  FLOOR_PLAN_CHECKED_FILL,
  FLOOR_PLAN_HATCH,
  floorPlanTones,
  getFloorPlanLook,
  getFloorPlanToneStyle,
} from "./floorPlanTones";
import { useFloorPlanScale } from "./useFloorPlanScale";
import { FLOOR_PLAN_NO_ZONE } from "../../lib/floorPlan";
import type {
  FloorPlanGeometry,
  FloorPlanTable,
  FloorPlanTone,
  FloorPlanZone,
} from "../../types/floorPlan.type";

interface DemoTable extends FloorPlanTable {
  status: "free" | "busy";
  time?: string;
}

const table = (overrides: Partial<DemoTable> & Pick<DemoTable, "id" | "label">): DemoTable => ({
  seats: 4,
  shape: "rect",
  posX: 100,
  posY: 100,
  width: 80,
  height: 80,
  rotation: 0,
  zoneId: null,
  status: "free",
  ...overrides,
});

const ZONES: FloorPlanZone[] = [
  { id: "z1", name: "Terrace" },
  { id: "z2", name: "Hall" },
];

const TABLES: DemoTable[] = [
  table({ id: "t1", label: "Table 1", zoneId: "z1" }),
  table({ id: "t2", label: "Table 2", zoneId: "z2", posX: 300, status: "busy", seats: 2 }),
  table({ id: "t3", label: "Table 3", zoneId: null, posX: 500, seats: 1 }),
];

const tableButton = (name: string | RegExp) =>
  screen.getByRole("button", { name: typeof name === "string" ? new RegExp(`^${name}`) : name });

const wrapperOf = (button: HTMLElement) => button.parentElement as HTMLElement;

describe("FloorPlanCanvas — view mode", () => {
  it("renders every table as a named button inside a named region", () => {
    render(<FloorPlanCanvas tables={TABLES} />);
    expect(screen.getByRole("region", { name: "Floor plan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Table 1, 4 seats" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Table 2, 2 seats" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Table 3, 1 seat" })).toBeInTheDocument();
  });

  it("positions tables in logical × scale pixels and applies rotation", () => {
    render(<FloorPlanCanvas tables={[table({ id: "r", label: "R", posX: 120, posY: 40, rotation: 45 })]} />);
    const wrapper = wrapperOf(tableButton("R"));
    // jsdom has no layout: the canvas stays at scale 1 (1000 px wide).
    expect(wrapper.style.left).toBe("120px");
    expect(wrapper.style.top).toBe("40px");
    expect(wrapper.style.width).toBe("80px");
    expect(wrapper.style.transform).toBe("rotate(45deg)");
  });

  it("draws round tables as circles", () => {
    render(<FloorPlanCanvas tables={[table({ id: "o", label: "O", shape: "round" })]} />);
    expect(tableButton("O")).toHaveClass("rounded-full");
  });

  it("selects on click, reports the table, and toggles off on a second click", () => {
    const onSelectionChange = vi.fn();
    const onTableClick = vi.fn();
    render(
      <FloorPlanCanvas
        tables={TABLES}
        onSelectionChange={onSelectionChange}
        onTableClick={onTableClick}
      />,
    );
    const first = tableButton("Table 1");
    expect(first).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(first);
    expect(onSelectionChange).toHaveBeenLastCalledWith(["t1"]);
    expect(onTableClick).toHaveBeenLastCalledWith(TABLES[0]);
    expect(first).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(tableButton("Table 2"));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["t2"]);
    expect(first).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(tableButton("Table 2"));
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("follows a controlled selectedIds", () => {
    const onSelectionChange = vi.fn();
    const { rerender } = render(
      <FloorPlanCanvas tables={TABLES} selectedIds={["t2"]} onSelectionChange={onSelectionChange} />,
    );
    expect(tableButton("Table 2")).toHaveAttribute("aria-pressed", "true");
    expect(tableButton("Table 2")).toHaveClass("ring-2");
    // The focus outline clears the selection ring instead of drawing over it.
    expect(tableButton("Table 2")).toHaveClass("focus-visible:outline-offset-[6px]");
    expect(tableButton("Table 2")).not.toHaveClass("focus-visible:outline-offset-2");
    expect(tableButton("Table 1")).toHaveClass("focus-visible:outline-offset-2");

    fireEvent.click(tableButton("Table 1"));
    expect(onSelectionChange).toHaveBeenCalledWith(["t1"]);
    // Still controlled: nothing changes until the parent passes new ids.
    expect(tableButton("Table 1")).toHaveAttribute("aria-pressed", "false");

    rerender(<FloorPlanCanvas tables={TABLES} selectedIds={["t1"]} />);
    expect(tableButton("Table 1")).toHaveAttribute("aria-pressed", "true");
  });

  it("selects several tables in multiple mode", () => {
    const onSelectionChange = vi.fn();
    render(
      <FloorPlanCanvas
        tables={TABLES}
        selectionMode="multiple"
        onSelectionChange={onSelectionChange}
      />,
    );
    fireEvent.click(tableButton("Table 1"));
    fireEvent.click(tableButton("Table 3"));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["t1", "t3"]);
    fireEvent.click(tableButton("Table 1"));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["t3"]);
  });

  it("colors tables by status and reads the status label", () => {
    render(
      <FloorPlanCanvas
        tables={TABLES}
        getStatus={(t) =>
          t.status === "busy" ? { tone: "warning", label: "Occupied" } : { tone: "success", label: "Free" }
        }
      />,
    );
    const busy = screen.getByRole("button", { name: "Table 2, 2 seats, Occupied" });
    expect(busy).toHaveClass("bg-amber-50", "dark:bg-amber-950/40");
    expect(screen.getByRole("button", { name: "Table 1, 4 seats, Free" })).toHaveClass("bg-emerald-50");
  });

  it("falls back to the neutral tone without getStatus", () => {
    render(<FloorPlanCanvas tables={[TABLES[0]]} />);
    expect(tableButton("Table 1")).toHaveClass("bg-gray-50", "dark:bg-slate-800");
  });

  it("renders renderMeta when there is room and describes the table with it", () => {
    const renderMeta = vi.fn((t: DemoTable) => (t.time ? <span>{t.time}</span> : null));
    render(
      <FloorPlanCanvas
        tables={[table({ id: "m", label: "M", time: "8:00 PM" }), table({ id: "n", label: "N", posX: 400 })]}
        renderMeta={renderMeta}
      />,
    );
    const button = tableButton("M");
    expect(within(button).getByText("8:00 PM")).toBeInTheDocument();
    expect(button).toHaveAccessibleDescription("8:00 PM");
    expect(renderMeta).toHaveBeenCalledWith(
      expect.objectContaining({ id: "m" }),
      { width: 80, height: 80, scale: 1 },
    );
    // A table whose meta is empty gets no description.
    expect(tableButton("N")).not.toHaveAttribute("aria-describedby");
  });

  it("hides renderMeta and the seats on tables too small for them", () => {
    render(
      <FloorPlanCanvas
        tables={[table({ id: "s", label: "S", width: 60, height: 40 })]}
        renderMeta={() => <span>8:00 PM</span>}
      />,
    );
    const button = tableButton("S");
    expect(within(button).queryByText("8:00 PM")).not.toBeInTheDocument();
    expect(within(button).queryByText("4")).not.toBeInTheDocument();
  });

  it("honours metaMinSize", () => {
    render(
      <FloorPlanCanvas
        tables={[table({ id: "s", label: "S", width: 60, height: 60 })]}
        renderMeta={() => <span>8:00 PM</span>}
        metaMinSize={56}
      />,
    );
    expect(within(tableButton("S")).getByText("8:00 PM")).toBeInTheDocument();
  });

  it("shows the empty state, or the default text", () => {
    const { rerender } = render(<FloorPlanCanvas tables={[]} />);
    expect(screen.getByText("No tables to show")).toBeInTheDocument();
    rerender(<FloorPlanCanvas tables={[]} emptyState={<p>Nothing here</p>} />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    rerender(<FloorPlanCanvas tables={[]} emptyState={null} />);
    expect(screen.queryByText("No tables to show")).not.toBeInTheDocument();
  });

  it("has a visible keyboard focus style on tables", () => {
    render(<FloorPlanCanvas tables={[TABLES[0]]} minScale={2} />);
    const button = tableButton("Table 1");
    expect(button).toHaveClass("focus-visible:outline-2");
    expect(button).toHaveClass("motion-reduce:transition-none");
    // Tailwind 4's outline-none sets --tw-outline-style: none, which the
    // focus-visible outline inherits: the focus would never show.
    expect(button).not.toHaveClass("outline-none");
    expect(screen.getByRole("region")).not.toHaveClass("outline-none");
  });
});

describe("FloorPlanCanvas — locked tables", () => {
  const getLock = (t: DemoTable) =>
    t.id === "t2" ? { locked: true, reason: "Taken at this hour" } : null;

  it("can't be selected or clicked, and says why", () => {
    const onSelectionChange = vi.fn();
    const onTableClick = vi.fn();
    render(
      <FloorPlanCanvas
        tables={TABLES}
        getLock={getLock}
        onSelectionChange={onSelectionChange}
        onTableClick={onTableClick}
      />,
    );
    const locked = screen.getByRole("button", { name: "Table 2, 2 seats, Taken at this hour" });
    expect(locked).toHaveAttribute("aria-disabled", "true");
    expect(locked).toHaveClass("opacity-60", "cursor-not-allowed");
    expect(within(locked).getByText("Taken at this hour")).toBeInTheDocument();

    fireEvent.click(locked);
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(onTableClick).not.toHaveBeenCalled();
    expect(locked).toHaveAttribute("aria-pressed", "false");
  });

  it("uses labels.locked when there is no reason", () => {
    render(<FloorPlanCanvas tables={[TABLES[0]]} getLock={() => ({ locked: true })} />);
    expect(screen.getByRole("button", { name: "Table 1, 4 seats, Unavailable" })).toBeInTheDocument();
  });

  it("keeps the reason off the table with showLockReason={false}", () => {
    render(<FloorPlanCanvas tables={TABLES} getLock={getLock} showLockReason={false} />);
    const locked = tableButton("Table 2");
    expect(within(locked).queryByText("Taken at this hour")).not.toBeInTheDocument();
    expect(locked).toHaveAccessibleName(/Taken at this hour/);
  });

  it("stays selectable with selectable: true", () => {
    const onTableClick = vi.fn();
    render(
      <FloorPlanCanvas
        tables={TABLES}
        getLock={(t) => (t.id === "t2" ? { locked: true, reason: "Another waiter", selectable: true } : null)}
        onTableClick={onTableClick}
      />,
    );
    const locked = tableButton("Table 2");
    expect(locked).not.toHaveAttribute("aria-disabled");
    fireEvent.click(locked);
    expect(onTableClick).toHaveBeenCalledWith(TABLES[1]);
    expect(locked).toHaveAttribute("aria-pressed", "true");
  });

  it("can't be moved in edit mode", () => {
    const onGeometryCommit = vi.fn();
    render(
      <FloorPlanCanvas
        mode="edit"
        tables={TABLES}
        getLock={getLock}
        onGeometryCommit={onGeometryCommit}
      />,
    );
    const locked = tableButton("Table 2");
    fireEvent.pointerDown(locked, { pointerId: 1, isPrimary: true, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(locked, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(locked, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.keyDown(locked, { key: "ArrowRight" });
    expect(onGeometryCommit).not.toHaveBeenCalled();
  });
});

describe("FloorPlanCanvas — selection and lock looks", () => {
  const getLock = (t: DemoTable) =>
    t.id === "t2" ? { locked: true, reason: "Until 9:00 PM" } : null;

  it("rings a selected table by default, over its status colors", () => {
    render(
      <FloorPlanCanvas
        tables={TABLES}
        selectedIds={["t1"]}
        getStatus={() => ({ tone: "success" })}
      />,
    );
    const chosen = tableButton("Table 1");
    expect(chosen).toHaveClass("ring-2", "ring-primary-blue-default", "bg-emerald-50");
    expect(chosen.querySelector("[data-check]")).toBeNull();
  });

  it('selectionStyle="check" fills a chosen table with the brand and puts a check on it', () => {
    render(
      <FloorPlanCanvas
        tables={TABLES}
        selectedIds={["t1"]}
        selectionStyle="check"
        getStatus={() => ({ tone: "neutral" })}
      />,
    );
    const chosen = tableButton("Table 1");
    expect(chosen).toHaveAttribute("aria-pressed", "true");
    expect(chosen).toHaveClass("bg-primary-blue-lightest", "border-primary-blue-default");
    expect(chosen).not.toHaveClass("ring-2");
    // The tone's dark: background would win over the brand fill in dark mode.
    expect(chosen).not.toHaveClass("bg-gray-50");
    expect(chosen).not.toHaveClass("dark:bg-slate-800");
    const check = chosen.querySelector("[data-check]");
    expect(check).toHaveAttribute("aria-hidden", "true");
    // Outside the clipped box, so it can overhang the corner.
    expect(check?.parentElement).toBe(chosen);
    expect(chosen).toHaveAccessibleName("Table 1, 4 seats");

    const other = tableButton("Table 2");
    expect(other).toHaveClass("bg-gray-50");
    expect(other.querySelector("[data-check]")).toBeNull();
  });

  it("dims a locked table by default", () => {
    render(<FloorPlanCanvas tables={TABLES} getLock={getLock} />);
    expect(tableButton("Table 2")).toHaveClass("opacity-60");
  });

  it('lockedStyle="hatch" stripes a locked table instead of fading its text', () => {
    render(
      <FloorPlanCanvas
        tables={TABLES}
        getLock={getLock}
        lockedStyle="hatch"
        getStatus={(t) => ({ tone: t.id === "t2" ? "muted" : "neutral" })}
        renderMeta={(t) => (t.id === "t2" ? <span>Until 9:00 PM</span> : null)}
        showLockReason={false}
      />,
    );
    const taken = tableButton("Table 2");
    expect(taken).not.toHaveClass("opacity-60");
    expect(taken).toHaveClass("border-dashed", FLOOR_PLAN_HATCH, "text-gray-600");
    expect(taken).toHaveAttribute("aria-disabled", "true");
    expect(within(taken).getByText("Until 9:00 PM")).toBeInTheDocument();
    expect(tableButton("Table 1")).not.toHaveClass(FLOOR_PLAN_HATCH);
  });
});

describe("FloorPlanCanvas — renderBadge", () => {
  it("draws the badge on the table's bottom edge, hidden from screen readers", () => {
    const renderBadge = vi.fn((t: DemoTable) => (t.time ? <span>{t.time}</span> : null));
    render(
      <FloorPlanCanvas
        tables={[
          table({ id: "m", label: "M", time: "8:00 PM" }),
          table({ id: "n", label: "N", posX: 400 }),
        ]}
        renderBadge={renderBadge}
      />,
    );
    const button = tableButton("M");
    const badge = button.querySelector("[data-badge]") as HTMLElement;
    expect(badge).toHaveTextContent("8:00 PM");
    expect(badge).toHaveAttribute("aria-hidden", "true");
    expect(badge.parentElement).toBe(button);
    expect(badge).toHaveClass("absolute", "bottom-0", "left-1/2");
    expect(badge.style.transform).toBe("translate(-50%, 50%)");
    // Not a description, unlike renderMeta: the name must already say it.
    expect(button).not.toHaveAttribute("aria-describedby");
    expect(button).toHaveAccessibleName("M, 4 seats");
    expect(renderBadge).toHaveBeenCalledWith(expect.objectContaining({ id: "m" }), {
      width: 80,
      height: 80,
      scale: 1,
    });
    expect(tableButton("N").querySelector("[data-badge]")).toBeNull();
  });

  it("draws it on tables too small for renderMeta", () => {
    render(
      <FloorPlanCanvas
        tables={[table({ id: "s", label: "S", width: 40, height: 40 })]}
        renderBadge={() => <span>8:00 PM</span>}
      />,
    );
    expect(tableButton("S").querySelector("[data-badge]")).toHaveTextContent("8:00 PM");
  });

  it("turns back a rotated table's badge so it reads level", () => {
    render(
      <FloorPlanCanvas
        tables={[table({ id: "r", label: "R", rotation: 30 })]}
        renderBadge={() => <span>8:00 PM</span>}
      />,
    );
    const badge = tableButton("R").querySelector("[data-badge]") as HTMLElement;
    expect(badge.style.transform).toBe("translate(-50%, 50%) rotate(-30deg)");
  });

  it("a press on the badge is a press on its table", () => {
    const onTableClick = vi.fn();
    render(
      <FloorPlanCanvas
        tables={[table({ id: "m", label: "M" })]}
        renderBadge={() => <span>8:00 PM</span>}
        onTableClick={onTableClick}
      />,
    );
    fireEvent.click(screen.getByText("8:00 PM"));
    expect(onTableClick).toHaveBeenCalledWith(expect.objectContaining({ id: "m" }));
  });
});

describe("FloorPlanCanvas — edit mode", () => {
  /** Applies commits back into the tables, as a real editor would. */
  const Editor = ({
    onCommit,
    onChange,
    initialSelected = [],
  }: {
    onCommit?: (id: string, geometry: FloorPlanGeometry) => void;
    onChange?: (id: string, geometry: FloorPlanGeometry) => void;
    initialSelected?: string[];
  }) => {
    const [tables, setTables] = useState(TABLES);
    const [selected, setSelected] = useState<string[]>(initialSelected);
    return (
      <FloorPlanCanvas
        mode="edit"
        tables={tables}
        selectedIds={selected}
        onSelectionChange={setSelected}
        onGeometryChange={onChange}
        onGeometryCommit={(id, geometry) => {
          onCommit?.(id, geometry);
          setTables((prev) => prev.map((t) => (t.id === id ? { ...t, ...geometry } : t)));
        }}
      />
    );
  };

  it("drag end produces the new, snapped position", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(<Editor onChange={onChange} onCommit={onCommit} />);
    const button = tableButton("Table 1");

    fireEvent.pointerDown(button, { pointerId: 1, isPrimary: true, clientX: 100, clientY: 100 });
    expect(button).toHaveAttribute("aria-pressed", "true");
    fireEvent.pointerMove(button, { pointerId: 1, clientX: 146, clientY: 77 });
    // Live preview while dragging.
    expect(onChange).toHaveBeenLastCalledWith("t1", {
      posX: 150,
      posY: 80,
      width: 80,
      height: 80,
      rotation: 0,
    });
    expect(wrapperOf(button).style.left).toBe("150px");
    expect(onCommit).not.toHaveBeenCalled();

    fireEvent.pointerUp(button, { pointerId: 1, clientX: 146, clientY: 77 });
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith("t1", {
      posX: 150,
      posY: 80,
      width: 80,
      height: 80,
      rotation: 0,
    });
    expect(wrapperOf(button).style.left).toBe("150px");
    expect(wrapperOf(button).style.top).toBe("80px");
  });

  it("snaps back without a commit handler that updates the tables", () => {
    const onGeometryCommit = vi.fn();
    render(<FloorPlanCanvas mode="edit" tables={TABLES} onGeometryCommit={onGeometryCommit} />);
    const button = tableButton("Table 1");
    fireEvent.pointerDown(button, { pointerId: 1, isPrimary: true, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(button, { pointerId: 1, clientX: 200, clientY: 0 });
    fireEvent.pointerUp(button, { pointerId: 1, clientX: 200, clientY: 0 });
    expect(onGeometryCommit).toHaveBeenCalledWith("t1", expect.objectContaining({ posX: 300 }));
    expect(wrapperOf(button).style.left).toBe("100px");
  });

  it("does not commit or click when the pointer did not move the table", () => {
    const onGeometryCommit = vi.fn();
    const onTableClick = vi.fn();
    render(
      <FloorPlanCanvas
        mode="edit"
        tables={TABLES}
        onGeometryCommit={onGeometryCommit}
        onTableClick={onTableClick}
      />,
    );
    const button = tableButton("Table 1");
    fireEvent.pointerDown(button, { pointerId: 1, isPrimary: true, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(button, { pointerId: 1, clientX: 12, clientY: 11 });
    fireEvent.pointerUp(button, { pointerId: 1, clientX: 12, clientY: 11 });
    fireEvent.click(button, { detail: 1 });
    expect(onGeometryCommit).not.toHaveBeenCalled();
    expect(onTableClick).toHaveBeenCalledTimes(1);
  });

  it("does not report the click that ends a drag", () => {
    const onTableClick = vi.fn();
    render(<FloorPlanCanvas mode="edit" tables={TABLES} onTableClick={onTableClick} />);
    const button = tableButton("Table 1");
    fireEvent.pointerDown(button, { pointerId: 1, isPrimary: true, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(button, { pointerId: 1, clientX: 50, clientY: 0 });
    fireEvent.pointerUp(button, { pointerId: 1, clientX: 50, clientY: 0 });
    fireEvent.click(button, { detail: 1 });
    expect(onTableClick).not.toHaveBeenCalled();
  });

  it("ignores a second finger and the right mouse button", () => {
    const onGeometryCommit = vi.fn();
    const onSelectionChange = vi.fn();
    render(
      <FloorPlanCanvas
        mode="edit"
        tables={TABLES}
        onGeometryCommit={onGeometryCommit}
        onSelectionChange={onSelectionChange}
      />,
    );
    const button = tableButton("Table 1");
    fireEvent.pointerDown(button, { pointerId: 7, isPrimary: false, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(button, { pointerId: 7, clientX: 50, clientY: 0 });
    fireEvent.pointerUp(button, { pointerId: 7, clientX: 50, clientY: 0 });
    fireEvent.pointerDown(button, { pointerId: 8, isPrimary: true, button: 2, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(button, { pointerId: 8, clientX: 50, clientY: 0 });
    fireEvent.pointerUp(button, { pointerId: 8, clientX: 50, clientY: 0 });
    expect(onGeometryCommit).not.toHaveBeenCalled();
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("resizes from a corner handle of the selected table", () => {
    const onCommit = vi.fn();
    const { container } = render(<Editor onCommit={onCommit} initialSelected={["t1"]} />);
    const handle = container.querySelector('[data-table-id="t1"] [data-handle="se"]') as HTMLElement;
    expect(handle).toBeInTheDocument();
    // Only the selected table has handles.
    expect(container.querySelector('[data-table-id="t2"] [data-handle]')).toBeNull();

    fireEvent.pointerDown(handle, { pointerId: 2, isPrimary: true, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(handle, { pointerId: 2, clientX: 41, clientY: 19 });
    fireEvent.pointerUp(handle, { pointerId: 2, clientX: 41, clientY: 19 });
    expect(onCommit).toHaveBeenCalledWith("t1", {
      posX: 100,
      posY: 100,
      width: 120,
      height: 100,
      rotation: 0,
    });
    expect(wrapperOf(tableButton("Table 1")).style.width).toBe("120px");
  });

  it("rotates with the rotate handle in 15 degree steps", () => {
    const onCommit = vi.fn();
    const { container } = render(<Editor onCommit={onCommit} initialSelected={["t1"]} />);
    const wrapper = container.querySelector('[data-table-id="t1"]') as HTMLElement;
    wrapper.getBoundingClientRect = () =>
      ({ left: 100, top: 100, width: 80, height: 80, right: 180, bottom: 180, x: 100, y: 100, toJSON: () => ({}) }) as DOMRect;
    const handle = container.querySelector('[data-table-id="t1"] [data-handle="rotate"]') as HTMLElement;

    // Straight above the center (140, 140), then a quarter turn to its right (plus a bit).
    fireEvent.pointerDown(handle, { pointerId: 3, isPrimary: true, clientX: 140, clientY: 100 });
    fireEvent.pointerMove(handle, { pointerId: 3, clientX: 180, clientY: 145 });
    fireEvent.pointerUp(handle, { pointerId: 3, clientX: 180, clientY: 145 });
    expect(onCommit).toHaveBeenCalledWith("t1", expect.objectContaining({ rotation: 90 }));
    expect(wrapper.style.transform).toBe("rotate(90deg)");
  });

  it("moves with the arrow keys and announces it", () => {
    const onCommit = vi.fn();
    render(<Editor onCommit={onCommit} />);
    const button = tableButton("Table 1");
    button.focus();

    fireEvent.keyDown(button, { key: "ArrowRight" });
    expect(onCommit).toHaveBeenLastCalledWith("t1", expect.objectContaining({ posX: 110, posY: 100 }));
    expect(button).toHaveAttribute("aria-pressed", "true");

    fireEvent.keyDown(button, { key: "ArrowDown", shiftKey: true });
    expect(onCommit).toHaveBeenLastCalledWith("t1", expect.objectContaining({ posX: 110, posY: 150 }));
    expect(screen.getByRole("status")).toHaveTextContent("Table 1 moved to 110, 150");
  });

  it("rotates with R and Shift+R", () => {
    const onCommit = vi.fn();
    render(<Editor onCommit={onCommit} />);
    const button = tableButton("Table 1");
    fireEvent.keyDown(button, { key: "r" });
    expect(onCommit).toHaveBeenLastCalledWith("t1", expect.objectContaining({ rotation: 15 }));
    fireEvent.keyDown(button, { key: "R", shiftKey: true });
    fireEvent.keyDown(button, { key: "R", shiftKey: true });
    expect(onCommit).toHaveBeenLastCalledWith("t1", expect.objectContaining({ rotation: 345 }));
    expect(screen.getByRole("status")).toHaveTextContent("Table 1 rotated to 345 degrees");
  });

  it("leaves browser shortcuts alone", () => {
    const onCommit = vi.fn();
    render(<Editor onCommit={onCommit} />);
    fireEvent.keyDown(tableButton("Table 1"), { key: "r", ctrlKey: true });
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("describes tables with the keyboard help", () => {
    render(<FloorPlanCanvas mode="edit" tables={[TABLES[0]]} />);
    expect(tableButton("Table 1")).toHaveAccessibleDescription(/Arrow keys move the table/);
  });

  it("clears the selection on an empty-space press and on Escape", () => {
    const onSelectionChange = vi.fn();
    render(
      <FloorPlanCanvas
        mode="edit"
        tables={TABLES}
        selectedIds={["t1"]}
        onSelectionChange={onSelectionChange}
      />,
    );
    const surface = screen.getByRole("region").firstElementChild as HTMLElement;
    fireEvent.pointerDown(surface);
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);

    onSelectionChange.mockClear();
    fireEvent.keyDown(tableButton("Table 1"), { key: "Escape" });
    expect(onSelectionChange).toHaveBeenCalledWith([]);
  });

  it("selects with Enter / click from the keyboard, and never toggles off", () => {
    const onSelectionChange = vi.fn();
    const onTableClick = vi.fn();
    render(
      <FloorPlanCanvas
        mode="edit"
        tables={TABLES}
        onSelectionChange={onSelectionChange}
        onTableClick={onTableClick}
      />,
    );
    const button = tableButton("Table 1");
    fireEvent.click(button);
    expect(onSelectionChange).toHaveBeenCalledWith(["t1"]);
    expect(onTableClick).toHaveBeenCalledWith(TABLES[0]);
    onSelectionChange.mockClear();
    fireEvent.click(button);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("draws the snap grid only in edit mode", () => {
    const { container, rerender } = render(<FloorPlanCanvas mode="edit" tables={TABLES} />);
    expect(container.querySelectorAll('[aria-hidden="true"][style*="radial-gradient"]')).toHaveLength(2);
    rerender(<FloorPlanCanvas mode="view" tables={TABLES} />);
    expect(container.querySelectorAll('[style*="radial-gradient"]')).toHaveLength(0);
  });
});

describe("FloorPlanCanvas — minScale", () => {

  beforeEach(() => {
    // A 320 px phone-width container.
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get() {
        return 320;
      },
    });
  });

  afterEach(() => {
    // Back to jsdom's own (Element.prototype) clientWidth of 0.
    delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  });

  it("shrinks to the container width by default", () => {
    render(<FloorPlanCanvas tables={[TABLES[0]]} />);
    const region = screen.getByRole("region");
    expect(region).not.toHaveAttribute("tabindex");
    expect(region).toHaveClass("overflow-hidden");
    expect(wrapperOf(tableButton("Table 1")).style.width).toBe("25.6px");
  });

  it("stops shrinking at minScale and scrolls instead", () => {
    render(<FloorPlanCanvas tables={[TABLES[0]]} minScale={0.55} />);
    const region = screen.getByRole("region");
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("overflow-x-auto");
    const surface = region.firstElementChild as HTMLElement;
    expect(surface.style.width).toBe("550px");
    expect(parseFloat(surface.style.height)).toBeCloseTo(385);
    const wrapper = wrapperOf(tableButton("Table 1"));
    expect(parseFloat(wrapper.style.width)).toBeCloseTo(44);
    expect(parseFloat(wrapper.style.left)).toBeCloseTo(55);
  });

  it("does not scroll when the container is wider than minScale needs", () => {
    render(<FloorPlanCanvas tables={[TABLES[0]]} minScale={0.2} />);
    expect(screen.getByRole("region")).not.toHaveAttribute("tabindex");
  });
});

describe("useFloorPlanScale", () => {
  it("follows the ResizeObserver", () => {
    let callback: ResizeObserverCallback = () => {};
    const disconnect = vi.fn();
    class FakeResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        callback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect = disconnect;
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);

    const Probe = () => {
      const { containerRef, scale, scrollable } = useFloorPlanScale(0.4);
      return (
        <div ref={containerRef} data-testid="probe">
          {scale}:{String(scrollable)}
        </div>
      );
    };
    const { unmount } = render(<Probe />);
    expect(screen.getByTestId("probe")).toHaveTextContent("1:false");

    act(() => callback([{ contentRect: { width: 500 } } as ResizeObserverEntry], {} as ResizeObserver));
    expect(screen.getByTestId("probe")).toHaveTextContent("0.5:false");

    act(() => callback([{ contentRect: { width: 300 } } as ResizeObserverEntry], {} as ResizeObserver));
    expect(screen.getByTestId("probe")).toHaveTextContent("0.4:true");

    unmount();
    expect(disconnect).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("FloorPlan — zones", () => {
  it("shows every zone by default, with zone tabs and a No zone tab", () => {
    render(<FloorPlan tables={TABLES} zones={ZONES} />);
    const group = screen.getByRole("group", { name: "Zones" });
    expect(within(group).getByRole("button", { name: "All zones" })).toHaveAttribute("aria-pressed", "true");
    expect(within(group).getByRole("button", { name: "Terrace" })).toBeInTheDocument();
    expect(within(group).getByRole("button", { name: "No zone" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Table/ })).toHaveLength(3);
  });

  it("switches zones (uncontrolled) and reports them", () => {
    const onZoneChange = vi.fn();
    render(<FloorPlan tables={TABLES} zones={ZONES} onZoneChange={onZoneChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Terrace" }));
    expect(onZoneChange).toHaveBeenLastCalledWith("z1");
    expect(screen.getByRole("button", { name: "Terrace" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("button", { name: /^Table/ }).map((b) => b.getAttribute("aria-label"))).toEqual([
      "Table 1, 4 seats",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "No zone" }));
    expect(onZoneChange).toHaveBeenLastCalledWith(FLOOR_PLAN_NO_ZONE);
    expect(screen.getAllByRole("button", { name: /^Table/ })).toHaveLength(1);
    expect(tableButton("Table 3")).toBeInTheDocument();
  });

  it("follows a controlled activeZoneId", () => {
    const onZoneChange = vi.fn();
    const { rerender } = render(
      <FloorPlan tables={TABLES} zones={ZONES} activeZoneId="z2" onZoneChange={onZoneChange} />,
    );
    expect(screen.getAllByRole("button", { name: /^Table/ })).toHaveLength(1);
    expect(tableButton("Table 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "All zones" }));
    expect(onZoneChange).toHaveBeenCalledWith(null);
    // Controlled: still Hall until the parent changes it.
    expect(screen.getAllByRole("button", { name: /^Table/ })).toHaveLength(1);

    rerender(<FloorPlan tables={TABLES} zones={ZONES} activeZoneId={null} />);
    expect(screen.getAllByRole("button", { name: /^Table/ })).toHaveLength(3);
  });

  it("puts tables of an unknown zone in the No zone bucket", () => {
    const tables = [table({ id: "x", label: "Orphan", zoneId: "deleted" }), TABLES[0]];
    render(<FloorPlan tables={tables} zones={ZONES} activeZoneId={FLOOR_PLAN_NO_ZONE} />);
    expect(screen.getAllByRole("button", { name: /^(Orphan|Table)/ })).toHaveLength(1);
    expect(tableButton("Orphan")).toBeInTheDocument();
  });

  it("hides the No zone tab when every table has a zone", () => {
    render(<FloorPlan tables={TABLES.slice(0, 2)} zones={ZONES} />);
    expect(screen.queryByRole("button", { name: "No zone" })).not.toBeInTheDocument();
  });

  it("hides the zone tabs without zones, or with showZoneTabs={false}", () => {
    const { rerender } = render(<FloorPlan tables={TABLES} />);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    rerender(<FloorPlan tables={TABLES} zones={ZONES} showZoneTabs={false} />);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("forwards the canvas props", () => {
    const onTableClick = vi.fn();
    render(<FloorPlan tables={TABLES} zones={ZONES} onTableClick={onTableClick} />);
    fireEvent.click(tableButton("Table 2"));
    expect(onTableClick).toHaveBeenCalledWith(TABLES[1]);
  });
});

describe("FloorPlanZoneTabs", () => {
  it("chips are at least 44 px tall and report the zone", () => {
    const onChange = vi.fn();
    render(<FloorPlanZoneTabs zones={ZONES} activeZoneId="z1" onChange={onChange} showNoZone />);
    const hall = screen.getByRole("button", { name: "Hall" });
    expect(hall).toHaveClass("min-h-11");
    expect(hall).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(hall);
    expect(onChange).toHaveBeenCalledWith("z2");
  });
});

describe("labels", () => {
  it("translates every string", () => {
    render(
      <FloorPlan
        mode="edit"
        tables={[...TABLES.slice(0, 2), table({ id: "t3", label: "Mesa 3", posX: 500 })]}
        zones={ZONES}
        getStatus={() => ({ tone: "success", label: "Libre" })}
        getLock={(t) => (t.id === "t2" ? { locked: true } : null)}
        labels={{
          region: "Plano del salón",
          zones: "Zonas",
          allZones: "Todas",
          noZone: "Sin zona",
          seats: (n) => `${n} asientos`,
          locked: "No disponible",
          tableName: ({ label, seats, status, lockReason }) =>
            [label, seats, status, lockReason].filter(Boolean).join(" · "),
          editHint: "Usa las flechas",
          moved: (label, g) => `${label} movida a ${g.posX}, ${g.posY}`,
        }}
      />,
    );
    expect(screen.getByRole("region", { name: "Plano del salón" })).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "Zonas" });
    expect(within(group).getByRole("button", { name: "Todas" })).toBeInTheDocument();
    expect(within(group).getByRole("button", { name: "Sin zona" })).toBeInTheDocument();
    const mesa = screen.getByRole("button", { name: "Mesa 3 · 4 asientos · Libre" });
    expect(mesa).toHaveAccessibleDescription("Usa las flechas");
    expect(screen.getByRole("button", { name: "Table 2 · 2 asientos · Libre · No disponible" })).toBeInTheDocument();

    fireEvent.keyDown(mesa, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).toHaveTextContent("Mesa 3 movida a 490, 100");
  });

  it("translates the empty text and the legend", () => {
    render(
      <>
        <FloorPlanCanvas tables={[]} labels={{ empty: "Sin mesas" }} />
        <FloorPlanLegend items={[{ tone: "success", label: "Libre" }]} labels={{ legend: "Estados" }} />
      </>,
    );
    expect(screen.getByText("Sin mesas")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Estados" })).toBeInTheDocument();
  });
});

describe("FloorPlanLegend", () => {
  it("lists each tone with its dot", () => {
    render(
      <FloorPlanLegend
        items={[
          { tone: "success", label: "Free" },
          { tone: "warning", label: "Occupied" },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "Table status" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[1]).toHaveTextContent("Occupied");
    expect(items[1].querySelector('[aria-hidden="true"]')).toHaveClass("bg-amber-400");
  });
});

describe("FloorPlanLegend — swatches", () => {
  it("draws an item's swatch instead of its dot", () => {
    render(
      <FloorPlanLegend
        items={[
          { tone: "success", label: "Free" },
          { label: "Reserved", swatch: <span data-testid="pill">8:00</span> },
          {
            label: "Taken",
            swatch: <FloorPlanTableSwatch tone="muted" locked lockedStyle="hatch" />,
          },
        ]}
      />,
    );
    const items = within(screen.getByRole("list", { name: "Table status" })).getAllByRole(
      "listitem",
    );
    expect(items).toHaveLength(3);
    expect(within(items[1]).getByTestId("pill").parentElement).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(items[1].querySelector(".rounded-full")).toBeNull();
    expect(items[2].querySelector(".border-dashed")).toHaveClass(FLOOR_PLAN_HATCH);
    expect(items[2]).toHaveTextContent("Taken");
  });
});

describe("FloorPlanTableSwatch", () => {
  it("is drawn with the floor's own look", () => {
    const { container } = render(
      <>
        <FloorPlanTableSwatch />
        <FloorPlanTableSwatch selected selectionStyle="check" />
        <FloorPlanTableSwatch tone="muted" locked />
        <FloorPlanTableSwatch selected shape="round" />
      </>,
    );
    const [free, chosen, dimmed, ringed] = Array.from(container.children) as HTMLElement[];
    for (const swatch of [free, chosen, dimmed, ringed]) {
      expect(swatch).toHaveAttribute("aria-hidden", "true");
    }
    expect(free).toHaveClass("bg-gray-50", "dark:bg-slate-800", "rounded-[4px]");
    expect(chosen).toHaveClass(
      "bg-primary-blue-lightest",
      "border-primary-blue-default",
      "shadow-none",
    );
    expect(dimmed).toHaveClass("opacity-60", "border-dashed");
    expect(ringed).toHaveClass("rounded-full", "ring-2", "ring-offset-1");
    expect(ringed).not.toHaveClass("ring-offset-2");
  });
});

describe("getFloorPlanLook", () => {
  it("puts the tone, the lock and the selection together", () => {
    expect(getFloorPlanLook({})).toBe(floorPlanTones.neutral.fill);
    expect(getFloorPlanLook({ tone: "success", isSelected: true })).toMatch(/ring-2/);
    expect(getFloorPlanLook({ tone: "success", isSelected: true, selectionStyle: "check" })).toBe(
      FLOOR_PLAN_CHECKED_FILL,
    );
    const hatched = getFloorPlanLook({ tone: "muted", isLocked: true, lockedStyle: "hatch" });
    expect(hatched).toContain(FLOOR_PLAN_HATCH);
    expect(hatched).not.toContain("opacity-60");
    expect(getFloorPlanLook({ isLocked: true })).toContain("opacity-60");
  });
});

describe("floorPlanTones", () => {
  const tones: FloorPlanTone[] = ["neutral", "success", "warning", "danger", "info", "muted"];

  it("every tone has a dark variant for its fill and pill", () => {
    for (const tone of tones) {
      expect(floorPlanTones[tone].fill).toMatch(/dark:bg-/);
      expect(floorPlanTones[tone].fill).toMatch(/dark:text-/);
      expect(floorPlanTones[tone].pill).toMatch(/dark:bg-/);
    }
  });

  it("keeps the BluePOS colors and falls back to neutral", () => {
    expect(getFloorPlanToneStyle("success").dot).toBe("bg-emerald-500");
    expect(getFloorPlanToneStyle("warning").dot).toBe("bg-amber-400");
    expect(getFloorPlanToneStyle("info").dot).toBe("bg-blue-500");
    expect(getFloorPlanToneStyle(undefined)).toBe(floorPlanTones.neutral);
    expect(getFloorPlanToneStyle("bogus" as FloorPlanTone)).toBe(floorPlanTones.neutral);
  });
});
