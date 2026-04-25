import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Loader2 } from "lucide-react";
import { useAppToast } from "@/components/common/toast";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { DataTable } from "@/components/common/data-table";
import type {
  DataTableColumn,
  DataTableConfig,
} from "@/components/common/data-table/types";
import { useInventoryHistoryFilters } from "../hooks/useInventoryHistoryFilters";
import { InventoryHistoryFilters } from "./InventoryHistoryFilters";
import { useContractors } from "@/features/contractors/hooks/useContractors";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { useInventoryHistoryColumns } from "../hooks/useInventoryHistoryColumns";
import { InventoryHistoryImportExcelDialog } from "./InventoryHistoryImportExcelDialog";
import {
  inventoryHistoryGet,
  inventoryHistoryExportExcel,
} from "../api/inventoryHistoryApi";
import type { InventoryHistoryItem } from "../types/index";

const fmt = (v: number | null | undefined) => {
  if (v == null) return "-";
  return Number(v).toLocaleString("uz-UZ", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const fmtDate = (v: string | null | undefined) => {
  if (!v) return "-";
  try {
    return new Date(v).toLocaleDateString("uz-UZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return v;
  }
};

const PAGE_SIZE = 30;

const InventoryHistoryPage = () => {
  const toast = useAppToast();
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    { minHeight: 400, topOffset: 30 },
  );

  const filters = useInventoryHistoryFilters();
  const { buildings } = useUserBuildings();
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const { contractors } = useContractors(
    { size: 1000 },
    { enabled: !isWarehouseman },
  );

  const [items, setItems] = useState<InventoryHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);
  const observerRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<InventoryHistoryItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  const tableConfig = useMemo((): DataTableConfig<InventoryHistoryItem> => {
    const cols: DataTableColumn<InventoryHistoryItem>[] = [
      {
        id: "date",
        label: "Сана",
        accessor: "date",
        width: 8,
        sortable: true,
        editable: false,
        render: (value: string) => (
          <span className="text-sm text-gray-700 whitespace-nowrap">
            {fmtDate(value)}
          </span>
        ),
        footer: (_data: InventoryHistoryItem[]) => (
          <div className="font-bold">Жами:</div>
        ),
      },
      {
        id: "resourceType",
        label: "Товар номи",
        accessor: "resourceType",
        width: 18,
        sortable: false,
        editable: false,
        render: (value: string) => (
          <div
            className="truncate max-w-[240px] font-medium text-gray-900"
            title={value || ""}
          >
            {value || "-"}
          </div>
        ),
      },
      {
        id: "code",
        label: "Код",
        accessor: "code",
        width: 9,
        sortable: false,
        editable: false,
        render: (value: string) => (
          <span className="text-sm text-gray-600 whitespace-nowrap">
            {value || "-"}
          </span>
        ),
      },
      {
        id: "unit",
        label: "Бирлиги",
        accessor: "unit",
        width: 6,
        sortable: false,
        editable: false,
        render: (value: string) => (
          <span className="text-sm text-gray-600">{value || "-"}</span>
        ),
      },
      {
        id: "amount",
        label: "Миқдори",
        accessor: "amount",
        width: 7,
        sortable: true,
        editable: false,
        render: (value: number) => (
          <span className="text-sm text-green-700 text-right font-bold block">
            {fmt(value)}
          </span>
        ),
      },
      {
        id: "price",
        label: "Нархи",
        accessor: "price",
        width: 9,
        sortable: true,
        editable: false,
        visible: !isWarehouseman,
        render: (value: number) => (
          <span className="text-sm text-gray-700 text-right block">
            {fmt(value)}
          </span>
        ),
      },
      {
        id: "total",
        label: "Сумма",
        accessor: "total",
        width: 10,
        sortable: true,
        editable: false,
        visible: !isWarehouseman,
        render: (value: number) => (
          <span className="text-sm font-semibold text-gray-900 text-right block">
            {fmt(value)}
          </span>
        ),
        footer: (data: InventoryHistoryItem[]) => (
          <div
            className="font-bold"
            title={fmt(data.reduce((sum, item) => sum + (item.total || 0), 0))}
          >
            {fmt(data.reduce((sum, item) => sum + (item.total || 0), 0))}
          </div>
        ),
      },
      {
        id: "comment",
        label: "Изоҳ",
        accessor: "comment",
        width: 12,
        sortable: false,
        editable: false,
        render: (value: string) => (
          <div
            className="truncate max-w-[180px] text-gray-600 text-sm"
            title={value || ""}
          >
            {value || "-"}
          </div>
        ),
      },
      {
        id: "supplier",
        label: "Таъминотчи",
        accessor: "supplier",
        width: 12,
        sortable: false,
        editable: false,
        render: (value: string) => (
          <div
            className="truncate max-w-[160px] text-gray-700 text-sm"
            title={value || ""}
          >
            {value || "-"}
          </div>
        ),
      },
      {
        id: "counterparty",
        label: "Контрагент",
        accessor: "counterparty",
        width: 12,
        sortable: false,
        editable: false,
        visible: !isWarehouseman,
        render: (value: string) => (
          <div
            className="truncate max-w-[160px] text-gray-700 text-sm"
            title={value || ""}
          >
            {value || "-"}
          </div>
        ),
      },
    ];

    return {
      columns: cols,
      actions: [],
      enableSelection: false,
      enablePagination: false,
      onSortChange: setSorts,
    };
  }, [isWarehouseman]);

  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useInventoryHistoryColumns(tableConfig.columns);

  const loadData = useCallback(
    async (pageNum: number, append: boolean = false) => {
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setError(null);
      }

      try {
        const res = await inventoryHistoryGet({
          page: pageNum,
          size: PAGE_SIZE,
          search: filters.search || undefined,
          buildingIds:
            filters.filterBuildingIds.length > 0
              ? filters.filterBuildingIds
              : undefined,
          counterPartyIds:
            filters.filterCounterPartyIds.length > 0
              ? filters.filterCounterPartyIds
              : undefined,
          from: filters.filterFrom || undefined,
          to: filters.filterTo || undefined,
          sort:
            sorts.length > 0
              ? sorts.map((s) => `${s.field},${s.direction}`)
              : undefined,
        });

        const newItems = res.data || [];
        const total =
          typeof res.metadata?.total === "number" ? res.metadata.total : 0;

        if (append) {
          setItems((prev) => {
            const updated = [...prev, ...newItems];
            setHasMore(updated.length < total);
            return updated;
          });
        } else {
          setItems(newItems);
          setHasMore(newItems.length < total);
        }
        setPage(pageNum);
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Маълумот юклашда хатолик";
        setError(msg);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      filters.search,
      filters.filterBuildingIds,
      filters.filterCounterPartyIds,
      filters.filterFrom,
      filters.filterTo,
      sorts,
    ],
  );

  const refetch = useCallback(() => {
    loadData(0, false);
  }, [loadData]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    if (!observerRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
          loadData(page + 1, true);
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(observerRef.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loading, page, loadData]);

  const handleExportExcel = useCallback(async () => {
    try {
      await inventoryHistoryExportExcel({
        search: filters.search || undefined,
        buildingIds:
          filters.filterBuildingIds.length > 0
            ? filters.filterBuildingIds
            : undefined,
        counterPartyIds:
          filters.filterCounterPartyIds.length > 0
            ? filters.filterCounterPartyIds
            : undefined,
        from: filters.filterFrom || undefined,
        to: filters.filterTo || undefined,
      });
      toast.success("Муваффақиятли", "Excel файл юклаб олинди");
    } catch {
      toast.error("Хатолик", "Excel экспортда хатолик юз берди");
    }
  }, [filters, toast]);

  return (
    <div className="w-full flex flex-col bg-gray-50 h-full">
      <div
        ref={filtersRef}
        className="flex-shrink-0 w-full sticky top-0 z-10 bg-white"
      >
        <InventoryHistoryFilters
          search={filters.search}
          onSearchChange={filters.setSearch}
          filterBuildingIds={filters.filterBuildingIds}
          onFilterBuildingIdsChange={filters.setFilterBuildingIds}
          filterCounterPartyIds={filters.filterCounterPartyIds}
          onFilterCounterPartyIdsChange={filters.setFilterCounterPartyIds}
          counterparties={contractors}
          filterFrom={filters.filterFrom}
          onFilterFromChange={filters.setFilterFrom}
          filterTo={filters.filterTo}
          onFilterToChange={filters.setFilterTo}
          onClearFilters={filters.clearFilters}
          hasActiveFilters={filters.hasActiveFilters}
          buildings={buildings}
          onImportExcelClick={() => setImportDialogOpen(true)}
          onExportExcelClick={handleExportExcel}
          onSettingsClick={() => setColumnVisibilityDialogOpen(true)}
        />
      </div>

      <div className="flex-1 overflow-hidden bg-white">
        {error ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-red-500 font-medium mb-2">Хатолик юз берди</p>
            <p className="text-sm text-gray-500 mb-4">{error}</p>
            <button
              onClick={refetch}
              className="text-sm text-[#635bff] hover:underline"
            >
              Қайта уриниш
            </button>
          </div>
        ) : loading && items.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[#635bff]" />
          </div>
        ) : (
          <div className="overflow-auto" style={{ height: tableHeight }}>
            <DataTable
              data={items}
              config={tableConfig}
              currentSorts={sorts}
              storageKey="inventory-history-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
            />

            {hasMore && (
              <div
                ref={observerRef}
                className="flex items-center justify-center py-4 min-h-[60px]"
              >
                {loadingMore && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                    <span className="text-sm text-gray-600">Юкланмоқда...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {visibleColumns.length > 0 && columnOrder.length > 0 && (
          <ColumnVisibilityDialog
            open={columnVisibilityDialogOpen}
            onOpenChange={setColumnVisibilityDialogOpen}
            columns={tableConfig.columns}
            visibleColumns={visibleColumns}
            columnOrder={columnOrder}
            onVisibleColumnsChange={onVisibleColumnsChange}
            onColumnOrderChange={onColumnOrderChange}
            storageKey="inventory-history-table-columns"
          />
        )}
      </div>

      <InventoryHistoryImportExcelDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onSuccess={refetch}
        buildings={buildings}
        defaultBuildingId={
          filters.filterBuildingIds.length > 0
            ? filters.filterBuildingIds[0]
            : buildings.length > 0
              ? buildings[0].id
              : null
        }
      />
    </div>
  );
};

export default InventoryHistoryPage;
