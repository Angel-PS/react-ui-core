import { render, screen, fireEvent } from "@testing-library/react";
import { Table } from "./Table";
import type { HeaderColumn, RowColumn } from "../../types";

const headers: HeaderColumn[] = [
  { value: "Name", accessor: "name", sortKey: "name" },
  { value: "Status", accessor: "status" },
];

const data: RowColumn[] = [
  {
    id: 1,
    columns: [
      { value: "Alice", accessor: "name" },
      { value: "active", accessor: "status", dataType: "status" },
    ],
  },
];

describe("Table", () => {
  it("capitalizes a raw status but keeps the casing of a translated one", () => {
    const row = (value: string) => ({
      id: value,
      columns: [{ accessor: "status", value, dataType: "status" as const }],
    });
    render(
      <Table
        headers={[{ accessor: "status", value: "Status" }]}
        data={[row("no_show"), row("seated")]}
        labels={{ status: { seated: "En mesa" } }}
      />,
    );
    expect(screen.getByText("No show")).toHaveClass("capitalize");
    expect(screen.getByText("En mesa")).not.toHaveClass("capitalize");
  });

  it("exposes its scroll area as a named region the keyboard can reach", () => {
    const { rerender } = render(<Table headers={[]} data={[]} />);
    expect(screen.getByRole("region", { name: "Table" })).toHaveAttribute(
      "tabindex",
      "0",
    );
    rerender(<Table headers={[]} data={[]} labels={{ region: "Tabla" }} />);
    expect(screen.getByRole("region", { name: "Tabla" })).toBeInTheDocument();
  });

  it("shows the empty state", () => {
    render(<Table headers={headers} data={[]} />);
    expect(screen.getByText("No records")).toBeInTheDocument();
  });

  it("renders row data", () => {
    render(<Table headers={headers} data={data} />);
    expect(screen.getByText("Alice")).toBeInTheDocument();
  });

  it("renders a status cell with a humanized label", () => {
    render(<Table headers={headers} data={data} />);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("cycles the controlled sort: key → -key → null", () => {
    const onSortChange = vi.fn();
    const { rerender } = render(
      <Table headers={headers} data={data} sort={null} onSortChange={onSortChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /sort ascending/i }));
    expect(onSortChange).toHaveBeenLastCalledWith("name");

    rerender(
      <Table headers={headers} data={data} sort="name" onSortChange={onSortChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /sort descending/i }));
    expect(onSortChange).toHaveBeenLastCalledWith("-name");

    rerender(
      <Table headers={headers} data={data} sort="-name" onSortChange={onSortChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /clear sort/i }));
    expect(onSortChange).toHaveBeenLastCalledWith(null);
  });

  it("draws a status adornment right after the badge", () => {
    const rows: RowColumn[] = [
      {
        id: 1,
        columns: [
          { value: "Alice", accessor: "name" },
          {
            value: "active",
            accessor: "status",
            dataType: "status",
            adornment: <span data-testid="chip">Delivered</span>,
          },
        ],
      },
    ];
    render(<Table headers={headers} data={rows} />);
    const chip = screen.getByTestId("chip");
    expect(chip.closest("td")).toHaveTextContent("Active");
  });

  it("renders a plain cell's subValue as a second line", () => {
    const rows: RowColumn[] = [
      {
        id: 1,
        columns: [{ value: "Alice", accessor: "name", subValue: "alice@x.io" }],
      },
    ];
    render(<Table headers={headers} data={rows} />);
    expect(screen.getByText("alice@x.io")).toBeInTheDocument();
    expect(screen.getByText("Alice").closest("td")).toHaveTextContent(
      "Alicealice@x.io",
    );
  });

  it("renders date cells in the given time zone", () => {
    const rows: RowColumn[] = [
      {
        id: 1,
        columns: [
          { value: "2026-01-01T02:00:00Z", accessor: "name", dataType: "datetime" },
        ],
      },
    ];
    render(
      <Table headers={headers} data={rows} timeZone="America/Santo_Domingo" />,
    );
    // UTC-4: 02:00Z on Jan 1 is still Dec 31 at 22:00 locally.
    expect(screen.getByText("31-12-2025 22:00")).toBeInTheDocument();
  });

  it("colors a status from the statusStyles override", () => {
    const rows: RowColumn[] = [
      {
        id: 1,
        columns: [
          { value: "pin_assigned", accessor: "status", dataType: "status" },
        ],
      },
    ];
    render(
      <Table
        headers={headers}
        data={rows}
        statusStyles={{ pin_assigned: { badge: "badge-custom", dot: "dot-custom" } }}
      />,
    );
    expect(screen.getByText("Pin assigned").closest("span")).toHaveClass(
      "badge-custom",
    );
  });

  it("forwards pagination labels and page-size options to the footer", () => {
    render(
      <Table
        headers={headers}
        data={data}
        metadata={{ pagination: { count: 40, current: 1, size: 20 } }}
        rowsPerPageOptions={[20, 40]}
        paginationLabels={{
          rowsPerPage: "Filas por página",
          showing: ({ from, to, total }) => `${from}-${to} de ${total}`,
        }}
      />,
    );
    expect(screen.getByLabelText("Filas por página")).toBeInTheDocument();
    expect(screen.getByText("1-20 de 40")).toBeInTheDocument();
    expect(
      Array.from(
        (screen.getByRole("combobox") as HTMLSelectElement).options,
      ).map((o) => o.value),
    ).toEqual(["20", "40"]);
  });

  describe("accessibility", () => {
    const actions = [
      { label: "Edit", icon: null, onClick: vi.fn() },
      { label: "Archive", icon: null, onClick: vi.fn(), disabled: () => true },
      { label: "Delete", icon: null, onClick: vi.fn() },
    ];
    const kebab = () => screen.getByRole("button", { name: "Acciones" });
    const renderTable = (extra: Partial<React.ComponentProps<typeof Table>> = {}) =>
      render(
        <Table
          headers={headers}
          data={data}
          actions={actions}
          labels={{ actions: "Acciones" }}
          {...extra}
        />,
      );

    beforeEach(() => actions.forEach((action) => action.onClick.mockClear()));

    it("gives the actions column a header", () => {
      renderTable();
      expect(
        screen.getByRole("columnheader", { name: "Acciones" }),
      ).toBeInTheDocument();
    });

    it("exposes the row button as a menu button", () => {
      renderTable();
      expect(kebab()).toHaveAttribute("type", "button");
      expect(kebab()).toHaveAttribute("aria-haspopup", "menu");
      expect(kebab()).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(kebab());
      expect(kebab()).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("menu", { name: "Acciones" })).toBeInTheDocument();
    });

    it("moves focus into the menu and walks it with the arrows, skipping disabled items", () => {
      renderTable();
      fireEvent.click(kebab());
      const edit = screen.getByRole("menuitem", { name: "Edit" });
      const del = screen.getByRole("menuitem", { name: "Delete" });
      expect(edit).toHaveFocus();
      fireEvent.keyDown(edit, { key: "ArrowDown" });
      expect(del).toHaveFocus();
      fireEvent.keyDown(del, { key: "ArrowDown" });
      expect(edit).toHaveFocus();
      fireEvent.keyDown(edit, { key: "End" });
      expect(del).toHaveFocus();
      fireEvent.keyDown(del, { key: "Home" });
      expect(edit).toHaveFocus();
    });

    it.each(["Escape", "Tab"])("%s closes the menu and returns focus", (key) => {
      renderTable();
      fireEvent.click(kebab());
      fireEvent.keyDown(screen.getByRole("menuitem", { name: "Edit" }), { key });
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(kebab()).toHaveFocus();
    });

    it("returns focus to the opener BEFORE running the action", () => {
      let focused: Element | null = null;
      actions[0].onClick.mockImplementation(() => {
        focused = document.activeElement;
      });
      renderTable();
      fireEvent.click(kebab());
      fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
      expect(actions[0].onClick).toHaveBeenCalledWith(1);
      expect(focused).toBe(kebab());
    });

    it("places the menu in viewport coordinates, whatever the page scroll", () => {
      Object.defineProperty(window, "scrollY", { value: 500, configurable: true });
      renderTable();
      kebab().getBoundingClientRect = () =>
        ({ bottom: 100, right: 400 }) as DOMRect;
      fireEvent.click(kebab());
      expect(screen.getByRole("menu").parentElement).toHaveStyle({ top: "104px" });
      Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    });

    it("keeps the column name in a sortable header's accessible name", () => {
      renderTable();
      expect(
        screen.getByRole("button", { name: "Name: Sort ascending" }),
      ).toBeInTheDocument();
    });

    it("exposes the expand button's state", () => {
      renderTable({
        expandFields: [{ label: "Notes", accessor: "notes" }],
        data: [{ ...data[0], expandData: { notes: "x" } }],
      });
      const expand = screen.getByRole("button", { name: "Expand" });
      expect(expand).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(expand);
      expect(screen.getByRole("button", { name: "Collapse" })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });

    it("hides the decorative avatar initials", () => {
      renderTable({
        data: [
          {
            id: 1,
            columns: [{ value: "Alice Doe", accessor: "name", dataType: "avatar" }],
          },
        ],
      });
      expect(screen.getByText("AD")).toHaveAttribute("aria-hidden", "true");
    });

    it("disables the pagination while the rows are loading", () => {
      renderTable({
        isLoading: true,
        metadata: { pagination: { count: 100, current: 1, size: 25 } } as never,
      });
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    });
  });

  describe("rows that open a detail", () => {
    const openable = (props = {}) => {
      const onRowOpen = vi.fn();
      render(
        <Table
          headers={headers}
          data={data}
          actions={[{ label: "Edit", icon: null, onClick: vi.fn() }]}
          onRowOpen={onRowOpen}
          {...props}
        />,
      );
      return onRowOpen;
    };
    const firstCellButton = () =>
      document.querySelector<HTMLButtonElement>("[data-row-open]")!;

    it("renders no extra button when the rows do not open", () => {
      render(<Table headers={headers} data={data} />);
      expect(firstCellButton()).toBeNull();
    });

    it("opens from the first column's button and from the rest of the row", () => {
      const onRowOpen = openable();
      fireEvent.click(firstCellButton());
      expect(onRowOpen).toHaveBeenCalledTimes(1);
      fireEvent.click(firstCellButton().closest("tr")!.lastElementChild!);
      expect(onRowOpen).toHaveBeenCalledTimes(2);
      expect(onRowOpen).toHaveBeenLastCalledWith(1);
    });

    it("moves focus to the row's button, so a dialog can give it back", () => {
      openable();
      fireEvent.click(firstCellButton().closest("tr")!);
      expect(firstCellButton()).toHaveFocus();
    });

    it("says with an arrow that the row opens, and only then", () => {
      const { container, unmount } = render(
        <Table headers={headers} data={data} />,
      );
      expect(container.querySelector(".fa-chevron-right")).toBeNull();
      unmount();

      openable({ actions: [] });
      const row = firstCellButton().closest("tr")!;
      const arrow = row.lastElementChild!.querySelector(".fa-chevron-right");
      expect(arrow).toHaveAttribute("aria-hidden", "true");
      // Every row as wide as the header, or the columns would not line up.
      expect(row.children).toHaveLength(
        document.querySelector("thead tr")!.children.length,
      );
    });

    it("leaves the row's own controls alone", () => {
      const onRowOpen = openable();
      fireEvent.click(screen.getAllByRole("button", { name: "Actions" })[0]);
      expect(onRowOpen).not.toHaveBeenCalled();
      expect(screen.getByRole("menu")).toBeInTheDocument();
    });

    it("does not open while text is being selected", () => {
      const onRowOpen = openable();
      const selection = vi
        .spyOn(window, "getSelection")
        .mockReturnValue({ toString: () => "131" } as Selection);
      fireEvent.click(firstCellButton().closest("tr")!);
      expect(onRowOpen).not.toHaveBeenCalled();
      selection.mockRestore();
    });

    it("marks the row whose detail is open", () => {
      openable({ selectedRowId: 1 });
      expect(firstCellButton().closest("tr")).toHaveAttribute(
        "aria-current",
        "true",
      );
    });
  });

  it("draws a cell's node instead of its value", () => {
    render(
      <Table
        headers={headers}
        data={[
          {
            id: 1,
            columns: [{ value: "raw", accessor: "name", node: <em>Chip</em> }],
          },
        ]}
      />,
    );
    expect(screen.getByText("Chip")).toBeInTheDocument();
    expect(screen.queryByText("raw")).toBeNull();
  });

  it("replaces the empty body with emptyState", () => {
    render(
      <Table
        headers={headers}
        data={[]}
        emptyState={<p>Nothing received yet</p>}
      />,
    );
    expect(screen.getByText("Nothing received yet")).toBeInTheDocument();
    expect(screen.queryByText("No records")).toBeNull();
  });
});
