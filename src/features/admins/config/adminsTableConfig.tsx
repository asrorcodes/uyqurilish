import { Save, X, Trash2, Pencil } from 'lucide-react';
import type { DataTableConfig } from '@/components/common/data-table/types';
import type { AdminItem } from '../types/index';
import {
  PhoneCell,
  StatusCell,
  CommentCell,
  CreatedAtCell,
} from '../components/AdminCellRenderers';

interface TableConfigProps {
  modifiedRows: number[];
  editingData: Record<number, Partial<AdminItem>>;
  visiblePasswords: Set<number>;
  copiedPhone: number | null;
  onCellEdit: (id: number, field: keyof AdminItem, value: any) => void;
  onCopyPhone: (phone: string, id: number, password?: string) => void;
  onTogglePasswordVisibility: (id: number) => void;
  onRoleChange: (id: number, roleId: string | number) => void;
  onSaveRow: (id: number) => void;
  onCancelEdit: (id: number) => void;
  onDeleteClick: (id: number) => void;
  onRowClick: (row: AdminItem) => void;
  onEditClick: (row: AdminItem) => void;
  onSortChange?: (
    sorts: Array<{ field: string; direction: 'asc' | 'desc' }>
  ) => void;
}

export const createAdminsTableConfig = ({
  modifiedRows,
  editingData,
  copiedPhone,
  onCellEdit,
  onCopyPhone,
  onSaveRow,
  onCancelEdit,
  onDeleteClick,
  onRowClick,
  onEditClick,
  onSortChange,
}: TableConfigProps): DataTableConfig<AdminItem> => {
  return {
    columns: [
      {
        id: 'fullName',
        label: 'Ф.И.О',
        accessor: 'fullName',
        editable: false,
        sortable: true,
      },
      {
        id: 'phoneNumber',
        label: 'Телефон',
        accessor: 'phoneNumber',
        editable: false,
        sortable: true,
        render: (value, row) => (
          <PhoneCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
            copiedPhone={copiedPhone}
            onCopyPhone={onCopyPhone}
          />
        ),
      },
      {
        id: 'organization',
        label: 'Ташкилот',
        accessor: 'organizationName',
        editable: false,
        sortable: true,
      },
      {
        id: 'status',
        label: 'Статус',
        accessor: 'status',
        editable: false,
        sortable: true,
        render: (value, row) => (
          <StatusCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
          />
        ),
      },
      {
        id: 'createdAt',
        label: 'Яратилган сана',
        accessor: 'createdAt',
        editable: false,
        sortable: true,
        render: (value) => <CreatedAtCell value={value} />,
      },
      {
        id: 'comment',
        label: 'Изоҳ',
        accessor: 'comment',
        editable: false,
        maxLength: 500,
        render: (value, row) => (
          <CommentCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
          />
        ),
      },
    ],
    actions: [
      {
        label: 'Сақлаш',
        icon: <Save size={16} className="text-green-600" />,
        variant: 'default',
        onClick: (row) => onSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: 'Бекор қилиш',
        icon: <X size={16} className="text-red-600" />,
        variant: 'outline',
        onClick: (row) => onCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: 'Tahrirlash',
        icon: <Pencil size={16} className="text-gray-500" />,
        variant: 'outline',
        onClick: (row) => {
          onEditClick(row);
        },
        show: (_row) => false,
      },
      {
        label: 'Ўчириш',
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: 'destructive',
        onClick: (row) => onDeleteClick(row.id),
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    enableSelection: false,
    enablePagination: false,
    itemsPerPage: 20,
    onRowClick,
    onSortChange,
  };
};
