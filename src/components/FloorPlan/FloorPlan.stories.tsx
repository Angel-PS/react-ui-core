import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { FloorPlan } from "./FloorPlan";
import { FloorPlanLegend } from "./FloorPlanLegend";
import { FloorPlanTableSwatch } from "./FloorPlanTableSwatch";
import { getTouchMinScale } from "../../lib/floorPlan";
import type {
  FloorPlanGeometry,
  FloorPlanLock,
  FloorPlanStatus,
  FloorPlanTable,
  FloorPlanZone,
  FloorPlanZoneFilter,
} from "../../types/floorPlan.type";

const meta: Meta<typeof FloorPlan> = {
  title: "Components/FloorPlan",
  component: FloorPlan,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
};
export default meta;
type Story = StoryObj<typeof FloorPlan>;

interface DemoTable extends FloorPlanTable {
  state: "free" | "reserved" | "seated" | "closed";
  /** Reservation time, when reserved. */
  at?: string;
  /** Taken by another booking at the chosen hour. */
  taken?: boolean;
}

const ZONES: FloorPlanZone[] = [
  { id: "terrace", name: "Terrace" },
  { id: "hall", name: "Main hall" },
];

const t = (
  id: string,
  label: string,
  posX: number,
  posY: number,
  extra: Partial<DemoTable> = {},
): DemoTable => ({
  id,
  label,
  seats: 4,
  shape: "rect",
  posX,
  posY,
  width: 80,
  height: 80,
  rotation: 0,
  zoneId: "hall",
  state: "free",
  ...extra,
});

const TABLES: DemoTable[] = [
  t("1", "Table 1", 60, 60, { zoneId: "terrace", shape: "round" }),
  t("2", "Table 2", 200, 60, { zoneId: "terrace", shape: "round", state: "reserved", at: "8:00 PM" }),
  t("3", "Table 3", 340, 60, { zoneId: "terrace", shape: "round", taken: true }),
  t("4", "Table 4", 60, 260, { width: 160, seats: 8, state: "seated" }),
  t("5", "Table 5", 300, 260, { state: "reserved", at: "9:30 PM" }),
  t("6", "Table 6", 440, 260, { rotation: 45, seats: 2 }),
  t("7", "Table 7", 600, 260, { taken: true, state: "reserved", at: "8:00 PM" }),
  t("8", "Bar 1", 600, 480, { width: 240, height: 60, seats: 6, zoneId: null }),
  t("9", "Table 9", 800, 100, { state: "closed", seats: 2, width: 60, height: 60 }),
];

const STATUS: Record<DemoTable["state"], FloorPlanStatus> = {
  free: { tone: "success", label: "Available" },
  reserved: { tone: "info", label: "Reserved" },
  seated: { tone: "warning", label: "Seated" },
  closed: { tone: "muted", label: "Out of service" },
};

const getStatus = (table: DemoTable) => STATUS[table.state];
const getLock = (table: DemoTable): FloorPlanLock | null =>
  table.taken ? { locked: true, reason: "Taken at this hour" } : null;
const renderMeta = (table: DemoTable) => (table.at ? <span className="font-semibold">{table.at}</span> : null);

const LEGEND = (Object.keys(STATUS) as DemoTable["state"][]).map((state) => STATUS[state]).map(
  (status) => ({ tone: status.tone, label: status.label ?? "" }),
);

/** The editor loop: commits go back into the tables, the selection shows its geometry. */
const EditDemo = () => {
  const [tables, setTables] = useState(TABLES);
  const [selected, setSelected] = useState<string[]>(["5"]);
  const [zone, setZone] = useState<FloorPlanZoneFilter>(null);
  const apply = (id: string, geometry: FloorPlanGeometry) =>
    setTables((prev) => prev.map((table) => (table.id === id ? { ...table, ...geometry } : table)));
  const current = tables.find((table) => table.id === selected[0]);
  return (
    <div className="flex max-w-5xl flex-col gap-3">
      <FloorPlan
        mode="edit"
        tables={tables}
        zones={ZONES}
        activeZoneId={zone}
        onZoneChange={setZone}
        selectedIds={selected}
        onSelectionChange={setSelected}
        onGeometryChange={apply}
        onGeometryCommit={apply}
        getStatus={getStatus}
        labels={{ region: "Floor plan editor" }}
      />
      <p className="text-sm text-gray-500 dark:text-slate-400">
        {current
          ? `${current.label}: x ${current.posX}, y ${current.posY}, ${current.width} × ${current.height}, ${current.rotation}°`
          : "Select a table. Drag to move, drag a corner to resize, the top handle rotates. Keyboard: arrows, Shift+arrows, R / Shift+R, Escape."}
      </p>
    </div>
  );
};

