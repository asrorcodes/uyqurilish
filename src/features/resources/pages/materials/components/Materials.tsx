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
import { Plus, Upload, Download, Search, Pencil, Trash2 } from "lucide-react";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import { DataTable } from "@/components/common/DataTable";
import type {
  DataTableAction,
  DataTableColumn,
  MaterialCreateRequest,
  MaterialItem,
} from "../types/material";
import { useMaterials } from "../hooks/useMaterial";
import { MaterialDialog } from "./MaterialDialog";
import { MaterialDeleteDialog } from "./MaterialDeleteDialog";

const Materials = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] =
    useState<MaterialItem | null>(null);

  // ======================================
  // HOOKS
  // ======================================
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();

  // Materials hook with filters
  const {
    materials,
    loading,
    error,
    metadata,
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
  const columns: DataTableColumn<MaterialItem>[] = [
    {
      id: "code",
      label: "Kod",
      accessor: "code",
      width: 10,
    },
    {
      id: "materialType",
      label: "Material nomi",
      accessor: "materialType",
      width: 50,
    },
    {
      id: "categoryName",
      label: "Kategoriya",
      accessor: "categoryName",
      width: 15,
    },
    {
      id: "unit",
      label: "Birlik",
      accessor: "unit",
      width: 10,
    },
    {
      id: "amount",
      label: "Miqdor",
      accessor: "amount",
      width: 10,
      render: (value) => value || "0",
    },
    {
      id: "price",
      label: "Narx",
      accessor: "price",
      width: 10,
      render: (value, row) => {
        return `${value || 0} ${row.moneyType}`;
      },
    },
    {
      id: "sourceName",
      label: "Manba",
      accessor: "sourceName",
      width: 10,
    },
    {
      id: "createdAt",
      label: "Yaratilgan",
      accessor: "createdAt",
      width: 10,
      render: (value) => {
        if (!value || value === "9999-12-31T00:00:00") return "-";
        return new Date(value).toLocaleDateString("uz-UZ");
      },
    },
  ];

  const actions: DataTableAction<MaterialItem>[] = [
    {
      label: "Tahrirlash",
      icon: <Pencil className="w-4 h-4" />,
      onClick: (row) => handleEdit(row),
      variant: "outline",
    },
    {
      label: "O'chirish",
      icon: <Trash2 className="w-4 h-4" />,
      onClick: (row) => handleDeleteClick(row),
      variant: "destructive",
    },
  ];

  // ======================================
  // CRUD HANDLERS
  // ======================================

  // Create handler
  const handleAddMaterial = () => {
    setSelectedMaterial(null);
    setIsDialogOpen(true);
  };

  // Edit handler
  const handleEdit = (material: MaterialItem) => {
    setSelectedMaterial(material);
    setIsDialogOpen(true);
  };

  // Delete click handler
  const handleDeleteClick = (material: MaterialItem) => {
    setSelectedMaterial(material);
    setIsDeleteDialogOpen(true);
  };

  // Submit handler (Create or Update)
  const handleSubmit = async (data: MaterialCreateRequest) => {
    if (selectedMaterial) {
      // Update existing material
      return await updateMaterial(selectedMaterial.resourceTypeId, data);
    } else {
      // Create new material
      return await createMaterial(data);
    }
  };

  // Delete confirm handler
  const handleDeleteConfirm = async () => {
    if (!selectedMaterial) return { success: false };
    return await deleteMaterial(selectedMaterial.resourceTypeId);
  };

  // Close dialogs
  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedMaterial(null);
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
        <Button className="flex items-center gap-2" onClick={handleAddMaterial}>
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

      {/* Data Table */}
      <DataTable
        data={materials}
        config={{
          columns,
          actions,
          enablePagination: false,
          enableSelection: true,
          emptyMessage: "Hech qanday material topilmadi",
        }}
      />

      {/* Create/Edit Dialog */}
      <MaterialDialog
        open={isDialogOpen}
        onClose={handleCloseDialog}
        onSubmit={handleSubmit}
        material={selectedMaterial}
        categories={categoriesAll || []}
        units={unit || []}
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