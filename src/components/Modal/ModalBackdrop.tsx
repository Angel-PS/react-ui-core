import React from "react";
import { cn } from "../../lib/utils";
import type { ModalPlacement } from "./Modal.types";

/**
 * Decorative only. It is `pointer-events-none`, so every press that misses the
 * panel lands on the overlay, which owns dismissal (see `Modal`).
 */
export const ModalBackdrop: React.FC<{ placement: ModalPlacement }> = ({
  placement,
}) => (
  <div
    className={cn(
      "pointer-events-none fixed inset-0 bg-slate-900/40 duration-300",
      // Next to a sheet, the list it was opened from stays readable.
      placement === "center" ? "backdrop-blur-sm" : "dark:bg-slate-950/65",
    )}
    aria-hidden="true"
  />
);

ModalBackdrop.displayName = "ModalBackdrop";
