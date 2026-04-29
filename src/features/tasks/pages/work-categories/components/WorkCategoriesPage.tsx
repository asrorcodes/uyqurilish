import {
  Loader2,
  Plus,
  Trash2,
  Save,
  X,
  Search,
  Settings2,
} from "lucide-react";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/common/data-table";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useAppToast } from "@/components/common/toast";
import { useWorkCategories } from "../hooks/useWorkCategories";
import { useWorkCategoryColumns } from "../hooks/useWorkCategoryColumns";
import type {
  WorkCategoryItem,
  WorkCategoryUpdateRequest,
} from "@/types/categories";
import type { DataTableConfig } from "@/components/common/data-table/types";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useDebounce } from "@/hooks/useDebounce";

const WorkCategoriesPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const size = 20;
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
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
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);

  // Hooks
  const {
    workCategories,
    loading,
    loadingMore,
    error,
    metadata,
    createWorkCategory,
    updateWorkCategory,
    deleteWorkCategory,
    refetch,
  } = useWorkCategories({
    page,
    size,
    search: debouncedSearchQuery || undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  const hasMore = (page + 1) * size < metadata.total;
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasMore || loading || loadingMore || workCategories.length === 0)
      return;
    const el = observerTarget.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setPage((prev) => prev + 1);
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, workCategories.length]);

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = useCallback(() => {
    const newId = Math.min(...workCategories.map((wc) => wc.id), 0) - 1;
    const newWorkCategory: WorkCategoryItem = {
      id: newId,
      name: "",
      createdAt: new Date().toISOString(),
      comment: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newWorkCategory }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success("Янги қатор қўшилди", "Маълумотларни тўлдиринг ва сақланг");
  }, [workCategories, toast]);

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof WorkCategoryItem, value: any) => {
      const numId = typeof id === "string" ? parseInt(id) : id;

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
    [modifiedRows],
  );

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalWorkCategory = workCategories.find((wc) => wc.id === id);

      if (!editedData) {
        toast.error("Хатолик", "Ўзгаришлар топилмади");
        return;
      }

      const mergedData = { ...originalWorkCategory, ...editedData };

      // Validation
      if (!mergedData.name?.trim()) {
        toast.error("Хатолик", "Бўлим номи мажбурий");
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
          toast.success("Муваффақиятли", "Иш бўлими қўшилди");
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error("Хатолик", result.error || "Қўшишда хатолик");
        }
      } else {
        // Update existing work category
        const updateData: WorkCategoryUpdateRequest = {
          name: mergedData.name,
          comment: mergedData.comment || undefined,
        };

        const result = await updateWorkCategory(id, updateData);
        if (result.success) {
          toast.success("Муваффақиятли", "Иш бўлими янгиланди");
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error("Хатолик", result.error || "Янгилашда хатолик");
        }
      }
      refetch();
    },
    [
      editingData,
      workCategories,
      createWorkCategory,
      updateWorkCategory,
      toast,
    ],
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
    [refetch],
  );

  const handleDeleteClick = useCallback(
    (id: number) => {
      if (id < 0) {
        handleCancelEdit(id);
        toast.success("Ўчирилди", "Янги қатор бекор қилинди");
        return;
      }
      setDeleteDialog({ open: true, id });
    },
    [handleCancelEdit, toast],
  );

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteWorkCategory(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Ish bo'limi o'chirildi`);
      } else {
        toast.error("Хатолик", result.error || "Ўчиришда хатолик");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog.id, deleteWorkCategory, toast]);

  const handleRowClick = useCallback((row: WorkCategoryItem) => {
    setEditingData({
      [row.id]: { ...row }, // faqat oxirgi row
    });

    setModifiedRows([row.id]); // faqat oxirgi id
  }, []);

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
      setPage(0); // Reset to first page when sorting changes
    },
    [],
  );

  // Get display data
  const displayData = useMemo(
    () =>
      workCategories.map((workCategory) => {
        const edited = editingData[workCategory.id];
        return edited ? { ...workCategory, ...edited } : workCategory;
      }),
    [workCategories, editingData],
  );

  const newRows = useMemo(
    () =>
      Object.entries(editingData)
        .filter(([id]) => Number(id) < 0)
        .map(([id, data]) => ({ id: Number(id), ...data }) as WorkCategoryItem),
    [editingData],
  );

  const allDisplayData = useMemo(
    () => [...newRows, ...displayData],
    [newRows, displayData],
  );

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<WorkCategoryItem> = useMemo(
    () => ({
      columns: [
        {
          id: "name",
          label: "Бўлим номи",
          accessor: "name",
          width: 30,
          editable: true,
          maxLength: 500,
          sortable: true,
        },
        {
          id: "createdAt",
          label: "Яратилган сана",
          accessor: "createdAt",
          width: 20,
          sortable: true,
          render: (value) => {
            if (!value) return "-";
            const date = new Date(value);
            return (
              <span className="text-xs text-gray-600">
                {date.toLocaleDateString("uz-UZ")}{" "}
                {date.toLocaleTimeString("uz-UZ", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            );
          },
        },
        {
          id: "comment",
          label: "Изоҳ",
          accessor: "comment",
          width: 40,
          editable: true,
          maxLength: 1000,
          sortable: false,
          render: (val: string | null) =>
            val ? val : <span className="text-gray-400 italic">Изоҳ йўқ</span>,
        },
      ],
      actions: [
        {
          label: "Сақлаш",
          icon: <Save size={16} className="text-green-600" />,
          variant: "default",
          onClick: (row) => handleSaveRow(row.id),
          show: (row) => modifiedRows.includes(row.id),
        },
        {
          label: "Бекор қилиш",
          icon: <X size={16} className="text-red-600" />,
          variant: "outline",
          onClick: (row) => handleCancelEdit(row.id),
          show: (row) => modifiedRows.includes(row.id),
        },
        {
          label: "Ўчириш",
          icon: <Trash2 size={16} className="text-red-600" />,
          variant: "destructive",
          onClick: (row) => handleDeleteClick(row.id),
          show: (row) => !modifiedRows.includes(row.id),
        },
      ],
      enableSelection: false,
      enablePagination: false,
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
    ],
  );

  // Column visibility and order
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkCategoryColumns(tableConfig.columns);

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    },
  );

  // ======================================
  // RENDER
  // ======================================

  //   );
  // }

  return (
    <div className="w-full flex flex-col">
      {/* Navbar */}
      <div
        ref={filtersRef}
        className="flex-shrink-0 bg-white border-b shadow-sm py-3 px-4 sticky top-0 z-10"
      >
        {/* Filters Row */}
        <div className="flex items-center justify-between gap-3">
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
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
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
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        className="overflow-y-auto overflow-x-hidden flex-shrink-0 relative"
        style={{ height: tableHeight }}
      >
        {loading && workCategories.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Юкланмоқда...</p>
            </div>
          </div>
        ) : error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white z-20">
            <div className="text-center text-red-600 p-4">
              <p className="text-lg font-semibold mb-2">Хатолик юз берди</p>
              <p className="mb-4">{error}</p>
              <Button onClick={refetch}>Қайта юклаш</Button>
            </div>
          </div>
        ) : null}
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
          stickyHeader={true}
        />
        <div className="flex justify-center p-4">
          {loadingMore && (
            <Loader2 className="animate-spin h-6 w-6 text-[#635bff]" />
          )}
          {hasMore && !loadingMore && (
            <div ref={observerTarget} className="h-4 w-full" />
          )}
        </div>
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
        title="Ишончингиз комилми?"
        description="Иш бўлими ўчирилади. Бу амални қайтариб бўлмайди."
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default WorkCategoriesPage;
