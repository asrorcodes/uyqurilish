import { useMemo } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import FormattedNumberInput from '@/components/common/inputs/FormattedNumberInput';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import type {
  DataTableColumn,
  DataTableConfig,
} from '@/components/common/DataTable/types';
import type { TransactionItem, TagItem } from '../types/index';
import { TransactionStatusBadge } from '../components/TransactionStatusBadge';
import { FileUploadCell } from '../components/FileUploadCell';
import { TagCell } from '../components/TagCell';
import { toLocalInputValue, formatDateTime } from '../utils/dateUtils';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import type { EmployeeItem } from '@/features/employees/types';

interface UseFinanceTableConfigProps {
  modifiedRows: number[];
  editingData: Record<number, Partial<TransactionItem>>;
  moneyTypes: Array<{ id: number; code: string }>;
  buildings: Array<{ id: number; name: string }>;
  tags: TagItem[];
  onCellEdit: (
    id: number | string,
    field: keyof TransactionItem,
    value: any
  ) => void;
  onFileUpload: (transactionId: number, file: File) => void;
  onViewFiles: (files: any[]) => void;
  onTagChange: (id: number, tagIds: string[]) => void;
  onSortChange?: (
    sorts: Array<{ field: string; direction: 'asc' | 'desc' }>
  ) => void;
  employees: Array<EmployeeItem>;
}

