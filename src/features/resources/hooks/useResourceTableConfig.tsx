import { useMemo } from 'react';
import type { DataTableConfig } from '@/components/common/data-table/types';
import { Trash2, X, Check } from 'lucide-react';
import {
  FavoriteColumnRenderer,
  ImageColumnRenderer,
  CodeColumnRenderer,
  NameColumnRenderer,
  CategoryColumnRenderer,
  UnitColumnRenderer,
} from '../components/ResourceTableColumnRenderers';

interface ResourceItem {
  id: number | string;
  resourceTypeId: number;
  favorite?: boolean;
  url?: string;
  code: string;
  materialType?: string;
  categoryName?: string;
  categoryId?: number;
  unit?: string;
  unitId?: number;
  amount?: number;
  price?: number;
  sourceName?: string;
  createdAt?: string;
}

interface CreateRequest {
  name: string;
  code: string;
  category_id?: number;
  unit_id?: number;
}

interface FilterOption {
  id: number;
  name: string;
  value: string;
  code?: string;
}

interface UseResourceTableConfigProps<T extends ResourceItem, C extends CreateRequest> {
  // State
  isAddingNew: boolean;
  newResource: C;
  setNewResource: (data: C | ((prev: C) => C)) => void;
  editingId: number | null;
  editingData: C | null;
  setEditingData: (data: C | null) => void;
  errors: Record<string, string>;
  // Options
  categoryOptions: FilterOption[];
  unitOptions: FilterOption[];
  // Handlers
  handleFavoriteToggle: (item: T) => void;
  handleImageClick: (url: string) => void;
  handleImageUploadClick: (row: T) => void;
  handleSaveNew: () => void;
  handleCancelNew: () => void;
  handleSaveEdit: (id: number) => void;
  handleCancelEdit: () => void;
  handleDeleteClick: (item: T) => void;
  handleSortChange: (sorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => void;
  handleRowClick: (row: T) => void;
  // Labels
  nameLabel: string;
  namePlaceholder: string;
  codePlaceholder?: string;
  emptyMessage: string;
  // Get display values
  getCategoryDisplay: (row: T) => string;
  getUnitDisplay: (row: T) => string;
  getNameDisplay: (row: T) => string;
}

export const useResourceTableConfig = <
  T extends ResourceItem,
  C extends CreateRequest
>({
  isAddingNew,
  newResource,
  setNewResource,
  editingId,
  editingData,
  setEditingData,
  errors,
  categoryOptions,
  unitOptions,
  handleFavoriteToggle,
  handleImageClick,
  handleImageUploadClick,
  handleSaveNew,
  handleCancelNew,
  handleSaveEdit,
  handleCancelEdit,
  handleDeleteClick,
  handleSortChange,
  handleRowClick,
  nameLabel,
  namePlaceholder,
  codePlaceholder = 'Код',
  emptyMessage,
  getCategoryDisplay,
  getUnitDisplay,
  getNameDisplay,
}: UseResourceTableConfigProps<T, C>): DataTableConfig<T> => {
  return useMemo(
    () => ({
      columns: [
        {
          id: 'favorite',
          label: '',
          accessor: 'favorite' as any,
          width: 5,
          sortable: true,
          render: (_value, row) => {
            const isNew = (row as any).id === ('new' as any);
            return (
              <FavoriteColumnRenderer
                isNew={isNew}
                favorite={Boolean(row.favorite)}
                onFavoriteToggle={() => handleFavoriteToggle(row)}
              />
            );
          },
        },
        {
          id: 'image',
          label: 'Расм',
          accessor: 'url' as any,
          width: 6,
          render: (url: string, row: T) => (
            <ImageColumnRenderer
              imageUrl={url || ''}
              onImageClick={() => handleImageClick(url || '')}
              onImageUploadClick={() => handleImageUploadClick(row)}
            />
          ),
        },
        {
          id: 'code',
          label: 'Код',
          accessor: 'code',
          width: 10,
          sortable: true,
          render: (v, row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            return (
              <CodeColumnRenderer
                isNew={isNew}
                isEditing={isEditing}
                value={isNew ? newResource.code : isEditing ? editingData?.code || '' : v}
                onChange={(value) => {
                  if (isNew) {
                    setNewResource({ ...newResource, code: value });
                  } else if (isEditing && editingData) {
                    setEditingData({ ...editingData, code: value });
                  }
                }}
                placeholder={codePlaceholder}
                error={errors.code}
              />
            );
          },
        },
        {
          id: 'materialType',
          label: nameLabel,
          accessor: 'materialType' as any,
          width: 50,
          sortable: true,
          render: ( row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            return (
              <NameColumnRenderer
                isNew={isNew}
                isEditing={isEditing}
                value={isNew ? newResource.name : isEditing ? editingData?.name || '' : getNameDisplay(row)}
                onChange={(value) => {
                  if (isNew) {
                    setNewResource({ ...newResource, name: value });
                  } else if (isEditing && editingData) {
                    setEditingData({ ...editingData, name: value });
                  }
                }}
                placeholder={namePlaceholder}
                error={errors.name}
                displayValue={getNameDisplay(row)}
              />
            );
          },
        },
        {
          id: 'categoryName',
          label: 'Категория',
          accessor: 'categoryName' as any,
          width: 15,
          sortable: false,
          render: (_v, row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            return (
              <CategoryColumnRenderer
                isNew={isNew}
                isEditing={isEditing}
                value={
                  isNew
                    ? newResource.category_id || 0
                    : isEditing
                    ? editingData?.category_id || 0
                    : (row as any).categoryId || 0
                }
                options={categoryOptions}
                onChange={(value) => {
                  if (isNew) {
                    setNewResource({ ...newResource, category_id: value });
                  } else if (isEditing && editingData) {
                    setEditingData({ ...editingData, category_id: value });
                  }
                }}
                error={errors.category_id}
                displayValue={getCategoryDisplay(row)}
              />
            );
          },
        },
        {
          id: 'unit',
          label: 'Бирлик',
          accessor: 'unit' as any,
          width: 10,
          sortable: false,
          render: (_v, row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            return (
              <UnitColumnRenderer
                isNew={isNew}
                isEditing={isEditing}
                value={
                  isNew
                    ? newResource.unit_id || 0
                    : isEditing
                    ? editingData?.unit_id || 0
                    : (row as any).unitId || 0
                }
                options={unitOptions}
                onChange={(value) => {
                  if (isNew) {
                    setNewResource({ ...newResource, unit_id: value });
                  } else if (isEditing && editingData) {
                    setEditingData({ ...editingData, unit_id: value });
                  }
                }}
                error={errors.unit_id}
                displayValue={getUnitDisplay(row)}
              />
            );
          },
        },
        {
          id: 'amount',
          label: 'Миқдор',
          accessor: 'amount' as any,
          width: 10,
          sortable: true,
          render: (v) => (
            <div className="px-2 py-1">
              {v != null ? Number(v).toLocaleString() : '0'}
            </div>
          ),
        },
        {
          id: 'price',
          label: 'Нарх',
          accessor: 'price' as any,
          width: 10,
          sortable: true,
          render: (v) => (
            <div className="px-2 py-1">
              {v != null ? Number(v).toLocaleString() : '0'}
            </div>
          ),
        },
        {
          id: 'totalPrice',
          label: 'Умумий нарх',
          accessor: 'amount' as any,
          width: 12,
          sortable: false,
          render: (_v, r) => {
            const amount = (r as any).amount != null ? Number((r as any).amount) : 0;
            const price = (r as any).price != null ? Number((r as any).price) : 0;
            const total = amount * price;
            return (
              <div className="px-2 py-1">
                {total.toLocaleString()}
              </div>
            );
          },
        },
        {
          id: 'sourceName',
          label: 'Манба',
          accessor: 'sourceName' as any,
          width: 15,
          sortable: false,
          render: (v) => <div className="px-2 py-1">{v || ''}</div>,
        },
        {
          id: 'createdAt',
          label: 'Яратилган',
          accessor: 'createdAt' as any,
          width: 10,
          sortable: true,
          render: (v) => (
            <div className="px-2 py-1">
              {v && v !== '9999-12-31T00:00:00'
                ? new Date(v).toLocaleDateString('uz-UZ')
                : '-'}
            </div>
          ),
        },
      ],
      actions: [
        {
          label: 'Сақлаш',
          icon: <Check className="w-4 h-4 text-green-600" />,
          onClick: () => handleSaveNew(),
          show: (row) => (row as any).id === ('new' as any),
          variant: 'ghost',
        },
        {
          label: 'Бекор қилиш',
          icon: <X className="w-4 h-4 text-red-600" />,
          onClick: () => handleCancelNew(),
          show: (row) => (row as any).id === ('new' as any),
          variant: 'ghost',
        },
        {
          label: 'Сақлаш',
          icon: <Check className="w-4 h-4 text-green-600" />,
          onClick: (row) => handleSaveEdit((row as any).resourceTypeId),
          show: (row) => editingId === (row as any).resourceTypeId,
          variant: 'ghost',
        },
        {
          label: 'Бекор қилиш',
          icon: <X className="w-4 h-4 text-red-600" />,
          onClick: () => handleCancelEdit(),
          show: (row) => editingId === (row as any).resourceTypeId,
          variant: 'ghost',
        },
        {
          label: 'Ўчириш',
          icon: <Trash2 className="w-4 h-4 text-red-600" />,
          onClick: (row) => handleDeleteClick(row as any),
          show: (row) =>
            editingId !== (row as any).resourceTypeId &&
            (row as any).id !== ('new' as any),
          variant: 'destructive',
        },
      ],
      enableSelection: true,
      enablePagination: false,
      emptyMessage,
      onSortChange: handleSortChange,
      onRowClick: handleRowClick,
    }),
    [
      isAddingNew,
      newResource,
      setNewResource,
      editingId,
      editingData,
      setEditingData,
      errors,
      categoryOptions,
      unitOptions,
      handleFavoriteToggle,
      handleImageClick,
      handleImageUploadClick,
      handleSaveNew,
      handleCancelNew,
      handleSaveEdit,
      handleCancelEdit,
      handleDeleteClick,
      handleRowClick,
      nameLabel,
      namePlaceholder,
      codePlaceholder,
      emptyMessage,
      getCategoryDisplay,
      getUnitDisplay,
      getNameDisplay,
    ]
  );
};

