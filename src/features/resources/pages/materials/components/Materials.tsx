import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus, Upload, Download, Search, Trash2, X, Check, Star, Eye } from "lucide-react";
// import { Checkbox } from "@/components/ui/checkbox";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type {
  MaterialCreateRequest,
  MaterialItem,
} from "../types/material";
import { useMaterials } from "../hooks/useMaterial";
import { MaterialDeleteDialog } from "./MaterialDeleteDialog";
import { DataTable } from "@/components/common/DataTable";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { useAppToast } from "@/components/common/Toast";
import { api } from "@/shared/lib/axios";

const Materials = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [size] = useState(100);

  // Inline editing states
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newMaterial, setNewMaterial] = useState<MaterialCreateRequest>({
    name: "",
    code: "",
    category: "",
    unit: "",
    type: "MATERIAL",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<MaterialCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // Image states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] = useState<MaterialItem | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // ======================================
  // HOOKS
  // ======================================
  const toast = useAppToast();
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();

  // Materials hook with filters
  const {
    materials,
    createMaterial,
    updateMaterial,
    deleteMaterial,
    refetch,
  } = useMaterials({
    page,
    size,
    search: searchQuery,
    type: "MATERIAL",
    buildingId:
      selectedBuilding !== "all" ? Number(selectedBuilding) : undefined,
      workCategoryId:
      selectedCategory !== "all" ? Number(selectedCategory) : undefined,
  });

  // Unit options for EditableCombobox
  const unitOptions = unit?.map((u: any) => ({
    label: u.code,
    value: u.code, // string value
  })) || [];

  // Category options for EditableCombobox
  const categoryOptions = categoriesAll?.map((cat: any) => ({
    label: cat.name,
    value: cat.name, // string value
  })) || [];

  // DataTable uchun ko'rsatish ma'lumotlari (yangi qatorni ham ichiga qo'shamiz)
  const tableData = isAddingNew
    ? ([
        {
          id: "new" as any,
          favorite: false,
          code: newMaterial.code,
          materialType: newMaterial.name,
          categoryName: "",
          unit: "",
          amount: 0,
          price: 0,
          moneyType: "",
          sourceName: "",
          createdAt: "",
          resourceTypeId: 0,
        } as unknown as MaterialItem,
        ...materials,
      ] as MaterialItem[])
    : materials;

  const config: DataTableConfig<MaterialItem> = {
    columns: [
      {
        id: "favorite",
        label: "",
        accessor: "favorite" as any,
        width: 5,
        render: (_value, row) => (
          <div className="flex items-center justify-center">
            {(row as any).id === ("new" as any) ? null : (
              <Star
                className={`w-4 h-4 cursor-pointer ${row.favorite ? "text-yellow-500 fill-yellow-500" : "text-gray-400"}`}
                onClick={(e) => { e.stopPropagation(); handleFavoriteToggle(row as any); }}
              />
            )}
          </div>
        ),
      },
      {
        id: "image",
        label: "Расм",
        accessor: "url" as any,
        width: 6,
        render: (url: string, row: MaterialItem) => {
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
                    <img
                      src={url}
                      alt="Rasm"
                      className="w-full h-full object-cover"
                    />
                    {/* Hover: Ko'z ikonini ko'rsatish */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                      <Eye className="text-white" size={24} />
                    </div>
                  </>
                ) : (
                  <>
                    {/* Bo'sh holatda upload ikonini ko'rsatish */}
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
                value={newMaterial.code}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setNewMaterial({ ...newMaterial, code: e.target.value })}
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
        label: "Материал номи",
        accessor: "materialType",
        width: 50,
        render: (v, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <Input
                value={newMaterial.name}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
                className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                placeholder="Материал номи"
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
              <EditableCombobox
                value={newMaterial.category || ""}
                options={categoryOptions}
                onChange={(value) => setNewMaterial({ ...newMaterial, category: value })}
                placeholder="Танланг"
                allowCustomValue={true}
              />
            );
          }
          if (isEditing) {
            return (
              <EditableCombobox
                value={editingData?.category || ""}
                options={categoryOptions}
                onChange={(value) => setEditingData({ ...editingData!, category: value })}
                placeholder="Танланг"
                allowCustomValue={true}
              />
            );
          }
          return <div className="px-2 py-1">{(row as any).categoryName}</div>;
        },
      },
      {
        id: "unit",
        label: "Бирлик",
        accessor: "unit",
        width: 10,
        render: (_v, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <EditableCombobox
                value={newMaterial.unit || ""}
                options={unitOptions}
                onChange={(value) => setNewMaterial({ ...newMaterial, unit: value })}
                placeholder="Танланг"
                allowCustomValue={true}
              />
            );
          }
          if (isEditing) {
            return (
              <EditableCombobox
                value={editingData?.unit || ""}
                options={unitOptions}
                onChange={(value) => setEditingData({ ...editingData!, unit: value })}
                placeholder="Танланг"
                allowCustomValue={true}
              />
            );
          }
          return <div className="px-2 py-1">{(row as any).unit}</div>;
        },
      },
      { id: "amount", label: "Миқдор", accessor: "amount", width: 10, render: (v) => <div className="px-2 py-1">{v || 0}</div> },
      { id: "price", label: "Нарх", accessor: "price", width: 10, render: (v, r) => <div className="px-2 py-1">{v || 0} {(r as any).moneyType}</div> },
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
        icon: <Trash2 className="w-4 h-4" />,
        onClick: (row) => handleDeleteClick(row as any),
        show: (row) => editingId !== (row as any).resourceTypeId && (row as any).id !== ("new" as any),
        variant: "destructive",
      },
    ],
    enableSelection: true,
    enablePagination: false,
    emptyMessage: "Ҳеч қандай материал топилмади",
    onRowClick: (row) => {
      if ((row as any).id === ("new" as any)) return;
      const isEditing = editingId === (row as any).resourceTypeId;
      if (!isEditing && editingId === null) {
        handleStartEdit(row as any);
      }
    },
  }

  // ======================================
  // TABLE CONFIGURATION
  // ======================================
  // Custom table ishlatamiz - columns va actions endi kerak emas

  // ======================================
  // CRUD HANDLERS
  // ======================================
  // Favorite toggle handler
  const handleFavoriteToggle = async (material: MaterialItem) => {
    try {
      await updateFavorite("ResourceTypeEntity", material.resourceTypeId, !Boolean(material.favorite));
      await refetch();
    } catch (e) {
      // swallow
    }
  };


  // Validatsiya
  const validate = (data: MaterialCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name.trim()) {
      newErrors.name = "Материал номи киритилиши шарт";
    }
    if (!data.code.trim()) {
      newErrors.code = "Код киритилиши шарт";
    }
    if (!data.category || !data.category.trim()) {
      newErrors.category = "Категория танланиши шарт";
    }
    if (!data.unit || !data.unit.trim()) {
      newErrors.unit = "Бирлик танланиши шарт";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Yangi qator qo'shishni boshlash
  const handleStartAddNew = () => {
    setIsAddingNew(true);
    setEditingId(null);
    setNewMaterial({
      name: "",
      code: "",
      category: "",
      unit: "",
      type: "MATERIAL",
    });
    setErrors({});
  };

  // Yangi materialni saqlash
  const handleSaveNew = async () => {
    if (!validate(newMaterial)) return;

    const result = await createMaterial(newMaterial);
    if (result.success) {
      setIsAddingNew(false);
      setNewMaterial({ name: "", code: "", category: "", unit: "", type: "MATERIAL" });
      setErrors({});
    } else {
      setErrors({ submit: result.error || "Хатолик юз берди" });
    }
  };

  // Yangi materialni bekor qilish
  const handleCancelNew = () => {
    setIsAddingNew(false);
    setNewMaterial({ name: "", code: "", category: "", unit: "", type: "MATERIAL" });
    setErrors({});
  };

  // Tahrirlashni boshlash
  const handleStartEdit = (material: MaterialItem) => {
    setEditingId(material.resourceTypeId);
    setEditingData({
      name: material.materialType,
      code: material.code,
      category: material.categoryName || "",
      unit: material.unit || "",
      type: "MATERIAL",
    });
    setIsAddingNew(false);
    setErrors({});
  };

  // Tahrirlashni saqlash
  const handleSaveEdit = async (id: number) => {
    if (!editingData || !validate(editingData)) return;

    const result = await updateMaterial(id, editingData);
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
  const handleDeleteClick = (material: MaterialItem) => {
    setSelectedMaterial(material);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedMaterial) return { success: false };
    return await deleteMaterial(selectedMaterial.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedMaterial(null);
  };

  // ======================================
  // FILTER HANDLERS
  // ======================================
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setPage(0);
  };

  // ======================================
  // IMAGE HANDLERS
  // ======================================
  const handleImageClick = (url: string) => {
    if (!url || url.trim() === "") {
      return; // Rasm bo'sh bo'lsa hech narsa qilmaymiz
    }
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  };

  const handleImageUploadClick = (row: MaterialItem) => {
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

  // ======================================
  // IMPORT/EXPORT HANDLERS
  // ======================================
  const handleImport = () => {
    // Import logikasi - file upload va API ga yuborish
    // TODO: Implement import functionality
  };

  const handleExport = () => {
    // Export logikasi - Excel yoki CSV formatda yuklab olish
    // TODO: Implement export functionality
  };

  // ======================================
  // RENDER
  // ======================================
  return (
    <div className="p-5">
      {/* Filters */}
      <div className="grid grid-cols-7 gap-3 bg-gray-50 p-4 rounded-lg border mb-5">
        {/* Search */}
        <div className="col-span-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-gray-500" />
          <Input
            type="search"
            placeholder="Материалларни қидириш..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* Building select */}
        <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Объект танланг" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча объектлар</SelectItem>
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
            <SelectItem value="all">Барча категориялар</SelectItem>
            {categoriesAll?.map((cat: any) => (
              <SelectItem key={cat.id} value={cat.id.toString()}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Buttons */}
        <Button 
          className="flex items-center gap-2" 
          onClick={handleStartAddNew}
          disabled={isAddingNew}
        >
          <Plus className="w-4 h-4" /> Материал қўшиш
        </Button>
        <Button
          variant="outline"
          className="flex items-center gap-2"
          onClick={handleImport}
        >
          <Upload className="w-4 h-4" /> Импорт
        </Button>
        <Button
          variant="outline"
          className="flex items-center gap-2"
          onClick={handleExport}
        >
          <Download className="w-4 h-4" /> Экспорт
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
            setSelectAll(next.length > 0 && next.length === materials.length);
            return next;
          });
        }}
        onSelectAll={(checked) => {
          if (checked) {
            const allIds = materials.map((m) => Number(m.id));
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

      {/* Delete Confirmation Dialog */}
      <MaterialDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        material={selectedMaterial}
      />

      {/* Image Preview Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-4xl">
          <div className="flex justify-center">
            <img
              src={imagePreviewUrl}
              alt="Material"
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
              <label htmlFor="image-upload" className="cursor-pointer">
                <input
                  id="image-upload"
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

export default Materials;