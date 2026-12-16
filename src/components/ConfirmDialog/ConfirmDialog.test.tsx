import { render, screen, fireEvent } from "@testing-library/react";
import { ConfirmDialog } from "./ConfirmDialog";

const base = {
  onCancel: () => {},
  onConfirm: () => {},
  title: "Delete?",
  description: "Are you sure?",
  confirmLabel: "Delete",
  cancelLabel: "Cancel",
};

describe("ConfirmDialog", () => {
  it("renders nothing when closed", () => {
    const { container } = render(<ConfirmDialog isOpen={false} {...base} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders title, description and both buttons when open", () => {
    render(<ConfirmDialog isOpen {...base} />);
    expect(screen.getByText("Delete?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("fires onConfirm and onCancel", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        isOpen
        {...base}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("disables the cancel button while loading", () => {
    render(<ConfirmDialog isOpen {...base} isLoading />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("announces loadingLabel while loading", () => {
    const { rerender } = render(
      <ConfirmDialog isOpen {...base} loadingLabel="Deleting..." />,
    );
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(
      <ConfirmDialog isOpen {...base} loadingLabel="Deleting..." isLoading />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Deleting...");
  });

  it("is a dialog named by its title and described by its description", () => {
    render(<ConfirmDialog isOpen {...base} />);
    const dialog = screen.getByRole("dialog", { name: "Delete?" });
    expect(dialog).toHaveAccessibleDescription("Are you sure?");
  });

  it("does not close on Escape while loading", () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog isOpen {...base} onCancel={onCancel} isLoading />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("closes on Escape when idle", () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog isOpen {...base} onCancel={onCancel} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("renders the close (X) button as type=button", () => {
    render(<ConfirmDialog isOpen {...base} closeLabel="Cerrar" />);
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("shows keyboard focus on the close button", () => {
    render(<ConfirmDialog isOpen {...base} closeLabel="Cerrar" />);
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveClass(
      "focus-visible:ring-2",
    );
  });
});
