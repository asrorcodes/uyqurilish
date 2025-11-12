import {
  Plus,
  Trash2,
  Search,
  Upload,
  Eye,
  EyeOff,
  Copy,
  Check,
  Save,
  X,
} from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/common/DataTable";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { MultiSelectEditableCombobox } from "@/components/common/MultiSelectEditableCombobox";
import { useChiefs, useRoles } from "../hooks/useChiefs";
import { useBuildings } from "@/hooks/common/useBuildings";
import type {
  ChiefItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const ChiefsPage = () => {
  const toast = useAppToast();

  // Format phone number for display: +998XXXXXXXXX -> +998 (XX) XXX-XX-XX
  const formatPhoneDisplay = (phone: string): string => {
    if (!phone) return "";
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 4) return phone;
    
    let digitsAfter998 = digits;
    if (digits.startsWith("998")) {
      digitsAfter998 = digits.slice(3);
    }
    
    if (digitsAfter998.length === 0) return "+998 ";
    
    let formatted = "+998 ";
    
    if (digitsAfter998.length > 0) {
      formatted += "(" + digitsAfter998.slice(0, 2);
    }
    if (digitsAfter998.length >= 2) {
      formatted += ") ";
    }
    if (digitsAfter998.length > 2) {
      formatted += digitsAfter998.slice(2, 5);
    }
    if (digitsAfter998.length >= 5) {
      formatted += "-";
    }
    if (digitsAfter998.length > 5) {
      formatted += digitsAfter998.slice(5, 7);
    }
    if (digitsAfter998.length >= 7) {
      formatted += "-";
    }
    if (digitsAfter998.length > 7) {
      formatted += digitsAfter998.slice(7, 9);
    }
    
    return formatted;
  };

  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // Edit States
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<Partial<ChiefItem>>({});
  const [originalData, setOriginalData] = useState<ChiefItem | null>(null);
  const [showPasswordEdit, setShowPasswordEdit] = useState(false);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalData, setModalData] = useState<ChiefCreateRequest>({
    fullName: "",
    phoneNumber: "",
    password: "",
    buildingIds: [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: "",
    roles: [],
    comment: null,
  });
  const [showPassword, setShowPassword] = useState(false);

  // Password Visibility States for table
  const [visiblePasswords, setVisiblePasswords] = useState<Set<number>>(
    new Set()
  );

  // Copy States
  const [copiedPhone, setCopiedPhone] = useState<number | null>(null);

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    searchText: string;
    filterStatus: string | null;
    filterBuildingId: number | null;
  } => {
    try {
      const saved = localStorage.getItem("chiefs-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchText: parsed.searchText || "",
          filterStatus: parsed.filterStatus || null,
          filterBuildingId: parsed.filterBuildingId ? Number(parsed.filterBuildingId) : null,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    return {
      searchText: "",
      filterStatus: null,
      filterBuildingId: null,
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();
  const [searchText, setSearchText] = useState(initialFilters.searchText);
  const [filterStatus, setFilterStatus] = useState<string | null>(initialFilters.filterStatus);
  const [filterBuildingId, setFilterBuildingId] = useState<number | null>(initialFilters.filterBuildingId);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchText,
        filterStatus,
        filterBuildingId,
      };
      localStorage.setItem("chiefs-page-filters", JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchText, filterStatus, filterBuildingId]);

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
    status: filterStatus as "ACTIVE" | "INACTIVE" | null,
    buildingId: filterBuildingId,
  });

  const { buildings } = useBuildings();
  const { chiefRole } = useRoles();

  // ======================================
  // HANDLERS
  // ======================================

  const handleOpenModal = () => {
    setModalData({
      fullName: "",
      phoneNumber: "",
      password: "",
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: "",
      roles: chiefRole ? [chiefRole] : [],
      comment: null,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setModalData({
      fullName: "",
      phoneNumber: "",
      password: "",
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: "",
      roles: [],
      comment: null,
    });
  };

  const handleCreate = async () => {
    // Validatsiya
    if (!modalData.fullName?.trim()) {
      toast.error("Xatolik", "F.I.SH majburiy");
      return;
    }

    if (!modalData.phoneNumber?.trim()) {
      toast.error("Xatolik", "Telefon raqam majburiy");
      return;
    }

    if (!/^\+998\d{9}$/.test(modalData.phoneNumber)) {
      toast.error("Xatolik", "Telefon raqam formati: +998XXXXXXXXX");
      return;
    }

    if (!modalData.jobTitle?.trim()) {
      toast.error("Xatolik", "Kasbi majburiy");
      return;
    }

    if (!modalData.password?.trim()) {
      toast.error("Xatolik", "Parol majburiy");
      return;
    }

    if (!chiefRole) {
      toast.error("Xatolik", "Chief roli topilmadi");
      return;
    }

    // Yaratish
    const result = await createChief({
      ...modalData,
      roles: [chiefRole], // Chief rolini avtomatik qo'shamiz
    });

    if (result.success) {
      toast.success("Muvaffaqiyatli", "Birgador qo'shildi");
      handleCloseModal();
    } else {
      toast.error("Xatolik", result.error || "Qo'shishda xatolik");
    }
  };

  const handleDeleteClick = (id: number) => {
    setDeleteDialog({ open: true, type: "single", id });
  };

  const confirmDelete = async () => {
    if (deleteDialog.type === "single" && deleteDialog.id) {
      const result = await deleteChief(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Birgador o'chirildi`);
        setSelectedRows([]);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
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
    setSelectedRows(select ? chiefs.map((e) => e.id) : []);
  };

  // Toggle password visibility
  const togglePasswordVisibility = (chiefId: number) => {
    setVisiblePasswords((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(chiefId)) {
        newSet.delete(chiefId);
      } else {
        newSet.add(chiefId);
      }
      return newSet;
    });
  };

  // Copy phone number and password to clipboard
  const handleCopyPhone = async (
    phoneNumber: string,
    chiefId: number,
    password?: string
  ) => {
    try {
      // Telefon va parolni birga copy qilish
      const textToCopy = password ? `${phoneNumber} ${password}` : phoneNumber;

      await navigator.clipboard.writeText(textToCopy);
      setCopiedPhone(chiefId);

      if (password) {
        toast.success("Nusxalandi", `${phoneNumber} ${password}`);
      } else {
        toast.success("Nusxalandi", phoneNumber);
      }

      // Reset copied state after 2 seconds
      setTimeout(() => {
        setCopiedPhone(null);
      }, 2000);
    } catch (err) {
      toast.error("Xatolik", "Nusxalashda xatolik yuz berdi");
    }
  };

  // Row edit handlers
  const handleRowEdit = (row: ChiefItem) => {
    if (editingRowId === row.id) return; // Already editing
    setEditingRowId(row.id);
    setOriginalData(row);
    setEditingData({
      fullName: row.fullName,
      phoneNumber: row.phoneNumber,
      password: row.password || "",
      jobTitle: row.jobTitle,
      buildingIds: row.buildingIds || [],
      comment: row.comment || null,
    });
    setShowPasswordEdit(false);
  };

  const handleCellEdit = (field: keyof ChiefItem, value: any) => {
    if (editingRowId === null) return;
    setEditingData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveEdit = async () => {
    if (!editingRowId || !originalData) return;

    const updateData: ChiefUpdateRequest = {
      fullName: editingData.fullName || originalData.fullName,
      phoneNumber: editingData.phoneNumber || originalData.phoneNumber,
      password: editingData.password || originalData.password || "",
      buildingIds: editingData.buildingIds || originalData.buildingIds || [],
      salary: originalData.salary,
      moneyTypeId: originalData.moneyTypeId,
      jobTitle: editingData.jobTitle || originalData.jobTitle,
      roles: originalData.roles || [],
      comment: editingData.comment !== undefined ? editingData.comment : originalData.comment,
    };

    const result = await updateChief(editingRowId, updateData);
    if (result.success) {
      toast.success("Muvaffaqiyatli", "Birgador yangilandi");
      setEditingRowId(null);
      setEditingData({});
      setOriginalData(null);
    } else {
      toast.error("Xatolik", result.error || "Yangilashda xatolik");
    }
  };

  const handleCancelEdit = () => {
    setEditingRowId(null);
    setEditingData({});
    setOriginalData(null);
    setShowPasswordEdit(false);
  };

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<ChiefItem> = {
    columns: [
      {
        id: "fullName",
        label: "Ф.И.Ш",
        accessor: "fullName",
        width: 20,
        editable: true,
        render: (value, row) => {
          const isEditing = editingRowId === row.id;
          if (isEditing) {
            return (
              <Input
                type="text"
                value={editingData.fullName || value || ""}
                onChange={(e) => handleCellEdit("fullName", e.target.value)}
                className="w-full h-8 text-xs"
                placeholder="Ф.И.Ш"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }
          return (
            <span className="max-w-[25ch] block truncate text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
              {value || <span className="text-gray-400 italic">Bo'sh</span>}
            </span>
          );
        },
      },
      {
        id: "phoneNumber",
        label: "Телефон",
        accessor: "phoneNumber",
        width: 15,
        editable: true,
        render: (value, row) => {
          const isEditing = editingRowId === row.id;
          if (isEditing) {
            return (
              <PhoneNumberInput
                value={editingData.phoneNumber || value || ""}
                onChange={(val) => handleCellEdit("phoneNumber", val)}
                placeholder="+998 (XX) XXX-XX-XX"
                className="w-full h-8 text-xs"
                inputProps={{ onClick: (e: any) => e.stopPropagation() }}
              />
            );
          }
          return (
            <div className="w-[200px] flex items-center justify-between gap-2 group">
              <span className="text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">{formatPhoneDisplay(value)}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopyPhone(value, row.id, row.password);
                }}
                className="transition-opacity p-1 hover:bg-[#8300ff]/20 rounded"
                title="Telefon va parolni nusxalash"
              >
                {copiedPhone === row.id ? (
                  <Check size={14} className="text-green-600" />
                ) : (
                  <Copy size={14} className="text-gray-500" />
                )}
              </button>
            </div>
          );
        },
      },
      {
        id: "password",
        label: "Парол",
        accessor: "password",
        width: 15,
        editable: true,
        render: (value, row) => {
          const isEditing = editingRowId === row.id;
          const isVisible = visiblePasswords.has(row.id);
          if (isEditing) {
            return (
              <div className="relative">
                <Input
                  type={showPasswordEdit ? "text" : "password"}
                  value={editingData.password || value || ""}
                  onChange={(e) => handleCellEdit("password", e.target.value)}
                  className="w-full h-8 text-xs pr-8"
                  placeholder="Парол"
                  onClick={(e) => e.stopPropagation()}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowPasswordEdit(!showPasswordEdit);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPasswordEdit ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            );
          }
          return (
            <div className="flex items-center justify-between gap-2 group">
              <span className="text-sm font-mono cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
                {isVisible ? value || "••••••••" : "••••••••"}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  togglePasswordVisibility(row.id);
                }}
                className="transition-opacity p-1 hover:bg-[#8300ff]/20 rounded"
                title={isVisible ? "Yashirish" : "Ko'rsatish"}
              >
                {isVisible ? (
                  <EyeOff size={14} className="text-gray-500" />
                ) : (
                  <Eye size={14} className="text-gray-500" />
                )}
              </button>
            </div>
          );
        },
      },
      {
        id: "jobTitle",
        label: "Касби",
        accessor: "jobTitle",
        width: 15,
        editable: true,
        render: (value, row) => {
          const isEditing = editingRowId === row.id;
          if (isEditing) {
            return (
              <Input
                type="text"
                value={editingData.jobTitle || value || ""}
                onChange={(e) => handleCellEdit("jobTitle", e.target.value)}
                className="w-full h-8 text-xs"
                placeholder="Касби"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }
          return (
            <span className="max-w-[25ch] block truncate text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
              {value || <span className="text-gray-400 italic">Bo'sh</span>}
            </span>
          );
        },
      },
      {
        id: "buildings",
        label: "Объектлар",
        accessor: "buildings",
        width: 15,
        editable: true,
        render: (value: string[], row) => {
          const isEditing = editingRowId === row.id;
          const buildingNames = value || [];
          
          if (isEditing) {
            return (
              <MultiSelectEditableCombobox
                values={(editingData.buildingIds || row.buildingIds || []).map((id) => String(id))}
                options={buildingOptions}
                onChange={(vals) => {
                  handleCellEdit("buildingIds", vals.map((v) => Number(v)));
                }}
                placeholder="Объектлар"
                searchPlaceholder="Қидириш..."
                allowCustomValue={false}
              />
            );
          }

          if (buildingNames.length === 0) {
            return <span className="text-gray-400 italic cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">Bo'sh</span>;
          }

          return (
            <div
              className="flex flex-wrap gap-1 w-[150px] truncate cursor-pointer hover:bg-gray-100 px-2 py-1 rounded"
              title={buildingNames.join(", ")}
            >
              {buildingNames.slice(0, 1).map((name, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs"
                >
                  {name}
                </span>
              ))}
              {buildingNames.length > 1 && (
                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                  +{buildingNames.length - 1}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "status",
        label: "Статус",
        accessor: "status",
        width: 10,
        editable: false,
        render: (value) => {
          const statusColors = {
            ACTIVE: "bg-green-100 text-green-700",
            INACTIVE: "bg-gray-100 text-gray-700",
            SUSPENDED: "bg-red-100 text-red-700",
          };
          return (
            <span
              className={`px-2 py-1 rounded text-xs font-medium ${
                statusColors[value as keyof typeof statusColors] || ""
              }`}
            >
              {value}
            </span>
          );
        },
      },
      {
        id: "comment",
        label: "Изоҳ",
        accessor: "comment",
        width: 15,
        editable: true,
        render: (value, row) => {
          const isEditing = editingRowId === row.id;
          if (isEditing) {
            return (
              <Input
                type="text"
                value={editingData.comment || value || ""}
                onChange={(e) => handleCellEdit("comment", e.target.value)}
                className="w-full h-8 text-xs"
                placeholder="Изоҳ"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }
          return (
            <span className="max-w-[25ch] block truncate text-sm cursor-pointer hover:bg-gray-100 px-2 py-1 rounded">
              {value || <span className="text-gray-400 italic">Bo'sh</span>}
            </span>
          );
        },
      },
    ],
    actions: [
      {
        label: "Сақлаш",
        icon: <Save size={16} className="text-green-600" />,
        variant: "ghost",
        onClick: handleSaveEdit,
        show: (row) => editingRowId === row.id,
      },
      {
        label: "Бекор қилиш",
        icon: <X size={16} className="text-red-600" />,
        variant: "ghost",
        onClick: handleCancelEdit,
        show: (row) => editingRowId === row.id,
      },
      {
        label: "Ўчириш",
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: "destructive",
        onClick: (row) => handleDeleteClick(row.id),
        show: (row) => editingRowId !== row.id,
      },
    ],
    onRowClick: (row) => {
      if (editingRowId !== row.id) {
        handleRowEdit(row);
      }
    },
    enableSelection: true,
    enablePagination: true,
    itemsPerPage: size,
  };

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

  const buildingOptions = buildings.map((b) => ({
    label: b.name,
    value: String(b.id),
  }));

  return (
    <div className="w-full">
      {/* All in One Row: Search + Filters + Add Button + Pagination */}
      <div className="bg-white border-b shadow-sm py-3 px-4">
        <div className="flex justify-between items-center gap-3">
          {/* Left side - Search + Filters */}
          <div className="flex gap-2 items-center">
            {/* Search */}
            <div className="relative w-[400px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />
              <Input
                placeholder="Қидириш..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            {/* Obyekt Filter */}
            <Select
              value={filterBuildingId?.toString() || "all"}
              onValueChange={(value) =>
                setFilterBuildingId(value === "all" ? null : Number(value))
              }
            >
              <SelectTrigger className="w-[120px] h-9">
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
              value={filterStatus || "all"}
              onValueChange={(value) =>
                setFilterStatus(value === "all" ? null : value)
              }
            >
              <SelectTrigger className="w-[120px] h-9">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Статус</SelectItem>
                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                <SelectItem value="INACTIVE">INACTIVE</SelectItem>
              </SelectContent>
            </Select>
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
                {page + 1}/{Math.max(1, Math.ceil(metadata.total / size))}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={(page + 1) * size >= metadata.total}
                className="h-9 w-9 p-0"
              >
                ›
              </Button>
            </div>

            {/* Add Button */}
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

      {/* Table */}
      <DataTable
        data={chiefs}
        config={tableConfig}
        selectedRows={selectedRows}
        onSelectRow={handleSelectRow}
        onSelectAll={handleSelectAll}
        selectAll={selectAll}
        storageKey="chiefs-table-widths"
      />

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
                    type={showPassword ? "text" : "password"}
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
                value={modalData.comment || ""}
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
            <Button onClick={handleCreate} className="bg-[#635bff] hover:bg-[#7200e0]">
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
        description={
          deleteDialog.type === "single"
            ? `Биргадор ўчирилади. Бу амални қайтариб бўлмайди.`
            : `${selectedRows.length} та биргадор ўчирилади. Бу амални қайтариб бўлмайди.`
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default ChiefsPage;

