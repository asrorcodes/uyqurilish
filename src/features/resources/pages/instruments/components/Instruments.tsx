import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus, Search, Trash2, X, Check, Star, Eye, Upload, Package } from "lucide-react";
// import { Checkbox } from "@/components/ui/checkbox";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type {
  InstrumentCreateRequest,
  InstrumentItem,
} from "../types/instrumentTypes";
import { useInstruments } from "../hooks/useInstrument";
import { InstrumentDeleteDialog } from "./Instrumentdeletedialog";
import { DataTable } from "@/components/common/DataTable";
import { api } from "@/shared/lib/axios";
import { useAppToast } from "@/components/common/Toast";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

const Instruments = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    searchQuery: string;
    selectedBuilding: string;
    selectedCategory: string;
    selectedUnit: string;
    page: number;
    size: number;
  } => {
    try {
      const saved = localStorage.getItem("instruments-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchQuery: parsed.searchQuery || "",
          selectedBuilding: parsed.selectedBuilding || "all",
          selectedCategory: parsed.selectedCategory || "all",
          selectedUnit: parsed.selectedUnit || "all",
          page: parsed.page ? Number(parsed.page) : 0,
          size: parsed.size ? Number(parsed.size) : 10,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    // Fallback to old localStorage for size if exists
    const oldSize = localStorage.getItem("instruments:pageSize");
    return {
      searchQuery: "",
      selectedBuilding: "all",
      selectedCategory: "all",
      selectedUnit: "all",
      page: 0,
      size: oldSize ? Number(oldSize) : 10,
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [selectedBuilding, setSelectedBuilding] = useState<string>(initialFilters.selectedBuilding);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialFilters.selectedCategory);
  const [selectedUnit, setSelectedUnit] = useState<string>(initialFilters.selectedUnit);
  const [page, setPage] = useState(initialFilters.page);
  const [size, setSize] = useState(initialFilters.size);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchQuery,
        selectedBuilding,
        selectedCategory,
        selectedUnit,
        page,
        size,
      };
      localStorage.setItem("instruments-page-filters", JSON.stringify(filtersToSave));
      // Eski localStorage key ni ham saqlash (backward compatibility)
      localStorage.setItem("instruments:pageSize", size.toString());
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchQuery, selectedBuilding, selectedCategory, selectedUnit, page, size]);

  // Inline editing states
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newInstrument, setNewInstrument] = useState<InstrumentCreateRequest>({
    name: "",
    code: "",
    category_id: 0,
    unit_id: 0,
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<InstrumentCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedInstrument, setSelectedInstrument] = useState<InstrumentItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);
const [requestOpen, setRequestOpen] = useState(false);
const [requestSource, setRequestSource] = useState<string>("");
const [requestNote, setRequestNote] = useState<string>("");
const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const [requestDate, setRequestDate] = useState<string>(getTodayDate());
const [requestQty, setRequestQty] = useState<Record<number, number>>({});
const [requestLoading, setRequestLoading] = useState(false);
const [requestError, setRequestError] = useState<string | null>(null);
const [requestItems, setRequestItems] = useState<any[]>([]);
const [submitLoading, setSubmitLoading] = useState(false);

  // Image states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] = useState<InstrumentItem | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // ======================================
  // HOOKS
  // ======================================
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();
  const toast = useAppToast();

  // Instruments hook with filters
  const {
    instruments,
    createInstrument,
    updateInstrument,
    deleteInstrument,
    refetch,
  } = useInstruments({
    page,
    size,
    search: searchQuery,
    type: "INSTRUMENT",
    buildingId:
      selectedBuilding !== "all" ? Number(selectedBuilding) : undefined,
    categoryId:
      selectedCategory !== "all" ? Number(selectedCategory) : undefined,
    unitId: selectedUnit !== "all" ? Number(selectedUnit) : undefined,
  });

  // ======================================
  // TABLE CONFIGURATION
  // ======================================
  // Custom table ishlatamiz - columns va actions endi kerak emas

  // ======================================
  // CRUD HANDLERS
  // ======================================
  // Favorite toggle handler
  const handleFavoriteToggle = async (instrument: InstrumentItem) => {
    try {
      await updateFavorite("ResourceTypeEntity", instrument.resourceTypeId, !Boolean(instrument.favorite));
      await refetch();
    } catch (e) {
      // swallow
    }
  };

  // ======================================
  // IMAGE HANDLERS
  // ======================================
  const handleImageClick = (url: string) => {
    if (!url || url.trim() === "") {
      return;
    }
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  };

  const handleImageUploadClick = (row: InstrumentItem) => {
    setSelectedImageRow(row);
    setImageUploadDialogOpen(true);
  };

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Max size 1MB validation
      if (file.size > 1024 * 1024) {
        toast.error("Xatolik", "Rasm hajmi 1MB dan katta bo'lmasligi kerak");
        return;
      }
      setImageFile(file);
    }
  };

  const handleUploadImage = async () => {
    if (!selectedImageRow || !imageFile) {
      toast.error("Xatolik", "Rasm tanlang");
      return;
    }

    const formData = new FormData();
    formData.append("image", imageFile);
    
    try {
      await api.put(
        `/images?type=ResourceTypeEntity&id=${selectedImageRow.resourceTypeId}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      toast.success("Muvaffaqiyatli", "Rasm yuklandi");
      setImageUploadDialogOpen(false);
      setImageFile(null);
      setSelectedImageRow(null);
      refetch();
    } catch (error: any) {
      console.error("Upload error:", error);
      const errorMessage =
        error?.response?.data?.message || "Rasm yuklashda xatolik";
      toast.error("Xatolik", errorMessage);
    }
  };

  // DataTable uchun vizual ma'lumotlar (yangi qatorni boshiga qo'shamiz)
  const tableData = isAddingNew
    ? ([
        {
          id: "new" as any,
          favorite: false,
          code: newInstrument.code,
          materialType: newInstrument.name,
          categoryName: "",
          unit: "",
          amount: 0,
          price: 0,
          moneyType: "",
          sourceName: "",
          createdAt: "",
          resourceTypeId: 0,
        } as unknown as InstrumentItem,
        ...instruments,
      ] as InstrumentItem[])
    : instruments;

  const config: DataTableConfig<InstrumentItem> = {
    columns: [
      {
        id: "favorite",
        label: "",
        accessor: "favorite" as any,
        width: 5,
        render: (_value, row) => {
          const isNew = (row as any).id === ("new" as any);
          return (
            <div className="flex items-center justify-center">
              {isNew ? null : (
                <Star
                  className={`w-4 h-4 cursor-pointer ${row.favorite ? "text-yellow-500 fill-yellow-500" : "text-gray-400"}`}
                  onClick={(e) => { e.stopPropagation(); handleFavoriteToggle(row as any); }}
                />
              )}
            </div>
          );
        },
      },
      {
        id: "image",
        label: "Расм",
        accessor: "url" as any,
        width: 6,
        render: (url: string, row: InstrumentItem) => {
          const hasImage = url && url.trim() !== "";
          return (
            <div className="flex items-center justify-center py-1">
              <div
                className="w-[60px] h-[60px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
                onClick={(e) => {
                  e.stopPropagation();
                  if (hasImage) {
                    handleImageClick(url);
                  } else {
                    handleImageUploadClick(row);
                  }
                }}
              >
                {hasImage ? (
                  <>
                    <img src={url} alt="Rasm" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                      <Eye className="text-white" size={24} />
                    </div>
                  </>
                ) : (
                  <>
                    <Upload className="text-gray-400" size={24} />
                    <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                      <Upload className="text-gray-600" size={24} />
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "code",
        label: "Код",
        accessor: "code",
        width: 10,
        render: (v, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <Input
                value={newInstrument.code}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setNewInstrument({ ...newInstrument, code: e.target.value })}
                className={`h-8 ${errors.code ? "border-red-500" : ""}`}
                placeholder="Код"
              />
            );
          }
          if (isEditing) {
            return (
              <Input
                value={editingData?.code || ""}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setEditingData({ ...editingData!, code: e.target.value })}
                className={`h-8 ${errors.code ? "border-red-500" : ""}`}
              />
            );
          }
          return <div className="px-2 py-1">{v}</div>;
        },
      },
      {
        id: "materialType",
        label: "Инструмент номи",
        accessor: "materialType",
        width: 25,
        render: (v, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <Input
                value={newInstrument.name}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setNewInstrument({ ...newInstrument, name: e.target.value })}
                className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                placeholder="Инструмент номи"
              />
            );
          }
          if (isEditing) {
            return (
              <Input
                value={editingData?.name || ""}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setEditingData({ ...editingData!, name: e.target.value })}
                className={`h-8 ${errors.name ? "border-red-500" : ""}`}
              />
            );
          }
          return (
            <div className="px-2 py-1" title={v}>
              {String(v).slice(0, 30)}
              {String(v).length > 30 ? "..." : ""}
            </div>
          );
        },
      },
      {
        id: "categoryName",
        label: "Категория",
        accessor: "categoryName",
        width: 15,
        render: (_v, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <Select
                value={newInstrument.category_id.toString()}
                onValueChange={(value) => setNewInstrument({ ...newInstrument, category_id: Number(value) })}
              >
                <SelectTrigger className={`h-8 ${errors.category_id ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Танланг" />
                </SelectTrigger>
                <SelectContent>
                  {categoriesAll?.map((cat: any) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          if (isEditing) {
            return (
              <Select
                value={editingData?.category_id.toString() || "0"}
                onValueChange={(value) => setEditingData({ ...editingData!, category_id: Number(value) })}
              >
                <SelectTrigger className={`h-8 ${errors.category_id ? "border-red-500" : ""}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoriesAll?.map((cat: any) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return <div className="px-2 py-1">{(row as any).categoryName}</div>;
        },
      },
      {
        id: "unit",
        label: "Birlik",
        accessor: "unit",
        width: 10,
        render: (_v, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <Select
                value={newInstrument.unit_id.toString()}
                onValueChange={(value) => setNewInstrument({ ...newInstrument, unit_id: Number(value) })}
              >
                <SelectTrigger className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Танланг" />
                </SelectTrigger>
                <SelectContent>
                  {unit?.map((u: any) => (
                    <SelectItem key={u.id} value={u.id.toString()}>
                      {u.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          if (isEditing) {
            return (
              <Select
                value={editingData?.unit_id.toString() || "0"}
                onValueChange={(value) => setEditingData({ ...editingData!, unit_id: Number(value) })}
              >
                <SelectTrigger className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {unit?.map((u: any) => (
                    <SelectItem key={u.id} value={u.id.toString()}>
                      {u.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            );
          }
          return <div className="px-2 py-1">{(row as any).unit}</div>;
        },
      },
      { id: "amount", label: "Миқдор", accessor: "amount", width: 10, render: (v) => <div className="px-2 py-1">{v || 0}</div> },
      { id: "price", label: "Нарх", accessor: "price", width: 10, render: (v) => <div className="px-2 py-1">{v || 0} </div> },
      { id: "totalPrice", label: "Умумий нарх", accessor: "amount", width: 12, render: (_v, r) => (
        <div className="px-2 py-1">{(((r as any).amount || 0) * ((r as any).price || 0)).toLocaleString()} </div>
      ) },
      { id: "sourceName", label: "Манба", accessor: "sourceName", width: 15, render: (v) => <div className="px-2 py-1">{v}</div> },
      { id: "createdAt", label: "Яратилган", accessor: "createdAt", width: 10, render: (v) => <div className="px-2 py-1">{v && v !== "9999-12-31T00:00:00" ? new Date(v).toLocaleDateString("uz-UZ") : "-"}</div> },
    ],
    actions: [
      {
        label: "Сақлаш",
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: () => handleSaveNew(),
        show: (row) => (row as any).id === ("new" as any),
        variant: "ghost",
      },
      {
        label: "Бекор қилиш",
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelNew(),
        show: (row) => (row as any).id === ("new" as any),
        variant: "ghost",
      },
      {
        label: "Сақлаш",
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: (row) => handleSaveEdit((row as any).resourceTypeId),
        show: (row) => editingId === (row as any).resourceTypeId,
        variant: "ghost",
      },
      {
        label: "Бекор қилиш",
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelEdit(),
        show: (row) => editingId === (row as any).resourceTypeId,
        variant: "ghost",
      },
      {
        label: "Ўчириш",
        icon: <Trash2 className="w-4 h-4 text-red-600" />,
        onClick: (row) => handleDeleteClick(row as any),
        show: (row) => editingId !== (row as any).resourceTypeId && (row as any).id !== ("new" as any),
        variant: "destructive",
      },
    ],
    enableSelection: true,
    enablePagination: false,
    emptyMessage: "Ҳеч қандай инструмент топилмади",
    onRowClick: (row) => {
      if ((row as any).id === ("new" as any)) return;
      const isEditing = editingId === (row as any).resourceTypeId;
      if (!isEditing && editingId === null) {
        handleStartEdit(row as any);
      }
    },
  }


  // Validatsiya
  const validate = (data: InstrumentCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name.trim()) {
      newErrors.name = "Инструмент номи киритилиши шарт";
    }
    if (!data.code.trim()) {
      newErrors.code = "Код киритилиши шарт";
    }
    if (!data.category_id || data.category_id === 0) {
      newErrors.category_id = "Категория танланиши шарт";
    }
    if (!data.unit_id || data.unit_id === 0) {
      newErrors.unit_id = "Бирлик танланиши шарт";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Yangi qator qo'shishni boshlash
  const handleStartAddNew = () => {
    setIsAddingNew(true);
    setEditingId(null);
    setNewInstrument({
      name: "",
      code: "",
      category_id: 0,
      unit_id: 0,
    });
    setErrors({});
  };

  // Yangi instrumentni saqlash
  const handleSaveNew = async () => {
    if (!validate(newInstrument)) return;

    const result = await createInstrument(newInstrument);
    if (result.success) {
      setIsAddingNew(false);
      setNewInstrument({ name: "", code: "", category_id: 0, unit_id: 0 });
      setErrors({});
    } else {
      setErrors({ submit: result.error || "Хатолик юз берди" });
    }
  };

  // Yangi instrumentni bekor qilish
  const handleCancelNew = () => {
    setIsAddingNew(false);
    setNewInstrument({ name: "", code: "", category_id: 0, unit_id: 0 });
    setErrors({});
  };

  // Tahrirlashni boshlash
  const handleStartEdit = (instrument: InstrumentItem) => {
    setEditingId(instrument.resourceTypeId);
    setEditingData({
      name: instrument.materialType,
      code: instrument.code,
      category_id: instrument.categoryId,
      unit_id: instrument.unitId,
    });
    setIsAddingNew(false);
    setErrors({});
  };

  // Tahrirlashni saqlash
  const handleSaveEdit = async (id: number) => {
    if (!editingData || !validate(editingData)) return;

    const result = await updateInstrument(id, editingData);
    if (result.success) {
      setEditingId(null);
      setEditingData(null);
      setErrors({});
    } else {
      setErrors({ submit: result.error || "Хатолик юз берди" });
    }
  };

  // Tahrirlashni bekor qilish
  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  };

  // O'chirish
  const handleDeleteClick = (instrument: InstrumentItem) => {
    setSelectedInstrument(instrument);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedInstrument) return { success: false };
    return await deleteInstrument(selectedInstrument.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedInstrument(null);
  };

  // ======================================
  // FILTER HANDLERS
  // ======================================
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(0);
  };

  // ======================================
  // RENDER
  // ======================================
  return (
    <div className="p-5">
      {/* Filters */}
      <div className="grid grid-cols-8 gap-3 bg-gray-50 p-4 rounded-lg border mb-5">
        {/* Search */}
        <div className="col-span-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-gray-500" />
          <Input
            type="search"
            placeholder="Инструментларни қидириш..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* Size Selector */}
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-700 whitespace-nowrap">Саҳифада:</label>
          <Select
            value={size.toString()}
            onValueChange={(val) => setSize(Number(val))}
          >
            <SelectTrigger className="w-[100px] h-[42px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
              <SelectItem value="1000">1000</SelectItem>
              <SelectItem value="5000">5000</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Building select */}
        <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Объект танланг" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Объектлар</SelectItem>
            {buildings?.map((item: any) => (
              <SelectItem key={item.id} value={item.id.toString()}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Category select */}
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Категория танланг" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Категориялар</SelectItem>
            {categoriesAll?.map((cat: any) => (
              <SelectItem key={cat.id} value={cat.id.toString()}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Unit select */}
        <Select value={selectedUnit} onValueChange={setSelectedUnit}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Бирлик танланг" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Бирликлар</SelectItem>
            {unit?.map((u: any) => (
              <SelectItem key={u.id} value={u.id.toString()}>
                {u.code}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Add button */}
        <Button
          className="flex items-center gap-2 bg-[#635bff] text-white"
          onClick={handleStartAddNew}
          disabled={isAddingNew}
        >
          <Plus className="w-4 h-4" /> Инструмент қўшиш
        </Button>
        <Button
          className={`flex items-center gap-2 justify-center ${selectedIds.length > 0 ? "bg-orange-500 hover:bg-orange-600 text-white" : "bg-gray-200 text-gray-600"}`}
          disabled={selectedIds.length === 0}
          onClick={() => {
            (document.activeElement as HTMLElement | null)?.blur();
            setRequestSource(selectedBuilding !== "all" ? selectedBuilding : "");
            // Build resourceTypeIds from selected rows
            const ids = instruments
              .filter((item: any) => selectedIds.includes(Number(item.id)))
              .map((item: any) => Number(item.resourceTypeId))
              .filter((v: any) => !!v);

            if (!ids.length) {
              setRequestItems([]);
              setRequestQty({});
              setRequestError(null);
              setRequestLoading(false);
              setRequestDate(getTodayDate());
              setRequestOpen(true);
              return;
            }

            (async () => {
              try {
                setRequestLoading(true);
                setRequestError(null);
                setRequestItems([]);
                setRequestQty({});
                const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join("&");
                const res = await api.get(`/resources/all/selections?${qs}`);
                const list = res?.data?.data ?? res?.data ?? [];
                setRequestItems(Array.isArray(list) ? list : []);
              } catch (e: any) {
                setRequestError(e?.response?.data?.message || e.message || "Юклашда хатолик");
              } finally {
                setRequestLoading(false);
                setRequestDate(getTodayDate());
                setRequestOpen(true);
              }
            })();
          }}
        >
          <Package className="w-4 h-4" /> Resurs so'rash ({selectedIds.length})
        </Button>
      </div>

      {/* Error message */}
      {errors.submit && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {errors.submit}
        </div>
      )}

      {/* DataTable */}
      <DataTable
        data={tableData}
        config={config}
        selectedRows={selectedIds}
        onSelectRow={(id) => {
          if (id === ("new" as any)) return;
          setSelectedIds((prev) => {
            const exists = prev.includes(Number(id));
            const next = exists ? prev.filter((x) => x !== Number(id)) : [...prev, Number(id)];
            setSelectAll(next.length > 0 && next.length === instruments.length);
            return next;
          });
        }}
        onSelectAll={(checked) => {
          if (checked) {
            const allIds = instruments.map((m) => Number(m.id));
            setSelectedIds(allIds);
            setSelectAll(true);
          } else {
            setSelectedIds([]);
            setSelectAll(false);
          }
        }}
        selectAll={selectAll}
        modifiedRows={editingId !== null ? [editingId] : []}
      />

      <AlertDialog
        open={requestOpen}
        onOpenChange={(open) => {
          setRequestOpen(open);
          if (!open) {
            setRequestItems([]);
            setRequestQty({});
            setRequestError(null);
            setRequestNote("");
            setRequestLoading(false);
            setSubmitLoading(false);
          }
        }}
      >
        <AlertDialogContent className="max-w-3xl overflow-y-auto max-h-[80vh]">
          <AlertDialogHeader>
            <AlertDialogTitle>Инструмент сўраш</AlertDialogTitle>
            <AlertDialogDescription>
              Танланган инструментлар учун сўралган миқдорларни киритинг.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <label className="text-sm font-medium">Манба</label>
            <Select value={requestSource} onValueChange={setRequestSource}>
              <SelectTrigger className="w-60">
                <SelectValue placeholder="Манба танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildings?.map((item: any) => (
                  <SelectItem key={item.id} value={item.id.toString()}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4 rounded-lg border overflow-hidden">
            <table className="min-w-full table-auto text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Инструмент</th>
                  <th className="px-4 py-2 text-center">Мавжуд миқдор</th>
                  <th className="px-4 py-2 text-center">Сўралаётган миқдор</th>
                </tr>
              </thead>
              <tbody>
                {requestLoading && (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={3}>
                      Юкланмоқда...
                    </td>
                  </tr>
                )}
                {requestError && !requestLoading && (
                  <tr>
                    <td className="px-4 py-6 text-center text-red-600" colSpan={3}>
                      {requestError}
                    </td>
                  </tr>
                )}
                {!requestLoading &&
                  !requestError &&
                  (requestItems.length > 0
                    ? requestItems.map((item: any) => {
                        const key = Number(
                          item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
                        );
                        const name =
                          item.materialType ||
                          item.name ||
                          item.resourceTypeName ||
                          "—";
                        const unit = item.unit || item.unitCode || "";
                        const code = item.code || item.resourceCode || "";
                        const available = item.available ?? item.amount ?? 0;
                        return (
                          <tr key={`${key}-${code}`} className="border-t">
                            <td className="px-4 py-3">
                              <div className="font-medium">{name}</div>
                              <div className="text-xs text-gray-500">
                                {unit} • {code}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center tabular-nums">
                              {available}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <FormattedNumberInput
                                value={requestQty[key] || 0}
                                onChange={(value) => {
                                  setRequestQty((prev) => ({ ...prev, [key]: value }));
                                }}
                                placeholder="Миқдор"
                                className="h-9 w-32 mx-auto text-right"
                                allowDecimals={true}
                                emptyWhenZero={true}
                              />
                            </td>
                          </tr>
                        );
                      })
                    : (
                      <tr>
                        <td
                          className="px-4 py-6 text-center text-gray-500"
                          colSpan={3}
                        >
                          Инструмент танланмаган
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <label className="text-sm font-medium">Изоҳ</label>
            <textarea
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              placeholder="Сўров учун қўшимча маълумот киритинг..."
              className="mt-2 w-full h-20 border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gray-300"
            />
          </div>

          <div className="mt-2">
            <label className="text-sm font-medium">
              Кутилаётган етказиб бериш санаси
            </label>
            <Input
              type="date"
              value={requestDate}
              onChange={(e) => setRequestDate(e.target.value)}
              className="mt-2 w-60"
            />
          </div>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button
              onClick={async () => {
                try {
                  setSubmitLoading(true);
                  const sourceItems =
                    requestItems.length > 0
                      ? requestItems
                      : instruments.filter((item: any) =>
                          selectedIds.includes(Number(item.id))
                        );

                  const items = sourceItems
                    .map((item: any) => {
                      const key = Number(
                        item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
                      );
                      const amount = Number(requestQty[key] ?? 0);
                      const resourceTypeId = Number(
                        item.resourceTypeId ?? item.id ?? 0
                      );
                      return amount > 0 && resourceTypeId
                        ? { resourceTypeId, amount }
                        : null;
                    })
                    .filter(Boolean) as Array<{ resourceTypeId: number; amount: number }>;

                  const payload = {
                    type: "REQUEST_MATERIAL" as const,
                    sub: {
                      sourceId: Number(requestSource) || 0,
                      date: requestDate || undefined,
                      comment: requestNote ?? "",
                      items,
                    },
                  };

                  await api.post("/requisitions", payload);
                  setRequestOpen(false);
                  setRequestItems([]);
                  setRequestQty({});
                  setRequestNote("");
                  setRequestDate(getTodayDate());
                  setRequestSource("");
                  setSelectedIds([]);
                  setSelectAll(false);
                } catch (e: any) {
                  setRequestError(
                    e?.response?.data?.message || e.message || "Юборишда хатолик"
                  );
                } finally {
                  setSubmitLoading(false);
                }
              }}
              disabled={
                selectedIds.length === 0 || submitLoading || !requestSource
              }
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {submitLoading ? "Юкланмоқда..." : "Юбориш"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <InstrumentDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        instrument={selectedInstrument}
      />

      {/* Image Preview Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-4xl">
          <div className="flex justify-center">
            <img
              src={imagePreviewUrl}
              alt="Instrument"
              className="max-h-[80vh] rounded-lg"
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Upload Dialog */}
      <Dialog open={imageUploadDialogOpen} onOpenChange={setImageUploadDialogOpen}>
        <DialogContent className="max-w-md">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Rasm yuklash</h3>
            
            {imageFile && (
              <div className="flex justify-center">
                <img
                  src={URL.createObjectURL(imageFile)}
                  alt="Preview"
                  className="max-h-64 rounded-lg"
                />
              </div>
            )}

            <div className="flex justify-center">
              <label htmlFor="image-upload-instrument" className="cursor-pointer">
                <input
                  id="image-upload-instrument"
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="hidden"
                />
                <div className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground">
                  <Upload size={16} />
                  Rasm tanlang
                </div>
              </label>
            </div>
            <p className="text-xs text-gray-500 text-center">Макс: 1МБ</p>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setImageUploadDialogOpen(false);
                  setImageFile(null);
                  setSelectedImageRow(null);
                }}
              >
                Бекор қилиш
              </Button>
              <Button
                onClick={handleUploadImage}
                disabled={!imageFile}
                className="bg-[#635bff] hover:bg-[#7200e0]"
              >
                Юклаш
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Instruments;