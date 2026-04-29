import {
  Plus,
  Trash2,
  Save,
  X,
  Search,
  Settings2,
  Loader2,
} from "lucide-react";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/common/data-table";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useAppToast } from "@/components/common/toast";
import { EditableCombobox } from "@/components/common/editable-combobox";
import { useWorkTypes, useUnits, useCategories } from "../hooks/useWorkTypes";
import { useWorkTypeColumns } from "../hooks/useWorkTypeColumns";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import type {
  WorkTypeCreateRequest,
  WorkTypeItem,
  WorkTypeUpdateRequest,
} from "../types/workType";
import type { DataTableConfig } from "@/components/common/data-table/types";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useDebounce } from "@/hooks/useDebounce";

const WorkTypesPage = () => {
  const toast = useAppToast();

  // States
  const size = 20;
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  const [filterCategoryId, setFilterCategoryId] = useState<number | undefined>(
    undefined,
  );
  const [filterUnitIds, setFilterUnitIds] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<WorkTypeItem>>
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
    workTypes,
    loading,
    loadingMore,
    hasMore,
    fetchNextPage,
    error,
    createWorkType,
    updateWorkType,
    deleteWorkType,
    refetch,
  } = useWorkTypes({
    size,
    type: "WORK",
    categoryId: filterCategoryId,
    unitIds: filterUnitIds.length > 0 ? filterUnitIds : undefined,
    search: debouncedSearchQuery || undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  const { units } = useUnits("WORK");
  const { categories } = useCategories();

  // ======================================
  // Infinite Scroll Observer
  // ======================================

  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, fetchNextPage]);

  // ======================================
  // OPTIONS
  // ======================================

  const unitOptions = useMemo(
    () =>
      units.map((u) => ({
        label: `${u.code}${u.name ? ` - ${u.name}` : ""}`,
        value: u.code,
      })),
    [units],
  );

  const unitFilterOptions = useMemo(
    () =>
      units.map((u) => ({
        label: `${u.code}${u.name ? ` - ${u.name}` : ""}`,
        value: String(u.id),
      })),
    [units],
  );

  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        label: c.name,
        value: c.name,
      })),
    [categories],
  );

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = useCallback(() => {
    const newId = Math.min(...workTypes.map((wt) => wt.id), 0) - 1;
    const newWorkType: WorkTypeItem = {
      id: newId,
      name: "",
      code: "",
      category: "",
      category_id: 0,
      unit: "",
      unitCode: "",
      unit_id: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setEditingData((prev) => ({ ...prev, [newId]: newWorkType }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success("Янги қатор қўшилди", "Маълумотларни тўлдиринг ва сақланг");
  }, [workTypes, toast]);

  //   const handleCellEdit = useCallback(
  //     (id: number | string, field: keyof WorkTypeItem, value: any) => {
  //       const numId = typeof id === 'string' ? parseInt(id) : id;

  //       setEditingData((prev) => ({
  //         ...prev,
  //         [numId]: {
  //           ...(prev[numId] || {}),
  //           [field]: value,
  //         },
  //       }));

  //       if (!modifiedRows.includes(numId)) {
  //         setModifiedRows((prev) => [...prev, numId]);
  //       }
  //     },
  //     [modifiedRows]
  //   );

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof WorkTypeItem, value: any) => {
      const numId = typeof id === "string" ? parseInt(id) : id;

      setEditingData((prev) => ({
        ...prev,
        [numId]: {
          ...(prev[numId] || {}),
          [field]: value,
        },
      }));

      setModifiedRows((prev) => {
        if (prev.includes(numId)) {
          return prev;
        }
        return [...prev, numId];
      });
    },
    [], // ✅ Bo'sh dependency
  );

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalWorkType = workTypes.find((wt) => wt.id === id);

      if (!editedData) {
        toast.error("Хатолик", "Ўзгаришлар топилмади");
        return;
      }

      const mergedData = { ...originalWorkType, ...editedData };

      // Validation
      if (!mergedData.name?.trim()) {
        toast.error("Хатолик", "Иш тури номи мажбурий");
        return;
      }

      if (!mergedData.code?.trim()) {
        toast.error("Хатолик", "Код мажбурий");
        return;
      }

      if (!mergedData.category) {
        toast.error("Хатолик", "Категорияни танланг");
        return;
      }

      if (!mergedData.unitCode) {
        toast.error("Хатолик", "Ўлчов бирлигини танланг");
        return;
      }

      // Create or Update
      if (id < 0) {
        // New work type
        const createData = {
          name: mergedData.name,
          code: mergedData.code,
          category: mergedData.category,
          unit: mergedData.unitCode,
          type: "WORK",
        };

        const result = await createWorkType(
          createData as WorkTypeCreateRequest,
        );
        if (result.success) {
          toast.success("Муваффақиятли", "Иш тури қўшилди");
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
        // Update existing work type
        const updateData = {
          name: mergedData.name,
          code: mergedData.code,
          category: mergedData.category,
          unit: mergedData.unitCode,
          type: "WORK",
        };

        const result = await updateWorkType(
          id,
          updateData as WorkTypeUpdateRequest,
        );
        if (result.success) {
          toast.success("Муваффақиятли", "Иш тури янгиланди");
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
    },
    [editingData, workTypes, createWorkType, updateWorkType, toast],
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
      const result = await deleteWorkType(deleteDialog.id);
      if (result.success) {
        toast.success("Муваффақиятли", "Иш тури ўчирилди");
      } else {
        toast.error("Хатолик", result.error || "Ўчиришда хатолик");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog.id, deleteWorkType, toast]);

  //   const handleRowClick = useCallback(
  //     (row: WorkTypeItem) => {
  //       // Agar row allaqachon edit mode'da bo'lsa, hech narsa qilma
  //       if (modifiedRows.includes(row.id)) {
  //         return;
  //       }

  //       // Agar yangi qator bo'lsa (id < 0), hech narsa qilma
  //       if (row.id < 0) {
  //         return;
  //       }

  //       // Qatorni edit mode'ga o'tkazish
  //       setEditingData((prev) => ({
  //         ...prev,
  //         [row.id]: { ...row },
  //       }));
  //       setModifiedRows((prev) => [...prev, row.id]);
  //     },
  //     [modifiedRows]
  //   );

  const handleRowClick = useCallback((row: WorkTypeItem) => {
    // Agar bu qator allaqachon edit mode'da bo'lsa, hech narsa qilma
    setModifiedRows((prev) => {
      if (prev.length === 1 && prev[0] === row.id) {
        return prev; // Allaqachon faqat shu qator tahrirlanyapti
      }
      return [row.id]; // ✅ Faqat shu qatorni qoldirish
    });

    setEditingData((prev) => {
      // Agar qatorda o'zgarishlar bo'lmasa, asl ma'lumotni ol
      const existingData = prev[row.id];

      // Agar o'zgarishlar mavjud bo'lsa, ularni saqlab qol
      // Aks holda, asl qator ma'lumotini yuklash
      return {
        [row.id]: existingData || { ...row },
      };
    });
  }, []);

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
    },
    [],
  );

  // Get display data
  const displayData = useMemo(
    () =>
      workTypes.map((workType) => {
        const edited = editingData[workType.id];
        return edited ? { ...workType, ...edited } : workType;
      }),
    [workTypes, editingData],
  );

  const newRows = useMemo(
    () =>
      Object.entries(editingData)
        .filter(([id]) => Number(id) < 0)
        .map(([id, data]) => ({ id: Number(id), ...data }) as WorkTypeItem),
    [editingData],
  );

  const allDisplayData = useMemo(
    () => [...newRows, ...displayData],
    [newRows, displayData],
  );

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<WorkTypeItem> = useMemo(
    () => ({
      columns: [
        {
          id: "name",
          label: "Иш тури номи",
          accessor: "name",
          width: 20,
          editable: true,
          maxLength: 500,
          sortable: true,
        },
        {
          id: "code",
          label: "Код",
          accessor: "code",
          width: 15,
          editable: true,
          maxLength: 100,
          sortable: true,
        },
        {
          id: "unitCode",
          label: "Ўлчов бирлиги",
          accessor: "unitCode",
          width: 15,
          editable: true,
          sortable: false,
          render: (value, row) => {
            const isEditing = modifiedRows.includes(row.id);

            if (isEditing) {
              return (
                <EditableCombobox
                  value={editingData[row.id]?.unitCode || ""}
                  options={unitOptions}
                  onChange={(newValue) => {
                    const unit = units.find((u) => u.code === newValue);
                    if (unit) {
                      handleCellEdit(row.id, "unitCode", unit.code);
                    } else {
                      // Yangi birlik kodini to'g'ridan-to'g'ri saqlash
                      handleCellEdit(row.id, "unitCode", newValue);
                    }
                  }}
                  placeholder="Ўлчов бирлиги танланг"
                  searchPlaceholder="Қидириш..."
                  allowCustomValue={true}
                />
              );
            }

            return (
              <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                {value || "-"}
              </span>
            );
          },
        },
        {
          id: "createdAt",
          label: "Яратилган",
          accessor: "createdAt",
          width: 15,
          sortable: true,
          render: (value) => {
            if (!value) return "-";
            const date = new Date(value);
            return (
              <span className="text-xs text-gray-600">
                {date.toLocaleDateString("uz-UZ")}
              </span>
            );
          },
        },
        {
          id: "updatedAt",
          label: "Ўзгартирилган",
          accessor: "updatedAt",
          width: 15,
          sortable: true,
          render: (value) => {
            if (!value) return "-";
            const date = new Date(value);
            return (
              <span className="text-xs text-gray-600">
                {date.toLocaleDateString("uz-UZ")}
              </span>
            );
          },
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
      editingData,
      categoryOptions,
      unitOptions,
      unitFilterOptions,
      categories,
      units,
      handleCellEdit,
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
  } = useWorkTypeColumns(tableConfig.columns);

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
        className="flex-shrink-0 sticky top-0 z-10 bg-white border-b shadow-sm py-3 px-4"
      >
        {/* Filters Row */}
        <div className="grid grid-cols-7 items-center gap-2">
          {/* Search Input */}
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              type="text"
              placeholder="Иш тури ёки булим буйича қидириш..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full"
            />
          </div>

          {/* Category Filter */}
          <Select
            value={filterCategoryId ? String(filterCategoryId) : "all"}
            onValueChange={(value) => {
              setFilterCategoryId(value === "all" ? undefined : Number(value));
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Категориялар" />
            </SelectTrigger>
            <SelectContent className="max-h-[400px] overflow-y-auto">
              <SelectItem value="all">Категориялар</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Unit Filter */}
          <MultiSelectEditableCombobox
            values={filterUnitIds.map(String)}
            options={unitFilterOptions}
            onChange={(values) => {
              setFilterUnitIds(values.map(Number));
            }}
            placeholder="Барча бирлик"
            searchPlaceholder="Бирлик қидириш..."
            allowCustomValue={false}
          />

          {/* Add Button */}
          <Button
            onClick={handleAddNew}
            className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white"
          >
            <Plus size={16} />
            Янги иш тури
          </Button>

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

      {/* Table */}
      <div
        className="overflow-y-auto overflow-x-hidden flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <div className="overflow-auto border rounded-md h-full relative">
          {loading && workTypes.length === 0 ? (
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
            storageKey="work-types-table-widths"
            visibleColumns={
              visibleColumns.length > 0 ? visibleColumns : undefined
            }
            columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
            onVisibleColumnsChange={onVisibleColumnsChange}
            onColumnOrderChange={onColumnOrderChange}
            currentSorts={sorts}
            stickyHeader={true}
          />
          {hasMore && (
            <div
              ref={observerRef}
              className="flex items-center justify-center py-4 min-h-[60px]"
            >
              {loadingMore && (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                  <span className="text-sm text-gray-600">Юкланмоқда...</span>
                </div>
              )}
            </div>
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
          storageKey="work-types-table-columns"
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description="Ish turi o'chiriladi. Bu amalni qaytarib bo'lmaydi."
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default WorkTypesPage;
