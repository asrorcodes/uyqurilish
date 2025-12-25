import { UserPlus, Plus, Save, Trash2 } from 'lucide-react';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import type { TableWorkItem } from '../utils/workPlanUtils';
import {
  RESOURCE_TYPE_OPTIONS,
  getStatusDisplayConfig,
} from '../utils/statusUtils';
import { parseNumericValue } from '../utils/workPlanUtils';

interface CreateWorkPlanTableConfigParams {
  isReadOnly: boolean;
  isPtoUser: boolean;
  isProrab: boolean;
  isAdmin: boolean;
  categoryOptions: Array<{ label: string; value: string }>;
  unitOptions: Array<{ label: string; value: string }>;
  buildingSection: any[];
  onCellEdit: (
    id: string | number,
    field: keyof TableWorkItem,
    value: any
  ) => void;
  onStartWork: (row: TableWorkItem) => void;
  onAddResource: (row: TableWorkItem) => void;
  onSaveRow: (row: TableWorkItem) => void;
  onDelete: (row: TableWorkItem) => void;
  modifiedRows: Set<number>;
  canCreate?: boolean;
}

export const createWorkPlanTableConfig = ({
  isReadOnly,
  isPtoUser: _isPtoUser,
  isProrab: _isProrab,
  isAdmin,
  categoryOptions,
  unitOptions,
  buildingSection,
  onCellEdit,
  onStartWork,
  onAddResource,
  onSaveRow,
  onDelete,
  modifiedRows,
  canCreate = false,
}: CreateWorkPlanTableConfigParams): DataTableConfig<TableWorkItem> => {
  return {
    columns: [
      {
        id: 'categoryName',
        label: 'Категория номи',
        accessor: 'categoryName' as keyof TableWorkItem,
        width: 150,
        editable: isAdmin || !isReadOnly,
        maxLength: 50,
        render: (value: string, row: TableWorkItem) => {
          if (row.isResource) {
            return (
              <EditableCombobox
                value={String(value || 'WORK')}
                options={RESOURCE_TYPE_OPTIONS}
                onChange={(newValue) =>
                  onCellEdit(row.id, 'categoryName', newValue)
                }
                placeholder="Тур"
                allowCustomValue={false}
                disabled={!isAdmin && isReadOnly}
              />
            );
          } else {
            return (
              <EditableCombobox
                value={String(value || '')}
                options={categoryOptions}
                onChange={(newValue) =>
                  onCellEdit(row.id, 'categoryName', newValue)
                }
                placeholder="Категория"
                allowCustomValue={true}
                disabled={!isAdmin && isReadOnly}
              />
            );
          }
        },
      },
      {
        id: 'workCode',
        label: 'Ресурс коди',
        accessor: 'workCode' as keyof TableWorkItem,
        width: 120,
        editable: isAdmin || !isReadOnly,
        maxLength: 20,
      },
      {
        id: 'workTypeName',
        label: 'Иш тури номи',
        accessor: 'workTypeName' as keyof TableWorkItem,
        width: 180,
        editable: isAdmin || !isReadOnly,
        maxLength: 20,
      },
      {
        id: 'workTypeUnit',
        label: 'Иш бирлиги',
        accessor: 'workTypeUnit' as keyof TableWorkItem,
        width: 120,
        editable: isAdmin || !isReadOnly,
        maxLength: 15,
        render: (value: string, row: TableWorkItem) => (
          <div className="w-[120px]">
            <EditableCombobox
              value={String(value || '')}
              options={unitOptions}
              onChange={(newValue) =>
                onCellEdit(row.id, 'workTypeUnit', newValue)
              }
              placeholder="Танланг"
              allowCustomValue={true}
              disabled={isReadOnly}
            />
          </div>
        ),
      },
      {
        id: 'amount',
        label: 'Миқдори',
        accessor: 'amount' as keyof TableWorkItem,
        width: 100,
        editable: isAdmin || !isReadOnly,
        maxLength: 10,
        render: (value: number | string | null) => {
          const numValue = parseNumericValue(value);
          // Verguldan so'ng 3 xonaga kesish (yaxlitlash emas)
          const multiplier = Math.pow(10, 3);
          const truncated = Math.floor(numValue * multiplier) / multiplier;
          // Formatlash va keraksiz nollarni olib tashlash
          const formatted = truncated.toFixed(3);
          const trimmed = formatted.replace(/\.?0+$/, '');
          return (
            <div className="text-right">
              {trimmed}
            </div>
          );
        },
      },
      {
        id: 'unitPrice',
        label: 'Бирлик нарх',
        accessor: 'unitPrice' as keyof TableWorkItem,
        width: 100,
        editable: isAdmin || !isReadOnly,
        maxLength: 15,
      },
      {
        id: 'total',
        label: 'Умумий сумма',
        accessor: 'total' as keyof TableWorkItem,
        width: 140,
        editable: false,
        render: (value: number | null, row: TableWorkItem) => {
          const amount = parseNumericValue(row.amount);
          const unitPrice = parseNumericValue(row.unitPrice);
          const totalValue =
            typeof value === 'number' && !Number.isNaN(value)
              ? value
              : amount * unitPrice;
          return (
            <div className="text-right font-semibold">
              {parseNumericValue(totalValue).toLocaleString()}
            </div>
          );
        },
      },
      {
        id: 'totalUsedAmount',
        label: 'Бажарилган миқдор',
        accessor: 'totalUsedAmount' as keyof TableWorkItem,
        width: 100,
        editable: false,
        render: (value: number | null, row: TableWorkItem) => {
          const usedAmount = row.isResource
            ? parseNumericValue(row.usedAmount)
            : parseNumericValue(value);
          return (
            <div className="text-right font-medium text-blue-600">
              {usedAmount.toLocaleString()}
            </div>
          );
        },
      },
      {
        id: 'totalUsedPrice',
        label: 'Ишлатилган сумма',
        accessor: 'totalUsedPrice' as keyof TableWorkItem,
        width: 100,
        editable: false,
        render: (value: number | null) => {
          const usedPrice = parseNumericValue(value);
          return (
            <div className="text-right font-medium text-green-600">
              {usedPrice.toLocaleString()}
            </div>
          );
        },
      },
      {
        id: 'diffTotalPrice',
        label: 'Пул фарқи',
        accessor: 'diffTotalPrice' as keyof TableWorkItem,
        width: 100,
        editable: false,
        render: (value: number | null) => {
          const diff = parseNumericValue(value);
          const isNegative = diff < 0;
          const isPositive = diff > 0;

          return (
            <div
              className={`text-right font-semibold ${
                isNegative
                  ? 'text-red-600'
                  : isPositive
                  ? 'text-green-600'
                  : 'text-gray-600'
              }`}
            >
              {diff.toLocaleString()}
            </div>
          );
        },
      },
      {
        id: 'status',
        label: 'Статус',
        accessor: 'status' as keyof TableWorkItem,
        width: 120,
        editable: false,
        maxLength: 20,
        render: (value: string) => {
          const config = getStatusDisplayConfig(value);
          return (
            <span
              className="inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: config.background,
                color: config.color,
                border: config.border,
              }}
            >
              {config.label}
            </span>
          );
        },
      },
      {
        id: 'buildingSectionName',
        label: 'Объект бўлими',
        accessor: 'buildingSectionName' as keyof TableWorkItem,
        width: 150,
        editable: (row: TableWorkItem) =>
          (isAdmin || !isReadOnly) && !row.isResource,
        maxLength: 50,
        render: (value: string, row: TableWorkItem) => {
          if (row.isResource) {
            return <span>{value}</span>;
          }
          const sectionOptions = buildingSection.map((section: any) => ({
            label: section.name,
            value: String(section.id),
          }));
          return (
            <EditableCombobox
              value={String(row.buildingSectionId || '')}
              options={sectionOptions}
              onChange={(newValue) => {
                onCellEdit(row.id, 'buildingSectionId', Number(newValue));
                const selectedSection = buildingSection.find(
                  (s: any) => s.id === Number(newValue)
                );
                if (selectedSection) {
                  onCellEdit(
                    row.id,
                    'buildingSectionName',
                    selectedSection.name
                  );
                }
              }}
              placeholder="Бўлим танланг"
              allowCustomValue={false}
              disabled={isReadOnly}
            />
          );
        },
      },
    ],
    actions: [
      {
        label: 'Ишни бошлаш',
        icon: <UserPlus size={16} />,
        onClick: onStartWork,
        show: (row: TableWorkItem) => {
          if (row.isResource || row.id < 0) {
            return false;
          }
          return canCreate;
        },
        variant: 'ghost' as const,
      },
      {
        label: 'Ресурс қўшиш',
        icon: <Plus size={16} />,
        onClick: onAddResource,
        show: (row: TableWorkItem) => {
          if (isAdmin) {
            return !row.isResource && row.id >= 0;
          }
          return !row.isResource && !isReadOnly && row.id >= 0;
        },
        variant: 'ghost' as const,
      },
      {
        label: 'Сақлаш',
        icon: <Save size={16} className="text-green-600" />,
        onClick: onSaveRow,
        show: (row: TableWorkItem) =>
          (isAdmin || !isReadOnly) && modifiedRows.has(row.id),
        variant: 'ghost' as const,
      },
      {
        label: 'Ўчириш',
        icon: <Trash2 size={16} className="text-red-600" />,
        onClick: onDelete,
        show: () => isAdmin || !isReadOnly,
        variant: 'ghost' as const,
      },
    ],
    enablePagination: false,
    emptyMessage: 'Ишлар топилмади',
  };
};

