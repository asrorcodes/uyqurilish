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

interface TagItem {
  id: number;
  name: string;
  type: "TRANSACTION" | "WORK" | "MATERIAL" | "GENERAL";
  color: string;
  status: "ACTIVE" | "INACTIVE";
}

const Tags = () => {
  const toast = useAppToast();

  // Mock Data
  const [tags, setTags] = useState<TagItem[]>([
    { id: 1, name: "Zarur", type: "TRANSACTION", color: "#EF4444", status: "ACTIVE" },
    { id: 2, name: "Muhim", type: "WORK", color: "#F59E0B", status: "ACTIVE" },
    { id: 3, name: "Oddiy", type: "MATERIAL", color: "#10B981", status: "ACTIVE" },
    { id: 4, name: "Arxiv", type: "GENERAL", color: "#6B7280", status: "INACTIVE" },
    { id: 5, name: "Tezkor", type: "TRANSACTION", color: "#3B82F6", status: "ACTIVE" },
  ]);

  // States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<TagItem>>>({});
  const [searchText, setSearchText] = useState("");
  const [filterType, setFilterType] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Handlers
  const handleAddNew = () => {
    const newId = Math.min(...tags.map((t) => t.id), 0) - 1;
    const newTag: TagItem = {
      id: newId,
      name: "",
      type: "GENERAL",
      color: "#3B82F6",
      status: "ACTIVE",
    };
    setTags([newTag, ...tags]);
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newTag });
  };

  const handleRowEdit = (row: TagItem) => {
    if (!modifiedRows.includes(row.id)) {
      setModifiedRows([...modifiedRows, row.id]);
      setEditingData({ ...editingData, [row.id]: { ...row } });
    }
  };

  const handleCellEdit = (id: number, field: keyof TagItem, value: string) => {
    setEditingData({
      ...editingData,
      [id]: { ...editingData[id], [field]: value },
    });
  };

  const handleSave = (id: number) => {
    const edited = editingData[id];
    if (!edited) return;

    if (!edited.name?.trim()) {
      toast.error("Tag nomini kiriting");
      return;
    }

    setTags((prev) => prev.map((item) => (item.id === id ? { ...item, ...edited } : item)));

    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);

    toast.success(id < 0 ? "Tag qo'shildi" : "Tag yangilandi");
  };

  const handleCancel = (id: number) => {
    if (id < 0) {
      setTags(tags.filter((t) => t.id !== id));
    }
    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);
  };

  const handleDelete = (id: number) => {
    setTags(tags.filter((t) => t.id !== id));
    setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
    setDeleteDialog({ open: false, type: "single" });
    toast.success("Tag o'chirildi");
  };

  const handleDeleteMultiple = () => {
    setTags(tags.filter((t) => !selectedRows.includes(t.id)));
    setSelectedRows([]);
    setDeleteDialog({ open: false, type: "multiple" });
    toast.success(`${selectedRows.length} ta tag o'chirildi`);
  };

  // Filter
  const filteredTags = tags.filter((tag) => {
    const searchLower = searchText.toLowerCase();
    const matchesSearch = tag.name.toLowerCase().includes(searchLower);
    const matchesType = !filterType || tag.type === filterType;
    return matchesSearch && matchesType;
  });

  const displayData = filteredTags.map((tag) => {
    const edited = editingData[tag.id];
    return edited ? { ...tag, ...edited } : tag;
  });

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      TRANSACTION: "Tranzaksiya",
      WORK: "Ish",
      MATERIAL: "Material",
      GENERAL: "Umumiy",
    };
    return labels[type] || type;
  };

  const colors = [
    { value: "#EF4444", label: "Qizil" },
    { value: "#F59E0B", label: "Sariq" },
    { value: "#10B981", label: "Yashil" },
    { value: "#3B82F6", label: "Ko'k" },
    { value: "#8B5CF6", label: "Binafsha" },
    { value: "#EC4899", label: "Pushti" },
    { value: "#6B7280", label: "Kulrang" },
  ];

  // Table Config
  const tableConfig: DataTableConfig<TagItem> = {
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
              placeholder="Tag nomi"
            />
          ) : (
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: row.color }}
              />
              <span className="font-medium">{row.name || "-"}</span>
            </div>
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
                <SelectItem value="TRANSACTION">Tranzaksiya</SelectItem>
                <SelectItem value="WORK">Ish</SelectItem>
                <SelectItem value="MATERIAL">Material</SelectItem>
                <SelectItem value="GENERAL">Umumiy</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Badge variant="outline">{getTypeLabel(row.type)}</Badge>
          );
        },
      },
      {
        id: "color",
        label: "Rang",
        accessor: "color",
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.color ?? row.color;
          return isEditing ? (
            <Select
              value={editValue}
              onValueChange={(value) => handleCellEdit(row.id, "color", value)}
            >
              <SelectTrigger className="w-32">
                <SelectValue>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: editValue }}
                    />
                    <span>{colors.find((c) => c.value === editValue)?.label}</span>
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {colors.map((color) => (
                  <SelectItem key={color.value} value={color.value}>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: color.value }}
                      />
                      <span>{color.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className="w-6 h-6 rounded border"
                style={{ backgroundColor: row.color }}
              />
              <span className="text-sm text-gray-600">
                {colors.find((c) => c.value === row.color)?.label || "Boshqa"}
              </span>
            </div>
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
              placeholder="Tag qidirish..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={filterType || "ALL"}
            onValueChange={(v) => setFilterType(v === "ALL" ? null : v)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Barcha turlar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Barcha turlar</SelectItem>
              <SelectItem value="TRANSACTION">Tranzaksiya</SelectItem>
              <SelectItem value="WORK">Ish</SelectItem>
              <SelectItem value="MATERIAL">Material</SelectItem>
              <SelectItem value="GENERAL">Umumiy</SelectItem>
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
            Tag qo'shish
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
            setSelectedRows(select ? displayData.map(t => t.id) : []);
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
        title="Tagni o'chirish"
        description="Haqiqatan ham bu tagni o'chirmoqchimisiz?"
      />
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === "multiple"}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDeleteMultiple}
        title="Taglarni o'chirish"
        description={`Haqiqatan ham ${selectedRows.length} ta tagni o'chirmoqchimisiz?`}
      />
    </div>
  );
};

export default Tags;
