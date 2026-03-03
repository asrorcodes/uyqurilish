import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { DataTree } from "@/components/common/TreeTable";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useCategories } from "@/hooks/common/useCategories";
import { useWorksRequired, useWorkTypeUnits } from "../hooks/useWorkPlan";
import { useAppToast } from "@/components/common/Toast";
import { ColumnVisibilityDialog } from "@/components/common/ColumnVisibilityDialog";
import { useWorkPlanColumns } from "../hooks/useWorkPlanColumns";
import { useWorkPlanHandlers } from "../hooks/useWorkPlanHandlers";
import { useWorkPlanExcel } from "../hooks/useWorkPlanExcel";
import { useWorkPlanRoles } from "../hooks/useWorkPlanRoles";
import { useWorkPlanOptions } from "../hooks/useWorkPlanOptions";
import { useWorkPlanData } from "../hooks/useWorkPlanData";
import { useWorkPlanModals } from "../hooks/useWorkPlanModals";
import { createWorkPlanTableConfig } from "../config/workPlanTableConfig";
import { WorkPlanFilters } from "./WorkPlanFilters";
import { ImportStep1Dialog } from "./ImportStep1Dialog";
import { ImportStep2Dialog } from "./ImportStep2Dialog";
import { WorkTypeModal } from "./WorkTypeModal";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import type { TableWorkItem } from "../utils/workPlanUtils";
import { useStoredPermissions } from "@/shared/common/usePermissions";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useExcelImport } from "../hooks/useExcel";
import { exportExcelBySection } from "../api/excelApi";
import CreateWorkPlanDialog from "./CreateWorkPlanDialog";
import type { TaskPayload, WorkPlanData } from "../types/workPlan";
import {
  type WorkCreateRequest,
  type WorkUpdateRequest,
} from "../api/workplanApi";