export const useFinanceTableConfig = ({
  modifiedRows,
  editingData,
  moneyTypes,
  buildings,
  tags,
  onCellEdit,
  onFileUpload,
  onViewFiles,
  onTagChange,
  onSortChange,
  employees,
}: UseFinanceTableConfigProps): DataTableConfig<TransactionItem> => {
  const moneyTypeOptions = useMemo(
    () =>
      moneyTypes.map((m) => ({
        label: m.code,
        value: String(m.id),
      })),
    [moneyTypes]
  );

  const role = useAuthStore
    .getState()
    .user?.roles?.find((r) => r === 'ADMIN' || r === 'ACCOUNTANT');

  return useMemo(() => {
    const cols: DataTableColumn<TransactionItem>[] = [
      {
        id: 'type',
        label: 'Тури',
        accessor: 'type',
        width: 5,
        sortable: true,
        editable: true,
        render: (value: string, row: TransactionItem) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || 'INCOME'}
                onChange={(e) => onCellEdit(row.id, 'type', e.target.value)}
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="INCOME">Kirim</option>
                <option value="EXPENSE">Chiqim</option>
              </select>
            );
          }

          return (
            <div className="flex items-center justify-center">
              {value === 'INCOME' ? (
                <ArrowUp className="w-5 h-5 text-green-600" />
              ) : (
                <ArrowDown className="w-5 h-5 text-red-600" />
              )}
            </div>
          );
        },
      },
      {
        id: 'date',
        label: 'Сана ва вақт',
        accessor: 'date',
        width: 10,
        sortable: true,
        editable: true,
        render: (value: string | undefined, row: TransactionItem) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            const dateValue = value ? toLocalInputValue(value) : '';
            return (
              <Input
                type="datetime-local"
                value={dateValue}
                onChange={(e) => {
                  const d = new Date(e.target.value);
                  d.setSeconds(0, 0);
                  onCellEdit(row.id, 'date', d.toISOString());
                }}
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          if (!value) return <span className="text-gray-400">-</span>;

          const formatted = formatDateTime(value); // "15 Nov 2025 08:42"
          const parts = formatted.split(' ');
          const datePart = `${parts[0]} ${parts[1]} ${parts[2]}`; // "15 Nov 2025"
          const timePart = parts[3]; // "08:42"

          return (
            <div className="flex flex-col">
              <span className="text-xs text-gray-700 font-medium">
                {datePart}
              </span>
              <span className="text-xs text-gray-500">{timePart}</span>
            </div>
          );
        },
      },
      {
        id: 'comment',
        label: 'Изоҳ',
        accessor: 'comment',
        width: 15,
        editable: true,
        maxLength: 500,
        render: (value: string, row: TransactionItem) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <Input
                value={editingData[row.id]?.comment ?? value ?? ''}
                onChange={(e) => onCellEdit(row.id, 'comment', e.target.value)}
                placeholder="Изоҳ"
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span className="text-sm text-gray-700" title={value || ''}>
              {value?.slice(0, 15) || (
                <span className="text-gray-400 italic">-</span>
              )}
            </span>
          );
        },
      },
      {
        id: 'amount',
        label: 'Сумма*',
        accessor: 'amount',
        width: 12,
        sortable: true,
        editable: true,
        render: (value: number, row: TransactionItem) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <div className="flex gap-2">
                <FormattedNumberInput
                  value={Number(editingData[row.id]?.amount ?? value ?? 0)}
                  onChange={(num) => onCellEdit(row.id, 'amount', num)}
                  placeholder="Сумма"
                  className="w-[200px] h-8 text-xs"
                  inputProps={{ onClick: (e) => e.stopPropagation() }}
                />
                <EditableCombobox
                  value={String(
                    (editingData[row.id]?.moneyTypeId ?? row.moneyTypeId) || 1
                  )}
                  options={moneyTypeOptions}
                  onChange={(newValue) => {
                    onCellEdit(row.id, 'moneyTypeId', Number(newValue));
                    const money = moneyTypes.find(
                      (m) => m.id === Number(newValue)
                    );
                    if (money) {
                      onCellEdit(row.id, 'moneyType', money.code);
                    }
                  }}
                  placeholder="Valyuta"
                  allowCustomValue={false}
                />
              </div>
            );
          }

          const typeColor =
            row.type === 'INCOME' ? 'text-green-600' : 'text-red-600';
          return (
            <span className={`font-semibold ${typeColor}`}>
              {value
                ? value.toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })
                : '0'}{' '}
              {row.moneyType || 'UZS'}
            </span>
          );
        },
      },
      {
        id: 'tags',
        label: 'Теглар*',
        accessor: 'tags',
        width: 10,
        editable: true,
        render: (value: TagItem[], row: TransactionItem) => {
          const isEditing = modifiedRows.includes(row.id);
          return (
            <TagCell
              tags={value || []}
              allTags={tags}
              isEditing={isEditing}
              onTagChange={(tagIds) => onTagChange(row.id, tagIds)}
            />
          );
        },
      },
      {
        id: 'buildingId',
        label: 'Обект',
        accessor: 'buildingId',
        width: 10,
        editable: true,
        render: (value: number | null, row: TransactionItem) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || ''}
                onChange={(e) => {
                  const buildingId = Number(e.target.value);
                  onCellEdit(row.id, 'buildingId', buildingId);
                  const building = buildings.find((b) => b.id === buildingId);
                  if (building) {
                    onCellEdit(row.id, 'buildingName', building.name);
                  }
                }}
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="">Танланг...</option>
                {buildings.map((building) => (
                  <option key={building.id} value={building.id}>
                    {building.name}
                  </option>
                ))}
              </select>
            );
          }

          return (
            <span className="text-sm text-gray-700">
              {row.buildingName || '-'}
            </span>
          );
        },
      },
      {
        id: 'status',
        label: 'Ҳолат',
        accessor: 'status',
        width: 10,
        sortable: true,
        editable: true,
        render: (value: string, row: TransactionItem) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <select
                value={value || 'PENDING'}
                onChange={(e) => onCellEdit(row.id, 'status', e.target.value)}
                className="w-full border rounded px-2 py-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <option value="ACCEPTED">Tasdiqlandi</option>
                <option value="PENDING">Kutilmoqda</option>
                <option value="REJECTED">Rad etildi</option>
              </select>
            );
          }

          return <TransactionStatusBadge status={value as any} />;
        },
      },
      {
        id: 'files',
        label: 'Файллар',
        accessor: 'files',
        width: 5,
        editable: false,
        render: (value: any[], row: TransactionItem) => {
          return (
            <FileUploadCell
              files={value || []}
              transactionId={row.id}
              onFileUpload={onFileUpload}
              onViewFiles={onViewFiles}
            />
          );
        },
      },
      ...(role
        ? [
            {
              id: 'userId',
              label: 'Масъул',
              accessor: 'userId' as keyof TransactionItem,
              width: 12,
              editable: true,
              render: (value: number | null, row: TransactionItem) => {
                const isEditing = modifiedRows.includes(row.id);

                if (isEditing) {
                  return (
                    <select
                      value={value || ''}
                      onChange={(e) => {
                        const userId = Number(e.target.value);
                        onCellEdit(row.id, 'userId', userId);
                        const user = employees.find((emp) => emp.id === userId);
                        if (user) {
                          onCellEdit(row.id, 'userName', user.fullName);
                        }
                      }}
                      className="w-full border rounded px-2 py-1 text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <option value="">Танланг...</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.fullName}
                        </option>
                      ))}
                    </select>
                  );
                }

                return <span className="text-sm">{row.userName || '-'}</span>;
              },
            },
          ]
        : []),
    ];

    return {
      columns: cols,
      actions: [],
      enableSelection: false,
      enablePagination: false,
      onSortChange,
    };
  }, [
    role,
    modifiedRows,
    editingData,
    moneyTypes,
    buildings,
    tags,
    moneyTypeOptions,
    onCellEdit,
    onFileUpload,
    onViewFiles,
    onTagChange,
    onSortChange,
  ]);

  //   return useMemo(
  //     () => ({
  //       columns: [
  //         {
  //           id: 'type',
  //           label: 'Тури',
  //           accessor: 'type',
  //           width: 5,
  //           sortable: true,
  //           editable: true,
  //           render: (value, row) => {
  //             const isEditing = modifiedRows.includes(row.id);

  //             if (isEditing) {
  //               return (
  //                 <select
  //                   value={value || 'INCOME'}
  //                   onChange={(e) => onCellEdit(row.id, 'type', e.target.value)}
  //                   className="w-full border rounded px-2 py-1 text-xs"
  //                   onClick={(e) => e.stopPropagation()}
  //                 >
  //                   <option value="INCOME">Kirim</option>
  //                   <option value="EXPENSE">Chiqim</option>
  //                 </select>
  //               );
  //             }

  //             return (
  //               <div className="flex items-center justify-center">
  //                 {value === 'INCOME' ? (
  //                   <ArrowUp className="w-5 h-5 text-green-600" />
  //                 ) : (
  //                   <ArrowDown className="w-5 h-5 text-red-600" />
  //                 )}
  //               </div>
  //             );
  //           },
  //         },
  //         {
  //           id: 'date',
  //           label: 'Сана ва вақт',
  //           accessor: 'date',
  //           width: 10,
  //           sortable: true,
  //           editable: true,
  //           render: (value, row) => {
  //             const isEditing = modifiedRows.includes(row.id);

  //             if (isEditing) {
  //               const dateValue = value ? toLocalInputValue(value) : '';
  //               return (
  //                 <Input
  //                   type="datetime-local"
  //                   value={dateValue}
  //                   onChange={(e) => {
  //                     const d = new Date(e.target.value);
  //                     d.setSeconds(0, 0);
  //                     onCellEdit(row.id, 'date', d.toISOString());
  //                   }}
  //                   className="w-full h-8 text-xs"
  //                   onClick={(e) => e.stopPropagation()}
  //                 />
  //               );
  //             }

  //             if (!value) return <span className="text-gray-400">-</span>;

  //             const formatted = formatDateTime(value); // "15 Nov 2025 08:42"
  //             const parts = formatted.split(' ');
  //             const datePart = `${parts[0]} ${parts[1]} ${parts[2]}`; // "15 Nov 2025"
  //             const timePart = parts[3]; // "08:42"

  //             return (
  //               <div className="flex flex-col">
  //                 <span className="text-xs text-gray-700 font-medium">
  //                   {datePart}
  //                 </span>
  //                 <span className="text-xs text-gray-500">{timePart}</span>
  //               </div>
  //             );
  //           },
  //         },
  //         {
  //           id: 'comment',
  //           label: 'Изоҳ',
  //           accessor: 'comment',
  //           width: 15,
  //           editable: true,
  //           maxLength: 500,
  //           render: (value, row) => {
  //             const isEditing = modifiedRows.includes(row.id);

  //             if (isEditing) {
  //               return (
  //                 <Input
  //                   value={editingData[row.id]?.comment ?? value ?? ''}
  //                   onChange={(e) =>
  //                     onCellEdit(row.id, 'comment', e.target.value)
  //                   }
  //                   placeholder="Изоҳ"
  //                   className="w-full h-8 text-xs"
  //                   onClick={(e) => e.stopPropagation()}
  //                 />
  //               );
  //             }

  //             return (
  //               <span className="text-sm text-gray-700" title={value || ''}>
  //                 {value?.slice(0, 15) || (
  //                   <span className="text-gray-400 italic">-</span>
  //                 )}
  //               </span>
  //             );
  //           },
  //         },
  //         {
  //           id: 'amount',
  //           label: 'Сумма*',
  //           accessor: 'amount',
  //           width: 12,
  //           sortable: true,
  //           editable: true,
  //           render: (value, row) => {
  //             const isEditing = modifiedRows.includes(row.id);

  //             if (isEditing) {
  //               return (
  //                 <div className="flex gap-2">
  //                   <FormattedNumberInput
  //                     value={editingData[row.id]?.amount ?? value ?? 0}
  //                     onChange={(num) => onCellEdit(row.id, 'amount', num)}
  //                     placeholder="Сумма"
  //                     className="w-[200px] h-8 text-xs"
  //                     inputProps={{ onClick: (e) => e.stopPropagation() }}
  //                   />
  //                   <EditableCombobox
  //                     value={String(
  //                       (editingData[row.id]?.moneyTypeId ?? row.moneyTypeId) || 1
  //                     )}
  //                     options={moneyTypeOptions}
  //                     onChange={(newValue) => {
  //                       onCellEdit(row.id, 'moneyTypeId', Number(newValue));
  //                       const money = moneyTypes.find(
  //                         (m) => m.id === Number(newValue)
  //                       );
  //                       if (money) {
  //                         onCellEdit(row.id, 'moneyType', money.code);
  //                       }
  //                     }}
  //                     placeholder="Valyuta"
  //                     allowCustomValue={false}
  //                   />
  //                 </div>
  //               );
  //             }

  //             const typeColor =
  //               row.type === 'INCOME' ? 'text-green-600' : 'text-red-600';
  //             return (
  //               <span className={`font-semibold ${typeColor}`}>
  //                 {value
  //                   ? value.toLocaleString('en-US', {
  //                       minimumFractionDigits: 0,
  //                       maximumFractionDigits: 2,
  //                     })
  //                   : '0'}{' '}
  //                 {row.moneyType || 'UZS'}
  //               </span>
  //             );
  //           },
  //         },
  //         {
  //           id: 'tags',
  //           label: 'Теглар*',
  //           accessor: 'tags',
  //           width: 10,
  //           editable: true,
  //           render: (value: TagItem[], row) => {
  //             const isEditing = modifiedRows.includes(row.id);
  //             return (
  //               <TagCell
  //                 tags={value || []}
  //                 allTags={tags}
  //                 isEditing={isEditing}
  //                 onTagChange={(tagIds) => onTagChange(row.id, tagIds)}
  //               />
  //             );
  //           },
  //         },
  //         {
  //           id: 'buildingId',
  //           label: 'Обект',
  //           accessor: 'buildingId',
  //           width: 10,
  //           editable: true,
  //           render: (value, row) => {
  //             const isEditing = modifiedRows.includes(row.id);

  //             if (isEditing) {
  //               return (
  //                 <select
  //                   value={value || ''}
  //                   onChange={(e) => {
  //                     const buildingId = Number(e.target.value);
  //                     onCellEdit(row.id, 'buildingId', buildingId);
  //                     const building = buildings.find((b) => b.id === buildingId);
  //                     if (building) {
  //                       onCellEdit(row.id, 'buildingName', building.name);
  //                     }
  //                   }}
  //                   className="w-full border rounded px-2 py-1 text-xs"
  //                   onClick={(e) => e.stopPropagation()}
  //                 >
  //                   <option value="">Танланг...</option>
  //                   {buildings.map((building) => (
  //                     <option key={building.id} value={building.id}>
  //                       {building.name}
  //                     </option>
  //                   ))}
  //                 </select>
  //               );
  //             }

  //             return (
  //               <span className="text-sm text-gray-700">
  //                 {row.buildingName || '-'}
  //               </span>
  //             );
  //           },
  //         },
  //         {
  //           id: 'status',
  //           label: 'Ҳолат',
  //           accessor: 'status',
  //           width: 10,
  //           sortable: true,
  //           editable: true,
  //           render: (value, row) => {
  //             const isEditing = modifiedRows.includes(row.id);

  //             if (isEditing) {
  //               return (
  //                 <select
  //                   value={value || 'PENDING'}
  //                   onChange={(e) => onCellEdit(row.id, 'status', e.target.value)}
  //                   className="w-full border rounded px-2 py-1 text-xs"
  //                   onClick={(e) => e.stopPropagation()}
  //                 >
  //                   <option value="ACCEPTED">Tasdiqlandi</option>
  //                   <option value="PENDING">Kutilmoqda</option>
  //                   <option value="REJECTED">Rad etildi</option>
  //                 </select>
  //               );
  //             }

  //             return <TransactionStatusBadge status={value as any} />;
  //           },
  //         },
  //         {
  //           id: 'files',
  //           label: 'Файллар',
  //           accessor: 'files',
  //           width: 5,
  //           editable: false,
  //           render: (value: any[], row: TransactionItem) => {
  //             return (
  //               <FileUploadCell
  //                 files={value || []}
  //                 transactionId={row.id}
  //                 onFileUpload={onFileUpload}
  //                 onViewFiles={onViewFiles}
  //               />
  //             );
  //           },
  //         },
  //       ],
  //       actions: [],
  //       enableSelection: false,
  //       enablePagination: false, // Yuqoridagi pagination ishlatiladi
  //       onSortChange,
  //     }),
  //     [
  //       modifiedRows,
  //       editingData,
  //       moneyTypes,
  //       buildings,
  //       tags,
  //       moneyTypeOptions,
  //       onCellEdit,
  //       onFileUpload,
  //       onViewFiles,
  //       onTagChange,
  //       onSortChange,
  //     ]
  //   );
};
