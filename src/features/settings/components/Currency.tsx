import { Plus, Trash2, Save, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/common/DataTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import { Badge } from '@/components/ui/badge';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { type MoneyTypeItem } from '../api/moneyTypesApi';
import { useCurrency } from '../hooks/useCurrency';
import { TablePagination } from '@/components/common/TablePagination';

const HEIGHT_OPTIONS = {
  minHeight: 400,
  topOffset: 0,
};

const Currency = () => {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const {
    currency,
    loading,
    error,
    metadata,
    createType,
    updateType,
    deleteType,
    refetch,
  } = useCurrency({ page, size });

  const toast = useAppToast();

  // States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editingRow, setEditingRow] = useState<{
    isNew: boolean;
    data: Partial<MoneyTypeItem>;
  } | null>(null);

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  const displayData = useMemo(() => {
    if (editingRowId !== null && editingRow?.isNew) {
      return [
        { id: editingRowId, ...editingRow.data } as MoneyTypeItem,
        ...currency,
      ];
    }
    return currency;
  }, [currency, editingRowId, editingRow]);

  const handleAddNew = () => {
    if (editingRowId !== null) {
      toast.error('Avval joriy tahrirni yakunlang');
      return;
    }

    const tempId = Date.now() * -1;

    setEditingRowId(tempId);
    setEditingRow({
      isNew: true,
      data: { name: '', code: '' },
    });
  };

  const handleRowClick = (row: MoneyTypeItem) => {
    // Agar allaqachon tahrirlash rejimida bo'lsa, hech narsa qilmaymiz
    if (editingRowId !== null) {
      return;
    }

    setEditingRowId(row.id);
    setEditingRow({
      isNew: false,
      data: { ...row },
    });
  };

  const handleCellEdit = (field: keyof MoneyTypeItem, value: string) => {
    if (!editingRow) return;

    setEditingRow({
      ...editingRow,
      data: {
        ...editingRow.data,
        [field]: value,
      },
    });
  };

  const handleSave = async () => {
    if (!editingRow || editingRowId === null) return;

    const { name, code } = editingRow.data;

    if (!name?.trim() || !code?.trim()) {
      toast.error("Barcha maydonlarni to'ldiring");
      return;
    }

    const result = editingRow.isNew
      ? await createType({ name, code })
      : await updateType(editingRowId, { name, code });

    if (result.success) {
      setEditingRow(null);
      setEditingRowId(null);
      toast.success(
        editingRow.isNew ? "Valyuta qo'shildi" : 'Valyuta yangilandi'
      );
    } else {
      toast.error(result.error);
    }
  };

  const handleCancel = () => {
    setEditingRow(null);
    setEditingRowId(null);
  };

  const handleDelete = async (id: number) => {
    try {
      const result = await deleteType(id);

      if (result.success) {
        setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
        setDeleteDialog({ open: false, type: 'single' });
        toast.success("Valyuta o'chirildi");
      } else {
        toast.error(result.error || "O'chirishda xatolik");
      }
    } catch (err: any) {
      toast.error(err.message || "O'chirishda xatolik");
    }
  };

  const tableConfig: DataTableConfig<MoneyTypeItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'name',
          label: 'Nomi',
          accessor: 'name',
          render: (_value, row) => {
            const isEditing = row.id === editingRowId;

            return isEditing ? (
              <Input
                value={editingRow?.data.name ?? ''}
                onChange={(e) => handleCellEdit('name', e.target.value)}
                autoFocus
              />
            ) : (
              <span>{row.name}</span>
            );
          },
        },
        {
          id: 'code',
          label: 'Kod',
          accessor: 'code',
          render: (_value, row) => {
            const isEditing = row.id === editingRowId;

            return isEditing ? (
              <Input
                value={editingRow?.data.code ?? ''}
                onChange={(e) =>
                  handleCellEdit('code', e.target.value.toUpperCase())
                }
              />
            ) : (
              <Badge variant="outline">{row.code}</Badge>
            );
          },
        },
      ],
      actions: [
        {
          label: 'Saqlash',
          icon: <Save className="w-4 h-4 text-green-600" />,
          onClick: handleSave,
          show: (row) => row.id === editingRowId,
        },
        {
          label: 'Bekor qilish',
          icon: <X className="w-4 h-4 text-red-500" />,
          onClick: handleCancel,
          variant: 'outline',
          show: (row) => row.id === editingRowId,
        },
        {
          label: "O'chirish",
          icon: <Trash2 className="w-4 h-4 text-red-500" />,
          onClick: (row) =>
            setDeleteDialog({ open: true, type: 'single', id: row.id }),
          variant: 'destructive',
          show: (row) => editingRowId !== row.id,
        },
      ],
      onRowClick: handleRowClick,
    }),
    [editingRowId, editingRow]
  );

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    HEIGHT_OPTIONS
  );

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <Button onClick={refetch}>Qayta urinish</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-white">
      <div
        ref={filtersRef}
        className="flex items-center justify-end gap-4 mb-2 px-2"
      >
        <TablePagination
          page={page}
          size={size}
          total={metadata.total}
          onPageChange={setPage}
          onSizeChange={setSize}
        />
        <div className="flex items-center gap-2">
          <Button onClick={handleAddNew} size="sm" className='bg-[#635bff] text-white'>
            <Plus className="w-4 h-4 mr-2" />
            Valyuta qo'shish
          </Button>
        </div>
      </div>

      <div
        className="flex-1 overflow-auto bg-white"
        style={{ height: tableHeight }}
      >
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-500">Yuklanmoqda...</div>
          </div>
        ) : displayData.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-500">Ma'lumot yo'q</div>
          </div>
        ) : (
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
          />
        )}
      </div>

      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'single'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={() => deleteDialog.id && handleDelete(deleteDialog.id)}
        title="Valyutani o'chirish"
        description="Haqiqatan ham bu valyutani o'chirmoqchimisiz?"
        variant="destructive"
      />
    </div>
  );
};

export default Currency;
