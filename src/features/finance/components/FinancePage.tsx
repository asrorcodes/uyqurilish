import { Plus, Trash2, Save, X, Search, ArrowUp, ArrowDown, Paperclip, Eye } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormattedNumberInput from "@/components/common/inputs/FormattedNumberInput";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { MultiSelectEditableCombobox } from "@/components/common/MultiSelectEditableCombobox";
import { useTransactions, useTags } from "../hooks/useFinance";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import { uploadDocument } from "../api/financeApi";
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

const FinancePage = () => {
  const toast = useAppToast();

  // States
  const [page] = useState(0);
  const [size] = useState(20);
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
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    search: string;
    filterType: string | null;
    filterMoneyTypeId: number | null;
    filterBuildingId: number | null;
    filterUserId: number | null;
    filterStatus: string | null;
    filterFrom: string;
    filterTo: string;
    filterTagId: number | null;
  } => {
    try {
      const saved = localStorage.getItem("finance-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          search: parsed.search || "",
          filterType: parsed.filterType || null,
          filterMoneyTypeId: parsed.filterMoneyTypeId ? Number(parsed.filterMoneyTypeId) : null,
          filterBuildingId: parsed.filterBuildingId ? Number(parsed.filterBuildingId) : null,
          filterUserId: parsed.filterUserId ? Number(parsed.filterUserId) : null,
          filterStatus: parsed.filterStatus || null,
          filterFrom: parsed.filterFrom || "",
          filterTo: parsed.filterTo || "",
          filterTagId: parsed.filterTagId ? Number(parsed.filterTagId) : null,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    return {
      search: "",
      filterType: null,
      filterMoneyTypeId: null,
      filterBuildingId: null,
      filterUserId: null,
      filterStatus: null,
      filterFrom: "",
      filterTo: "",
      filterTagId: null,
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();
  const [search, setSearch] = useState(initialFilters.search);
  const [filterType, setFilterType] = useState<string | null>(initialFilters.filterType);
  const [filterMoneyTypeId, setFilterMoneyTypeId] = useState<number | null>(initialFilters.filterMoneyTypeId);
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(initialFilters.filterBuildingId);
  const [filterUserId, setFilterUserId] = useState<number | null>(initialFilters.filterUserId);
  const [filterStatus, setFilterStatus] = useState<string | null>(initialFilters.filterStatus);
  const [filterFrom, setFilterFrom] = useState<string>(initialFilters.filterFrom);
  const [filterTo, setFilterTo] = useState<string>(initialFilters.filterTo);
  const [filterTagId, setFilterTagId] = useState<number | null>(initialFilters.filterTagId);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        search,
        filterType,
        filterMoneyTypeId,
        filterBuildingId,
        filterUserId,
        filterStatus,
        filterFrom,
        filterTo,
        filterTagId,
      };
      localStorage.setItem("finance-page-filters", JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [search, filterType, filterMoneyTypeId, filterBuildingId, filterUserId, filterStatus, filterFrom, filterTo, filterTagId]);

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
  const { tags, refetch: refetchTags } = useTags();

  // ======================================
  // OPTIONS for EditableCombobox
  // ======================================

  const moneyTypeOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: String(m.id),
  }));

  const tagOptions = tags
    .filter(t => t.id !== null)
    .map((t) => ({
      label: t.name || (t.id !== null ? t.id.toString() : ""),
      value: t.id !== null ? t.id.toString() : "",
    }));

  // ======================================
  // HANDLERS
  // ======================================

  // Handler for file upload
  const handleFileUpload = async (transactionId: number, file: File) => {
    try {
      await uploadDocument(transactionId, file);
      toast.success("Муваффақиятли", "Файл юклаб олинди");
      // Ma'lumotlarni yangilash
      await refetch();
    } catch (error: any) {
      console.error("File upload error:", error);
      const errorMessage = error?.response?.data?.message || error.message || "Файл юклашда хатолик юз берди";
      toast.error("Хатолик", errorMessage);
    }
  };

  // Handler for file input change
  const handleFileInputChange = (transactionId: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(transactionId, file);
    }
    // Reset input value to allow selecting the same file again
    e.target.value = "";
  };

  // Handler for viewing files
  const handleViewFiles = (files: any[]) => {
    if (!files || files.length === 0) return;
    
    // Agar fayl URL mavjud bo'lsa, yangi tabda ochish
    files.forEach((file: any) => {
      const fileUrl = file.url || file.path || file.documentUrl;
      if (fileUrl) {
        // To'liq URL yaratish
        const fullUrl = fileUrl.startsWith('http') 
          ? fileUrl 
          : `http://84.247.139.7:8081/api/v1${fileUrl}`;
        window.open(fullUrl, '_blank');
      } else if (file.id) {
        // Agar faqat ID bo'lsa, GET endpoint dan faylni yuklash
        const fileUrl = `/files/${file.id}/documents?type=TRANSACTION`;
        const fullUrl = `http://84.247.139.7:8081/api/v1${fileUrl}`;
        window.open(fullUrl, '_blank');
      }
    });
  };

  // Handler for tags using MultiSelectEditableCombobox
  const handleTagChange = (id: number, tagIds: string[]) => {
    const currentData =
      editingData[id] || transactions.find((t) => t.id === id) || {};
    const currentTags = currentData.tags || [];

    // Convert current tags to IDs/names for comparison
    const currentTagIds = currentTags.map(t => {
      // Try to find tag by ID first
      const tagById = tags.find(opt => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id);
      if (tagById && tagById.id !== null) return tagById.id.toString();
      // If not found, it's a custom tag - use name
      return t.name;
    });

    // Find added and removed tags
    const addedIds = tagIds.filter(id => !currentTagIds.includes(id));
    const removedIds = currentTagIds.filter(id => !tagIds.includes(id));

    // Remove tags
    let newTags = currentTags.filter(t => {
      // Find matching tag ID or name
      const tagById = tags.find(opt => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id);
      const tagId = tagById && tagById.id !== null ? tagById.id.toString() : t.name;
      return !removedIds.includes(tagId);
    });

    // Add new tags
    addedIds.forEach(tagId => {
      // Check if it's an existing tag from the tags list (by ID)
      const existingTag = tags.find(t => t.id !== null && t.id.toString() === tagId);
      
      if (existingTag && existingTag.id !== null) {
        // Add existing tag
        if (!newTags.find(t => (t.id !== null && t.id === existingTag.id) || (t.tag && t.tag.id === existingTag.id))) {
          newTags.push(existingTag);
        }
      } else {
        // Check if it's an existing custom tag (by name)
        const existingCustomTag = newTags.find(t => {
          const tagById = tags.find(opt => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id);
          return !tagById && t.name === tagId;
        });
        
        if (!existingCustomTag) {
          // Create new custom tag (allowCustomValue: true allows this)
          // The tagId here is the custom name
          const newTag: TagItem = {
            id: null, // New custom tags have null id
            name: tagId, // Custom value is the tag name
            tag: null,
          };
          newTags.push(newTag);
        }
      }
    });

    handleCellEdit(id, "tags", newTags);
  };

  const handleAddNew = () => {
    const newId = Math.min(...transactions.map((t) => t.id), 0) - 1;
    // Joriy lokal vaqt (sekund/millisiz) ni ISO (UTC) ga moslab saqlaymiz
    const now = new Date();
    now.setSeconds(0, 0);
    const localForInput = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 16);
    const initialIso = new Date(localForInput).toISOString();

    const newTransaction: TransactionItem = {
      id: newId,
      type: "INCOME",
      date: initialIso,
      comment: null,
      amount: '',
      moneyType: "UZS",
      moneyTypeId: 1,
      tags: [],
      userName: "",
      userId: null,
      buildingName: "",
      buildingId: null,
      status: "ACCEPTED",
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
      toast.error("Хатолик", "Ўзгаришлар топилмади");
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

    if (!mergedData.amount || Number(mergedData.amount) <= 0) {
      toast.error("Xatolik", "Summa musbat son bo'lishi kerak");
      return;
    }

    if (!mergedData.moneyTypeId) {
      toast.error("Xatolik", "Valyuta tanlanishi shart");
      return;
    }

    if (!mergedData.tags || mergedData.tags.length === 0) {
      toast.error("Xatolik", "Tag kiritilishi shart");
      return;
    }

    // if (!mergedData.buildingId) {
    //   toast.error("Xatolik", "Bino tanlanishi shart");
    //   return;
    // }

    // if (!mergedData.userId) {
    //   toast.error("Xatolik", "Mas'ul tanlanishi shart");
    //   return;
    // }

    // Create or Update
    if (id < 0) {
      // New transaction
      const createData: TransactionCreateRequest = {
        type: mergedData.type,
        date: mergedData.date,
        comment: mergedData.comment || null,
        amount: mergedData.amount.toString(),
        moneyTypeId: mergedData.moneyTypeId!,
        tags: mergedData.tags || [],
        userId: mergedData.userId || null,
        buildingId: mergedData.buildingId || null, 
        status: mergedData.status || "PENDING",
      };

      const result = await createTransaction(createData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Transaction qo'shildi");
        // Yangi tag yaratilgan bo'lsa, taglar ro'yxatini yangilaymiz
        if (refetchTags) {
          refetchTags();
        }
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
      // Update existing transaction
      const updateData: TransactionUpdateRequest = {
        type: mergedData.type,
        date: mergedData.date,
        comment: mergedData.comment || null,
        amount: mergedData.amount.toString(),
        moneyTypeId: mergedData.moneyTypeId!,
        tags: mergedData.tags || [],
        userId: mergedData.userId || null,
        buildingId: mergedData.buildingId || null,
        status: mergedData.status || "PENDING",
      };

      const result = await updateTransaction(id, updateData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Transaction yangilandi");
        // Taglar o'zgargan bo'lsa, taglar ro'yxatini yangilaymiz
        if (refetchTags) {
          refetchTags();
        }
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



  const confirmDelete = async () => {
    if (deleteDialog.type === "single" && deleteDialog.id) {
      const result = await deleteTransaction(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Transaction o'chirildi`);
        setSelectedRows([]);
      } else {
        toast.error("Хатолик", result.error || "Ўчиришда хатолик");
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
        label: "Тури",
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
        label: "Сана ва вақт",
        accessor: "date",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            // datetime-local uchun lokal vaqtni ko'rsatish (UTC ofsetsiz)
            const toLocalInputValue = (iso?: string) => {
              if (!iso) return "";
              const d = new Date(iso);
              const tzOffset = d.getTimezoneOffset();
              const local = new Date(d.getTime() - tzOffset * 60_000);
              return local.toISOString().slice(0, 16);
            };
            const dateValue = value ? toLocalInputValue(value) : "";
            return (
              <Input
                type="datetime-local"
                value={dateValue}
                onChange={(e) =>
                  {
                    const d = new Date(e.target.value);
                    d.setSeconds(0, 0);
                    handleCellEdit(row.id, "date", d.toISOString());
                  }
                }
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          if (!value) return <span className="text-gray-400">-</span>;
          
          // Lokal ko'rsatish uchun timezone ofsetini hisobga olamiz
          const utcDate = new Date(value);
          const tzOffsetMin = utcDate.getTimezoneOffset();
          const localDate = new Date(utcDate.getTime() - tzOffsetMin * 60_000);
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const year = localDate.getFullYear();
          const month = months[localDate.getMonth()];
          const day = localDate.getDate();
          const hours = String(localDate.getHours()).padStart(2, '0');
          const minutes = String(localDate.getMinutes()).padStart(2, '0');
          
            return (
              <div className="flex flex-row gap-2 whitespace-nowrap">
                <span className="text-xs text-gray-500">{day} {month} {year}</span>
                <span className="text-xs text-gray-400">{hours}:{minutes}</span>
              </div>
            );
        },
      },
      {
        id: "comment",
        label: "Изоҳ",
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
                placeholder="Изоҳ"
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span className="text-sm text-gray-700" title={value || ""}>
              {value?.slice(0, 15) || <span className="text-gray-400 italic">-</span>}
            </span>
          );
        },
      },
      {
        id: "amount",
        label: "Сумма*",
        accessor: "amount",
        width: 12,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <div className="flex gap-2">
                <FormattedNumberInput
                  value={editingData[row.id]?.amount ?? value ?? 0}
                  onChange={(num) => handleCellEdit(row.id, "amount", num)}
                  placeholder="Сумма"
                  className="w-[200px] h-8 text-xs"
                  inputProps={{ onClick: (e) => e.stopPropagation() }}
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
        label: "Теглар*",
        accessor: "tags",
        width: 10,
        editable: true,
        render: (value: TagItem[], row) => {
          const isEditing = modifiedRows.includes(row.id);
          const currentTags = value || [];

          if (isEditing) {
            // Find custom tags (tags that are not in the tags list)
            const customTags = currentTags.filter(t => {
              const matchingTag = tags.find(opt => opt.id === t.id || opt.id === t.tag?.id);
              return !matchingTag;
            });

            // Add custom tags to options for this row
            const customTagOptions = customTags.map(t => ({
              label: t.name,
              value: t.name, // Use name as value for custom tags
            }));

            // Combine standard tagOptions with custom tag options
            const allTagOptions = [...tagOptions, ...customTagOptions];

            // Convert current tags to IDs/names for MultiSelectEditableCombobox
            const currentTagIds = currentTags.map(t => {
              // Try to find tag by matching ID in tags list
              const matchingTag = tags.find(opt => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id);
              if (matchingTag && matchingTag.id !== null) return matchingTag.id.toString();
              // If not found in tags list, use the tag name (custom tag)
              return t.name;
            });

            return (
              <div className="w-full">
                <MultiSelectEditableCombobox
                  values={currentTagIds}
                  options={allTagOptions}
                  onChange={(newValues) => handleTagChange(row.id, newValues)}
                  placeholder="Teg tanlang"
                  allowCustomValue={true}
                />
              </div>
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
            <div className="flex gap-1 flex-wrap max-w-[180px]" title={currentTags.map((tag) => tag.name).join(", ")}> 
              {(() => {
                const firstTag = currentTags[0];
                if (!firstTag) return null;
                const colorIndex = firstTag.id !== null ? firstTag.id % tagColors.length : 0;
                const color = tagColors[colorIndex];
                return (
                  <>
                  <span
                    className={`px-2 py-0.5 ${color.bg} ${color.text} rounded text-xs font-medium whitespace-nowrap`}
                  >
                    {firstTag.name}
                  </span>
                  <span>{currentTags.length > 1 ? `+${currentTags.length - 1}` : ""}</span>
                  </>
                );
              })()}
            </div>
          );
        },
      },
      {
        id: "userId",
        label: "Масъул",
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
                <option value="">Танланг...</option>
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
        label: "Бино",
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
                <option value="">Танланг...</option>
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
        label: "Ҳолат",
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
        render: (value: any[], row: TransactionItem) => {
          const hasFiles = value && value.length > 0;
          const transactionId = row.id;
          
          // Faqat saqlangan transactionlar uchun fayl yuklash mumkin
          if (transactionId < 0) {
            return (
              <div className="flex items-center justify-center">
                <Paperclip className="w-4 h-4 text-gray-300" />
              </div>
            );
          }
          
          // Agar fayl mavjud bo'lsa, ko'z iconini ko'rsatish
          if (hasFiles) {
            return (
              <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewFiles(value);
                  }}
                  className="cursor-pointer flex items-center justify-center hover:opacity-70 transition-opacity"
                  title="Файлни кўриш"
                >
                  <Eye className="w-4 h-4 text-gray-600 hover:text-blue-600 transition-colors" />
                </button>
              </div>
            );
          }
          
          // Agar fayl yo'q bo'lsa, fayl yuklash uchun Paperclip
          return (
            <div 
              className="flex items-center justify-center relative" 
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="file"
                id={`file-input-${transactionId}`}
                className="hidden"
                onChange={(e) => {
                  e.stopPropagation();
                  handleFileInputChange(transactionId, e);
                }}
                onClick={(e) => e.stopPropagation()}
                accept="*/pdf*"
              />
              <label
                htmlFor={`file-input-${transactionId}`}
                className="cursor-pointer flex items-center justify-center"
                title="Файл юклаш"
                onClick={(e) => e.stopPropagation()}
              >
                <Paperclip 
                  className="w-4 h-4 text-gray-300 hover:text-blue-600 transition-colors"
                />
              </label>
            </div>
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
    enableSelection: false,
    enablePagination: true,
    itemsPerPage: size,
    onRowClick: handleRowEdit,
  };

  // ======================================
  // Calculate totals
  // ======================================

  // ======================================
  // RENDER
  // ======================================

  if (loading && transactions.length === 0) {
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
    <div className="w-full h-full flex flex-col bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b shadow-sm">
        <div className="px-4 sm:px-6 lg:px-8 py-4">
          {/* Single Row: Search + Filters + Add Button */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 min-w-[100px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                placeholder="Қидириш (изох, сумма, масъул...)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
              />
            </div>

            {/* Date Range */}
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={filterFrom}
                onChange={(e) => setFilterFrom(e.target.value)}
                className="w-[140px] h-9 text-xs"
                placeholder="Dan"
              />
              <span className="text-gray-400">-</span>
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
              <SelectTrigger className="h-9 w-[70px]">
                <SelectValue placeholder="Turi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Тур</SelectItem>
                <SelectItem value="INCOME">Кирим</SelectItem>
                <SelectItem value="EXPENSE">Чиқим</SelectItem>
              </SelectContent>
            </Select>

            {/* MoneyType Filter */}
            <Select
              value={filterMoneyTypeId?.toString() || "all"}
              onValueChange={(value) =>
                setFilterMoneyTypeId(value === "all" ? null : Number(value))
              }
            >
              <SelectTrigger className="h-9 w-[90px]">
                <SelectValue placeholder="Валюта" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Валюта</SelectItem>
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
              <SelectTrigger className="h-9 w-[90px]">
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

            {/* User Filter */}
            <Select
              value={filterUserId?.toString() || "all"}
              onValueChange={(value) =>
                setFilterUserId(value === "all" ? null : Number(value))
              }
            >
              <SelectTrigger className="h-9 w-[100px]">
                <SelectValue placeholder="Масъул" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Ходим</SelectItem>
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
              <SelectTrigger className="h-9 w-[90px]">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Статус</SelectItem>
                <SelectItem value="ACCEPTED">Тасдиқланди</SelectItem>
                <SelectItem value="PENDING">Кутилмоқда</SelectItem>
                <SelectItem value="REJECTED">Рад этилди</SelectItem>
              </SelectContent>
            </Select>

            {/* Tags Filter */}
            <Select
              value={filterTagId?.toString() || "all"}
              onValueChange={(value) =>
                setFilterTagId(value === "all" ? null : Number(value))
              }
            >
              <SelectTrigger className="h-9 w-[90px]">
                <SelectValue placeholder="Теглар" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Теглар</SelectItem>
                {tags
                  .filter((tag): tag is TagItem & { id: number } => tag.id !== null)
                  .map((tag) => (
                    <SelectItem key={tag.id} value={tag.id.toString()}>
                      {tag.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            {/* Clear Filters Button */}
            {(filterType || filterMoneyTypeId || filterBuildingId || filterUserId || filterStatus || filterFrom || filterTo || filterTagId) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilterType(null);
                  setFilterMoneyTypeId(null);
                  setFilterBuildingId(null);
                  setFilterUserId(null);
                  setFilterStatus(null);
                  setFilterFrom("");
                  setFilterTo("");
                  setFilterTagId(null);
                }}
                className="h-9 text-gray-600 hover:text-gray-900"
              >
                <X size={16} className="mr-1" />
                Тозалаш
              </Button>
            )}

            {/* Add Button */}
            <Button 
              onClick={handleAddNew} 
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9 px-4 shadow-sm ml-auto"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Янги қўшиш</span>
              <span className="sm:hidden">Қўшиш</span>
            </Button>
          </div>
        </div>
      </div>

    

      {/* Table Container */}
      <div className="flex-1 overflow-hidden bg-white">
        {allDisplayData.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="text-center">
              <div className="mx-auto h-16 w-16 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mb-4">
                <svg
                  className="h-8 w-8 text-gray-400"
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
              </div>
              <h3 className="mt-2 text-base font-semibold text-gray-900">Транзакциялар топилмади</h3>
              <p className="mt-2 text-sm text-gray-500 max-w-sm mx-auto">
                Янги транзакция қўшиш учун юқоридаги "Янги қўшиш" тугмасини босинг ёки филтрларни текширинг
              </p>
              <div className="mt-6">
                <Button
                  onClick={handleAddNew}
                  className="bg-[#635bff] hover:bg-[#7200e0]"
                >
                  <Plus size={18} className="mr-2" />
                  Янги қўшиш
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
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
          </div>
        )}
      </div>
     
      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description={
          deleteDialog.type === "single"
            ? `Transaction o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
            : `${selectedRows.length} ta transaction o'chiriladi. Bu amalni qaytarib bo'lmaydi.`
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      {/* Totals Footer */}
      {metadata && metadata.other && metadata.other.length > 0 && (
        <div className="w-full bg-white border-t px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="font-semibold text-gray-700">Totals:</span>
            {metadata.other.map((m) => (
              <div key={m.moneyType} className="flex items-center gap-2">
                <span className="font-medium text-gray-700">{m.moneyType}:</span>
                <span className="text-green-600">
                  +{(m.totalIncome || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </span>
                <span className="text-red-600">
                  -{(m.totalExpense || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </span>
                <span
                  className={((m.totalIncome || 0) - (m.totalExpense || 0)) >= 0 ? 'text-green-600' : 'text-red-600'}
                >
                  =
                  {((m.totalIncome || 0) - (m.totalExpense || 0)) >= 0 ? ' +' : ' '}
                  {(((m.totalIncome || 0) - (m.totalExpense || 0)) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancePage;