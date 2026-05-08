import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2, ArrowUp } from "lucide-react";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { DataTree } from "@/components/common/tree-table";
import { Button } from "@/components/ui/button";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useWorkCategoriesInfiniteCommon } from "@/hooks/common/useWorkCategoriesCommon";
import { useWorksRequired, useWorkTypeUnits, useMoneyTypes } from "../hooks/useWorkPlan";
import { useAppToast } from "@/components/common/toast";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { useWorkPlanColumns } from "../hooks/useWorkPlanColumns";
import { useWorkPlanHandlers } from "../hooks/useWorkPlanHandlers";
import { useWorkPlanExcel } from "../hooks/useWorkPlanExcel";
import { useWorkPlanRoles } from "../hooks/useWorkPlanRoles";
import { useWorkPlanOptions } from "../hooks/useWorkPlanOptions";
import { useWorkPlanData } from "../hooks/useWorkPlanData";
import { useWorkPlanModals } from "../hooks/useWorkPlanModals";
import { createWorkPlanTableConfig } from "../config/workPlanTableConfig";
import { WorkPlanFilters } from "./WorkPlanFilters";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import type { TableWorkItem } from "../utils/workPlanUtils";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { exportExcelBySection } from "../api/excelApi";
import { useDebounce } from "@/hooks/useDebounce";

const ImportStep1Dialog = lazy(() =>
  import("./ImportStep1Dialog").then((m) => ({
    default: m.ImportStep1Dialog,
  })),
);
const ImportStep2Dialog = lazy(() =>
  import("./ImportStep2Dialog").then((m) => ({
    default: m.ImportStep2Dialog,
  })),
);
const CreateWorkPlanDialog = lazy(() => import("./CreateWorkPlanDialog"));
import type { TaskPayload, WorkPlanData } from "../types/workPlan";
import {
  type WorkCreateRequest,
  type WorkUpdateRequest,
} from "../api/workplanApi";

interface WorkPlanProps {
  hideBuildingFilter?: boolean;
  initialBuildingId?: number | null;
  initialSectionId?: number | null;
}

