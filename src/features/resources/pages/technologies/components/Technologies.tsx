import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus, Search, Trash2, X, Check, Star, Eye, Upload } from "lucide-react";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type { TechniqueCreateRequest, TechniqueItem } from "../types/techniqueTypes";
import { useTechniques } from "../hooks/useTechnique";
import { DataTable } from "@/components/common/DataTable";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { useAppToast } from "@/components/common/Toast";
import { api } from "@/shared/lib/axios";

const Technologies = () => {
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
      const saved = localStorage.getItem("technologies-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchQuery: parsed.searchQuery || "",
          selectedBuilding: parsed.selectedBuilding || "all",
          selectedCategory: parsed.selectedCategory || "all",
          selectedUnit: parsed.selectedUnit || "all",
          page: parsed.page ? Number(parsed.page) : 0,
          size: parsed.size ? Number(parsed.size) : 100,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    // Fallback to old localStorage for size if exists
    const oldSize = localStorage.getItem("technologies:pageSize");
    return {
      searchQuery: "",
      selectedBuilding: "all",
      selectedCategory: "all",
      selectedUnit: "all",
      page: 0,
      size: oldSize ? Number(oldSize) : 100,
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
      localStorage.setItem("technologies-page-filters", JSON.stringify(filtersToSave));
      // Eski localStorage key ni ham saqlash (backward compatibility)
      localStorage.setItem("technologies:pageSize", size.toString());
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchQuery, selectedBuilding, selectedCategory, selectedUnit, page, size]);

  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTechnique, setNewTechnique] = useState<TechniqueCreateRequest>({ name: "", code: "", category: "", unit: "", type: "TECHNIQUE" });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<TechniqueCreateRequest | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // Image states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] = useState<TechniqueItem | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const toast = useAppToast();
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();

  const { techniques, createTechnique, updateTechnique, deleteTechnique, refetch } = useTechniques({ page, size, search: searchQuery, type: "TECHNIQUE", buildingId: selectedBuilding !== "all" ? Number(selectedBuilding) : undefined, categoryId: selectedCategory !== "all" ? Number(selectedCategory) : undefined, unitId: selectedUnit !== "all" ? Number(selectedUnit) : undefined });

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

  const tableData = isAddingNew ? ([{ id: "new" as any, favorite: false, code: newTechnique.code, materialType: newTechnique.name, categoryName: "", unit: "", amount: 0, price: 0, moneyType: "", sourceName: "", createdAt: "", resourceTypeId: 0 } as unknown as TechniqueItem, ...techniques] as TechniqueItem[]) : techniques;

  const config: DataTableConfig<TechniqueItem> = {
    columns: [
      { id: "favorite", label: "", accessor: "favorite" as any, width: 5, render: (_v, row) => (
        <div className="flex items-center justify-center">
          {(row as any).id === ("new" as any) ? null : (
            <Star className={`w-4 h-4 cursor-pointer ${row.favorite ? "text-yellow-500 fill-yellow-500" : "text-gray-400"}`} onClick={(e) => { e.stopPropagation(); handleFavoriteToggle(row as any); }} />
          )}
        </div>
      )},
      { id: "image", label: "Расм", accessor: "url" as any, width: 6, render: (url: string, row: TechniqueItem) => {
        const hasImage = url && url.trim() !== "";
        return (
          <div className="flex items-center justify-center py-1">
            <div className="w-[60px] h-[60px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center" onClick={(e) => { e.stopPropagation(); if (hasImage) { handleImageClick(url); } else { handleImageUploadClick(row); } }}>
              {hasImage ? (<> <img src={url} alt="Rasm" className="w-full h-full object-cover" /> <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"> <Eye className="text-white" size={24} /> </div> </>) : (<> <Upload className="text-gray-400" size={24} /> <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"> <Upload className="text-gray-600" size={24} /> </div> </>)}
            </div>
          </div>
        );
      }},
      { id: "code", label: "Код", accessor: "code", width: 10, render: (v, row) => {
        const isNew = (row as any).id === ("new" as any);
        const isEditing = editingId === (row as any).resourceTypeId;
        if (isNew) return (<Input value={newTechnique.code} onClick={(e) => e.stopPropagation()} onChange={(e) => setNewTechnique({ ...newTechnique, code: e.target.value })} className={`h-8 ${errors.code ? "border-red-500" : ""}`} placeholder="Код" />);
        if (isEditing) return (<Input value={editingData?.code || ""} onClick={(e) => e.stopPropagation()} onChange={(e) => setEditingData({ ...editingData!, code: e.target.value })} className={`h-8 ${errors.code ? "border-red-500" : ""}`} />);
        return <div className="px-2 py-1">{v}</div>;
      }},
      { id: "materialType", label: "Техника номи", accessor: "materialType", width: 40, render: (v, row) => {
        const isNew = (row as any).id === ("new" as any);
        const isEditing = editingId === (row as any).resourceTypeId;
        if (isNew) return (<Input value={newTechnique.name} onClick={(e) => e.stopPropagation()} onChange={(e) => setNewTechnique({ ...newTechnique, name: e.target.value })} className={`h-8 ${errors.name ? "border-red-500" : ""}`} placeholder="Техника номи" />);
        if (isEditing) return (<Input value={editingData?.name || ""} onClick={(e) => e.stopPropagation()} onChange={(e) => setEditingData({ ...editingData!, name: e.target.value })} className={`h-8 ${errors.name ? "border-red-500" : ""}`} />);
        return (<div className="px-2 py-1" title={v}>{String(v).slice(0,30)}{String(v).length>30?"...":""}</div>);
      }},
      { id: "categoryName", label: "Категория", accessor: "categoryName", width: 15, render: (_v, row) => {
        const isNew = (row as any).id === ("new" as any);
        const isEditing = editingId === (row as any).resourceTypeId;
        if (isNew) return (
          <EditableCombobox
            value={newTechnique.category || ""}
            options={categoryOptions}
            onChange={(value) => setNewTechnique({ ...newTechnique, category: value })}
            placeholder="Танланг"
            allowCustomValue={true}
          />
        );
        if (isEditing) return (
          <EditableCombobox
            value={editingData?.category || ""}
            options={categoryOptions}
            onChange={(value) => setEditingData({ ...editingData!, category: value })}
            placeholder="Танланг"
            allowCustomValue={true}
          />
        );
        return <div className="px-2 py-1">{(row as any).categoryName}</div>;
      }},
      { id: "unit", label: "Бирлик", accessor: "unit", width: 10, render: (_v, row) => {
        const isNew = (row as any).id === ("new" as any);
        const isEditing = editingId === (row as any).resourceTypeId;
        if (isNew) return (
          <EditableCombobox
            value={newTechnique.unit || ""}
            options={unitOptions}
            onChange={(value) => setNewTechnique({ ...newTechnique, unit: value })}
            placeholder="Танланг"
            allowCustomValue={true}
          />
        );
        if (isEditing) return (
          <EditableCombobox
            value={editingData?.unit || ""}
            options={unitOptions}
            onChange={(value) => setEditingData({ ...editingData!, unit: value })}
            placeholder="Танланг"
            allowCustomValue={true}
          />
        );
        return <div className="px-2 py-1">{(row as any).unit}</div>;
      }},
      { id: "amount", label: "Миқдор", accessor: "amount", width: 10, render: (v) => <div className="px-2 py-1">{v || 0}</div> },
      { id: "price", label: "Нарх", accessor: "price", width: 10, render: (v) => <div className="px-2 py-1">{v || 0} </div> },
      { id: "totalPrice", label: "Умумий нарх", accessor: "amount", width: 12, render: (_v, r) => (
        <div className="px-2 py-1">{(((r as any).amount || 0) * ((r as any).price || 0)).toLocaleString()}</div>
      ) },
      { id: "sourceName", label: "Манба", accessor: "sourceName", width: 15, render: (v) => <div className="px-2 py-1">{v}</div> },
      { id: "createdAt", label: "Яратилган", accessor: "createdAt", width: 10, render: (v) => <div className="px-2 py-1">{v && v !== "9999-12-31T00:00:00" ? new Date(v).toLocaleDateString("uz-UZ") : "-"}</div> },
    ],
    actions: [
      { label: "Сақлаш", icon: <Check className="w-4 h-4 text-green-600" />, onClick: () => handleSaveNew(), show: (row) => (row as any).id === ("new" as any), variant: "ghost" },
      { label: "Бекор қилиш", icon: <X className="w-4 h-4 text-red-600" />, onClick: () => handleCancelNew(), show: (row) => (row as any).id === ("new" as any), variant: "ghost" },
      { label: "Сақлаш", icon: <Check className="w-4 h-4 text-green-600" />, onClick: (row) => handleSaveEdit((row as any).resourceTypeId), show: (row) => editingId === (row as any).resourceTypeId, variant: "ghost" },
      { label: "Бекор қилиш", icon: <X className="w-4 h-4 text-red-600" />, onClick: () => handleCancelEdit(), show: (row) => editingId === (row as any).resourceTypeId, variant: "ghost" },
      { label: "Ўчириш", icon: <Trash2 className="w-4 h-4 text-red-600" />, onClick: (row) => handleDeleteClick(row as any), show: (row) => editingId !== (row as any).resourceTypeId && (row as any).id !== ("new" as any), variant: "destructive" },
    ],
    enableSelection: true,
    enablePagination: false,
    emptyMessage: "Ҳеч қандай техника топилмади",
    onRowClick: (row) => {
      if ((row as any).id === ("new" as any)) return;
      const isEditing = editingId === (row as any).resourceTypeId;
      if (!isEditing && editingId === null) { handleStartEdit(row as any); }
    },
  };

  const handleFavoriteToggle = async (item: TechniqueItem) => {
    try { await updateFavorite("ResourceTypeEntity", item.resourceTypeId, !Boolean(item.favorite)); await refetch(); } catch {}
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

  const handleImageUploadClick = (row: TechniqueItem) => {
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

  const validate = (data: TechniqueCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};
    if (!data.name.trim()) newErrors.name = "Техника номи киритилиши шарт";
    if (!data.code.trim()) newErrors.code = "Код киритилиши шарт";
    if (!data.category || !data.category.trim()) newErrors.category = "Категория танланиши шарт";
    if (!data.unit || !data.unit.trim()) newErrors.unit = "Бирлик танланиши шарт";
    setErrors(newErrors); return Object.keys(newErrors).length === 0;
  };

  const handleStartAddNew = () => { setIsAddingNew(true); setEditingId(null); setNewTechnique({ name: "", code: "", category: "", unit: "", type: "TECHNIQUE" }); setErrors({}); };
  const handleSaveNew = async () => { if (!validate(newTechnique)) return; const result = await createTechnique(newTechnique); if (result.success) { setIsAddingNew(false); setNewTechnique({ name: "", code: "", category: "", unit: "", type: "TECHNIQUE" }); setErrors({}); } else { setErrors({ submit: result.error || "Хатолик юз берди" }); } };
  const handleCancelNew = () => { setIsAddingNew(false); setNewTechnique({ name: "", code: "", category: "", unit: "", type: "TECHNIQUE" }); setErrors({}); };

  const handleStartEdit = (item: TechniqueItem) => { setEditingId(item.resourceTypeId); setEditingData({ name: item.materialType, code: item.code, category: item.categoryName || "", unit: item.unit || "", type: "TECHNIQUE" }); setIsAddingNew(false); setErrors({}); };
  const handleSaveEdit = async (id: number) => { if (!editingData || !validate(editingData)) return; const result = await updateTechnique(id, editingData); if (result.success) { setEditingId(null); setEditingData(null); setErrors({}); } else { setErrors({ submit: result.error || "Хатолик юз берди" }); } };
  const handleCancelEdit = () => { setEditingId(null); setEditingData(null); setErrors({}); };
  const handleDeleteClick = async (item: TechniqueItem) => { await deleteTechnique(item.resourceTypeId); };

  return (
    <div className="p-5">
      <div className="grid grid-cols-7 gap-3 bg-gray-50 p-4 rounded-lg border mb-5">
        <div className="col-span-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-gray-500" />
          <Input type="search" placeholder="Технологияларни қидириш..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }} />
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

        <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Объект танланг" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Объектлар</SelectItem>
            {buildings?.map((item: any) => (<SelectItem key={item.id} value={item.id.toString()}>{item.name}</SelectItem>))}
          </SelectContent>
        </Select>

        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Категория танланг" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Категориялар</SelectItem>
            {categoriesAll?.map((cat: any) => (<SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>))}
          </SelectContent>
        </Select>

        <Select value={selectedUnit} onValueChange={setSelectedUnit}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Бирлик танланг" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Бирликлар</SelectItem>
            {unit?.map((u: any) => (<SelectItem key={u.id} value={u.id.toString()}>{u.code}</SelectItem>))}
          </SelectContent>
        </Select>

        <Button className="flex items-center gap-2 bg-[#635bff] text-white" onClick={handleStartAddNew} disabled={isAddingNew}>
          <Plus className="w-4 h-4" /> Техника қўшиш
        </Button>
      </div>

      {errors.submit && (<div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">{errors.submit}</div>)}

      <DataTable data={tableData} config={config} selectedRows={selectedIds} onSelectRow={(id) => {
        if (id === ("new" as any)) return;
        setSelectedIds((prev) => { const exists = prev.includes(Number(id)); const next = exists ? prev.filter((x) => x !== Number(id)) : [...prev, Number(id)]; setSelectAll(next.length > 0 && next.length === techniques.length); return next; });
      }} onSelectAll={(checked) => { if (checked) { const allIds = techniques.map((m) => Number(m.id)); setSelectedIds(allIds); setSelectAll(true); } else { setSelectedIds([]); setSelectAll(false); } }} selectAll={selectAll} modifiedRows={editingId !== null ? [editingId] : []} />
      
      {/* Image Preview Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-4xl">
          <div className="flex justify-center">
            <img
              src={imagePreviewUrl}
              alt="Technique"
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
              <label htmlFor="image-upload-tech" className="cursor-pointer">
                <input
                  id="image-upload-tech"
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

export default Technologies;