export const EditMode: Story = { render: () => <EditDemo /> };

/** Reservas: statuses, a reservation time inside the table, and tables taken at this hour. */
const ViewDemo = ({ multiple = false }: { multiple?: boolean }) => {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <div className="flex max-w-5xl flex-col gap-3">
      <FloorPlanLegend items={LEGEND} />
      <FloorPlan
        tables={TABLES}
        zones={ZONES}
        getStatus={getStatus}
        getLock={getLock}
        renderMeta={renderMeta}
        selectionMode={multiple ? "multiple" : "single"}
        selectedIds={selected}
        onSelectionChange={setSelected}
      />
      <p className="text-sm text-gray-500 dark:text-slate-400">
        Selected: {selected.length > 0 ? selected.join(", ") : "none"}
      </p>
    </div>
  );
};

export const ViewWithStatusesAndLocks: Story = { render: () => <ViewDemo /> };

export const ViewMultipleSelection: Story = { render: () => <ViewDemo multiple /> };

/** A booking's picker: taken tables say until when, chosen ones get the brand and a check. */
const PickerDemo = () => {
  const [selected, setSelected] = useState<string[]>(["t2"]);
  return (
    <div className="flex max-w-5xl flex-col gap-3">
      <FloorPlan
        tables={TABLES}
        zones={ZONES}
        getStatus={(t) => ({ tone: t.taken ? "muted" : "neutral" })}
        getLock={(t) => (t.taken ? { locked: true, reason: "Taken at this hour" } : null)}
        renderMeta={(t) => (t.taken ? <span className="font-semibold">Until 9:30 PM</span> : null)}
        showLockReason={false}
        selectionMode="multiple"
        selectionStyle="check"
        lockedStyle="hatch"
        selectedIds={selected}
        onSelectionChange={setSelected}
      />
      <FloorPlanLegend
        labels={{ legend: "Legend" }}
        items={[
          { label: "Free", swatch: <FloorPlanTableSwatch /> },
          { label: "Chosen", swatch: <FloorPlanTableSwatch selected selectionStyle="check" /> },
          {
            label: "Taken at this hour",
            swatch: <FloorPlanTableSwatch tone="muted" locked lockedStyle="hatch" />,
          },
        ]}
      />
    </div>
  );
};

export const PickerLook: Story = { render: () => <PickerDemo /> };

/** A floor with a mark on the edge of reserved tables (BluePOS: "Reserved · 8:00 PM"). */
const BadgeDemo = () => (
  <div className="flex max-w-5xl flex-col gap-3">
    <FloorPlanLegend
      items={[
        ...LEGEND,
        {
          label: "Reserved later",
          swatch: (
            <span className="bg-foreground text-background rounded-full px-1.5 text-[10px] leading-4 font-semibold">
              8:00
            </span>
          ),
        },
      ]}
    />
    <FloorPlan
      tables={TABLES}
      zones={ZONES}
      getStatus={getStatus}
      renderBadge={(t, { width }) =>
        t.at ? (
          <span className="bg-foreground text-background rounded-full px-2 py-0.5 text-xs font-semibold shadow-md">
            {width >= 96 ? `Reserved · ${t.at}` : t.at}
          </span>
        ) : null
      }
    />
  </div>
);

export const BadgeOnTheEdge: Story = { render: () => <BadgeDemo /> };

/**
 * A phone-width container. `minScale` keeps the smallest table at 44 px, so
 * the floor stops shrinking and scrolls sideways instead.
 */
export const NarrowWidthScrolling: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="w-[360px]">
        <p className="mb-2 text-xs text-gray-500 dark:text-slate-400">
          minScale = getTouchMinScale(tables) = {getTouchMinScale(TABLES).toFixed(2)}
        </p>
        <FloorPlan
          tables={TABLES}
          zones={ZONES}
          getStatus={getStatus}
          getLock={getLock}
          renderMeta={renderMeta}
          minScale={getTouchMinScale(TABLES)}
          labels={{ region: "Floor plan, scrolls" }}
        />
      </div>
      <div className="w-[360px]">
        <p className="mb-2 text-xs text-gray-500 dark:text-slate-400">Without minScale (shrinks to fit)</p>
        <FloorPlan tables={TABLES} getStatus={getStatus} getLock={getLock} labels={{ region: "Floor plan, fits" }} />
      </div>
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <div className="max-w-3xl">
      <FloorPlan tables={[]} zones={ZONES} />
    </div>
  ),
};

export const Dark: Story = {
  render: () => (
    <div className="dark">
      <div className="flex flex-col gap-6 rounded-xl bg-slate-950 p-6">
        <ViewDemo />
        <PickerDemo />
        <BadgeDemo />
        <EditDemo />
      </div>
    </div>
  ),
};
