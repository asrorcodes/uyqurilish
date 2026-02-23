/**
 * Brigadirlar sahifasi – brigadirlar ro'yxati, filterlar, jadval, yaratish/tahrirlash modali.
 *
 * Struktura:
 * - ChiefFilters: qidiruv, status, bino, sana oralig'i, sahifa/hajm, "Ustunlar", "Yangi brigadir"
 * - DataTable: jadval (tahrirlash, o'chirish, ustunlar visibility)
 * - ColumnVisibilityDialog: ustunlarni yashirish/tartiblash
 * - ChiefCreateModal: yangi brigadir yoki mavjudni tahrirlash
 * - ChiefDeleteConfirmDialog: o'chirish tasdiqlash
 * - ChiefHistoryDialog: brigadir tarixi
 */
import { useState, useMemo, useCallback, useRef } from 'react';
import { DataTable } from '@/components/common/DataTable';
import { useChiefs, useRoles } from '../hooks/useChiefs';
import { useUserBuildings } from '@/hooks/common/useBuildings';
import { useChiefsPageFilters } from '../hooks/useChiefsPageFilters';
import { useChiefsPageModal } from '../hooks/useChiefsPageModal';
import { useChiefColumns } from '../hooks/useChiefColumns';
import { useChiefHandlers } from '../hooks/useChiefHandlers';
import { createChiefsTableConfig } from '../config/chiefsTableConfig';
import type {
  ChiefItem,
  ChiefDisplayItem,
  ChiefUpdateRequest,
  HistoryItem,
} from '../types/index';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { ChiefFilters } from './ChiefFilters';
import { ChiefCreateModal } from './ChiefCreateModal';
import { ChiefsPageLoadingState } from './ChiefsPageLoadingState';
import { ChiefsPageErrorState } from './ChiefsPageErrorState';
import { ChiefDeleteConfirmDialog } from './ChiefDeleteConfirmDialog';
import { ChiefHistoryDialog } from './ChiefHistoryModal';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { getHistory } from '../api/chiefApi';
import { useAppToast } from '@/components/common/Toast';

