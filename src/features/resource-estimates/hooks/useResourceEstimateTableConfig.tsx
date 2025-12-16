import { useMemo, useCallback } from 'react';
import { Trash2, X, Check, Star } from 'lucide-react';
import type {
  DataTableColumn,
  DataTableAction,
  DataTableConfig,
} from '@/components/common/DataTable/types';
import type {
  ResourceEstimateCreateRequest,
  ResourceEstimateItem,
} from '@/features/resource-estimates/types/resourcestimateTypes';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface UseResourceEstimateTableConfigProps {
  editingId: number | null;
  editingData: ResourceEstimateCreateRequest | null;
  setEditingData: (data: ResourceEstimateCreateRequest | null) => void;
  errors: Record<string, string>;
  unit: Array<{ id: number; code: string }> | undefined;
  renderImageCell: (value: any, row: ResourceEstimateItem) => React.ReactNode;
  handleFavoriteToggle: (resource: ResourceEstimateItem) => Promise<void>;
  handleSaveEdit: (id: number) => Promise<void>;
  handleCancelEdit: () => void;
  handleDeleteClick: (resource: ResourceEstimateItem) => void;
  handleSortChange: (
    sorts: Array<{ field: string; direction: 'asc' | 'desc' }>
  ) => void;
  handleStartEdit: (resource: ResourceEstimateItem) => void;
  emptyMessage: string;
}

export const useResourceEstimateTableConfig = ({
  editingId,
  editingData,
  setEditingData,
  errors,
  unit,
  renderImageCell,
  handleFavoriteToggle,
  handleSaveEdit,
  handleCancelEdit,
  handleDeleteClick,
  handleSortChange,
  handleStartEdit,
  emptyMessage,
}: UseResourceEstimateTableConfigProps) => {
  const columns: DataTableColumn<ResourceEstimateItem>[] = useMemo(
    () => [
      {
        id: 'favorite',
        label: '',
        accessor: 'favorite' as keyof ResourceEstimateItem,
        width: 3,
        sortable: true,
        render: (_value, row) => (
          <div
            onClick={(e) => {
              e.stopPropagation();
              handleFavoriteToggle(row);
            }}
            className="flex items-center justify-center py-6"
          >
            <Star
              className={`size-5 cursor-pointer ${
                row.favorite
                  ? 'text-yellow-500 fill-yellow-500'
                  : 'text-gray-400'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                handleFavoriteToggle(row);
              }}
            />
          </div>
        ),
      },
      {
        id: 'image',
        label: 'Расм',
        accessor: 'url',
        width: 6,
        render: (value, row) => renderImageCell(value, row),
      },
      {
        id: 'code',
        label: 'Код',
        accessor: 'code',
        width: 5,
        sortable: true,
        render: (value, row) => {
          const isEditing = editingId === row.resourceTypeId;
          return isEditing ? (
            <Input
              value={editingData?.code || ''}
              onChange={(e) =>
                setEditingData({
                  ...editingData!,
                  code: e.target.value,
                })
              }
              className={`h-8 ${errors.code ? 'border-red-500' : ''}`}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="px-2 py-1" title={value}>
              {value}
            </div>
          );
        },
      },
      {
        id: 'name',
        label: 'Номи',
        accessor: 'name',
        width: 30,
        sortable: true,
        render: (value, row) => {
          const isEditing = editingId === row.resourceTypeId;
          return isEditing ? (
            <Input
              value={editingData?.name || ''}
              onChange={(e) =>
                setEditingData({
                  ...editingData!,
                  name: e.target.value,
                })
              }
              className={`h-8 ${errors.name ? 'border-red-500' : ''}`}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="px-2 py-1" title={value}>
              {value.slice(0, 30)}
              {value.length > 30 ? '...' : ''}
            </div>
          );
        },
      },
      {
        id: 'unit',
        label: 'Бирлик',
        accessor: 'unit',
        width: 10,
        sortable: false,
        render: (value, row) => {
          const isEditing = editingId === row.resourceTypeId;
          return isEditing ? (
            <Select
              value={editingData?.unit_id.toString() || '0'}
              onValueChange={(val) =>
                setEditingData({
                  ...editingData!,
                  unit_id: Number(val),
                })
              }
            >
              <SelectTrigger
                className={`h-8 ${errors.unit_id ? 'border-red-500' : ''}`}
                onClick={(e) => e.stopPropagation()}
              >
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
            <div className="px-2 py-1">{value}</div>
          );
        },
      },
      {
        id: 'amount',
        label: 'Миқдор',
        accessor: 'amount',
        width: 10,
        sortable: true,
        render: (value) => (
          <div className="px-2 py-1">
            {value
              ? Number(value)
                  .toLocaleString('en-En', {
                    minimumFractionDigits: 3,
                    maximumFractionDigits: 3,
                  })
                  .replace(/,/g, '.')
              : '0.000'}
          </div>
        ),
      },
      {
        id: 'price',
        label: 'Нарх',
        accessor: 'price',
        width: 15,
        sortable: true,
        render: (value) => (
          <div className="px-2 py-1">
            {value
              ? Number(value)
                  .toLocaleString('en-En', {
                    minimumFractionDigits: 3,
                    maximumFractionDigits: 3,
                  })
                  .replace(/,/g, '.')
              : '0.000'}
          </div>
        ),
      },
      {
        id: 'total',
        label: 'Жами',
        accessor: 'amount',
        width: 15,
        sortable: false,
        render: (_value, row) => {
          const total = (row.amount || 0) * (row.price || 0);
          return (
            <div className="px-2 py-1 font-semibold">
              {total
                ? Number(total)
                    .toLocaleString('en-En', {
                      minimumFractionDigits: 3,
                      maximumFractionDigits: 3,
                    })
                    .replace(/,/g, '.')
                : '0.000'}
            </div>
          );
        },
      },
    ],
    [
      editingId,
      editingData,
      errors,
      unit,
      renderImageCell,
      handleFavoriteToggle,
      setEditingData,
    ]
  );

  const actions: DataTableAction<ResourceEstimateItem>[] = useMemo(
    () => [
      {
        label: 'Сақлаш',
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: (row) => handleSaveEdit(row.resourceTypeId),
        variant: 'ghost',
        show: (row) => editingId === row.resourceTypeId,
      },
      {
        label: 'Бекор қилиш',
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelEdit(),
        variant: 'ghost',
        show: (row) => editingId === row.resourceTypeId,
      },
      {
        label: 'Ўчириш',
        icon: <Trash2 className="w-4 h-4 text-red-600" />,
        onClick: (row) => handleDeleteClick(row),
        variant: 'destructive',
        show: (row) => {
          // Har safar role'ni localStorage'dan o'qish va tekshirish
          const role = localStorage.getItem('role');
          const isAdmin = role?.toUpperCase() === 'ADMIN';
          return editingId !== row.resourceTypeId && isAdmin;
        },
      },
    ],
    [editingId, handleSaveEdit, handleCancelEdit, handleDeleteClick]
  );

  const handleRowClick = useCallback(
    (row: ResourceEstimateItem) => {
      //   if (editingId !== row.resourceTypeId && editingId === null) {

      //   }
      handleStartEdit(row);
    },
    [editingId, handleStartEdit]
  );

  const config: DataTableConfig<ResourceEstimateItem> = useMemo(
    () => ({
      columns,
      actions,
      enablePagination: false,
      enableSelection: true,
      emptyMessage,
      onSortChange: handleSortChange,
      onRowClick: handleRowClick,
    }),
    [columns, actions, emptyMessage, handleSortChange, handleRowClick]
  );

  return { config, columns, actions };
};
