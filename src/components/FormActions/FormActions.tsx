import { Button, type ButtonProps } from "../Button";
import { cn } from "../../lib/utils";

export interface FormActionsLabels {
  cancel: string;
  create: string;
  update: string;
}

export const DEFAULT_FORM_ACTIONS_LABELS: FormActionsLabels = {
  cancel: "Cancel",
  create: "Create",
  update: "Update",
};

export interface FormActionsProps {
  /** Called by the Cancel button (a plain `type="button"`, never submits). */
  onCancel?: () => void;
  /** Edit mode — the submit button reads `labels.update` instead of `labels.create`. */
  isEdit?: boolean;
  /** While true the submit button is disabled and shows a spinner. */
  isPending?: boolean;
  /**
   * Disable the submit button without a spinner, e.g. a settings form with no
   * unsaved changes. (While `isPending` it is disabled regardless.)
   */
  submitDisabled?: boolean;
  /** Disable Cancel, e.g. while a save is in flight. Default `false`. */
  cancelDisabled?: boolean;
  /**
   * Cancel button style. Default `"cancel"` (red). Use `"classic"` for a
   * neutral Cancel when red would read as destructive.
   */
  cancelVariant?: ButtonProps["variant"];
  /**
   * Submit text that overrides `labels.create`/`labels.update`, for forms
   * where neither verb fits (e.g. "Save", "Send invite").
   */
  submitLabel?: string;
  /** Announced to screen readers while `isPending` (see `Button`). */
  loadingLabel?: string;
  className?: string;
  /** Button text. Shallow-merged over the English defaults. */
  labels?: Partial<FormActionsLabels>;
}

/**
 * The standard Cancel + Create/Update footer of a form. The submit button is
 * `type="submit"`, so place this inside the `<form>` it belongs to.
 */
export const FormActions = ({
  onCancel,
  isEdit = false,
  isPending = false,
  submitDisabled = false,
  cancelDisabled = false,
  cancelVariant = "cancel",
  submitLabel,
  loadingLabel,
  className,
  labels,
}: FormActionsProps) => {
  const l = { ...DEFAULT_FORM_ACTIONS_LABELS, ...labels };
  return (
    <div className={cn("flex justify-end gap-4", className)}>
      <Button
        type="button"
        variant={cancelVariant}
        onClick={onCancel}
        disabled={cancelDisabled}
      >
        {l.cancel}
      </Button>
      <Button
        type="submit"
        variant="primary"
        disabled={isPending || submitDisabled}
        loading={isPending}
        loadingLabel={loadingLabel}
      >
        {submitLabel ?? (isEdit ? l.update : l.create)}
      </Button>
    </div>
  );
};

export default FormActions;
