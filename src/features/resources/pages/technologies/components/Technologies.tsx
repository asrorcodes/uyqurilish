import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus, Search, Trash2, X, Check, Star } from "lucide-react";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type { TechniqueCreateRequest, TechniqueItem } from "../types/techniqueTypes";
import { useTechniques } from "../hooks/useTechnique";
import { DataTable } from "@/components/common/DataTable";

const Technologies = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [size] = useState(100);

  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTechnique, setNewTechnique] = useState<TechniqueCreateRequest>({ name: "", code: "", category_id: 0, unit_id: 0 });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<TechniqueCreateRequest | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();

  const { techniques, createTechnique, updateTechnique, deleteTechnique, refetch } = useTechniques({ page, size, search: searchQuery, type: "TECHNIQUE", buildingId: selectedBuilding !== "all" ? Number(selectedBuilding) : undefined, categoryId: selectedCategory !== "all" ? Number(selectedCategory) : undefined, unitId: selectedUnit !== "all" ? Number(selectedUnit) : undefined });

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
          <Select value={newTechnique.category_id.toString()} onValueChange={(value) => setNewTechnique({ ...newTechnique, category_id: Number(value) })}>
            <SelectTrigger className={`h-8 ${errors.category_id ? "border-red-500" : ""}`}><SelectValue placeholder="Танланг" /></SelectTrigger>
            <SelectContent>{categoriesAll?.map((cat: any) => (<SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>))}</SelectContent>
          </Select>
        );
        if (isEditing) return (
          <Select value={editingData?.category_id.toString() || "0"} onValueChange={(value) => setEditingData({ ...editingData!, category_id: Number(value) })}>
            <SelectTrigger className={`h-8 ${errors.category_id ? "border-red-500" : ""}`}><SelectValue /></SelectTrigger>
            <SelectContent>{categoriesAll?.map((cat: any) => (<SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>))}</SelectContent>
          </Select>
        );
        return <div className="px-2 py-1">{(row as any).categoryName}</div>;
      }},
      { id: "unit", label: "Бирлик", accessor: "unit", width: 10, render: (_v, row) => {
        const isNew = (row as any).id === ("new" as any);
        const isEditing = editingId === (row as any).resourceTypeId;
        if (isNew) return (
          <Select value={newTechnique.unit_id.toString()} onValueChange={(value) => setNewTechnique({ ...newTechnique, unit_id: Number(value) })}>
            <SelectTrigger className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`}><SelectValue placeholder="Танланг" /></SelectTrigger>
            <SelectContent>{unit?.map((u: any) => (<SelectItem key={u.id} value={u.id.toString()}>{u.code}</SelectItem>))}</SelectContent>
          </Select>
        );
        if (isEditing) return (
          <Select value={editingData?.unit_id.toString() || "0"} onValueChange={(value) => setEditingData({ ...editingData!, unit_id: Number(value) })}>
            <SelectTrigger className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`}><SelectValue /></SelectTrigger>
            <SelectContent>{unit?.map((u: any) => (<SelectItem key={u.id} value={u.id.toString()}>{u.code}</SelectItem>))}</SelectContent>
          </Select>
        );
        return <div className="px-2 py-1">{(row as any).unit}</div>;
      }},
      { id: "amount", label: "Миқдор", accessor: "amount", width: 10, render: (v) => <div className="px-2 py-1">{v || 0}</div> },
      { id: "price", label: "Нарх", accessor: "price", width: 10, render: (v, r) => <div className="px-2 py-1">{v || 0} {(r as any).moneyType}</div> },
      { id: "sourceName", label: "Манба", accessor: "sourceName", width: 15, render: (v) => <div className="px-2 py-1">{v}</div> },
      { id: "createdAt", label: "Яратилган", accessor: "createdAt", width: 10, render: (v) => <div className="px-2 py-1">{v && v !== "9999-12-31T00:00:00" ? new Date(v).toLocaleDateString("uz-UZ") : "-"}</div> },
    ],
    actions: [
      { label: "Сақлаш", icon: <Check className="w-4 h-4 text-green-600" />, onClick: () => handleSaveNew(), show: (row) => (row as any).id === ("new" as any), variant: "ghost" },
      { label: "Бекор қилиш", icon: <X className="w-4 h-4 text-red-600" />, onClick: () => handleCancelNew(), show: (row) => (row as any).id === ("new" as any), variant: "ghost" },
      { label: "Сақлаш", icon: <Check className="w-4 h-4 text-green-600" />, onClick: (row) => handleSaveEdit((row as any).resourceTypeId), show: (row) => editingId === (row as any).resourceTypeId, variant: "ghost" },
      { label: "Бекор қилиш", icon: <X className="w-4 h-4 text-red-600" />, onClick: () => handleCancelEdit(), show: (row) => editingId === (row as any).resourceTypeId, variant: "ghost" },
      { label: "Ўчириш", icon: <Trash2 className="w-4 h-4" />, onClick: (row) => handleDeleteClick(row as any), show: (row) => editingId !== (row as any).resourceTypeId && (row as any).id !== ("new" as any), variant: "destructive" },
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

  const validate = (data: TechniqueCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};
    if (!data.name.trim()) newErrors.name = "Техника номи киритилиши шарт";
    if (!data.code.trim()) newErrors.code = "Код киритилиши шарт";
    if (!data.category_id || data.category_id === 0) newErrors.category_id = "Категория танланиши шарт";
    if (!data.unit_id || data.unit_id === 0) newErrors.unit_id = "Бирлик танланиши шарт";
    setErrors(newErrors); return Object.keys(newErrors).length === 0;
  };

  const handleStartAddNew = () => { setIsAddingNew(true); setEditingId(null); setNewTechnique({ name: "", code: "", category_id: 0, unit_id: 0 }); setErrors({}); };
  const handleSaveNew = async () => { if (!validate(newTechnique)) return; const result = await createTechnique(newTechnique); if (result.success) { setIsAddingNew(false); setNewTechnique({ name: "", code: "", category_id: 0, unit_id: 0 }); setErrors({}); } else { setErrors({ submit: result.error || "Хатолик юз берди" }); } };
  const handleCancelNew = () => { setIsAddingNew(false); setNewTechnique({ name: "", code: "", category_id: 0, unit_id: 0 }); setErrors({}); };

  const handleStartEdit = (item: TechniqueItem) => { setEditingId(item.resourceTypeId); setEditingData({ name: item.materialType, code: item.code, category_id: item.categoryId, unit_id: item.unitId }); setIsAddingNew(false); setErrors({}); };
  const handleSaveEdit = async (id: number) => { if (!editingData || !validate(editingData)) return; const result = await updateTechnique(id, editingData); if (result.success) { setEditingId(null); setEditingData(null); setErrors({}); } else { setErrors({ submit: result.error || "Хатолик юз берди" }); } };
  const handleCancelEdit = () => { setEditingId(null); setEditingData(null); setErrors({}); };
  const handleDeleteClick = async (item: TechniqueItem) => { await deleteTechnique(item.resourceTypeId); };

  return (
    <div className="p-5">
      <div className="grid grid-cols-6 gap-3 bg-gray-50 p-4 rounded-lg border mb-5">
        <div className="col-span-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-gray-500" />
          <Input type="search" placeholder="Технологияларни қидириш..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }} />
        </div>

        <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Объект танланг" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча объектлар</SelectItem>
            {buildings?.map((item: any) => (<SelectItem key={item.id} value={item.id.toString()}>{item.name}</SelectItem>))}
          </SelectContent>
        </Select>

        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Категория танланг" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча категориялар</SelectItem>
            {categoriesAll?.map((cat: any) => (<SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>))}
          </SelectContent>
        </Select>

        <Select value={selectedUnit} onValueChange={setSelectedUnit}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Бирлик танланг" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча бирликлар</SelectItem>
            {unit?.map((u: any) => (<SelectItem key={u.id} value={u.id.toString()}>{u.code}</SelectItem>))}
          </SelectContent>
        </Select>

        <Button className="flex items-center gap-2" onClick={handleStartAddNew} disabled={isAddingNew}>
          <Plus className="w-4 h-4" /> Техника қўшиш
        </Button>
      </div>

      {errors.submit && (<div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">{errors.submit}</div>)}

      <DataTable data={tableData} config={config} selectedRows={selectedIds} onSelectRow={(id) => {
        if (id === ("new" as any)) return;
        setSelectedIds((prev) => { const exists = prev.includes(Number(id)); const next = exists ? prev.filter((x) => x !== Number(id)) : [...prev, Number(id)]; setSelectAll(next.length > 0 && next.length === techniques.length); return next; });
      }} onSelectAll={(checked) => { if (checked) { const allIds = techniques.map((m) => Number(m.id)); setSelectedIds(allIds); setSelectAll(true); } else { setSelectedIds([]); setSelectAll(false); } }} selectAll={selectAll} modifiedRows={editingId !== null ? [editingId] : []} />
    </div>
  );
};

export default Technologies;


