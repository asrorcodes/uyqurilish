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
import { Plus, Search, Trash2, X, Check, Star } from "lucide-react";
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
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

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
                value={newInstrument.code}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setNewInstrument({ ...newInstrument, code: e.target.value })}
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
        label: "Instrument nomi",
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
                placeholder="Instrument nomi"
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
                value={newInstrument.category_id.toString()}
                onValueChange={(value) => setNewInstrument({ ...newInstrument, category_id: Number(value) })}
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
                value={newInstrument.unit_id.toString()}
                onValueChange={(value) => setNewInstrument({ ...newInstrument, unit_id: Number(value) })}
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
    emptyMessage: "Hech qanday instrument topilmadi",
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