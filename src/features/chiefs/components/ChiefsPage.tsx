import { useState, useMemo, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useChiefs, useRoles } from '../hooks/useChiefs';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useChiefColumns } from '../hooks/useChiefColumns';
import { useChiefHandlers } from '../hooks/useChiefHandlers';
import type {
  ChiefItem,
  ChiefCreateRequest,
  ChiefDisplayItem,
  ChiefUpdateRequest,
  HistoryItem,
} from '../types/index';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { createChiefsTableConfig } from '../config/chiefsTableConfig';
import { ChiefFilters } from './ChiefFilters';
import { ChiefCreateModal } from './ChiefCreateModal';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { getHistory, getOneChief } from '../api/chiefApi';
import { useAppToast } from '@/components/common/Toast';
import { ChiefHistoryDialog } from './ChiefHistoryModal';

const ChiefsPage = () => {
  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<Partial<ChiefItem>>({});
  const [originalData, setOriginalData] = useState<ChiefItem | null>(null);
  const [showPasswordEdit, setShowPasswordEdit] = useState(false);
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );
  const [historyData, setHistoryData] = useState<HistoryItem>({
    fullName: '',
    job: '',
    prePayments: [],
    instruments: [],
  });

  // Filter States
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterBuildingId, setFilterBuildingId] = useState<number[] | null>(
    null
  );

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [openHistory, setOpenHistory] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [modalData, setModalData] = useState<ChiefCreateRequest>({
    fullName: '',
    phoneNumber: '',
    password: 'default123@',
    buildingIds: [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: '',
    roles: [],
    comment: null,
  });

  // Hooks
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
    search: searchText.trim() || undefined,
    status: filterStatus as 'ACTIVE' | 'INACTIVE' | null,
    buildingId: filterBuildingId,
    sorts: sorts.length > 0 ? sorts : undefined,
    start: dateFrom,
    end: dateTo,
  });

  const { buildings } = useBuildings();
  const { chiefRole } = useRoles();
  const toast = useAppToast();

  const handleDateFrom = useCallback((value: string) => {
    setDateFrom(value);
  }, []);

  const handleDateTo = useCallback((value: string) => {
    setDateTo(value);
  }, []);

  // Building options
  const buildingOptions = useMemo(
    () => buildings.map((b) => ({ label: b.name, value: String(b.id) })),
    [buildings]
  );

  // Handlers hook
  const {
    handleDeleteClick,
    confirmDelete,
    togglePasswordVisibility,
    handleCopyPhone,
    handleCellEdit,
    handleSaveEdit,
    handleCancelEdit,
    handleCreate,
    copiedPhone,
    visiblePasswords,
    deleteDialog,
    setDeleteDialog,
  } = useChiefHandlers({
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

  // Table height hook
  //   const { filtersRef, tableHeight } = useTableHeight();

  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0);
    },
    []
  );

  // Modal handlers
  const handleOpenModal = useCallback(() => {
    const defBuildingId = buildings?.[0]?.id;

    setModalData({
      fullName: '',
      phoneNumber: '',
      password: 'default123@',
      buildingIds: defBuildingId ? [defBuildingId] : [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: '',
      roles: [],
      comment: null,
    });

    setIsModalOpen(true);
  }, [buildings]);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setIsEditing(false);
    setModalData({
      fullName: '',
      phoneNumber: '',
      password: 'default123@',
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: '',
      roles: [],
      comment: null,
    });
  }, []);

  const handleRowClick = useCallback(
    async (row: ChiefDisplayItem) => {
      try {
        const res = await getOneChief(row.id);

        setModalData({
          fullName: res.fullName,
          phoneNumber: res.phoneNumber,
          password: res.password || '',
          buildingIds: res.buildings?.map((b) => b.id) || [],
          salary: res.salary,
          moneyTypeId: res.moneyTypeId,
          jobTitle: res.jobTitle,
          roles: res.roles,
          comment: res.comment,
          status: res.status,
        });
        setOriginalData(res);
        setEditingData(res);
        setIsEditing(true);
        setIsModalOpen(true);
      } catch (error) {
        console.error('Xatolik:', error);
        toast.error("Ma'lumot yuklanmadi");
      }
    },
    [toast]
  );

  const handleCreateSubmit = useCallback(async () => {
    if (isEditing) {
      const updateData: ChiefUpdateRequest = {
        fullName: modalData.fullName,
        phoneNumber: modalData.phoneNumber,
        password: originalData!.password,
        buildingIds: modalData.buildingIds,
        salary: originalData!.salary,
        moneyTypeId: originalData!.moneyTypeId,
        jobTitle: editingData.jobTitle || '',
        roles: originalData!.roles || [],
        comment: editingData.comment || '',
        status:
          modalData.status !== undefined
            ? modalData.status
            : originalData!.status,
      };

      const result = await updateChief(editingData.id!!, updateData);
      if (result.success) {
        toast.success('Muvaffaqiyatli', 'Birgador yangilandi');
        setEditingData({});
        setOriginalData(null);
        handleCloseModal();
      } else {
        toast.error('Xatolik', result.error || 'Yangilashda xatolik');
      }
    } else {
      const success = await handleCreate(modalData);
      if (success) {
        handleCloseModal();
      }
    }
  }, [
    isEditing,
    modalData,
    originalData,
    editingData,
    updateChief,
    handleCreate,
    handleCloseModal,
    toast,
  ]);

  const handleHistoryClick = useCallback(
    async (row: ChiefDisplayItem) => {
      try {
        const res = await getHistory(row.id);
        setHistoryData({ ...res, fullName: row.fullName, job: row.job });
        setOpenHistory(true);
      } catch (error) {
        toast.error('Хатолик', 'Тарихни олиб бўлмади');
      }
    },
    [toast]
  );

  // Table config
  const tableConfigBase = useMemo(
    () =>
      createChiefsTableConfig({
        editingRowId,
        editingData,
        visiblePasswords,
        copiedPhone,
        showPasswordEdit,
        buildingOptions,
        onCellEdit: handleCellEdit,
        onCopyPhone: handleCopyPhone,
        onTogglePasswordVisibility: togglePasswordVisibility,
        onTogglePasswordEdit: () => setShowPasswordEdit(!showPasswordEdit),
        onSaveEdit: handleSaveEdit,
        onCancelEdit: handleCancelEdit,
        onDeleteClick: handleDeleteClick,
        onRowClick: handleRowClick,
        onSortChange: handleSortChange,
        onHistoryClick: handleHistoryClick,
      }),
    [
      editingRowId,
      editingData,
      visiblePasswords,
      copiedPhone,
      showPasswordEdit,
      buildingOptions,
      handleCellEdit,
      handleCopyPhone,
      togglePasswordVisibility,
      handleSaveEdit,
      handleCancelEdit,
      handleDeleteClick,
      handleRowClick,
      handleSortChange,
      handleHistoryClick,
    ]
  );

  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useChiefColumns(tableConfigBase.columns);

  const tableConfig = useMemo(
    () => ({
      ...tableConfigBase,
      columns: tableConfigBase.columns,
    }),
    [tableConfigBase]
  );

  const hasActiveFilters = useMemo(
    () =>
      !!searchText ||
      (!!filterBuildingId && filterBuildingId.length > 0) ||
      !!filterStatus ||
      !!dateFrom ||
      !!dateTo,
    [searchText, filterStatus, filterBuildingId, dateFrom, dateTo]
  );

  const handleClearFilters = useCallback(() => {
    setSearchText('');
    setFilterBuildingId(null);
    setFilterStatus(null);
    setDateFrom('');
    setDateTo('');
  }, []);

  // Render
  if (loading && chiefs.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Юкланмоқда...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Qayta yuklash
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col">
      <div ref={filtersRef} className="sticky top-0 z-10 pb-4 bg-white">
        <ChiefFilters
          filterTo={dateTo}
          filterFrom={dateFrom}
          onFilterFromChange={handleDateFrom}
          onFilterToChange={handleDateTo}
          searchText={searchText}
          onSearchChange={setSearchText}
          filterStatus={filterStatus}
          onStatusChange={setFilterStatus}
          filterBuildingId={filterBuildingId}
          onBuildingChange={setFilterBuildingId}
          buildings={buildings}
          page={page}
          size={size}
          total={metadata.total}
          onPageChange={setPage}
          onSizeChange={setSize}
          onAddNew={handleOpenModal}
          onColumnSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          onClearFilters={handleClearFilters}
          hasActiveFilters={hasActiveFilters}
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
          visibleColumns={
            visibleColumns.length > 0 ? visibleColumns : undefined
          }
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
        isEditing={isEditing}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        modalData={modalData}
        onModalDataChange={setModalData}
        buildingOptions={buildingOptions}
        onCreate={handleCreateSubmit}
        onClose={handleCloseModal}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description="Биргадор ўчирилади. Бу амални қайтариб бўлмайди."
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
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
