import { Plus, Settings2, Search, X } from 'lucide-react';
import { useState, useMemo, useCallback, useRef, useLayoutEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import { useEmployees, useMoneyTypes } from '../hooks/useEmployees';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useRoles } from '@/hooks/common/useRoles';
import { useEmployeeColumns } from '../hooks/useEmployeeColumns';
import type { EmployeeItem, RoleItem } from '../types/index';
import { TablePagination } from '@/components/common/TablePagination';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createEmployeesTableConfig } from '../config/employeesTableConfig';
import { getRoleNameCyrillic } from '../utils/employeeUtils';
import { copyToClipboard } from '../utils/clipboardUtils';
import {
  validateEmployee,
  prepareCreateRequest,
  prepareUpdateRequest,
} from '../utils/employeeValidation';

const EmployeesPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<EmployeeItem>>
  >({});
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
  }>({ open: false });
  const [copiedPhone, setCopiedPhone] = useState<number | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<Set<number>>(
    new Set()
  );
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Filter States (localStorage'da saqlanmaydi)
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(null);
  const [filterRoleId, setFilterRoleId] = useState<string | null>(null);

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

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
  const { moneyTypes } = useMoneyTypes();
  const { roles } = useRoles();

  // Chief rolini topish va filtrlash
  const chiefRole = useMemo(
    () => roles.find((r) => r.name?.toLowerCase() === 'app_chief'),
    [roles]
  );

  // Chief rolini olib tashlash (tableConfig uchun)
  const filteredRoles = useMemo(
    () => roles.filter((r) => r.name?.toLowerCase() !== 'app_chief'),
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

  // Handlers
  const handleCellEdit = useCallback(
    (id: number | string, field: keyof EmployeeItem, value: any) => {
      const numId = typeof id === 'string' ? parseInt(id) : id;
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
    [modifiedRows]
  );

  const handleRoleChange = useCallback(
    (id: number, roleId: string | number) => {
      const currentData =
        editingData[id] || employees.find((e) => e.id === id) || {};
      const currentRoles = currentData.roles || [];
      const roleExists = currentRoles.find(
        (r: RoleItem) => String(r.id) === String(roleId)
      );

      if (roleExists) {
        const newRoles = currentRoles.filter(
          (r: RoleItem) => String(r.id) !== String(roleId)
        );
        handleCellEdit(id, 'roles', newRoles);
        const removedRole = roles.find((r) => String(r.id) === String(roleId));
        toast.info(
          "Rol o'chirildi",
          removedRole ? getRoleNameCyrillic(removedRole) : String(roleId)
        );
      } else {
        const roleToAdd = roles.find((r) => r.id === roleId);
        if (roleToAdd) {
          const newRoles = [
            ...currentRoles,
            { id: roleToAdd.id, name: roleToAdd.name },
          ];
          handleCellEdit(id, 'roles', newRoles);
          toast.success("Rol qo'shildi", getRoleNameCyrillic(roleToAdd));
        }
      }
    },
    [editingData, employees, roles, handleCellEdit, toast]
  );

  const handleCopyPhone = useCallback(
    async (phoneNumber: string, employeeId: number, password?: string) => {
      const textToCopy = password
        ? `Телефон: ${phoneNumber}\nПарол: ${password}`
        : `Телефон: ${phoneNumber}`;

      const success = await copyToClipboard(textToCopy);
      if (success) {
        setCopiedPhone(employeeId);
        toast.success('Nusxalandi', textToCopy);
        setTimeout(() => setCopiedPhone(null), 2000);
      } else {
        toast.error('Xatolik', 'Nusxalashda xatolik yuz berdi');
      }
    },
    [toast]
  );

  const togglePasswordVisibility = useCallback((employeeId: number) => {
    setVisiblePasswords((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(employeeId)) {
        newSet.delete(employeeId);
      } else {
        newSet.add(employeeId);
      }
      return newSet;
    });
  }, []);

  const handleAddNew = useCallback(() => {
    const newId = Math.min(...employees.map((e) => e.id), 0) - 1;
    const newEmployee: EmployeeItem = {
      id: newId,
      fullName: '',
      phoneNumber: '',
      password: '',
      buildings: [],
      buildingIds: [],
      jobTitle: '',
      salary: 0,
      moneyType: 'UZS',
      moneyTypeId: 1,
      roles: [],
      createdAt: new Date().toISOString(),
      comment: null,
      files: [],
      status: 'ACTIVE',
    };
    setEditingData((prev) => ({ ...prev, [newId]: newEmployee }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success(
      "Yangi qator qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  }, [employees, toast]);

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalEmployee = employees.find((e) => e.id === id);
      if (!editedData) {
        toast.error('Xatolik', "O'zgarishlar topilmadi");
        return;
      }

      const mergedData = { ...originalEmployee, ...editedData };
      const validation = validateEmployee(mergedData, id < 0);
      if (!validation.isValid) {
        toast.error('Xatolik', validation.error || 'Validatsiya xatosi');
        return;
      }

      if (id < 0) {
        const createData = prepareCreateRequest(mergedData);
        const result = await createEmployee(createData);
        if (result.success) {
          toast.success('Muvaffaqiyatli', "Xodim qo'shildi");
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error('Xatolik', result.error || "Qo'shishda xatolik");
        }
      } else {
        const updateData = prepareUpdateRequest(mergedData, editedData);
        const result = await updateEmployee(id, updateData);
        if (result.success) {
          toast.success('Muvaffaqiyatli', 'Xodim yangilandi');
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error('Xatolik', result.error || 'Yangilashda xatolik');
        }
      }
    },
    [editingData, employees, createEmployee, updateEmployee, toast]
  );

  const handleCancelEdit = useCallback(
    (id: number) => {
      setEditingData((prev) => {
        const newData = { ...prev };
        delete newData[id];
        return newData;
      });
      setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
      if (id < 0) {
        refetch();
      }
    },
    [refetch]
  );

  const handleDeleteClick = useCallback(
    (id: number) => {
      if (id < 0) {
        handleCancelEdit(id);
        toast.success("O'chirildi", 'Yangi qator bekor qilindi');
        return;
      }
      setDeleteDialog({ open: true, id });
    },
    [handleCancelEdit, toast]
  );

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteEmployee(deleteDialog.id);
      if (result.success) {
        toast.success('Muvaffaqiyatli', "Xodim o'chirildi");
      } else {
        toast.error('Xatolik', result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog, deleteEmployee, toast]);

  const handleRowEdit = useCallback(
    (row: EmployeeItem) => {
      if (modifiedRows.includes(row.id) || row.id < 0) return;
      setModifiedRows((prev) => [...prev, row.id]);
      setEditingData((prev) => ({
        ...prev,
        [row.id]: { ...row },
      }));
    },
    [modifiedRows]
  );

  // Table config - must be created after all handlers
  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0); // Reset to first page when sorting changes
    },
    []
  );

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

  const handleClearFilters = () => {
    setSearchText('');
    setFilterStatus(null);
    setFilterBuildingId(null);
    setFilterRoleId(null);
  };

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<string>('calc(100vh - 250px)');

  // Calculate table height based on filter height
  useLayoutEffect(() => {
    const calculateHeight = () => {
      if (!filtersRef.current) {
        // If ref is not ready, use default calculation
        const defaultHeight = window.innerHeight - 250; // Approximate header + filter heights
        setTableHeight(`${Math.max(400, defaultHeight)}px`);
        return;
      }

      const headerHeight = 56; // MainLayout header height (approximately)
      const filtersHeight = filtersRef.current.offsetHeight;
      const padding = 32; // Total padding

      const availableHeight =
        window.innerHeight - headerHeight - filtersHeight - padding;
      setTableHeight(`${Math.max(400, availableHeight)}px`);
    };

    // Calculate after a short delay to ensure ref is ready
    const timeoutId = setTimeout(() => {
      calculateHeight();
    }, 0);

    // Observe window resize
    window.addEventListener('resize', calculateHeight);

    // Observe filters height changes using ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      calculateHeight();
    });

    // Use setTimeout to ensure ref is mounted before observing
    const observeTimeoutId = setTimeout(() => {
      if (filtersRef.current) {
        resizeObserver.observe(filtersRef.current);
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(observeTimeoutId);
      window.removeEventListener('resize', calculateHeight);
      resizeObserver.disconnect();
    };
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
      {/* Filters */}
      <div
        ref={filtersRef}
        className="flex-shrink-0 bg-white border-b shadow-sm"
      >
        <div className="px-4 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 min-w-[100px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <Input
                placeholder="Қидириш..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
              />
            </div>

            {/* Building Filter */}
            <Select
              value={filterBuildingId?.toString() || 'all'}
              onValueChange={(value) =>
                setFilterBuildingId(value === 'all' ? null : Number(value))
              }
            >
              <SelectTrigger className="h-9 w-[120px]">
                <SelectValue placeholder="Объект" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Объект</SelectItem>
                {buildings.map((building) => (
                  <SelectItem key={building.id} value={building.id.toString()}>
                    {building.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Role Filter */}
            <Select
              value={filterRoleId || 'all'}
              onValueChange={(value) =>
                setFilterRoleId(value === 'all' ? null : value)
              }
            >
              <SelectTrigger className="h-9 w-[120px]">
                <SelectValue placeholder="Роллар" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Роллар</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={String(role.id)}>
                    {getRoleNameCyrillic(role)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select
              value={filterStatus || 'all'}
              onValueChange={(value) =>
                setFilterStatus(value === 'all' ? null : value)
              }
            >
              <SelectTrigger className="h-9 w-[120px]">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Статус</SelectItem>
                <SelectItem value="ACTIVE">Фаол</SelectItem>
                <SelectItem value="DISABLED">Нофаол</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters Button */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 text-gray-600 hover:text-gray-900"
              >
                <X size={16} className="mr-1" />
                Тозалаш
              </Button>
            )}

            {/* Column Settings Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

            {/* Pagination */}
            <TablePagination
              page={page}
              size={size}
              total={metadata.total}
              onPageChange={setPage}
              onSizeChange={(newSize) => {
                setSize(newSize);
                setPage(0);
              }}
            />

            {/* Add New Button */}
            <Button
              onClick={handleAddNew}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
            >
              <Plus size={16} />
              Янги қўшиш
            </Button>
          </div>
        </div>
      </div>

      <div
        className="overflow-y-auto overflow-x-hidden flex-shrink-0"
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
