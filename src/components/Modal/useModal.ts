import { useEffect } from "react";

/**
 * Counted, not saved and restored by each modal: when two dialogs close in the same
 * commit the inner one is restored last, to the "hidden" it had found.
 */
let openModals = 0;
let overflowBefore = "";

/**
 * Locks body scroll while any modal is mounted. Escape handling lives in
 * `useDialogA11y` (top-most dialog only, and only when `closeOnEscape`).
 */
export const useModal = () => {
  useEffect(() => {
    if (openModals === 0) {
      overflowBefore = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    openModals += 1;
    return () => {
      openModals -= 1;
      if (openModals === 0) document.body.style.overflow = overflowBefore;
    };
  }, []);
};
