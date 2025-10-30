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
import { Plus, Upload, Download, Search, Trash2, X, Check, Star } from "lucide-react";
// import { Checkbox } from "@/components/ui/checkbox";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type {
  MaterialCreateRequest,
  MaterialItem,
} from "../types/material";
import { useMaterials } from "../hooks/useMaterial";
import { MaterialDeleteDialog } from "./MaterialDeleteDialog";
import { DataTable } from "@/components/common/DataTable";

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
    category_id: 0,
    unit_id: 0,
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<MaterialCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // ======================================
  // HOOKS
  // ======================================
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
    categoryId:
      selectedCategory !== "all" ? Number(selectedCategory) : undefined,
  });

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
        id: "code",
        label: "Kod",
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
                placeholder="Kod"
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
        label: "Material nomi",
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
                placeholder="Material nomi"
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
        label: "Kategoriya",
        accessor: "categoryName",
        width: 15,
        render: (_v, row) => {
          const isNew = (row as any).id === ("new" as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <Select
                value={newMaterial.category_id.toString()}
                onValueChange={(value) => setNewMaterial({ ...newMaterial, category_id: Number(value) })}
              >
                <SelectTrigger className={`h-8 ${errors.category_id ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Tanlang" />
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
                value={newMaterial.unit_id.toString()}
                onValueChange={(value) => setNewMaterial({ ...newMaterial, unit_id: Number(value) })}
              >
                <SelectTrigger className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Tanlang" />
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
      { id: "amount", label: "Miqdor", accessor: "amount", width: 10, render: (v) => <div className="px-2 py-1">{v || 0}</div> },
      { id: "price", label: "Narx", accessor: "price", width: 10, render: (v, r) => <div className="px-2 py-1">{v || 0} {(r as any).moneyType}</div> },
      { id: "sourceName", label: "Manba", accessor: "sourceName", width: 15, render: (v) => <div className="px-2 py-1">{v}</div> },
      { id: "createdAt", label: "Yaratilgan", accessor: "createdAt", width: 10, render: (v) => <div className="px-2 py-1">{v && v !== "9999-12-31T00:00:00" ? new Date(v).toLocaleDateString("uz-UZ") : "-"}</div> },
    ],
    actions: [
      {
        label: "Saqlash",
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: () => handleSaveNew(),
        show: (row) => (row as any).id === ("new" as any),
        variant: "ghost",
      },
      {
        label: "Bekor qilish",
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelNew(),
        show: (row) => (row as any).id === ("new" as any),
        variant: "ghost",
      },
      {
        label: "Saqlash",
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: (row) => handleSaveEdit((row as any).resourceTypeId),
        show: (row) => editingId === (row as any).resourceTypeId,
        variant: "ghost",
      },
      {
        label: "Bekor qilish",
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelEdit(),
        show: (row) => editingId === (row as any).resourceTypeId,
        variant: "ghost",
      },
      {
        label: "O'chirish",
        icon: <Trash2 className="w-4 h-4" />,
        onClick: (row) => handleDeleteClick(row as any),
        show: (row) => editingId !== (row as any).resourceTypeId && (row as any).id !== ("new" as any),
        variant: "destructive",
      },
    ],
    enableSelection: true,
    enablePagination: false,
    emptyMessage: "Hech qanday material topilmadi",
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
      newErrors.name = "Material nomi kiritilishi shart";
    }
    if (!data.code.trim()) {
      newErrors.code = "Kod kiritilishi shart";
    }
    if (!data.category_id || data.category_id === 0) {
      newErrors.category_id = "Kategoriya tanlanishi shart";
    }
    if (!data.unit_id || data.unit_id === 0) {
      newErrors.unit_id = "Birlik tanlanishi shart";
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
      category_id: 0,
      unit_id: 0,
    });
    setErrors({});
  };

  // Yangi materialni saqlash
  const handleSaveNew = async () => {
    if (!validate(newMaterial)) return;

    const result = await createMaterial(newMaterial);
    if (result.success) {
      setIsAddingNew(false);
      setNewMaterial({ name: "", code: "", category_id: 0, unit_id: 0 });
      setErrors({});
    } else {
      setErrors({ submit: result.error || "Xatolik yuz berdi" });
    }
  };

  // Yangi materialni bekor qilish
  const handleCancelNew = () => {
    setIsAddingNew(false);
    setNewMaterial({ name: "", code: "", category_id: 0, unit_id: 0 });
    setErrors({});
  };

  // Tahrirlashni boshlash
  const handleStartEdit = (material: MaterialItem) => {
    setEditingId(material.resourceTypeId);
    setEditingData({
      name: material.materialType,
      code: material.code,
      category_id: material.categoryId,
      unit_id: material.unitId,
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
      setErrors({ submit: result.error || "Xatolik yuz berdi" });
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
            placeholder="Materiallarni qidirish..."
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>

        {/* Building select */}
        <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Obyekt tanlang" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barcha obyektlar</SelectItem>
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
            <SelectValue placeholder="Kategoriya tanlang" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barcha kategoriyalar</SelectItem>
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
          <Plus className="w-4 h-4" /> Material qo'shish
        </Button>
        <Button
          variant="outline"
          className="flex items-center gap-2"
          onClick={handleImport}
        >
          <Upload className="w-4 h-4" /> Import
        </Button>
        <Button
          variant="outline"
          className="flex items-center gap-2"
          onClick={handleExport}
        >
          <Download className="w-4 h-4" /> Export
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
    </div>
  );
};

export default Materials;