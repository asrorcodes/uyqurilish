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
                searchEnabled={false}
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
        width: 100,
        editable: isAdmin || !isReadOnly,
        maxLength: 15,
        render: (value: string, row: TableWorkItem) => (
          <div className="w-[100px]">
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
        render: (value: number, row: TableWorkItem) => {
          const numValue = value || 0;
          return (
            <input
              type="text"
              inputMode="decimal"
              value={numValue.toLocaleString('en-US', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
              onChange={(e) => {
                const rawValue = e.target.value.replace(/,/g, '');
                const newValue = rawValue === '' ? 0 : parseFloat(rawValue);
                onCellEdit(row.id, 'amount', isNaN(newValue) ? 0 : newValue);
              }}
              disabled={isReadOnly}
              className="w-full px-2 py-1 border border-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm text-right disabled:bg-gray-50 disabled:cursor-not-allowed"
            />
          );
        },
      },
      {
        id: 'unitPrice',
        label: 'Бирлик нарх',
        accessor: 'unitPrice' as keyof TableWorkItem,
        width: 100,
        editable: (row: TableWorkItem) => row.isResource || false,
        maxLength: 15,
        render: (value: string | number, row: TableWorkItem) => {
          if (row.isResource) {
            const numValue =
              typeof value === 'string' ? parseFloat(value) || 0 : value || 0;

            return (
              <input
                type="text"
                value={numValue.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                })}
                onChange={(e) => {
                  const rawValue = e.target.value.replace(/,/g, '');
                  onCellEdit(row.id, 'unitPrice', rawValue);
                }}
                className="w-full text-right border-none outline-none p-1"
                disabled={!isAdmin && isReadOnly}
              />
            );
          } else {
            return <></>;
          }
        },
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
              {parseNumericValue(totalValue).toLocaleString('en-US', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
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
              {usedAmount.toLocaleString('en-US', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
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
              {usedPrice.toLocaleString('en-US', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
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
              {diff.toLocaleString('en-US', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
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
