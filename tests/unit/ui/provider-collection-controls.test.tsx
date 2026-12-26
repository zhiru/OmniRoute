import React, { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useTranslations } from "next-intl";
import {
  CollectionPagination,
  CollectionViewControls,
  CollectionLayout,
  type CollectionPageSize,
  type CollectionView,
} from "@/app/(dashboard)/dashboard/providers/[id]/components/ProviderCollectionControls";
import ConnectionRow from "@/app/(dashboard)/dashboard/providers/[id]/components/ConnectionRow";
import type { ConnectionRowProps } from "@/app/(dashboard)/dashboard/providers/[id]/components/connectionRowTypes";
import { ModelVisibilityToolbar } from "@/app/(dashboard)/dashboard/providers/[id]/components/ModelRow";
const noop = () => {};
afterEach(cleanup);
function Controls() {
  const [view, setView] = useState<CollectionView>("list"),
    [columns, setColumns] = useState(3),
    [size, setSize] = useState<CollectionPageSize>(10),
    [page, setPage] = useState(0);
  return (
    <>
      <CollectionViewControls
        view={view}
        onChange={setView}
        columns={columns}
        onColumnsChange={setColumns}
      />
      <CollectionPagination
        total={101}
        page={page}
        pageSize={size}
        onPage={setPage}
        onPageSize={setSize}
      />
      <output>
        {view}:{columns}:{size}
      </output>
    </>
  );
}
describe("Provider collection views and pagination", () => {
  it("portals model filters, preserves selections and returns keyboard focus on Escape", async () => {
    const user = userEvent.setup();
    const onSelectAll = vi.fn();
    const onDeselectAll = vi.fn();
    const onTestAll = vi.fn();
    function ModelFilters() {
      const t = useTranslations("providers");
      const [search, setSearch] = useState("");
      const [visibility, setVisibility] = useState<"all" | "visible" | "hidden">("all");
      const [free, setFree] = useState<"all" | "free" | "paid">("all");
      const [autoHide, setAutoHide] = useState(false);
      return (
        <div style={{ overflow: "hidden" }}>
          <ModelVisibilityToolbar
            collectionControls={<span>Collection views</span>}
            t={t}
            filterValue={search}
            onFilterChange={setSearch}
            activeCount={3}
            totalCount={5}
            onSelectAll={onSelectAll}
            onDeselectAll={onDeselectAll}
            onTestAll={onTestAll}
            visibilityFilter={visibility}
            onVisibilityFilterChange={setVisibility}
            freeFilter={free}
            onFreeFilterChange={setFree}
            autoHideFailed={autoHide}
            onAutoHideFailedChange={setAutoHide}
          />
        </div>
      );
    }
    const { container } = render(<ModelFilters />);
    const trigger = screen.getByRole("button", { name: "Filters" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull();
    trigger.focus();
    await user.keyboard("{Enter}");
    const panel = screen.getByRole("dialog", { name: "Filters" });
    expect(container.contains(panel)).toBe(false);
    expect(panel.classList.contains("flex")).toBe(true);
    expect(panel.classList.contains("flex-wrap")).toBe(true);
    expect(panel.contains(document.activeElement)).toBe(true);
    await user.click(within(panel).getByRole("button", { name: "Hidden only" }));
    await user.click(within(panel).getByRole("button", { name: "Free only" }));
    await user.click(within(panel).getByRole("checkbox", { name: "Auto-hide failed models" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await user.keyboard(" ");
    const reopened = screen.getByRole("dialog", { name: "Filters" });
    expect(
      within(reopened).getByRole("button", { name: "Hidden only" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(
      within(reopened).getByRole("button", { name: "Free only" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(
      within(reopened).getByRole("checkbox", { name: "Auto-hide failed models" })
    ).toHaveProperty("checked", true);
    await user.click(screen.getByRole("textbox"));
    expect(screen.queryByRole("dialog", { name: "Filters" })).toBeNull();
    await user.type(screen.getByRole("textbox"), "model outside first page");
    expect(screen.getByRole("textbox")).toHaveProperty("value", "model outside first page");
    await user.click(screen.getByRole("button", { name: "All", exact: true }));
    await user.click(screen.getByRole("button", { name: "Hide all" }));
    await user.click(screen.getByRole("button", { name: "Test all models" }));
    expect(onSelectAll).toHaveBeenCalledOnce();
    expect(onDeselectAll).toHaveBeenCalledOnce();
    expect(onTestAll).toHaveBeenCalledOnce();
  });

  it("offers list, cards and table while configuring cards independently", () => {
    render(<Controls />);
    fireEvent.click(screen.getByRole("button", { name: "Cards" }));
    expect(screen.getByRole("button", { name: "Cards" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("combobox", { name: "Cards per row" }));
    fireEvent.click(screen.getByRole("option", { name: "4", exact: true }));
    expect(screen.getByRole("status").textContent).toBe("cards:4:10");
    fireEvent.click(screen.getByRole("button", { name: "Table", exact: true }));
    expect(screen.getByRole("status").textContent).toBe("table:4:10");
  });
  it("offers all requested sizes and collapses pagination for All", () => {
    render(<Controls />);
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByRole("button", { name: "Page 2" }).getAttribute("aria-current")).toBe(
      "page"
    );
    fireEvent.click(screen.getByRole("combobox", { name: "Per page" }));
    for (const value of ["10", "15", "20", "50", "100", "All"])
      expect(screen.getByRole("option", { name: value, exact: true })).toBeTruthy();
    fireEvent.click(screen.getByRole("option", { name: "All", exact: true }));
    expect(screen.getByRole("button", { name: "Next page" })).toHaveProperty("disabled", true);
    expect(screen.getByText("1–101 / 101")).toBeTruthy();
  });
  it("keeps an empty collection at zero and disables page navigation", () => {
    render(
      <CollectionPagination total={0} page={5} pageSize="all" onPage={noop} onPageSize={noop} />
    );
    expect(screen.getByText("0–0 / 0")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous page" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Next page" })).toHaveProperty("disabled", true);
  });
  it.each(["connections", "availableModels"] as const)(
    "names the table and scrollbar with the translated %s label",
    (labelKey) => {
      function NamedTable() {
        const t = useTranslations("providers");
        return (
          <CollectionLayout view="table" columns={3} headers={[]} tableLabel={t(labelKey)}>
            <tr>
              <td>Item</td>
            </tr>
          </CollectionLayout>
        );
      }
      const { container } = render(<NamedTable />);
      const label = labelKey === "connections" ? "Connections" : "Available Models";
      expect(screen.getByRole("table", { name: label })).toBeTruthy();
      expect(container.querySelector('[role="scrollbar"]')?.getAttribute("aria-label")).toBe(
        `Top ${label} horizontal scrollbar`
      );
    }
  );
  it("renders semantic account table cells and retains actions and details", () => {
    const onEdit = vi.fn();
    const props = {
      connection: {
        id: "a",
        name: "Account A",
        provider: "codex",
        isActive: true,
        testStatus: "active",
      },
      isCodex: true,
      isOAuth: false,
      codexViewMode: "table",
      onRetest: noop,
      onToggleActive: noop,
      onEdit,
      onDelete: noop,
    } as ConnectionRowProps;
    const { container } = render(
      <CollectionLayout
        view="table"
        tableLabel="Connections"
        columns={3}
        headers={["Account", "Status", "Quota", "Actions"]}
      >
        <ConnectionRow {...props} />
      </CollectionLayout>
    );
    expect(screen.queryByRole("meter")).toBeNull();
    expect(
      screen
        .getByRole("table")
        .querySelectorAll("[aria-valuenow], [aria-valuemin], [aria-valuemax]")
    ).toHaveLength(0);
    const emptyTracks = container.querySelectorAll('[aria-hidden="true"].h-1\\.5');
    expect(emptyTracks).toHaveLength(2);
    for (const track of emptyTracks) {
      expect(track.hasAttribute("role")).toBe(false);
      expect(track.children).toHaveLength(0);
      expect(track.parentElement?.textContent).toContain("—");
    }
    expect(container.querySelector("[data-slot=data-table-shell]")).toBeNull();
    expect(container.querySelector(".ci-data-table__frame")).toBeNull();
    const tableContainer = container.querySelector("[data-slot=table-container]");
    expect(tableContainer).not.toBeNull();
    expect(tableContainer!.classList.contains("ci-table-container")).toBe(true);
    expect(tableContainer!.getAttribute("data-variant")).toBe("plain");
    const wrapper = container.firstElementChild!;
    expect(wrapper.classList.contains("border")).toBe(false);
    expect(wrapper.classList.contains("border-border")).toBe(false);
    expect(wrapper.classList.contains("rounded-lg")).toBe(false);
    expect(wrapper.classList.contains("max-w-full")).toBe(true);
    expect(wrapper.classList.contains("overflow-x-auto")).toBe(true);
    expect(screen.getByRole("table").classList.contains("min-w-[800px]")).toBe(true);
    expect(screen.getAllByRole("columnheader")).toHaveLength(4);
    expect(screen.getAllByRole("cell")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getAllByRole("cell")).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledOnce();
  });
  for (const view of ["list", "cards", "table"] as const) {
    it.each([0, 50, 100])(`renders one weekly bar at %s%% in ${view} view`, (percent) => {
      const props = {
        connection: {
          id: "weekly",
          provider: "codex",
          name: "Weekly account",
          isActive: true,
          testStatus: "active",
        },
        isCodex: true,
        isOAuth: false,
        codexViewMode: view,
        codexGlobalServiceMode: "ultrafast",
        quotaCache: {
          quotas: {
            session: { used: percent, total: 100, windowSeconds: 604800, displayName: "Weekly" },
          },
        },
        onRetest: noop,
        onToggleActive: noop,
        onEdit: noop,
        onDelete: noop,
      } as ConnectionRowProps;
      render(
        <CollectionLayout
          view={view}
          tableLabel="Connections"
          columns={3}
          headers={["Account", "Status", "Quota", "Actions"]}
        >
          <ConnectionRow {...props} />
        </CollectionLayout>
      );
      expect(screen.getAllByRole("meter")).toHaveLength(1);
      const meter = screen.getByRole("meter", { name: "7d" });
      expect(meter.getAttribute("aria-valuenow")).toBe(String(percent));
      expect(meter.getAttribute("aria-valuemin")).toBe("0");
      expect(meter.getAttribute("aria-valuemax")).toBe("100");
      expect((meter.firstElementChild as HTMLElement).style.width).toBe(`${percent}%`);
      expect(screen.queryByText("5h")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Details" }));
      expect(screen.getByText("Ultrafast")).toBeTruthy();
      expect(screen.getAllByRole("meter")).toHaveLength(1);
    });
  }
});
