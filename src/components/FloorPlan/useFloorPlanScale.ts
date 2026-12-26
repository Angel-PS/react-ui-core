import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { FLOOR_PLAN_WIDTH, computeFloorPlanScale } from "../../lib/floorPlan";

export interface FloorPlanScaleState {
  /** Attach to the element whose width the floor fills. */
  containerRef: MutableRefObject<HTMLDivElement | null>;
  /** Logical-to-pixel factor: multiply every logical coordinate by it. */
  scale: number;
  /** True when `minScale` won and the floor is wider than the container. */
  scrollable: boolean;
}

/**
 * Measures the container with a ResizeObserver and derives the floor's scale
 * (container width / `FLOOR_PLAN_WIDTH`), never below `minScale`. Until the
 * first measurement (and where there is no ResizeObserver) the scale is 1.
 */
export const useFloorPlanScale = (minScale: number = 0): FloorPlanScaleState => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(FLOOR_PLAN_WIDTH);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const update = (next: number) => {
      if (next > 0) setWidth(next);
    };
    update(element.clientWidth);

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      update(entries[0]?.contentRect.width ?? element.clientWidth);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { containerRef, ...computeFloorPlanScale(width, minScale) };
};

export default useFloorPlanScale;
