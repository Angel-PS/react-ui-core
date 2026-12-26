import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Textarea } from "./Textarea";

describe("Textarea", () => {
  it("links the label by name, by id, and without either", () => {
    const { rerender } = render(<Textarea label="Notes" name="notes" />);
    expect(screen.getByLabelText("Notes")).toHaveAttribute("id", "notes");

    rerender(<Textarea label="Notes" name="notes" id="order-notes" />);
    expect(screen.getByLabelText("Notes")).toHaveAttribute("id", "order-notes");

    rerender(<Textarea label="Notes" />);
    expect(screen.getByLabelText("Notes").tagName).toBe("TEXTAREA");
  });

  it("marks the control invalid and describes it with the error and the hint", () => {
    render(
      <Textarea label="Notes" name="notes" error="Too long" hint="Up to 200" />,
    );
    const field = screen.getByLabelText("Notes");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Too long Up to 200");
    expect(screen.getByRole("alert")).toHaveTextContent("Too long");
  });

  it("is not marked invalid without an error", () => {
    render(<Textarea label="Notes" />);
    expect(screen.getByLabelText("Notes")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([true, false])("exposes aria-required=%s", (required) => {
    render(<Textarea aria-label="Notes" required={required} />);
    expect(screen.getByRole("textbox")).toHaveAttribute(
      "aria-required",
      String(required),
    );
  });

  it("shows a skeleton instead of the field while loading", () => {
    const { container } = render(<Textarea label="Notes" loading />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(container.querySelector(".skeleton")).toBeInTheDocument();
  });

  it("forwards its ref, events and rows", () => {
    const ref = createRef<HTMLTextAreaElement>();
    const onChange = vi.fn();
    render(<Textarea ref={ref} rows={6} aria-label="Notes" onChange={onChange} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "hi" } });
    expect(ref.current?.value).toBe("hi");
    expect(ref.current?.rows).toBe(6);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
