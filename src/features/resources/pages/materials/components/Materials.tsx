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
import { Plus, Upload, Download, Search, Trash2, X, Check } from "lucide-react";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type {
  MaterialCreateRequest,
  MaterialItem,
} from "../types/material";
import { useMaterials } from "../hooks/useMaterial";
import { MaterialDeleteDialog } from "./MaterialDeleteDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const Materials = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [size] = useState(10);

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

  // ======================================
  // TABLE CONFIGURATION
  // ======================================
  // Custom table ishlatamiz - columns va actions endi kerak emas

  // ======================================
  // CRUD HANDLERS
  // ======================================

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

      {/* Custom Inline Table */}
      <div className="border border-gray-200 rounded-md overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-100">
              <TableHead className="border border-gray-200 text-center font-bold text-black w-16">
                #
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Kod
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Material nomi
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Kategoriya
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Birlik
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Miqdor
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Narx
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Manba
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black">
                Yaratilgan
              </TableHead>
              <TableHead className="border border-gray-200 font-bold text-black text-center w-32">
                Amallar
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {/* Yangi qator qo'shish */}
            {isAddingNew && (
              <TableRow className="bg-blue-50">
                <TableCell className="border border-gray-200 text-center">
                  <Plus className="w-4 h-4 inline" />
                </TableCell>
                <TableCell className="border border-gray-200 p-1">
                  <Input
                    value={newMaterial.code}
                    onChange={(e) =>
                      setNewMaterial({ ...newMaterial, code: e.target.value })
                    }
                    placeholder="Kod"
                    className={`h-8 ${errors.code ? "border-red-500" : ""}`}
                  />
                </TableCell>
                <TableCell className="border border-gray-200 p-1">
                  <Input
                    value={newMaterial.name}
                    onChange={(e) =>
                      setNewMaterial({ ...newMaterial, name: e.target.value })
                    }
                    placeholder="Material nomi"
                    className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                  />
                </TableCell>
                <TableCell className="border border-gray-200 p-1">
                  <Select
                    value={newMaterial.category_id.toString()}
                    onValueChange={(value) =>
                      setNewMaterial({
                        ...newMaterial,
                        category_id: Number(value),
                      })
                    }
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
                </TableCell>
                <TableCell className="border border-gray-200 p-1">
                  <Select
                    value={newMaterial.unit_id.toString()}
                    onValueChange={(value) =>
                      setNewMaterial({ ...newMaterial, unit_id: Number(value) })
                    }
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
                </TableCell>
                <TableCell className="border border-gray-200 text-center">-</TableCell>
                <TableCell className="border border-gray-200 text-center">-</TableCell>
                <TableCell className="border border-gray-200 text-center">-</TableCell>
                <TableCell className="border border-gray-200 text-center">-</TableCell>
                <TableCell className="border border-gray-200 p-1">
                  <div className="flex gap-1 justify-center">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleSaveNew}
                      className="h-7 w-7 p-0 hover:bg-green-100"
                    >
                      <Check className="w-4 h-4 text-green-600" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCancelNew}
                      className="h-7 w-7 p-0 hover:bg-red-100"
                    >
                      <X className="w-4 h-4 text-red-600" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )}

            {/* Mavjud materiallar */}
            {materials.length === 0 && !isAddingNew ? (
              <TableRow>
                <TableCell
                  colSpan={10}
                  className="text-center py-8 text-gray-500 border border-gray-200"
                >
                  Hech qanday material topilmadi
                </TableCell>
              </TableRow>
            ) : (
              materials.map((material, index) => {
                const isEditing = editingId === material.resourceTypeId;
                return (
                  <TableRow
                    key={material.id}
                    onClick={() => {
                      if (!isEditing && !isAddingNew && editingId === null) {
                        handleStartEdit(material);
                      }
                    }}
                    className={`hover:bg-gray-50 transition-colors ${
                      isEditing ? "bg-yellow-50" : "cursor-pointer"
                    }`}
                  >
                    <TableCell className="border border-gray-200 text-center">
                      {index + 1}
                    </TableCell>
                    <TableCell className="border border-gray-200 p-1">
                      {isEditing ? (
                        <Input
                          value={editingData?.code || ""}
                          onChange={(e) =>
                            setEditingData({
                              ...editingData!,
                              code: e.target.value,
                            })
                          }
                          className={`h-8 ${errors.code ? "border-red-500" : ""}`}
                        />
                      ) : (
                        <div className="px-2 py-1">{material.code}</div>
                      )}
                    </TableCell>
                    <TableCell className="border border-gray-200 p-1">
                      {isEditing ? (
                        <Input
                          value={editingData?.name || ""}
                          onChange={(e) =>
                            setEditingData({
                              ...editingData!,
                              name: e.target.value,
                            })
                          }
                          className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                        />
                      ) : (
                        <div className="px-2 py-1">{material.materialType}</div>
                      )}
                    </TableCell>
                    <TableCell className="border border-gray-200 p-1">
                      {isEditing ? (
                        <Select
                          value={editingData?.category_id.toString() || "0"}
                          onValueChange={(value) =>
                            setEditingData({
                              ...editingData!,
                              category_id: Number(value),
                            })
                          }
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
                      ) : (
                        <div className="px-2 py-1">{material.categoryName}</div>
                      )}
                    </TableCell>
                    <TableCell className="border border-gray-200 p-1">
                      {isEditing ? (
                        <Select
                          value={editingData?.unit_id.toString() || "0"}
                          onValueChange={(value) =>
                            setEditingData({
                              ...editingData!,
                              unit_id: Number(value),
                            })
                          }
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
                      ) : (
                        <div className="px-2 py-1">{material.unit}</div>
                      )}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {material.amount || 0}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {material.price || 0} {material.moneyType}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {material.sourceName}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {material.createdAt &&
                      material.createdAt !== "9999-12-31T00:00:00"
                        ? new Date(material.createdAt).toLocaleDateString(
                            "uz-UZ"
                          )
                        : "-"}
                    </TableCell>
                    <TableCell className="border border-gray-200 p-1" onClick={(e) => e.stopPropagation()}>
                      {isEditing ? (
                        <div className="flex gap-1 justify-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleSaveEdit(material.resourceTypeId)}
                            className="h-7 w-7 p-0 hover:bg-green-100"
                            title="Saqlash"
                          >
                            <Check className="w-4 h-4 text-green-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleCancelEdit}
                            className="h-7 w-7 p-0 hover:bg-red-100"
                            title="Bekor qilish"
                          >
                            <X className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-1 justify-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteClick(material)}
                            disabled={isAddingNew || editingId !== null}
                            className="h-7 w-7 p-0 hover:bg-red-100"
                            title="O'chirish"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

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