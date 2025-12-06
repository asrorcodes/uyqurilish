import { Plus, Trash2, Save, X, Search } from 'lucide-react';
import { useState, useMemo, useCallback, useRef } from 'react';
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
import { useTariffs } from '../hooks/useTariffs';
import type {
  TariffItem,
  CreateTariffRequest,
  UpdateTariffRequest,
} from '../types/index';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

const TariffsPage = () => {
  const toast = useAppToast();
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  // Filter States
  const [searchText, setSearchText] = useState('');

  // Edit States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<TariffItem>>
  >({});

  // Delete Dialog State
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // API Hook
  const {
    tariffs,
    loading,
    error,
    createTariff,
    updateTariff,
    deleteTariff,
    refetch,
  } = useTariffs();

  // Handlers
  const handleAddNew = useCallback(() => {
    const newId = Math.min(...tariffs.map((u) => u.id), 0) - 1;
    const newUnit: TariffItem = {
      id: newId,
      name: '',
      comment: '',
      cost: 0,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newUnit });
  }, [tariffs, modifiedRows, editingData]);

  const handleRowEdit = useCallback(
    (row: TariffItem) => {
      if (modifiedRows.includes(row.id)) {
        return;
      }
      if (row.id < 0) {
        return;
      }
      setModifiedRows([row.id]);
      setEditingData({ [row.id]: { ...row } });
    },
    [modifiedRows, editingData]
  );

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof TariffItem, value: any) => {
      const numId = typeof id === 'string' ? parseInt(id) : id;
      setEditingData({
        ...editingData,
        [numId]: { ...editingData[numId], [field]: value },
      });
      if (!modifiedRows.includes(numId)) {
        setModifiedRows([...modifiedRows, numId]);
      }
    },
    [editingData, modifiedRows]
  );

  const handleSave = useCallback(
    async (id: number) => {
      const edited = editingData[id];
      if (!edited) {
        toast.error('Хатолик', 'Ўзгаришлар топилмади');
        return;
      }

      if (!edited.name?.trim() || !edited.cost || edited.cost <= 0) {
        toast.error('Хатолик', 'Барча майдонларни тўлдиринг');
        return;
      }

      if (id < 0) {
        // Create new
        const createData: CreateTariffRequest = {
          id: null,
          name: edited.name!,
          cost: edited.cost!,
          status: edited.status!,
          comment: edited.comment || '',
        };
        const result = await createTariff(createData);
        if (result.success) {
          toast.success('Муваффақиятли', 'Тариф қўшилди');
          setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
          const newEditingData = { ...editingData };
          delete newEditingData[id];
          setEditingData(newEditingData);
        } else {
          toast.error('Хатолик', result.message || 'Қўшишда хатолик');
        }
      } else {
        // Update existing
        const updateData: UpdateTariffRequest = {
          id: id,
          name: edited.name,
          cost: edited.cost,
          comment: edited.comment || '',
          status: edited.status!,
        };
        const result = await updateTariff(id, updateData);
        if (result.success) {
          toast.success('Муваффақиятли', 'Тариф янгиланди');
          setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
          const newEditingData = { ...editingData };
          delete newEditingData[id];
          setEditingData(newEditingData);
        } else {
          toast.error('Хатолик', result.message || 'Янгилашда хатолик');
        }
      }
    },
    [editingData, modifiedRows, createTariff, updateTariff, toast]
  );

  const handleCancel = useCallback(
    (id: number) => {
      setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
      const newEditingData = { ...editingData };
      delete newEditingData[id];
      setEditingData(newEditingData);
      if (id < 0) {
        refetch();
      }
    },
    [modifiedRows, editingData, refetch]
  );

  const handleDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteTariff(deleteDialog.id);
      if (result.success) {
        toast.success('Муваффақиятли', 'Тариф ўчирилди');
        setSelectedRows(
          selectedRows.filter((rowId) => rowId !== deleteDialog.id)
        );
      } else {
        toast.error('Хатолик', result.message || 'Ўчиришда хатолик');
      }
    }
    setDeleteDialog({ open: false, type: 'single' });
  }, [deleteDialog, deleteTariff, selectedRows, toast]);

  const handleDeleteMultiple = useCallback(async () => {
    // Multiple delete - har birini alohida o'chirish
    let successCount = 0;
    for (const id of selectedRows) {
      const result = await deleteTariff(id);
      if (result.success) {
        successCount++;
      }
    }
    if (successCount > 0) {
      toast.success('Муваффақиятли', `${successCount} та тариф ўчирилди`);
    }
    setSelectedRows([]);
    setDeleteDialog({ open: false, type: 'multiple' });
  }, [selectedRows, deleteTariff, toast]);

  // Display data with edited values
  const displayData = useMemo(() => {
    const newRows = Object.entries(editingData)
      .filter(([id]) => Number(id) < 0)
      .map(
        ([id, data]) =>
          ({
            id: Number(id),
            ...data,
          } as TariffItem)
      );

    const existingRows = tariffs.map((tariff) => {
      const edited = editingData[tariff.id];
      return edited ? { ...tariff, ...edited } : tariff;
    });

    return [...newRows, ...existingRows];
  }, [tariffs, editingData]);

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      ACTIVE: 'Фаол',
      INACTIVE: 'Фаол емас',
    };
    return labels[type] || type;
  };

  const getVariant = (
    type: string
  ):
    | 'success'
    | 'default'
    | 'destructive'
    | 'outline'
    | 'deleted'
    | 'secondary' => {
    const labels: Record<
      string,
      | 'success'
      | 'default'
      | 'destructive'
      | 'outline'
      | 'deleted'
      | 'secondary'
    > = {
      ACTIVE: 'success',
      INACTIVE: 'deleted',
    };
    return labels[type] || 'default';
  };

  // Table Config
  const tableConfig: DataTableConfig<TariffItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'name',
          label: 'Номи',
          accessor: 'name',
          render: (_value, row) => {
            const isEditing = modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.name ?? row.name;
            return isEditing ? (
              <Input
                value={editValue}
                onChange={(e) => handleCellEdit(row.id, 'name', e.target.value)}
                className="w-full"
                placeholder="Тариф номи"
              />
            ) : (
              <span className="font-medium">{row.name || '-'}</span>
            );
          },
        },
        {
          id: 'cost',
          label: 'Нархи',
          accessor: 'cost',
          render: (_value, row) => {
            const isEditing = modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.cost ?? row.cost;
            return isEditing ? (
              <Input
                value={editValue}
                onChange={(e) => handleCellEdit(row.id, 'cost', e.target.value)}
                className="w-24"
              />
            ) : (
              <span className="font-mono">
                {row.cost.toLocaleString() || '-'}
              </span>
            );
          },
        },
        {
          id: 'status',
          label: 'Статус',
          accessor: 'status',
          render: (_value, row) => {
            const isEditing = modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.status ?? row.status;
            return isEditing ? (
              <Select
                value={editValue}
                onValueChange={(value) =>
                  handleCellEdit(row.id, 'status', value)
                }
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Фаол</SelectItem>
                  <SelectItem value="INACTIVE">Фаол емас</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Badge variant={getVariant(row.status)}>
                {getTypeLabel(row.status)}
              </Badge>
            );
          },
        },
        {
          id: 'comment',
          label: 'Изоҳ',
          accessor: 'comment',
          render: (_value, row) => {
            const isEditing = modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.comment ?? row.comment;
            return isEditing ? (
              <Input
                value={editValue}
                onChange={(e) =>
                  handleCellEdit(row.id, 'comment', e.target.value)
                }
                className="w-full"
                placeholder="Изоҳ"
              />
            ) : (
              <span className="font-medium">{row.comment || '-'}</span>
            );
          },
        },
      ],
      actions: [
        {
          label: 'Сақлаш',
          icon: <Save className="w-4 h-4 text-green-500" />,
          onClick: (row) => handleSave(row.id),
          variant: 'default',
          show: (row) => modifiedRows.includes(row.id),
        },
        {
          label: 'Бекор қилиш',
          icon: <X className="w-4 h-4 text-red-500" />,
          onClick: (row) => handleCancel(row.id),
          variant: 'outline',
          show: (row) => modifiedRows.includes(row.id),
        },
        {
          label: 'Ўчириш',
          icon: <Trash2 className="w-4 h-4 text-red-500" />,
          onClick: (row) =>
            setDeleteDialog({ open: true, type: 'single', id: row.id }),
          variant: 'destructive',
          show: (row) => !modifiedRows.includes(row.id),
        },
      ],
      onRowClick: handleRowEdit,
      enablePagination: false, // Backend pagination ishlatiladi
      onSortChange: (newSorts) => {
        setSorts(newSorts);
      },
    }),
    [modifiedRows, editingData, handleCellEdit, handleSave, handleCancel]
  );

  // Handle filter changes - reset page
  const handleFilterChange = useCallback(() => {}, []);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 40,
    }
  );

  // Loading state
  if (loading && tariffs.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Юкланмоқда...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && tariffs.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Хатолик юз берди</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Қайта юклаш
          </Button>
        </div>
      </div>
    );
  }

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
              placeholder="Тариф қидириш..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                handleFilterChange();
              }}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={handleAddNew}
            size="sm"
            className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
          >
            <Plus className="w-4 h-4" />
            Тариф қўшиш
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
            setSelectedRows(select ? displayData.map((u) => u.id) : []);
          }}
          selectAll={
            selectedRows.length === displayData.length && displayData.length > 0
          }
          modifiedRows={modifiedRows}
          onCellEdit={handleCellEdit}
          currentSorts={sorts}
        />
      </div>

      {/* Delete Dialogs */}
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'single'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDelete}
        title="Ўлчов бирлигини ўчириш"
        description="Ҳақиқатан ҳам бу ўлчов бирлигини ўчирмоқчимисиз?"
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
      <ConfirmDialog
        open={deleteDialog.open && deleteDialog.type === 'multiple'}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={handleDeleteMultiple}
        title="Ўлчов бирликларини ўчириш"
        description={`Ҳақиқатан ҳам ${selectedRows.length} та ўлчов бирлигини ўчирмоқчимисиз?`}
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default TariffsPage;
