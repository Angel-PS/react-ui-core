export interface Option<T = unknown> {
  label: string;
  value: string | number;
  /**
   * A second datum that identifies the option (e.g. a tax id next to a name).
   * `Combobox` shows it on the right and searches it too; `Select` ignores it.
   */
  description?: string;
  selected?: boolean;
  data?: T;
}
