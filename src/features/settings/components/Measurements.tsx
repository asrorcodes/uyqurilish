import { Plus, Trash2, Save, X, Search } from 'lucide-react';
import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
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
import { useDebounce } from '@/hooks/useDebounce';
import { useUnits } from '../hooks/useUnits';
import type {
  UnitItem,
  UnitCreateRequest,
  UnitUpdateRequest,
} from '../types/index';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

const Measurements = () => {
  const toast = useAppToast();

  // Sort state
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  // Filter States
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText, 500);

  // Edit States
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<UnitItem>>
  >({});

  // Delete Dialog State
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // API Hook (infinite scroll)
  const { units, loading, error, loadingMore, hasMore, loadMore, createUnit, updateUnit, deleteUnit, refetch } =
    useUnits({
      page: 0,
      size: 20,
      search: debouncedSearch.trim() || undefined,
      unitType: null,
      sorts: sorts.length > 0 ? sorts : undefined,
    });

  // Infinite scroll sentinel
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loadMore]);

  // Handlers
  const handleAddNew = useCallback(() => {
    const newId = Math.min(...units.map((u) => u.id), 0) - 1;
    const newUnit: UnitItem = {
      id: newId,
      name: '',
      code: '',
      unitType: 'WORK',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setModifiedRows([newId, ...modifiedRows]);
    setEditingData({ ...editingData, [newId]: newUnit });
  }, [units, modifiedRows, editingData]);

  const handleRowEdit = useCallback(
    (row: UnitItem) => {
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
    (id: number | string, field: keyof UnitItem, value: any) => {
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

      if (!edited.name?.trim() || !edited.code?.trim()) {
        toast.error('Хатолик', 'Барча майдонларни тўлдиринг');
        return;
      }

      if (id < 0) {
        // Create new
        const createData: UnitCreateRequest = {
          name: edited.name!,
          code: edited.code!,
          unitType: edited.unitType || 'WORK',
        };
        const result = await createUnit(createData);
        if (result.success) {
          toast.success('Муваффақиятли', 'Ўлчов бирлиги қўшилди');
          setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
          const newEditingData = { ...editingData };
          delete newEditingData[id];
          setEditingData(newEditingData);
        } else {
          toast.error('Хатолик', result.error || 'Қўшишда хатолик');
        }
      } else {
        // Update existing
        const updateData: UnitUpdateRequest = {
          name: edited.name,
          code: edited.code,
          unitType: edited.unitType,
        };
        const result = await updateUnit(id, updateData);
        if (result.success) {
          toast.success('Муваффақиятли', 'Ўлчов бирлиги янгиланди');
          setModifiedRows(modifiedRows.filter((rowId) => rowId !== id));
          const newEditingData = { ...editingData };
          delete newEditingData[id];
          setEditingData(newEditingData);
        } else {
          toast.error('Хатолик', result.error || 'Янгилашда хатолик');
        }
      }
    },
    [editingData, modifiedRows, createUnit, updateUnit, toast]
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
      const result = await deleteUnit(deleteDialog.id);
      if (result.success) {
        toast.success('Муваффақиятли', 'Ўлчов бирлиги ўчирилди');
        setSelectedRows(
          selectedRows.filter((rowId) => rowId !== deleteDialog.id)
        );
      } else {
        toast.error('Хатолик', result.error || 'Ўчиришда хатолик');
      }
    }
    setDeleteDialog({ open: false, type: 'single' });
  }, [deleteDialog, deleteUnit, selectedRows, toast]);

  const handleDeleteMultiple = useCallback(async () => {
    // Multiple delete - har birini alohida o'chirish
    let successCount = 0;
    for (const id of selectedRows) {
      const result = await deleteUnit(id);
      if (result.success) {
        successCount++;
      }
    }
    if (successCount > 0) {
      toast.success(
        'Муваффақиятли',
        `${successCount} та ўлчов бирлиги ўчирилди`
      );
    }
    setSelectedRows([]);
    setDeleteDialog({ open: false, type: 'multiple' });
  }, [selectedRows, deleteUnit, toast]);

  // Display data with edited values
  const displayData = useMemo(() => {
    const newRows = Object.entries(editingData)
      .filter(([id]) => Number(id) < 0)
      .map(
        ([id, data]) =>
          ({
            id: Number(id),
            ...data,
          } as UnitItem)
      );

    const existingRows = units.map((unit) => {
      const edited = editingData[unit.id];
      return edited ? { ...unit, ...edited } : unit;
    });

    return [...newRows, ...existingRows];
  }, [units, editingData]);

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      WORK: 'Иш',
      MATERIAL: 'Материал',
      TECHNIQUE: 'Техника',
      INSTRUMENT: 'Асбоб',
      SALARY: 'Иш хақи',
      OTHER: 'Бошқа',
    };
    return labels[type] || type;
  };

  // Table Config
  const tableConfig: DataTableConfig<UnitItem> = useMemo(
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
                placeholder="Ўлчов бирлиги номи"
              />
            ) : (
              <span className="font-medium">{row.name || '-'}</span>
            );
          },
        },
        {
          id: 'code',
          label: 'Код',
          accessor: 'code',
          render: (_value, row) => {
            const isEditing = modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.code ?? row.code;
            return isEditing ? (
              <Input
                value={editValue}
                onChange={(e) => handleCellEdit(row.id, 'code', e.target.value)}
                className="w-24"
              />
            ) : (
              <Badge variant="outline" className="font-mono">
                {row.code || '-'}
              </Badge>
            );
          },
        },
        {
          id: 'unitType',
          label: 'Тури',
          accessor: 'unitType',
          render: (_value, row) => {
            const isEditing = modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.unitType ?? row.unitType;
            return isEditing ? (
              <Select
                value={editValue}
                onValueChange={(value) =>
                  handleCellEdit(row.id, 'unitType', value)
                }
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="WORK">Иш</SelectItem>
                  <SelectItem value="MATERIAL">Материал</SelectItem>
                  <SelectItem value="TECHNIQUE">Техника</SelectItem>
                  <SelectItem value="INSTRUMENT">Асбоб</SelectItem>
                  <SelectItem value="SALARY">Иш хақи</SelectItem>
                  <SelectItem value="OTHER">Бошқа</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Badge>{getTypeLabel(row.unitType)}</Badge>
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

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );



  // Error state
  if (error && units.length === 0) {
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
              placeholder="Ўлчов бирлиги қидириш..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
              }}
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
              Ўчириш ({selectedRows.length})
            </Button>
          )}
          <Button onClick={handleAddNew} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Ўлчов қўшиш
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto relative" style={{ height: tableHeight }}>
        {loading && units.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-gray-600 text-sm">Юкланмоқда...</p>
            </div>
          </div>
        ) : null}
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
        {/* Infinite scroll sentinel */}
        <div ref={sentinelRef} className="h-6 shrink-0">
          {loadingMore && (
            <div className="flex items-center justify-center py-3 text-sm text-gray-500">
              Юкланмоқда...
            </div>
          )}
        </div>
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

export default Measurements;
