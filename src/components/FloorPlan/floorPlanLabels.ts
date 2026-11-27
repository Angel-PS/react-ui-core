import type { FloorPlanLabels, FloorPlanLegendLabels } from "./FloorPlan.types";

export const DEFAULT_FLOOR_PLAN_LABELS: FloorPlanLabels = {
  region: "Floor plan",
  zones: "Zones",
  allZones: "All zones",
  noZone: "No zone",
  empty: "No tables to show",
  seats: (count) => (count === 1 ? "1 seat" : `${count} seats`),
  locked: "Unavailable",
  tableName: ({ label, seats, status, lockReason }) =>
    [label, seats, status, lockReason].filter(Boolean).join(", "),
  editHint:
    "Arrow keys move the table, Shift moves it further. R rotates it, Shift+R the other way. Escape clears the selection.",
  moved: (label, geometry) => `${label} moved to ${geometry.posX}, ${geometry.posY}`,
  rotated: (label, rotation) => `${label} rotated to ${rotation} degrees`,
};

export const DEFAULT_FLOOR_PLAN_LEGEND_LABELS: FloorPlanLegendLabels = {
  legend: "Table status",
};
