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
import { Plus, Search, Trash2, X, Check } from "lucide-react";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type {
  InstrumentCreateRequest,
  InstrumentItem,
} from "../types/instrumentTypes";
import { useInstruments } from "../hooks/useInstrument";
import { InstrumentDeleteDialog } from "./Instrumentdeletedialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const Instruments = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [size] = useState(10);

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

  // ======================================
  // HOOKS
  // ======================================
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();

  // Instruments hook with filters
  const {
    instruments,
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
  // Custom table ishlatamiz - columns va actions endi kerak emas

  // ======================================
  // CRUD HANDLERS
  // ======================================

  // Validatsiya
  const validate = (data: InstrumentCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name.trim()) {
      newErrors.name = "Instrument nomi kiritilishi shart";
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
      setErrors({ submit: result.error || "Xatolik yuz berdi" });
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
          onClick={handleStartAddNew}
          disabled={isAddingNew}
        >
          <Plus className="w-4 h-4" /> Instrument qo'shish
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
                Instrument nomi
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
                    value={newInstrument.code}
                    onChange={(e) =>
                      setNewInstrument({ ...newInstrument, code: e.target.value })
                    }
                    placeholder="Kod"
                    className={`h-8 ${errors.code ? "border-red-500" : ""}`}
                  />
                </TableCell>
                <TableCell className="border border-gray-200 p-1">
                  <Input
                    value={newInstrument.name}
                    onChange={(e) =>
                      setNewInstrument({ ...newInstrument, name: e.target.value })
                    }
                    placeholder="Instrument nomi"
                    className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                  />
                </TableCell>
                <TableCell className="border border-gray-200 p-1">
                  <Select
                    value={newInstrument.category_id.toString()}
                    onValueChange={(value) =>
                      setNewInstrument({
                        ...newInstrument,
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
                    value={newInstrument.unit_id.toString()}
                    onValueChange={(value) =>
                      setNewInstrument({ ...newInstrument, unit_id: Number(value) })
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

            {/* Mavjud instrumentlar */}
            {instruments.length === 0 && !isAddingNew ? (
              <TableRow>
                <TableCell
                  colSpan={10}
                  className="text-center py-8 text-gray-500 border border-gray-200"
                >
                  Hech qanday instrument topilmadi
                </TableCell>
              </TableRow>
            ) : (
              instruments.map((instrument, index) => {
                const isEditing = editingId === instrument.resourceTypeId;
                return (
                  <TableRow
                    key={instrument.id}
                    onClick={() => {
                      if (!isEditing && !isAddingNew && editingId === null) {
                        handleStartEdit(instrument);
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
                        <div className="px-2 py-1">{instrument.code}</div>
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
                        <div className="px-2 py-1">{instrument.materialType}</div>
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
                        <div className="px-2 py-1">{instrument.categoryName}</div>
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
                        <div className="px-2 py-1">{instrument.unit}</div>
                      )}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {instrument.amount || 0}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {instrument.price || 0} {instrument.moneyType}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {instrument.sourceName}
                    </TableCell>
                    <TableCell className="border border-gray-200 px-2 py-1">
                      {instrument.createdAt &&
                      instrument.createdAt !== "9999-12-31T00:00:00"
                        ? new Date(instrument.createdAt).toLocaleDateString(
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
                            onClick={() => handleSaveEdit(instrument.resourceTypeId)}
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
                            onClick={() => handleDeleteClick(instrument)}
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