import { useLayoutEffect, type RefObject } from "react";
import { placeAnchored } from "../lib/anchorFloating";

/**
 * Keeps `panelRef` glued to `anchorRef` while `isOpen`. Writes to the DOM
 * directly, so scrolling does not re-render the consumer. `revision` re-places
 * the panel when its content (and so its height) changes.
 *
 * `animationend` matters for a list opened while its dialog is still entering
 * (a field focused on open): the dialog's transform is what `position: fixed`
 * resolves against until then, and the viewport afterwards, so coordinates that
 * were right mid-entrance leave the list on the far side of the screen.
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
    window.addEventListener("animationend", update, true);
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      window.removeEventListener("animationend", update, true);
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
    };
  }, [isOpen, anchorRef, panelRef, revision]);
}

export default useAnchoredPosition;
