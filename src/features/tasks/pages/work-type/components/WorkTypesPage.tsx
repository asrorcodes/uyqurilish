import { Plus, Trash2, Save, X, Search, ChevronLeft, ChevronRight, ClipboardList, CalendarCheck, ListChecks, Building2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useWorkTypes, useUnits, useCategories } from "../hooks/useWorkTypes";
import type { WorkTypeItem } from "../types/workType";
import type { DataTableConfig } from "@/components/common/DataTable/types";

const WorkTypesPage = () => {
  const toast = useAppToast();

  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    searchQuery: string;
    filterCategoryId: number | undefined;
    filterUnitId: number | undefined;
    page: number;
    size: number;
  } => {
    try {
      const saved = localStorage.getItem("work-types-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchQuery: parsed.searchQuery || "",
          filterCategoryId: parsed.filterCategoryId ? Number(parsed.filterCategoryId) : undefined,
          filterUnitId: parsed.filterUnitId ? Number(parsed.filterUnitId) : undefined,
          page: parsed.page ? Number(parsed.page) : 0,
          size: parsed.size ? Number(parsed.size) : 10,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    return {
      searchQuery: "",
      filterCategoryId: undefined,
      filterUnitId: undefined,
      page: 0,
      size: 10,
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();

  // States
  const [page, setPage] = useState(initialFilters.page);
  const [size, setSize] = useState(initialFilters.size);
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [filterCategoryId, setFilterCategoryId] = useState<number | undefined>(initialFilters.filterCategoryId);
  const [filterUnitId, setFilterUnitId] = useState<number | undefined>(initialFilters.filterUnitId);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchQuery,
        filterCategoryId,
        filterUnitId,
        page,
        size,
      };
      localStorage.setItem("work-types-page-filters", JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchQuery, filterCategoryId, filterUnitId, page, size]);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<WorkTypeItem>>>({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Hooks
  const {
    workTypes,
    loading,
    error,
    metadata,
    createWorkType,
    updateWorkType,
    deleteWorkType,
    refetch,
  } = useWorkTypes({
    page,
    size,
    type: "WORK",
    categoryId: filterCategoryId,
    unitId: filterUnitId,
    search: searchQuery || undefined,
  });

  const { units } = useUnits();
  const { categories } = useCategories();

  // ======================================
  // OPTIONS
  // ======================================

  const unitOptions = units.map((u) => ({
    label: `${u.code}${u.name ? ` - ${u.name}` : ""}`,
    value: u.code, // Code'ni to'g'ridan-to'g'ri value sifatida
  }));

  const categoryOptions = categories.map((c) => ({
    label: c.name,
    value: c.name, // Name'ni to'g'ridan-to'g'ri value sifatida
  }));

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = () => {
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
    toast.success("Yangi qator qo'shildi", "Ma'lumotlarni to'ldiring va saqlang");
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof WorkTypeItem,
    value: any
  ) => {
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
  };

  const handleSaveRow = async (id: number) => {
    const editedData = editingData[id];
    const originalWorkType = workTypes.find((wt) => wt.id === id);

    if (!editedData) {
      toast.error("Xatolik", "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalWorkType, ...editedData };

    // Validation
    if (!mergedData.name?.trim()) {
      toast.error("Xatolik", "Ish turi nomi majburiy");
      return;
    }

    if (!mergedData.code?.trim()) {
      toast.error("Xatolik", "Kod majburiy");
      return;
    }

    if (!mergedData.category_id || mergedData.category_id === 0) {
      toast.error("Xatolik", "Kategoriya tanlang");
      return;
    }

    if (!mergedData.unit_id || mergedData.unit_id === 0) {
      toast.error("Xatolik", "O'lchov birligi tanlang");
      return;
    }

    // Create or Update
    if (id < 0) {
      // New work type
      const createData = {
        name: mergedData.name,
        code: mergedData.code,
        category_id: mergedData.category_id,
        unit_id: mergedData.unit_id,
      };

      const result = await createWorkType(createData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Ish turi qo'shildi");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error("Xatolik", result.error || "Qo'shishda xatolik");
      }
    } else {
      // Update existing work type
      const updateData = {
        name: mergedData.name,
        code: mergedData.code,
        category_id: mergedData.category_id,
        unit_id: mergedData.unit_id,
      };

      const result = await updateWorkType(id, updateData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Ish turi yangilandi");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error("Xatolik", result.error || "Yangilashda xatolik");
      }
    }
  };

  const handleCancelEdit = (id: number) => {
    setEditingData((prev) => {
      const newData = { ...prev };
      delete newData[id];
      return newData;
    });
    setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));

    if (id < 0) {
      refetch();
    }
  };

  const handleDeleteClick = (id: number) => {
    if (id < 0) {
      handleCancelEdit(id);
      toast.success("O'chirildi", "Yangi qator bekor qilindi");
      return;
    }
    setDeleteDialog({ open: true, type: "single", id });
  };

  const handleDeleteSelectedClick = () => {
    if (selectedRows.length === 0) {
      toast.error("Xatolik", "Hech narsa tanlanmagan");
      return;
    }
    setDeleteDialog({ open: true, type: "multiple" });
  };

  const confirmDelete = async () => {
    if (deleteDialog.type === "single" && deleteDialog.id) {
      const result = await deleteWorkType(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Ish turi o'chirildi`);
        setSelectedRows([]);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    } else if (deleteDialog.type === "multiple") {
      let successCount = 0;
      for (const id of selectedRows) {
        if (id > 0) {
          const result = await deleteWorkType(id);
          if (result.success) successCount++;
        }
      }

      if (successCount > 0) {
        toast.success("Muvaffaqiyatli", `${successCount} ta ish turi o'chirildi`);
        setSelectedRows([]);
        setSelectAll(false);
      }
    }
    setDeleteDialog({ open: false, type: "single" });
  };

  const handleSelectRow = (id: number | string) => {
    const numId = typeof id === "string" ? parseInt(id) : id;

    setSelectedRows((prev) =>
      prev.includes(numId)
        ? prev.filter((rowId) => rowId !== numId)
        : [...prev, numId]
    );
  };

  const handleSelectAll = (select: boolean) => {
    setSelectAll(select);
    setSelectedRows(select ? workTypes.map((wt) => wt.id) : []);
  };

  const handleRowClick = (row: WorkTypeItem) => {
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
  };

  // Get display data
  const displayData = workTypes.map((workType) => {
    const edited = editingData[workType.id];
    return edited ? { ...workType, ...edited } : workType;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as WorkTypeItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<WorkTypeItem> = {
    columns: [
      {
        id: "name",
        label: "Иш тури номи",
        accessor: "name",
        width: 20,
        editable: true,
        maxLength: 500,
      },
      {
        id: "code",
        label: "Код",
        accessor: "code",
        width: 15,
        editable: true,
        maxLength: 100,
      },
      {
        id: "category",
        label: "Категория",
        accessor: "category",
        width: 15,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <EditableCombobox
                value={String(editingData[row.id]?.category || row.category || "")}
                options={categoryOptions}
                onChange={(newValue) => {
                  const category = categories.find((c) => c.name === newValue);
                  if (category) {
                    handleCellEdit(row.id, "category_id", category.id);
                    handleCellEdit(row.id, "category", category.name);
                  } else {
                    // Yangi kategoriya nomini to'g'ridan-to'g'ri saqlash
                    handleCellEdit(row.id, "category", newValue);
                  }
                }}
                placeholder="Категория танланг"
                searchPlaceholder="Категория қидириш..."
                allowCustomValue={true}
              />
            );
          }

          return (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
              {value || "-"}
            </span>
          );
        },
      },
      {
        id: "unitCode",
        label: "Ўлчов бирлиги",
        accessor: "unitCode",
        width: 15,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <EditableCombobox
                value={String(editingData[row.id]?.unitCode || row.unitCode || "")}
                options={unitOptions}
                onChange={(newValue) => {
                  const unit = units.find((u) => u.code === newValue);
                  if (unit) {
                    handleCellEdit(row.id, "unit_id", unit.id);
                    handleCellEdit(row.id, "unitCode", unit.code);
                    handleCellEdit(row.id, "unit", unit.name);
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
        label: "Saqlash",
        icon: <Save size={16} className="text-green-600" />,
        variant: "default",
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Bekor qilish",
        icon: <X size={16} className="text-red-600" />,
        variant: "outline",
        onClick: (row) => handleCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: "destructive",
        onClick: (row) => handleDeleteClick(row.id),
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    enableSelection: true,
    enablePagination: true,
    itemsPerPage: size,
    onRowClick: handleRowClick,
  };

  // ======================================
  // RENDER
  // ======================================

  if (loading && workTypes.length === 0) {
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
    <div className="w-full">
      <div className="w-fit ms-4 mt-4 bg-white rounded-lg shadow-sm border p-2">
          <div className="flex space-x-4 bg-white rounded-md w-fit">
            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link to={"/tasks/works"} className="flex items-center font-bold">
                <ClipboardList size={18} />
                Ишлар
              </Link>
            </button>

            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link to={"/tasks/work-plan"} className="flex items-center font-bold">
                <CalendarCheck size={18} />
                Ишлар режаси
              </Link>
            </button>

            <button className="flex items-center gap-2 py-1 px-5 text-white font-bold bg-blue-600 rounded-md">
              <ListChecks size={18} />
              Иш турлари рўйхати
            </button>

            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link to={"/tasks/work-categories"} className="flex items-center font-bold">
                <Building2 size={18} />
                Иш бўлимлари
              </Link>
            </button>
          </div>
        </div>

      {/* Navbar */}
      <div className="bg-white border-b shadow-sm py-3 px-4">
        {/* Filters Row */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative w-[300px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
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
                setPage(0);
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Барча бўлимлар" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Барча бўлимлар</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={String(category.id)}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Unit Filter */}
            <Select
              value={filterUnitId ? String(filterUnitId) : "all"}
              onValueChange={(value) => {
                setFilterUnitId(value === "all" ? undefined : Number(value));
                setPage(0);
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Барча бирлик" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Барча бирлик</SelectItem>
                {units.map((unit) => (
                  <SelectItem key={unit.id} value={String(unit.id)}>
                    {unit.code}{unit.name ? ` - ${unit.name}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Add Button */}
            <Button onClick={handleAddNew} className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white">
              <Plus size={16} />
              Янги иш тури
            </Button>
          </div>

          {/* Pagination */}
          <div className="flex items-center gap-3">
            {/* Range Info */}
            <div className="text-sm text-gray-600">
              {page * size + 1}-{Math.min((page + 1) * size, metadata.total)} / {metadata.total}
            </div>

            {/* Page Size Selector */}
            <Select
              value={String(size)}
              onValueChange={(value) => {
                setSize(Number(value));
                setPage(0);
              }}
            >
              <SelectTrigger className="w-[70px] h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>

            {/* Navigation Buttons */}
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                <ChevronLeft size={16} />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setPage((p) => p + 1)}
                disabled={(page + 1) * size >= metadata.total}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        </div>

        {/* Actions Row */}
        <div className="flex items-center gap-3">
          {selectedRows.length > 0 && (
            <Button
              variant="destructive"
              onClick={handleDeleteSelectedClick}
              className="flex items-center gap-2"
            >
              <Trash2 size={16} />
              O'chirish ({selectedRows.length})
            </Button>
          )}

          {modifiedRows.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-yellow-100 text-yellow-800 rounded text-sm font-medium">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
              {modifiedRows.length} ta o'zgartirilgan
            </div>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      {/* <div className="bg-gray-50 border-b px-4 py-2 flex items-center gap-4 text-sm">
        <span className="text-gray-600">
          Jami: <span className="font-semibold text-gray-900">{metadata.total}</span>
        </span>
        {selectedRows.length > 0 && (
          <span className="text-blue-600">
            Tanlangan: <span className="font-semibold">{selectedRows.length}</span>
          </span>
        )}
      </div> */}

      {/* Table */}
      <DataTable
        data={allDisplayData}
        config={tableConfig}
        selectedRows={selectedRows}
        onSelectRow={handleSelectRow}
        onSelectAll={handleSelectAll}
        selectAll={selectAll}
        onCellEdit={handleCellEdit}
        modifiedRows={modifiedRows}
        storageKey="work-types-table-widths"
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description={
          deleteDialog.type === "single"
            ? `Ish turi o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
            : `${selectedRows.length} ta ish turi o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
        }
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default WorkTypesPage;