const ChiefsPage = () => {
  const toast = useAppToast();

  // ========== Filterlar ==========
  const filters = useChiefsPageFilters();

  // ========== Pagination & Sort ==========
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sorts, setSorts] = useState<Array<{ field: string; direction: 'asc' | 'desc' }>>([]);

  // ========== Jadval tahrirlash (inline) ==========
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<Partial<ChiefItem>>({});
  const [originalData, setOriginalData] = useState<ChiefItem | null>(null);
  const [showPasswordEdit, setShowPasswordEdit] = useState(false);

  // ========== Ustunlar dialog ==========
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] = useState(false);

  // ========== Tarix dialog ==========
  const [openHistory, setOpenHistory] = useState(false);
  const [historyData, setHistoryData] = useState<HistoryItem>({
    fullName: '',
    job: '',
    prePayments: [],
    instruments: [],
  });

  // ========== Layout ==========
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(filtersRef as React.RefObject<HTMLElement>, {
    minHeight: 400,
    topOffset: 0,
  });

  // ========== Ma'lumotlar ==========
  const {
    chiefs,
    loading,
    error,
    metadata,
    createChief,
    updateChief,
    deleteChief,
    refetch,
  } = useChiefs({
    page,
    size,
    search: filters.searchText.trim() || undefined,
    status: filters.filterStatus as 'ACTIVE' | 'INACTIVE' | null,
    buildingId: filters.filterBuildingId,
    sorts: sorts.length > 0 ? sorts : undefined,
    start: filters.dateFrom,
    end: filters.dateTo,
  });

  const { buildings } = useUserBuildings();
  const { chiefRole } = useRoles();

  // ========== Create/Edit modal ==========
  const modal = useChiefsPageModal({
    buildings,
    setOriginalData,
    setEditingData,
  });

  // ========== Jadval handlerlar ==========
  const handlers = useChiefHandlers({
    editingRowId,
    editingData,
    originalData,
    chiefRole,
    setEditingRowId,
    setEditingData,
    setOriginalData,
    setShowPasswordEdit,
    createChief,
    updateChief,
    deleteChief,
  });

  const handleSortChange = useCallback((newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
    setSorts(newSorts);
    setPage(0);
  }, []);

  const handleCreateSubmit = useCallback(async () => {
    if (modal.isEditing) {
      const updateData: ChiefUpdateRequest = {
        fullName: modal.modalData.fullName,
        phoneNumber: modal.modalData.phoneNumber,
        password: originalData!.password,
        buildingIds: modal.modalData.buildingIds,
        salary: originalData!.salary,
        moneyTypeId: originalData!.moneyTypeId,
        jobTitle: editingData.jobTitle || '',
        roles: originalData!.roles || [],
        comment: editingData.comment || '',
        status: modal.modalData.status !== undefined ? modal.modalData.status : originalData!.status,
      };
      const result = await updateChief(editingData.id!, updateData);
      if (result.success) {
        toast.success('Muvaffaqiyatli', 'Birgador yangilandi');
        setEditingData({});
        setOriginalData(null);
        modal.closeModal();
      } else {
        toast.error('Xatolik', result.error || 'Yangilashda xatolik');
      }
    } else {
      const success = await handlers.handleCreate(modal.modalData);
      if (success) modal.closeModal();
    }
  }, [
    modal.isEditing,
    modal.modalData,
    modal.closeModal,
    originalData,
    editingData,
    updateChief,
    handlers.handleCreate,
    toast,
  ]);

  const handleHistoryClick = useCallback(
    async (row: ChiefDisplayItem) => {
      try {
        const res = await getHistory(row.id);
        setHistoryData({ ...res, fullName: row.fullName, job: row.job });
        setOpenHistory(true);
      } catch {
        toast.error('Хатолик', 'Тарихни олиб бўлмади');
      }
    },
    [toast]
  );

  // ========== Dropdown options va jadval konfiguratsiyasi ==========
  const buildingOptions = useMemo(
    () => buildings.map((b) => ({ label: b.name, value: String(b.id) })),
    [buildings]
  );

  const tableConfig = useMemo(
    () =>
      createChiefsTableConfig({
        editingRowId,
        editingData,
        visiblePasswords: handlers.visiblePasswords,
        copiedPhone: handlers.copiedPhone,
        showPasswordEdit,
        buildingOptions,
        onCellEdit: handlers.handleCellEdit,
        onCopyPhone: handlers.handleCopyPhone,
        onTogglePasswordVisibility: handlers.togglePasswordVisibility,
        onTogglePasswordEdit: () => setShowPasswordEdit((v) => !v),
        onSaveEdit: handlers.handleSaveEdit,
        onCancelEdit: handlers.handleCancelEdit,
        onDeleteClick: handlers.handleDeleteClick,
        onRowClick: modal.openEditModal,
        onSortChange: handleSortChange,
        onHistoryClick: handleHistoryClick,
      }),
    [
      editingRowId,
      editingData,
      handlers.visiblePasswords,
      handlers.copiedPhone,
      showPasswordEdit,
      buildingOptions,
      handlers.handleCellEdit,
      handlers.handleCopyPhone,
      handlers.togglePasswordVisibility,
      handlers.handleSaveEdit,
      handlers.handleCancelEdit,
      handlers.handleDeleteClick,
      modal.openEditModal,
      handleSortChange,
      handleHistoryClick,
    ]
  );

  const { visibleColumns, columnOrder, onVisibleColumnsChange, onColumnOrderChange } =
    useChiefColumns(tableConfig.columns);

  // ========== Early return: loading / error ==========
  if (loading && chiefs.length === 0) {
    return <ChiefsPageLoadingState />;
  }

  if (error) {
    return <ChiefsPageErrorState error={error} onRetry={refetch} />;
  }

  // ========== Asosiy render ==========
  return (
    <div className="w-full flex flex-col">
      <div ref={filtersRef} className="sticky top-0 z-10 pb-4 bg-white">
        <ChiefFilters
          filterTo={filters.dateTo}
          filterFrom={filters.dateFrom}
          onFilterFromChange={filters.setDateFrom}
          onFilterToChange={filters.setDateTo}
          searchText={filters.searchText}
          onSearchChange={filters.setSearchText}
          filterStatus={filters.filterStatus}
          onStatusChange={filters.setFilterStatus}
          filterBuildingId={filters.filterBuildingId}
          onBuildingChange={filters.setFilterBuildingId}
          buildings={buildings}
          page={page}
          size={size}
          total={metadata.total}
          onPageChange={setPage}
          onSizeChange={setSize}
          onAddNew={modal.openModal}
          onColumnSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          onClearFilters={filters.clearFilters}
          hasActiveFilters={filters.hasActiveFilters}
        />
      </div>

      <div
        className="h-[90vh] overflow-y-auto overflow-x-auto flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <DataTable
          data={chiefs}
          config={tableConfig}
          storageKey="chiefs-table-widths"
          visibleColumns={visibleColumns.length > 0 ? visibleColumns : undefined}
          columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          currentSorts={sorts}
        />
      </div>

      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="chiefs-table-columns"
        />
      )}

      <ChiefCreateModal
        isEditing={modal.isEditing}
        open={modal.open}
        onOpenChange={modal.setOpen}
        modalData={modal.modalData}
        onModalDataChange={modal.setModalData}
        buildingOptions={buildingOptions}
        onCreate={handleCreateSubmit}
        onClose={modal.closeModal}
      />

      <ChiefDeleteConfirmDialog
        open={handlers.deleteDialog.open}
        onOpenChange={(open) => handlers.setDeleteDialog({ ...handlers.deleteDialog, open })}
        onConfirm={handlers.confirmDelete}
      />

      <ChiefHistoryDialog
        open={openHistory}
        onOpenChange={setOpenHistory}
        data={historyData}
      />
    </div>
  );
};

export default ChiefsPage;
