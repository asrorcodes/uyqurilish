import { Plus, Trash2, Save, X, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/common/data-table';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { useAppToast } from '@/components/common/toast';
import type { DataTableConfig } from '@/components/common/data-table/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

interface WarehouseItem {
  id: number;
  name: string;
  address: string;
  capacity: number;
  unit: string;
  contactPerson: string;
  phone: string;
  status: 'ACTIVE' | 'INACTIVE';
}

const Warehouses = () => {
  const toast = useAppToast();

  // Mock Data
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([
    {
      id: 1,
      name: 'Asosiy ombor',
      address: 'Toshkent sh., Chilonzor t., 12-kv, 5-uy',
      capacity: 5000,
      unit: 'm²',
      contactPerson: 'Aziz Rahimov',
      phone: '+998901234567',
      status: 'ACTIVE',
    },
    {
      id: 2,
      name: "Qo'shimcha ombor",
      address: 'Toshkent sh., Yunusobod t., 7-kv, 3-uy',
      capacity: 2500,
      unit: 'm²',
      contactPerson: 'Sardor Karimov',
      phone: '+998907654321',
      status: 'ACTIVE',
    },
    {
      id: 3,
      name: 'Arxiv ombori',
      address: 'Toshkent sh., Sergeli t., 1-kv, 8-uy',
      capacity: 1000,
      unit: 'm²',
      contactPerson: 'Dilshod Tursunov',
      phone: '+998901111111',
      status: 'INACTIVE',
    },
  ]);

  // States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<WarehouseItem>>
  >({});
  const [searchText, setSearchText] = useState('');
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // Handlers
  const handleAddNew = () => {
    const newId = Math.min(...warehouses.map((w) => w.id), 0) - 1;
    const newWarehouse: WarehouseItem = {
      id: newId,
      name: '',
      address: '',
      capacity: 0,
      unit: 'm²',
      contactPerson: '',
      phone: '',
      status: 'ACTIVE',
    };
    setWarehouses([newWarehouse, ...warehouses]);
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newWarehouse });
  };

  const handleRowEdit = (row: WarehouseItem) => {
    if (!modifiedRows.includes(row.id)) {
      setModifiedRows([row.id]);
      setEditingData({ [row.id]: { ...row } });
    }
  };

  const handleCellEdit = (
    id: number,
    field: keyof WarehouseItem,
    value: string | number
  ) => {
    setEditingData({
      ...editingData,
      [id]: { ...editingData[id], [field]: value },
    });
  };

  const handleSave = (id: number) => {
    const edited = editingData[id];
    if (!edited) return;

    if (
      !edited.name?.trim() ||
      !edited.address?.trim() ||
      !edited.contactPerson?.trim()
    ) {
      toast.error("Barcha asosiy maydonlarni to'ldiring");
      return;
    }

    if (!edited.capacity || edited.capacity <= 0) {
      toast.error("Sig'imni to'g'ri kiriting");
      return;
    }

    setWarehouses((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...edited } : item))
    );

    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);

    toast.success(id < 0 ? "Omborxona qo'shildi" : 'Omborxona yangilandi');
  };

  const handleCancel = (id: number) => {
    if (id < 0) {
      setWarehouses(warehouses.filter((w) => w.id !== id));
    }
    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);
  };

  const handleDelete = (id: number) => {
    setWarehouses(warehouses.filter((w) => w.id !== id));
    setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
    setDeleteDialog({ open: false, type: 'single' });
    toast.success("Omborxona o'chirildi");
  };

  const handleDeleteMultiple = () => {
    setWarehouses(warehouses.filter((w) => !selectedRows.includes(w.id)));
    setSelectedRows([]);
    setDeleteDialog({ open: false, type: 'multiple' });
    toast.success(`${selectedRows.length} ta omborxona o'chirildi`);
  };

  // Filter
  const filteredWarehouses = warehouses.filter((warehouse) => {
    const searchLower = searchText.toLowerCase();
    return (
      warehouse.name.toLowerCase().includes(searchLower) ||
      warehouse.address.toLowerCase().includes(searchLower) ||
      warehouse.contactPerson.toLowerCase().includes(searchLower)
    );
  });

  const displayData = filteredWarehouses.map((warehouse) => {
    const edited = editingData[warehouse.id];
    return edited ? { ...warehouse, ...edited } : warehouse;
  });

  // Table Config
  const tableConfig: DataTableConfig<WarehouseItem> = {
    columns: [
      {
        id: 'name',
        label: 'Nomi',
        accessor: 'name',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.name ?? row.name;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) => handleCellEdit(row.id, 'name', e.target.value)}
              className="w-full"
              placeholder="Омборхона номи"
            />
          ) : (
            <span className="font-medium">{row.name || '-'}</span>
          );
        },
      },
      {
        id: 'address',
        label: 'Manzil',
        accessor: 'address',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.address ?? row.address;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) =>
                handleCellEdit(row.id, 'address', e.target.value)
              }
              className="w-full"
              placeholder="Манзил"
            />
          ) : (
            <span className="text-sm text-gray-600">{row.address || '-'}</span>
          );
        },
      },
      {
        id: 'capacity',
        label: "Sig'im",
        accessor: 'capacity',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.capacity ?? row.capacity;
          const editUnit = editingData[row.id]?.unit ?? row.unit;
          return isEditing ? (
            <div className="flex gap-2">
              <Input
                type="number"
                value={editValue}
                onChange={(e) =>
                  handleCellEdit(
                    row.id,
                    'capacity',
                    parseFloat(e.target.value) || 0
                  )
                }
                className="w-24"
                placeholder="1000"
              />
              <Select
                value={editUnit}
                onValueChange={(value) => handleCellEdit(row.id, 'unit', value)}
              >
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="m²">m²</SelectItem>
                  <SelectItem value="m³">m³</SelectItem>
                  <SelectItem value="t">t</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : (
            <Badge variant="outline">
              {row.capacity} {row.unit}
            </Badge>
          );
        },
      },
      {
        id: 'contactPerson',
        label: "Mas'ul shaxs",
        accessor: 'contactPerson',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue =
            editingData[row.id]?.contactPerson ?? row.contactPerson;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) =>
                handleCellEdit(row.id, 'contactPerson', e.target.value)
              }
              className="w-full"
              placeholder="Ф.И.О"
            />
          ) : (
            <span className="text-sm">{row.contactPerson || '-'}</span>
          );
        },
      },
      {
        id: 'phone',
        label: 'Telefon',
        accessor: 'phone',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.phone ?? row.phone;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) => handleCellEdit(row.id, 'phone', e.target.value)}
              className="w-full"
              placeholder="+998901234567"
            />
          ) : (
            <span className="text-sm font-mono">{row.phone || '-'}</span>
          );
        },
      },
      {
        id: 'status',
        label: 'Holat',
        accessor: 'status',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.status ?? row.status;
          return isEditing ? (
            <Select
              value={editValue}
              onValueChange={(value) => handleCellEdit(row.id, 'status', value)}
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
            <Badge variant={row.status === 'ACTIVE' ? 'default' : 'secondary'}>
              {row.status === 'ACTIVE' ? 'Faol' : 'Nofaol'}
            </Badge>
          );
        },
      },
    ],
    actions: [
      {
        label: 'Saqlash',
        icon: <Save className="w-4 h-4" />,
        onClick: (row) => handleSave(row.id),
        variant: 'default',
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: 'Bekor qilish',
        icon: <X className="w-4 h-4" />,
        onClick: (row) => handleCancel(row.id),
        variant: 'outline',
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Ўчириш",
        icon: <Trash2 className="w-4 h-4" />,
        onClick: (row) =>
          setDeleteDialog({ open: true, type: 'single', id: row.id }),
        variant: 'destructive',
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    onRowClick: handleRowEdit,
  };

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Toolbar */}
      <div
        ref={filtersRef}
        className="flex items-center justify-between gap-4 p-1"
      >
        <div className="flex items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Омборхона қидириш..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {selectedRows.length > 0 && (
            <Button
              onClick={() => setDeleteDialog({ open: true, type: 'multiple' })}
              variant="destructive"
              size="sm"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              O'chirish ({selectedRows.length})
            </Button>
          )}
          <Button onClick={handleAddNew} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Omborxona qo'shish
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto" style={{ height: tableHeight }}>
        <DataTable
          data={displayData}
          config={tableConfig}
          selectedRows={selectedRows}
          onSelectRow={(id) => {
            const numId = typeof id === 'string' ? parseInt(id) : id;
            setSelectedRows((prev) =>
              prev.includes(numId)
                ? prev.filter((rowId) => rowId !== numId)
                : [...prev, numId]
            );
          }}
          onSelectAll={(select) => {
            setSelectedRows(select ? displayData.map((w) => w.id) : []);
          }}
          selectAll={
            selectedRows.length === displayData.length && displayData.length > 0
          }
          modifiedRows={modifiedRows}
        />
      </div>

      {/* Delete Dialogs */}
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'single'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={async () => { if (deleteDialog.id) await handleDelete(deleteDialog.id); }}
        title="Omborxonani o'chirish"
        description="Haqiqatan ham bu omborxonani o'chirmoqchimisiz?"
      />
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'multiple'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDeleteMultiple}
        title="Omborxonalarni o'chirish"
        description={`Haqiqatan ham ${selectedRows.length} ta omborxonani o'chirmoqchimisiz?`}
      />
    </div>
  );
};

export default Warehouses;
