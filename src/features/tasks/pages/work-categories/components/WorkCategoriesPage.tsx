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
import { useWorkCategories } from "../hooks/useWorkCategories";
import type { WorkCategoryItem, WorkCategoryUpdateRequest } from "../types/workCategory";
import type { DataTableConfig } from "@/components/common/DataTable/types";

const WorkCategoriesPage = () => {
  const toast = useAppToast();

  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    searchQuery: string;
    page: number;
    size: number;
  } => {
    try {
      const saved = localStorage.getItem("work-categories-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchQuery: parsed.searchQuery || "",
          page: parsed.page ? Number(parsed.page) : 0,
          size: parsed.size ? Number(parsed.size) : 10,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    return {
      searchQuery: "",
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

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchQuery,
        page,
        size,
      };
      localStorage.setItem("work-categories-page-filters", JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchQuery, page, size]);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<WorkCategoryItem>>>({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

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
  });

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = () => {
    const newId = Math.min(...workCategories.map((wc) => wc.id), 0) - 1;
    const newWorkCategory: WorkCategoryItem = {
      id: newId,
      name: "",
      createdAt: new Date().toISOString(),
      comment: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newWorkCategory }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success("Yangi qator qo'shildi", "Ma'lumotlarni to'ldiring va saqlang");
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof WorkCategoryItem,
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
    const originalWorkCategory = workCategories.find((wc) => wc.id === id);

    if (!editedData) {
      toast.error("Xatolik", "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalWorkCategory, ...editedData };

    // Validation
    if (!mergedData.name?.trim()) {
      toast.error("Xatolik", "Bo'lim nomi majburiy");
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
        toast.success("Muvaffaqiyatli", "Ish bo'limi qo'shildi");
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
      // Update existing work category
      const updateData: WorkCategoryUpdateRequest = {
        name: mergedData.name,
        comment: mergedData.comment || undefined,
      };

      const result = await updateWorkCategory(id, updateData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Ish bo'limi yangilandi");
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
      const result = await deleteWorkCategory(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Ish bo'limi o'chirildi`);
        setSelectedRows([]);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    } else if (deleteDialog.type === "multiple") {
      let successCount = 0;
      for (const id of selectedRows) {
        if (id > 0) {
          const result = await deleteWorkCategory(id);
          if (result.success) successCount++;
        }
      }

      if (successCount > 0) {
        toast.success("Muvaffaqiyatli", `${successCount} ta ish bo'limi o'chirildi`);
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
    setSelectedRows(select ? workCategories.map((wc) => wc.id) : []);
  };

  const handleRowClick = (row: WorkCategoryItem) => {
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
  const displayData = workCategories.map((workCategory) => {
    const edited = editingData[workCategory.id];
    return edited ? { ...workCategory, ...edited } : workCategory;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as WorkCategoryItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<WorkCategoryItem> = {
    columns: [
      {
        id: "name",
        label: "Бўлим номи",
        accessor: "name",
        width: 30,
        editable: true,
        maxLength: 500,
      },
      {
        id: "createdAt",
        label: "Яратилган сана",
        accessor: "createdAt",
        width: 20,
        render: (value) => {
          if (!value) return "-";
          const date = new Date(value);
          return (
            <span className="text-xs text-gray-600">
              {date.toLocaleDateString("uz-UZ")} {date.toLocaleTimeString("uz-UZ", { hour: '2-digit', minute: '2-digit' })}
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
    <div className="w-full bg-white">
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

          <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
            <Link to={"/tasks/work-types"} className="flex items-center font-bold">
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
      <div className="bg-white border-b shadow-sm py-3 px-4">
        {/* Filters Row */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative w-[300px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                type="text"
                placeholder="Қидириш..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full"
              />
            </div>

            {/* Add Button */}
            <Button onClick={handleAddNew} className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5348e8] text-white">
              <Plus size={16} />
              Янги бўлим қўшиш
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
        storageKey="work-categories-table-widths"
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description={
          deleteDialog.type === "single"
            ? `Ish bo'limi o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
            : `${selectedRows.length} ta ish bo'limi o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
        }
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default WorkCategoriesPage;

