import { fireEvent, render, screen } from "@testing-library/react";
import { SearchInput } from "./SearchInput";

describe("SearchInput", () => {
  it("names the field with ariaLabel, falling back to the placeholder", () => {
    const { rerender } = render(
      <SearchInput value="" onChange={() => {}} placeholder="Buscar cliente" />,
    );
    expect(
      screen.getByRole("textbox", { name: "Buscar cliente" }),
    ).toBeInTheDocument();

    rerender(<SearchInput value="" onChange={() => {}} ariaLabel="Clientes" />);
    expect(screen.getByRole("textbox", { name: "Clientes" })).toBeInTheDocument();
  });

  it("clears through its named button", () => {
    const onChange = vi.fn();
    render(<SearchInput value="ana" onChange={onChange} clearLabel="Limpiar" />);
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});
