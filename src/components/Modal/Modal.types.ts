import React from "react";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "2xl";

export type ModalPlacement = "center" | "end";

export interface ModalProps {
  title?: string;
  children: React.ReactNode;
  onHide?: () => void;
  /** Close when the overlay outside the panel is pressed. Default: true. */
  hideOnClickOutside?: boolean;
  /** Show the close (X) button. Default: true. */
  canClose?: boolean;
  /**
   * Whether Escape closes the dialog. Defaults to
   * `canClose && hideOnClickOutside`, so a modal that already opted out of
   * backdrop dismissal (a form mid-edit, a mandatory prompt, a dialog whose
   * `onHide` performs a mutation) doesn't gain a keyboard dismissal path it
   * never asked for.
   */
  closeOnEscape?: boolean;
  /**
   * Accessible name when the built-in `<h2>` title is not rendered (i.e. with
   * `headerContent`). Falls back to `title`, then to `dialogLabel`.
   */
  ariaLabel?: string;
  /** Id of the element that describes the dialog (`aria-describedby`). */
  ariaDescribedBy?: string;
  /**
   * Custom header. Takes precedence over `title`. Pass `null` to suppress the
   * built-in header entirely (e.g. ConfirmDialog renders its own close button).
   */
  headerContent?: React.ReactNode;
  /** Pinned under the scrollable content (a sheet's actions). */
  footer?: React.ReactNode;
  size?: ModalSize;
  /**
   * `end` docks the dialog to the right as a full-height sheet, and fills the
   * screen on phones: for the details of a row, next to its list. Default: "center".
   */
  placement?: ModalPlacement;
  /**
   * Where the focus goes on close when whatever had it before is no longer there
   * (the row that opened the dialog left the list). Must be focusable.
   */
  fallbackFocusRef?: React.RefObject<HTMLElement | null>;
  /** Extra classes merged onto the scrollable content area. */
  className?: string;
  /**
   * Extra classes merged onto the panel itself, winning over `size`: for a
   * width the scale doesn't have (`panelClassName="max-w-sm"`).
   */
  panelClassName?: string;
  /** Accessible label for the close (X) button. Default: "Close". */
  closeLabel?: string;
  /** Last-resort accessible name of the dialog. Default: "Dialog". */
  dialogLabel?: string;
}

export interface ModalHeaderProps {
  title?: string;
  /** Id put on the `<h2>` so the dialog can reference it (`aria-labelledby`). */
  titleId?: string;
  canClose: boolean;
  onHide?: () => void;
  closeLabel?: string;
}
