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
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import { DataTable } from "@/components/common/DataTable";
import type {
  DataTableAction,
  DataTableColumn,
  InstrumentCreateRequest,
  InstrumentItem,
} from "../types/instrumentTypes";
import { useInstruments } from "../hooks/useInstrument";
import { InstrumentDialog } from "./Instrumentdialog";
import { InstrumentDeleteDialog } from "./Instrumentdeletedialog";

const Instruments = () => {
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
  const [selectedInstrument, setSelectedInstrument] =
    useState<InstrumentItem | null>(null);

  // ======================================
  // HOOKS
  // ======================================
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();

  // Instruments hook with filters
  const {
    instruments,
    loading,
    error,
    metadata,
    createInstrument,
    updateInstrument,
    deleteInstrument,
  } = useInstruments({
    page,
    size,
    search: searchQuery,
    type: "INSTRUMENT",
    buildingId:
      selectedBuilding !== "all" ? Number(selectedBuilding) : undefined,
    categoryId:
      selectedCategory !== "all" ? Number(selectedCategory) : undefined,
  });

  // ======================================
  // TABLE CONFIGURATION
  // ======================================
  const columns: DataTableColumn<InstrumentItem>[] = [
    {
      id: "code",
      label: "Kod",
      accessor: "code",
      width: 10,
    },
    {
      id: "materialType",
      label: "Instrument nomi",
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

  const actions: DataTableAction<InstrumentItem>[] = [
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
  const handleAddInstrument = () => {
    setSelectedInstrument(null);
    setIsDialogOpen(true);
  };

  // Edit handler
  const handleEdit = (instrument: InstrumentItem) => {
    setSelectedInstrument(instrument);
    setIsDialogOpen(true);
  };

  // Delete click handler
  const handleDeleteClick = (instrument: InstrumentItem) => {
    setSelectedInstrument(instrument);
    setIsDeleteDialogOpen(true);
  };

  // Submit handler (Create or Update)
  const handleSubmit = async (data: InstrumentCreateRequest) => {
    if (selectedInstrument) {
      // Update existing instrument
      return await updateInstrument(selectedInstrument.resourceTypeId, data);
    } else {
      // Create new instrument
      return await createInstrument(data);
    }
  };

  // Delete confirm handler
  const handleDeleteConfirm = async () => {
    if (!selectedInstrument) return { success: false };
    return await deleteInstrument(selectedInstrument.resourceTypeId);
  };

  // Close dialogs
  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedInstrument(null);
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
      <div className="grid grid-cols-4 gap-3 bg-gray-50 p-4 rounded-lg border mb-5">
        {/* Search */}
        <div className="col-span-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-gray-500" />
          <Input
            type="search"
            placeholder="Instrumentlarni qidirish..."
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

        {/* Add button */}
        <Button
          className="flex items-center gap-2"
          onClick={handleAddInstrument}
        >
          <Plus className="w-4 h-4" /> Instrument qo'shish
        </Button>
      </div>

      {/* Data Table */}
      <DataTable
        data={instruments}
        config={{
          columns,
          actions,
          enablePagination: false,
          enableSelection: true,
          emptyMessage: "Hech qanday instrument topilmadi",
        }}
      />

      {/* Create/Edit Dialog */}
      <InstrumentDialog
        open={isDialogOpen}
        onClose={handleCloseDialog}
        onSubmit={handleSubmit}
        instrument={selectedInstrument}
        categories={categoriesAll || []}
        units={unit || []}
      />

      {/* Delete Confirmation Dialog */}
      <InstrumentDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        instrument={selectedInstrument}
      />
    </div>
  );
};

export default Instruments;