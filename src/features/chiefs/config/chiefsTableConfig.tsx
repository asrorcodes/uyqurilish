import { Save, X, Trash2 } from "lucide-react";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type { ChiefItem } from "../types/index";
import {
  FullNameCell,
  PhoneCell,
  PasswordCell,
  JobTitleCell,
  BuildingCell,
  StatusCell,
  CommentCell,
} from "../components/ChiefCellRenderers";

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
  onRowClick: (row: ChiefItem) => void;
  onSortChange?: (sorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => void;
}

export const createChiefsTableConfig = ({
  editingRowId,
  editingData,
  visiblePasswords,
  copiedPhone,
  showPasswordEdit,
  buildingOptions,
  onCellEdit,
  onCopyPhone,
  onTogglePasswordVisibility,
  onTogglePasswordEdit,
  onSaveEdit,
  onCancelEdit,
  onDeleteClick,
  onRowClick,
  onSortChange,
}: TableConfigProps): DataTableConfig<ChiefItem> => {
  return {
    columns: [
      {
        id: "fullName",
        label: "Ф.И.Ш",
        accessor: "fullName",
        width: 20,
        editable: true,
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
        id: "phoneNumber",
        label: "Телефон",
        accessor: "phoneNumber",
        width: 15,
        editable: true,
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
        id: "password",
        label: "Парол",
        accessor: "password",
        width: 15,
        editable: true,
        sortable: true,
        render: (value, row) => (
          <PasswordCell
            value={value}
            row={row}
            isEditing={editingRowId === row.id}
            editingData={editingData}
            onCellEdit={onCellEdit}
            isVisible={visiblePasswords.has(row.id)}
            showPasswordEdit={showPasswordEdit}
            onToggleVisibility={onTogglePasswordVisibility}
            onTogglePasswordEdit={onTogglePasswordEdit}
          />
        ),
      },
      {
        id: "jobTitle",
        label: "Касби",
        accessor: "jobTitle",
        width: 15,
        editable: true,
        sortable: true,
        render: (value, row) => (
          <JobTitleCell
            value={value}
            row={row}
            isEditing={editingRowId === row.id}
            editingData={editingData}
            onCellEdit={onCellEdit}
          />
        ),
      },
      {
        id: "buildings",
        label: "Объектлар",
        accessor: "buildings",
        width: 15,
        editable: true,
        sortable: false,
        render: (value, row) => (
          <BuildingCell
            value={value}
            row={row}
            isEditing={editingRowId === row.id}
            editingData={editingData}
            onCellEdit={onCellEdit}
            buildingOptions={buildingOptions}
          />
        ),
      },
      {
        id: "status",
        label: "Статус",
        accessor: "status",
        width: 10,
        editable: false,
        sortable: true,
        render: (value) => <StatusCell value={value} />,
      },
      {
        id: "comment",
        label: "Изоҳ",
        accessor: "comment",
        width: 15,
        editable: true,
        render: (value, row) => (
          <CommentCell
            value={value}
            row={row}
            isEditing={editingRowId === row.id}
            editingData={editingData}
            onCellEdit={onCellEdit}
          />
        ),
      },
    ],
    actions: [
      {
        label: "Сақлаш",
        icon: <Save size={16} className="text-green-600" />,
        variant: "ghost",
        onClick: onSaveEdit,
        show: (row) => editingRowId === row.id,
      },
      {
        label: "Бекор қилиш",
        icon: <X size={16} className="text-red-600" />,
        variant: "ghost",
        onClick: onCancelEdit,
        show: (row) => editingRowId === row.id,
      },
      {
        label: "Ўчириш",
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: "destructive",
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