const WorkPlan = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const isPTO = user?.roles?.includes("PTO");

  const urlBuildingId = searchParams.get("buildingId");
  const urlSectionId = searchParams.get("buildingSectionId");
  const fromObjectSection = Boolean(urlBuildingId && urlSectionId);

  // Basic state
  const [file, setFile] = useState<File | null>(null);
  const [dialogKey, setDialogKey] = useState<string>(Date.now().toString());
  const [tempIdCounter, setTempIdCounter] = useState<number>(-1);
  const [modifiedRows, setModifiedRows] = useState<Set<number>>(new Set());
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    row: TableWorkItem | null;
  }>({ open: false, row: null });
  const pageSize = 20; // Fixed size for lazy loading (infinite scroll)
  const [selectedBuilding, setSelectedBuilding] = useState<string[]>([]);
  const observerTarget = useRef<HTMLDivElement>(null);
  const [selectedSection, setSelectedSection] = useState<string[]>([]);

  // Obyekt/объект detail sahifasidan yoki bo‘lim sahifasidan kelganda URL dagi filterni qo‘llash
  useEffect(() => {
    if (urlBuildingId && urlSectionId) {
      setSelectedBuilding([urlBuildingId]);
      setSelectedSection([urlSectionId]);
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

  const { setCells, reset } = useExcelImport();

  // Obyekt o'zgarganda, bo'lim tanlovini tozalash
  const handleBuildingChange = useCallback((value: string[]) => {
    setSelectedBuilding(value);
    setSelectedSection([]); // Obyekt o'zgarganda bo'lim tanlovini tozalash
  }, []);
  const [selectedCategory, setSelectedCategory] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>([]);
  const [search, setSearch] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const storedPermissions = useStoredPermissions();
  const canCreate = useMemo(
    () =>
      Boolean(
        storedPermissions.find((p: any) => p?.name === "workrequest")
          ?.permission?.isCreate,
      ),
    [storedPermissions],
  );

  // Dialog uchun alohida state'lar (sahifadagi filterlarga ta'sir qilmasligi uchun)
  const [dialogSelectedBuilding, setDialogSelectedBuilding] = useState<
    string | null
  >(null);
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
  const { buildingSection } = useBuildingSection(
    selectedBuilding ? Number(selectedBuilding) : null,
  );
  // Dialog uchun barcha bo'limlarni olish
  const { buildingSection: allBuildingSections } = useBuildingSection(null);
  const { categoriesAll } = useCategories();
  const { units } = useWorkTypeUnits();

  // Custom hooks
  const { isPtoUser, isForemanUser, isAdmin, isReadOnly, ensureCanModify } =
    useWorkPlanRoles();
  const { categoryOptions, unitOptions } = useWorkPlanOptions({
    categoriesAll,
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
    search,
    dateTo,
    dateFrom,
  });

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (!observerTarget.current || !hasMore || loading || !loadMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry.isIntersecting &&
          hasMore &&
          !loading &&
          !loadingMore &&
          loadMore
        ) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );
    const currentTarget = observerTarget.current;
    observer.observe(currentTarget);
    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [hasMore, loading, loadingMore, loadMore, works.length]);

  // Data management
  const { data, setData, loadChildren } = useWorkPlanData({
    works,
    getResources,
    start: dateFrom,
    end: dateTo,
  });

  // Handlers
  const {
    handleCellEdit,
    handleSaveRow,
    handleDelete,
    confirmDelete,
    handleAddNewResource,
  } = useWorkPlanHandlers({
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
    onImportStep2Close: () => modals.setOpenImportStep2(false),
    onFileSet: setFile,
    onRefetch: refetch,
  });
  // ('CREATED' | 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED')
  const handleExport = async () => {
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
  };

  // Excel error handling
  useEffect(() => {
    if (excelReadError) {
      toast.error(
        "Хатолик",
        "Файлни юклашда хатолик. Яна бир бор уриниб кўринг.",
      );
    }
  }, [excelReadError, toast]);

  const handleSubmit = async (payload: TaskPayload) => {
    if (selectedWork !== null) {
      const updateWorkData: WorkUpdateRequest = {
        categoryName: payload.categoryName,
        workCode: payload.workCode,
        workTypeName: payload.workTypeName,
        workTypeUnit: payload.workTypeUnit,
        amount: payload.amount,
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
  };

  const handleEditWork = async (id: number) => {
    const result = await fetchWorkById(id);
    if (result.success) {
      setselectedWork(result.data);
      setIsDialogOpen(true);
    } else {
      toast.error("Хатолик", result.error);
      setselectedWork(null);
    }
  };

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
        onStartWork: (row: TableWorkItem) => {
          // Prorab (FOREMAN) uchun ruxsat beriladi
          if (!isForemanUser) {
            if (!ensureCanModify()) return;
            if (isPtoUser) {
              toast.warning(
                "Рухсат берилмаган",
                "Сизга бу амални бажаришга рухсат йўқ",
              );
              return;
            }
          }
          modals.openWorkTypeModalWithData({
            id: row.id,
            workTypeId: row.workTypeId,
            workTypeName: row.workTypeName,
            amount: row.amount,
            unitPrice: row.unitPrice ?? undefined,
          });
        },
        onAddResource: (row: TableWorkItem) => handleAddNewResource(row.id),
        onSaveRow: handleSaveRow,
        onDelete: (row: TableWorkItem) => {
          handleDelete(row);
          setDeleteDialog({ open: true, row });
        },
        modifiedRows,
        canCreate,
        onEditWork: handleEditWork,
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
      ensureCanModify,
      toast,
      modals,
      handleAddNewResource,
      handleSaveRow,
      handleDelete,
      modifiedRows,
      canCreate,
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
      {(isPTO || fromObjectSection) && (
        <div className="flex-shrink-0 px-2 py-2 border-b border-gray-200 bg-white">
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
            onClick={() => {
              if (fromObjectSection && urlBuildingId && urlSectionId) {
                navigate(`/objects/${urlBuildingId}/sections/${urlSectionId}`);
              } else {
                navigate(-1);
              }
            }}
          >
            <ArrowLeft className="size-4" />
            Орқага
          </Button>
        </div>
      )}
      <div
        ref={filtersRef}
        className="flex-shrink-0 flex items-center w-full gap-2 py-2 sticky top-0 z-10 bg-white border-b-2 border-gray-400"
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
          categoriesAll={categoriesAll}
          onImportClick={() => {
            if (!ensureCanModify()) return;
            modals.setOpenImportStep1(true);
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
        />
      </div>

      <div
        className="overflow-y-auto overflow-x-hidden flex-shrink-0"
        style={{ height: tableHeight }}
      >
        {loading ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Yuklanmoqda...</p>
            </div>
          </div>
        ) : (
          <>
            <DataTree
              data={data}
              config={tableConfig}
              onCellEdit={handleCellEdit}
              modifiedRows={Array.from(modifiedRows)}
              startIndex={0}
              onExpand={loadChildren}
              storageKey="work-plan-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              fullWidth={isPTO}
              onRowClick={(row: TableWorkItem) => {
                handleEditWork(row.id);
              }}
            />
            {hasMore && !loading && works.length > 0 && (
              <div
                ref={observerTarget}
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
          </>
        )}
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
          storageKey="work-plan-table-columns"
        />
      )}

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
        buildingSection={allBuildingSections}
      />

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
            setCells([]);
            setFile(null);
            setDialogKey(Date.now().toString());
            reset();
          }
        }}
        selectedSection={dialogSelectedSection}
        file={file}
        onFileChange={handleFileChange}
        cells={excelCells}
        loading={excelReadLoading}
        error={excelReadError}
        onUpload={handleConfirmExcel}
        buildingSection={allBuildingSections}
        buildings={buildings}
      />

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
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />

      <WorkTypeModal
        open={modals.openWorkTypeModal}
        onOpenChange={(open) => {
          if (open && !ensureCanModify()) return;
          modals.setOpenWorkTypeModal(open);
        }}
        categoriesAll={categoriesAll}
        unitOptions={unitOptions}
        requiredWorkId={modals.selectedWorkId || undefined}
        workTypeId={modals.selectedWorkTypeId || undefined}
        additionalTitle={modals.selectedWorkTypeName || undefined}
        initialAmount={modals.selectedWorkAmount}
        initialUnitPrice={modals.selectedWorkUnitPrice}
        onSuccess={refetch}
      />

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
                const row = data.find((r) => r.id === selectedWork.id) ?? null;
                setDeleteDialog({ open: true, row });
              }
            : undefined
        }
        buildingSections={buildingSection}
        categories={categoryOptions}
        units={unitOptions}
        initialData={selectedWork}
        resources={resources}
      />
    </div>
  );
};

export default WorkPlan;
