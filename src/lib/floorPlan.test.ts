import {
  FLOOR_PLAN_HEIGHT,
  FLOOR_PLAN_MIN_TABLE_SIZE,
  FLOOR_PLAN_NO_ZONE,
  FLOOR_PLAN_WIDTH,
  computeFloorPlanScale,
  filterTablesByZone,
  geometryOf,
  getTouchMinScale,
  hasUnzonedTables,
  moveGeometry,
  normalizeRotation,
  pointerAngle,
  resizeGeometry,
  rotateGeometry,
  sameGeometry,
  snapToGrid,
  toggleSelection,
} from "./floorPlan";
import type { FloorPlanGeometry } from "../types/floorPlan.type";

const base: FloorPlanGeometry = { posX: 100, posY: 100, width: 80, height: 80, rotation: 0 };

describe("floor plan constants", () => {
  it("keep the BluePOS logical space", () => {
    expect(FLOOR_PLAN_WIDTH).toBe(1000);
    expect(FLOOR_PLAN_HEIGHT).toBe(700);
    expect(FLOOR_PLAN_MIN_TABLE_SIZE).toBe(40);
  });
});

describe("snapToGrid", () => {
  it("rounds to the nearest grid step", () => {
    expect(snapToGrid(14)).toBe(10);
    expect(snapToGrid(15)).toBe(20);
    expect(snapToGrid(-4)).toBe(-0);
    expect(snapToGrid(7, 5)).toBe(5);
  });
});

describe("moveGeometry", () => {
  it("adds the delta and snaps to the grid", () => {
    expect(moveGeometry(base, 46, -23)).toEqual({ ...base, posX: 150, posY: 80 });
  });

  it("keeps the table on the floor", () => {
    expect(moveGeometry(base, -500, -500)).toMatchObject({ posX: 0, posY: 0 });
    expect(moveGeometry(base, 5000, 5000)).toMatchObject({
      posX: FLOOR_PLAN_WIDTH - 80,
      posY: FLOOR_PLAN_HEIGHT - 80,
    });
  });

  it("never touches size or rotation", () => {
    const rotated = { ...base, rotation: 45 };
    expect(moveGeometry(rotated, 10, 10)).toMatchObject({ width: 80, height: 80, rotation: 45 });
  });
});

describe("resizeGeometry", () => {
  it("grows from the south-east corner without moving", () => {
    expect(resizeGeometry(base, "se", 41, 19)).toEqual({ ...base, width: 120, height: 100 });
  });

  it("keeps the opposite corner fixed when resizing from the north-west", () => {
    const next = resizeGeometry(base, "nw", -20, -40);
    expect(next).toEqual({ ...base, posX: 80, posY: 60, width: 100, height: 120 });
    expect(next.posX + next.width).toBe(base.posX + base.width);
    expect(next.posY + next.height).toBe(base.posY + base.height);
  });

  it("never goes below the minimum size", () => {
    expect(resizeGeometry(base, "se", -300, -300)).toMatchObject({
      width: FLOOR_PLAN_MIN_TABLE_SIZE,
      height: FLOOR_PLAN_MIN_TABLE_SIZE,
    });
  });

  it("keeps the table on the floor", () => {
    const corner = { ...base, posX: 900, posY: 600 };
    const next = resizeGeometry(corner, "se", 300, 300);
    expect(next.posX + next.width).toBeLessThanOrEqual(FLOOR_PLAN_WIDTH);
    expect(next.posY + next.height).toBeLessThanOrEqual(FLOOR_PLAN_HEIGHT);
  });
});

describe("rotateGeometry", () => {
  it("snaps to 15 degree steps by default", () => {
    expect(rotateGeometry(base, 22).rotation).toBe(15);
    expect(rotateGeometry(base, 23).rotation).toBe(30);
  });

  it("wraps around 360", () => {
    expect(rotateGeometry({ ...base, rotation: 345 }, 15).rotation).toBe(0);
    expect(rotateGeometry(base, -15).rotation).toBe(345);
  });

  it("accepts a custom step", () => {
    expect(rotateGeometry(base, 7, 1).rotation).toBe(7);
  });
});

