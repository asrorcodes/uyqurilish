import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { DataTree } from '@/components/common/TreeTable';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import { useCategories } from '@/hooks/common/useCategories';
import { useWorksRequired, useWorkTypeUnits } from '../hooks/useWorkPlan';
import { useAppToast } from '@/components/common/Toast';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useWorkPlanColumns } from '../hooks/useWorkPlanColumns';
import { useWorkPlanHandlers } from '../hooks/useWorkPlanHandlers';
import { useWorkPlanExcel } from '../hooks/useWorkPlanExcel';
import { useWorkPlanRoles } from '../hooks/useWorkPlanRoles';
import { useWorkPlanOptions } from '../hooks/useWorkPlanOptions';
import { useWorkPlanData } from '../hooks/useWorkPlanData';
import { useWorkPlanModals } from '../hooks/useWorkPlanModals';
import { createWorkPlanTableConfig } from '../config/workPlanTableConfig';
import { WorkPlanFilters } from './WorkPlanFilters';
import { ImportStep1Dialog } from './ImportStep1Dialog';
import { ImportStep2Dialog } from './ImportStep2Dialog';
import { WorkTypeModal } from './WorkTypeModal';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import type { TableWorkItem } from '../utils/workPlanUtils';
import { permissions } from '@/shared/common/permissionApi';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { useExcelImport } from '../hooks/useExcel';
import { exportExcelBySection } from '../api/excelApi';

const WorkPlan = () => {
  // Basic state
  const [file, setFile] = useState<File | null>(null);
  const [dialogKey, setDialogKey] = useState<string>(Date.now().toString());
  const [tempIdCounter, setTempIdCounter] = useState<number>(-1);
  const [modifiedRows, setModifiedRows] = useState<Set<number>>(new Set());
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    row: TableWorkItem | null;
  }>({ open: false, row: null });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [selectedBuilding, setSelectedBuilding] = useState<string[]>([]);
  const [selectedSection, setSelectedSection] = useState<string[]>([]);
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

  const { setCells, reset } = useExcelImport();

  // Obyekt o'zgarganda, bo'lim tanlovini tozalash
  const handleBuildingChange = useCallback((value: string[]) => {
    setSelectedBuilding(value);
    setSelectedSection([]); // Obyekt o'zgarganda bo'lim tanlovini tozalash
  }, []);
  const [selectedCategory, setSelectedCategory] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>([]);
  const [search, setSearch] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [canCreate, setCanCreate] = useState<boolean>(false);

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
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection(
    selectedBuilding ? Number(selectedBuilding) : null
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
    metadata,
    createWork,
    updateWork,
    deleteWork,
    getResources,
    createResourceItem,
    updateResourceItem,
    deleteResourceItem,
    refetch,
  } = useWorksRequired({
    page,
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
    handleAddNew,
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
          query.append('buildingId', String(id));
        });
      }

      if (selectedSection.length > 0) {
        selectedSection.forEach((id) => {
          query.append('buildingSectionId', String(id));
        });
      }

      if (selectedStatus.length > 0) {
        selectedStatus.forEach((status) => {
          query.append('status', status);
        });
      }

      if (selectedCategory.length > 0) {
        selectedCategory.forEach((id) => {
          query.append('workCategoryId', String(id));
        });
      }

      if (dateFrom) {
        query.append('start', dateFrom);
      }

      if (dateTo) {
        query.append('end', dateTo);
      }

      const blob = await exportExcelBySection(query);

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'works-report.xlsx';
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success('Муффақиятли', 'Экспорт юкланди');
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || err.message || 'Экспортда хатолик';
      toast.error('Хатолик', msg);
    }
  };

  // Excel error handling
  useEffect(() => {
    if (excelReadError) {
      toast.error(
        'Хатолик',
        'Файлни юклашда хатолик. Яна бир бор уриниб кўринг.'
      );
    }
  }, [excelReadError, toast]);

  // Fetch permissions for workrequest (controls "Ишни бошлаш" action visibility)
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'workrequest');
        const isCreate = Boolean(item?.permission?.isCreate);
        setCanCreate(isCreate);
      } catch (e) {
        console.error('Error loading permissions:', e);
        setCanCreate(false);
      }
    };
    loadPermissions();
  }, []);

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
                'Рухсат берилмаган',
                'Сизга бу амални бажаришга рухсат йўқ'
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
    ]
  );

  // Column visibility
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkPlanColumns(tableConfig.columns);

  // Pagination
  const handlePageChange = useCallback(
    (newPage: number) => {
      const total = metadata?.total || 0;
      const totalPages = Math.ceil(total / pageSize);
      if (newPage >= 0 && newPage < totalPages) {
        setPage(newPage);
      }
    },
    [metadata?.total, pageSize]
  );

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(0);
  }, []);

  return (
    <div className="w-full flex flex-col">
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
          onAddNewClick={handleAddNew}
          onColumnSettingsClick={() =>
            modals.setColumnVisibilityDialogOpen(true)
          }
          canModify={!isReadOnly}
          page={page}
          pageSize={pageSize}
          total={metadata?.total || 0}
          handlePageChange={handlePageChange}
          handlePageSizeChange={handlePageSizeChange}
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
          <DataTree
            data={data}
            config={tableConfig}
            onCellEdit={handleCellEdit}
            modifiedRows={Array.from(modifiedRows)}
            startIndex={page * pageSize}
            onExpand={loadChildren}
            storageKey="work-plan-table-widths"
            visibleColumns={
              visibleColumns.length > 0 ? visibleColumns : undefined
            }
            columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
            onVisibleColumnsChange={onVisibleColumnsChange}
            onColumnOrderChange={onColumnOrderChange}
          />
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
                deleteDialog.row.workTypeName || 'Bu element'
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
    </div>
  );
};

