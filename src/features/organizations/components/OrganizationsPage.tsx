import { Plus, Trash2, Search, Pencil } from 'lucide-react';
import { useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import { TablePagination } from '@/components/common/TablePagination';
import { useOrganizations } from '../hooks/useOrganizations';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import type {
  OrganizationCreateRequest,
  OrganizationItem,
  OrganizationUpdateRequest,
} from '../types';
import { DataTable } from '@/components/common/DataTable';
import { OrganizationCreateModal } from './OrgCreateModal';

const OrganizationsPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [isEditing, setIsEditing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalData, setModalData] = useState<OrganizationCreateRequest>({
    id: null,
    comment: null,
    name: '',
    innNumber: null,
    ownerFullName: '',
    phoneNumber: '',
    startDate: null,
    endDate: null,
    email: null,
    businessType: null,
    address: null,
    status: null,
    tariff: null,
    website: null,
  });

  // Filter States (localStorage'da saqlanmaydi)
  const [search, setSearch] = useState('');

  // Sort States (for future use)
  const [sorts] = useState<Array<{ field: string; direction: 'asc' | 'desc' }>>(
    []
  );

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
  }>({ open: false });

  // Image upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [_uploadingBuildingId, setUploadingBuildingId] = useState<
    number | null
  >(null);
  const uploadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentUploadingBuildingIdRef = useRef<number | null>(null);

  // Hooks
  const {
    organizations,
    tariffs,
    loading,
    error,
    metadata,
    createOrganization,
    updateOrganization,
    deleteOrganization,
    refetch,
  } = useOrganizations({
    page,
    size,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = useCallback(() => {
    setIsEditing(false);
    setIsModalOpen(true);
  }, [organizations, toast]);

  const handleClose = useCallback(
    (changeValue: boolean) => {
      handleCloseModal();
      setIsModalOpen(changeValue);
    },
    [isModalOpen]
  );

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setModalData({
      id: null,
      comment: null,
      name: '',
      innNumber: null,
      ownerFullName: '',
      phoneNumber: '',
      startDate: null,
      endDate: null,
      email: null,
      businessType: null,
      address: null,
      status: null,
      tariff: null,
      website: null,
    });
  }, []);

  const handleCreateSubmit = useCallback(async () => {
    if (!modalData.name?.trim()) {
      toast.error('Хатолик', 'Ташкилот номи мажбурий');
      return;
    }

    if (!modalData.ownerFullName?.trim()) {
      toast.error('Хатолик', 'Рахбар Ф.И.О мажбурий');
      return;
    }

    if (!modalData.phoneNumber?.trim()) {
      toast.error('Хатолик', 'Телефон рақам мажбурий');
      return;
    }

    if (!/^\+998\d{9}$/.test(modalData.phoneNumber)) {
      toast.error('Хатолик', 'Телефон рақам формати: +998XXXXXXXXX');
      return;
    }

    const success = isEditing
      ? await updateOrganization(
          modalData.id!,
          modalData as OrganizationUpdateRequest
        )
      : await createOrganization(modalData);
    if (success) {
      handleCloseModal();
      toast.success(
        'Муваффақиятли',
        `${isEditing ? 'Ташкилот ўзгартирилди' : 'Янги ташкилот яратилди'}`
      );
      refetch();
    }
  }, [modalData, createOrganization, handleCloseModal]);

  const handleDeleteClick = useCallback(
    (id: number) => {
      setDeleteDialog({ open: true, id });
    },
    [toast]
  );

  const handleEditClick = useCallback((row: OrganizationItem) => {
    setModalData(row as unknown as OrganizationCreateRequest);
    setIsEditing(true);
    setIsModalOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteOrganization(deleteDialog.id);
      if (result.success) {
        toast.success('Muvaffaqiyatli', `Obyekt o'chirildi`);
      } else {
        toast.error('Xatolik', result.message || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog.id, deleteOrganization, toast]);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    // Timeout'ni bekor qilish - fayl tanlandi
    if (uploadTimeoutRef.current) {
      clearTimeout(uploadTimeoutRef.current);
      uploadTimeoutRef.current = null;
    }

    const file = event.target.files?.[0];
    // Ref'dan buildingId ni olish - timeout ishlagan bo'lsa ham ishlaydi
    const currentBuildingId = currentUploadingBuildingIdRef.current;

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // Agar fayl tanlanmagan bo'lsa (bekor qilingan), state'ni tozalash
    if (!file) {
      setUploadingBuildingId(null);
      currentUploadingBuildingIdRef.current = null;
      return;
    }

    if (!currentBuildingId) {
      setUploadingBuildingId(null);
      currentUploadingBuildingIdRef.current = null;
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Xatolik', 'Faqat rasm fayllari yuklash mumkin');
      setUploadingBuildingId(null);
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Xatolik', "Rasm hajmi 10MB dan katta bo'lmasligi kerak");
      setUploadingBuildingId(null);
      return;
    }

    try {
      //   await uploadBuildingImage(currentBuildingId, file);
      toast.success('Muvaffaqiyatli', 'Rasm muvaffaqiyatli yuklandi');
      // Refresh buildings data
      refetch();
    } catch (error: any) {
      console.error('Image upload error:', error);
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        'Rasm yuklashda xatolik';
      toast.error('Xatolik', errorMessage);
    } finally {
      setUploadingBuildingId(null);
      currentUploadingBuildingIdRef.current = null;
    }
  };

  const tableConfig: DataTableConfig<OrganizationItem> = {
    columns: [
      {
        id: 'name',
        label: 'Ташкилот номи',
        accessor: 'name',
        editable: false,
      },
      {
        id: 'innNumber',
        label: 'ИНН',
        accessor: 'innNumber',
        editable: false,
      },
      {
        id: 'ownerFullName',
        label: 'Раҳбар Ф.И.О',
        accessor: 'ownerFullName',
        editable: false,
      },
      {
        id: 'phoneNumber',
        label: 'Телефон рақами',
        accessor: 'phoneNumber',
        editable: false,
      },
      {
        id: 'email',
        label: 'Електрон почта',
        accessor: 'email',
        editable: false,
      },
      {
        id: 'businessType',
        label: 'Бизнес тури',
        accessor: 'businessType',
        editable: false,
      },
      {
        id: 'status',
        label: 'Статус',
        accessor: 'status',
        editable: false,
      },
      {
        id: 'tariff',
        label: 'Тариф номи',
        accessor: 'tariff',
        editable: false,
      },
    ],
    actions: [
      {
        label: 'Tahrirlash',
        icon: <Pencil size={16} className="text-gray" />,
        variant: 'outline',
        onClick: (row) => {
          handleEditClick(row);
        },
        show: (_row) => true,
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: 'destructive',
        onClick: (row) => {
          handleDeleteClick(row.id);
        },
        show: (_row) => true,
      },
    ],
  };

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 40,
    }
  );

  // Column visibility and order
  //   const {
  //     visibleColumns,
  //     columnOrder,
  //     onVisibleColumnsChange,
  //     onColumnOrderChange,
  //   } = useBuildingColumns(tableConfig.columns);

  // ======================================
  // RENDER
  // ======================================

  if (loading && organizations.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yuklanmoqda...</p>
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
      {/* Navbar */}
      <div
        ref={filtersRef}
        className="flex-shrink-0 bg-white border-b shadow-sm py-3 px-4 sticky top-0 z-10"
      >
        <div className="grid grid-cols-2 gap-3 items-center">
          {/* Left side - Search + Pagination */}
          <div className="flex gap-3 items-center">
            {/* Search */}
            <div className="relative min-w-[250px] max-w-[450px] flex-1">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />
              <Input
                placeholder="Қидириш..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>

          {/* Right side - View Toggle + Settings + Add Button */}
          <div className="flex justify-end items-center gap-3">
            {/* <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button> */}

            {/* Pagination */}
            <div>
              <TablePagination
                page={page}
                size={size}
                total={metadata.total}
                onPageChange={setPage}
                onSizeChange={(_newSize: number) => {
                  setPage(0);
                }}
              />
            </div>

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
        className="overflow-y-auto overflow-x-auto flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <DataTable
          data={organizations}
          config={tableConfig}
          storageKey="organizations-table-widths"
          currentSorts={sorts}
        />
      </div>

      {/* {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="objects-table-columns"
        />
      )} */}

      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <OrganizationCreateModal
        open={isModalOpen}
        isEditing={isEditing}
        onOpenChange={handleClose}
        modalData={modalData}
        onModalDataChange={setModalData}
        tariffs={tariffs}
        onCreate={handleCreateSubmit}
        onClose={handleCloseModal}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description="Tashkilot o'chiriladi. Bu amalni qaytarib bo'lmaydi."
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default OrganizationsPage;