// import { UserPlus, Plus, Save, Trash2 } from 'lucide-react';
// import { EditableCombobox } from '@/components/common/EditableCombobox';
// import type { DataTableConfig } from '@/components/common/DataTable/types';
// import type { TableWorkItem } from '../utils/workPlanUtils';
// import {
//   RESOURCE_TYPE_OPTIONS,
//   getStatusDisplayConfig,
// } from '../utils/statusUtils';
// import { parseNumericValue } from '../utils/workPlanUtils';

// interface CreateWorkPlanTableConfigParams {
//   isReadOnly: boolean;
//   isPtoUser: boolean;
//   isProrab: boolean;
//   isAdmin: boolean;
//   categoryOptions: Array<{ label: string; value: string }>;
//   unitOptions: Array<{ label: string; value: string }>;
//   buildingSection: any[];
//   onCellEdit: (
//     id: string | number,
//     field: keyof TableWorkItem,
//     value: any
//   ) => void;
//   onStartWork: (row: TableWorkItem) => void;
//   onAddResource: (row: TableWorkItem) => void;
//   onSaveRow: (row: TableWorkItem) => void;
//   onDelete: (row: TableWorkItem) => void;
//   modifiedRows: Set<number>;
//   canCreate?: boolean;
// }

// export const createWorkPlanTableConfig = ({
//   isReadOnly,
//   isPtoUser: _isPtoUser,
//   isProrab: _isProrab,
//   isAdmin,
//   categoryOptions,
//   unitOptions,
//   buildingSection,
//   onCellEdit,
//   onStartWork,
//   onAddResource,
//   onSaveRow,
//   onDelete,
//   modifiedRows,
//   canCreate = false,
// }: CreateWorkPlanTableConfigParams): DataTableConfig<TableWorkItem> => {
//   return {
//     columns: [
//       {
//         id: 'categoryName',
//         label: 'Категория номи',
//         accessor: 'categoryName' as keyof TableWorkItem,
//         width: 150,
//         editable: isAdmin || !isReadOnly,
//         maxLength: 50,
//         render: (value: string, row: TableWorkItem) => {
//           if (row.isResource) {
//             return (
//               <EditableCombobox
//                 value={String(value || 'WORK')}
//                 options={RESOURCE_TYPE_OPTIONS}
//                 onChange={(newValue) =>
//                   onCellEdit(row.id, 'categoryName', newValue)
//                 }
//                 placeholder="Тур"
//                 allowCustomValue={false}
//                 disabled={!isAdmin && isReadOnly}
//               />
//             );
//           } else {
//             return (
//               <EditableCombobox
//                 value={String(value || '')}
//                 options={categoryOptions}
//                 onChange={(newValue) =>
//                   onCellEdit(row.id, 'categoryName', newValue)
//                 }
//                 placeholder="Категория"
//                 allowCustomValue={true}
//                 disabled={!isAdmin && isReadOnly}
//               />
//             );
//           }
//         },
//       },
//       {
//         id: 'workCode',
//         label: 'Ресурс коди',
//         accessor: 'workCode' as keyof TableWorkItem,
//         width: 120,
//         editable: isAdmin || !isReadOnly,
//         maxLength: 20,
//       },
//       {
//         id: 'workTypeName',
//         label: 'Иш тури номи',
//         accessor: 'workTypeName' as keyof TableWorkItem,
//         width: 180,
//         editable: isAdmin || !isReadOnly,
//         maxLength: 20,
//       },
//       {
//         id: 'workTypeUnit',
//         label: 'Иш бирлиги',
//         accessor: 'workTypeUnit' as keyof TableWorkItem,
//         width: 120,
//         editable: isAdmin || !isReadOnly,
//         maxLength: 15,
//         render: (value: string, row: TableWorkItem) => (
//           <div className="w-[120px]">
//             <EditableCombobox
//               value={String(value || '')}
//               options={unitOptions}
//               onChange={(newValue) =>
//                 onCellEdit(row.id, 'workTypeUnit', newValue)
//               }
//               placeholder="Танланг"
//               allowCustomValue={true}
//               disabled={isReadOnly}
//             />
//           </div>
//         ),
//       },
//       {
//         id: 'amount',
//         label: 'Миқдори',
//         accessor: 'amount' as keyof TableWorkItem,
//         width: 100,
//         editable: isAdmin || !isReadOnly,
//         maxLength: 10,
//       },
//       {
//         id: 'unitPrice',
//         label: 'Бирлик нарх',
//         accessor: 'unitPrice' as keyof TableWorkItem,
//         width: 120,
//         editable: isAdmin || !isReadOnly,
//         maxLength: 15,
//       },
//       {
//         id: 'total',
//         label: 'Умумий сумма',
//         accessor: 'total' as keyof TableWorkItem,
//         width: 140,
//         editable: false,
//         render: (value: number | null, row: TableWorkItem) => {
//           const amount = parseNumericValue(row.amount);
//           const unitPrice = parseNumericValue(row.unitPrice);
//           const totalValue =
//             typeof value === 'number' && !Number.isNaN(value)
//               ? value
//               : amount * unitPrice;
//           return (
//             <div className="text-right font-semibold">
//               {parseNumericValue(totalValue).toLocaleString()}
//             </div>
//           );
//         },
//       },
//       {
//         id: 'status',
//         label: 'Статус',
//         accessor: 'status' as keyof TableWorkItem,
//         width: 120,
//         editable: false,
//         maxLength: 20,
//         render: (value: string) => {
//           const config = getStatusDisplayConfig(value);
//           return (
//             <span
//               className="inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold"
//               style={{
//                 backgroundColor: config.background,
//                 color: config.color,
//                 border: config.border,
//               }}
//             >
//               {config.label}
//             </span>
//           );
//         },
//       },
//       {
//         id: 'buildingSectionName',
//         label: 'Объект бўлими',
//         accessor: 'buildingSectionName' as keyof TableWorkItem,
//         width: 150,
//         editable: (row: TableWorkItem) =>
//           (isAdmin || !isReadOnly) && !row.isResource,
//         maxLength: 50,
//         render: (value: string, row: TableWorkItem) => {
//           if (row.isResource) {
//             return <span>{value}</span>;
//           }
//           const sectionOptions = buildingSection.map((section: any) => ({
//             label: section.name,
//             value: String(section.id),
//           }));
//           return (
//             <EditableCombobox
//               value={String(row.buildingSectionId || '')}
//               options={sectionOptions}
//               onChange={(newValue) => {
//                 onCellEdit(row.id, 'buildingSectionId', Number(newValue));
//                 const selectedSection = buildingSection.find(
//                   (s: any) => s.id === Number(newValue)
//                 );
//                 if (selectedSection) {
//                   onCellEdit(
//                     row.id,
//                     'buildingSectionName',
//                     selectedSection.name
//                   );
//                 }
//               }}
//               placeholder="Бўлим танланг"
//               allowCustomValue={false}
//               disabled={isReadOnly}
//             />
//           );
//         },
//       },
//     ],
//     actions: [
//       {
//         label: 'Ишни бошлаш',
//         icon: <UserPlus size={16} />,
//         onClick: onStartWork,
//         show: (row: TableWorkItem) => {
//           // Faqat resource bo'lmagan va mavjud qatorlar uchun (id >= 0)
//           if (row.isResource || row.id < 0) {
//             return false;
//           }
//           // canCreate true bo'lsa, icon ko'rinadi
//           return canCreate;
//         },
//         variant: 'ghost' as const,
//       },
//       {
//         label: 'Ресурс қўшиш',
//         icon: <Plus size={16} />,
//         onClick: onAddResource,
//         show: (row: TableWorkItem) => {
//           // Admin uchun har doim ko'rinadi (agar shartlar bajarilsa)
//           if (isAdmin) {
//             return !row.isResource && row.id >= 0;
//           }
//           // Yangi qator (id < 0) uchun "Ресурс қўшиш" action'i ko'rinmaydi
//           return !row.isResource && !isReadOnly && row.id >= 0;
//         },
//         variant: 'ghost' as const,
//       },
//       {
//         label: 'Сақлаш',
//         icon: <Save size={16} className="text-green-600" />,
//         onClick: onSaveRow,
//         show: (row: TableWorkItem) =>
//           (isAdmin || !isReadOnly) && modifiedRows.has(row.id),
//         variant: 'ghost' as const,
//       },
//       {
//         label: 'Ўчириш',
//         icon: <Trash2 size={16} className="text-red-600" />,
//         onClick: onDelete,
//         show: () => isAdmin || !isReadOnly,
//         variant: 'ghost' as const,
//       },
//     ],
//     enablePagination: false,
//     emptyMessage: 'Ишлар топилмади',
//   };
// };
