import { render, screen } from "@testing-library/react";
import { faInbox } from "@fortawesome/free-solid-svg-icons";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("is a polite status region with title and description", () => {
    render(
      <EmptyState
        icon={faInbox}
        title="No applications yet"
        description="Register an application to get started."
      />,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No applications yet");
    expect(status).toHaveTextContent("Register an application to get started.");
  });

  it("renders the action", () => {
    render(<EmptyState title="Nothing" action={<button type="button">New</button>} />);
    expect(screen.getByRole("button", { name: "New" })).toBeInTheDocument();
  });

  it("omits the icon and description when not given", () => {
    const { container } = render(<EmptyState title="Nothing" />);
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByRole("status").querySelectorAll("p")).toHaveLength(1);
  });

  it("uses tighter padding for size sm", () => {
    render(<EmptyState title="Nothing" size="sm" />);
    expect(screen.getByRole("status").className).toContain("py-8");
    expect(screen.getByRole("status").className).not.toContain("py-10");
  });

  it("uses larger text, in px, for size lg", () => {
    render(<EmptyState title="Nothing" description="Yet" size="lg" />);
    expect(screen.getByText("Nothing")).toHaveClass("text-[15px]");
    expect(screen.getByText("Yet")).toHaveClass("text-[14px]");
  });

  it("paints the recessed surface with semantic tokens so re-themes apply", () => {
    render(<EmptyState title="Nothing" />);
    const cls = screen.getByRole("status").className;
    expect(cls).toContain("bg-muted");
    expect(cls).toContain("border-border/60");
    expect(cls).not.toMatch(/bg-gray-|slate-/);
  });

  it("draws no surface with variant='plain'", () => {
    render(<EmptyState title="Nothing" variant="plain" />);
    const cls = screen.getByRole("status").className;
    expect(cls).not.toContain("bg-muted");
    expect(cls).not.toContain("border");
  });
});
