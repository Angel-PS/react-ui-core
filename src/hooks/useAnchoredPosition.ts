import { useLayoutEffect, type RefObject } from "react";
import { placeAnchored } from "../lib/anchorFloating";

/**
 * Keeps `panelRef` glued to `anchorRef` while `isOpen`. Writes to the DOM
 * directly, so scrolling does not re-render the consumer. `revision` re-places
 * the panel when its content (and so its height) changes.
 */
export function useAnchoredPosition({
  isOpen,
  anchorRef,
  panelRef,
  revision,
}: {
  isOpen: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  revision?: unknown;
}): void {
  useLayoutEffect(() => {
    if (!isOpen) return;

    const update = () => {
      if (anchorRef.current && panelRef.current) {
        placeAnchored(anchorRef.current, panelRef.current);
      }
    };

    update();
    const viewport = window.visualViewport;
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
    };
  }, [isOpen, anchorRef, panelRef, revision]);
}

export default useAnchoredPosition;
