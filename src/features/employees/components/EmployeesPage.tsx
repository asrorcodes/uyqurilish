import { useState, useMemo, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useEmployees, useMoneyTypesQuery } from '../hooks/useEmployees';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useRoles } from '@/hooks/common/useRoles';
import { useEmployeeColumns } from '../hooks/useEmployeeColumns';
import { useEmployeeHandlers } from '../hooks/useEmployeeHandlers';
import type { EmployeeCreateRequest, EmployeeItem } from '../types/index';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { createEmployeesTableConfig } from '../config/employeesTableConfig';
import { EmployeeFilters } from './EmployeeFilters';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { EmployeeCreateModal } from './EmployeeCreateModal';
import { useAppToast } from '@/components/common/Toast';

const EmployeesPage = () => {
  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<EmployeeItem>>
  >({});
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Filter States
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(null);
  const [filterRoleId, setFilterRoleId] = useState<string | null>(null);

  const toast = useAppToast();

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalData, setModalData] = useState<EmployeeCreateRequest>({
    fullName: '',
    phoneNumber: '',
    password: '',
    buildingIds: [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: null,
    roles: [],
    comment: '',
    status: 'ACTIVE',
  });

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

  // Hooks
  const {
    employees,
    loading,
    error,
    metadata,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch,
  } = useEmployees({
    page,
    size,
    search: searchText.trim() || undefined,
    status: filterStatus as 'ACTIVE' | 'DISABLED' | 'DELETED' | null,
    buildingId: filterBuildingId,
    roleId: filterRoleId,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  const { buildings } = useBuildings();
  const { data: moneyTypes = [] } = useMoneyTypesQuery();
  const { roles } = useRoles();

  // Chief rolini topish va filtrlash
  const chiefRole = useMemo(
    () => roles.find((r) => r.name?.toLowerCase() === 'app_chief'),
    [roles]
  );

  const filteredRoles = useMemo(
    () =>
      roles.filter((r) => {
        const roleName = r.name?.toLowerCase();
        return (
          roleName !== 'app_chief' &&
          roleName !== 'offline_access' &&
          roleName !== 'default-roles-prodrealm'
        );
      }),
    [roles]
  );

  const filteredEmployees = useMemo(
    () =>
      employees.filter((employee) => {
        if (!chiefRole) return true;
        return !employee.roles?.some(
          (role) => String(role.id) === String(chiefRole.id)
        );
      }),
    [employees, chiefRole]
  );

  // Options
  const moneyTypeOptions = useMemo(
    () => moneyTypes.map((m) => ({ label: m.code, value: String(m.id) })),
    [moneyTypes]
  );

  const buildingOptions = useMemo(
    () => buildings.map((b) => ({ label: b.name, value: String(b.id) })),
    [buildings]
  );

  const getRoleLabel = (roleName: string): string => {
    switch (roleName) {
      case 'app_admin':
        return 'Админ';

      case 'app_chief':
        return 'Бригадир';

      case 'app_foreman':
        return 'Прораб';

      case 'app_accountant':
        return 'Бухгалтер';

      case 'app_warehouseman':
        return 'Омборчи';

      case 'app_pto':
        return 'ПТО';

      case 'app_supplier':
        return 'Таъминотчи';

      default:
        return roleName;
    }
  };

  const excluded = ['app_chief']; // misol

  const roleOptions = useMemo(
    () =>
      filteredRoles
        .filter((r) => !excluded.includes(r.name))
        .map((r) => ({
          label: getRoleLabel(r.name),
          value: String(r.id),
        })),
    [filteredRoles]
  );

  // Handlers hook
  const {
    handleCellEdit,
    handleRoleChange,
    handleCopyPhone,
    togglePasswordVisibility,
    handleSaveRow,
    handleCancelEdit,
    handleDeleteClick,
    confirmDelete,
    handleRowEdit,
    copiedPhone,
    visiblePasswords,
    deleteDialog,
    setDeleteDialog,
  } = useEmployeeHandlers({
    employees,
    editingData,
    modifiedRows,
    roles: filteredRoles,
    setEditingData,
    setModifiedRows,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch,
  });

  // Modal handlers
  const handleOpenModal = useCallback(() => {
    setModalData({
      fullName: '',
      phoneNumber: '',
      password: '',
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: null,
      roles: [],
      comment: '',
      status: 'ACTIVE',
    });
    setIsModalOpen(true);
  }, [roles]);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setModalData({
      fullName: '',
      phoneNumber: '',
      password: '',
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: null,
      roles: [],
      comment: '',
      status: 'ACTIVE',
    });
  }, []);

  const handleCreateSubmit = useCallback(async () => {
    if (!modalData.fullName?.trim()) {
      toast.error('Xatolik', 'F.I.SH majburiy');
      return;
    }

    if (!modalData.phoneNumber?.trim()) {
      toast.error('Xatolik', 'Telefon raqam majburiy');
      return;
    }

    if (!/^\+998\d{9}$/.test(modalData.phoneNumber)) {
      toast.error('Xatolik', 'Telefon raqam formati: +998XXXXXXXXX');
      return;
    }

    if (!modalData.password?.trim()) {
      toast.error('Xatolik', 'Parol majburiy');
      return;
    }

    if (!modalData.roles || modalData.roles.length === 0) {
      toast.error('Xatolik', 'Kamida bitta rol majburiy');
      return;
    }
    const result = await createEmployee(modalData);
    if (result.success) {
      handleCloseModal();
      toast.success('Muvaffaqiyatli', 'Yangi xodim yaratildi');
      refetch();
    } else {
      toast.error('Xatolik', `Xodim yaratishda xatolik! ${result.message}`);
    }
  }, [modalData, createEmployee, handleCloseModal, toast, refetch]);

  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0);
    },
    []
  );

  // Table config
  const tableConfig = useMemo(
    () =>
      createEmployeesTableConfig({
        modifiedRows,
        editingData,
        visiblePasswords,
        copiedPhone,
        moneyTypeOptions,
        moneyTypes,
        buildings,
        roles: filteredRoles,
        onCellEdit: handleCellEdit,
        onCopyPhone: handleCopyPhone,
        onTogglePasswordVisibility: togglePasswordVisibility,
        onRoleChange: handleRoleChange,
        onSaveRow: handleSaveRow,
        onCancelEdit: handleCancelEdit,
        onDeleteClick: handleDeleteClick,
        onRowClick: handleRowEdit,
        onSortChange: handleSortChange,
      }),
    [
      modifiedRows,
      editingData,
      visiblePasswords,
      copiedPhone,
      moneyTypeOptions,
      moneyTypes,
      buildings,
      filteredRoles,
      handleCellEdit,
      handleCopyPhone,
      togglePasswordVisibility,
      handleRoleChange,
      handleSaveRow,
      handleCancelEdit,
      handleDeleteClick,
      handleRowEdit,
      handleSortChange,
    ]
  );

  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useEmployeeColumns(tableConfig.columns);

  // Display data
  const displayData = useMemo(
    () =>
      filteredEmployees.map((emp) => {
        const edited = editingData[emp.id];
        return edited ? { ...emp, ...edited } : emp;
      }),
    [filteredEmployees, editingData]
  );

  const newRows = useMemo(
    () =>
      Object.entries(editingData)
        .filter(([id]) => Number(id) < 0)
        .map(([id, data]) => ({ id: Number(id), ...data } as EmployeeItem)),
    [editingData]
  );

  const allDisplayData = useMemo(
    () => [...newRows, ...displayData],
    [newRows, displayData]
  );

  const hasActiveFilters = !!(
    filterStatus ||
    filterBuildingId ||
    filterRoleId ||
    searchText.trim()
  );

  const handleClearFilters = useCallback(() => {
    setSearchText('');
    setFilterStatus(null);
    setFilterBuildingId(null);
    setFilterRoleId(null);
  }, []);

  // Render
  if (loading && employees.length === 0) {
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
      <div
        ref={filtersRef}
        className="flex-shrink-0 flex items-center w-full sticky top-0 z-10 pb-4 bg-white"
      >
        <EmployeeFilters
          searchText={searchText}
          onSearchChange={setSearchText}
          filterStatus={filterStatus}
          onStatusChange={setFilterStatus}
          filterBuildingId={filterBuildingId}
          onBuildingChange={setFilterBuildingId}
          filterRoleId={filterRoleId}
          onRoleChange={setFilterRoleId}
          buildings={buildings}
          roles={roles}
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
        className="overflow-y-auto overflow-x-auto flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <DataTable
          data={allDisplayData}
          config={tableConfig}
          onCellEdit={handleCellEdit}
          modifiedRows={modifiedRows}
          storageKey="employees-table-widths"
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
          storageKey="employees-table-columns"
        />
      )}

      <EmployeeCreateModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        modalData={modalData}
        onModalDataChange={setModalData}
        buildingOptions={buildingOptions}
        roleOptions={roleOptions}
        onCreate={handleCreateSubmit}
        onClose={handleCloseModal}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description="Ходим ўчирилади. Бу амални қайтариб бўлмайди."
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default EmployeesPage;
