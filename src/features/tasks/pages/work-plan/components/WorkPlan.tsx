import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { WorkPlanNavigation } from './WorkPlanNavigation';
import { WorkPlanFilters } from './WorkPlanFilters';
import { WorkPlanPagination } from './WorkPlanPagination';
import { ImportStep1Dialog } from './ImportStep1Dialog';
import { ImportStep2Dialog } from './ImportStep2Dialog';
import { ExportDialog } from './ExportDialog';
import { WorkTypeModal } from './WorkTypeModal';
import type { TableWorkItem } from '../utils/workPlanUtils';

const WorkPlan = () => {
  // Basic state
  const [file, setFile] = useState<File | null>(null);
  const [tempIdCounter, setTempIdCounter] = useState<number>(-1);
  const [modifiedRows, setModifiedRows] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [searchText, setSearchText] = useState<string>('');

  // Hooks
  const toast = useAppToast();
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection();
  const { categoriesAll } = useCategories();
  const { units } = useWorkTypeUnits();

  // Custom hooks
  const { isPtoUser, isReadOnly, ensureCanModify } = useWorkPlanRoles();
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
  } = useWorksRequired({
    page,
    size: pageSize,
    buildingId: selectedBuilding ? Number(selectedBuilding) : null,
    buildingSectionId: selectedSection ? Number(selectedSection) : null,
    workCategoryId: selectedCategory ? Number(selectedCategory) : null,
    status: selectedStatus || null,
    searchText,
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
  });

  // Excel handlers
  const {
    excelReadLoading,
    excelReadError,
    excelCells,
    handleContinueStep1,
    handleFileChange,
    handleConfirmExcel,
  } = useWorkPlanExcel({
    selectedSection,
    ensureCanModify,
    onImportStep1Close: () => modals.setOpenImportStep1(false),
    onImportStep2Open: () => modals.setOpenImportStep2(true),
    onImportStep2Close: () => modals.setOpenImportStep2(false),
    onFileSet: setFile,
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

  // Table config
  const tableConfig = useMemo(
    () =>
      createWorkPlanTableConfig({
        isReadOnly,
        isPtoUser,
        categoryOptions,
        unitOptions,
        buildingSection,
        onCellEdit: handleCellEdit,
        onStartWork: (row: TableWorkItem) => {
          if (!ensureCanModify()) return;
          if (isPtoUser) {
            toast.warning(
              'Рухсат берилмаган',
              'Сизга бу амални бажаришга рухсат йўқ'
            );
            return;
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
        onDelete: handleDelete,
        modifiedRows,
      }),
    [
      isReadOnly,
      isPtoUser,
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
    <div className="w-full space-y-4">
      <WorkPlanNavigation />

      <div className="flex items-center w-full px-4 gap-2">
        <WorkPlanFilters
          searchText={searchText}
          onSearchChange={setSearchText}
          selectedBuilding={selectedBuilding}
          onBuildingChange={setSelectedBuilding}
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
        />

        <WorkPlanPagination
          page={page}
          pageSize={pageSize}
          total={metadata?.total || 0}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>

      {loading ? (
        <div className="w-full h-96 flex items-center justify-center">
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
        }}
        selectedSection={selectedSection}
        onSectionChange={setSelectedSection}
        onContinue={handleContinueStep1}
        buildingSection={buildingSection}
      />

      <ImportStep2Dialog
        open={modals.openImportStep2}
        onOpenChange={(open) => {
          if (open && !ensureCanModify()) return;
          modals.setOpenImportStep2(open);
        }}
        selectedSection={selectedSection}
        file={file}
        onFileChange={handleFileChange}
        cells={excelCells}
        loading={excelReadLoading}
        error={excelReadError}
        onUpload={handleConfirmExcel}
        buildingSection={buildingSection}
        buildings={buildings}
      />

      <ExportDialog
        open={modals.openExport}
        onOpenChange={modals.setOpenExport}
        buildingSection={buildingSection}
        selectedSection={selectedSection}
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
      />
    </div>
  );
};

export default WorkPlan;
