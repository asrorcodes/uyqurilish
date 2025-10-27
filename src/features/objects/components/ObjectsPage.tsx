import { Plus, Trash2, Save, X, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTree } from "@/components/common/TreeTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useBuildings } from "../hooks/useBuildings";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { getBuildingSectionsByBuildingId } from "@/shared/common/buildingSectionApi";
import type { BuildingItem } from "../types/building";
import type { BuildingSection } from "@/types/buildSection";
import type { DataTableConfig } from "@/components/common/DataTable/types";

const ObjectsPage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  // const [selectAll, setSelectAll] = useState(false);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<BuildingItem>>>({});
  
  // Filter States
  const [searchText, setSearchText] = useState("");
  
  // Expandable Rows States
  const [buildingSections, setBuildingSections] = useState<Record<number, BuildingSection[]>>({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Hooks
  const {
    buildings,
    loading,
    error,
    metadata,
    createBuilding,
    updateBuilding,
    deleteBuilding,
    refetch,
  } = useBuildings({
    page,
    size,
    search: searchText.trim() || undefined,
  });

  const { moneyTypes } = useMoneyTypes();

  // ======================================
  // OPTIONS
  // ======================================

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  // const statusOptions = [
  //   { label: "Boshlanmagan", value: "NOT_STARTED" },
  //   { label: "Jarayonda", value: "IN_PROGRESS" },
  //   { label: "Yakunlangan", value: "COMPLETED" },
  //   { label: "To'xtatilgan", value: "SUSPENDED" },
  // ];

  // ======================================
  // HANDLERS
  // ======================================

  const handleAddNew = () => {
    const newId = Math.min(...buildings.map((b) => b.id), 0) - 1;
    const newBuilding: BuildingItem = {
      id: newId,
      name: "",
      contractNumber: "",
      startDate: "",
      endDate: "",
      totalAmount: 0,
      totalAmountMoney: "UZS",
      status: "NOT_STARTED",
      usedAmount: 0,
      usedAmountMoney: "UZS",
      difference: 0,
      completionPercent: 0,
      comment: null,
      imageUrl: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newBuilding }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success("Yangi qator qo'shildi", "Ma'lumotlarni to'ldiring va saqlang");
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof BuildingItem,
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
    const originalBuilding = buildings.find((b) => b.id === id);

    if (!editedData) {
      toast.error("Xatolik", "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalBuilding, ...editedData };

    // Validation
    if (!mergedData.name?.trim()) {
      toast.error("Xatolik", "Obyekt nomi majburiy");
      return;
    }

    if (!mergedData.contractNumber?.trim()) {
      toast.error("Xatolik", "Shartnoma raqami majburiy");
      return;
    }

    if (!mergedData.totalAmount || mergedData.totalAmount <= 0) {
      toast.error("Xatolik", "Umumiy summa musbat son bo'lishi kerak");
      return;
    }

    if (!mergedData.startDate) {
      toast.error("Xatolik", "Boshlanish sanasi majburiy");
      return;
    }

    if (!mergedData.endDate) {
      toast.error("Xatolik", "Tugash sanasi majburiy");
      return;
    }

    // Create or Update
    if (id < 0) {
      // New building
      const createData = {
        name: mergedData.name,
        status: mergedData.status,
        totalValue: mergedData.totalAmount,
        moneyTypeId: moneyTypes.find(m => m.code === mergedData.totalAmountMoney)?.id || 1,
        contractNumber: mergedData.contractNumber,
        startedDate: mergedData.startDate,
        endedDate: mergedData.endDate,
        lat: 0,
        lang: 0,
        comment: mergedData.comment || null,
      };

      const result = await createBuilding(createData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Obyekt qo'shildi");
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
      // Update existing building
      const updateData = {
        name: mergedData.name,
        status: mergedData.status,
        totalValue: mergedData.totalAmount,
        moneyTypeId: moneyTypes.find(m => m.code === mergedData.totalAmountMoney)?.id || 1,
        contractNumber: mergedData.contractNumber,
        startedDate: mergedData.startDate,
        endedDate: mergedData.endDate,
        lat: 0,
        lang: 0,
        comment: mergedData.comment || null,
      };

      const result = await updateBuilding(id, updateData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Obyekt yangilandi");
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
      const result = await deleteBuilding(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Obyekt o'chirildi`);
        setSelectedRows([]);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    } else if (deleteDialog.type === "multiple") {
      let successCount = 0;
      for (const id of selectedRows) {
        if (id > 0) {
          const result = await deleteBuilding(id);
          if (result.success) successCount++;
        }
      }

      if (successCount > 0) {
        toast.success("Muvaffaqiyatli", `${successCount} ta obyekt o'chirildi`);
        setSelectedRows([]);
        // setSelectAll(false);
      }
    }
    setDeleteDialog({ open: false, type: "single" });
  };

  // const handleSelectRow = (id: number | string) => {
  //   const numId = typeof id === "string" ? parseInt(id) : id;

  //   setSelectedRows((prev) =>
  //     prev.includes(numId)
  //       ? prev.filter((rowId) => rowId !== numId)
  //       : [...prev, numId]
  //   );
  // };

  // const handleSelectAll = (select: boolean) => {
  //   setSelectAll(select);
  //   setSelectedRows(select ? buildings.map((b) => b.id) : []);
  // };

  const handleRowEdit = (row: BuildingItem) => {
    // Agar qator allaqachon edit rejimida bo'lsa, hech narsa qilma
    if (modifiedRows.includes(row.id)) {
      return;
    }

    // Yangi qator bo'lsa, hech narsa qilma (allaqachon edit rejimida)
    if (row.id < 0) {
      return;
    }

    // Qatorni edit rejimiga o'tkazish
    setModifiedRows((prev) => [...prev, row.id]);
    
    // Original ma'lumotlarni editingData'ga qo'shish
    setEditingData((prev) => ({
      ...prev,
      [row.id]: { ...row },
    }));
  };

  // Toggle expand/collapse building sections
  const handleToggleExpand = async (buildingId: number | string) => {
    const numId = typeof buildingId === "string" ? parseInt(buildingId) : buildingId;
    
    // Agar sections allaqachon yuklangan bo'lsa, TreeTable o'zi expand/collapse qiladi
    // Agar sections yuklangan bo'lmasa, API'dan olamiz
    if (!buildingSections[numId]) {
      try {
        const response = await getBuildingSectionsByBuildingId(numId);
        setBuildingSections((prev) => ({
          ...prev,
          [numId]: response.data || [],
        }));
      } catch (error) {
        console.error("Error loading building sections:", error);
        toast.error("Xatolik", "Bo'limlarni yuklashda xatolik");
      }
    }
  };

  // Get display data with children (building sections)
  const displayData = buildings.map((building) => {
    const edited = editingData[building.id];
    const buildingData = edited ? { ...building, ...edited } : building;
    
    // Add children if sections were loaded (even if empty)
    const sections = buildingSections[building.id];
    if (sections !== undefined) {
      return {
        ...buildingData,
        children: sections.map(section => ({
          ...section,
          id: section.id,
          name: section.name,
          contractNumber: section.contractNumber,
          startDate: section.startDate,
          endDate: section.endDate,
          totalAmount: section.totalAmount,
          totalAmountMoney: section.totalAmountMoney,
          status: section.status as "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SUSPENDED",
          usedAmount: section.usedAmount,
          usedAmountMoney: section.usedAmountMoney,
          difference: section.difference,
          completionPercent: section.completionPercent,
          comment: section.comment,
          imageUrl: section.imageUrl,
          isResource: true, // ⭐ Sections uchun strelka ko'rinmasligi uchun
        }))
      };
    }
    
    return buildingData;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as BuildingItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<BuildingItem> = {
    columns: [
      {
        id: "name",
        label: "Obyekt nomi",
        accessor: "name",
        width: 15,
        editable: true,
        maxLength: 200,
      },
      {
        id: "contractNumber",
        label: "Shartnoma raqami",
        accessor: "contractNumber",
        width: 12,
        editable: true,
        maxLength: 100,
      },
      {
        id: "startDate",
        label: "Boshlanish",
        accessor: "startDate",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <Input
                type="date"
                value={editingData[row.id]?.startDate || value || ""}
                onChange={(e) => handleCellEdit(row.id, "startDate", e.target.value)}
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return <span>{value || "-"}</span>;
        },
      },
      {
        id: "endDate",
        label: "Tugash",
        accessor: "endDate",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <Input
                type="date"
                value={editingData[row.id]?.endDate || value || ""}
                onChange={(e) => handleCellEdit(row.id, "endDate", e.target.value)}
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return <span>{value || "-"}</span>;
        },
      },
      {
        id: "totalAmount",
        label: "Obyekt summasi",
        accessor: "totalAmount",
        width: 12,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <div className="flex gap-1">
                <Input
                  type="number"
                  value={editingData[row.id]?.totalAmount ?? value ?? 0}
                  onChange={(e) =>
                    handleCellEdit(row.id, "totalAmount", Number(e.target.value))
                  }
                  placeholder="Summa"
                  className="w-20 h-8 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
                <EditableCombobox
                  value={
                    moneyTypes.find(
                      (m) => m.code === (editingData[row.id]?.totalAmountMoney || row.totalAmountMoney)
                    )?.id.toString() || "1"
                  }
                  options={moneyTypeOptions}
                  onChange={(newValue) => {
                    const money = moneyTypes.find((m) => m.id === Number(newValue));
                    if (money) {
                      handleCellEdit(row.id, "totalAmountMoney", money.code);
                    }
                  }}
                  placeholder="Valyuta"
                  allowCustomValue={false}
                />
              </div>
            );
          }

          return (
            <span className="font-medium">
              {value ? value.toLocaleString() : "0"} {row.totalAmountMoney}
            </span>
          );
        },
      },
      {
        id: "usedAmount",
        label: "Ishlatilgan",
        accessor: "usedAmount",
        width: 10,
        render: (value, row) => (
          <span className="text-blue-600 font-medium">
            {value ? value.toLocaleString() : "0"} {row.usedAmountMoney}
          </span>
        ),
      },
      {
        id: "difference",
        label: "Qolgan",
        accessor: "difference",
        width: 10,
        render: (value, row) => (
          <span className="text-green-600 font-medium">
            {value ? value.toLocaleString() : "0"} {row.totalAmountMoney}
          </span>
        ),
      },
      {
        id: "completionPercent",
        label: "Foiz",
        accessor: "completionPercent",
        width: 8,
        render: (value) => (
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{ width: `${value || 0}%` }}
              />
            </div>
            <span className="text-xs font-medium">{value || 0}%</span>
          </div>
        ),
      },
      {
        id: "status",
        label: "Status",
        accessor: "status",
        width: 10,
        editable: true,
        render: (value) => {
          // const isEditing = modifiedRows.includes(row.id);

          // if (isEditing) {
          //   return (
          //     <select
          //       value={value || "NOT_STARTED"}
          //       onChange={(e) => handleCellEdit(row.id, "status", e.target.value)}
          //       className="w-full border rounded px-2 py-1 text-xs"
          //       onClick={(e) => e.stopPropagation()}
          //     >
          //       {statusOptions.map((opt) => (
          //         <option key={opt.value} value={opt.value}>
          //           {opt.label}
          //         </option>
          //       ))}
          //     </select>
          //   );
          // }

          const statusColors = {
            NOT_STARTED: "bg-gray-100 text-gray-700",
            IN_PROGRESS: "bg-blue-100 text-blue-700",
            COMPLETED: "bg-green-100 text-green-700",
            SUSPENDED: "bg-red-100 text-red-700",
          };

          const statusLabels = {
            NOT_STARTED: "Boshlanmagan",
            IN_PROGRESS: "Jarayonda",
            COMPLETED: "Yakunlangan",
            SUSPENDED: "To'xtatilgan",
          };

          return (
            <span
              className={`px-2 py-1 rounded text-xs font-medium ${
                statusColors[value as keyof typeof statusColors]
              }`}
            >
              {statusLabels[value as keyof typeof statusLabels]}
            </span>
          );
        },
      },
      {
        id: "comment",
        label: "Izoh",
        accessor: "comment",
        width: 10,
        editable: true,
        maxLength: 500,
      },
    ],
    actions: [
      {
        label: "Saqlash",
        icon: <Save size={16} />,
        variant: "default",
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Bekor qilish",
        icon: <X size={16} />,
        variant: "outline",
        onClick: (row) => handleCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} />,
        variant: "destructive",
        onClick: (row) => handleDeleteClick(row.id),
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    enableSelection: true,
    enablePagination: true,
    itemsPerPage: size,
    onRowClick: handleRowEdit,
  };

  // ======================================
  // RENDER
  // ======================================

  if (loading && buildings.length === 0) {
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
      {/* Navbar */}
      <div className="bg-white border-b shadow-sm py-3 px-4">
        <div className="flex justify-between items-center gap-3">
          {/* Left side - Search */}
          <div className="flex gap-2 items-center">
            {/* Search */}
            <div className="relative w-[400px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <Input
                placeholder="Қидириш..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>

          {/* Right side - Add Button */}
          <div className="flex items-center gap-3">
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

      {/* Stats and Actions Bar */}
      {(selectedRows.length > 0 || modifiedRows.length > 0) && (
        <div className="bg-white border-b shadow-sm py-3 px-4">
          <div className="flex justify-between items-center gap-4">
            <div className="flex gap-3">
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
            </div>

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
      )}

      {/* Table */}
      <DataTree
        data={allDisplayData}
        config={tableConfig}
        selectedRows={selectedRows}
        onCellEdit={handleCellEdit}
        onExpand={handleToggleExpand}
        modifiedRows={modifiedRows}
      />

      {/* Pagination */}
      {metadata.total > size && (
        <div className="bg-white border-t px-4 py-3 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {page * size + 1}-{Math.min((page + 1) * size, metadata.total)} /{" "}
            {metadata.total}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              Oldingi
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={(page + 1) * size >= metadata.total}
            >
              Keyingi
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description={
          deleteDialog.type === "single"
            ? `Obyekt o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
            : `${selectedRows.length} ta obyekt o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
        }
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default ObjectsPage;