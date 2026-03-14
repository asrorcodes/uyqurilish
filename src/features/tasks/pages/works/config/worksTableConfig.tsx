import { useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type {
  DataTableColumn,
  DataTableAction,
} from '@/components/common/DataTable/types';
import type { WorkItem } from '../types/works';
import {
  WorkStatusBadge,
  STATUS_OPTIONS_LIST,
} from '../components/WorkStatusBadge';

const calculateTotalPrice = (amount: number, unitPrice: number) => {
  return amount * unitPrice;
};

// Get today's date in YYYY-MM-DD format
const getTodayDate = () => {
  return new Date().toISOString().split('T')[0];
};

export const useWorkColumns = (
  modifiedRows: number[],
  editingData: Record<number, Partial<WorkItem>>,
  units: any[],
  onCellEdit: (id: number | string, field: keyof WorkItem, value: any) => void,
  canUpdateChildStatus: boolean,
  canUpdate: boolean
): DataTableColumn<WorkItem>[] => {
  const unitOptions = useMemo(
    () =>
      units.map((u: any) => ({
        label: `${u.code}`,
        value: String(u.id),
      })),
    [units]
  );

  const statusOptionsForEdit = useMemo(
    () =>
      STATUS_OPTIONS_LIST.map((s) => ({
        label: s.label,
        value: s.value,
      })),
    []
  );

  return useMemo(
    () => [
      {
        id: 'workType',
        label: 'Иш тури',
        accessor: 'workType',
        width: 25,
        sortable: false,
      },
      {
        id: 'workCode',
        label: 'Иш коди',
        accessor: 'workCode',
        width: 10,
        sortable: false,
      },
      {
        id: 'categoryName',
        label: 'Категория',
        accessor: 'categoryName',
        width: 10,
        sortable: false,
      },
      {
        id: 'bossName',
        label: 'Масъул шахс',
        accessor: 'bossName',
        width: 10,
        sortable: false,
      },
      {
        id: 'building',
        label: 'Объект',
        accessor: 'buildingName',
        width: 10,
        sortable: false,
        render: (_, row) => (
          <div className="px-2 py-1">
            <div className="font-medium">{row.buildingName}</div>
          </div>
        ),
      },
      {
        id: 'unit',
        label: 'Иш бирлиги',
        accessor: 'unit',
        width: 10,
        editable: false,
        sortable: false,
        // render: (_, row) => {
        //   const isEditing = modifiedRows.includes(row.id);

        //   if (isEditing) {
        //     return (
        //       <EditableCombobox
        //         value={String(editingData[row.id]?.unitId || row.unitId || '')}
        //         options={unitOptions}
        //         onChange={(newValue) => {
        //           const unit: any = units.find(
        //             (u: any) => String(u.id) === newValue
        //           );
        //           if (unit) {
        //             onCellEdit(row.id, 'unitId', unit.id);
        //             onCellEdit(row.id, 'unit', unit.name);
        //           }
        //         }}
        //         placeholder="Иш бирлигини танланг"
        //         searchPlaceholder="Қидириш..."
        //       />
        //     );
        //   }

        //   return <span className="px-2 py-1">{row.unit || '-'}</span>;
        // },
      },
      {
        id: 'amount',
        label: 'Иш миқдори',
        accessor: 'amount',
        width: 10,
        sortable: false,
        render: (value) => (
          <div className="px-2 py-1 text-right" title={value.toLocaleString()}>
            {value}
          </div>
        ),
      },
      {
        id: 'unitPrice',
        label: 'Бирлик нарх',
        accessor: 'unitPrice',
        width: 10,
        sortable: false,
        render: (value) => (
          <div className="px-2 py-1 text-right" title={value.toLocaleString()}>
            {value.toLocaleString()}
          </div>
        ),
      },
      {
        id: 'totalPrice',
        label: 'Умумий нарх',
        accessor: 'amount',
        width: 10,
        sortable: false,
        render: (_, row) => (
          <div
            className="px-2 py-1 text-right font-medium"
            title={calculateTotalPrice(
              row.amount,
              row.unitPrice
            ).toLocaleString()}
          >
            {calculateTotalPrice(row.amount, row.unitPrice).toLocaleString()}
          </div>
        ),
      },
      // {
      //   id: 'givenAmount',
      //   label: 'Берилган сумма',
      //   accessor: 'amount',
      //   width: 10,
      //   sortable: false,
      //   render: (_, row) => (
      //     <div className="px-2 py-1 text-right" title="0">
      //       {row.finance?.made?.toLocaleString() || 0}
      //     </div>
      //   ),
      // },
      // {
      //   id: 'toGiveAmount',
      //   label: 'Bериладиган сумма',
      //   accessor: 'amount',
      //   width: 10,
      //   sortable: false,
      //   render: (_, row) => {
      //     const restAmount =
      //       row.finance?.rest ?? calculateTotalPrice(row.amount, row.unitPrice);
      //     return (
      //       <div
      //         className="px-2 py-1 text-right"
      //         title={restAmount.toLocaleString()}
      //       >
      //         {restAmount.toLocaleString()}
      //       </div>
      //     );
      //   },
      // },
      {
        id: 'status',
        label: 'Ҳолати',
        accessor: 'status',
        width: 10,
        editable: true,
        sortable: false,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          // Agar canUpdateChildStatus true bo'lsa, statusni o'zgartirish mumkin
          if (canUpdateChildStatus) {
            const currentStatus = isEditing && editingData[row.id]?.status !== undefined 
              ? editingData[row.id].status 
              : row.status;
            return (
              <div onClick={(e) => e.stopPropagation()}>
                <Select
                  value={String(currentStatus || '')}
                  onValueChange={(newValue) => {
                    onCellEdit(row.id, 'status', newValue);
                  }}
                >
                  <SelectTrigger className="h-8 w-full">
                    <SelectValue placeholder="Ҳолат танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptionsForEdit.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          }

          // Agar isEditing bo'lsa va canUpdate true bo'lsa, EditableCombobox ko'rsatamiz
          if (isEditing) {
            const currentStatus = editingData[row.id]?.status !== undefined 
              ? editingData[row.id].status 
              : row.status;
            return (
              <EditableCombobox
                value={String(currentStatus || '')}
                options={statusOptionsForEdit}
                onChange={(newValue) => {
                  onCellEdit(row.id, 'status', newValue);
                }}
                placeholder="Ҳолат танланг"
                searchPlaceholder="Қидириш..."
              />
            );
          }

          return <WorkStatusBadge status={value as string} />;
        },
      },
      {
        id: 'start',
        label: 'Бошланиш санаси',
        accessor: 'start',
        width: 8,
        editable: true,
        sortable: false,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <input
                type="date"
                value={editingData[row.id]?.start || row.start || ''}
                onChange={(e) => onCellEdit(row.id, 'start', e.target.value)}
                min={getTodayDate()}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            );
          }

          return <span className="px-2 py-1">{value}</span>;
        },
      },
      {
        id: 'end',
        label: 'Тугаш санаси',
        accessor: 'end',
        width: 8,
        editable: true,
        sortable: false,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <input
                type="date"
                value={editingData[row.id]?.end || row.end || ''}
                onChange={(e) => onCellEdit(row.id, 'end', e.target.value)}
                min={getTodayDate()}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            );
          }

          return <span className="px-2 py-1">{value}</span>;
        },
      },
    ],
    [
      modifiedRows,
      editingData,
      units,
      unitOptions,
      statusOptionsForEdit,
      onCellEdit,
      canUpdateChildStatus,
      canUpdate,
    ]
  );
};

export const useWorkActions = (
  modifiedRows: number[],
  onDelete: (work: WorkItem) => void,
  canDelete: boolean
): DataTableAction<WorkItem>[] => {
  return useMemo(
    () => [
      {
        label: 'Ўчириш',
        icon: <Trash2 size={18} className="text-red-500" />,
        onClick: onDelete,
        show: (row) => canDelete && !modifiedRows.includes(row.id),
      },
    ],
    [modifiedRows, onDelete, canDelete]
  );
};
