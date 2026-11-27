import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { ErrorBoundary, type ErrorBoundaryProps } from "../ErrorBoundary";

/** State the shell hands to the `sidebar` slot so it stays in sync. */
export interface SidebarSlotState {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  onToggleCollapse: () => void;
  onMobileClose: () => void;
}

/** State the shell hands to the `navbar` slot. */
export interface NavbarSlotState {
  onMenuClick: () => void;
}

export interface AppLayoutProps {
  /**
   * Sidebar render-prop. Receives the shell's collapse/mobile state — forward it
   * to `<Sidebar/>`'s matching props.
   */
  sidebar: (state: SidebarSlotState) => ReactNode;
  /** Navbar render-prop. Receives `onMenuClick` to open the mobile drawer. */
  navbar?: (state: NavbarSlotState) => ReactNode;
  /** Breadcrumb bar rendered under the navbar (e.g. `<Breadcrumbs/>`). */
  breadcrumbs?: ReactNode;
  /** Full-width notice rendered under the breadcrumbs (e.g. `<AlertBanner/>`). */
  banner?: ReactNode;
  /** Page content (replaces react-router's `<Outlet/>`). */
  children: ReactNode;
  /** Show/hide the header (navbar + breadcrumbs). `"mobile-only"` hides it on lg+. */
  showHeader?: boolean | "mobile-only";
  /** Extra classes for the scrollable `<main>`. */
  className?: string;
  /**
   * Wrap the page content in an `ErrorBoundary`, so a crashing page shows a
   * recovery card inside the shell instead of blanking the whole app. `true`
   * uses the defaults; an object is forwarded as the boundary's props.
   */
  errorBoundary?: boolean | Omit<ErrorBoundaryProps, "children" | "resetKey">;
  /**
   * Identity of the current page (e.g. the route pathname). When it changes,
   * the error boundary clears, so navigating away from a crashed page recovers,
   * and the content scrolls back to the top.
   */
  contentKey?: string | number;
}

/**
 * Application shell that composes a sidebar, navbar, breadcrumbs, banner, and a
 * scrollable content area — the framework-agnostic equivalent of the BluePOS
 * `MainLayout`. It owns the sidebar collapse/mobile state and hands it to the
 * `sidebar`/`navbar` slots, so the consumer just plugs in the prop-driven
 * pieces. Routing is the consumer's concern: render the matched page as
 * `children`.
 */
export const AppLayout = ({
  sidebar,
  navbar,
  breadcrumbs,
  banner,
  children,
  showHeader = true,
  className,
  errorBoundary,
  contentKey,
}: AppLayoutProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // `<main>` outlives the page, and so does its scroll. Before paint: a page must
  // not flash halfway down.
  useLayoutEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [contentKey]);

  const headerVisible = showHeader !== false;
  const mobileOnly = showHeader === "mobile-only";
  const boundaryProps = typeof errorBoundary === "object" ? errorBoundary : {};

  return (
    // `dvh`: on phones 100vh is taller than what is visible, so the bottom of the
    // shell ended up behind the browser's own bar.
    <div className="flex h-dvh bg-slate-50 dark:bg-slate-950">
      {sidebar({
        isCollapsed,
        isMobileOpen,
        onToggleCollapse: () => setIsCollapsed((c) => !c),
        onMobileClose: () => setIsMobileOpen(false),
      })}

      <div className="flex flex-1 flex-col overflow-hidden">
        {headerVisible && navbar && (
          <header className={cn("shrink-0", mobileOnly && "lg:hidden")}>
            {navbar({ onMenuClick: () => setIsMobileOpen(true) })}
          </header>
        )}

        {headerVisible && breadcrumbs && (
          <div className={cn(mobileOnly && "lg:hidden")}>{breadcrumbs}</div>
        )}

        {banner}

        {/* `relative`: an absolutely positioned descendant (every `sr-only` label)
            would otherwise escape this scroll area and stretch the document, which
            left a blank area below the shell. */}
        <main
          ref={mainRef}
          className={cn("relative flex-1 overflow-auto p-4 lg:px-8 lg:py-6", className)}
        >
          {errorBoundary ? (
            <ErrorBoundary {...boundaryProps} resetKey={contentKey}>
              {children}
            </ErrorBoundary>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