const WorkPlan = ({
  hideBuildingFilter = false,
  initialBuildingId = null,
  initialSectionId = null,
}: WorkPlanProps) => {
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const isPTO = user?.roles?.includes("PTO");

  const urlBuildingId =
    searchParams.get("buildingId") ??
    (initialBuildingId != null ? String(initialBuildingId) : null);
  const urlSectionId =
    searchParams.get("buildingSectionId") ??
    (initialSectionId != null ? String(initialSectionId) : null);

  // Basic state
  const [file, setFile] = useState<File | null>(null);
  const [dialogKey, setDialogKey] = useState<string>(Date.now().toString());
  const [tempIdCounter, setTempIdCounter] = useState<number>(-1);
  const [modifiedRows, setModifiedRows] = useState<Set<number>>(new Set());
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    row: TableWorkItem | null;
  }>({ open: false, row: null });

  const modifiedRowIds = useMemo(
    () => Array.from(modifiedRows),
    [modifiedRows],
  );
  const pageSize = 20; // Fixed size for lazy loading (infinite scroll)
  const [selectedBuilding, setSelectedBuilding] = useState<string[]>(() =>
    urlBuildingId ? [urlBuildingId] : [],
  );
  const observerTarget = useRef<HTMLDivElement>(null);
  const [selectedSection, setSelectedSection] = useState<string[]>([]);
  const [dialogSelectedBuilding, setDialogSelectedBuilding] = useState<
    string | null
  >(null);

  // Obyekt/объект detail sahifasidan yoki bo‘lim sahifasidan kelganda URL dagi filterni qo‘llash
  useEffect(() => {
    if (urlBuildingId && urlSectionId) {
      setSelectedBuilding([urlBuildingId]);
      setSelectedSection([urlSectionId]);
      setDialogSelectedBuilding(urlBuildingId);
    } else if (urlBuildingId) {
      setSelectedBuilding([urlBuildingId]);
      setSelectedSection([]);
    }
  }, [urlBuildingId, urlSectionId]);
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    },
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedWork, setselectedWork] = useState<WorkPlanData | null>(null);

  // Obyekt o'zgarganda, bo'lim tanlovini tozalash
  const handleBuildingChange = useCallback((value: string[]) => {
    setSelectedBuilding(value);
    setSelectedSection([]); // Obyekt o'zgarganda bo'lim tanlovini tozalash
  }, []);
  const [selectedCategory, setSelectedCategory] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>([]);
  const [search, setSearch] = useState<string>("");
  const [categoryFilterSearch, setCategoryFilterSearch] = useState("");
  /** API uchun — har tugma bosilishida emas, 400ms keyin */
  const debouncedSearch = useDebounce(search, 400);
  const debouncedCategoryFilterSearch = useDebounce(categoryFilterSearch, 400);
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  // Dialog uchun alohida state'lar (sahifadagi filterlarga ta'sir qilmasligi uchun)

  const [dialogSelectedSection, setDialogSelectedSection] = useState<
    string | null
  >(null);

  const handleDateFrom = useCallback((value: string) => {
    setDateFrom(value);
  }, []);

  const handleDateTo = useCallback((value: string) => {
    setDateTo(value);
  }, []);

  // Hooks
  const toast = useAppToast();
  const { buildings } = useUserBuildings();
  const { buildingSection, refetch: refetchMainSections } = useBuildingSection(
    selectedBuilding.length > 0 ? Number(selectedBuilding[0]) : null,
  );
  const {
    buildingSection: dialogBuildingSection,
    refetch: refetchDialogSections,
  } = useBuildingSection(
    dialogSelectedBuilding ? Number(dialogSelectedBuilding) : null,
  );
  const {
    categories: categoriesForOptions,
    hasNextPage: categoriesHasMore,
    isFetchingNextPage: categoriesLoadingMore,
    fetchNextPage: fetchCategoriesNextPage,
  } = useWorkCategoriesInfiniteCommon(debouncedCategoryFilterSearch);
  const { units } = useWorkTypeUnits();
  const { moneyTypes } = useMoneyTypes();

  const handleCategoriesLoadMore = useCallback(() => {
    if (categoriesHasMore && !categoriesLoadingMore) {
      void fetchCategoriesNextPage();
    }
  }, [categoriesHasMore, categoriesLoadingMore, fetchCategoriesNextPage]);

  // Custom hooks
  const { isPtoUser, isForemanUser, isAdmin, isReadOnly, ensureCanModify } =
    useWorkPlanRoles();
  const { categoryOptions, unitOptions } = useWorkPlanOptions({
    categoriesAll: categoriesForOptions,
    units,
  });
  const modals = useWorkPlanModals();

  // Data fetching
  const {
    works,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    metadata,
    createWork,
    updateWork,
    deleteWork,
    getResources,
    createResourceItem,
    updateResourceItem,
    deleteResourceItem,
    refetch,
    fetchWorkById,
    resources,
  } = useWorksRequired({
    infiniteScroll: true,
    size: pageSize,
    buildingId:
      selectedBuilding.length > 0 ? selectedBuilding.map(Number) : undefined,
    buildingSectionId:
      selectedSection.length > 0 ? selectedSection.map(Number) : undefined,
    workCategoryId:
      selectedCategory.length > 0 ? selectedCategory.map(Number) : undefined,
    status: selectedStatus.length > 0 ? selectedStatus : undefined,
    search: debouncedSearch,
    dateTo,
    dateFrom,
  });

  /** Infinite scroll: effect qayta ulanmasin — holat ref orqali */
  const scrollLoadRef = useRef({
    hasMore,
    loading,
    loadingMore,
    loadMore,
  });
  scrollLoadRef.current = { hasMore, loading, loadingMore, loadMore };

  const infiniteFooterVisible =
    hasMore && !loading && works.length > 0 && Boolean(loadMore);

  useEffect(() => {
    if (!infiniteFooterVisible) return;
    const el = observerTarget.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const r = scrollLoadRef.current;
        if (
          entry.isIntersecting &&
          r.hasMore &&
          !r.loading &&
          !r.loadingMore &&
          r.loadMore
        ) {
          r.loadMore();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [infiniteFooterVisible]);

  // Data management
  const { data, setData, loadChildren } = useWorkPlanData({
    works,
    getResources,
    start: dateFrom,
    end: dateTo,
  });

  // Handlers
  const { handleCellEdit, confirmDelete } = useWorkPlanHandlers({
    isReadOnly,
    ensureCanModify,
    data,
    setData,
    modifiedRows,
    setModifiedRows,
    tempIdCounter,
    setTempIdCounter,
    createWork,
    updateWork,
    deleteWork,
    createResourceItem,
    updateResourceItem,
    deleteResourceItem,
    loadChildren,
    toast,
  });

  // Excel handlers
  const {
    excelReadLoading,
    excelUploadLoading,
    excelReadError,
    excelCells,
    handleContinueStep1,
    handleFileChange,
    handleConfirmExcel,
    resetExcel,
  } = useWorkPlanExcel({
    selectedSection: dialogSelectedSection, // Dialog'dan tanlangan bo'limni ishlatish
    ensureCanModify,
    onImportStep1Close: () => modals.setOpenImportStep1(false),
    onImportStep2Open: () => {
      modals.setOpenImportStep2(true);
    },
    onImportStep2Close: () => {
      modals.setOpenImportStep2(false);
      setDialogSelectedBuilding(null);
      setDialogSelectedSection(null);
      setFile(null);
      setDialogKey(Date.now().toString());
    },
    onFileSet: setFile,
    onRefetch: refetch,
  });
  // ('CREATED' | 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED')
  const handleExport = useCallback(async () => {
    try {
      const query = new URLSearchParams();

      if (selectedBuilding.length > 0) {
        selectedBuilding.forEach((id) => {
          query.append("buildingId", String(id));
        });
      }

      if (selectedSection.length > 0) {
        selectedSection.forEach((id) => {
          query.append("buildingSectionId", String(id));
        });
      }

      if (selectedStatus.length > 0) {
        selectedStatus.forEach((status) => {
          query.append("status", status);
        });
      }

      if (selectedCategory.length > 0) {
        selectedCategory.forEach((id) => {
          query.append("workCategoryId", String(id));
        });
      }

      if (dateFrom) {
        query.append("start", dateFrom);
      }

      if (dateTo) {
        query.append("end", dateTo);
      }

      const blob = await exportExcelBySection(query);

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "works-report.xlsx";
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success("Муффақиятли", "Экспорт юкланди");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || err.message || "Экспортда хатолик";
      toast.error("Хатолик", msg);
    }
  }, [
    selectedBuilding,
    selectedSection,
    selectedStatus,
    selectedCategory,
    dateFrom,
    dateTo,
    toast,
  ]);

  const handleSubmit = useCallback(
    async (payload: TaskPayload) => {
      if (selectedWork !== null) {
        const updateWorkData: WorkUpdateRequest = {
          categoryName: payload.categoryName,
          workCode: payload.workCode,
          workTypeName: payload.workTypeName,
          workTypeUnit: payload.workTypeUnit,
          amount: payload.amount,
          unitPrice: payload.unitPrice,
          moneyTypeId: payload.moneyTypeId,
          buildingSectionId: payload.buildingSectionId,
          start: payload.start,
          end: payload.end,
          comment: payload.comment,
          items: payload.items,
        };
        const result = await updateWork(selectedWork.id, updateWorkData);
        if (result.success) {
          toast.success("Муффақиятли", "Иш янгиланди");
          setselectedWork(null);
          setIsDialogOpen(false);
        } else {
          toast.error("Хатолик", result.error);
        }
      } else {
        const createData: WorkCreateRequest = {
          categoryName: payload.categoryName,
          workCode: payload.workCode,
          workTypeName: payload.workTypeName,
          workTypeUnit: payload.workTypeUnit,
          amount: payload.amount,
          unitPrice: payload.unitPrice,
          moneyTypeId: payload.moneyTypeId,
          buildingSectionId: payload.buildingSectionId,
          start: null,
          end: null,
          comment: null,
          items: payload.items,
        };
        const result = await createWork(createData);
        if (result.success) {
          toast.success("Муффақиятли", "Иш яратилди");
          setIsDialogOpen(false);
        } else {
          toast.error("Хатолик", result.error);
        }
      }
    },
    [selectedWork, updateWork, createWork, toast],
  );

  const handleEditWork = useCallback(
    async (id: number) => {
      const result = await fetchWorkById(id);
      if (result.success) {
        setselectedWork(result.data);
        setIsDialogOpen(true);
      } else {
        toast.error("Хатолик", result.error);
        setselectedWork(null);
      }
    },
    [fetchWorkById, toast],
  );

  const handleRowClick = useCallback(
    (row: TableWorkItem) => {
      void handleEditWork(row.id);
    },
    [handleEditWork],
  );

  // Table config
  const tableConfig = useMemo(
    () =>
      createWorkPlanTableConfig({
        isReadOnly,
        isPtoUser,
        isProrab: isForemanUser,
        isAdmin,
        categoryOptions,
        unitOptions,
        buildingSection,
        onCellEdit: handleCellEdit,
      }),
    [
      isReadOnly,
      isPtoUser,
      isForemanUser,
      isAdmin,
      categoryOptions,
      unitOptions,
      buildingSection,
      handleCellEdit,
    ],
  );

  // Column visibility
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkPlanColumns(tableConfig.columns);

  return (
    <div className="w-full flex flex-col">
      <div
        ref={filtersRef}
        className="flex-shrink-0 flex items-center w-full gap-2 py-2 sticky top-0 z-20 bg-white border-b-2 border-gray-400"
      >
        <WorkPlanFilters
          filterTo={dateTo}
          filterFrom={dateFrom}
          onFilterFromChange={handleDateFrom}
          onFilterToChange={handleDateTo}
          searchText={search}
          onSearchChange={setSearch}
          selectedBuilding={selectedBuilding}
          onBuildingChange={handleBuildingChange}
          selectedSection={selectedSection}
          onSectionChange={setSelectedSection}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          buildings={buildings}
          buildingSection={buildingSection}
          categoriesAll={categoriesForOptions}
          categoriesHasMore={Boolean(categoriesHasMore)}
          categoriesLoadingMore={categoriesLoadingMore}
          onCategoriesLoadMore={handleCategoriesLoadMore}
          onCategorySearchChange={setCategoryFilterSearch}
          onImportClick={() => {
            if (!ensureCanModify()) return;
            const preselectedSectionId =
              initialSectionId ??
              (selectedSection.length > 0 ? Number(selectedSection[0]) : null);

            const fallbackBuildingId =
              buildings.length > 0 ? buildings[0].id : null;

            if (preselectedSectionId != null) {
              const preselectedBuildingId =
                initialBuildingId ??
                (selectedBuilding.length > 0
                  ? Number(selectedBuilding[0])
                  : fallbackBuildingId);

              if (!preselectedBuildingId) {
                modals.setOpenImportStep1(true);
                return;
              }

              setDialogSelectedBuilding(String(preselectedBuildingId));
              setDialogSelectedSection(String(preselectedSectionId));
              modals.setOpenImportStep2(true);
            } else {
              if (!dialogSelectedBuilding) {
                const preselectedBuildingId =
                  initialBuildingId ??
                  (selectedBuilding.length > 0
                    ? Number(selectedBuilding[0])
                    : fallbackBuildingId);

                if (preselectedBuildingId != null) {
                  setDialogSelectedBuilding(String(preselectedBuildingId));
                }
              }
              modals.setOpenImportStep1(true);
            }
          }}
          onExportClick={handleExport}
          onAddNewClick={() => {
            setIsDialogOpen(true);
          }}
          onColumnSettingsClick={() =>
            modals.setColumnVisibilityDialogOpen(true)
          }
          canModify={!isReadOnly}
          useInfiniteScroll={true}
          displayedCount={works.length}
          total={metadata?.total || 0}
          pageSize={pageSize}
          hideBuildingFilter={hideBuildingFilter}
          hideSectionFilter={initialSectionId != null}
        />
      </div>

      <div className="flex-shrink-0" style={{ height: tableHeight }}>
        <DataTree
          data={data}
          config={tableConfig}
          onCellEdit={handleCellEdit}
          modifiedRows={modifiedRowIds}
          startIndex={0}
          onExpand={loadChildren}
          storageKey="work-plan-table-widths-v3"
          visibleColumns={
            visibleColumns.length > 0 ? visibleColumns : undefined
          }
          columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          fullWidth={isPTO}
          onRowClick={handleRowClick}
          loading={loading}
          scrollHeight={tableHeight}
          optimizeOffscreenRows
          footer={
            <div className="flex flex-col items-center justify-center py-4 min-h-[60px] gap-2">
              {infiniteFooterVisible && loadingMore && (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                  <span className="text-sm text-gray-600">Юкланмоқда...</span>
                </div>
              )}
              {infiniteFooterVisible && <div ref={observerTarget} />}
              {!hasMore && works.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const scrollContainer = document.querySelector(
                      '[data-role="tree-table-scroll-container"]',
                    );
                    if (scrollContainer) {
                      scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
                    } else {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="flex items-center gap-2 mt-4 bg-[#635bff] text-white hover:text-white hover:bg-[#5248d1]"
                >
                  <ArrowUp size={26} />
                  Биринчига чиқиш
                </Button>
              )}
            </div>
          }
        />
      </div>

      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={modals.columnVisibilityDialogOpen}
          onOpenChange={modals.setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="work-plan-table-columns-v3"
        />
      )}

      <Suspense fallback={null}>
        <ImportStep1Dialog
          open={modals.openImportStep1}
          onOpenChange={(open) => {
            if (open && !ensureCanModify()) return;
            modals.setOpenImportStep1(open);
            if (!open) {
              setDialogSelectedBuilding(null);
              setDialogSelectedSection(null);
              resetExcel();
            }
          }}
          selectedBuilding={dialogSelectedBuilding}
          onBuildingChange={(value) => {
            setDialogSelectedBuilding(value);
            // Obyekt o'zgarganda bo'lim tanlovini tozalash
            setDialogSelectedSection(null);
          }}
          selectedSection={dialogSelectedSection}
          onSectionChange={setDialogSelectedSection}
          onContinue={handleContinueStep1}
          buildings={buildings}
          buildingSection={dialogBuildingSection}
          onRefetchSections={async () => {
            await refetchDialogSections();
            await refetchMainSections();
          }}
          hideBuildingSelect={hideBuildingFilter}
        />
      </Suspense>

      <Suspense fallback={null}>
        <ImportStep2Dialog
          key={dialogKey}
          open={modals.openImportStep2}
          onOpenChange={(open) => {
            if (open && !ensureCanModify()) return;
            modals.setOpenImportStep2(open);
            // Dialog yopilganda state'larni tozalash
            if (!open) {
              setDialogSelectedBuilding(null);
              setDialogSelectedSection(null);
              setFile(null);
              setDialogKey(Date.now().toString());
              resetExcel();
            }
          }}
          selectedSection={dialogSelectedSection}
          file={file}
          onFileChange={handleFileChange}
          cells={excelCells}
          loading={excelReadLoading}
          uploadLoading={excelUploadLoading}
          error={excelReadError}
          onUpload={handleConfirmExcel}
          buildingSection={dialogBuildingSection}
          buildings={buildings}
        />
      </Suspense>

      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, row: null })}
        onConfirm={async () => {
          if (deleteDialog.row) {
            await confirmDelete(deleteDialog.row);
            setDeleteDialog({ open: false, row: null });
          }
        }}
        title="Ishonchingiz komilmi?"
        description={
          deleteDialog.row
            ? `"${
                deleteDialog.row.workTypeName || "Bu element"
              }" ni o'chirmoqchimisiz? Bu amalni qaytarib bo'lmaydi.`
            : "Bu amalni qaytarib bo'lmaydi."
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      <Suspense fallback={null}>
        <CreateWorkPlanDialog
          isOpen={isDialogOpen}
          onClose={() => {
            setIsDialogOpen(false);
            setselectedWork(null);
          }}
          onSubmit={handleSubmit}
          onDelete={
            selectedWork
              ? () => {
                  const row =
                    data.find((r) => r.id === selectedWork.id) ?? null;
                  setDeleteDialog({ open: true, row });
                }
              : undefined
          }
          buildingSections={buildingSection}
          categories={categoryOptions}
          units={unitOptions}
          initialBuildingSectionId={
            initialSectionId ??
            (selectedSection.length > 0 ? Number(selectedSection[0]) : null)
          }
          hideBuildingSectionSelect={initialSectionId != null}
          initialData={selectedWork}
          resources={resources}
          moneyTypes={moneyTypes}
        />
      </Suspense>
    </div>
  );
};

export default WorkPlan;
