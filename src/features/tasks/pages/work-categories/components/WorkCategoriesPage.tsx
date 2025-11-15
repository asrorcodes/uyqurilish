import {
  Plus,
  Trash2,
  Save,
  X,
  Search,
  ClipboardList,
  CalendarCheck,
  ListChecks,
  Building2,
  Settings2,
} from 'lucide-react';
import { useState, useMemo, useCallback, useRef, useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import { useWorkCategories } from '../hooks/useWorkCategories';
import { useWorkCategoryColumns } from '../hooks/useWorkCategoryColumns';
import type {
  WorkCategoryItem,
  WorkCategoryUpdateRequest,
} from '../types/workCategory';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import { TablePagination } from '@/components/common/TablePagination';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';

const WorkCategoriesPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<WorkCategoryItem>>
  >({});
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
  }>({ open: false });
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  // Hooks
  const {
    workCategories,
    loading,
    error,
    metadata,
    createWorkCategory,
    updateWorkCategory,
    deleteWorkCategory,
    refetch,
  } = useWorkCategories({
    page,
    size,
    search: searchQuery || undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = useCallback(() => {
    const newId = Math.min(...workCategories.map((wc) => wc.id), 0) - 1;
    const newWorkCategory: WorkCategoryItem = {
      id: newId,
      name: '',
      createdAt: new Date().toISOString(),
      comment: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newWorkCategory }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success(
      "Yangi qator qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  }, [workCategories, toast]);

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof WorkCategoryItem, value: any) => {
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

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalWorkCategory = workCategories.find((wc) => wc.id === id);

      if (!editedData) {
        toast.error('Xatolik', "O'zgarishlar topilmadi");
        return;
      }

      const mergedData = { ...originalWorkCategory, ...editedData };

      // Validation
      if (!mergedData.name?.trim()) {
        toast.error('Xatolik', "Bo'lim nomi majburiy");
        return;
      }

      // Create or Update
      if (id < 0) {
        // New work category
        const createData = {
          name: mergedData.name,
          comment: mergedData.comment || undefined,
        };

        const result = await createWorkCategory(createData);
        if (result.success) {
          toast.success('Muvaffaqiyatli', "Ish bo'limi qo'shildi");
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
        // Update existing work category
        const updateData: WorkCategoryUpdateRequest = {
          name: mergedData.name,
          comment: mergedData.comment || undefined,
        };

        const result = await updateWorkCategory(id, updateData);
        if (result.success) {
          toast.success('Muvaffaqiyatli', "Ish bo'limi yangilandi");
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
    [editingData, workCategories, createWorkCategory, updateWorkCategory, toast]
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
      const result = await deleteWorkCategory(deleteDialog.id);
      if (result.success) {
        toast.success('Muvaffaqiyatli', `Ish bo'limi o'chirildi`);
      } else {
        toast.error('Xatolik', result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog.id, deleteWorkCategory, toast]);

  const handleRowClick = useCallback(
    (row: WorkCategoryItem) => {
      // Agar row allaqachon edit mode'da bo'lsa, hech narsa qilma
      if (modifiedRows.includes(row.id)) {
        return;
      }

      // Agar yangi qator bo'lsa (id < 0), hech narsa qilma
      if (row.id < 0) {
        return;
      }

      // Qatorni edit mode'ga o'tkazish
      setEditingData((prev) => ({
        ...prev,
        [row.id]: { ...row },
      }));
      setModifiedRows((prev) => [...prev, row.id]);
    },
    [modifiedRows]
  );

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0); // Reset to first page when sorting changes
    },
    []
  );

  // Get display data
  const displayData = useMemo(
    () =>
      workCategories.map((workCategory) => {
        const edited = editingData[workCategory.id];
        return edited ? { ...workCategory, ...edited } : workCategory;
      }),
    [workCategories, editingData]
  );

  const newRows = useMemo(
    () =>
      Object.entries(editingData)
        .filter(([id]) => Number(id) < 0)
        .map(([id, data]) => ({ id: Number(id), ...data } as WorkCategoryItem)),
    [editingData]
  );

  const allDisplayData = useMemo(
    () => [...newRows, ...displayData],
    [newRows, displayData]
  );

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<WorkCategoryItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'name',
          label: 'Бўлим номи',
          accessor: 'name',
          width: 30,
          editable: true,
          maxLength: 500,
          sortable: true,
        },
        {
          id: 'createdAt',
          label: 'Яратилган сана',
          accessor: 'createdAt',
          width: 20,
          sortable: true,
          render: (value) => {
            if (!value) return '-';
            const date = new Date(value);
            return (
              <span className="text-xs text-gray-600">
                {date.toLocaleDateString('uz-UZ')}{' '}
                {date.toLocaleTimeString('uz-UZ', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            );
          },
        },
        {
          id: 'comment',
          label: 'Изоҳ',
          accessor: 'comment',
          width: 40,
          editable: true,
          maxLength: 1000,
          sortable: false,
        },
      ],
      actions: [
        {
          label: 'Saqlash',
          icon: <Save size={16} className="text-green-600" />,
          variant: 'default',
          onClick: (row) => handleSaveRow(row.id),
          show: (row) => modifiedRows.includes(row.id),
        },
        {
          label: 'Bekor qilish',
          icon: <X size={16} className="text-red-600" />,
          variant: 'outline',
          onClick: (row) => handleCancelEdit(row.id),
          show: (row) => modifiedRows.includes(row.id),
        },
        {
          label: "O'chirish",
          icon: <Trash2 size={16} className="text-red-600" />,
          variant: 'destructive',
          onClick: (row) => handleDeleteClick(row.id),
          show: (row) => !modifiedRows.includes(row.id),
        },
      ],
      enableSelection: false,
      enablePagination: true,
      itemsPerPage: size,
      onRowClick: handleRowClick,
      onSortChange: handleSortChange,
    }),
    [
      modifiedRows,
      handleSaveRow,
      handleCancelEdit,
      handleDeleteClick,
      handleRowClick,
      handleSortChange,
      size,
    ]
  );

  // Column visibility and order
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkCategoryColumns(tableConfig.columns);

  // Refs for measuring filter height
  const navigationRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<string>('calc(100vh - 250px)');

  // Calculate table height based on filter height
  useLayoutEffect(() => {
    const calculateHeight = () => {
      if (!navigationRef.current || !filtersRef.current) {
        // If refs are not ready, use default calculation
        const defaultHeight = window.innerHeight - 250; // Approximate header + filter heights
        setTableHeight(`${Math.max(400, defaultHeight)}px`);
        return;
      }

      const headerHeight = 56; // MainLayout header height (approximately)
      const navigationHeight = navigationRef.current.offsetHeight;
      const filtersHeight = filtersRef.current.offsetHeight;
      const padding = 32; // Total padding

      const availableHeight =
        window.innerHeight -
        headerHeight -
        navigationHeight -
        filtersHeight -
        padding;
      setTableHeight(`${Math.max(400, availableHeight)}px`);
    };

    // Calculate after a short delay to ensure refs are ready
    const timeoutId = setTimeout(() => {
      calculateHeight();
    }, 0);

    // Observe window resize
    window.addEventListener('resize', calculateHeight);

    // Observe navigation and filters height changes using ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      calculateHeight();
    });

    // Use setTimeout to ensure refs are mounted before observing
    const observeTimeoutId = setTimeout(() => {
      if (navigationRef.current) {
        resizeObserver.observe(navigationRef.current);
      }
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

  // ======================================
  // RENDER
  // ======================================

  if (loading && workCategories.length === 0) {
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
      <div
        ref={navigationRef}
        className="flex-shrink-0 w-fit ms-4 mt-4 bg-white rounded-lg shadow-sm border p-2"
      >
        <div className="flex space-x-4 bg-white rounded-md w-fit">
          <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
            <Link to={'/tasks/works'} className="flex items-center font-bold">
              <ClipboardList size={18} />
              Ишлар
            </Link>
          </button>

          <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
            <Link
              to={'/tasks/work-plan'}
              className="flex items-center font-bold"
            >
              <CalendarCheck size={18} />
              Ишлар режаси
            </Link>
          </button>

          <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
            <Link
              to={'/tasks/work-types'}
              className="flex items-center font-bold"
            >
              <ListChecks size={18} />
              Иш турлари рўйхати
            </Link>
          </button>

          <button className="flex items-center gap-2 py-1 px-5 text-white font-bold bg-blue-600 rounded-md">
            <Building2 size={18} />
            Иш бўлимлари
          </button>
        </div>
      </div>

      {/* Navbar */}
      <div
        ref={filtersRef}
        className="flex-shrink-0 bg-white border-b shadow-sm py-3 px-4"
      >
        {/* Filters Row */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative w-[300px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <Input
                type="text"
                placeholder="Қидириш..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full"
              />
            </div>

            {/* Add Button */}
            <Button
              onClick={handleAddNew}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5348e8] text-white"
            >
              <Plus size={16} />
              Янги бўлим қўшиш
            </Button>
          </div>

          {/* Right side - Settings + Pagination */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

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
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        className="overflow-y-auto overflow-x-hidden flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <DataTable
          data={allDisplayData}
          config={tableConfig}
          onCellEdit={handleCellEdit}
          modifiedRows={modifiedRows}
          storageKey="work-categories-table-widths"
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
          storageKey="work-categories-table-columns"
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description="Ish bo'limi o'chiriladi. Bu amalni qaytarib bo'lmaydi."
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default WorkCategoriesPage;
