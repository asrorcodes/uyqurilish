import { Plus, Trash2, Save, X, Search } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

interface CurrencyItem {
  id: number;
  name: string;
  code: string;
  symbol: string;
  status: 'ACTIVE' | 'INACTIVE';
}

const Currency = () => {
  const toast = useAppToast();

  // Mock Data
  const [currencies, setCurrencies] = useState<CurrencyItem[]>([
    {
      id: 1,
      name: "O'zbek so'mi",
      code: 'UZS',
      symbol: "so'm",
      status: 'ACTIVE',
    },
    { id: 2, name: 'US Dollar', code: 'USD', symbol: '$', status: 'ACTIVE' },
    { id: 3, name: 'Euro', code: 'EUR', symbol: '€', status: 'ACTIVE' },
    {
      id: 4,
      name: 'Russian Ruble',
      code: 'RUB',
      symbol: '₽',
      status: 'INACTIVE',
    },
  ]);

  // States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<CurrencyItem>>
  >({});
  const [searchText, setSearchText] = useState('');
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // Handlers
  const handleAddNew = () => {
    const newId = Math.min(...currencies.map((c) => c.id), 0) - 1;
    const newCurrency: CurrencyItem = {
      id: newId,
      name: '',
      code: '',
      symbol: '',
      status: 'ACTIVE',
    };
    setCurrencies([newCurrency, ...currencies]);
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newCurrency });
  };

  const handleRowEdit = (row: CurrencyItem) => {
    if (!modifiedRows.includes(row.id)) {
      setModifiedRows([...modifiedRows, row.id]);
      setEditingData({ ...editingData, [row.id]: { ...row } });
    }
  };

  const handleCellEdit = (
    id: number,
    field: keyof CurrencyItem,
    value: string
  ) => {
    setEditingData({
      ...editingData,
      [id]: { ...editingData[id], [field]: value },
    });
  };

  const handleSave = (id: number) => {
    const edited = editingData[id];
    if (!edited) return;

    // Validation
    if (
      !edited.name?.trim() ||
      !edited.code?.trim() ||
      !edited.symbol?.trim()
    ) {
      toast.error("Barcha maydonlarni to'ldiring");
      return;
    }

    // Update or Create
    setCurrencies((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...edited } : item))
    );

    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);

    toast.success(id < 0 ? "Valyuta qo'shildi" : 'Valyuta yangilandi');
  };

  const handleCancel = (id: number) => {
    if (id < 0) {
      setCurrencies(currencies.filter((c) => c.id !== id));
    }
    setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
    const newEditingData = { ...editingData };
    delete newEditingData[id];
    setEditingData(newEditingData);
  };

  const handleDelete = (id: number) => {
    setCurrencies(currencies.filter((c) => c.id !== id));
    setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
    setDeleteDialog({ open: false, type: 'single' });
    toast.success("Valyuta o'chirildi");
  };

  const handleDeleteMultiple = () => {
    setCurrencies(currencies.filter((c) => !selectedRows.includes(c.id)));
    setSelectedRows([]);
    setDeleteDialog({ open: false, type: 'multiple' });
    toast.success(`${selectedRows.length} ta valyuta o'chirildi`);
  };

  // Filter
  const filteredCurrencies = currencies.filter((currency) => {
    const searchLower = searchText.toLowerCase();
    return (
      currency.name.toLowerCase().includes(searchLower) ||
      currency.code.toLowerCase().includes(searchLower) ||
      currency.symbol.toLowerCase().includes(searchLower)
    );
  });

  // Display data with editing
  const displayData = filteredCurrencies.map((currency) => {
    const edited = editingData[currency.id];
    return edited ? { ...currency, ...edited } : currency;
  });

  // Table Config
  const tableConfig: DataTableConfig<CurrencyItem> = {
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
              placeholder="Валюта номи"
            />
          ) : (
            <span className="font-medium">{row.name || '-'}</span>
          );
        },
      },
      {
        id: 'code',
        label: 'Kod',
        accessor: 'code',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.code ?? row.code;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) =>
                handleCellEdit(row.id, 'code', e.target.value.toUpperCase())
              }
              className="w-32"
              placeholder="USD"
              maxLength={3}
            />
          ) : (
            <Badge variant="outline">{row.code || '-'}</Badge>
          );
        },
      },
      {
        id: 'symbol',
        label: 'Belgi',
        accessor: 'symbol',
        render: (_value, row) => {
          const isEditing = modifiedRows.includes(row.id);
          const editValue = editingData[row.id]?.symbol ?? row.symbol;
          return isEditing ? (
            <Input
              value={editValue}
              onChange={(e) => handleCellEdit(row.id, 'symbol', e.target.value)}
              className="w-24"
              placeholder="$"
            />
          ) : (
            <span className="text-lg font-semibold">{row.symbol || '-'}</span>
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
        label: "O'chirish",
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
      topOffset: 40,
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
              placeholder="Валюта қидириш..."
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
            Valyuta qo'shish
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
            setSelectedRows(select ? displayData.map((c) => c.id) : []);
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
        onConfirm={() => deleteDialog.id && handleDelete(deleteDialog.id)}
        title="Valyutani o'chirish"
        description="Haqiqatan ham bu valyutani o'chirmoqchimisiz?"
      />
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'multiple'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDeleteMultiple}
        title="Valyutalarni o'chirish"
        description={`Haqiqatan ham ${selectedRows.length} ta valyutani o'chirmoqchimisiz?`}
      />
    </div>
  );
};

export default Currency;