describe("normalizeRotation / pointerAngle", () => {
  it("normalize to [0, 360)", () => {
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(720)).toBe(0);
  });

  it("measure clockwise from the right", () => {
    expect(pointerAngle(0, 0, 10, 0)).toBe(0);
    expect(pointerAngle(0, 0, 0, 10)).toBe(90);
    expect(pointerAngle(0, 0, 0, -10)).toBe(-90);
  });
});

describe("geometryOf / sameGeometry", () => {
  it("drops non-geometry fields and compares", () => {
    const table = { ...base, id: "t1", label: "T1" };
    expect(geometryOf(table)).toEqual(base);
    expect(sameGeometry(base, { ...base })).toBe(true);
    expect(sameGeometry(base, { ...base, rotation: 15 })).toBe(false);
  });
});

describe("computeFloorPlanScale", () => {
  it("fits the container width", () => {
    expect(computeFloorPlanScale(500)).toEqual({ scale: 0.5, scrollable: false });
    expect(computeFloorPlanScale(1500)).toEqual({ scale: 1.5, scrollable: false });
  });

  it("stops shrinking at minScale and scrolls", () => {
    expect(computeFloorPlanScale(300, 0.55)).toEqual({ scale: 0.55, scrollable: true });
    expect(computeFloorPlanScale(600, 0.55)).toEqual({ scale: 0.6, scrollable: false });
  });
});

describe("getTouchMinScale", () => {
  it("makes the smallest side 44 px", () => {
    expect(getTouchMinScale([{ width: 80, height: 80 }])).toBeCloseTo(0.55);
    expect(getTouchMinScale([{ width: 80, height: 80 }, { width: 120, height: 40 }])).toBeCloseTo(1.1);
    expect(getTouchMinScale([{ width: 100, height: 100 }], 50)).toBeCloseTo(0.5);
  });

  it("is 0 without tables", () => {
    expect(getTouchMinScale([])).toBe(0);
  });
});

describe("zone filtering", () => {
  const zones = [
    { id: "z1", name: "Terrace" },
    { id: "z2", name: "Hall" },
  ];
  const tables = [
    { id: "a", zoneId: "z1" },
    { id: "b", zoneId: "z2" },
    { id: "c", zoneId: null },
    { id: "d", zoneId: "deleted" },
  ];

  it("null shows every table", () => {
    expect(filterTablesByZone(tables, null, zones).map((t) => t.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("a zone id shows that zone", () => {
    expect(filterTablesByZone(tables, "z2", zones).map((t) => t.id)).toEqual(["b"]);
  });

  it("the no-zone bucket holds tables without a zone or with an unknown one", () => {
    expect(filterTablesByZone(tables, FLOOR_PLAN_NO_ZONE, zones).map((t) => t.id)).toEqual(["c", "d"]);
    expect(filterTablesByZone(tables, FLOOR_PLAN_NO_ZONE).map((t) => t.id)).toEqual(["c"]);
    expect(hasUnzonedTables(tables.slice(0, 2), zones)).toBe(false);
    expect(hasUnzonedTables(tables, zones)).toBe(true);
  });
});

describe("toggleSelection", () => {
  it("single: selects one table and toggles it off", () => {
    expect(toggleSelection([], "a")).toEqual(["a"]);
    expect(toggleSelection(["a"], "b")).toEqual(["b"]);
    expect(toggleSelection(["a"], "a")).toEqual([]);
  });

  it("multiple: adds and removes", () => {
    expect(toggleSelection(["a"], "b", "multiple")).toEqual(["a", "b"]);
    expect(toggleSelection(["a", "b"], "a", "multiple")).toEqual(["b"]);
  });
});
