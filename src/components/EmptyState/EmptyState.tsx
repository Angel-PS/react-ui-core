import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { cn } from "../../lib/utils";

export interface EmptyStateProps {
  icon?: IconDefinition;
  title: string;
  description?: string;
  /** Optional call to action (e.g. a `<Button>`). */
  action?: ReactNode;
  /** `lg` for the main content of a screen, `md` for a section, `sm` for a card or popover. */
  size?: "lg" | "md" | "sm";
  /**
   * `inset` (default) draws the recessed surface; `plain` draws only the
   * content, for use inside a card that already provides the surface.
   */
  variant?: "inset" | "plain";
  className?: string;
}

// `lg` in px: the root font is 14 px on phones, where this text is all there is to read.
const SIZES = {
  lg: { box: "px-6 py-12", icon: "text-[26px]", title: "text-[15px]", text: "max-w-[34ch] text-[14px]" },
  md: { box: "px-6 py-10", icon: "text-3xl", title: "text-sm", text: "max-w-[28ch] text-xs" },
  sm: { box: "px-4 py-8", icon: "text-2xl", title: "text-[.8125rem]", text: "max-w-[28ch] text-xs" },
};

/**
 * Calm "nothing here yet" panel. `role="status"` so a list that empties after
 * a filter is announced politely. Painted with the semantic tokens (`bg-muted`,
 * `border-border`, `text-muted-foreground`) so a re-themed app re-themes it.
 */
export const EmptyState = ({
  icon,
  title,
  description,
  action,
  size = "md",
  variant = "inset",
  className,
}: EmptyStateProps) => (
  <div
    role="status"
    className={cn(
      "flex flex-col items-center justify-center gap-2 text-center",
      variant === "inset" && "border-border/60 bg-muted rounded-xl border",
      SIZES[size].box,
      className,
    )}
  >
    {icon && (
      <FontAwesomeIcon
        icon={icon}
        aria-hidden="true"
        className={cn("text-muted-foreground/50", SIZES[size].icon)}
      />
    )}
    <p
      className={cn("text-foreground/80 font-semibold", SIZES[size].title)}
    >
      {title}
    </p>
    {description && (
      <p className={cn("text-muted-foreground leading-relaxed", SIZES[size].text)}>
        {description}
      </p>
    )}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export default EmptyState;
