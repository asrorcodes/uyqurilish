import { Plus, Search, Upload, Eye, EyeOff, Settings2, X } from 'lucide-react';
import { useState, useMemo, useCallback, useRef, useLayoutEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/common/DataTable';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import { MultiSelectEditableCombobox } from '@/components/common/MultiSelectEditableCombobox';
import { useChiefs, useRoles } from '../hooks/useChiefs';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useChiefColumns } from '../hooks/useChiefColumns';
import type {
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
} from '../types/index';
import { TablePagination } from '@/components/common/TablePagination';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { createChiefsTableConfig } from '../config/chiefsTableConfig';
import { copyToClipboard } from '../utils/clipboardUtils';

const ChiefsPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<Partial<ChiefItem>>({});
  const [originalData, setOriginalData] = useState<ChiefItem | null>(null);
  const [showPasswordEdit, setShowPasswordEdit] = useState(false);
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

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalData, setModalData] = useState<ChiefCreateRequest>({
    fullName: '',
    phoneNumber: '',
    password: '',
    buildingIds: [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: '',
    roles: [],
    comment: null,
  });
  const [showPassword, setShowPassword] = useState(false);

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
  });

  const { buildings } = useBuildings();
  const { chiefRole } = useRoles();

  // Building options
  const buildingOptions = useMemo(
    () => buildings.map((b) => ({ label: b.name, value: String(b.id) })),
    [buildings]
  );

  // ======================================
  // HANDLERS
  // ======================================

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
    },
    []
  );

  const handleOpenModal = useCallback(() => {
    setModalData({
      fullName: '',
      phoneNumber: '',
      password: '',
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: '',
      roles: chiefRole ? [chiefRole] : [],
      comment: null,
    });
    setIsModalOpen(true);
  }, [chiefRole]);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setModalData({
      fullName: '',
      phoneNumber: '',
      password: '',
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: '',
      roles: [],
      comment: null,
    });
  }, []);

  const handleCreate = useCallback(async () => {
    // Validatsiya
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

    if (!modalData.jobTitle?.trim()) {
      toast.error('Xatolik', 'Kasbi majburiy');
      return;
    }

    if (!modalData.password?.trim()) {
      toast.error('Xatolik', 'Parol majburiy');
      return;
    }

    if (!chiefRole) {
      toast.error('Xatolik', 'Chief roli topilmadi');
      return;
    }

    // Yaratish
    const result = await createChief({
      ...modalData,
      roles: [chiefRole],
    });

    if (result.success) {
      toast.success('Muvaffaqiyatli', "Birgador qo'shildi");
      handleCloseModal();
    } else {
      toast.error('Xatolik', result.error || "Qo'shishda xatolik");
    }
  }, [modalData, chiefRole, createChief, toast, handleCloseModal]);

  const handleDeleteClick = useCallback((id: number) => {
    setDeleteDialog({ open: true, id });
  }, []);

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteChief(deleteDialog.id);
      if (result.success) {
        toast.success('Muvaffaqiyatli', `Birgador o'chirildi`);
      } else {
        toast.error('Xatolik', result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog.id, deleteChief, toast]);

  const togglePasswordVisibility = useCallback((chiefId: number) => {
    setVisiblePasswords((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(chiefId)) {
        newSet.delete(chiefId);
      } else {
        newSet.add(chiefId);
      }
      return newSet;
    });
  }, []);

  const handleCopyPhone = useCallback(
    async (phoneNumber: string, chiefId: number, password?: string) => {
      const textToCopy = password ? `${phoneNumber} ${password}` : phoneNumber;

      const success = await copyToClipboard(textToCopy);
      if (success) {
        setCopiedPhone(chiefId);
        if (password) {
          toast.success('Nusxalandi', `${phoneNumber} ${password}`);
        } else {
          toast.success('Nusxalandi', phoneNumber);
        }
        setTimeout(() => {
          setCopiedPhone(null);
        }, 2000);
      } else {
        toast.error('Xatolik', 'Nusxalashda xatolik yuz berdi');
      }
    },
    [toast]
  );

  const handleRowEdit = useCallback(
    (row: ChiefItem) => {
      if (editingRowId === row.id) return;
      setEditingRowId(row.id);
      setOriginalData(row);
      // Agar buildingIds bo'sh bo'lsa, buildings dan id larni olish
      const buildingIds = 
        row.buildingIds && row.buildingIds.length > 0
          ? row.buildingIds
          : (row.buildings && row.buildings.length > 0 
              ? row.buildings.map((b) => b.id) 
              : []);
      setEditingData({
        fullName: row.fullName,
        phoneNumber: row.phoneNumber,
        password: row.password || '',
        jobTitle: row.jobTitle,
        buildingIds,
        comment: row.comment || null,
        status: row.status,
      });
      setShowPasswordEdit(false);
    },
    [editingRowId]
  );

  const handleCellEdit = useCallback(
    (field: keyof ChiefItem, value: any) => {
      if (editingRowId === null) return;
      setEditingData((prev) => ({ ...prev, [field]: value }));
    },
    [editingRowId]
  );

  const handleSaveEdit = useCallback(async () => {
    if (!editingRowId || !originalData) return;

    // Agar buildingIds bo'sh bo'lsa, buildings dan id larni olish
    const buildingIds = 
      editingData.buildingIds && editingData.buildingIds.length > 0
        ? editingData.buildingIds
        : (originalData.buildingIds && originalData.buildingIds.length > 0
            ? originalData.buildingIds
            : (originalData.buildings && originalData.buildings.length > 0
                ? originalData.buildings.map((b) => b.id)
                : []));

    const updateData: ChiefUpdateRequest = {
      fullName: editingData.fullName || originalData.fullName,
      phoneNumber: editingData.phoneNumber || originalData.phoneNumber,
      password: editingData.password || originalData.password || '',
      buildingIds,
      salary: originalData.salary,
      moneyTypeId: originalData.moneyTypeId,
      jobTitle: editingData.jobTitle || originalData.jobTitle,
      roles: originalData.roles || [],
      comment:
        editingData.comment !== undefined
          ? editingData.comment
          : originalData.comment,
      status:
        editingData.status !== undefined
          ? editingData.status
          : originalData.status,
    };

    const result = await updateChief(editingRowId, updateData);
    if (result.success) {
      toast.success('Muvaffaqiyatli', 'Birgador yangilandi');
      setEditingRowId(null);
      setEditingData({});
      setOriginalData(null);
    } else {
      toast.error('Xatolik', result.error || 'Yangilashda xatolik');
    }
  }, [editingRowId, originalData, editingData, updateChief, toast]);

  const handleCancelEdit = useCallback(() => {
    setEditingRowId(null);
    setEditingData({});
    setOriginalData(null);
    setShowPasswordEdit(false);
  }, []);

  const hasActiveFilters = useMemo(
    () => !!searchText || !!filterStatus || !!filterBuildingId,
    [searchText, filterStatus, filterBuildingId]
  );

  const handleClearFilters = useCallback(() => {
    setSearchText('');
    setFilterStatus(null);
    setFilterBuildingId(null);
  }, []);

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

  // Column visibility and order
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
        onRowClick: handleRowEdit,
        onSortChange: handleSortChange,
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
      handleRowEdit,
      handleSortChange,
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

  // ======================================
  // RENDER
  // ======================================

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
                <SelectItem value="INACTIVE">Нофаол</SelectItem>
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
              onClick={handleOpenModal}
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

      {/* Create Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Янги биргадир қўшиш</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Rasm yuklash (Optional) */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center opacity-50 pointer-events-none cursor-not-allowed">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                  <span className="text-3xl">👤</span>
                </div>
                <div className="flex-1">
                  <Button variant="outline" className="w-full">
                    <Upload className="mr-2" size={16} />
                    Расм юклаш
                  </Button>
                  <p className="text-xs text-gray-500 mt-1">Макс: 5МВ</p>
                </div>
              </div>
            </div>

            {/* Row 1: Ф.И.Ш va Телефон рақами */}
            <div className="grid grid-cols-2 gap-4">
              {/* Ф.И.Ш */}
              <div>
                <Label htmlFor="fullName">
                  Ф.И.Ш <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="fullName"
                  value={modalData.fullName}
                  onChange={(e) =>
                    setModalData({ ...modalData, fullName: e.target.value })
                  }
                  placeholder="Тўлиқ исм"
                  className="mt-1"
                />
              </div>

              {/* Телефон рақами */}
              <div>
                <Label htmlFor="phoneNumber">
                  Телефон рақами <span className="text-red-500">*</span>
                </Label>
                <PhoneNumberInput
                  value={modalData.phoneNumber}
                  onChange={(val) =>
                    setModalData({ ...modalData, phoneNumber: val })
                  }
                  placeholder="+998 (XX) XXX-XX-XX"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Row 2: Касби va Парол */}
            <div className="grid grid-cols-2 gap-4">
              {/* Касби */}
              <div>
                <Label htmlFor="jobTitle">
                  Касби <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="jobTitle"
                  type="text"
                  value={modalData.jobTitle}
                  onChange={(e) =>
                    setModalData({ ...modalData, jobTitle: e.target.value })
                  }
                  placeholder="Касби"
                  className="mt-1"
                />
              </div>

              {/* Парол */}
              <div>
                <Label htmlFor="password">
                  Парол <span className="text-red-500">*</span>
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={modalData.password}
                    onChange={(e) =>
                      setModalData({ ...modalData, password: e.target.value })
                    }
                    placeholder="Парол"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Row 3: Статус va Объектлар */}
            <div className="grid grid-cols-2 gap-4">
              {/* Статус */}
              <div>
                <Label htmlFor="status">Статус</Label>
                <Select value="ACTIVE">
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Фаол</SelectItem>
                    <SelectItem value="INACTIVE">Фаол эмас</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Объектлар */}
              <div>
                <Label htmlFor="buildings">Объектлар</Label>
                <div className="mt-1">
                  <MultiSelectEditableCombobox
                    values={modalData.buildingIds.map((id) => String(id))}
                    options={buildingOptions}
                    onChange={(vals) =>
                      setModalData({
                        ...modalData,
                        buildingIds: vals.map((v) => Number(v)),
                      })
                    }
                    placeholder="Объектлар (вергул билан ажра"
                    searchPlaceholder="Қидириш..."
                    allowCustomValue={false}
                  />
                </div>
              </div>
            </div>

            {/* Изоҳ - full width */}
            <div>
              <Label htmlFor="comment">Изоҳ</Label>
              <Textarea
                id="comment"
                value={modalData.comment || ''}
                onChange={(e) =>
                  setModalData({ ...modalData, comment: e.target.value })
                }
                placeholder="Қўшимча маълумот"
                className="mt-1 resize-none"
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseModal}>
              Бекор қилиш
            </Button>
            <Button
              onClick={handleCreate}
              className="bg-[#635bff] hover:bg-[#7200e0]"
            >
              Қўшиш
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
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
    </div>
  );
};

export default ChiefsPage;
