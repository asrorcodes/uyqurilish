import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useWorks } from "../hooks/useWorks";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import { useWorkCategoriesInfiniteCommon } from "@/hooks/common/useWorkCategoriesCommon";
import { useAppToast } from "@/components/common/toast";
import { DataTable } from "@/components/common/data-table";
import type { WorkItem } from "../types/works";
import { WorksFilters } from "./WorksFilters";
import { ErrorDisplay } from "./ErrorDisplay";
import { useWorkColumns } from "../config/worksTableConfig";
import { useWorkActions } from "../config/worksTableConfig";
import { useWorkColumns as useWorkColumnVisibility } from "../hooks/useWorkColumns";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { usePermissions } from "@/shared/common/usePermissions";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useBrigadirsQuery } from "../../board/hooks/useBoardFilters";

const WorksPage = () => {
  const toast = useAppToast();

  // Permission states
  const [isUpdateChildStatus, setIsUpdateChildStatus] =
    useState<boolean>(false);
  const [isUpdate, setIsUpdate] = useState<boolean>(false);
  const [isDelete, setIsDelete] = useState<boolean>(false);

  const [size] = useState(20);

  // Filter States (localStorage'da saqlanmaydi)
  const [search, setSearch] = useState("");
  const [selectedBoss, setSelectedBoss] = useState<string>("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);

  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<WorkItem>>
  >({});

  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  const { data: permissionsList } = usePermissions();
  useEffect(() => {
    const item = permissionsList.find((p) => p?.name === "workrequest");
    setIsUpdateChildStatus(Boolean(item?.permission?.isUpdateChildStatus));
    setIsUpdate(Boolean(item?.permission?.isUpdate));
    setIsDelete(Boolean(item?.permission?.isDelete));
  }, [permissionsList]);

  const {
    works,
    loading,
    loadingMore,
    hasMore,
    fetchNextPage,
    error,
    deleteWorkItem,
  } = useWorks({
    size,
    search: search || undefined,
    bossId:
      selectedBoss && selectedBoss !== "all"
        ? parseInt(selectedBoss)
        : undefined,
    buildingId:
      selectedBuilding && selectedBuilding !== "all"
        ? parseInt(selectedBuilding)
        : undefined,
    workCategoryId:
      selectedCategory && selectedCategory !== "all"
        ? parseInt(selectedCategory)
        : undefined,
    status:
      selectedStatus && selectedStatus !== "all" ? selectedStatus : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  const { buildings } = useBuildings();
  const { unit: units } = useUnits();
  const {
    categories,
    hasNextPage: categoriesHasMore,
    isFetchingNextPage: categoriesLoadingMore,
    fetchNextPage: fetchCategoriesNextPage,
  } = useWorkCategoriesInfiniteCommon();
  const { data: brigadirsData } = useBrigadirsQuery();
  const brigadirs = brigadirsData || [];

  const uniqueBosses = useMemo(() => {
    const bossesMap = new Map();

    brigadirs.forEach((b: any) => {
      bossesMap.set(b.id, { id: b.id, name: b.fullName });
    });

    return Array.from(bossesMap.values());
  }, [brigadirs]);

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof WorkItem, value: any) => {
      const numId = typeof id === "string" ? parseInt(id) : id;

      if (modifiedRows.length > 0 && !modifiedRows.includes(numId)) {
        toast.error(
          "Хатолик",
          "Бир вақтда фақат битta қаторни таҳрирлаш мумкин",
        );
        return;
      }

      setEditingData((prev) => ({
        ...prev,
        [numId]: {
          ...(prev[numId] || {}),
          [field]: value,
        },
      }));

      if (!modifiedRows.includes(numId)) {
        setModifiedRows((prev) => [...prev, numId]);
      }
    },
    [modifiedRows, toast],
  );

  const handleRowClick = useCallback(
    (row: WorkItem) => {
      if (!isUpdate) {
        return;
      }

      if (modifiedRows.includes(row.id)) {
        return;
      }

      if (modifiedRows.length > 0) {
        toast.error(
          "Хатолик",
          "Бир вақтда фақат битта қаторни таҳрирлаш мумкин. Аввал жорий қаторни сақлаш ёки бекор қилиш кеrak",
        );
        return;
      }

      setEditingData({
        [row.id]: { ...row },
      });
      setModifiedRows([row.id]);
    },
    [modifiedRows, toast, isUpdate],
  );

  const handleDelete = useCallback(
    async (work: WorkItem) => {
      if (window.confirm("Ишни ўчиришни хоҳлайсизми?")) {
        const result = await deleteWorkItem(work.id);
        if (result.success) {
          toast.success("Муваффақиятли", "Иш муваффақиятли ўчирилди");
        } else {
          toast.error("Хатолик", result.error || "Ўчиришда хатолик");
        }
      }
    },
    [deleteWorkItem, toast],
  );

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
    },
    [],
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const handleBossChange = useCallback((value: string) => {
    setSelectedBoss(value);
  }, []);

  const handleBuildingChange = useCallback((value: string) => {
    setSelectedBuilding(value);
  }, []);

  const handleCategoryChange = useCallback((value: string) => {
    setSelectedCategory(value);
  }, []);

  const handleStatusChange = useCallback((value: string) => {
    setSelectedStatus(value);
  }, []);

  const displayData = useMemo(
    () =>
      works.map((work) => {
        const edited = editingData[work.id];
        return edited ? { ...work, ...edited } : work;
      }),
    [works, editingData],
  );

  const columns = useWorkColumns(
    modifiedRows,
    editingData,
    units,
    handleCellEdit,
    isUpdateChildStatus,
    isUpdate,
  );
  const actions = useWorkActions(modifiedRows, handleDelete, isDelete);

  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkColumnVisibility(columns);

  const tableConfig = useMemo(
    () => ({
      columns,
      actions,
      enablePagination: false,
      emptyMessage: "Маълумот топилмади",
      onRowClick: () => {},
      onSortChange: handleSortChange,
    }),
    [columns, actions, handleRowClick, handleSortChange],
  );

  const filtersRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loading && !loadingMore) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.unobserve(el);
  }, [hasMore, loading, loadingMore, fetchNextPage]);

  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    },
  );

  return (
    <div className="w-full flex flex-col ">
      <div className="bg-white rounded-lg shadow-sm flex flex-col">
        <div className="flex-shrink-0 ">
          <WorksFilters
            ref={filtersRef}
            search={search}
            onSearchChange={handleSearchChange}
            selectedBoss={selectedBoss}
            onBossChange={handleBossChange}
            selectedBuilding={selectedBuilding}
            onBuildingChange={handleBuildingChange}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            selectedStatus={selectedStatus}
            onStatusChange={handleStatusChange}
            bosses={uniqueBosses}
            buildings={buildings}
            categories={categories}
            categoriesHasMore={Boolean(categoriesHasMore)}
            categoriesLoadingMore={categoriesLoadingMore}
            onCategoriesLoadMore={() => {
              if (categoriesHasMore && !categoriesLoadingMore) {
                void fetchCategoriesNextPage();
              }
            }}
            onColumnSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          />
        </div>
        <div
          className="overflow-y-auto overflow-x-auto flex-shrink-0 p-4"
          style={{ height: tableHeight }}
        >
          {loading ? (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Юкланмоқда...</p>
              </div>
            </div>
          ) : error ? (
            <ErrorDisplay message={error} />
          ) : (
            <>
              <DataTable
                data={displayData}
                config={tableConfig}
                onCellEdit={handleCellEdit}
                modifiedRows={modifiedRows}
                storageKey="works-table-widths"
                visibleColumns={
                  visibleColumns.length > 0 ? visibleColumns : undefined
                }
                columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
                onVisibleColumnsChange={onVisibleColumnsChange}
                onColumnOrderChange={onColumnOrderChange}
                currentSorts={sorts}
                stickyHeader={true}
              />
              {hasMore && !loading && (
                <div
                  ref={observerRef}
                  className="flex items-center justify-center py-4 min-h-[60px]"
                >
                  {loadingMore && (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <span className="text-sm text-gray-600">
                        Юкланмоқда...
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="works-table-columns"
        />
      )}
    </div>
  );
};

export default WorksPage;
