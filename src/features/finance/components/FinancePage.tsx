import { Plus, Trash2, Save, X, Search, Calendar as CalendarIcon, ChevronDown, ArrowUp, ArrowDown, Paperclip } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useTransactions, useTags } from "../hooks/useFinance";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import type { 
  TransactionItem, 
  TransactionCreateRequest,
  TransactionUpdateRequest,
  TagItem 
} from "../types/index";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const FinancePage = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<TransactionItem>>
  >({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Filter States
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string | null>(null);
  const [filterMoneyTypeId, setFilterMoneyTypeId] = useState<number | null>(null);
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(null);
  const [filterUserId, setFilterUserId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterFrom, setFilterFrom] = useState<string>("");
  const [filterTo, setFilterTo] = useState<string>("");
  const [filterTagId, setFilterTagId] = useState<number | null>(null);

  // Hooks
  const {
    transactions,
    loading,
    error,
    metadata,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    refetch,
  } = useTransactions({
    page,
    size,
    search: search.trim() || undefined,
    type: filterType as "INCOME" | "EXPENSE" | null,
    moneyTypeId: filterMoneyTypeId,
    buildingId: filterBuildingId,
    userId: filterUserId,
    status: filterStatus as "ACCEPTED" | "PENDING" | "REJECTED" | null,
    from: filterFrom || undefined,
    to: filterTo || undefined,
  });

  const { buildings } = useBuildings();
  const { moneyTypes } = useMoneyTypes();
  const { employees } = useEmployees({ page: 0, size: 1000 });
  const { tags } = useTags();

  // ======================================
  // OPTIONS for EditableCombobox
  // ======================================

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  // ======================================
  // HANDLERS
  // ======================================

  // Special handler for tags (multi-select)
  const handleTagToggle = (id: number, tagId: number) => {
    const currentData =
      editingData[id] || transactions.find((t) => t.id === id) || {};
    const currentTags = currentData.tags || [];

    const tagExists = currentTags.find((t: TagItem) => t.id === tagId);

    if (tagExists) {
      // Remove tag
      const newTags = currentTags.filter((t: TagItem) => t.id !== tagId);
      handleCellEdit(id, "tags", newTags);
    } else {
      // Add tag
      const tagToAdd = tags.find((t) => t.id === tagId);
      if (tagToAdd) {
        const newTags = [...currentTags, tagToAdd];
        handleCellEdit(id, "tags", newTags);
      }
    }
  };

  const handleAddNew = () => {
    const newId = Math.min(...transactions.map((t) => t.id), 0) - 1;
    const newTransaction: TransactionItem = {
      id: newId,
      type: "INCOME",
      date: new Date().toISOString(),
      comment: null,
      amount: 0,
      moneyType: "UZS",
      moneyTypeId: 1,
      tags: [],
      userName: "",
      userId: 0,
      buildingName: "",
      buildingId: 0,
      status: "PENDING",
      files: [],
    };

    setEditingData((prev) => ({ ...prev, [newId]: newTransaction }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success(
      "Yangi qator qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof TransactionItem,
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
    const originalTransaction = transactions.find((t) => t.id === id);

    if (!editedData) {
      toast.error("Xatolik", "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalTransaction, ...editedData };

    // Validation
    if (!mergedData.type) {
      toast.error("Xatolik", "Turi majburiy");
      return;
    }

    if (!mergedData.date) {
      toast.error("Xatolik", "Sana majburiy");
      return;
    }

    if (!mergedData.amount || mergedData.amount <= 0) {
      toast.error("Xatolik", "Summa musbat son bo'lishi kerak");
      return;
    }

    if (!mergedData.moneyTypeId) {
      toast.error("Xatolik", "Valyuta tanlanishi shart");
      return;
    }

    if (!mergedData.buildingId) {
      toast.error("Xatolik", "Bino tanlanishi shart");
      return;
    }

    if (!mergedData.userId) {
      toast.error("Xatolik", "Mas'ul tanlanishi shart");
      return;
    }

    // Create or Update
    if (id < 0) {
      // New transaction
      const createData: TransactionCreateRequest = {
        type: mergedData.type,
        date: mergedData.date,
        comment: mergedData.comment || null,
        amount: mergedData.amount,
        moneyTypeId: mergedData.moneyTypeId!,
        tags: mergedData.tags || [],
        userId: mergedData.userId!,
        buildingId: mergedData.buildingId!,
        status: mergedData.status || "PENDING",
      };

      const result = await createTransaction(createData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Transaction qo'shildi");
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
      // Update existing transaction
      const updateData: TransactionUpdateRequest = {
        type: mergedData.type,
        date: mergedData.date,
        comment: mergedData.comment || null,
        amount: mergedData.amount,
        moneyTypeId: mergedData.moneyTypeId!,
        tags: mergedData.tags || [],
        userId: mergedData.userId!,
        buildingId: mergedData.buildingId!,
        status: mergedData.status || "PENDING",
      };

      const result = await updateTransaction(id, updateData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Transaction yangilandi");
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
      const result = await deleteTransaction(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Transaction o'chirildi`);
        setSelectedRows([]);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    } else if (deleteDialog.type === "multiple") {
      let successCount = 0;
      for (const id of selectedRows) {
        if (id > 0) {
          const result = await deleteTransaction(id);
          if (result.success) successCount++;
        }
      }

      if (successCount > 0) {
        toast.success("Muvaffaqiyatli", `${successCount} ta transaction o'chirildi`);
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
    setSelectedRows(select ? transactions.map((t) => t.id) : []);
  };

  const handleRowEdit = (row: TransactionItem) => {
    if (modifiedRows.includes(row.id)) {
      return;
    }

    if (row.id < 0) {
      return;
    }

    setModifiedRows((prev) => [...prev, row.id]);
    setEditingData((prev) => ({
      ...prev,
      [row.id]: { ...row },
    }));
  };

  // Get display data
  const displayData = transactions.map((transaction) => {
    const edited = editingData[transaction.id];
    return edited ? { ...transaction, ...edited } : transaction;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as TransactionItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<TransactionItem> = {
    columns: [
      {
        id: "type",
        label: "Type",
        accessor: "type",
        width: 5,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || "INCOME"}
                onChange={(e) =>
                  handleCellEdit(row.id, "type", e.target.value)
                }
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="INCOME">Kirim</option>
                <option value="EXPENSE">Chiqim</option>
              </select>
            );
          }

          return (
            <div className="flex items-center justify-center">
              {value === "INCOME" ? (
                <ArrowUp className="w-5 h-5 text-green-600" />
              ) : (
                <ArrowDown className="w-5 h-5 text-red-600" />
              )}
            </div>
          );
        },
      },
      {
        id: "date",
        label: "Date & Time",
        accessor: "date",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            const dateValue = value ? new Date(value).toISOString().slice(0, 16) : "";
            return (
              <Input
                type="datetime-local"
                value={dateValue}
                onChange={(e) =>
                  handleCellEdit(row.id, "date", new Date(e.target.value).toISOString())
                }
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          if (!value) return <span className="text-gray-400">-</span>;
          
          const date = new Date(value);
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const month = months[date.getMonth()];
          const day = date.getDate();
          const hours = String(date.getHours()).padStart(2, '0');
          const minutes = String(date.getMinutes()).padStart(2, '0');
          
          return (
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">{month} {day}</span>
              <span className="text-xs text-gray-400">{hours}:{minutes}</span>
            </div>
          );
        },
      },
      {
        id: "comment",
        label: "Comment",
        accessor: "comment",
        width: 15,
        editable: true,
        maxLength: 500,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <Input
                value={editingData[row.id]?.comment ?? value ?? ""}
                onChange={(e) =>
                  handleCellEdit(row.id, "comment", e.target.value)
                }
                placeholder="Izoh"
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span className="text-sm text-gray-700" title={value || ""}>
              {value || <span className="text-gray-400 italic">-</span>}
            </span>
          );
        },
      },
      {
        id: "amount",
        label: "Amount*",
        accessor: "amount",
        width: 12,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  value={editingData[row.id]?.amount ?? value ?? 0}
                  onChange={(e) =>
                    handleCellEdit(row.id, "amount", Number(e.target.value))
                  }
                  placeholder="Summa"
                  className="w-full h-8 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
                <EditableCombobox
                  value={String((editingData[row.id]?.moneyTypeId ?? row.moneyTypeId) || 1)}
                  options={moneyTypeOptions}
                  onChange={(newValue) => {
                    handleCellEdit(row.id, "moneyTypeId", Number(newValue));
                    const money = moneyTypes.find(
                      (m) => m.id === Number(newValue)
                    );
                    if (money) {
                      handleCellEdit(row.id, "moneyType", money.code);
                    }
                  }}
                  placeholder="Valyuta"
                  allowCustomValue={false}
                />
              </div>
            );
          }

          const typeColor = row.type === "INCOME" ? "text-green-600" : "text-red-600";
          return (
            <span className={`font-semibold ${typeColor}`}>
              {value ? value.toLocaleString('en-US', { 
                minimumFractionDigits: 0,
                maximumFractionDigits: 2 
              }) : "0"} {row.moneyType || "UZS"}
            </span>
          );
        },
      },
      {
        id: "tags",
        label: "Tags*",
        accessor: "tags",
        width: 10,
        editable: true,
        render: (value: TagItem[], row) => {
          const isEditing = modifiedRows.includes(row.id);
          const currentTags = value || [];

          if (isEditing) {
            return (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full h-8 justify-between text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="truncate">
                      {currentTags.length === 0
                        ? "Teg tanlang..."
                        : `${currentTags.length} ta tanlangan`}
                    </span>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[250px] p-2"
                  onClick={(e) => e.stopPropagation()}
                  align="start"
                >
                  <div className="max-h-64 overflow-y-auto space-y-1">
                    {tags.map((tag) => {
                      const isSelected = currentTags.find(
                        (t: TagItem) => t.id === tag.id
                      );
                      return (
                        <label
                          key={tag.id}
                          className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={!!isSelected}
                            onChange={() => handleTagToggle(row.id, tag.id)}
                            className="rounded"
                          />
                          <span className="flex-1">{tag.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            );
          }

          if (currentTags.length === 0) {
            return <span className="text-gray-400 italic text-xs">-</span>;
          }

          // Tag ranglarini dinamik berish
          const tagColors = [
            { bg: "bg-orange-100", text: "text-orange-700" },
            { bg: "bg-yellow-100", text: "text-yellow-700" },
            { bg: "bg-pink-100", text: "text-pink-700" },
            { bg: "bg-purple-100", text: "text-purple-700" },
            { bg: "bg-blue-100", text: "text-blue-700" },
          ];

          return (
            <div className="flex gap-1 flex-wrap max-w-[180px]">
              {currentTags.map((tag, idx) => {
                const colorIndex = tag.id % tagColors.length;
                const color = tagColors[colorIndex];
                return (
                  <span
                    key={idx}
                    className={`px-2 py-0.5 ${color.bg} ${color.text} rounded text-xs font-medium whitespace-nowrap`}
                  >
                    {tag.name}
                  </span>
                );
              })}
            </div>
          );
        },
      },
      {
        id: "userId",
        label: "Responsible",
        accessor: "userId",
        width: 12,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || ""}
                onChange={(e) => {
                  const userId = Number(e.target.value);
                  handleCellEdit(row.id, "userId", userId);
                  const user = employees.find((emp) => emp.id === userId);
                  if (user) {
                    handleCellEdit(row.id, "userName", user.fullName);
                  }
                }}
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="">Tanlang...</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName}
                  </option>
                ))}
              </select>
            );
          }

          return (
            <span className="text-sm text-gray-700">{row.userName || "-"}</span>
          );
        },
      },
      {
        id: "buildingId",
        label: "Building",
        accessor: "buildingId",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || ""}
                onChange={(e) => {
                  const buildingId = Number(e.target.value);
                  handleCellEdit(row.id, "buildingId", buildingId);
                  const building = buildings.find((b) => b.id === buildingId);
                  if (building) {
                    handleCellEdit(row.id, "buildingName", building.name);
                  }
                }}
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="">Tanlang...</option>
                {buildings.map((building) => (
                  <option key={building.id} value={building.id}>
                    {building.name}
                  </option>
                ))}
              </select>
            );
          }

          return (
            <span className="text-sm text-gray-700">{row.buildingName || "-"}</span>
          );
        },
      },
      {
        id: "status",
        label: "Status",
        accessor: "status",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || "PENDING"}
                onChange={(e) =>
                  handleCellEdit(row.id, "status", e.target.value)
                }
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="ACCEPTED">Tasdiqlandi</option>
                <option value="PENDING">Kutilmoqda</option>
                <option value="REJECTED">Rad etildi</option>
              </select>
            );
          }

          const statusConfig = {
            ACCEPTED: {
              bg: "bg-green-100",
              text: "text-green-700",
              label: "Tasdiqlandi"
            },
            PENDING: {
              bg: "bg-yellow-100",
              text: "text-yellow-700",
              label: "Kutilmoqda"
            },
            REJECTED: {
              bg: "bg-red-100",
              text: "text-red-700",
              label: "Rad etildi"
            }
          };

          const config = statusConfig[value as keyof typeof statusConfig] || statusConfig.PENDING;

          return (
            <span
              className={`px-3 py-1 rounded-md text-xs font-medium ${config.bg} ${config.text}`}
            >
              {config.label}
            </span>
          );
        },
      },
      {
        id: "files",
        label: "Файллар",
        accessor: "files",
        width: 5,
        editable: false,
        render: (value: any[]) => {
          const hasFiles = value && value.length > 0;
          
          return (
            <div className="flex items-center justify-center">
              <Paperclip 
                className={`w-4 h-4 ${hasFiles ? 'text-gray-600' : 'text-gray-300'}`}
              />
            </div>
          );
        },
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
  // Calculate totals
  // ======================================
  const totals = metadata.other || [];

  // ======================================
  // RENDER
  // ======================================

  if (loading && transactions.length === 0) {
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
      {/* Totals Summary */}
      {totals.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-b shadow-sm py-4 px-6 mb-4">
          <div className="flex gap-8 items-center justify-center">
            {totals.map((total, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span className="text-xs text-gray-600 mb-1">{total.moneyType}</span>
                <div className="flex gap-6">
                  <div className="flex flex-col items-center">
                    <span className="text-lg font-bold text-green-600">
                      +{total.totalIncome.toLocaleString()}
                    </span>
                    <span className="text-xs text-gray-500">Daromad</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-lg font-bold text-red-600">
                      -{total.totalExpense.toLocaleString()}
                    </span>
                    <span className="text-xs text-gray-500">Xarajat</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-lg font-bold text-blue-600">
                      {(total.totalIncome - total.totalExpense).toLocaleString()}
                    </span>
                    <span className="text-xs text-gray-500">Balans</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border-b shadow-sm py-3 px-4">
        <div className="flex justify-between items-center gap-3 mb-3">
          {/* Left side - Search */}
          <div className="relative w-[400px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <Input
              placeholder="Қидириш..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          {/* Right side - Add Button + Pagination */}
          <div className="flex items-center gap-3">
            {/* Pagination */}
            <div className="flex items-center gap-2">
              <Select
                value={String(size)}
                onValueChange={(value) => {
                  setSize(Number(value));
                  setPage(0);
                }}
              >
                <SelectTrigger className="w-[70px] h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="h-9 w-9 p-0"
              >
                ‹
              </Button>

              <span className="text-sm text-gray-600 min-w-[50px] text-center">
                {page + 1}/{Math.max(1, Math.ceil((metadata?.total || 0) / size))}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={(page + 1) * size >= (metadata?.total || 0)}
                className="h-9 w-9 p-0"
              >
                ›
              </Button>
            </div>

            {/* Add Button */}
            <Button 
              onClick={handleAddNew} 
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
            >
              <Plus size={16} />
              Янги қўшиш
            </Button>
          </div>
        </div>

        {/* Filters Row 2 */}
        <div className="flex gap-2 items-center flex-wrap">
          {/* Date Range */}
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-gray-500" />
            <Input
              type="date"
              value={filterFrom}
              onChange={(e) => setFilterFrom(e.target.value)}
              className="w-[140px] h-9 text-xs"
              placeholder="Dan"
            />
            <span className="text-gray-500">-</span>
            <Input
              type="date"
              value={filterTo}
              onChange={(e) => setFilterTo(e.target.value)}
              className="w-[140px] h-9 text-xs"
              placeholder="Gacha"
            />
          </div>

          {/* Type Filter */}
          <Select
            value={filterType || "all"}
            onValueChange={(value) =>
              setFilterType(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="w-[120px] h-9">
              <SelectValue placeholder="Turi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Hammasi</SelectItem>
              <SelectItem value="INCOME">Kirim</SelectItem>
              <SelectItem value="EXPENSE">Chiqim</SelectItem>
            </SelectContent>
          </Select>

          {/* MoneyType Filter */}
          <Select
            value={filterMoneyTypeId?.toString() || "all"}
            onValueChange={(value) =>
              setFilterMoneyTypeId(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="w-[100px] h-9">
              <SelectValue placeholder="Valyuta" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Pul turi</SelectItem>
              {moneyTypes.map((money) => (
                <SelectItem key={money.id} value={money.id.toString()}>
                  {money.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Building Filter */}
          <Select
            value={filterBuildingId?.toString() || "all"}
            onValueChange={(value) =>
              setFilterBuildingId(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="w-[120px] h-9">
              <SelectValue placeholder="Bino" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Obyekt</SelectItem>
              {buildings.map((building) => (
                <SelectItem key={building.id} value={building.id.toString()}>
                  {building.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* User Filter */}
          <Select
            value={filterUserId?.toString() || "all"}
            onValueChange={(value) =>
              setFilterUserId(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="Mas'ul" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Masul</SelectItem>
              {employees.map((emp) => (
                <SelectItem key={emp.id} value={emp.id.toString()}>
                  {emp.fullName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={filterStatus || "all"}
            onValueChange={(value) =>
              setFilterStatus(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="w-[120px] h-9">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Status</SelectItem>
              <SelectItem value="ACCEPTED">Qabul qilindi</SelectItem>
              <SelectItem value="PENDING">Kutilmoqda</SelectItem>
              <SelectItem value="REJECTED">Rad etildi</SelectItem>
            </SelectContent>
          </Select>

          {/* Tags Filter */}
          <Select
            value={filterTagId?.toString() || "all"}
            onValueChange={(value) =>
              setFilterTagId(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="w-[120px] h-9">
              <SelectValue placeholder="Teglar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Teglar</SelectItem>
              {tags.map((tag) => (
                <SelectItem key={tag.id} value={tag.id.toString()}>
                  {tag.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                </svg>
                {modifiedRows.length} ta o'zgartirilgan
              </div>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      {allDisplayData.length === 0 && !loading ? (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Transactionlar topilmadi</h3>
            <p className="mt-1 text-sm text-gray-500">
              Yangi transaction qo'shish uchun yuqoridagi tugmani bosing
            </p>
          </div>
        </div>
      ) : (
        <DataTable
          data={allDisplayData}
          config={tableConfig}
          selectedRows={selectedRows}
          onSelectRow={handleSelectRow}
          onSelectAll={handleSelectAll}
          selectAll={selectAll}
          onCellEdit={handleCellEdit}
          modifiedRows={modifiedRows}
          storageKey="finance-table-widths"
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ishonchingiz komilmi?"
        description={
          deleteDialog.type === "single"
            ? `Transaction o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
            : `${selectedRows.length} ta transaction o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
        }
        confirmText="O'chirish"
        cancelText="Bekor qilish"
        variant="destructive"
      />
    </div>
  );
};

export default FinancePage;