export default WorkPlan;

{
  /*
    
    import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { DataTree } from '@/components/common/TreeTable';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import { useCategories } from '@/hooks/common/useCategories';
import { useWorksRequired, useWorkTypeUnits } from '../hooks/useWorkPlan';
import { useAppToast } from '@/components/common/Toast';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useWorkPlanColumns } from '../hooks/useWorkPlanColumns';
import { useWorkPlanHandlers } from '../hooks/useWorkPlanHandlers';
import { useWorkPlanExcel } from '../hooks/useWorkPlanExcel';
import { useWorkPlanRoles } from '../hooks/useWorkPlanRoles';
import { useWorkPlanOptions } from '../hooks/useWorkPlanOptions';
import { useWorkPlanData } from '../hooks/useWorkPlanData';
import { useWorkPlanModals } from '../hooks/useWorkPlanModals';
import { createWorkPlanTableConfig } from '../config/workPlanTableConfig';
import { WorkPlanFilters } from './WorkPlanFilters';
import { ImportStep1Dialog } from './ImportStep1Dialog';
import { ImportStep2Dialog } from './ImportStep2Dialog';
import { ExportDialog } from './ExportDialog';
import { WorkTypeModal } from './WorkTypeModal';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import type { TableWorkItem } from '../utils/workPlanUtils';
import { permissions } from '@/shared/common/permissionApi';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

const WorkPlan = () => {
  // Basic state
  const [file, setFile] = useState<File | null>(null);
  const [dialogKey, setDialogKey] = useState<string>(Date.now().toString());
  const [tempIdCounter, setTempIdCounter] = useState<number>(-1);
  const [modifiedRows, setModifiedRows] = useState<Set<number>>(new Set());
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    row: TableWorkItem | null;
  }>({ open: false, row: null });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

  // Obyekt o'zgarganda, bo'lim tanlovini tozalash
  const handleBuildingChange = useCallback((value: string | null) => {
    setSelectedBuilding(value);
    setSelectedSection(null);
  }, []);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Dialog uchun alohida state'lar
  const [dialogSelectedBuilding, setDialogSelectedBuilding] = useState<
    string | null
  >(null);
  const [dialogSelectedSection, setDialogSelectedSection] = useState<
    string | null
  >(null);

  // Hooks
  const toast = useAppToast();
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection(
    selectedBuilding ? Number(selectedBuilding) : null
  );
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
    metadata,
    createWork,
    updateWork,
    deleteWork,
    getResources,
    createResourceItem,
    updateResourceItem,
    deleteResourceItem,
    refetch,
  } = useWorksRequired({
    page,
    size: pageSize,
    buildingId: selectedBuilding ? Number(selectedBuilding) : null,
    buildingSectionId: selectedSection ? Number(selectedSection) : null,
    workCategoryId: selectedCategory ? Number(selectedCategory) : null,
    status: selectedStatus || null,
    search,
  });

  // Data management
  const { data, setData, loadChildren } = useWorkPlanData({
    works,
    getResources,
  });

  // Handlers
  const {
    handleCellEdit,
    handleSaveRow,
    handleDelete,
    confirmDelete,
    handleAddNew,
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
    selectedSection: dialogSelectedSection,
    ensureCanModify,
    onImportStep1Close: () => {
      modals.setOpenImportStep1(false);
    },
    onImportStep2Open: () => {
      resetExcel(); // Avval reset qilish
      setDialogSelectedBuilding(null);
      setDialogSelectedSection(null);
      setFile(null);
      setDialogKey(Date.now().toString());
      modals.setOpenImportStep2(true);
    },
    onImportStep2Close: () => {
      modals.setOpenImportStep2(false);
    },
    onFileSet: setFile,
    onRefetch: refetch,
  });

  // Excel error handling
  useEffect(() => {
    if (excelReadError) {
      toast.error(
        'Хатолик',
        'Файлни юклашда хатолик. Яна бир бор уриниб кўринг.'
      );
    }
  }, [excelReadError, toast]);

  // Fetch permissions
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'workrequest');
        const isCreate = Boolean(item?.permission?.isCreate);
        setCanCreate(isCreate);
      } catch (e) {
        console.error('Error loading permissions:', e);
        setCanCreate(false);
      }
    };
    loadPermissions();
  }, []);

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
          if (!isForemanUser) {
            if (!ensureCanModify()) return;
            if (isPtoUser) {
              toast.warning(
                'Рухсат берилмаган',
                'Сизга бу амални бажаришга рухсат йўқ'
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
    ]
  );

  // Column visibility
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkPlanColumns(tableConfig.columns);

  // Pagination
  const handlePageChange = useCallback(
    (newPage: number) => {
      const total = metadata?.total || 0;
      const totalPages = Math.ceil(total / pageSize);
      if (newPage >= 0 && newPage < totalPages) {
        setPage(newPage);
      }
    },
    [metadata?.total, pageSize]
  );

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(0);
  }, []);

  // Dialog yopilganda barcha state'larni tozalash
  const handleImportStep2Close = useCallback(
    (open: boolean) => {
      if (open && !ensureCanModify()) return;
      modals.setOpenImportStep2(open);
      if (!open) {
        setDialogSelectedBuilding(null);
        setDialogSelectedSection(null);
        resetExcel(); // Reset qilish
        setFile(null);
        setDialogKey(Date.now().toString());
      }
    },
    [ensureCanModify, modals, resetExcel]
  );

  return (
    <div className="w-full flex flex-col">
      <div
        ref={filtersRef}
        className="flex-shrink-0 flex items-center w-full gap-2 py-2 sticky top-0 z-10 bg-white border-b-2 border-gray-400"
      >
        <WorkPlanFilters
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
          onExportClick={() => modals.setOpenExport(true)}
          onAddNewClick={handleAddNew}
          onColumnSettingsClick={() =>
            modals.setColumnVisibilityDialogOpen(true)
          }
          canModify={!isReadOnly}
          page={page}
          pageSize={pageSize}
          total={metadata?.total || 0}
          handlePageChange={handlePageChange}
          handlePageSizeChange={handlePageSizeChange}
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
          <DataTree
            data={data}
            config={tableConfig}
            onCellEdit={handleCellEdit}
            modifiedRows={Array.from(modifiedRows)}
            startIndex={page * pageSize}
            onExpand={loadChildren}
            storageKey="work-plan-table-widths"
            visibleColumns={
              visibleColumns.length > 0 ? visibleColumns : undefined
            }
            columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
            onVisibleColumnsChange={onVisibleColumnsChange}
            onColumnOrderChange={onColumnOrderChange}
          />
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
            resetExcel(); // resetExcel'dan foydalanish
          }
        }}
        selectedBuilding={dialogSelectedBuilding}
        onBuildingChange={(value) => {
          setDialogSelectedBuilding(value);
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
        onOpenChange={handleImportStep2Close}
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

      <ExportDialog
        open={modals.openExport}
        onOpenChange={modals.setOpenExport}
        buildingSection={buildingSection}
        selectedSection={selectedSection}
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
                deleteDialog.row.workTypeName || 'Bu element'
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
    </div>
  );
};

export default WorkPlan;
    
    */
}
