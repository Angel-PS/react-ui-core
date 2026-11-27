/**
 * Positioning for panels that hang off a form control (a combobox list, a
 * multi-select dropdown) and are rendered `position: fixed` through a portal.
 */

/**
 * Where such a panel has to be mounted: inside the modal dialog that owns
 * `anchor`, or `document.body` when there is none.
 *
 * `document.body` is always wrong inside a dialog: `aria-modal="true"` tells
 * assistive tech that everything outside the dialog does not exist, so a list
 * portalled to the body is invisible to VoiceOver even though it is on screen.
 */
export const floatingContainerFor = (anchor: Element | null): HTMLElement =>
  anchor?.closest<HTMLElement>('[role="dialog"][aria-modal="true"]') ??
  document.body;

export interface AnchoredPlacementInput {
  anchor: { top: number; bottom: number };
  panelHeight: number;
  viewportHeight: number;
  gap?: number;
  margin?: number;
}

export interface AnchoredPlacement {
  top: number;
  placement: "below" | "above";
}

/** Below the control, unless it does not fit there and there is more room above. */
export const pickAnchoredPlacement = ({
  anchor,
  panelHeight,
  viewportHeight,
  gap = 4,
  margin = 8,
}: AnchoredPlacementInput): AnchoredPlacement => {
  const spaceBelow = viewportHeight - anchor.bottom - gap - margin;
  const spaceAbove = anchor.top - gap - margin;
  const above = panelHeight > spaceBelow && spaceAbove > spaceBelow;
  return above
    ? { top: anchor.top - gap - panelHeight, placement: "above" }
    : { top: anchor.bottom + gap, placement: "below" };
};

/**
 * Places `panel` against `anchor`, matching its width.
 *
 * The second half is load-bearing: after writing the coordinates it measures
 * where the panel really landed and corrects the difference. Viewport
 * coordinates are not what `position: fixed` resolves against when an ancestor
 * has a transform (a dialog mid-animation), nor on iOS Safari while the
 * on-screen keyboard has panned the page — both would leave the list detached
 * from its input.
 */
export const placeAnchored = (
  anchor: HTMLElement,
  panel: HTMLElement,
  gap = 4,
): void => {
  const rect = anchor.getBoundingClientRect();
  panel.style.width = `${rect.width}px`;

  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const { top } = pickAnchoredPlacement({
    anchor: rect,
    panelHeight: panel.offsetHeight,
    viewportHeight,
    gap,
  });
  panel.style.top = `${top}px`;
  panel.style.left = `${rect.left}px`;

  const landed = panel.getBoundingClientRect();
  const driftY = landed.top - top;
  const driftX = landed.left - rect.left;
  if (Math.abs(driftY) > 0.5) panel.style.top = `${top - driftY}px`;
  if (Math.abs(driftX) > 0.5) panel.style.left = `${rect.left - driftX}px`;
};
