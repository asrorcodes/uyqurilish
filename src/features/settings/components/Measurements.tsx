import { Plus, Trash2, Save, X, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface MeasurementItem {
  id: number;
  name: string;
  symbol: string;
  type: "LENGTH" | "WEIGHT" | "VOLUME" | "AREA" | "PIECE";
  status: "ACTIVE" | "INACTIVE";
}

const Measurements = () => {
  const toast = useAppToast();

  // Mock Data
  const [measurements, setMeasurements] = useState<MeasurementItem[]>([
    { id: 1, name: "Metr", symbol: "m", type: "LENGTH", status: "ACTIVE" },
    { id: 2, name: "Santimetr", symbol: "sm", type: "LENGTH", status: "ACTIVE" },
    { id: 3, name: "Kilogramm", symbol: "kg", type: "WEIGHT", status: "ACTIVE" },
    { id: 4, name: "Tonna", symbol: "t", type: "WEIGHT", status: "ACTIVE" },
    { id: 5, name: "Kub metr", symbol: "m³", type: "VOLUME", status: "ACTIVE" },
    { id: 6, name: "Kvadrat metr", symbol: "m²", type: "AREA", status: "ACTIVE" },
    { id: 7, name: "Dona", symbol: "dona", type: "PIECE", status: "ACTIVE" },
    { id: 8, name: "Ming dona", symbol: "ming", type: "PIECE", status: "ACTIVE" },
  ]);

  // States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<MeasurementItem>>>({});
  const [searchText, setSearchText] = useState("");
  const [filterType, setFilterType] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Handlers
  const handleAddNew = () => {
    const newId = Math.min(...measurements.map((m) => m.id), 0) - 1;
    const newMeasurement: MeasurementItem = {
      id: newId,
      name: "",
      symbol: "",
      type: "LENGTH",
      status: "ACTIVE",
    };
    setMeasurements([newMeasurement, ...measurements]);
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newMeasurement });
  };

  const handleRowEdit = (row: MeasurementItem) => {
    if (!modifiedRows.includes(row.id)) {
      setModifiedRows([...modifiedRows, row.id]);
      setEditingData({ ...editingData, [row.id]: { ...row } });
    }
  };

  const handleCellEdit = (id: number, field: keyof MeasurementItem, value: string) => {
    setEditingData({
      ...editingData,
      [id]: { ...editingData[id], [field]: value },
    });
  };

  const handleSave = (id: number) => {
    const edited = editingData[id];
    if (!edited) return;

    if (!edited.name?.trim() || !edited.symbol?.trim()) {
      toast.error("Barcha maydonlarni to'ldiring");
      return;
    }

    setMeasurements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...edited } : item))
    );

    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);

    toast.success(id < 0 ? "O'lchov birligi qo'shildi" : "O'lchov birligi yangilandi");
  };

  const handleCancel = (id: number) => {
    if (id < 0) {
      setMeasurements(measurements.filter((m) => m.id !== id));
    }
    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);
  };

  const handleDelete = (id: number) => {
    setMeasurements(measurements.filter((m) => m.id !== id));
    setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
    setDeleteDialog({ open: false, type: "single" });
    toast.success("O'lchov birligi o'chirildi");
  };

  const handleDeleteMultiple = () => {
    setMeasurements(measurements.filter((m) => !selectedRows.includes(m.id)));
    setSelectedRows([]);
    setDeleteDialog({ open: false, type: "multiple" });
    toast.success(`${selectedRows.length} ta o'lchov birligi o'chirildi`);
  };

  // Filter
  const filteredMeasurements = measurements.filter((measurement) => {
    const searchLower = searchText.toLowerCase();
    const matchesSearch =
      measurement.name.toLowerCase().includes(searchLower) ||
      measurement.symbol.toLowerCase().includes(searchLower);
    const matchesType = !filterType || measurement.type === filterType;
    return matchesSearch && matchesType;
  });

  const displayData = filteredMeasurements.map((measurement) => {
    const edited = editingData[measurement.id];
    return edited ? { ...measurement, ...edited } : measurement;
  });

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      LENGTH: "Uzunlik",
      WEIGHT: "Og'irlik",
      VOLUME: "Hajm",
      AREA: "Yuza",
      PIECE: "Dona",
    };
    return labels[type] || type;
  };

  // Table Config
  const tableConfig: DataTableConfig<MeasurementItem> = {
    columns: [
      {
        id: "name",
        label: "Nomi",
        accessor: "name",
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.name ?? row.name;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) => handleCellEdit(row.id, "name", e.target.value)}
              className="w-full"
              placeholder="O'lchov birligi nomi"
            />
          ) : (
            <span className="font-medium">{row.name || "-"}</span>
          );
        },
      },
      {
        id: "symbol",
        label: "Belgi",
        accessor: "symbol",
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.symbol ?? row.symbol;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) => handleCellEdit(row.id, "symbol", e.target.value)}
              className="w-24"
              placeholder="m"
            />
          ) : (
            <Badge variant="outline" className="font-mono">
              {row.symbol || "-"}
            </Badge>
          );
        },
      },
      {
        id: "type",
        label: "Turi",
        accessor: "type",
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.type ?? row.type;
          return isEditing ? (
            <Select
              value={editValue}
              onValueChange={(value) => handleCellEdit(row.id, "type", value)}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LENGTH">Uzunlik</SelectItem>
                <SelectItem value="WEIGHT">Og'irlik</SelectItem>
                <SelectItem value="VOLUME">Hajm</SelectItem>
                <SelectItem value="AREA">Yuza</SelectItem>
                <SelectItem value="PIECE">Dona</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Badge>{getTypeLabel(row.type)}</Badge>
          );
        },
      },
      {
        id: "status",
        label: "Holat",
        accessor: "status",
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.status ?? row.status;
          return isEditing ? (
            <Select
              value={editValue}
              onValueChange={(value) => handleCellEdit(row.id, "status", value)}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Faol</SelectItem>
                <SelectItem value="INACTIVE">Nofaol</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Badge variant={row.status === "ACTIVE" ? "default" : "secondary"}>
              {row.status === "ACTIVE" ? "Faol" : "Nofaol"}
            </Badge>
          );
        },
      },
    ],
    actions: [
      {
        label: "Saqlash",
        icon: <Save className="w-4 h-4" />,
        onClick: (row) => handleSave(row.id),
        variant: "default",
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Bekor qilish",
        icon: <X className="w-4 h-4" />,
        onClick: (row) => handleCancel(row.id),
        variant: "outline",
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 className="w-4 h-4" />,
        onClick: (row) => setDeleteDialog({ open: true, type: "single", id: row.id }),
        variant: "destructive",
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    onRowClick: handleRowEdit,
  };

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 p-4 border-b">
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="O'lchov birligi qidirish..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterType || "ALL"} onValueChange={(v) => setFilterType(v === "ALL" ? null : v)}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Barcha turlar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Barcha turlar</SelectItem>
              <SelectItem value="LENGTH">Uzunlik</SelectItem>
              <SelectItem value="WEIGHT">Og'irlik</SelectItem>
              <SelectItem value="VOLUME">Hajm</SelectItem>
              <SelectItem value="AREA">Yuza</SelectItem>
              <SelectItem value="PIECE">Dona</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          {selectedRows.length > 0 && (
            <Button
              onClick={() => setDeleteDialog({ open: true, type: "multiple" })}
              variant="destructive"
              size="sm"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              O'chirish ({selectedRows.length})
            </Button>
          )}
          <Button onClick={handleAddNew} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            O'lchov qo'shish
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <DataTable
          data={displayData}
          config={tableConfig}
          selectedRows={selectedRows}
          onSelectRow={(id) => {
            const numId = typeof id === "string" ? parseInt(id) : id;
            setSelectedRows(prev =>
              prev.includes(numId) ? prev.filter(rowId => rowId !== numId) : [...prev, numId]
            );
          }}
          onSelectAll={(select) => {
            setSelectedRows(select ? displayData.map(m => m.id) : []);
          }}
          selectAll={selectedRows.length === displayData.length && displayData.length > 0}
          modifiedRows={modifiedRows}
        />
      </div>

      {/* Delete Dialogs */}
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === "single"}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={() => deleteDialog.id && handleDelete(deleteDialog.id)}
        title="O'lchov birligini o'chirish"
        description="Haqiqatan ham bu o'lchov birligini o'chirmoqchimisiz?"
      />
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === "multiple"}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDeleteMultiple}
        title="O'lchov birliklarini o'chirish"
        description={`Haqiqatan ham ${selectedRows.length} ta o'lchov birligini o'chirmoqchimisiz?`}
      />
    </div>
  );
};

export default Measurements;
