import { useState, useMemo, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAdmins } from '../hooks/useAdmins';
import { useRoles } from '@/hooks/common/useRoles';
import { useEmployeeHandlers } from '../hooks/useEmployeeHandlers';
import type { AdminCreateRequest, AdminItem } from '../types/index';
import { createAdminsTableConfig } from '../config/adminsTableConfig';
import { EmployeeFilters } from './AdminFilters';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { EmployeeCreateModal } from './AminCreateModal';
import { useAppToast } from '@/components/common/Toast';

const AdminsPage = () => {
  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<AdminItem>>
  >({});
  const [isEditing, setEditing] = useState(false);

  // Filter States
  const [searchText, setSearchText] = useState('');

  const toast = useAppToast();

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalData, setModalData] = useState<AdminCreateRequest>({
    id: null,
    fullName: '',
    phoneNumber: '',
    password: '',
    buildingIds: [],
    salary: null,
    moneyTypeId: null,
    jobTitle: null,
    roles: [],
    comment: null,
    status: 'ACTIVE',
    orgId: null,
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
      topOffset: 40,
    }
  );

  // Hooks
  const {
    admins,
    organizations,
    loading,
    error,
    metadata,
    createAdmin,
    updateAdmin,
    deleteAdmin,
    refetch,
  } = useAdmins({
    page,
    size,
    search: searchText.trim() || undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });
  const { roles } = useRoles();
  const appAdminRole = roles.find((role) => role.name === 'app_admin');

  const orgOptions = useMemo(
    () =>
      organizations.map((org) => ({
        label: org.name,
        value: String(org.id),
      })),
    [organizations]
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
    employees: admins,
    editingData,
    modifiedRows,
    roles,
    setEditingData,
    setModifiedRows,
    createEmployee: (data: AdminCreateRequest) =>
      createAdmin(data.orgId!, data),
    updateEmployee: updateAdmin,
    deleteEmployee: deleteAdmin,
    refetch,
  });

  // Modal handlers
  const handleOpenModal = useCallback(() => {
    setEditing(false);
    setModalData({
      id: null,
      fullName: '',
      phoneNumber: '',
      password: '',
      buildingIds: [],
      salary: null,
      moneyTypeId: null,
      jobTitle: null,
      roles: appAdminRole ? [appAdminRole] : [],
      comment: null,
      status: 'ACTIVE',
      orgId: null,
    });
    setIsModalOpen(true);
  }, [roles]);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setModalData({
      id: null,
      fullName: '',
      phoneNumber: '',
      password: '',
      buildingIds: [],
      salary: null,
      moneyTypeId: null,
      jobTitle: null,
      roles: appAdminRole ? [appAdminRole] : [],
      comment: null,
      status: 'ACTIVE',
      orgId: null,
    });
  }, []);

  const handleEditClick = useCallback((data: AdminItem) => {
    setEditing(true);
    setModalData({
      id: data.id,
      fullName: data.fullName,
      phoneNumber: data.phoneNumber,
      password: data.password!,
      buildingIds: data.buildings.map((b) => b.id),
      salary: data.salary,
      moneyTypeId: data.moneyTypeId,
      jobTitle: data.jobTitle,
      roles: data.roles,
      comment: data.comment,
      status: data.status,
      orgId: data.organizationId,
    });
    setIsModalOpen(true);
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

    if (!modalData.orgId) {
      toast.error('Xatolik', 'Tashkilot majburiy');
      return;
    }
    const success = isEditing
      ? await updateAdmin(modalData.id!, modalData)
      : await createAdmin(modalData.orgId, modalData);
    if (success) {
      handleCloseModal();
      toast.success('Muvaffaqiyatli', 'Yangi xodim yaratildi');
      refetch();
    }
  }, [modalData, createAdmin, handleCloseModal]);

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
      createAdminsTableConfig({
        modifiedRows,
        editingData,
        visiblePasswords,
        copiedPhone,
        onCellEdit: handleCellEdit,
        onCopyPhone: handleCopyPhone,
        onTogglePasswordVisibility: togglePasswordVisibility,
        onRoleChange: handleRoleChange,
        onSaveRow: handleSaveRow,
        onCancelEdit: handleCancelEdit,
        onDeleteClick: handleDeleteClick,
        onRowClick: () => {},
        onEditClick: handleEditClick,
        onSortChange: handleSortChange,
      }),
    [
      modifiedRows,
      editingData,
      visiblePasswords,
      copiedPhone,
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

  // Render
  if (loading && admins.length === 0) {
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
          page={page}
          size={size}
          total={metadata.total}
          onPageChange={setPage}
          onSizeChange={setSize}
          onAddNew={handleOpenModal}
        />
      </div>

      <div
        className="overflow-y-auto overflow-x-auto flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <DataTable
          data={admins}
          config={tableConfig}
          storageKey="admins-table-widths"
          currentSorts={sorts}
        />
      </div>

      <EmployeeCreateModal
        isEditing={isEditing}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        modalData={modalData}
        onModalDataChange={setModalData}
        orgOptions={orgOptions}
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

export default AdminsPage;
