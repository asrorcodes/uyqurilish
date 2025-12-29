import { Save, X, Trash2, History, PencilLine } from 'lucide-react';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import type { ChiefDisplayItem, ChiefItem } from '../types/index';
import { FullNameCell, PhoneCell } from '../components/ChiefCellRenderers';

interface TableConfigProps {
  editingRowId: number | null;
  editingData: Partial<ChiefItem>;
  visiblePasswords: Set<number>;
  copiedPhone: number | null;
  showPasswordEdit: boolean;
  buildingOptions: Array<{ label: string; value: string }>;
  onCellEdit: (field: keyof ChiefItem, value: any) => void;
  onCopyPhone: (phone: string, chiefId: number, password?: string) => void;
  onTogglePasswordVisibility: (chiefId: number) => void;
  onTogglePasswordEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDeleteClick: (id: number) => void;
  onRowClick: (row: ChiefDisplayItem) => void;
  onSortChange?: (
    sorts: Array<{ field: string; direction: 'asc' | 'desc' }>
  ) => void;
  onHistoryClick: (row: ChiefDisplayItem) => void;
}

export const createChiefsTableConfig = ({
  editingRowId,
  editingData,
  copiedPhone,
  onCellEdit,
  onCopyPhone,
  onSaveEdit,
  onCancelEdit,
  onDeleteClick,
  onRowClick,
  onSortChange,
  onHistoryClick,
}: TableConfigProps): DataTableConfig<ChiefDisplayItem> => {
  return {
    columns: [
      {
        id: 'fullName',
        label: 'Ф.И.Ш',
        accessor: 'fullName',
        width: 20,
        editable: false,
        sortable: true,
        render: (value, row) => (
          <FullNameCell
            value={value}
            row={row}
            isEditing={editingRowId === row.id}
            editingData={editingData}
            onCellEdit={onCellEdit}
          />
        ),
      },
      {
        id: 'phoneNumber',
        label: 'Телефон',
        accessor: 'phoneNumber',
        width: 15,
        editable: false,
        sortable: true,
        render: (value, row) => (
          <PhoneCell
            value={value}
            row={row}
            isEditing={editingRowId === row.id}
            editingData={editingData}
            onCellEdit={onCellEdit}
            copiedPhone={copiedPhone}
            onCopyPhone={onCopyPhone}
          />
        ),
      },
      {
        id: 'jobTitle',
        label: 'Касби',
        accessor: 'job',
        width: 15,
        editable: false,
        sortable: true,
      },
      {
        id: 'total',
        label: 'Жами сумма',
        accessor: 'total',
        width: 15,
        editable: false,
        sortable: false,
        render: (value) => (
          <span>
            {value
              ? value.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                })
              : 0}
          </span>
        ),
      },
      {
        id: 'made',
        label: 'Олган сумма',
        accessor: 'made',
        width: 10,
        editable: false,
        sortable: true,
        render: (value) => (
          <span>
            {value
              ? value.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                })
              : 0}
          </span>
        ),
      },
      {
        id: 'rest',
        label: 'Қолган сумма',
        accessor: 'rest',
        width: 15,
        editable: false,
        sortable: true,
        render: (value) => (
          <span>
            {value
              ? value.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                })
              : 0}
          </span>
        ),
      },
    ],
    actions: [
      {
        label: 'Сақлаш',
        icon: <Save size={16} className="text-green-600" />,
        variant: 'ghost',
        onClick: onSaveEdit,
        show: (row) => editingRowId === row.id,
      },
      {
        label: 'Бекор қилиш',
        icon: <X size={16} className="text-red-600" />,
        variant: 'ghost',
        onClick: onCancelEdit,
        show: (row) => editingRowId === row.id,
      },
      {
        label: 'Ўзгартириш',
        icon: <PencilLine size={16} className="text-black" />,
        variant: 'destructive',
        onClick: onRowClick,
        show: (row) => editingRowId !== row.id,
      },
      {
        label: 'Тарих',
        icon: <History size={16} className="text-black" />,
        variant: 'destructive',
        onClick: onHistoryClick,
        show: (row) => editingRowId !== row.id,
      },
      {
        label: 'Ўчириш',
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: 'destructive',
        onClick: (row) => onDeleteClick(row.id),
        show: (row) => editingRowId !== row.id,
      },
    ],
    onRowClick,
    enableSelection: false,
    enablePagination: true,
    itemsPerPage: 20,
    onSortChange,
  };
};
