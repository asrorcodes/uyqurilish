import type { DataTableConfig } from "@/components/common/data-table/types";
import type { EmployeeItem, RoleItem } from "../types/index";
import {
  FullNameCell,
  PhoneCell,
  PasswordCell,
  SalaryCell,
  BuildingCell,
  RoleCell,
  StatusCell,
  CommentCell,
  CreatedAtCell,
} from "../components/EmployeeCellRenderers";

interface TableConfigProps {
  modifiedRows: number[];
  editingData: Record<number, Partial<EmployeeItem>>;
  visiblePasswords: Set<number>;
  copiedPhone: number | null;
  moneyTypeOptions: Array<{ label: string; value: string }>;
  moneyTypes: Array<{ id: number; code: string }>;
  buildings: Array<{ id: number; name: string }>;
  roles: RoleItem[];
  onCellEdit: (id: number, field: keyof EmployeeItem, value: any) => void;
  onCopyPhone: (phone: string, id: number, password?: string) => void;
  onTogglePasswordVisibility: (id: number) => void;
  onRoleChange: (id: number, roleId: string | number) => void;
  onRowClick: (row: EmployeeItem) => void;
  onSortChange?: (
    sorts: Array<{ field: string; direction: "asc" | "desc" }>,
  ) => void;
}

export const createEmployeesTableConfig = ({
  modifiedRows,
  editingData,
  visiblePasswords,
  copiedPhone,
  buildings,
  roles,
  onCellEdit,
  onCopyPhone,
  onTogglePasswordVisibility,
  onRoleChange,
  onRowClick,
  onSortChange,
}: TableConfigProps): DataTableConfig<EmployeeItem> => {
  return {
    columns: [
      {
        id: "fullName",
        label: "Ф.И.О",
        accessor: "fullName",
        width: 25,
        editable: true,
        maxLength: 100,
        render: (value, row) => (
          <FullNameCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
          />
        ),
      },
      {
        id: "phoneNumber",
        label: "Телефон",
        accessor: "phoneNumber",
        width: 18,
        editable: true,
        sortable: true,
        maxLength: 13,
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
        id: "password",
        label: "Парол",
        accessor: "password",
        width: 10,
        editable: true,
        sortable: true,
        render: (value, row) => (
          <PasswordCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
            isNew={row.id < 0}
            isVisible={visiblePasswords.has(row.id)}
            onToggleVisibility={onTogglePasswordVisibility}
          />
        ),
      },
      {
        id: "salary",
        label: "Маош",
        accessor: "salary",
        width: 10,
        editable: true,
        sortable: true,
        render: (value, row) => (
          <SalaryCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
          />
        ),
      },
      //   {
      //     id: "moneyTypeId",
      //     label: "Валюта",
      //     accessor: "moneyTypeId",
      //     width: 8,
      //     editable: true,
      //     render: (value, row) => (
      //       <MoneyTypeCell
      //         value={value}
      //         row={row}
      //         isEditing={modifiedRows.includes(row.id)}
      //         editingData={editingData}
      //         onCellEdit={onCellEdit}
      //         moneyTypeOptions={moneyTypeOptions}
      //         moneyTypes={moneyTypes}
      //       />
      //     ),
      //   },
      {
        id: "buildingIds",
        label: "Объектлар",
        accessor: "buildingIds",
        width: 14,
        editable: true,
        sortable: false,
        render: (value, row) => (
          <BuildingCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
            buildings={buildings}
          />
        ),
      },
      {
        id: "roles",
        label: "Роллар",
        accessor: "roles",
        width: 12,
        editable: true,
        sortable: false,
        render: (value, row) => (
          <RoleCell
            value={value}
            row={row}
            isEditing={modifiedRows.includes(row.id)}
            editingData={editingData}
            onCellEdit={onCellEdit}
            roles={roles}
            onRoleChange={onRoleChange}
          />
        ),
      },
      {
        id: "status",
        label: "Статус",
        accessor: "status",
        width: 10,
        editable: true,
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
        id: "comment",
        label: "Изоҳ",
        accessor: "comment",
        width: 10,
        editable: true,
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
      {
        id: "createdAt",
        label: "Яратилган сана",
        accessor: "createdAt",
        width: 12,
        editable: false,
        sortable: true,
        render: (value) => <CreatedAtCell value={value} />,
      },
    ],
    enableSelection: false,
    enablePagination: true,
    itemsPerPage: 20,
    onRowClick,
    onSortChange,
  };
};
